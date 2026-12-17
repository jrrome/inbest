package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.blockchain.contract.SimulatedToken;
import gal.usc.etse.inbest.exception.BlockchainException;
import gal.usc.etse.inbest.model.entity.Asset;
import gal.usc.etse.inbest.model.entity.ChainSyncState;
import gal.usc.etse.inbest.model.entity.ExternalTransfer;
import gal.usc.etse.inbest.model.entity.Position;
import gal.usc.etse.inbest.model.entity.Token;
import gal.usc.etse.inbest.model.entity.TransferDirection;
import gal.usc.etse.inbest.model.entity.Wallet;
import gal.usc.etse.inbest.repository.AssetRepository;
import gal.usc.etse.inbest.repository.ChainSyncStateRepository;
import gal.usc.etse.inbest.repository.ExternalTransferRepository;
import gal.usc.etse.inbest.repository.PositionRepository;
import gal.usc.etse.inbest.repository.TokenRepository;
import gal.usc.etse.inbest.repository.WalletRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.web3j.abi.EventEncoder;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterNumber;
import org.web3j.protocol.core.methods.request.EthFilter;
import org.web3j.protocol.core.methods.response.EthLog;
import org.web3j.protocol.core.methods.response.Log;
import org.web3j.utils.Numeric;

import java.io.IOException;
import java.math.BigInteger;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;
import java.util.stream.Collectors;

/*
 * Refleja en la base de datos los movimientos de tokens que no pasan por el emparejamiento, como hace un exchange con
 * los depósitos. Lee los eventos Transfer de nuestros tokens por tramos de bloques y guarda el último bloque leído
 * junto con los movimientos, en la misma transacción, así que cada evento se aplica una sola vez.
 *
 * Solo interesan los que cruzan la frontera de la plataforma. Una emisión (desde 0x0) solo la puede firmar el admin, y
 * entre dos wallets nuestras solo hay liquidaciones de trades, porque las claves las custodiamos nosotros
 */
@Slf4j
@Service
public class TransferListener {

    private static final String TRANSFER_TOPIC = EventEncoder.encode(SimulatedToken.TRANSFER_EVENT);
    private static final String ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

    private final Web3j web3j;
    private final TokenRepository tokenRepository;
    private final AssetRepository assetRepository;
    private final WalletRepository walletRepository;
    private final PositionRepository positionRepository;
    private final ExternalTransferRepository externalTransferRepository;
    private final ChainSyncStateRepository chainSyncStateRepository;
    private final TransactionTemplate transactionTemplate;
    private final long chainId;
    private final long confirmations;
    private final long maxBlockRange;
    private final long startBlock;

    public TransferListener(
            Web3j web3j,
            TokenRepository tokenRepository,
            AssetRepository assetRepository,
            WalletRepository walletRepository,
            PositionRepository positionRepository,
            ExternalTransferRepository externalTransferRepository,
            ChainSyncStateRepository chainSyncStateRepository,
            TransactionTemplate transactionTemplate,
            @Value("${inbest.blockchain.chain-id}") long chainId,
            @Value("${inbest.chain-sync.confirmations}") long confirmations,
            @Value("${inbest.chain-sync.max-block-range}") long maxBlockRange,
            @Value("${inbest.chain-sync.start-block}") long startBlock) {
        this.web3j = web3j;
        this.tokenRepository = tokenRepository;
        this.assetRepository = assetRepository;
        this.walletRepository = walletRepository;
        this.positionRepository = positionRepository;
        this.externalTransferRepository = externalTransferRepository;
        this.chainSyncStateRepository = chainSyncStateRepository;
        this.transactionTemplate = transactionTemplate;
        this.chainId = chainId;
        this.confirmations = confirmations;
        this.maxBlockRange = maxBlockRange;
        this.startBlock = startBlock;
    }

    // Solo se leen bloques con confirmations confirmaciones, para no reflejar algo que una reorganización deshaga
    @Scheduled(initialDelay = 10, fixedDelayString = "${inbest.chain-sync.poll-interval-seconds}",
            timeUnit = TimeUnit.SECONDS)
    public void poll() {
        try {
            long head = web3j.ethBlockNumber().send().getBlockNumber().longValueExact() - confirmations;
            boolean more = true;
            while (more) {
                more = Boolean.TRUE.equals(transactionTemplate.execute(status -> syncNextRange(head)));
            }
        } catch (IOException | RuntimeException e) {
            log.warn("Transfer sync paused: {}", e.getMessage());
        }
    }

    // Procesa el siguiente tramo hasta head y avanza el cursor. Devuelve si quedan bloques por leer
    private boolean syncNextRange(long head) {
        ChainSyncState state = chainSyncStateRepository.findWithLockByChainId(chainId)
                .orElseGet(() -> chainSyncStateRepository.save(new ChainSyncState(chainId, startBlock - 1)));
        long from = state.getLastBlock() + 1;
        if (from > head) {
            return false;
        }
        long to = Math.min(head, from + maxBlockRange - 1);

        Map<String, Token> tokens = tokenRepository.findByChainId(chainId).stream()
                .collect(Collectors.toMap(Token::getContractAddress, Function.identity()));
        if (!tokens.isEmpty()) {
            for (Log event : fetchTransfers(from, to, List.copyOf(tokens.keySet()))) {
                apply(event, tokens.get(event.getAddress().toLowerCase(Locale.ROOT)));
            }
        }
        state.setLastBlock(to);
        return to < head;
    }

    private List<Log> fetchTransfers(long from, long to, List<String> contracts) {
        EthFilter filter = new EthFilter(new DefaultBlockParameterNumber(from), new DefaultBlockParameterNumber(to),
                contracts);
        filter.addSingleTopic(TRANSFER_TOPIC);
        try {
            EthLog response = web3j.ethGetLogs(filter).send();
            if (response.hasError()) {
                throw new BlockchainException("Error reading Transfer events: " + response.getError().getMessage(),
                        null);
            }
            return response.getLogs().stream().map(result -> (Log) result.get()).toList();
        } catch (IOException e) {
            throw new BlockchainException("Error reading Transfer events from block " + from + " to " + to, e);
        }
    }

    private void apply(Log event, Token token) {
        if (token == null || event.isRemoved() || event.getTopics().size() != 3) {
            return;
        }
        String from = topicAddress(event.getTopics().get(1));
        String to = topicAddress(event.getTopics().get(2));
        BigInteger quantity = Numeric.toBigInt(event.getData());
        if (from.equals(ZERO_ADDRESS) || quantity.signum() == 0) {
            return;
        }
        Optional<Wallet> source = walletRepository.findByChainIdAndAddress(chainId, from);
        Optional<Wallet> target = walletRepository.findByChainIdAndAddress(chainId, to);
        if (source.isPresent() == target.isPresent()) {
            return;
        }

        String txHash = event.getTransactionHash().toLowerCase(Locale.ROOT);
        int logIndex = event.getLogIndex().intValueExact();
        if (externalTransferRepository.existsByChainIdAndTxHashAndLogIndex(chainId, txHash, logIndex)) {
            return;
        }
        // Igual que el emparejamiento, el activo se bloquea antes que la posición
        Optional<Asset> asset = assetRepository.findWithLockByToken_Id(token.getId());
        if (asset.isEmpty()) {
            log.warn("Ignoring Transfer of token {} in {}: the token has no asset", token.getSymbol(), txHash);
            return;
        }

        TransferDirection direction = target.isPresent() ? TransferDirection.IN : TransferDirection.OUT;
        Wallet wallet = target.orElseGet(source::get);
        Position position = positionRepository.findWithLockByWallet_IdAndAsset_Id(wallet.getId(), asset.get().getId())
                .orElseGet(() -> positionRepository.save(new Position(wallet, asset.get())));
        if (direction == TransferDirection.IN) {
            position.setAvailableQuantity(position.getAvailableQuantity().add(quantity));
        } else {
            // Solo puede salir algo que hayamos firmado nosotros: si no cuadra, lo avisa la reconciliación
            BigInteger taken = quantity.min(position.getAvailableQuantity());
            position.setAvailableQuantity(position.getAvailableQuantity().subtract(taken));
            log.warn("Unexpected outgoing transfer of {} {} from wallet {} in {}", quantity, token.getSymbol(),
                    wallet.getAddress(), txHash);
        }
        externalTransferRepository.save(new ExternalTransfer(chainId, txHash, logIndex,
                event.getBlockNumber().longValueExact(), token, wallet, direction,
                direction == TransferDirection.IN ? from : to, quantity));
        log.info("External transfer {} of {} {} for wallet {} in {}", direction, quantity, token.getSymbol(),
                wallet.getAddress(), txHash);
    }

    // Una dirección indexada va en un topic de 32 bytes, con ceros a la izquierda
    static String topicAddress(String topic) {
        return "0x" + topic.substring(topic.length() - 40).toLowerCase(Locale.ROOT);
    }
}
