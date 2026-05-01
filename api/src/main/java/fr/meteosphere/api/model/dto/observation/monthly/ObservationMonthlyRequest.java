package fr.meteosphere.api.model.dto.observation.monthly;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.YearMonth;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ObservationMonthlyRequest {

    @NotNull
    private YearMonth date;

    private BigDecimal  tempMaxMean;
    private BigDecimal  tempMinMean;
    private BigDecimal  tempMean;
    private BigDecimal  tempAbsMax;
    private BigDecimal  tempAbsMin;

    private Integer daysTempMax30;
    private Integer daysTempMax35;
    private Integer daysFrost;
    private Integer daysHardFrost;

    private BigDecimal  precipTotal;
    private BigDecimal  precipMaxDay;
    private Integer daysRain;
    private Integer daysRain10mm;
    private Integer daysRain30mm;

    private BigDecimal  windMaxForce;
    private Integer daysWind10;
    private Integer daysWindStrong;

    private BigDecimal  snowFreshTotal;
    private BigDecimal  snowFreshMax;
    private Integer daysSnow;
    private BigDecimal snowDepthMax;
    private Integer daysSnowCover10;

    private Integer sunshineHours;
    private Integer daysNoSunshine;

    private Integer humidityMean;

    private Integer daysFog;
    private Integer daysThunderstorm;
    private Integer daysHail;

    @NotNull
    private String stationCode;
}
