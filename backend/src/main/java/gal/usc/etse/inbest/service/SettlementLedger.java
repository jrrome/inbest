package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.model.entity.CashAccount;
import gal.usc.etse.inbest.model.entity.CashTransaction;
import gal.usc.etse.inbest.model.entity.CashTransactionType;
import gal.usc.etse.inbest.model.entity.Position;
import gal.usc.etse.inbest.model.entity.Trade;
import gal.usc.etse.inbest.repository.AssetRepository;
import gal.usc.etse.inbest.repository.CashAccountRepository;
import gal.usc.etse.inbest.repository.CashTransactionRepository;
import gal.usc.etse.inbest.repository.PositionRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/*
 * Cierra en la base de datos la liquidación de un trade (decisión 5). El emparejamiento deja como pendiente lo que
 * recibe cada parte: los tokens del comprador y los euros del vendedor y de la plataforma. Si la transferencia se
 * confirma, lo pendiente pasa a disponible. Si se revierte, el trade se compensa: cada cuenta recupera lo que pagó y
 * pierde lo que cobró. Como nadie ha podido gastar ni vender lo pendiente, la compensación siempre se puede hacer
 */
@Slf4j
@Service
@Transactional(propagation = Propagation.MANDATORY)
public class SettlementLedger {

    private final AssetRepository assetRepository;
    private final PositionRepository positionRepository;
    private final CashAccountRepository cashAccountRepository;
    private final CashTransactionRepository cashTransactionRepository;

    public SettlementLedger(
            AssetRepository assetRepository,
            PositionRepository positionRepository,
            CashAccountRepository cashAccountRepository,
            CashTransactionRepository cashTransactionRepository) {
        this.assetRepository = assetRepository;
        this.positionRepository = positionRepository;
        this.cashAccountRepository = cashAccountRepository;
        this.cashTransactionRepository = cashTransactionRepository;
    }

    // Lo que pagó una cuenta en el trade (sale de lo reservado) y lo que cobró (entró como pendiente)
    private record CashEntry(CashAccount account, BigDecimal paid, BigDecimal received) {
    }

    public void confirm(Trade trade) {
        lockAsset(trade);
        Position bought = buyerPosition(trade);
        bought.setPendingQuantity(bought.getPendingQuantity().subtract(trade.getQuantity()));
        bought.setAvailableQuantity(bought.getAvailableQuantity().add(trade.getQuantity()));

        for (CashEntry entry : cashEntries(trade)) {
            CashAccount account = entry.account();
            account.setPendingCash(account.getPendingCash().subtract(entry.received()));
            account.setAvailableCash(account.getAvailableCash().add(entry.received()));
        }
        trade.markConfirmed();
    }

    // Transacción compensatoria: el comprador pierde los tokens pendientes, el vendedor recupera los que no salieron
    // de su wallet y cada cuenta deja un único movimiento con el neto
    public void reverse(Trade trade) {
        lockAsset(trade);
        Position bought = buyerPosition(trade);
        bought.setPendingQuantity(bought.getPendingQuantity().subtract(trade.getQuantity()));
        Position sold = positionRepository.findWithLockByWallet_IdAndAsset_Id(
                        trade.getSellOrder().getWallet().getId(), assetId(trade))
                .orElseThrow(() -> new IllegalStateException("Trade " + trade.getId() + " has no seller position"));
        sold.setAvailableQuantity(sold.getAvailableQuantity().add(trade.getQuantity()));

        for (CashEntry entry : cashEntries(trade)) {
            CashAccount account = entry.account();
            account.setPendingCash(account.getPendingCash().subtract(entry.received()));
            account.setAvailableCash(account.getAvailableCash().add(entry.paid()));
            BigDecimal net = entry.paid().subtract(entry.received());
            if (net.signum() > 0) {
                cashTransactionRepository.save(new CashTransaction(account, CashTransactionType.REFUND, net, trade));
            } else if (net.signum() < 0) {
                cashTransactionRepository.save(
                        new CashTransaction(account, CashTransactionType.REVERSAL, net.negate(), trade));
            }
        }
        trade.markFailed();
        log.warn("Trade {} reversed in the database: {} units back to sell order {}", trade.getId(),
                trade.getQuantity(), trade.getSellOrder().getId());
    }

    /*
     * Agrupa los movimientos del trade por cuenta. La comisión del vendedor se descontó de lo que cobra, así que
     * resta de lo pendiente; la del comprador salió de lo reservado, igual que el importe de la compra
     */
    private List<CashEntry> cashEntries(Trade trade) {
        // Las cuentas se bloquean antes de cargar los movimientos, para leer su saldo ya bloqueado
        Map<Long, CashAccount> accounts = new HashMap<>();
        for (Long id : cashTransactionRepository.findCashAccountIdsByTradeId(trade.getId())) {
            accounts.put(id, cashAccountRepository.findWithLockById(id).orElseThrow());
        }
        Long sellerId = trade.getSellOrder().getUser().getId();
        Map<Long, BigDecimal[]> totals = new HashMap<>();
        for (CashTransaction tx : cashTransactionRepository.findByTrade_Id(trade.getId())) {
            CashAccount account = accounts.get(tx.getCashAccount().getId());
            BigDecimal[] paidAndReceived = totals.computeIfAbsent(account.getId(),
                    id -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            switch (tx.getType()) {
                case BUY -> paidAndReceived[0] = paidAndReceived[0].add(tx.getAmount());
                case SELL, FEE_INCOME -> paidAndReceived[1] = paidAndReceived[1].add(tx.getAmount());
                case FEE -> {
                    if (account.getUser().getId().equals(sellerId)) {
                        paidAndReceived[1] = paidAndReceived[1].subtract(tx.getAmount());
                    } else {
                        paidAndReceived[0] = paidAndReceived[0].add(tx.getAmount());
                    }
                }
                default -> throw new IllegalStateException(
                        "Trade " + trade.getId() + " already has a " + tx.getType() + " movement");
            }
        }
        return totals.entrySet().stream()
                .map(e -> new CashEntry(accounts.get(e.getKey()), e.getValue()[0], e.getValue()[1]))
                .toList();
    }

    // Igual que el emparejamiento, primero el activo: así no se cruza con un trade nuevo del mismo libro
    private void lockAsset(Trade trade) {
        assetRepository.findWithLockById(assetId(trade)).orElseThrow();
    }

    private Position buyerPosition(Trade trade) {
        return positionRepository.findWithLockByWallet_IdAndAsset_Id(trade.getBuyOrder().getWallet().getId(),
                        assetId(trade))
                .orElseThrow(() -> new IllegalStateException("Trade " + trade.getId() + " has no buyer position"));
    }

    private static Long assetId(Trade trade) {
        return trade.getBuyOrder().getAsset().getId();
    }
}
