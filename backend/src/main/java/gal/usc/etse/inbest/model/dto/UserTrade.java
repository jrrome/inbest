package gal.usc.etse.inbest.model.dto;

import gal.usc.etse.inbest.model.entity.OrderSide;
import gal.usc.etse.inbest.model.entity.SettlementStatus;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.OffsetDateTime;

// Trade visto por uno de sus participantes: side dice si compró o vendió, y orderId es su orden
public record UserTrade(
    Long id,
    Long assetId,
    OrderSide side,
    Long orderId,
    BigInteger quantity,
    BigDecimal price,
    SettlementStatus settlementStatus,
    Long chainId,
    String txHash,
    OffsetDateTime confirmedAt,
    OffsetDateTime executedAt
) {

    public static UserTrade from(gal.usc.etse.inbest.model.entity.Trade trade, Long userId) {
        var buyOrder = trade.getBuyOrder();
        boolean isBuyer = buyOrder.getUser().getId().equals(userId);
        var order = isBuyer ? buyOrder : trade.getSellOrder();

        return new UserTrade(
            trade.getId(),
            order.getAsset().getId(),
            isBuyer ? OrderSide.BUY : OrderSide.SELL,
            order.getId(),
            trade.getQuantity(),
            trade.getPrice(),
            trade.getSettlementStatus(),
            trade.getChainId(),
            trade.getTxHash(),
            trade.getConfirmedAt(),
            trade.getExecutedAt()
        );
    }
}
