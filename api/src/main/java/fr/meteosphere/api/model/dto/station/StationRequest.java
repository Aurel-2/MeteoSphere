package fr.meteosphere.api.model.dto.station;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StationRequest {
    @NotBlank
    private String name;

    @NotBlank
    private String stationCode;

    @NotNull
    private Double latitude;

    @NotNull
    private Double longitude;

    private Integer altitude;

    @NotBlank
    private String deptCode;

    private Date startDate;
    private Date endDate;
}
