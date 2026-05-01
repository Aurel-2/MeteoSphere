package fr.meteosphere.api.model.dto.observation.daily;

import lombok.Data;

import java.time.LocalDate;

@Data
public class ObservationDailyPhenomenaDTO {

    private LocalDate date;

    private Long daysSnow;
    private Long daysFog;
    private Long daysThunderstorm;
    private Long daysHail;
    private Long daysFrost;
    private Long daysSnowCover;
}