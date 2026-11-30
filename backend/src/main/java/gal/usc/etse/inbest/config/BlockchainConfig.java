package gal.usc.etse.inbest.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.http.HttpService;
import org.web3j.tx.ReadonlyTransactionManager;
import org.web3j.tx.TransactionManager;
import org.web3j.tx.gas.ContractGasProvider;
import org.web3j.tx.gas.DefaultGasProvider;
import org.web3j.tx.response.PollingTransactionReceiptProcessor;
import org.web3j.tx.response.TransactionReceiptProcessor;

// Configuration le dice a Spring que aquí se define como se crean algunos Beans
// para que él posteriormente los pueda crear e inyectar a las clases que los pidan
@Configuration
public class BlockchainConfig {
    // Con esto se declara la función como receta. destroyMethod indica que se ejecute
    // web3j.shutdown() al terminar
    @Bean(destroyMethod = "shutdown")
    Web3j web3j(@Value("${inbest.blockchain.rpc-url}") String rpcUrl) {
        return Web3j.build(new HttpService(rpcUrl));
    }

    @Bean
    Credentials adminCredentials(@Value("${inbest.blockchain.admin-private-key}") String adminPrivateKey) {
        return Credentials.create(adminPrivateKey);
    }

    // Solo para lecturas (eth_call). Las escrituras van por BlockchainExecutor, que gestiona el nonce
    @Bean
    TransactionManager readonlyTransactionManager(Web3j web3j, Credentials adminCredentials) {
        return new ReadonlyTransactionManager(web3j, adminCredentials.getAddress());
    }

    @Bean
    TransactionReceiptProcessor transactionReceiptProcessor(
            Web3j web3j,
            @Value("${inbest.blockchain.receipt-poll-interval-ms}") long pollIntervalMs,
            @Value("${inbest.blockchain.receipt-poll-attempts}") int pollAttempts)
    {
        return new PollingTransactionReceiptProcessor(web3j, pollIntervalMs, pollAttempts);
    }

    @Bean
    ContractGasProvider contractGasProvider() {
        return new DefaultGasProvider();
    }
}
