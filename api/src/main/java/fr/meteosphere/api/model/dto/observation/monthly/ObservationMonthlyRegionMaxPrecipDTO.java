package fr.meteosphere.api.model.dto.observation.monthly;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ObservationMonthlyRegionMaxPrecipDTO {
    private Long regionId;
    private String regionName;
    private LocalDate date;
    private BigDecimal precipTotalMm;
    private Integer regionRank;
}