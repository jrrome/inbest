package gal.usc.etse.inbest.exception;

public class TokenSymbolAlreadyExistsException extends RuntimeException {
    public TokenSymbolAlreadyExistsException(String symbol) {
        super("Token symbol " + symbol + " already exists");
    }
}
