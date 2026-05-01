package fr.meteosphere.api.model.dto.observation.daily;

import lombok.Data;

import java.time.LocalDate;

@Data
public class ObservationDailyEvolutionDTO {

    private LocalDate date;

    private Double avgMaxTemp;
    private Double avgMinTemp;
    private Double avgTemp;

    private Double avgPrecip;
    private Double avgWindGust;
    private Double avgWindSpeed;
    private Double avgHumidity;

    private Long nbStations;
}