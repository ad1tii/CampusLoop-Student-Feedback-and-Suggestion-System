import exception.InvalidUserException;
import model.User;

public class UserTest {

    public static void main(String[] args) {

        User user = new User("student01", "student123");

        System.out.println("Username: " + user.getUsername());

        // Test validation with exception handling
        try {

            user.validateUserDetails();

            System.out.println("User details are valid.");

        } catch (InvalidUserException e) {

            System.out.println("Invalid user: " + e.getMessage());
        }

        // Test authentication
        if (user.authenticate("student01", "student123")) {

            System.out.println("Authentication successful.");

        } else {

            System.out.println("Authentication failed.");
        }
    }
}