package model;

import exception.InvalidUserException;
import service.UserOperations;

public class User implements UserOperations {

    private String username;
    private String password;

    // Constructor
    public User(String username, String password) {
        this.username = username;
        this.password = password;
    }

    // Get username
    public String getUsername() {
        return username;
    }

    // Get password
    public String getPassword() {
        return password;
    }

    // Set username
    public void setUsername(String username) {
        this.username = username;
    }

    // Set password
    public void setPassword(String password) {
        this.password = password;
    }

    // Basic validation
    public boolean isValid() {

        if (username == null || username.trim().isEmpty()) {
            return false;
        }

        if (password == null || password.trim().isEmpty()) {
            return false;
        }

        if (password.length() < 6) {
            return false;
        }

        return true;
    }

    // Validate user with exception handling
    public void validateUserDetails() throws InvalidUserException {

        if (username == null || username.trim().isEmpty()) {
            throw new InvalidUserException("Username cannot be empty.");
        }

        if (password == null || password.trim().isEmpty()) {
            throw new InvalidUserException("Password cannot be empty.");
        }

        if (password.length() < 6) {
            throw new InvalidUserException(
                "Password must contain at least 6 characters."
            );
        }
    }

    // Interface method
    @Override
    public boolean validateUser() {
        return isValid();
    }

    // Interface method
    @Override
    public boolean authenticate(String username, String password) {

        if (this.username == null || this.password == null) {
            return false;
        }

        return this.username.equals(username)
                && this.password.equals(password);
    }
}