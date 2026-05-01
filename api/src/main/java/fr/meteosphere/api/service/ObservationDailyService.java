package fr.meteosphere.api.service;


import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyStatsEvolutionDTO;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyAggregatedDTO;
import fr.meteosphere.api.mapper.ObservationDailyMapper;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyEvolutionDTO;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyPhenomenaDTO;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyResponse;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyStatsDTO;
import fr.meteosphere.api.repository.ObservationDailyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ObservationDailyService {

    private final ObservationDailyRepository repository;
    private final ObservationDailyMapper mapper;



    public Page<ObservationDailyStatsEvolutionDTO> getDailyStats(
            String regionName,
            Pageable pageable
    ) {
        return repository.getDailyStats(regionName, pageable);
    }


  
    public Page<ObservationDailyAggregatedDTO> getDailyAggregated(
            String regionName,
            Pageable pageable
    ) {
        return repository.getDailyAggregated(regionName, pageable);
    }



    private LocalDate last12Months() {
        return LocalDate.now().minusMonths(12);
    }

    // ---------------------- OBSERVATIONS ----------------------
    public List<ObservationDailyResponse> getObservationsByRegionName(String regionName) {
        return repository.findByStation_Department_Region_NameIgnoreCaseAndDateAfterOrderByDateDesc(regionName, last12Months())
                .stream()
                .map(mapper::toDTO)
                .toList();
    }

    public List<ObservationDailyResponse> getObservationsByRegionId(Integer regionId) {
        return repository.findByStation_Department_Region_IdAndDateAfterOrderByDateDesc(regionId, last12Months())
                .stream()
                .map(mapper::toDTO)
                .toList();
    }

    public List<ObservationDailyResponse> getLatestObservationsByRegionName(String regionName) {
        return repository.findLatestByRegionName(regionName).stream()
                .map(mapper::toDTO)
                .toList();
    }

    public List<ObservationDailyResponse> getLatestObservationsByRegionId(Integer regionId) {
        return repository.findLatestByRegionId(regionId).stream()
                .map(mapper::toDTO)
                .toList();
    }

    public ObservationDailyStatsDTO getStatsLast12MonthsByRegion(String regionName) {
        Object[] r = (Object[]) repository.getStatsLast12MonthsByRegion(regionName);
        ObservationDailyStatsDTO dto = new ObservationDailyStatsDTO();
        dto.setAvgMaxTemp((Double) r[0]);
        dto.setAvgMinTemp((Double) r[1]);
        dto.setAvgTemp((Double) r[2]);
        dto.setMaxTemp((Double) r[3]);
        dto.setMinTemp((Double) r[4]);
        dto.setAvgPrecip((Double) r[5]);
        dto.setMaxPrecip((Double) r[6]);
        dto.setAvgWindGust((Double) r[7]);
        dto.setMaxWindGust((Double) r[8]);
        dto.setAvgWindSpeed((Double) r[9]);
        dto.setAvgHumidity((Double) r[10]);
        dto.setMinHumidity((Double) r[11]);
        dto.setMaxHumidity((Double) r[12]);

        return dto;
    }

    public List<ObservationDailyEvolutionDTO> getDailyEvolutionLast12MonthsByRegion(String regionName) {
        return repository.getDailyEvolutionLast12MonthsByRegion(regionName)
                .stream()
                .map(row -> {
                    ObservationDailyEvolutionDTO dto = new ObservationDailyEvolutionDTO();

                    dto.setDate(((java.sql.Date) row[0]).toLocalDate());
                    dto.setAvgMaxTemp((Double) row[1]);
                    dto.setAvgMinTemp((Double) row[2]);
                    dto.setAvgTemp((Double) row[3]);
                    dto.setAvgPrecip((Double) row[4]);
                    dto.setAvgWindGust((Double) row[5]);
                    dto.setAvgWindSpeed((Double) row[6]);
                    dto.setAvgHumidity((Double) row[7]);
                    dto.setNbStations(((Number) row[8]).longValue());

                    return dto;
                })
                .toList();
    }

    public List<ObservationDailyPhenomenaDTO> getPhenomenaLast12MonthsByRegion(String regionName) {
        return repository.getPhenomenaLast12MonthsByRegion(regionName)
                .stream()
                .map(row -> {
                    ObservationDailyPhenomenaDTO dto = new ObservationDailyPhenomenaDTO();
                    dto.setDate(((java.sql.Date) row[0]).toLocalDate());
                    dto.setDaysSnow(((Number) row[1]).longValue());
                    dto.setDaysFog(((Number) row[2]).longValue());
                    dto.setDaysThunderstorm(((Number) row[3]).longValue());
                    dto.setDaysHail(((Number) row[4]).longValue());
                    dto.setDaysFrost(((Number) row[5]).longValue());
                    dto.setDaysSnowCover(((Number) row[6]).longValue());
                    return dto;
                })
                .toList();
    }
}