package gal.usc.etse.inbest.model.entity;

public enum CashTransactionType {
    DEPOSIT,
    WITHDRAWAL,
    BUY,
    SELL,
    FEE,
    FEE_INCOME,
    // Compensación de un trade cuya transferencia se revirtió: REFUND devuelve lo pagado y REVERSAL retira lo cobrado
    REFUND,
    REVERSAL
}
