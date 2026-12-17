package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.model.entity.Asset;
import gal.usc.etse.inbest.model.entity.CashAccount;
import gal.usc.etse.inbest.model.entity.CashTransaction;
import gal.usc.etse.inbest.model.entity.CashTransactionType;
import gal.usc.etse.inbest.model.entity.Order;
import gal.usc.etse.inbest.model.entity.OrderSide;
import gal.usc.etse.inbest.model.entity.OrderStatus;
import gal.usc.etse.inbest.model.entity.Position;
import gal.usc.etse.inbest.model.entity.Trade;
import gal.usc.etse.inbest.model.entity.User;
import gal.usc.etse.inbest.model.entity.Wallet;
import gal.usc.etse.inbest.repository.CashAccountRepository;
import gal.usc.etse.inbest.repository.CashTransactionRepository;
import gal.usc.etse.inbest.repository.OrderRepository;
import gal.usc.etse.inbest.repository.PositionRepository;
import gal.usc.etse.inbest.repository.TradeRepository;
import gal.usc.etse.inbest.repository.UserRepository;
import gal.usc.etse.inbest.repository.WalletRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Optional;

// Emparejamiento de órdenes y creador de mercado de la plataforma (decisiones 2, 3 y 7).
// Se llama siempre con la fila del activo bloqueada, así que su libro no cambia mientras se procesa
@Slf4j
@Service
@Transactional(propagation = Propagation.MANDATORY)
public class MatchingEngine {

    static final int CASH_SCALE = 8;
    private static final BigDecimal MIN_PRICE = new BigDecimal("0.00000001");
    private static final BigDecimal TWO = BigDecimal.valueOf(2);

    private final OrderRepository orderRepository;
    private final TradeRepository tradeRepository;
    private final PositionRepository positionRepository;
    private final CashAccountRepository cashAccountRepository;
    private final CashTransactionRepository cashTransactionRepository;
    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final BigDecimal transferFee;
    private volatile Long systemUserId;

    public MatchingEngine(
            OrderRepository orderRepository,
            TradeRepository tradeRepository,
            PositionRepository positionRepository,
            CashAccountRepository cashAccountRepository,
            CashTransactionRepository cashTransactionRepository,
            UserRepository userRepository,
            WalletRepository walletRepository,
            @Value("${inbest.fees.transfer}") BigDecimal transferFee) {
        this.orderRepository = orderRepository;
        this.tradeRepository = tradeRepository;
        this.positionRepository = positionRepository;
        this.cashAccountRepository = cashAccountRepository;
        this.cashTransactionRepository = cashTransactionRepository;
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.transferFee = transferFee;
    }

    // Euros de quantity unidades mínimas a price euros por token entero
    static BigDecimal cost(BigInteger quantity, BigDecimal price, int decimals, RoundingMode rounding) {
        return new BigDecimal(quantity).movePointLeft(decimals).multiply(price).setScale(CASH_SCALE, rounding);
    }

    public BigDecimal transferFee() {
        return transferFee;
    }

    public boolean isPlatform(User user) {
        if (systemUserId == null) {
            systemUserId = systemUser().getId();
        }
        return systemUserId.equals(user.getId());
    }

    /*
     * Empareja la orden recién creada con el libro. Cada trade contra la plataforma mueve el precio de referencia y
     * hace que recotice; sus órdenes nuevas también pueden cruzar con órdenes que ya estaban en el libro, así que
     * se procesan en cola hasta que ninguna cruza. Termina porque cada trade consume cantidad que ya existía
     */
    public void match(Order incoming) {
        Deque<Order> takers = new ArrayDeque<>();
        takers.add(incoming);
        while (!takers.isEmpty()) {
            Order taker = takers.poll();
            while (taker.getStatus().isOpen()) {
                Optional<Order> maker = bestCrossing(taker);
                if (maker.isEmpty()) {
                    break;
                }
                if (execute(taker, maker.get())) {
                    takers.addAll(requote(taker.getAsset()));
                }
            }
        }
    }

    // Cancela las órdenes abiertas de la plataforma en el activo y coloca un bid y un ask nuevos alrededor del
    // precio de referencia, limitados por max_quote_size y por su inventario o su efectivo
    public List<Order> requote(Asset asset) {
        User system = systemUser();
        Wallet wallet = walletRepository.findByUser_Id(system.getId())
                .orElseThrow(() -> new IllegalStateException("The system user has no wallet"));
        orderRepository.findByUser_IdAndAsset_IdAndStatusIn(system.getId(), asset.getId(), OrderStatus.OPEN)
                .forEach(this::cancel);

        int decimals = asset.getToken().getDecimals();
        BigDecimal halfSpread = asset.getSpread().divide(TWO);
        BigDecimal askPrice = asset.getPrice().multiply(BigDecimal.ONE.add(halfSpread))
                .setScale(CASH_SCALE, RoundingMode.CEILING);
        BigDecimal bidPrice = asset.getPrice().multiply(BigDecimal.ONE.subtract(halfSpread))
                .setScale(CASH_SCALE, RoundingMode.FLOOR);
        List<Order> placed = new ArrayList<>();

        Optional<Position> inventory = positionRepository.findWithLockByWallet_IdAndAsset_Id(wallet.getId(), asset.getId());
        BigInteger askQuantity = inventory.map(Position::getAvailableQuantity).orElse(BigInteger.ZERO)
                .min(asset.getMaxQuoteSize());
        if (askQuantity.signum() > 0) {
            Position position = inventory.get();
            position.setAvailableQuantity(position.getAvailableQuantity().subtract(askQuantity));
            position.setReservedQuantity(position.getReservedQuantity().add(askQuantity));
            placed.add(orderRepository.save(new Order(system, wallet, asset, OrderSide.SELL, askQuantity, askPrice)));
        }

        if (bidPrice.signum() > 0) {
            CashAccount cash = lockCash(system);
            BigInteger bidQuantity = cash.getAvailableCash().movePointRight(decimals)
                    .divide(bidPrice, 0, RoundingMode.DOWN).toBigInteger()
                    .min(asset.getMaxQuoteSize());
            if (bidQuantity.signum() > 0) {
                BigDecimal reserved = cost(bidQuantity, bidPrice, decimals, RoundingMode.CEILING);
                cash.setAvailableCash(cash.getAvailableCash().subtract(reserved));
                cash.setReservedCash(cash.getReservedCash().add(reserved));
                Order bid = new Order(system, wallet, asset, OrderSide.BUY, bidQuantity, bidPrice);
                bid.setReservedCash(reserved);
                placed.add(orderRepository.save(bid));
            }
        }

        log.debug("Platform requoted asset {} at {}: bid {}, ask {}", asset.getId(), asset.getPrice(), bidPrice, askPrice);
        return placed;
    }

    // Cancela una orden abierta y devuelve a disponible lo que tuviera reservado
    public void cancel(Order order) {
        if (order.getSide() == OrderSide.BUY) {
            releaseCash(order);
        } else {
            BigInteger remaining = remaining(order);
            Position position = lockPosition(order.getWallet(), order.getAsset());
            position.setReservedQuantity(position.getReservedQuantity().subtract(remaining));
            position.setAvailableQuantity(position.getAvailableQuantity().add(remaining));
        }
        order.setStatus(OrderStatus.CANCELLED);
    }

    private Optional<Order> bestCrossing(Order taker) {
        Long assetId = taker.getAsset().getId();
        Long userId = taker.getUser().getId();
        List<Order> found = taker.getSide() == OrderSide.BUY
                ? orderRepository.findSellsAtOrBelow(assetId, OrderSide.SELL, taker.getPrice(), userId,
                        OrderStatus.OPEN, Limit.of(1))
                : orderRepository.findBuysAtOrAbove(assetId, OrderSide.BUY, taker.getPrice(), userId,
                        OrderStatus.OPEN, Limit.of(1));
        return found.stream().findFirst();
    }

    /*
     * Ejecuta un trade al precio de la orden que ya estaba en el libro. El importe se redondea hacia abajo, así que
     * la suma de los trades de una compra nunca supera lo que se le reservó. La liquidación en la blockchain se hace
     * después, fuera de esta transacción, así que lo que recibe cada parte queda pendiente hasta que se confirma
     * (SettlementLedger). Devuelve si una de las dos órdenes es de la plataforma
     */
    private boolean execute(Order taker, Order maker) {
        Order buy = taker.getSide() == OrderSide.BUY ? taker : maker;
        Order sell = buy == taker ? maker : taker;
        Asset asset = taker.getAsset();
        BigInteger quantity = remaining(taker).min(remaining(maker));
        BigDecimal price = maker.getPrice();
        BigDecimal amount = cost(quantity, price, asset.getToken().getDecimals(), RoundingMode.DOWN);

        Trade trade = tradeRepository.save(new Trade(buy, sell, quantity, price, asset.getToken().getChainId()));

        CashAccount buyerCash = lockCash(buy.getUser());
        buy.setReservedCash(buy.getReservedCash().subtract(amount));
        buyerCash.setReservedCash(buyerCash.getReservedCash().subtract(amount));
        record(buyerCash, CashTransactionType.BUY, amount, trade);
        Position buyerPosition = lockPosition(buy.getWallet(), asset);
        buyerPosition.setPendingQuantity(buyerPosition.getPendingQuantity().add(quantity));

        Position sellerPosition = lockPosition(sell.getWallet(), asset);
        sellerPosition.setReservedQuantity(sellerPosition.getReservedQuantity().subtract(quantity));
        CashAccount sellerCash = lockCash(sell.getUser());
        sellerCash.setPendingCash(sellerCash.getPendingCash().add(amount));
        record(sellerCash, CashTransactionType.SELL, amount, trade);

        boolean platformSells = isPlatform(sell.getUser());
        boolean platformBuys = isPlatform(buy.getUser());
        if (platformSells) {
            if (!buy.isFeeCharged()) {
                chargeBuyFee(buy, buyerCash, sellerCash, trade);
            }
        } else if (!sell.isFeeCharged()) {
            chargeSellFee(sell, sellerCash, platformBuys ? buyerCash : lockCash(systemUser()), amount, trade);
        }

        fill(buy, quantity);
        fill(sell, quantity);
        if (platformSells || platformBuys) {
            applyPriceImpact(asset, quantity, platformSells);
        }
        log.info("Trade {}: {} units of asset {} at {} (buy order {}, sell order {})",
                trade.getId(), quantity, asset.getId(), price, buy.getId(), sell.getId());
        return platformSells || platformBuys;
    }

    /*
     * Cada transferencia en la blockchain paga una comisión por orden, que se abona a la plataforma porque ella pone el
     * gas: si vende la plataforma, el comprador; si vende un usuario, el vendedor. La de compra ya está dentro de lo
     * reservado al crear la orden
     */
    private void chargeBuyFee(Order buy, CashAccount buyerCash, CashAccount platformCash, Trade trade) {
        buy.setFeeCharged(true);
        if (transferFee.signum() == 0) {
            return;
        }
        buy.setReservedCash(buy.getReservedCash().subtract(transferFee));
        buyerCash.setReservedCash(buyerCash.getReservedCash().subtract(transferFee));
        payFee(buyerCash, platformCash, transferFee, trade);
    }

    // La de venta se descuenta de lo que cobra el vendedor en el primer trade; si no llega, se cobra lo que haya
    private void chargeSellFee(Order sell, CashAccount sellerCash, CashAccount platformCash, BigDecimal amount,
                               Trade trade) {
        sell.setFeeCharged(true);
        BigDecimal fee = transferFee.min(amount);
        if (fee.signum() == 0) {
            return;
        }
        sellerCash.setPendingCash(sellerCash.getPendingCash().subtract(fee));
        payFee(sellerCash, platformCash, fee, trade);
    }

    private void payFee(CashAccount payer, CashAccount platformCash, BigDecimal fee, Trade trade) {
        record(payer, CashTransactionType.FEE, fee, trade);
        platformCash.setPendingCash(platformCash.getPendingCash().add(fee));
        record(platformCash, CashTransactionType.FEE_INCOME, fee, trade);
    }

    private void fill(Order order, BigInteger quantity) {
        order.setFilledQuantity(order.getFilledQuantity().add(quantity));
        if (remaining(order).signum() == 0) {
            order.setStatus(OrderStatus.FILLED);
            releaseCash(order);
        } else {
            order.setStatus(OrderStatus.PARTIALLY_FILLED);
        }
    }

    // Lo que queda reservado al terminar una compra es la comisión no cobrada y lo ahorrado al operar por debajo
    // del límite o por el redondeo
    private void releaseCash(Order order) {
        BigDecimal rest = order.getReservedCash();
        if (rest.signum() == 0) {
            return;
        }
        CashAccount cash = lockCash(order.getUser());
        cash.setReservedCash(cash.getReservedCash().subtract(rest));
        cash.setAvailableCash(cash.getAvailableCash().add(rest));
        order.setReservedCash(BigDecimal.ZERO);
    }

    // Si la plataforma vende q, precio × (1 + k·q/Q0); si compra, precio × (1 − k·q/Q0)
    private void applyPriceImpact(Asset asset, BigInteger quantity, boolean platformSells) {
        BigDecimal fraction = asset.getPriceImpact().multiply(new BigDecimal(quantity))
                .divide(new BigDecimal(asset.getInitialSupply()), MathContext.DECIMAL64);
        BigDecimal factor = platformSells ? BigDecimal.ONE.add(fraction) : BigDecimal.ONE.subtract(fraction);
        BigDecimal price = asset.getPrice().multiply(factor).setScale(CASH_SCALE, RoundingMode.HALF_UP);
        asset.setPrice(price.max(MIN_PRICE));
    }

    // El importe puede redondear a 0 en cantidades muy pequeñas, y amount tiene que ser positivo
    private void record(CashAccount account, CashTransactionType type, BigDecimal amount, Trade trade) {
        if (amount.signum() > 0) {
            cashTransactionRepository.save(new CashTransaction(account, type, amount, trade));
        }
    }

    private CashAccount lockCash(User user) {
        return cashAccountRepository.findWithLockByUser_Id(user.getId())
                .orElseGet(() -> cashAccountRepository.save(new CashAccount(user)));
    }

    private Position lockPosition(Wallet wallet, Asset asset) {
        return positionRepository.findWithLockByWallet_IdAndAsset_Id(wallet.getId(), asset.getId())
                .orElseGet(() -> positionRepository.save(new Position(wallet, asset)));
    }

    private static BigInteger remaining(Order order) {
        return order.getQuantity().subtract(order.getFilledQuantity());
    }

    private User systemUser() {
        return userRepository.findByAuthenticationId(SystemAccountInitializer.AUTHENTICATION_ID)
                .orElseThrow(() -> new IllegalStateException("The system user does not exist"));
    }
}
