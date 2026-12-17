package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.Asset;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.time.OffsetDateTime;
import java.util.Optional;

public interface AssetRepository extends JpaRepository<Asset, Long> {

    // JpaRepository ya proporciona findById(Long id), que devuelve un Optional.
    // El ID es único, así que no necesita paginación. Además, Spring Data
    // no admite Optional como resultado de una consulta con Pageable.
    // Optional<Asset> findById(Long id, Pageable pageable);

    Page<Asset> findByToken_Name(String name, Pageable pageable);

    Page<Asset> findAllByCreatedAtBetween(
            OffsetDateTime createdAtAfter,
            OffsetDateTime createdAtBefore,
            Pageable pageable);

    // Bloquea la fila del activo: todas las operaciones sobre su libro de órdenes se hacen de una en una
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Asset> findWithLockById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Asset> findWithLockByToken_Id(Long tokenId);

    Optional<Asset> findByToken_Id(Long tokenId);
}
