package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.SettlementStatus;
import gal.usc.etse.inbest.model.entity.Trade;
import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TradeRepository extends JpaRepository<Trade, Long> {

    //Un nombre derivado necesita un parámetro por condición, por eso el id del usuario se pasa dos veces
    Page<Trade> findByBuyOrder_User_IdOrSellOrder_User_Id(Long buyerId, Long sellerId, Pageable pageable);

    //Las dos órdenes de un trade son del mismo activo, así que basta con mirar la de compra
    Optional<Trade> findFirstByBuyOrder_Asset_IdOrderByExecutedAtDesc(Long assetId);

    Page<Trade> findByBuyOrder_Asset_Id(Long assetId, Pageable pageable);

    //Trades del activo desde esa fecha, del más antiguo al más reciente
    List<Trade> findByBuyOrder_Asset_IdAndExecutedAtGreaterThanEqualOrderByExecutedAtAscIdAsc(
            Long assetId, OffsetDateTime from);

    // Trades por liquidar, en el orden en que se ejecutaron
    @Query("select t.id from Trade t where t.settlementStatus in :statuses order by t.id")
    List<Long> findIdsBySettlementStatusIn(@Param("statuses") Collection<SettlementStatus> statuses, Limit limit);
}
