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
public class PhenomenaResponse {
    private String stationCode;
    private String stationName;
    private YearMonth date;
    private Integer daysFog;
    private Integer daysThunderstorm;
    private Integer daysHail;
}