package fr.meteosphere.api.repository;

import fr.meteosphere.api.model.entity.ObservationRealtime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ObservationRealtimeRepository extends JpaRepository<ObservationRealtime, Long> {

    List<ObservationRealtime> findByStation_StationCodeOrderByObservationTimeDesc(String stationCode);

    @Query("""
            SELECT o FROM ObservationRealtime o
            WHERE o.observationTime = (
                SELECT MAX(o2.observationTime)
                FROM ObservationRealtime o2
                WHERE o2.station.stationCode = o.station.stationCode
            )
            """)
    List<ObservationRealtime> findLatestForAllStations();
}