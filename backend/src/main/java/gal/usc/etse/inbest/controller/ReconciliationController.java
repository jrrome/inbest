package gal.usc.etse.inbest.controller;

import gal.usc.etse.inbest.model.dto.ReconciliationReport;
import gal.usc.etse.inbest.service.ReconciliationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Diferencias entre la base de datos y la blockchain. Solo para admin
@RestController
@RequestMapping("/api/reconciliation")
@PreAuthorize("hasRole('ADMIN')")
public class ReconciliationController {

    private final ReconciliationService reconciliationService;

    public ReconciliationController(ReconciliationService reconciliationService) {
        this.reconciliationService = reconciliationService;
    }

    @GetMapping
    public ResponseEntity<ReconciliationReport> getLastReport() {
        return ResponseEntity.ok(reconciliationService.lastReport());
    }

    // Comprueba ahora, sin esperar a la siguiente ronda
    @PostMapping
    public ResponseEntity<ReconciliationReport> reconcile() {
        return ResponseEntity.ok(reconciliationService.reconcile());
    }
}
