package fr.meteosphere.api.model.dto.observation.daily;

import jakarta.validation.constraints.NotNull;
import lombok.Data;


import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ObservationDailyRequest {

    @NotNull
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

    @NotNull
    private String stationCode;
}
