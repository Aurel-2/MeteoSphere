package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.station.StationRequest;
import fr.meteosphere.api.model.dto.station.StationResponse;
import fr.meteosphere.api.model.entity.Station;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface StationMapper {

    StationMapper INSTANCE = Mappers.getMapper(StationMapper.class);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "department", ignore = true)
    Station toEntity(StationRequest dto);

    @Mapping(target = "deptCode", source = "department.deptCode")
    StationResponse toDTO(Station station);
}
