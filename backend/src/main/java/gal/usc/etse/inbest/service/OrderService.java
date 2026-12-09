package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.exception.OrderNotOpenException;
import gal.usc.etse.inbest.exception.OrderRejectedException;
import gal.usc.etse.inbest.exception.OrderRejectedException.Reason;
import gal.usc.etse.inbest.exception.ResourceNotFoundException;
import gal.usc.etse.inbest.model.dto.CreateOrderRequest;
import gal.usc.etse.inbest.model.entity.Asset;
import gal.usc.etse.inbest.model.entity.CashAccount;
import gal.usc.etse.inbest.model.entity.Order;
import gal.usc.etse.inbest.model.entity.OrderSide;
import gal.usc.etse.inbest.model.entity.OrderStatus;
import gal.usc.etse.inbest.model.entity.Position;
import gal.usc.etse.inbest.model.entity.User;
import gal.usc.etse.inbest.model.entity.Wallet;
import gal.usc.etse.inbest.repository.AssetRepository;
import gal.usc.etse.inbest.repository.CashAccountRepository;
import gal.usc.etse.inbest.repository.OrderRepository;
import gal.usc.etse.inbest.repository.PositionRepository;
import gal.usc.etse.inbest.repository.WalletRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Optional;
import java.util.function.Supplier;

@Slf4j
@Service
public class OrderService {

    private static final int MAX_ATTEMPTS = 3;

    private final OrderRepository repository;
    private final AssetRepository assetRepository;
    private final WalletRepository walletRepository;
    private final CashAccountRepository cashAccountRepository;
    private final PositionRepository positionRepository;
    private final MatchingEngine matchingEngine;
    private final TransactionTemplate transactionTemplate;

    public OrderService(
            OrderRepository repository,
            AssetRepository assetRepository,
            WalletRepository walletRepository,
            CashAccountRepository cashAccountRepository,
            PositionRepository positionRepository,
            MatchingEngine matchingEngine,
            TransactionTemplate transactionTemplate) {
        this.repository = repository;
        this.assetRepository = assetRepository;
        this.walletRepository = walletRepository;
        this.cashAccountRepository = cashAccountRepository;
        this.positionRepository = positionRepository;
        this.matchingEngine = matchingEngine;
        this.transactionTemplate = transactionTemplate;
    }

    //Si status es null devuelve todas las órdenes del usuario
    public Page<Order> findByUserId(Long userId, OrderStatus status, Pageable pageable) {
        if (status == null) {
            return repository.findByUser_Id(userId, pageable);
        }
        return repository.findByUser_IdAndStatus(userId, status, pageable);
    }

    public Optional<Order> findByIdAndUserId(Long id, Long userId) {
        return repository.findByIdAndUser_Id(id, userId);
    }

    public Order create(User user, CreateOrderRequest request) {
        return withRetries(() -> place(user, request));
    }

    //Cancela una orden abierta del usuario y libera lo que le quedaba reservado
    public Order cancel(Long orderId, Long userId) {
        return withRetries(() -> {
            Long assetId = repository.findAssetId(orderId, userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Order " + orderId + " not found"));
            //Con el activo bloqueado nadie más puede ejecutar ni cancelar esta orden a la vez
            assetRepository.findWithLockById(assetId);
            Order order = repository.findByIdAndUser_Id(orderId, userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Order " + orderId + " not found"));
            if (!order.getStatus().isOpen()) {
                throw new OrderNotOpenException(orderId);
            }
            matchingEngine.cancel(order);
            return order;
        });
    }

    /*
     * Cada operación bloquea el activo y, al emparejar, las cuentas de las contrapartes. Dos órdenes de activos
     * distintos pueden bloquear las mismas cuentas en orden inverso; PostgreSQL aborta una de ellas y aquí
     * se repite entera, ya que el rollback deshace todo lo que hizo
     */
    private Order withRetries(Supplier<Order> operation) {
        for (int attempt = 1; ; attempt++) {
            try {
                return transactionTemplate.execute(status -> operation.get());
            } catch (PessimisticLockingFailureException e) {
                if (attempt == MAX_ATTEMPTS) {
                    throw e;
                }
                log.warn("Lock conflict on an order operation, attempt {}", attempt);
            }
        }
    }

    private Order place(User user, CreateOrderRequest request) {
        Wallet wallet = walletRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new OrderRejectedException(Reason.WALLET_REQUIRED,
                        "Create a wallet before placing orders"));
        Asset asset = assetRepository.findWithLockById(request.assetId())
                .orElseThrow(() -> new ResourceNotFoundException("Asset " + request.assetId() + " not found"));
        if (crossesOwnOrder(user, asset, request.side(), request.price())) {
            throw new OrderRejectedException(Reason.SELF_TRADE, "The order would trade against your own open order");
        }

        Order order = new Order(user, wallet, asset, request.side(), request.quantity(), request.price());
        if (request.side() == OrderSide.BUY) {
            reserveCash(user, asset, order);
        } else {
            reserveTokens(wallet, asset, order);
        }
        repository.save(order);
        matchingEngine.match(order);
        log.info("Order {} placed by user {}: {} {} of asset {} at {}, now {}", order.getId(), user.getId(),
                order.getSide(), order.getQuantity(), asset.getId(), order.getPrice(), order.getStatus());
        return order;
    }

    private boolean crossesOwnOrder(User user, Asset asset, OrderSide side, BigDecimal price) {
        return side == OrderSide.BUY
                ? repository.existsByUser_IdAndAsset_IdAndSideAndStatusInAndPriceLessThanEqual(
                        user.getId(), asset.getId(), OrderSide.SELL, OrderStatus.OPEN, price)
                : repository.existsByUser_IdAndAsset_IdAndSideAndStatusInAndPriceGreaterThanEqual(
                        user.getId(), asset.getId(), OrderSide.BUY, OrderStatus.OPEN, price);
    }

    // Se reserva el importe al precio límite más la comisión, por si la orden opera con la plataforma
    private void reserveCash(User user, Asset asset, Order order) {
        BigDecimal reserved = MatchingEngine.cost(order.getQuantity(), order.getPrice(),
                asset.getToken().getDecimals(), RoundingMode.CEILING).add(matchingEngine.transferFee());
        CashAccount cash = cashAccountRepository.findWithLockByUser_Id(user.getId())
                .filter(account -> account.getAvailableCash().compareTo(reserved) >= 0)
                .orElseThrow(() -> new OrderRejectedException(Reason.INSUFFICIENT_CASH,
                        "Not enough available cash: the order needs " + reserved + " EUR"));
        cash.setAvailableCash(cash.getAvailableCash().subtract(reserved));
        cash.setReservedCash(cash.getReservedCash().add(reserved));
        order.setReservedCash(reserved);
    }

    private void reserveTokens(Wallet wallet, Asset asset, Order order) {
        Position position = positionRepository.findWithLockByWallet_IdAndAsset_Id(wallet.getId(), asset.getId())
                .filter(p -> p.getAvailableQuantity().compareTo(order.getQuantity()) >= 0)
                .orElseThrow(() -> new OrderRejectedException(Reason.INSUFFICIENT_TOKENS,
                        "Not enough available tokens of asset " + asset.getId()));
        position.setAvailableQuantity(position.getAvailableQuantity().subtract(order.getQuantity()));
        position.setReservedQuantity(position.getReservedQuantity().add(order.getQuantity()));
    }
}
