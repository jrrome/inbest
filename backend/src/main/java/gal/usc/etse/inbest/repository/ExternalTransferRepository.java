package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.ExternalTransfer;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExternalTransferRepository extends JpaRepository<ExternalTransfer, Long> {

    boolean existsByChainIdAndTxHashAndLogIndex(Long chainId, String txHash, Integer logIndex);
}
