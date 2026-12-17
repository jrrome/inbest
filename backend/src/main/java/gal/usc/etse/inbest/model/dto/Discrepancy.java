package gal.usc.etse.inbest.model.dto;

import java.time.OffsetDateTime;

// Algo en lo que la base de datos y la blockchain no coinciden. since es la primera comprobación en que apareció
public record Discrepancy(Type type, String subject, String detail, OffsetDateTime since) {

    public enum Type {
        // Contrato desplegado por la plataforma que no está en tokens: el guardado falló tras el despliegue
        ORPHAN_DEPLOYMENT,
        // Token de la base de datos sin código en su dirección: la cadena se reinició o es otra
        TOKEN_NOT_ON_CHAIN,
        // La emisión total del contrato no es la emisión inicial del activo
        SUPPLY_MISMATCH,
        // El saldo de una wallet nuestra en la cadena no es el que dice la base de datos
        BALANCE_MISMATCH,
        // Trade que sigue sin liquidar en dos comprobaciones seguidas
        UNSETTLED_TRADE
    }

    public String key() {
        return type + ":" + subject;
    }
}
