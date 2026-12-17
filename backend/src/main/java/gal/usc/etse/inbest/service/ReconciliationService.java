package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.blockchain.contract.SimulatedToken;
import gal.usc.etse.inbest.exception.BlockchainException;
import gal.usc.etse.inbest.model.dto.Discrepancy;
import gal.usc.etse.inbest.model.dto.ReconciliationReport;
import gal.usc.etse.inbest.model.entity.Asset;
import gal.usc.etse.inbest.model.entity.Position;
import gal.usc.etse.inbest.model.entity.SettlementStatus;
import gal.usc.etse.inbest.model.entity.Token;
import gal.usc.etse.inbest.repository.AssetRepository;
import gal.usc.etse.inbest.repository.PositionRepository;
import gal.usc.etse.inbest.repository.TokenRepository;
import gal.usc.etse.inbest.repository.TradeRepository;
import gal.usc.etse.inbest.repository.UnsettledQuantity;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.web3j.abi.EventEncoder;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.DefaultBlockParameterNumber;
import org.web3j.protocol.core.methods.request.EthFilter;
import org.web3j.protocol.core.methods.response.EthLog;
import org.web3j.protocol.core.methods.response.Log;
import org.web3j.tx.TransactionManager;
import org.web3j.tx.gas.ContractGasProvider;
import org.web3j.utils.Numeric;

import java.math.BigInteger;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/*
 * Compara cada cierto tiempo la blockchain, que es la fuente de verdad, con la base de datos y avisa de lo que no
 * cuadra: despliegues que no llegaron a guardarse, tokens que ya no están en la cadena, emisiones que cambiaron,
 * saldos de nuestras wallets distintos de los de la base de datos y trades que no se liquidan.
 *
 * No corrige nada: la base de datos y la cadena cambian mientras se comparan, así que una diferencia puede ser
 * momentánea. Solo se avisa en el log de las que siguen en dos comprobaciones seguidas, y el último informe se
 * puede consultar en /api/reconciliation
 */
@Slf4j
@Service
public class ReconciliationService {

    private static final String OWNERSHIP_TOPIC = EventEncoder.encode(SimulatedToken.OWNERSHIPTRANSFERRED_EVENT);
    private static final String ZERO_TOPIC = Numeric.toHexStringWithPrefixZeroPadded(BigInteger.ZERO, 64);
    private static final Set<SettlementStatus> UNSETTLED = EnumSet.of(SettlementStatus.PENDING,
            SettlementStatus.SUBMITTED);
    private static final int MAX_UNSETTLED_REPORTED = 20;

    private final Web3j web3j;
    private final TokenRepository tokenRepository;
    private final AssetRepository assetRepository;
    private final PositionRepository positionRepository;
    private final TradeRepository tradeRepository;
    private final TransactionManager readonlyTxManager;
    private final ContractGasProvider contractGasProvider;
    private final TransactionTemplate transactionTemplate;
    private final long chainId;
    private final long maxBlockRange;
    private final String adminTopic;

    // Contratos cuyo primer dueño fue el admin, es decir, los que ha desplegado la plataforma
    private final Set<String> platformContracts = new HashSet<>();
    private long scannedUpTo;
    private Map<String, Discrepancy> previous = Map.of();
    private Set<String> alerted = Set.of();
    private ReconciliationReport lastReport;

    public ReconciliationService(
            Web3j web3j,
            TokenRepository tokenRepository,
            AssetRepository assetRepository,
            PositionRepository positionRepository,
            TradeRepository tradeRepository,
            TransactionManager readonlyTransactionManager,
            ContractGasProvider contractGasProvider,
            Credentials adminCredentials,
            TransactionTemplate transactionTemplate,
            @Value("${inbest.blockchain.chain-id}") long chainId,
            @Value("${inbest.chain-sync.max-block-range}") long maxBlockRange,
            @Value("${inbest.chain-sync.start-block}") long startBlock) {
        this.web3j = web3j;
        this.tokenRepository = tokenRepository;
        this.assetRepository = assetRepository;
        this.positionRepository = positionRepository;
        this.tradeRepository = tradeRepository;
        this.readonlyTxManager = readonlyTransactionManager;
        this.contractGasProvider = contractGasProvider;
        this.transactionTemplate = transactionTemplate;
        this.chainId = chainId;
        this.maxBlockRange = maxBlockRange;
        this.adminTopic = Numeric.toHexStringWithPrefixZeroPadded(
                Numeric.toBigInt(adminCredentials.getAddress()), 64);
        this.scannedUpTo = startBlock - 1;
    }

    // Comprobación en un rango de valores que la base de datos admite para el saldo de una wallet en la cadena
    private record ExpectedBalance(String wallet, Token token, BigInteger min, BigInteger max) {
    }

    @Scheduled(initialDelayString = "${inbest.reconciliation.interval-seconds}",
            fixedDelayString = "${inbest.reconciliation.interval-seconds}", timeUnit = TimeUnit.SECONDS)
    public void scheduledReconcile() {
        try {
            reconcile();
        } catch (RuntimeException e) {
            log.warn("Reconciliation skipped: {}", e.getMessage());
        }
    }

    // El último informe, o uno nuevo si todavía no se ha hecho ninguna comprobación
    public synchronized ReconciliationReport lastReport() {
        return lastReport != null ? lastReport : reconcile();
    }

    public synchronized ReconciliationReport reconcile() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        List<Discrepancy> found = new ArrayList<>();
        List<Token> tokens = tokenRepository.findByChainId(chainId);
        checkDeployments(tokens, found, now);
        checkBalances(found, now);
        checkSettlements(found, now);
        return publish(found, now);
    }

    private void checkDeployments(List<Token> tokens, List<Discrepancy> found, OffsetDateTime now) {
        scanPlatformDeployments();
        Set<String> known = tokens.stream().map(Token::getContractAddress).collect(Collectors.toSet());
        platformContracts.stream().filter(address -> !known.contains(address)).sorted().forEach(address ->
                found.add(new Discrepancy(Discrepancy.Type.ORPHAN_DEPLOYMENT, address,
                        "Contract " + address + " was deployed by the platform but has no token in the database",
                        now)));

        for (Token token : tokens) {
            String code = call(() -> web3j.ethGetCode(token.getContractAddress(), DefaultBlockParameterName.LATEST)
                    .send().getCode());
            if (code == null || code.equals("0x")) {
                found.add(new Discrepancy(Discrepancy.Type.TOKEN_NOT_ON_CHAIN, token.getSymbol(),
                        "Token " + token.getSymbol() + " has no contract at " + token.getContractAddress(), now));
            }
        }
    }

    // Ownable emite OwnershipTransferred(0x0, dueño) al desplegarse. Se leen solo los bloques nuevos desde la última vez
    private void scanPlatformDeployments() {
        long head = call(() -> web3j.ethBlockNumber().send().getBlockNumber()).longValueExact();
        while (scannedUpTo < head) {
            long from = scannedUpTo + 1;
            long to = Math.min(head, from + maxBlockRange - 1);
            EthFilter filter = new EthFilter(new DefaultBlockParameterNumber(from),
                    new DefaultBlockParameterNumber(to), List.of());
            filter.addSingleTopic(OWNERSHIP_TOPIC);
            filter.addSingleTopic(ZERO_TOPIC);
            filter.addSingleTopic(adminTopic);
            EthLog response = call(() -> web3j.ethGetLogs(filter).send());
            if (response.hasError()) {
                throw new BlockchainException("Error reading deployments: " + response.getError().getMessage(), null);
            }
            response.getLogs().forEach(result ->
                    platformContracts.add(((Log) result.get()).getAddress().toLowerCase(Locale.ROOT)));
            scannedUpTo = to;
        }
    }

    /*
     * Lo que la base de datos cuenta como de la wallet (disponible y reservado) tiene que estar en la cadena, más lo que
     * ha vendido y todavía no ha salido. Un trade SUBMITTED puede estar ya en la cadena o no, así que da un margen
     */
    private void checkBalances(List<Discrepancy> found, OffsetDateTime now) {
        List<ExpectedBalance> expected = new ArrayList<>();
        Map<Long, Asset> assets = new LinkedHashMap<>();
        transactionTemplate.executeWithoutResult(status -> {
            Map<String, BigInteger> sells = byWalletAndAsset(tradeRepository.sumUnsettledSells(UNSETTLED));
            Map<String, BigInteger> buys = byWalletAndAsset(tradeRepository.sumUnsettledBuys(UNSETTLED));
            for (Position position : positionRepository.findAllWithWalletAndTokenByChainId(chainId)) {
                Asset asset = position.getAsset();
                assets.put(asset.getId(), asset);
                String key = position.getWallet().getId() + ":" + asset.getId() + ":";
                BigInteger min = position.getAvailableQuantity().add(position.getReservedQuantity())
                        .add(sells.getOrDefault(key + SettlementStatus.PENDING, BigInteger.ZERO));
                BigInteger max = min.add(sells.getOrDefault(key + SettlementStatus.SUBMITTED, BigInteger.ZERO))
                        .add(buys.getOrDefault(key + SettlementStatus.SUBMITTED, BigInteger.ZERO));
                expected.add(new ExpectedBalance(position.getWallet().getAddress(), asset.getToken(), min, max));
            }
        });

        Map<Long, SimulatedToken> contracts = new HashMap<>();
        for (ExpectedBalance balance : expected) {
            Token token = balance.token();
            SimulatedToken contract = contracts.computeIfAbsent(token.getId(), id -> load(token));
            BigInteger actual = call(() -> contract.balanceOf(balance.wallet()).send());
            if (actual.compareTo(balance.min()) < 0 || actual.compareTo(balance.max()) > 0) {
                String range = balance.min().equals(balance.max()) ? balance.min().toString()
                        : "between " + balance.min() + " and " + balance.max();
                found.add(new Discrepancy(Discrepancy.Type.BALANCE_MISMATCH,
                        balance.wallet() + "/" + token.getSymbol(),
                        "Wallet " + balance.wallet() + " holds " + actual + " units of " + token.getSymbol()
                                + " on chain, the database expects " + range, now));
            }
        }

        for (Asset asset : assets.values()) {
            Token token = asset.getToken();
            BigInteger supply = call(() -> contracts.computeIfAbsent(token.getId(), id -> load(token))
                    .totalSupply().send());
            if (!supply.equals(asset.getInitialSupply())) {
                found.add(new Discrepancy(Discrepancy.Type.SUPPLY_MISMATCH, token.getSymbol(),
                        "Token " + token.getSymbol() + " has a total supply of " + supply + " units on chain, the "
                                + "asset was issued with " + asset.getInitialSupply(), now));
            }
        }
    }

    private void checkSettlements(List<Discrepancy> found, OffsetDateTime now) {
        for (Long tradeId : tradeRepository.findIdsToSettle(UNSETTLED, Limit.of(MAX_UNSETTLED_REPORTED))) {
            found.add(new Discrepancy(Discrepancy.Type.UNSETTLED_TRADE, "trade " + tradeId,
                    "Trade " + tradeId + " is not settled on chain yet", now));
        }
    }

    /*
     * Una diferencia conserva la fecha en que apareció. Se avisa en el log cuando aparece por segunda vez seguida, y
     * otra vez cuando desaparece
     */
    private ReconciliationReport publish(List<Discrepancy> found, OffsetDateTime now) {
        Map<String, Discrepancy> current = new LinkedHashMap<>();
        for (Discrepancy discrepancy : found) {
            Discrepancy before = previous.get(discrepancy.key());
            current.put(discrepancy.key(), before == null ? discrepancy
                    : new Discrepancy(discrepancy.type(), discrepancy.subject(), discrepancy.detail(), before.since()));
        }
        Set<String> persistent = current.keySet().stream().filter(previous::containsKey).collect(Collectors.toSet());
        persistent.stream().filter(key -> !alerted.contains(key))
                .forEach(key -> log.error("Reconciliation mismatch: {}", current.get(key).detail()));
        alerted.stream().filter(key -> !current.containsKey(key))
                .forEach(key -> log.info("Reconciliation mismatch resolved: {}", key));

        previous = current;
        alerted = persistent;
        lastReport = new ReconciliationReport(now, List.copyOf(current.values()));
        log.debug("Reconciliation finished with {} discrepancies", current.size());
        return lastReport;
    }

    private static Map<String, BigInteger> byWalletAndAsset(List<UnsettledQuantity> rows) {
        Map<String, BigInteger> result = new HashMap<>();
        for (UnsettledQuantity row : rows) {
            result.put(row.getWalletId() + ":" + row.getAssetId() + ":" + row.getStatus(), row.getQuantity());
        }
        return result;
    }

    private SimulatedToken load(Token token) {
        return SimulatedToken.load(token.getContractAddress(), web3j, readonlyTxManager, contractGasProvider);
    }

    @FunctionalInterface
    private interface ChainCall<T> {
        T get() throws Exception;
    }

    private static <T> T call(ChainCall<T> chainCall) {
        try {
            return chainCall.get();
        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new BlockchainException("Error reading the blockchain during reconciliation", e);
        }
    }
}
