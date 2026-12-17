package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.ChainSyncState;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;

public interface ChainSyncStateRepository extends JpaRepository<ChainSyncState, Long> {

    // Con la fila bloqueada, dos instancias no procesan el mismo tramo de bloques a la vez
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ChainSyncState> findWithLockByChainId(Long chainId);
}
