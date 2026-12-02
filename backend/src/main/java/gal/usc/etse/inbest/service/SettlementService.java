package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.blockchain.BlockchainExecutor;
import gal.usc.etse.inbest.blockchain.RawTxSpec;
import gal.usc.etse.inbest.blockchain.TokenTransactions;
import gal.usc.etse.inbest.exception.BlockchainException;
import gal.usc.etse.inbest.model.entity.SettlementStatus;
import gal.usc.etse.inbest.model.entity.Trade;
import gal.usc.etse.inbest.model.entity.Wallet;
import gal.usc.etse.inbest.repository.TradeRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.TransactionReceipt;

import java.io.IOException;
import java.math.BigInteger;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

/*
 * Liquida en la blockchain los trades que el emparejamiento ya aplicó en la base de datos: el vendedor firma un
 * transfer del token a la wallet del comprador. Los trades van de uno en uno y en el orden en que se ejecutaron,
 * porque un comprador puede revender antes de que su compra llegue a la cadena.
 *
 * PENDING -> SUBMITTED (hash guardado antes de enviar) -> CONFIRMED o FAILED (revertida). Si el nodo no responde,
 * la ronda se para y el trade se retoma en la siguiente. Un trade FAILED no se deshace en la base de datos
 */
@Slf4j
@Service
public class SettlementService {

    private static final Set<SettlementStatus> UNSETTLED = EnumSet.of(SettlementStatus.PENDING, SettlementStatus.SUBMITTED);

    private final TradeRepository tradeRepository;
    private final WalletService walletService;
    private final EthTopUpService ethTopUpService;
    private final BlockchainExecutor blockchainExecutor;
    private final Web3j web3j;
    private final TransactionTemplate transactionTemplate;
    private final TransactionTemplate readOnlyTransaction;
    private final BigInteger transferGasLimit;
    private final int batchSize;

    public SettlementService(
            TradeRepository tradeRepository,
            WalletService walletService,
            EthTopUpService ethTopUpService,
            BlockchainExecutor blockchainExecutor,
            Web3j web3j,
            TransactionTemplate transactionTemplate,
            @Value("${inbest.blockchain.transfer-gas-limit}") BigInteger transferGasLimit,
            @Value("${inbest.settlement.batch-size}") int batchSize) {
        this.tradeRepository = tradeRepository;
        this.walletService = walletService;
        this.ethTopUpService = ethTopUpService;
        this.blockchainExecutor = blockchainExecutor;
        this.web3j = web3j;
        this.transactionTemplate = transactionTemplate;
        // Las lecturas van en transacciones de solo lectura: Hibernate no guarda copias para comprobar cambios
        this.readOnlyTransaction = new TransactionTemplate(transactionTemplate.getTransactionManager());
        this.readOnlyTransaction.setReadOnly(true);
        this.transferGasLimit = transferGasLimit;
        this.batchSize = batchSize;
    }

    // Lo que hace falta del trade para liquidarlo, leído en una transacción corta
    private record Job(Long tradeId, SettlementStatus status, String txHash, Long sellerUserId, Wallet sellerWallet,
                       boolean sellerIsPlatform, String buyerAddress, String tokenAddress, BigInteger quantity) {
    }

    // fixedDelay: la siguiente ronda empieza cuando termina la anterior, así que nunca hay dos a la vez
    @Scheduled(initialDelay = 5, fixedDelayString = "${inbest.settlement.poll-interval-seconds}",
            timeUnit = TimeUnit.SECONDS)
    public void settlePending() {
        List<Long> tradeIds = tradeRepository.findIdsBySettlementStatusIn(UNSETTLED, Limit.of(batchSize));
        for (Long tradeId : tradeIds) {
            try {
                process(load(tradeId));
            } catch (RuntimeException e) {
                // Los siguientes pueden depender de este, así que se esperan a la próxima ronda
                log.warn("Settlement paused at trade {}: {}", tradeId, e.getMessage());
                return;
            }
        }
    }

    private void process(Job job) {
        if (job.status() == SettlementStatus.SUBMITTED) {
            resolve(job);
        } else {
            submit(job);
        }
    }

    private void submit(Job job) {
        Credentials signer = walletService.credentialsFor(job.sellerWallet());
        // La plataforma firma con la cuenta admin, que ya tiene ETH
        if (!job.sellerIsPlatform()) {
            ethTopUpService.ensureGas(job.sellerUserId(), job.tradeId(), signer.getAddress(), transferGasLimit);
        }
        RawTxSpec transfer = TokenTransactions.transfer(job.tokenAddress(), job.buyerAddress(), job.quantity(),
                transferGasLimit);
        String txHash = BlockchainExecutor.join(blockchainExecutor.send(signer, transfer,
                hash -> update(job.tradeId(), trade -> trade.markSubmitted(hash))));
        finish(job.tradeId(), blockchainExecutor.awaitReceipt(txHash));
    }

    /*
     * Un trade SUBMITTED viene de una ronda que no llegó a ver el recibo: se envió, el nodo lo rechazó o la
     * aplicación se cayó. Con recibo se termina; si el nodo la tiene pendiente se espera; si no la conoce,
     * nunca llegó a enviarse y se vuelve a firmar
     */
    private void resolve(Job job) {
        try {
            Optional<TransactionReceipt> receipt = web3j.ethGetTransactionReceipt(job.txHash()).send()
                    .getTransactionReceipt();
            if (receipt.isPresent()) {
                finish(job.tradeId(), receipt.get());
            } else if (web3j.ethGetTransactionByHash(job.txHash()).send().getTransaction().isPresent()) {
                finish(job.tradeId(), blockchainExecutor.awaitReceipt(job.txHash()));
            } else {
                log.warn("Transfer {} of trade {} is unknown to the node, signing it again", job.txHash(), job.tradeId());
                update(job.tradeId(), Trade::markPending);
                submit(load(job.tradeId()));
            }
        } catch (IOException e) {
            throw new BlockchainException("Error checking transfer " + job.txHash(), e);
        }
    }

    private void finish(Long tradeId, TransactionReceipt receipt) {
        if (receipt.isStatusOK()) {
            update(tradeId, Trade::markConfirmed);
            log.info("Trade {} settled in transaction {}", tradeId, receipt.getTransactionHash());
        } else {
            update(tradeId, Trade::markFailed);
            log.error("Settlement of trade {} reverted in transaction {}", tradeId, receipt.getTransactionHash());
        }
    }

    private Job load(Long tradeId) {
        return readOnlyTransaction.execute(status -> {
            Trade trade = tradeRepository.findById(tradeId).orElseThrow();
            Wallet seller = trade.getSellOrder().getWallet();
            return new Job(trade.getId(), trade.getSettlementStatus(), trade.getTxHash(),
                    trade.getSellOrder().getUser().getId(), seller,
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
