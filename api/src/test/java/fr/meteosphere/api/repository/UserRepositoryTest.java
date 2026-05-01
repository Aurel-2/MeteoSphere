package fr.meteosphere.api.repository;

import fr.meteosphere.api.model.entity.User;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.Optional;

@DataJpaTest
@ActiveProfiles("test")
class UserRepositoryTest {

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("Should find user by email")
    void givenEmail_whenFindByEmail_thenReturnUser() {
        User user = User.builder()
                .firstName("John")
                .lastName("Doe")
                .email("john@example.com")
                .password("password")
                .role("USER")
                .build();
        userRepository.save(user);

        Optional<User> result = userRepository.findByEmail("john@example.com");
        Assertions.assertThat(result).isPresent();
        Assertions.assertThat(result.get().getEmail()).isEqualTo("john@example.com");
    }

    @Test
    @DisplayName("Should check if email exists")
    void givenEmail_whenExistsByEmail_thenReturnTrue() {
        User user = User.builder()
                .firstName("Jane")
                .lastName("Doe")
                .email("jane@example.com")
                .password("password")
                .role("USER")
                .build();
        userRepository.save(user);

        boolean exists = userRepository.existsByEmail("jane@example.com");
        Assertions.assertThat(exists).isTrue();

        boolean notExists = userRepository.existsByEmail("other@example.com");
        Assertions.assertThat(notExists).isFalse();
    }
}
