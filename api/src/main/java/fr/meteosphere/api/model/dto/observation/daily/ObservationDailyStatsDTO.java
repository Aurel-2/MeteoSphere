package fr.meteosphere.api.model.dto.observation.daily;

import lombok.Data;

@Data
public class ObservationDailyStatsDTO {

    private Double avgMaxTemp;
    private Double avgMinTemp;
    private Double avgTemp;

    private Double maxTemp;
    private Double minTemp;

    private Double avgPrecip;
    private Double maxPrecip;

    private Double avgWindGust;
    private Double maxWindGust;

    private Double avgWindSpeed;

    private Double avgHumidity;
    private Double minHumidity;
    private Double maxHumidity;
}