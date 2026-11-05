import exception.InvalidUserException;
import java.util.Scanner;
import model.User;

public class Phase2Test {

    public static void main(String[] args) {

        Scanner scanner = new Scanner(System.in);

        System.out.print("Enter username: ");
        String username = scanner.nextLine();

        System.out.print("Enter password: ");
        String password = scanner.nextLine();

        User user = new User(username, password);

        try {

            user.validateUserDetails();

            System.out.println("User details are valid.");

        } catch (InvalidUserException e) {

            System.out.println("Invalid user: " + e.getMessage());
        }

        scanner.close();
    }
}