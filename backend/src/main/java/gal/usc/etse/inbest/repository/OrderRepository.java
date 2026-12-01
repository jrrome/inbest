package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.Order;
import gal.usc.etse.inbest.model.entity.OrderSide;
import gal.usc.etse.inbest.model.entity.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Page<Order> findByUser_Id(Long userId, Pageable pageable);

    Page<Order> findByUser_IdAndStatus(Long userId, OrderStatus status, Pageable pageable);

    //Orden de mayor precio de un lado del libro
    Optional<Order> findFirstByAsset_IdAndSideAndStatusInOrderByPriceDesc(
            Long assetId, OrderSide side, Collection<OrderStatus> statuses);

    //Orden de menor precio de un lado del libro
    Optional<Order> findFirstByAsset_IdAndSideAndStatusInOrderByPriceAsc(
            Long assetId, OrderSide side, Collection<OrderStatus> statuses);

    Optional<Order> findByIdAndUser_Id(Long id, Long userId);

    //Solo el id del activo: si se cargara la orden antes de bloquear el activo, Hibernate la guardaría
    //y después del bloqueo seguiría dando esos datos, que pueden ser antiguos
    @Query("select o.asset.id from Order o where o.id = :orderId and o.user.id = :userId")
    Optional<Long> findAssetId(@Param("orderId") Long orderId, @Param("userId") Long userId);

    // Para detectar si una orden nueva cruzaría con otra abierta del mismo usuario
    boolean existsByUser_IdAndAsset_IdAndSideAndStatusInAndPriceLessThanEqual(
            Long userId, Long assetId, OrderSide side, Collection<OrderStatus> statuses, BigDecimal price);

    boolean existsByUser_IdAndAsset_IdAndSideAndStatusInAndPriceGreaterThanEqual(
            Long userId, Long assetId, OrderSide side, Collection<OrderStatus> statuses, BigDecimal price);

    List<Order> findByUser_IdAndAsset_IdAndStatusIn(Long userId, Long assetId, Collection<OrderStatus> statuses);

    // Ventas abiertas que cruzan con una compra a ese precio: la más barata primero y, a igual precio, la más antigua
    @Query("""
            select o from Order o
            where o.asset.id = :assetId and o.side = :side
              and o.status in :statuses and o.price <= :price and o.user.id <> :userId
            order by o.price asc, o.createdAt asc, o.id asc""")
    List<Order> findSellsAtOrBelow(@Param("assetId") Long assetId, @Param("side") OrderSide side,
                                   @Param("price") BigDecimal price,
                                   @Param("userId") Long excludedUserId,
                                   @Param("statuses") Collection<OrderStatus> statuses, Limit limit);

    // Compras abiertas que cruzan con una venta a ese precio: la más cara primero y, a igual precio, la más antigua
    @Query("""
            select o from Order o
            where o.asset.id = :assetId and o.side = :side
              and o.status in :statuses and o.price >= :price and o.user.id <> :userId
            order by o.price desc, o.createdAt asc, o.id asc""")
    List<Order> findBuysAtOrAbove(@Param("assetId") Long assetId, @Param("side") OrderSide side,
                                  @Param("price") BigDecimal price,
                                  @Param("userId") Long excludedUserId,
                                  @Param("statuses") Collection<OrderStatus> statuses, Limit limit);

    //Un lado del libro agrupado por precio, con lo que queda por ejecutar en cada uno, del precio más bajo al más alto
    @Query("""
            select o.price as price, sum(o.quantity - o.filledQuantity) as quantity from Order o
            where o.asset.id = :assetId and o.side = :side and o.status in :statuses
            group by o.price
            order by o.price asc""")
    List<PriceLevel> findLevelsFromLowest(@Param("assetId") Long assetId, @Param("side") OrderSide side,
                                          @Param("statuses") Collection<OrderStatus> statuses, Limit limit);

    //Igual, del precio más alto al más bajo
    @Query("""
            select o.price as price, sum(o.quantity - o.filledQuantity) as quantity from Order o
            where o.asset.id = :assetId and o.side = :side and o.status in :statuses
            group by o.price
            order by o.price desc""")
    List<PriceLevel> findLevelsFromHighest(@Param("assetId") Long assetId, @Param("side") OrderSide side,
                                           @Param("statuses") Collection<OrderStatus> statuses, Limit limit);
}
