package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.favorite.FavoriteResponse;
import fr.meteosphere.api.model.entity.Favorite;
import fr.meteosphere.api.model.entity.Station;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(MockitoExtension.class)
class FavoriteMapperTest {

    @Mock
    private StationMapper stationMapper;

    @InjectMocks
    private FavoriteMapperImpl favoriteMapper;

    @Test
    @DisplayName("Should map Favorite Entity to FavoriteResponse")
    void givenFavoriteEntity_whenToDTO_thenResultIsCorrect() {

        LocalDateTime now = LocalDateTime.now();
        Station station = Station.builder().id(1).name("Station 1").build();
        Favorite.FavoriteId favoriteId = new Favorite.FavoriteId(1, 1);
        Favorite favorite = Favorite.builder()
                .id(favoriteId)
                .station(station)
                .createdAt(now)
                .build();

        FavoriteResponse response = favoriteMapper.toDTO(favorite);

        assertThat(response).isNotNull();
        assertThat(response.getCreatedAt()).isEqualTo(favorite.getCreatedAt());
    }

    @Test
    @DisplayName("Should return null when favorite is null")
    void givenNull_whenToDTO_thenResultIsNull() {
        assertThat(favoriteMapper.toDTO(null)).isNull();
    }
}


