package fr.meteosphere.api.repository;


import fr.meteosphere.api.model.entity.Region;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RegionRepository extends JpaRepository<Region, Long> {
    Optional<Region> findByName(String name);

    @Query("SELECT r FROM Region r LEFT JOIN FETCH r.departments WHERE r.id = :id")
    Optional<Region> findByIdWithDepartements(@Param("id") Integer id);

}
