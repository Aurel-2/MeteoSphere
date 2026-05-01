package fr.meteosphere.api.mapper;


import fr.meteosphere.api.model.dto.department.DepartmentRequest;
import fr.meteosphere.api.model.dto.department.DepartmentResponse;
import fr.meteosphere.api.model.entity.Department;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface DepartmentMapper {

    DepartmentMapper INSTANCE = Mappers.getMapper(DepartmentMapper.class);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "region", ignore = true)
    @Mapping(target = "stations", ignore = true)
    Department toEntity(DepartmentRequest dto);


    @Mapping(source = "region.id", target = "regionId")
    @Mapping(source = "region.name", target = "regionName")
    DepartmentResponse toDTO(Department department);
}
