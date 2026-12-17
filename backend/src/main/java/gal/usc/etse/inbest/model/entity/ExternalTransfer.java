package gal.usc.etse.inbest.model.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigInteger;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

// Movimiento de tokens entre una wallet nuestra y una dirección de fuera, leído de un evento Transfer
@Entity
@Getter
@Table(name = "external_transfers", uniqueConstraints = {
        @UniqueConstraint(name = "uq_external_transfers_log", columnNames = {"chain_id", "tx_hash", "log_index"})
})
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ExternalTransfer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "chain_id", nullable = false)
    private Long chainId;

    @Column(name = "tx_hash", nullable = false, length = 66)
    private String txHash;

    @Column(name = "log_index", nullable = false)
    private Integer logIndex;

    @Column(name = "block_number", nullable = false)
    private Long blockNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "token_id", nullable = false)
    private Token token;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "wallet_id", nullable = false)
    private Wallet wallet;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "direction", nullable = false, columnDefinition = "transfer_direction")
    private TransferDirection direction;

    @Column(name = "counterparty", nullable = false, length = 42)
    private String counterparty;

    @Column(name = "quantity", nullable = false, precision = 78, scale = 0)
    private BigInteger quantity;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    public ExternalTransfer(Long chainId, String txHash, Integer logIndex, Long blockNumber, Token token,
                            Wallet wallet, TransferDirection direction, String counterparty, BigInteger quantity) {
        this.chainId = chainId;
        this.txHash = txHash;
        this.logIndex = logIndex;
        this.blockNumber = blockNumber;
        this.token = token;
        this.wallet = wallet;
        this.direction = direction;
        this.counterparty = counterparty;
        this.quantity = quantity;
    }

    @PrePersist
    private void onCreate() {
        this.createdAt = OffsetDateTime.now(ZoneOffset.UTC);
    }
}
