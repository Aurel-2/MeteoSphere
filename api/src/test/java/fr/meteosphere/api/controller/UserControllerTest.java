package fr.meteosphere.api.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import fr.meteosphere.api.model.dto.user.UserRequest;
import fr.meteosphere.api.model.dto.user.UserResponse;
import fr.meteosphere.api.model.dto.user.UserUpdateRequest;
import fr.meteosphere.api.service.UserService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(UserController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private fr.meteosphere.api.repository.UserRepository userRepository;

    @MockitoBean
    private fr.meteosphere.api.repository.TokenRepository tokenRepository;

    @MockitoBean
    private fr.meteosphere.api.service.JwtService jwtService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("POST /api/users - Should create a user")
    void shouldCreateUser() throws Exception {
        UserRequest request = UserRequest.builder()
                .firstName("John")
                .lastName("Doe")
                .email("john@example.com")
                .password("password")
                .build();

        UserResponse response = UserResponse.builder()
                .id(1)
                .firstName("John")
                .lastName("Doe")
                .email("john@example.com")
                .build();

        Mockito.when(userService.createUser(any(UserRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.firstName").value("John"));
    }

    @Test
    @DisplayName("GET /api/users/{id} - Should return user by id")
    void shouldGetUserById() throws Exception {
        UserResponse response = UserResponse.builder()
                .id(1)
                .firstName("John")
                .lastName("Doe")
                .email("john@example.com")
                .build();

        Mockito.when(userService.getUserById(1)).thenReturn(response);

        mockMvc.perform(get("/api/users/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.email").value("john@example.com"));
    }

    @Test
    @DisplayName("GET /api/users - Should return all users")
    void shouldGetAllUsers() throws Exception {
        UserResponse user1 = UserResponse.builder().id(1).email("user1@test.com").build();
        UserResponse user2 = UserResponse.builder().id(2).email("user2@test.com").build();

        Mockito.when(userService.getAllUsers()).thenReturn(List.of(user1, user2));

        mockMvc.perform(get("/api/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size()").value(2))
                .andExpect(jsonPath("$[0].email").value("user1@test.com"));
    }

    @Test
    @DisplayName("PUT /api/users/{id} - Should update user")
    void shouldUpdateUser() throws Exception {
        UserRequest request = UserRequest.builder()
                .firstName("Jane")
                .lastName("Doe")
                .email("jane@example.com")
                .password("newpassword")
                .build();

        UserResponse response = UserResponse.builder()
                .id(1)
                .firstName("Jane")
                .lastName("Doe")
                .email("jane@example.com")
                .build();

        Mockito.when(userService.updateUserId(eq(1), any(UserRequest.class))).thenReturn(response);

        mockMvc.perform(put("/api/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Jane"));
    }

    @Test
    @DisplayName("DELETE /api/users/{id} - Should delete user")
    void shouldDeleteUser() throws Exception {
        mockMvc.perform(delete("/api/users/1"))
                .andExpect(status().isNoContent());

        Mockito.verify(userService).deleteUser(1);
    }

    @Test
    @DisplayName("GET /api/users/me - Should return current user")
    void shouldGetCurrentUser() throws Exception {
        UserResponse response = UserResponse.builder()
                .id(1)
                .email("me@example.com")
                .build();

        Authentication auth = Mockito.mock(Authentication.class);
        Mockito.when(auth.getName()).thenReturn("me@example.com");

        Mockito.when(userService.getUserByEmail("me@example.com")).thenReturn(response);

        mockMvc.perform(get("/api/users/me").principal(auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("me@example.com"));
    }

    @Test
    @DisplayName("PUT /api/users/me - Should update current user")
    void shouldUpdateCurrentUser() throws Exception {
        UserUpdateRequest request = UserUpdateRequest.builder()
                .firstName("MeUpdated")
                .lastName("Last")
                .build();

        UserResponse response = UserResponse.builder()
                .id(1)
                .firstName("MeUpdated")
                .email("me@example.com")
                .build();

        Authentication auth = Mockito.mock(Authentication.class);
        Mockito.when(auth.getName()).thenReturn("me@example.com");

        Mockito.when(userService.updateMe(eq("me@example.com"), any(UserUpdateRequest.class))).thenReturn(response);

        mockMvc.perform(put("/api/users/me")
                        .principal(auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("MeUpdated"));
    }
}
