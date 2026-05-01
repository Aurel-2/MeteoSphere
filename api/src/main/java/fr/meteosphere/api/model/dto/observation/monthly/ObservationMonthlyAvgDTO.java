package fr.meteosphere.api.model.dto.observation.monthly;

import java.math.BigDecimal;
import java.time.LocalDate;

public interface ObservationMonthlyAvgDTO {

    LocalDate getLastDate();

    BigDecimal getAvgTempMaxMean();
    BigDecimal getAvgTempMinMean();
    BigDecimal getAvgTempMean();
    BigDecimal getAvgTempAbsMax();
    BigDecimal getAvgTempAbsMin();

    BigDecimal getAvgDaysTempMax30();
    BigDecimal getAvgDaysTempMax35();
    BigDecimal getAvgDaysFrost();
    BigDecimal getAvgDaysHardFrost();

    BigDecimal getAvgPrecipTotal();
    BigDecimal getAvgPrecipMaxDay();
    BigDecimal getAvgDaysRain();
    BigDecimal getAvgDaysRain10mm();
    BigDecimal getAvgDaysRain30mm();

    BigDecimal getAvgWindMaxForce();
    BigDecimal getAvgDaysWind10();
    BigDecimal getAvgDaysWindStrong();

    BigDecimal getAvgSnowFreshTotal();
    BigDecimal getAvgSnowFreshMax();
    BigDecimal getAvgDaysSnow();
    BigDecimal getAvgSnowDepthMax();
    BigDecimal getAvgDaysSnowCover10();

    BigDecimal getAvgSunshineHours();
    BigDecimal getAvgDaysNoSunshine();

    BigDecimal getAvgHumidityMean();

    BigDecimal getAvgDaysFog();
    BigDecimal getAvgDaysThunderstorm();
    BigDecimal getAvgDaysHail();
}
