package fr.meteosphere.api.model.dto.observation.monthly;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.YearMonth;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TemperatureResponse {
    private String stationCode;
    private String stationName;
    private YearMonth date;
    private BigDecimal  tempMaxMean;
    private BigDecimal  tempMinMean;
    private BigDecimal  tempMean;
    private BigDecimal tempAbsMax;
    private BigDecimal  tempAbsMin;
    private Integer daysTempMax30;
    private Integer daysTempMax35;
    private Integer daysFrost;
    private Integer daysHardFrost;
}