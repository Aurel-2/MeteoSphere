package fr.meteosphere.api.model.dto.observation.monthly;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.YearMonth;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SunshineHumidityResponse {
    private String stationCode;
    private String stationName;
    private YearMonth date;
    private Integer sunshineHours;
    private Integer daysNoSunshine;
    private Integer humidityMean;
}