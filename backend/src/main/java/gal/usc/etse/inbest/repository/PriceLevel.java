package gal.usc.etse.inbest.repository;

import java.math.BigDecimal;
import java.math.BigInteger;

//Proyección: Spring Data la rellena con las columnas de la consulta que se llaman igual que sus getters
public interface PriceLevel {

    BigDecimal getPrice();

    BigInteger getQuantity();
}
