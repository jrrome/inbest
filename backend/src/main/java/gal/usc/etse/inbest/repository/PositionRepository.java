package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.Position;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PositionRepository extends JpaRepository<Position, Long> {

    List<Position> findByWallet_User_Id(Long userId);

    // Todas las posiciones de la cadena con su wallet y su token, para compararlas con los saldos en la blockchain
    @Query("""
            select p from Position p join fetch p.wallet w join fetch p.asset a join fetch a.token
            where w.chainId = :chainId""")
    List<Position> findAllWithWalletAndTokenByChainId(@Param("chainId") Long chainId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Position> findWithLockByWallet_IdAndAsset_Id(Long walletId, Long assetId);
}
