package fr.meteosphere.api.model.dto.observation.daily;

import lombok.Data;


import java.time.LocalDate;

public interface ObservationDailyStatsEvolutionDTO{

    LocalDate getDay();

    Double getTempMean();

    //  du jour
    Double getMaxTempDay();
    Double getMinTempDay();

    // records historiques
    Double getRecordMax();
    Double getRecordMin();

    //  pluie
    Double getPrecipTotal();

    //  vent
    Double getWindSpeedMean();
    Double getWindGustMax();

    //  humidité
    Double getHumidityMean();

    // verif
    Boolean getIsRecordHot();
    Boolean getIsRecordCold();
}
