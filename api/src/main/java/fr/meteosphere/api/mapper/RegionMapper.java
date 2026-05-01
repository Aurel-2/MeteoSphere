package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.region.RegionRequest;
import fr.meteosphere.api.model.dto.region.RegionResponse;
import fr.meteosphere.api.model.entity.Region;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring", uses = {DepartmentMapper.class})
public interface RegionMapper {

    RegionMapper INSTANCE = Mappers.getMapper(RegionMapper.class);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "departments", ignore = true)
    Region toEntity(RegionRequest dto);

    RegionResponse toDTO(Region region);
}
