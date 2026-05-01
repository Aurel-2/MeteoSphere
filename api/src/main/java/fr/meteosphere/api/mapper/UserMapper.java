package fr.meteosphere.api.mapper;


import fr.meteosphere.api.model.dto.user.UserRequest;
import fr.meteosphere.api.model.dto.user.UserResponse;
import fr.meteosphere.api.model.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface UserMapper {

    UserMapper INSTANCE = Mappers.getMapper(UserMapper.class);

    @Mapping(target = "id", ignore = true)
    User toEntity(UserRequest dto);

    @Mapping(target = "password", ignore = true)
    UserResponse toDTO(User user);
}
