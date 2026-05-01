package fr.meteosphere.api.integration;

import fr.meteosphere.api.model.dto.auth.AuthResponse;
import fr.meteosphere.api.model.dto.user.UserRequest;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.repository.TokenRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;

import java.util.Map;

@AutoConfigureMockMvc
class AuthIntegrationTest extends AbstractContainerBaseTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TokenRepository tokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("S'inscrire puis se connecter avec succès")
    void registerAndLoginSuccess() throws Exception {
        UserRequest registerRequest = UserRequest.builder()
                .firstName("Alice")
                .lastName("Smith")
                .email("alice@example.com")
                .password("password123")
                .build();

        MvcResult registerResult = mockMvc.perform(MockMvcRequestBuilders
                        .post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$.token").exists())
                .andReturn();

        String registerToken = objectMapper.readValue(registerResult.getResponse().getContentAsString(), AuthResponse.class).token();
        Assertions.assertThat(registerToken).isNotBlank();

        User user = userRepository.findByEmail("alice@example.com").orElseThrow();
        Assertions.assertThat(user.getFirstName()).isEqualTo("Alice");
        Assertions.assertThat(passwordEncoder.matches("password123", user.getPassword())).isTrue();
        Assertions.assertThat(tokenRepository.findAllValidTokensByUser(user.getId())).isNotEmpty();

        Map<String, String> loginRequest = Map.of(
                "email", "alice@example.com",
                "password", "password123"
        );

        MvcResult loginResult = mockMvc.perform(MockMvcRequestBuilders
                        .post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$.token").exists())
                .andReturn();

        String loginToken = objectMapper.readValue(loginResult.getResponse().getContentAsString(), AuthResponse.class).token();
        Assertions.assertThat(loginToken).isNotBlank();
    }

    @Test
    @DisplayName("Échec de l'inscription si l'email existe déjà")
    void registerFailureDuplicateEmail() throws Exception {
        userRepository.save(User.builder()
                .firstName("Existing")
                .lastName("User")
                .email("existing@example.com")
                .password(passwordEncoder.encode("password123"))
                .role("USER")
                .build());

        UserRequest registerRequest = UserRequest.builder()
                .firstName("New")
                .lastName("User")
                .email("existing@example.com")
                .password("password123")
                .build();

        mockMvc.perform(MockMvcRequestBuilders
                        .post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(MockMvcResultMatchers.status().isBadRequest())
                .andExpect(MockMvcResultMatchers.jsonPath("$.message").value("Un utilisateur avec cet email existe déjà"));
    }

    @Test
    @DisplayName("Échec de la connexion avec de mauvais identifiants")
    void loginFailureWrongCredentials() throws Exception {
        userRepository.save(User.builder()
                .firstName("Bob")
                .lastName("Jones")
                .email("bob@example.com")
                .password(passwordEncoder.encode("password123"))
                .role("USER")
                .build());

        Map<String, String> loginRequest = Map.of(
                "email", "bob@example.com",
                "password", "wrongpassword"
        );

        mockMvc.perform(MockMvcRequestBuilders
                        .post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(MockMvcResultMatchers.status().isInternalServerError());
    }
}
