package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.user.UserRequest;
import fr.meteosphere.api.model.dto.user.UserResponse;
import fr.meteosphere.api.model.entity.User;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import static org.assertj.core.api.Assertions.assertThat;

class UserMapperTest {

    private final UserMapper userMapper = Mappers.getMapper(UserMapper.class);

    @Test
    @DisplayName("Should map UserRequest to User entity - All Fields")
    void givenUserRequest_whenToEntity_thenReturnUserEntity() {

        UserRequest dto = UserRequest.builder()
                .firstName("John")
                .lastName("Doe")
                .email("john.doe@example.com")
                .password("password123")
                .role("USER")
                .build();

        User entity = userMapper.toEntity(dto);

        assertThat(entity).isNotNull();
        assertThat(entity.getFirstName()).isEqualTo(dto.getFirstName());
        assertThat(entity.getLastName()).isEqualTo(dto.getLastName());
        assertThat(entity.getEmail()).isEqualTo(dto.getEmail());
        assertThat(entity.getPassword()).isEqualTo(dto.getPassword());
        assertThat(entity.getRole()).isEqualTo(dto.getRole());
    }

    @Test
    @DisplayName("Should map User entity to UserResponse DTO - Password should be ignored")
    void givenUserEntity_whenToDTO_thenReturnUserResponse() {

        User entity = User.builder()
                .id(42)
                .firstName("Jane")
                .lastName("Smith")
                .email("jane.smith@example.com")
                .password("secret_hashed_password")
                .role("ADMIN")
                .build();

        UserResponse dto = userMapper.toDTO(entity);

        assertThat(dto).isNotNull();
        assertThat(dto.getId()).isEqualTo(entity.getId());
        assertThat(dto.getFirstName()).isEqualTo(entity.getFirstName());
        assertThat(dto.getLastName()).isEqualTo(entity.getLastName());
        assertThat(dto.getEmail()).isEqualTo(entity.getEmail());
        assertThat(dto.getRole()).isEqualTo(entity.getRole());
        assertThat(dto.getPassword()).isNull();
    }

    @Test
    @DisplayName("Should return null when mapping null UserRequest (Null Safety)")
    void givenNullUserRequest_whenToEntity_thenReturnNull() {
        assertThat(userMapper.toEntity(null)).isNull();
    }

    @Test
    @DisplayName("Should return null when mapping null User entity (Null Safety)")
    void givenNullUserEntity_whenToDTO_thenReturnNull() {
        assertThat(userMapper.toDTO(null)).isNull();
    }
}


