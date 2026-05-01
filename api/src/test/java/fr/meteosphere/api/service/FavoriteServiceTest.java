package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.FavoriteMapper;
import fr.meteosphere.api.model.dto.favorite.FavoriteResponse;
import fr.meteosphere.api.model.entity.Favorite;
import fr.meteosphere.api.model.entity.Station;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.FavoriteRepository;
import fr.meteosphere.api.repository.StationRepository;
import fr.meteosphere.api.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FavoriteServiceTest {

    @Mock
    private FavoriteRepository favoriteRepository;
    @Mock
    private StationRepository stationRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private FavoriteMapper favoriteMapper;

    @InjectMocks
    private FavoriteService favoriteService;

    @Test
    @DisplayName("Should add favorite successfully")
    void givenValidUserAndStation_whenAddFavorite_thenReturnFavoriteResponse() {

        Integer userId = 1;
        Integer stationId = 1;
        User user = User.builder().id(userId).build();
        Station station = Station.builder().id(stationId).build();
        Favorite.FavoriteId favoriteId = new Favorite.FavoriteId(userId, stationId);
        Favorite favorite = Favorite.builder().id(favoriteId).user(user).station(station).build();
        FavoriteResponse expectedResponse = FavoriteResponse.builder().build();

        when(favoriteRepository.existsByUserIdAndStationId(userId, stationId)).thenReturn(false);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(stationRepository.findById(stationId)).thenReturn(Optional.of(station));
        when(favoriteRepository.save(any(Favorite.class))).thenReturn(favorite);
        when(favoriteMapper.toDTO(any(Favorite.class))).thenReturn(expectedResponse);

        FavoriteResponse response = favoriteService.addFavorite(userId, stationId);

        assertThat(response).isNotNull();
        verify(favoriteRepository).save(any(Favorite.class));
    }

    @Test
    @DisplayName("Should throw exception when favorite already exists")
    void givenExistingFavorite_whenAddFavorite_thenThrowRuntimeException() {

        Integer userId = 1;
        Integer stationId = 1;
        when(favoriteRepository.existsByUserIdAndStationId(userId, stationId)).thenReturn(true);

        assertThatThrownBy(() -> favoriteService.addFavorite(userId, stationId))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("Cette station est déjà dans vos favoris");
        
        verify(favoriteRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when user not found")
    void givenNonExistentUser_whenAddFavorite_thenThrowResourceNotFoundException() {

        Integer userId = 99;
        Integer stationId = 1;
        when(favoriteRepository.existsByUserIdAndStationId(userId, stationId)).thenReturn(false);
        when(userRepository.findById(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> favoriteService.addFavorite(userId, stationId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Utilisateur non trouvé");
    }

    @Test
    @DisplayName("Should return user favorites list")
    void givenUserId_whenGetUserFavorites_thenReturnList() {

        Integer userId = 1;
        Favorite.FavoriteId favoriteId = new Favorite.FavoriteId(userId, 1);
        Favorite favorite = Favorite.builder().id(favoriteId).build();
        FavoriteResponse response = FavoriteResponse.builder().build();

        when(favoriteRepository.findByUserId(userId)).thenReturn(List.of(favorite));
        when(favoriteMapper.toDTO(favorite)).thenReturn(response);

        List<FavoriteResponse> results = favoriteService.getUserFavorites(userId);

        assertThat(results).hasSize(1);
    }

    @Test
    @DisplayName("Should remove favorite successfully")
    void givenExistingFavorite_whenRemoveFavorite_thenCallDelete() {

        Integer userId = 1;
        Integer stationId = 1;
        when(favoriteRepository.existsByUserIdAndStationId(userId, stationId)).thenReturn(true);

        favoriteService.removeFavorite(userId, stationId);

        verify(favoriteRepository).deleteByUserIdAndStationId(userId, stationId);
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when removing non-existent favorite")
    void givenNonExistentFavorite_whenRemoveFavorite_thenThrowResourceNotFoundException() {

        Integer userId = 1;
        Integer stationId = 1;
        when(favoriteRepository.existsByUserIdAndStationId(userId, stationId)).thenReturn(false);

        assertThatThrownBy(() -> favoriteService.removeFavorite(userId, stationId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Favori non trouvé");
    }
}


