package fr.meteosphere.api.model.dto.observation.daily;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
public class ObservationDailyResponse {

    private Integer id;

    private LocalDate date;

    private BigDecimal tempMin;

    private BigDecimal tempMean;

    private BigDecimal tempMax;

    private BigDecimal precipTotal;

    private BigDecimal windSpeedMean;

    private BigDecimal windGustMax;

    private Integer humidityMean;

    private Integer humidityMin;

    private Integer humidityMax;

    private Boolean hasSnow;

    private Boolean hasFog;

    private Boolean hasThunderstorm;

    private Boolean hasHail;

    private Boolean hasFrost;

    private Boolean hasSnowCover;


    private String stationCode;
    private String stationName;


}
