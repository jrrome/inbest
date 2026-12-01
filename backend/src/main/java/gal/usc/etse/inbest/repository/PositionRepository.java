package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.Position;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;

public interface PositionRepository extends JpaRepository<Position, Long> {

    List<Position> findByWallet_User_Id(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Position> findWithLockByWallet_IdAndAsset_Id(Long walletId, Long assetId);
}
