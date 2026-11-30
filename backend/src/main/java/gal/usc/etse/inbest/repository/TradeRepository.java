package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.Trade;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TradeRepository extends JpaRepository<Trade, Long> {

    //Un nombre derivado necesita un parámetro por condición, por eso el id del usuario se pasa dos veces
    Page<Trade> findByBuyOrder_User_IdOrSellOrder_User_Id(Long buyerId, Long sellerId, Pageable pageable);

    //Las dos órdenes de un trade son del mismo activo, así que basta con mirar la de compra
    Optional<Trade> findFirstByBuyOrder_Asset_IdOrderByExecutedAtDesc(Long assetId);
}
