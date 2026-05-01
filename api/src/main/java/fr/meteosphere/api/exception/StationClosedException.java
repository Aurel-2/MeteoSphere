package fr.meteosphere.api.exception;

public class StationClosedException extends RuntimeException {
    public StationClosedException(String message) {
        super(message);
    }
}