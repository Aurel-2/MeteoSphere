
package fr.meteosphere.api.model.dto.observation.monthly;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ObservationMonthlySumDTO {
    private LocalDate lastDate;
    private BigDecimal sumTempMaxMean;
    private BigDecimal sumTempMinMean;
    private BigDecimal sumTempMean;
    private BigDecimal sumTempAbsMax;
    private BigDecimal sumTempAbsMin;
    private Integer sumDaysTempMax30;
    private Integer sumDaysTempMax35;
    private Integer sumDaysFrost;
    private Integer sumDaysHardFrost;
    private BigDecimal sumPrecipTotal;
    private BigDecimal sumPrecipMaxDay;
    private Integer sumDaysRain;
    private Integer sumDaysRain10mm;
    private Integer sumDaysRain30mm;
    private BigDecimal sumWindMaxForce;
    private Integer sumDaysWind10;
    private Integer sumDaysWindStrong;
    private BigDecimal sumSnowFreshTotal;
    private BigDecimal sumSnowFreshMax;
    private Integer sumDaysSnow;
    private BigDecimal sumSnowDepthMax;
    private Integer sumDaysSnowCover10;
    private Integer sumSunshineHours;
    private Integer sumDaysNoSunshine;
    private Integer sumHumidityMean;
    private Integer sumDaysFog;
    private Integer sumDaysThunderstorm;
    private Integer sumDaysHail;
}
