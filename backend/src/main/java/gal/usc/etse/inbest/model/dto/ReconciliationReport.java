package gal.usc.etse.inbest.model.dto;

import java.time.OffsetDateTime;
import java.util.List;

// Resultado de la última comprobación entre la base de datos y la blockchain
public record ReconciliationReport(OffsetDateTime checkedAt, List<Discrepancy> discrepancies) {
}
