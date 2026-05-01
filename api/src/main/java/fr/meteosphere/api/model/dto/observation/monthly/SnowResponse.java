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
public class SnowResponse {
    private String stationCode;
    private String stationName;
    private YearMonth date;
    private BigDecimal snowFreshTotal;
    private BigDecimal  snowFreshMax;
    private Integer daysSnow;
    private BigDecimal  snowDepthMax;
    private Integer daysSnowCover10;
}