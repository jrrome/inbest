package gal.usc.etse.inbest.model.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Último bloque de la cadena cuyos eventos Transfer ya están reflejados en la base de datos
@Entity
@Getter
@Table(name = "chain_sync_state")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ChainSyncState {

    @Id
    @Column(name = "chain_id")
    private Long chainId;

    @Setter
    @Column(name = "last_block", nullable = false)
    private long lastBlock;

    public ChainSyncState(Long chainId, long lastBlock) {
        this.chainId = chainId;
        this.lastBlock = lastBlock;
    }
}
