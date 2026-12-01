package gal.usc.etse.inbest.service;

import gal.usc.etse.inbest.model.entity.Asset;
import gal.usc.etse.inbest.model.entity.Order;
import gal.usc.etse.inbest.model.entity.OrderSide;
import gal.usc.etse.inbest.model.entity.OrderStatus;
import gal.usc.etse.inbest.model.entity.Trade;
import gal.usc.etse.inbest.repository.AssetRepository;
import gal.usc.etse.inbest.repository.OrderRepository;
import gal.usc.etse.inbest.repository.TradeRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

@Service
public class AssetService {

    //Estados en los que una orden sigue en el libro
    private static final List<OrderStatus> OPEN_STATUSES =
            Arrays.stream(OrderStatus.values()).filter(OrderStatus::isOpen).toList();

    private final AssetRepository repository;
    private final OrderRepository orderRepository;
    private final TradeRepository tradeRepository;

    public AssetService(AssetRepository repository, OrderRepository orderRepository, TradeRepository tradeRepository) {
        this.repository = repository;
        this.orderRepository = orderRepository;
        this.tradeRepository = tradeRepository;
    }

    public Page<Asset> findAll(Pageable pageable) {
        return repository.findAll(pageable);
    }

    public Optional<Asset> findById(Long id) {
        return repository.findById(id);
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
}
