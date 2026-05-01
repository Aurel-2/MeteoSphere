package fr.meteosphere.api.repository;

import fr.meteosphere.api.model.entity.Station;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Date;
import java.util.List;
import java.util.Optional;

@Repository
public interface StationRepository extends JpaRepository<Station, Integer> {
    Optional<Station> findByStationCode(String stationCode);

    List<Station> findByNameContainingIgnoreCase(String name);

    List<Station> findByDepartment_DeptCode(String deptCode);

    @Query("SELECT s FROM Station s WHERE s.startDate <= :end AND (s.endDate IS NULL OR s.endDate >= :start)")
    List<Station> findStationsByDateInterval(Date start, Date end);
}
