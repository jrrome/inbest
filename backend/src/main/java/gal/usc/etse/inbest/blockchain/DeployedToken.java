package gal.usc.etse.inbest.blockchain;

import java.math.BigInteger;

// Token ya desplegado en la blockchain que todavía no está en la base de datos.
// initialSupply va en unidades mínimas
public record DeployedToken(
        String name,
        String symbol,
        String contractAddress,
        short decimals,
        BigInteger initialSupply,
        String txHash
) {
}
