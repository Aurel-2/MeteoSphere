package fr.meteosphere.api.model.dto.observation.daily;

import lombok.Data;

import java.time.LocalDate;

public interface ObservationDailyAggregatedDTO {

    LocalDate getDay();

    Double getTempMean();
    Double getTempMin();
    Double getTempMax();

    Double getPrecipTotal();

    Double getWindSpeedMean();
    Double getWindGustMax();

    Double getHumidityMean();
    Double getHumidityMin();
    Double getHumidityMax();

    Boolean getHasSnow();
    Boolean getHasFog();
    Boolean getHasThunderstorm();
    Boolean getHasHail();
    Boolean getHasFrost();
    Boolean getHasSnowCover();
}
