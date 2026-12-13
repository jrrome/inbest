package gal.usc.etse.inbest.controller;

import gal.usc.etse.inbest.exception.BlockchainException;
import gal.usc.etse.inbest.exception.InvalidPatchException;
import gal.usc.etse.inbest.exception.OrderNotOpenException;
import gal.usc.etse.inbest.exception.OrderRejectedException;
import gal.usc.etse.inbest.exception.ResourceNotFoundException;
import gal.usc.etse.inbest.exception.TokenSymbolAlreadyExistsException;
import gal.usc.etse.inbest.exception.WalletAlreadyExistsException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    // El detalle técnico va al log, al cliente solo un mensaje genérico
    @ExceptionHandler(BlockchainException.class)
    ProblemDetail handleBlockchain(BlockchainException e) {
        log.error(e.getMessage(), e);
        return ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
                "Blockchain not available, try again later");
    }

    @ExceptionHandler(WalletAlreadyExistsException.class)
    ProblemDetail handleWalletAlreadyExists(WalletAlreadyExistsException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "The user already has a wallet");
    }

    @ExceptionHandler(OrderRejectedException.class)
    ProblemDetail handleOrderRejected(OrderRejectedException e) {
        return conflict(e.getReason().name(), e.getMessage());
    }

    @ExceptionHandler(OrderNotOpenException.class)
    ProblemDetail handleOrderNotOpen(OrderNotOpenException e) {
        return conflict("ORDER_NOT_OPEN", e.getMessage());
    }

    @ExceptionHandler(TokenSymbolAlreadyExistsException.class)
    ProblemDetail handleTokenSymbolAlreadyExists(TokenSymbolAlreadyExistsException e) {
        return conflict("SYMBOL_ALREADY_EXISTS", e.getMessage());
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    ProblemDetail handleResourceNotFound(ResourceNotFoundException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(InvalidPatchException.class)
    ProblemDetail handleInvalidPatch(InvalidPatchException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, e.getMessage());
    }

    @ExceptionHandler(PessimisticLockingFailureException.class)
    ProblemDetail handleLockFailure(PessimisticLockingFailureException e) {
        log.warn(e.getMessage(), e);
        return ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE, "Too many concurrent operations, try again");
    }

    // code permite al cliente distinguir unos 409 de otros sin leer el mensaje
    private static ProblemDetail conflict(String code, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, detail);
        problem.setProperty("code", code);
        return problem;
    }
}
