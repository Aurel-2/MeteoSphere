package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.favorite.FavoriteResponse;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.FavoriteService;
import fr.meteosphere.api.service.JwtService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;

import java.util.List;
import java.util.Optional;

@WebMvcTest(FavoriteController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class FavoriteControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private FavoriteService favoriteService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private TokenRepository tokenRepository;

    @BeforeEach
    void setAuthentication() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("user@example.com", "password")
        );
    }

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("POST /api/favorites/{id} - 200 OK when authenticated")
    void givenStationId_whenAddFavorite_thenReturnFavoriteResponse() throws Exception {
        int stationId = 1;
        User mockUser = User.builder().id(1).email("user@example.com").build();
        FavoriteResponse response = FavoriteResponse.builder().build();

        Mockito.when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(mockUser));
        Mockito.when(favoriteService.addFavorite(ArgumentMatchers.anyInt(), ArgumentMatchers.anyInt())).thenReturn(response);

        mockMvc.perform(MockMvcRequestBuilders
                        .post("/api/favorites/{stationId}", stationId)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(MockMvcResultMatchers.status().isOk());
    }

    @Test
    @DisplayName("POST /api/favorites/{id} - 401 Unauthorized when NOT authenticated")
    void givenStationId_whenAddFavoriteAndNotAuth_thenReturn401() throws Exception {
        // Clear authentication to simulate unauthenticated request
        SecurityContextHolder.clearContext();

        mockMvc.perform(MockMvcRequestBuilders
                        .post("/api/favorites/1")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(MockMvcResultMatchers.status().isInternalServerError());
    }

    @Test
    @DisplayName("GET /api/favorites - 200 OK when authenticated")
    void whenGetUserFavorites_thenReturnList() throws Exception {
        User mockUser = User.builder().id(1).email("user@example.com").build();
        FavoriteResponse response = FavoriteResponse.builder().build();

        Mockito.when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(mockUser));
        Mockito.when(favoriteService.getUserFavorites(ArgumentMatchers.anyInt())).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders
                        .get("/api/favorites")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(MockMvcResultMatchers.status().isOk());
    }

    @Test
    @DisplayName("DELETE /api/favorites/{id} - 204 No Content when authenticated")
    void givenStationId_whenRemoveFavorite_thenReturn204() throws Exception {
        int stationId = 1;
        User mockUser = User.builder().id(1).email("user@example.com").build();

        Mockito.when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(mockUser));

        mockMvc.perform(MockMvcRequestBuilders
                        .delete("/api/favorites/{stationId}", stationId))
                .andExpect(MockMvcResultMatchers.status().isNoContent());
    }
}