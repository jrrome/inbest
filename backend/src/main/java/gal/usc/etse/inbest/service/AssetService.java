package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.blockchain.DeployedToken;
import gal.usc.etse.inbest.exception.BlockchainPersistenceInconsistencyException;
import gal.usc.etse.inbest.exception.InvalidPatchException;
import gal.usc.etse.inbest.exception.ResourceNotFoundException;
import gal.usc.etse.inbest.exception.TokenSymbolAlreadyExistsException;
import gal.usc.etse.inbest.model.dto.CreateAssetRequest;
import gal.usc.etse.inbest.model.dto.OrderBook;
import gal.usc.etse.inbest.model.dto.PatchOperation;
import gal.usc.etse.inbest.model.dto.PriceCandle;
import gal.usc.etse.inbest.model.dto.PriceInterval;
import gal.usc.etse.inbest.model.entity.Asset;
import gal.usc.etse.inbest.model.entity.Order;
import gal.usc.etse.inbest.model.entity.OrderSide;
import gal.usc.etse.inbest.model.entity.OrderStatus;
import gal.usc.etse.inbest.model.entity.Position;
import gal.usc.etse.inbest.model.entity.Token;
import gal.usc.etse.inbest.model.entity.Trade;
import gal.usc.etse.inbest.model.entity.User;
import gal.usc.etse.inbest.model.entity.Wallet;
import gal.usc.etse.inbest.repository.AssetRepository;
import gal.usc.etse.inbest.repository.OrderRepository;
import gal.usc.etse.inbest.repository.PositionRepository;
import gal.usc.etse.inbest.repository.PriceLevel;
import gal.usc.etse.inbest.repository.TradeRepository;
import gal.usc.etse.inbest.repository.WalletRepository;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
public class AssetService {

    //Estados en los que una orden sigue en el libro
    private static final List<OrderStatus> OPEN_STATUSES =
            Arrays.stream(OrderStatus.values()).filter(OrderStatus::isOpen).toList();

    private final AssetRepository repository;
    private final OrderRepository orderRepository;
    private final TradeRepository tradeRepository;
    private final PositionRepository positionRepository;
    private final WalletRepository walletRepository;
    private final TokenService tokenService;
    private final MatchingEngine matchingEngine;
    private final TransactionTemplate transactionTemplate;
    private final Validator validator;

    public AssetService(AssetRepository repository, OrderRepository orderRepository, TradeRepository tradeRepository,
                        PositionRepository positionRepository, WalletRepository walletRepository,
                        TokenService tokenService, MatchingEngine matchingEngine,
                        TransactionTemplate transactionTemplate, Validator validator) {
        this.repository = repository;
        this.orderRepository = orderRepository;
        this.tradeRepository = tradeRepository;
        this.positionRepository = positionRepository;
        this.walletRepository = walletRepository;
        this.tokenService = tokenService;
        this.matchingEngine = matchingEngine;
        this.transactionTemplate = transactionTemplate;
        this.validator = validator;
    }

    public Page<Asset> findAll(Pageable pageable) {
        return repository.findAll(pageable);
    }

    public Optional<Asset> findById(Long id) {
        return repository.findById(id);
    }

    //Despliega el token y guarda el activo. El despliegue va fuera de la transacción porque puede tardar segundos,
    //así que todo lo que se puede comprobar se comprueba antes: un contrato desplegado ya no se puede deshacer
    public Asset create(User user, CreateAssetRequest request) {
        if (tokenService.existsBySymbol(request.symbol())) {
            throw new TokenSymbolAlreadyExistsException(request.symbol());
        }
        Wallet systemWallet = walletRepository.findByUser_AuthenticationId(SystemAccountInitializer.AUTHENTICATION_ID)
                .orElseThrow(() -> new IllegalStateException("System wallet not found"));

        DeployedToken deployedToken = tokenService.deploy(
                user, request.name(), request.symbol(), request.initialSupply());
        try {
            return transactionTemplate.execute(status -> save(user, request, deployedToken, systemWallet));
        } catch (Exception e) {
            log.error("Error saving the asset {} ({}) to the database, leaving inconsistent state between blockchain " +
                    "and database", request.name(), request.symbol());
            throw new BlockchainPersistenceInconsistencyException("Error saving the asset " + request.symbol() +
                    " to the database", e);
        }
    }

    /*
     * Corrige los parámetros de mercado del activo con JSON Patch. Solo se admite replace sobre los campos que el
     * admin puede cambiar; el resto del activo sale del token y no se toca. Después la plataforma recotiza con los
     * valores nuevos, y sus órdenes pueden cruzar con las que ya estaban en el libro
     */
    public Asset patch(Long assetId, List<PatchOperation> operations) {
        return transactionTemplate.execute(status -> {
            Asset asset = repository.findWithLockById(assetId)
                    .orElseThrow(() -> new ResourceNotFoundException("Asset " + assetId + " not found"));
            operations.forEach(operation -> apply(asset, operation));
            Set<ConstraintViolation<Asset>> violations = validator.validate(asset);
            if (!violations.isEmpty()) {
                throw new InvalidPatchException(violations.stream()
                        .map(v -> v.getPropertyPath() + " " + v.getMessage())
                        .collect(Collectors.joining(", ")));
            }
            matchingEngine.requote(asset).forEach(matchingEngine::match);
            log.info("Asset {} patched: price {}, spread {}, price impact {}, max quote size {}", asset.getId(),
                    asset.getPrice(), asset.getSpread(), asset.getPriceImpact(), asset.getMaxQuoteSize());
            return asset;
        });
    }

    private void apply(Asset asset, PatchOperation operation) {
        if (!"replace".equals(operation.op())) {
            throw new InvalidPatchException("Unsupported operation: " + operation.op());
        }
        if (operation.value() == null || operation.value().isNull()) {
            throw new InvalidPatchException("Missing value for " + operation.path());
        }
        String value = operation.value().asString();
        try {
            switch (operation.path()) {
                case "/price" -> asset.setPrice(new BigDecimal(value));
                case "/spread" -> asset.setSpread(new BigDecimal(value));
                case "/priceImpact" -> asset.setPriceImpact(new BigDecimal(value));
                case "/maxQuoteSize" -> asset.setMaxQuoteSize(new BigInteger(value));
                default -> throw new InvalidPatchException("Path not modifiable: " + operation.path());
            }
        } catch (NumberFormatException e) {
            throw new InvalidPatchException("Invalid number for " + operation.path() + ": " + value);
        }
    }

    //Guarda el token, el activo y la posición del sistema. Se llama dentro de una transacción
    private Asset save(User user, CreateAssetRequest request, DeployedToken deployedToken, Wallet systemWallet) {
        Token token = tokenService.save(user, deployedToken, request.description());
        //maxQuoteSize llega en tokens y se guarda en unidades mínimas, como la emisión
        BigInteger maxQuoteSize = request.maxQuoteSize().movePointRight(deployedToken.decimals()).toBigIntegerExact();
        Asset asset = repository.save(new Asset(token, request.price(), deployedToken.initialSupply(),
                request.spread(), request.priceImpact(), maxQuoteSize));

        //Toda la emisión es de la plataforma
        Position position = new Position(systemWallet, asset);
        position.setAvailableQuantity(deployedToken.initialSupply());
        positionRepository.save(position);

        //Primeras órdenes de la plataforma. No hace falta bloquear el activo: nadie más lo ve hasta el commit
        matchingEngine.requote(asset);
        return asset;
    }

    //Mejor bid: el precio más alto al que alguien quiere comprar ahora mismo
    public Optional<BigDecimal> findBestBid(Long assetId) {
        return orderRepository
                .findFirstByAsset_IdAndSideAndStatusInOrderByPriceDesc(assetId, OrderSide.BUY, OPEN_STATUSES)
                .map(Order::getPrice);
    }

    //Mejor ask: el precio más bajo al que alguien quiere vender ahora mismo
    public Optional<BigDecimal> findBestAsk(Long assetId) {
        return orderRepository
                .findFirstByAsset_IdAndSideAndStatusInOrderByPriceAsc(assetId, OrderSide.SELL, OPEN_STATUSES)
                .map(Order::getPrice);
    }

    //Precio del trade más reciente del activo
    public Optional<BigDecimal> findLastTradePrice(Long assetId) {
        return tradeRepository.findFirstByBuyOrder_Asset_IdOrderByExecutedAtDesc(assetId).map(Trade::getPrice);
    }

    //Los depth mejores precios de cada lado del libro
    public OrderBook findBook(Long assetId, int depth) {
        requireAsset(assetId);
        Limit limit = Limit.of(depth);
        return new OrderBook(
                assetId,
                toLevels(orderRepository.findLevelsFromHighest(assetId, OrderSide.BUY, OPEN_STATUSES, limit)),
                toLevels(orderRepository.findLevelsFromLowest(assetId, OrderSide.SELL, OPEN_STATUSES, limit)));
    }

    //Trades del activo, del más reciente al más antiguo. El orden es fijo: si lo eligiera el cliente podría ordenar
    //por datos del comprador o del vendedor y deducir de quién es cada trade
    public Page<Trade> findTrades(Long assetId, Pageable pageable) {
        requireAsset(assetId);
        Sort newestFirst = Sort.by(Sort.Direction.DESC, "executedAt", "id");
        return tradeRepository.findByBuyOrder_Asset_Id(assetId,
                PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), newestFirst));
    }

    //Velas de los últimos limit intervalos, contando el actual. Un intervalo sin trades no tiene vela
    public List<PriceCandle> findPrices(Long assetId, PriceInterval interval, int limit) {
        requireAsset(assetId);
        OffsetDateTime from = interval.startOf(OffsetDateTime.now(ZoneOffset.UTC))
                .minus(interval.duration().multipliedBy(limit - 1));

        //LinkedHashMap conserva el orden en que llegan los trades, así que las velas salen ya ordenadas
        Map<OffsetDateTime, List<Trade>> tradesByStart = new LinkedHashMap<>();
        for (Trade trade : tradeRepository
                .findByBuyOrder_Asset_IdAndExecutedAtGreaterThanEqualOrderByExecutedAtAscIdAsc(assetId, from)) {
            tradesByStart.computeIfAbsent(interval.startOf(trade.getExecutedAt()), start -> new ArrayList<>())
                    .add(trade);
        }
        return tradesByStart.entrySet().stream()
                .map(entry -> PriceCandle.from(entry.getKey(), entry.getValue()))
                .toList();
    }

    private void requireAsset(Long assetId) {
        if (!repository.existsById(assetId)) {
            throw new ResourceNotFoundException("Asset " + assetId + " not found");
        }
    }

    private static List<OrderBook.Level> toLevels(List<PriceLevel> levels) {
        return levels.stream().map(level -> new OrderBook.Level(level.getPrice(), level.getQuantity())).toList();
    }
}
