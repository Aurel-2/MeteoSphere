package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.department.DepartmentRequest;
import fr.meteosphere.api.model.dto.department.DepartmentResponse;
import fr.meteosphere.api.model.entity.Department;
import fr.meteosphere.api.model.entity.Region;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DepartmentMapperTest {

    private final DepartmentMapper departmentMapper = DepartmentMapper.INSTANCE;

    @Test
    @DisplayName("Should map Department Entity to DepartmentResponse")
    void givenDepartmentEntity_whenToDTO_thenResultIsCorrect() {

        Region region = Region.builder()
                .id(1)
                .name("Île-de-France")
                .build();

        Department department = Department.builder()
                .id(1)
                .deptCode("75")
                .name("Paris")
                .region(region)
                .build();

        DepartmentResponse response = departmentMapper.toDTO(department);

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(department.getId());
        assertThat(response.getDeptCode()).isEqualTo(department.getDeptCode());
        assertThat(response.getName()).isEqualTo(department.getName());
        assertThat(response.getRegionId()).isEqualTo(region.getId());
        assertThat(response.getRegionName()).isEqualTo(region.getName());
    }

    @Test
    @DisplayName("Should map DepartmentRequest to Department Entity")
    void givenDepartmentRequest_whenToEntity_thenResultIsCorrect() {

        DepartmentRequest request = DepartmentRequest.builder()
                .deptCode("69")
                .name("Rhône")
                .regionId(1)
                .build();

        Department department = departmentMapper.toEntity(request);

        assertThat(department).isNotNull();
        assertThat(department.getDeptCode()).isEqualTo(request.getDeptCode());
        assertThat(department.getName()).isEqualTo(request.getName());

        assertThat(department.getRegion()).isNull();
    }

    @Test
    @DisplayName("Should return null when source is null")
    void givenNull_whenToDTO_thenResultIsNull() {
        assertThat(departmentMapper.toDTO(null)).isNull();
    }

    @Test
    @DisplayName("Should return null when request is null")
    void givenNull_whenToEntity_thenResultIsNull() {
        assertThat(departmentMapper.toEntity(null)).isNull();
    }
}


