package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.CashTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CashTransactionRepository extends JpaRepository<CashTransaction, Long> {

    Page<CashTransaction> findByCashAccount_User_Id(Long userId, Pageable pageable);

    Optional<CashTransaction> findByIdAndCashAccount_User_Id(Long id, Long userId);

    List<CashTransaction> findByTrade_Id(Long tradeId);

    // Solo los ids, para bloquear las cuentas antes de cargarlas
    @Query("select distinct ct.cashAccount.id from CashTransaction ct where ct.trade.id = :tradeId order by 1")
    List<Long> findCashAccountIdsByTradeId(@Param("tradeId") Long tradeId);
}
