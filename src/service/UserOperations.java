package service;

public interface UserOperations {

    boolean validateUser();

    boolean authenticate(String username, String password);
}