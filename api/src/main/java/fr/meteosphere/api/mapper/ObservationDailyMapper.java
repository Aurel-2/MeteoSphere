package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyRequest;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyResponse;
import fr.meteosphere.api.model.entity.ObservationDaily;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface ObservationDailyMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "station.stationCode", source = "stationCode")
    ObservationDaily toEntity(ObservationDailyRequest dto);

    @Mapping(target = "date", source = "obs.date")
    @Mapping(target = "stationName", source = "obs.station.name")
    @Mapping(target = "stationCode", source = "obs.station.stationCode")
    ObservationDailyResponse toDTO(ObservationDaily obs);
}