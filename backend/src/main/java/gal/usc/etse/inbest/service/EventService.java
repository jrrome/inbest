package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.exception.EventLogException;
import gal.usc.etse.inbest.model.entity.*;
import gal.usc.etse.inbest.repository.EventRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.validation.annotation.Validated;
import org.web3j.protocol.core.methods.response.TransactionReceipt;

import java.math.BigInteger;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@Validated
@Slf4j
public class EventService {
    private final EventRepository eventRepository;

    public EventService(EventRepository eventRepository) {this.eventRepository = eventRepository;}

    public void logBlockchainEvent(EventType eventType, User actorUser, EntityType entityType, Long entityId,
                                    String txHash, Long chainId, Map<String, Object> details) {
        try {
            eventRepository.save(new Event(eventType, actorUser, entityType, entityId, txHash, chainId, details));
            log.info("{} event logged", eventType);
        } catch (Exception e) {
            throw new EventLogException("Error logging " + eventType + " event", e);
        }
    }

    public void logTokenDeployEvent(User actorUser, Token token, String txHash) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("name", token.getName());
        details.put("symbol", token.getSymbol());
        details.put("contractAddress", token.getContractAddress());
        details.put("createdAt", token.getCreatedAt());
        details.put("decimals", token.getDecimals());
        details.put("description", token.getDescription());
        logBlockchainEvent(EventType.TOKEN_DEPLOY, actorUser, EntityType.TOKEN, token.getId(), txHash,
                token.getChainId(), details);
    }

    public void logWalletCreateEvent(User actorUser, Wallet wallet) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("address", wallet.getAddress());
        details.put("name", wallet.getName());
        details.put("kekVersion", wallet.getKekVersion());
        logBlockchainEvent(EventType.WALLET_CREATE, actorUser, EntityType.WALLET, wallet.getId(), null,
                wallet.getChainId(), details);
    }

    public void logSettlement(Trade trade, TransactionReceipt receipt) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("assetId", trade.getBuyOrder().getAsset().getId());
        details.put("quantity", trade.getQuantity().toString());
        details.put("gasUsed", receipt.getGasUsed().toString());
        // Un trade fallido se compensa en la misma transacción que registra este evento
        if (!receipt.isStatusOK()) {
            details.put("compensated", true);
        }
        EventType type = receipt.isStatusOK() ? EventType.SETTLEMENT_CONFIRMED : EventType.SETTLEMENT_FAILED;
        logBlockchainEvent(type, null, EntityType.TRADE, trade.getId(), trade.getTxHash(), trade.getChainId(),
                details);
    }

    public void logTopUp(Long walletId, Long chainId, BigInteger wei, String txHash) {
        logBlockchainEvent(EventType.TOP_UP_SENT, null, EntityType.WALLET, walletId, txHash, chainId,
                Map.of("wei", wei.toString()));
    }
}
