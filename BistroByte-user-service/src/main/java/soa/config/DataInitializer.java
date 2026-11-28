package soa.config;

import soa.entity.Role;
import soa.entity.User;
import soa.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            userRepository.save(new User(
                    "admin",
                    "admin@dinesync.com",
                    passwordEncoder.encode("admin123"),
                    Role.ADMIN
            ));

            userRepository.save(new User(
                    "staff1",
                    "staff1@dinesync.com",
                    passwordEncoder.encode("staff123"),
                    Role.STAFF
            ));

            userRepository.save(new User(
                    "customer1",
                    "customer1@dinesync.com",
                    passwordEncoder.encode("customer123"),
                    Role.CUSTOMER
            ));
        }
    }
}

