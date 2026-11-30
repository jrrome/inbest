package gal.usc.etse.inbest.blockchain;

import java.math.BigInteger;

// Transacción sin firmar y sin nonce ni precio del gas, que los pone BlockchainExecutor.
// Si to es null, la transacción crea un contrato
public record RawTxSpec(String to, String data, BigInteger value, BigInteger gasLimit) {

    private static final BigInteger ETH_TRANSFER_GAS = BigInteger.valueOf(21_000);

    public static RawTxSpec deploy(String data, BigInteger gasLimit) {
        return new RawTxSpec(null, data, BigInteger.ZERO, gasLimit);
    }

    public static RawTxSpec call(String contract, String data, BigInteger gasLimit) {
        return new RawTxSpec(contract, data, BigInteger.ZERO, gasLimit);
    }

    public static RawTxSpec ethTransfer(String to, BigInteger wei) {
        return new RawTxSpec(to, "", wei, ETH_TRANSFER_GAS);
    }
}
