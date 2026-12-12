package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.blockchain.BlockchainExecutor;
import gal.usc.etse.inbest.blockchain.DeployedToken;
import gal.usc.etse.inbest.blockchain.TokenTransactions;
import gal.usc.etse.inbest.blockchain.contract.SimulatedToken;
import gal.usc.etse.inbest.exception.BlockchainException;
import gal.usc.etse.inbest.exception.BlockchainPersistenceInconsistencyException;
import gal.usc.etse.inbest.model.entity.Token;
import gal.usc.etse.inbest.model.entity.User;
import gal.usc.etse.inbest.repository.TokenRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.validation.annotation.Validated;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.tx.TransactionManager;
import org.web3j.tx.gas.ContractGasProvider;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.util.Locale;
import java.util.Optional;

@Service
@Validated
@Slf4j
public class TokenService {
    private static final int TOKEN_DECIMALS = 18;

    private final TokenRepository tokenRepository;
    private final Web3j web3j;
    private final BlockchainExecutor blockchainExecutor;
    private final TransactionManager readonlyTxManager;
    private final ContractGasProvider contractGasProvider;
    private final Credentials adminCredentials;
    private final long chainId;
    private final BigInteger deployGasLimit;
    private final EventService eventService;
    private final TransactionTemplate transactionTemplate;

    public TokenService(
            TokenRepository tokenRepository,
            Web3j web3j,
            BlockchainExecutor blockchainExecutor,
            TransactionManager readonlyTransactionManager,
            ContractGasProvider contractGasProvider,
            Credentials adminCredentials,
            @Value("${inbest.blockchain.chain-id}") long chainId,
            @Value("${inbest.blockchain.deploy-gas-limit}") BigInteger deployGasLimit,
            EventService eventService,
            TransactionTemplate transactionTemplate)
    {
        this.tokenRepository = tokenRepository;
        this.web3j = web3j;
        this.blockchainExecutor = blockchainExecutor;
        this.readonlyTxManager = readonlyTransactionManager;
        this.contractGasProvider = contractGasProvider;
        this.adminCredentials = adminCredentials;
        this.chainId = chainId;
        this.deployGasLimit = deployGasLimit;
        this.eventService = eventService;
        this.transactionTemplate = transactionTemplate;
    }

    // para continuar, ahora estabas implementando el logging aquí, queda también una excepción custom,
    // eventual consistency, event log, etc., ver lo de AOP

    // Un token desplegado no cambia, así que no hace falta invalidar la caché
    @Cacheable(cacheNames = "tokens", key = "#id", unless = "#result == null")
    public Optional<Token> findById(Long id) {
        return tokenRepository.findById(id);
    }

    public boolean existsBySymbol(String symbol) {
        return tokenRepository.existsByChainIdAndSymbol(chainId, symbol);
    }

    // Esto podría ser una transacción heterogénea. La fuente de verdad es la blockchain, la base de datos debe
    // describir el estado de la blockchain, por lo que sea eventualmente consistente es aceptable (de momento no
    // lo es)
    public Token deployToken(
            User user,
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Size(max = 20) String symbol,
            String description,
            @NotNull @Positive BigDecimal initialSupply)
    {
        DeployedToken deployedToken = deploy(user, name, symbol, initialSupply);
        try {
            // Transacción que envuelve el guardado del token creado y el evento
            return transactionTemplate.execute(status -> save(user, deployedToken, description));
        } catch (Exception e) {
            // TODO: evento error creando token
            // TODO: el objetivo es que el sistema se recupere solo de la inconsistencia, añadir a cola?
            log.error("Error saving the token {} ({}) to the database, leaving inconsistent state between blockchain " +
                    "and database", name, symbol);
            throw new BlockchainPersistenceInconsistencyException("Error saving the token " + symbol +
                    " to the database", e);
        }
    }

    // Despliega el token en la blockchain y emite toda la supply, sin tocar la base de datos
    public DeployedToken deploy(
            User user,
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Size(max = 20) String symbol,
            @NotNull @Positive BigDecimal initialSupply)
    {
        // TODO: evento preparación creación de token
        log.info("User {} is deploying token {} ({})", user.getId(), name, symbol);
        // La emisión llega en tokens y el contrato la recibe en unidades mínimas
        BigInteger initialSupplyUnits = initialSupply.movePointRight(TOKEN_DECIMALS).toBigIntegerExact();
        TransactionReceipt receipt;
        try {
            // La emisión inicial va a la wallet del sistema, que usa la cuenta admin
            String admin = adminCredentials.getAddress();
            receipt = blockchainExecutor.sendAndWait(adminCredentials, TokenTransactions.deploy(
                    name, symbol, admin, admin, initialSupplyUnits, deployGasLimit));
        } catch (BlockchainException e) {
            throw new BlockchainException("Error deploying the token " + symbol, e);
        }
        String address = receipt.getContractAddress().toLowerCase(Locale.ROOT);
        String txHash = receipt.getTransactionHash().toLowerCase(Locale.ROOT);

        short decimals;
        try {
            decimals = SimulatedToken.load(address, web3j, readonlyTxManager, contractGasProvider)
                    .decimals().send().shortValueExact();
        } catch (Exception e) {
            throw new BlockchainException("Error getting token " + symbol + " details", e);
        }
        // TODO: evento token creado en la blockchain
        log.info("Token {} ({}) successfully deployed in blockchain", name, symbol);

        return new DeployedToken(name, symbol, address, decimals, initialSupplyUnits, txHash);
    }

    // Guarda un token desplegado y su evento. Si quien llama ya tiene una transacción, se une a ella
    @Transactional
    public Token save(User user, DeployedToken deployedToken, String description) {
        log.info("Saving token {} ({}) to the database", deployedToken.name(), deployedToken.symbol());
        Token createdToken = new Token(chainId, deployedToken.contractAddress(), deployedToken.name(),
                deployedToken.symbol());
        createdToken.setDecimals(deployedToken.decimals());
        createdToken.setDescription(description);

        Token savedToken = tokenRepository.save(createdToken);
        eventService.logTokenDeployEvent(user, savedToken, deployedToken.txHash());
        return savedToken;
    }
}
