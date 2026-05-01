package fr.meteosphere.api.service;

import fr.meteosphere.api.model.entity.Token;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private TokenRepository tokenRepository;
    @Mock
    private JwtService jwtService;
    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AuthService authService;

    @Test
    @DisplayName("Should register user successfully")
    void givenNewUser_whenRegister_thenReturnToken() {

        User user = User.builder().email("test@example.com").password("password").build();
        when(userRepository.existsByEmail(user.getEmail())).thenReturn(false);
        when(passwordEncoder.encode(anyString())).thenReturn("encodedPassword");
        when(userRepository.save(any(User.class))).thenReturn(user);
        when(jwtService.generateToken(user.getEmail())).thenReturn("jwt-token");

        String token = authService.register(user);

        assertThat(token).isEqualTo("jwt-token");
        verify(userRepository).save(user);
        verify(tokenRepository).save(any(Token.class));
    }

    @Test
    @DisplayName("Should throw exception when email already exists during registration")
    void givenExistingEmail_whenRegister_thenThrowRuntimeException() {

        User user = User.builder().email("existing@example.com").build();
        when(userRepository.existsByEmail(user.getEmail())).thenReturn(true);

        assertThatThrownBy(() -> authService.register(user))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("Un utilisateur avec cet email existe déjà");
    }

    @Test
    @DisplayName("Should login successfully")
    void givenValidCredentials_whenLogin_thenReturnToken() {

        String email = "test@example.com";
        String password = "password";
        User user = User.builder().id(1).email(email).password("encodedPassword").build();
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(password, user.getPassword())).thenReturn(true);
        when(jwtService.generateToken(email)).thenReturn("jwt-token");
        when(tokenRepository.findAllValidTokensByUser(user.getId())).thenReturn(List.of());

        String token = authService.login(email, password);

        assertThat(token).isEqualTo("jwt-token");
        verify(tokenRepository).save(any(Token.class));
    }

    @Test
    @DisplayName("Should throw exception when login with invalid password")
    void givenInvalidPassword_whenLogin_thenThrowRuntimeException() {

        String email = "test@example.com";
        String password = "wrongPassword";
        User user = User.builder().email(email).password("encodedPassword").build();
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(password, user.getPassword())).thenReturn(false);

        assertThatThrownBy(() -> authService.login(email, password))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("Identifiants invalides");
    }
}


