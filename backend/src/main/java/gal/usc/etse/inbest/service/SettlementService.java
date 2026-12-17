package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.blockchain.BlockchainExecutor;
import gal.usc.etse.inbest.blockchain.RawTxSpec;
import gal.usc.etse.inbest.blockchain.TokenTransactions;
import gal.usc.etse.inbest.model.entity.SettlementStatus;
import gal.usc.etse.inbest.model.entity.Trade;
import gal.usc.etse.inbest.model.entity.Wallet;
import gal.usc.etse.inbest.repository.TradeRepository;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.core.methods.response.TransactionReceipt;

import java.math.BigInteger;
import java.util.EnumSet;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

/*
 * Liquida en la blockchain los trades que el emparejamiento ya aplicó en la base de datos: el vendedor firma un
 * transfer del token al comprador. Van de uno en uno y en orden de ejecución. Si algo falla, la ronda se para y el
 * trade se retoma en la siguiente. Con el recibo, SettlementLedger confirma el trade o, si se revirtió, lo compensa
 */
@Slf4j
@Service
public class SettlementService {

    private final TradeRepository tradeRepository;
    private final WalletService walletService;
    private final EthTopUpService ethTopUpService;
    private final EventService eventService;
    private final SettlementLedger settlementLedger;
    private final BlockchainExecutor blockchainExecutor;
    private final TransactionTemplate transactionTemplate;
    private final BigInteger transferGasLimit;
    private final int batchSize;

    public SettlementService(
            TradeRepository tradeRepository,
            WalletService walletService,
            EthTopUpService ethTopUpService,
            EventService eventService,
            SettlementLedger settlementLedger,
            BlockchainExecutor blockchainExecutor,
            TransactionTemplate transactionTemplate,
            @Value("${inbest.blockchain.transfer-gas-limit}") BigInteger transferGasLimit,
            @Value("${inbest.settlement.batch-size}") int batchSize) {
        this.tradeRepository = tradeRepository;
        this.walletService = walletService;
        this.ethTopUpService = ethTopUpService;
        this.eventService = eventService;
        this.settlementLedger = settlementLedger;
        this.blockchainExecutor = blockchainExecutor;
        this.transactionTemplate = transactionTemplate;
        this.transferGasLimit = transferGasLimit;
        this.batchSize = batchSize;
    }

    private record Job(Long tradeId, SettlementStatus status, String txHash, Wallet sellerWallet,
                       boolean sellerIsPlatform, String buyerAddress, String tokenAddress, BigInteger quantity) {
    }

    // fixedDelay: la siguiente ronda empieza cuando termina la anterior, así que nunca hay dos a la vez
    @Scheduled(initialDelay = 5, fixedDelayString = "${inbest.settlement.poll-interval-seconds}",
            timeUnit = TimeUnit.SECONDS)
    public void settlePending() {
        List<Long> tradeIds = tradeRepository.findIdsToSettle(
                EnumSet.of(SettlementStatus.PENDING, SettlementStatus.SUBMITTED), Limit.of(batchSize));
        for (Long tradeId : tradeIds) {
            MDC.put("tradeId", tradeId.toString());
            try {
                settle(load(tradeId));
            } catch (RuntimeException e) {
                log.warn("Settlement paused at trade {}: {}", tradeId, e.getMessage());
                return;
            } finally {
                MDC.remove("tradeId");
            }
        }
    }

    private void settle(Job job) {
        // Un trade SUBMITTED viene de una ronda que no llegó a ver el recibo: no se vuelve a enviar
        String txHash = job.status() == SettlementStatus.SUBMITTED ? job.txHash() : submit(job);
        TransactionReceipt receipt = blockchainExecutor.awaitReceipt(txHash);
        boolean ok = receipt.isStatusOK();
        update(job.tradeId(), trade -> {
            if (ok) {
                settlementLedger.confirm(trade);
            } else {
                settlementLedger.reverse(trade);
            }
            eventService.logSettlement(trade, receipt);
        });
        if (ok) {
            log.info("Trade {} settled in transaction {}", job.tradeId(), txHash);
        } else {
            log.error("Settlement of trade {} reverted in transaction {}, compensated", job.tradeId(), txHash);
        }
    }

    private String submit(Job job) {
        Credentials signer = walletService.credentialsFor(job.sellerWallet());
        // La plataforma firma con la cuenta admin, que ya tiene ETH
        if (!job.sellerIsPlatform()) {
            ethTopUpService.ensureGas(job.tradeId(), job.sellerWallet().getId(), signer.getAddress(),
                    transferGasLimit);
        }
        RawTxSpec transfer = TokenTransactions.transfer(job.tokenAddress(), job.buyerAddress(), job.quantity(),
                transferGasLimit);
        String txHash = BlockchainExecutor.join(blockchainExecutor.send(signer, transfer));
        update(job.tradeId(), trade -> trade.markSubmitted(txHash));
        return txHash;
    }

    private Job load(Long tradeId) {
        return transactionTemplate.execute(status -> {
            Trade trade = tradeRepository.findById(tradeId).orElseThrow();
            Wallet seller = trade.getSellOrder().getWallet();
            return new Job(trade.getId(), trade.getSettlementStatus(), trade.getTxHash(), seller,
                    seller.getEncryptedPrivateKey() == null,
                    trade.getBuyOrder().getWallet().getAddress(),
                    trade.getBuyOrder().getAsset().getToken().getContractAddress(),
                    trade.getQuantity());
        });
    }

    private void update(Long tradeId, Consumer<Trade> change) {
        transactionTemplate.executeWithoutResult(status -> change.accept(tradeRepository.findById(tradeId).orElseThrow()));
    }
}
