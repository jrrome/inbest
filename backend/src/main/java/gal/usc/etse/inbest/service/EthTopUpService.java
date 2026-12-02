package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.blockchain.BlockchainExecutor;
import gal.usc.etse.inbest.blockchain.RawTxSpec;
import gal.usc.etse.inbest.exception.BlockchainException;
import gal.usc.etse.inbest.model.entity.CashAccount;
import gal.usc.etse.inbest.model.entity.CashTransaction;
import gal.usc.etse.inbest.model.entity.CashTransactionType;
import gal.usc.etse.inbest.repository.CashAccountRepository;
import gal.usc.etse.inbest.repository.CashTransactionRepository;
import gal.usc.etse.inbest.repository.TradeRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.utils.Convert;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.RoundingMode;

// Recarga de ETH de las wallets de los usuarios para que puedan pagar el gas de sus ventas (decisión 7)
@Slf4j
@Service
public class EthTopUpService {

    private final Web3j web3j;
    private final BlockchainExecutor blockchainExecutor;
    private final Credentials adminCredentials;
    private final CashAccountRepository cashAccountRepository;
    private final CashTransactionRepository cashTransactionRepository;
    private final TradeRepository tradeRepository;
    private final TransactionTemplate transactionTemplate;
    private final BigInteger topUpWei;
    private final BigDecimal ethEurRate;

    public EthTopUpService(
            Web3j web3j,
            BlockchainExecutor blockchainExecutor,
            Credentials adminCredentials,
            CashAccountRepository cashAccountRepository,
            CashTransactionRepository cashTransactionRepository,
            TradeRepository tradeRepository,
            TransactionTemplate transactionTemplate,
            @Value("${inbest.wallet.initial-eth}") BigDecimal topUpEth,
            @Value("${inbest.gas.eth-eur-rate}") BigDecimal ethEurRate) {
        this.web3j = web3j;
        this.blockchainExecutor = blockchainExecutor;
        this.adminCredentials = adminCredentials;
        this.cashAccountRepository = cashAccountRepository;
        this.cashTransactionRepository = cashTransactionRepository;
        this.tradeRepository = tradeRepository;
        this.transactionTemplate = transactionTemplate;
        this.topUpWei = Convert.toWei(topUpEth, Convert.Unit.ETHER).toBigIntegerExact();
        this.ethEurRate = ethEurRate;
    }

    /*
     * Si la wallet no tiene ETH para pagar gasLimit al precio actual, el admin le envía lo que falta hasta
     * inbest.wallet.initial-eth y se le cobra al usuario en euros, ligado al trade que se va a liquidar.
     * El saldo se lee en la blockchain: si la aplicación se cae entre la recarga y el cobro, al reintentar ya hay
     * saldo y no se recarga dos veces, aunque esa recarga se queda sin cobrar
     */
    public void ensureGas(Long userId, Long tradeId, String address, BigInteger gasLimit) {
        BigInteger balance;
        BigInteger needed;
        try {
            balance = web3j.ethGetBalance(address, DefaultBlockParameterName.LATEST).send().getBalance();
            needed = gasLimit.multiply(web3j.ethGasPrice().send().getGasPrice());
        } catch (IOException e) {
            throw new BlockchainException("Error reading the ETH balance of " + address, e);
        }
        if (balance.compareTo(needed) >= 0) {
            return;
        }

        BigInteger wei = topUpWei.max(needed).subtract(balance);
        blockchainExecutor.sendAndWait(adminCredentials, RawTxSpec.ethTransfer(address, wei));
        BigDecimal charged = transactionTemplate.execute(status -> charge(userId, tradeId, wei));
        log.info("Topped up {} with {} wei for trade {}, charged {} EUR to user {}",
                address, wei, tradeId, charged, userId);
    }

    // Se cobra lo que haya disponible; si no llega, la plataforma pone el resto
    private BigDecimal charge(Long userId, Long tradeId, BigInteger wei) {
        BigDecimal cost = Convert.fromWei(new BigDecimal(wei), Convert.Unit.ETHER).multiply(ethEurRate)
                .setScale(MatchingEngine.CASH_SCALE, RoundingMode.HALF_UP);
        CashAccount account = cashAccountRepository.findWithLockByUser_Id(userId).orElse(null);
        if (account == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal charged = cost.min(account.getAvailableCash());
        if (charged.signum() > 0) {
            account.setAvailableCash(account.getAvailableCash().subtract(charged));
            cashTransactionRepository.save(new CashTransaction(account, CashTransactionType.FEE, charged,
                    tradeRepository.getReferenceById(tradeId)));
        }
        return charged;
    }
}
