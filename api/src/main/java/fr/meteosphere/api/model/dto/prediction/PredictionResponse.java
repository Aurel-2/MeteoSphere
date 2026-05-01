package fr.meteosphere.api.model.dto.prediction;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
public class PredictionResponse {
    private Integer id;
    private LocalDate date;
    private BigDecimal temp;
    private String stationCode;
    private String stationName;
}
