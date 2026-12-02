package gal.usc.etse.inbest.blockchain;

import gal.usc.etse.inbest.exception.BlockchainException;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.web3j.crypto.Credentials;
import org.web3j.crypto.Hash;
import org.web3j.crypto.RawTransaction;
import org.web3j.crypto.TransactionEncoder;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.response.EthSendTransaction;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.protocol.exceptions.TransactionException;
import org.web3j.tx.response.TransactionReceiptProcessor;
import org.web3j.utils.Numeric;

import java.io.IOException;
import java.math.BigInteger;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

// Esta clase es para solucionar un problema con los nonces, si se quieren ejecutar dos transacciones sobre la misma
// dirección a la vez, se va a usar el mismo nonce. La transacción que se ejecute antes ganará y la otra perderá,
// siempre. Con un hilo de ejecución único que vaya ejecutando de manera secuencial las tareas de su cola esto no pasa.
@Component
@Slf4j
public class BlockchainExecutor {
    private final ExecutorService thread = Executors.newSingleThreadExecutor(
            r -> new Thread(r, "blockchain")
    );

    // Siguiente nonce de cada dirección firmante. Solo lo toca el hilo de arriba
    private final Map<String, BigInteger> nextNonce = new HashMap<>();

    private final Web3j web3j;
    private final TransactionReceiptProcessor receiptProcessor;
    private final long chainId;

    public BlockchainExecutor(
            Web3j web3j,
            TransactionReceiptProcessor receiptProcessor,
            @Value("${inbest.blockchain.chain-id}") long chainId) {
        this.web3j = web3j;
        this.receiptProcessor = receiptProcessor;
        this.chainId = chainId;
    }

    // Firma y envía en el hilo único. El futuro se completa con el hash en cuanto el nodo acepta la transacción
    public CompletableFuture<String> send(Credentials signer, RawTxSpec spec) {
        return send(signer, spec, txHash -> { });
    }

    // beforeSend recibe el hash ya calculado y se ejecuta justo antes de enviar, en el hilo único. Sirve para
    // registrarlo primero; si lanza una excepción, la transacción no se envía
    public CompletableFuture<String> send(Credentials signer, RawTxSpec spec, Consumer<String> beforeSend) {
        return CompletableFuture.supplyAsync(() -> signAndSend(signer, spec, beforeSend), thread);
    }

    // Envía y espera el recibo fuera del hilo único, para no frenar los envíos que vienen detrás
    public TransactionReceipt sendAndWait(Credentials signer, RawTxSpec spec) {
        String txHash = join(send(signer, spec));
        TransactionReceipt receipt = awaitReceipt(txHash);
        if (!receipt.isStatusOK()) {
            throw new BlockchainException("Transaction " + txHash + " reverted with status " + receipt.getStatus(),
                    null);
        }
        return receipt;
    }

    // Espera el recibo, también si la transacción se revirtió. Falla si no llega a tiempo
    public TransactionReceipt awaitReceipt(String txHash) {
        try {
            return receiptProcessor.waitForTransactionReceipt(txHash);
        } catch (IOException | TransactionException e) {
            throw new BlockchainException("Error waiting for the receipt of transaction " + txHash, e);
        }
    }

    // Espera el envío y deja pasar las excepciones de la tarea tal cual, sin el CompletionException que las envuelve
    public static String join(CompletableFuture<String> sent) {
        try {
            return sent.join();
        } catch (CompletionException e) {
            if (e.getCause() instanceof RuntimeException cause) {
                throw cause;
            }
            throw new BlockchainException("Error sending transaction", e.getCause());
        }
    }

    private String signAndSend(Credentials signer, RawTxSpec spec, Consumer<String> beforeSend) {
        String address = signer.getAddress().toLowerCase(Locale.ROOT);
        try {
            BigInteger nonce = nonceFor(address);
            BigInteger gasPrice = web3j.ethGasPrice().send().getGasPrice();
            RawTransaction raw = spec.to() == null
                    ? RawTransaction.createContractTransaction(
                            nonce, gasPrice, spec.gasLimit(), spec.value(), spec.data())
                    : RawTransaction.createTransaction(
                            nonce, gasPrice, spec.gasLimit(), spec.to(), spec.value(), spec.data());

            // El hash se calcula antes de enviar, para poder registrarlo antes en el WAL
            String signed = Numeric.toHexString(TransactionEncoder.signMessage(raw, chainId, signer));
            String txHash = Hash.sha3(signed).toLowerCase(Locale.ROOT);
            beforeSend.accept(txHash);

            EthSendTransaction response = web3j.ethSendRawTransaction(signed).send();
            if (response.hasError()) {
                throw new BlockchainException("Node rejected transaction " + txHash + " from " + address
                        + " with nonce " + nonce + ": " + response.getError().getMessage(), null);
            }
            nextNonce.put(address, nonce.add(BigInteger.ONE));
            log.info("Sent transaction {} from {} with nonce {}", txHash, address, nonce);
            return txHash;
        } catch (IOException | RuntimeException e) {
            // No se sabe si el nodo llegó a aceptarla, así que el nonce se vuelve a leer en el siguiente envío
            nextNonce.remove(address);
            if (e instanceof BlockchainException be) {
                throw be;
            }
            throw new BlockchainException("Error sending transaction from " + address, e);
        }
    }

    private BigInteger nonceFor(String address) throws IOException {
        BigInteger nonce = nextNonce.get(address);
        if (nonce == null) {
            nonce = web3j.ethGetTransactionCount(address, DefaultBlockParameterName.PENDING)
                    .send().getTransactionCount();
            nextNonce.put(address, nonce);
        }
        return nonce;
    }

    @PreDestroy
    void shutdown() {
        thread.shutdown();
    }
}
