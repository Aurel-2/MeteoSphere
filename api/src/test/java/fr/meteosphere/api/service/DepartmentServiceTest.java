package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.DepartmentMapper;
import fr.meteosphere.api.model.dto.department.DepartmentResponse;
import fr.meteosphere.api.model.entity.Department;
import fr.meteosphere.api.repository.DepartmentRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DepartmentServiceTest {

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private DepartmentMapper departmentMapper;

    @InjectMocks
    private DepartmentService departmentService;

    @Test
    @DisplayName("Should get department by code")
    void givenCode_whenGetDepartmentByDeptCode_thenReturnResponse() {

        String code = "75";
        Department department = Department.builder().deptCode(code).build();
        DepartmentResponse response = DepartmentResponse.builder().deptCode(code).build();
        when(departmentRepository.findByDeptCode(code)).thenReturn(Optional.of(department));
        when(departmentMapper.toDTO(department)).thenReturn(response);

        DepartmentResponse result = departmentService.getDepartmentByDeptCode(code);

        assertThat(result).isNotNull();
        assertThat(result.getDeptCode()).isEqualTo(code);
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when department not found by code")
    void givenInvalidCode_whenGetDepartmentByDeptCode_thenThrowException() {

        String code = "99";
        when(departmentRepository.findByDeptCode(code)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> departmentService.getDepartmentByDeptCode(code))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Department with code 99 not found");
    }

    @Test
    @DisplayName("Should return all departments")
    void whenGetAllDepartments_thenReturnList() {

        Department department = new Department();
        DepartmentResponse response = new DepartmentResponse();
        when(departmentRepository.findAllWithRegion()).thenReturn(List.of(department));
        when(departmentMapper.toDTO(department)).thenReturn(response);

        List<DepartmentResponse> results = departmentService.getAllDepartments();

        assertThat(results).hasSize(1);
    }

    @Test
    @DisplayName("Should get departments by region id")
    void givenRegionId_whenGetAllDepartmentsByRegionId_thenReturnList() {

        Integer regionId = 1;
        Department department = new Department();
        DepartmentResponse response = new DepartmentResponse();
        when(departmentRepository.findByRegionIdWithRegion(regionId)).thenReturn(List.of(department));
        when(departmentMapper.toDTO(department)).thenReturn(response);

        List<DepartmentResponse> results = departmentService.getAllDepartmentsByRegionId(regionId);

        assertThat(results).hasSize(1);
    }
}


