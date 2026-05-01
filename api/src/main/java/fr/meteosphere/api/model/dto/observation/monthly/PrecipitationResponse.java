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
public class PrecipitationResponse {
    private String stationCode;
    private String stationName;
    private YearMonth date;
    private BigDecimal precipTotal;
    private BigDecimal  precipMaxDay;
    private Integer daysRain;
    private Integer daysRain10mm;
    private Integer daysRain30mm;
}