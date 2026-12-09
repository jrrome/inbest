package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.blockchain.BlockchainExecutor;
import gal.usc.etse.inbest.blockchain.RawTxSpec;
import gal.usc.etse.inbest.exception.BlockchainException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.utils.Convert;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.BigInteger;

// Recarga de ETH de las wallets de los usuarios para que puedan pagar el gas de sus ventas (decisión 7)
@Slf4j
@Service
public class EthTopUpService {

    private final Web3j web3j;
    private final BlockchainExecutor blockchainExecutor;
    private final Credentials adminCredentials;
    private final EventService eventService;
    private final long chainId;
    private final BigInteger topUpWei;

    public EthTopUpService(
            Web3j web3j,
            BlockchainExecutor blockchainExecutor,
            Credentials adminCredentials,
            EventService eventService,
            @Value("${inbest.blockchain.chain-id}") long chainId,
            @Value("${inbest.wallet.top-up-eth}") BigDecimal topUpEth) {
        this.web3j = web3j;
        this.blockchainExecutor = blockchainExecutor;
        this.adminCredentials = adminCredentials;
        this.eventService = eventService;
        this.chainId = chainId;
        this.topUpWei = Convert.toWei(topUpEth, Convert.Unit.ETHER).toBigIntegerExact();
    }

    /*
     * Si la wallet no tiene ETH para pagar gasLimit al precio actual, el admin le envía lo que falta hasta
     * inbest.wallet.top-up-eth. La recarga no se le cobra al usuario: el gas lo cubre la comisión de venta.
     * El saldo se lee en la blockchain, así que al reintentar una liquidación no se recarga dos veces
     */
    public void ensureGas(Long tradeId, Long walletId, String address, BigInteger gasLimit) {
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
        TransactionReceipt receipt = blockchainExecutor.sendAndWait(adminCredentials,
                RawTxSpec.ethTransfer(address, wei));
        eventService.logTopUp(walletId, chainId, wei, receipt.getTransactionHash());
        log.info("Topped up {} with {} wei for trade {}", address, wei, tradeId);
    }
}
