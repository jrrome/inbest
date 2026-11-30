package gal.usc.etse.inbest.blockchain;

import gal.usc.etse.inbest.blockchain.contract.SimulatedToken;
import org.web3j.abi.FunctionEncoder;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.Utf8String;
import org.web3j.abi.datatypes.generated.Uint256;

import java.math.BigInteger;
import java.util.List;

// Codifica las operaciones de SimulatedToken como RawTxSpec para enviarlas con BlockchainExecutor
public final class TokenTransactions {

    private TokenTransactions() {
    }

    // El deploy generado codifica el constructor por dentro y no lo expone, así que se repite aquí.
    // Se usa BINARY porque el contrato no enlaza librerías
    public static RawTxSpec deploy(String name, String symbol, String initialOwner, String initialHolder,
                                   BigInteger initialSupply, BigInteger gasLimit) {
        String constructor = FunctionEncoder.encodeConstructor(List.of(
                new Utf8String(name),
                new Utf8String(symbol),
                new Address(initialOwner),
                new Address(initialHolder),
                new Uint256(initialSupply)));
        return RawTxSpec.deploy(SimulatedToken.BINARY + constructor, gasLimit);
    }

    public static RawTxSpec transfer(String token, String to, BigInteger amount, BigInteger gasLimit) {
        String data = FunctionEncoder.encode(new Function(
                SimulatedToken.FUNC_TRANSFER,
                List.of(new Address(to), new Uint256(amount)),
                List.of()));
        return RawTxSpec.call(token, data, gasLimit);
    }
}
