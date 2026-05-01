package fr.meteosphere.api.repository;
  
import fr.meteosphere.api.model.entity.PredictionTemp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PredictionTempRepository extends JpaRepository<PredictionTemp, Integer> {
    List<PredictionTemp> findByStationStationCodeAndDate(String stationCode, LocalDate date);
    List<PredictionTemp> findByStationStationCode(String stationCode);
    List<PredictionTemp> findByDate(LocalDate date);
}
