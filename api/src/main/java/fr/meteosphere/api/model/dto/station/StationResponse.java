package fr.meteosphere.api.model.dto.station;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StationResponse {
    private Integer id;
    private String name;
    private String stationCode;
    private Double latitude;
    private Double longitude;
    private Integer altitude;
    private String deptCode;
    private Date startDate;
    private Date endDate;
}
