package fr.meteosphere.api.repository;

import fr.meteosphere.api.model.entity.Favorite;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FavoriteRepository extends JpaRepository<Favorite, Integer> {

    List<Favorite> findByUserId(Integer userId);

    boolean existsByUserIdAndStationId(Integer userId, Integer stationId);

    void deleteByUserIdAndStationId(Integer userId, Integer stationId);
}
