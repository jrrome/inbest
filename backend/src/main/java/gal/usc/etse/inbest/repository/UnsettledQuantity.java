package gal.usc.etse.inbest.repository;

import gal.usc.etse.inbest.model.entity.SettlementStatus;

import java.math.BigInteger;

// Proyección: lo que suman los trades sin liquidar de una wallet en un activo, por estado
public interface UnsettledQuantity {

    Long getWalletId();

    Long getAssetId();

    SettlementStatus getStatus();

    BigInteger getQuantity();
}
