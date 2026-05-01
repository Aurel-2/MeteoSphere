package fr.meteosphere.api.repository;

import fr.meteosphere.api.model.entity.*;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

@DataJpaTest
@ActiveProfiles("test")
class FavoriteRepositoryTest {
    @Autowired
    private FavoriteRepository favoriteRepository;
    @Autowired
    private TestEntityManager entityManager;
    private User user;
    private Station station;

    @BeforeEach
    void setUp() {
        Region region = Region.builder().name("Ile-de-France").build();
        this.entityManager.persist(region);
        Department department = Department.builder().name("Paris").deptCode("75").region(region).build();
        this.entityManager.persist(department);
        this.user = User.builder().firstName("John").lastName("Doe").email("john.doe@example.com").password("password").role("USER").build();
        this.entityManager.persist(this.user);
        this.station = Station.builder().name("Paris Montsouris").stationCode("75001").latitude(new BigDecimal("48.85")).longitude(new BigDecimal("2.35")).altitude(Integer.valueOf(75)).startDate(new Date()).department(department).build();
        this.entityManager.persist(this.station);
        this.entityManager.flush();
    }

    @Test
    @DisplayName(value="Should find favorites by user id")
    void givenUserWithFavorites_whenFindByUserId_thenReturnFavorites() {
        Favorite favorite = Favorite.builder()
                .id(new Favorite.FavoriteId(this.user.getId(), this.station.getId()))
                .user(this.user)
                .station(this.station)
                .build();
        this.entityManager.persist(favorite);
        this.entityManager.flush();
        List<Favorite> found = this.favoriteRepository.findByUserId(this.user.getId());
        Assertions.assertThat(found).hasSize(1);
        Assertions.assertThat(found.get(0).getStation().getName()).isEqualTo(this.station.getName());
    }

    @Test
    @DisplayName(value="Should check if favorite exists by user and station id")
    void givenFavorite_whenExistsByUserIdAndStationId_thenReturnTrue() {
        Favorite favorite = Favorite.builder()
                .id(new Favorite.FavoriteId(this.user.getId(), this.station.getId()))
                .user(this.user)
                .station(this.station)
                .build();
        this.entityManager.persist(favorite);
        this.entityManager.flush();
        boolean exists = this.favoriteRepository.existsByUserIdAndStationId(this.user.getId(), this.station.getId());
        Assertions.assertThat(exists).isTrue();
    }

    @Test
    @DisplayName(value="Should NOT allow duplicate favorite for same user and station (Unique Constraint)")
    void givenExistingFavorite_whenAddSameFavorite_thenThrowException() {
        Favorite favorite1 = Favorite.builder()
                .id(new Favorite.FavoriteId(this.user.getId(), this.station.getId()))
                .user(this.user)
                .station(this.station)
                .build();
        this.entityManager.persist(favorite1);
        this.entityManager.flush();
        Favorite favorite2 = Favorite.builder()
                .id(new Favorite.FavoriteId(this.user.getId(), this.station.getId()))
                .user(this.user)
                .station(this.station)
                .build();
        Assertions.assertThatThrownBy(() -> {
            this.entityManager.persist(favorite2);
            this.entityManager.flush();
        }).isNotNull();
    }

    @Test
    @DisplayName(value="Should delete favorite by user and station id")
    void givenFavorite_whenDeleteByUserIdAndStationId_thenFavoriteIsRemoved() {
        Favorite favorite = Favorite.builder()
                .id(new Favorite.FavoriteId(this.user.getId(), this.station.getId()))
                .user(this.user)
                .station(this.station)
                .build();
        this.entityManager.persist(favorite);
        this.entityManager.flush();
        this.favoriteRepository.deleteByUserIdAndStationId(this.user.getId(), this.station.getId());
        this.entityManager.flush();
        this.entityManager.clear();
        boolean exists = this.favoriteRepository.existsByUserIdAndStationId(this.user.getId(), this.station.getId());
        Assertions.assertThat(exists).isFalse();
    }
}
