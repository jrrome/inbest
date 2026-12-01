package gal.usc.etse.inbest.exception;

public class OrderNotOpenException extends RuntimeException {
    public OrderNotOpenException(Long orderId) {
        super("Order " + orderId + " is not open");
    }
}
