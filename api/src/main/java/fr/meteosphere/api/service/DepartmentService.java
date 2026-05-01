package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.DepartmentMapper;
import fr.meteosphere.api.model.dto.department.DepartmentResponse;
import fr.meteosphere.api.repository.DepartmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final DepartmentMapper departmentMapper;

    public DepartmentResponse getDepartmentByDeptCode(String code) {
        return departmentRepository.findByDeptCode(code)
                .map(departmentMapper::toDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Department with code " + code + " not found"));
    }

    public List<DepartmentResponse> getAllDepartments() {
        return departmentRepository.findAllWithRegion().stream()
                .map(departmentMapper::toDTO)
                .toList();
    }

    public List<DepartmentResponse> getAllDepartmentsByRegionId(Integer regionId) {
        return departmentRepository.findByRegionIdWithRegion(regionId).stream()
                .map(departmentMapper::toDTO)
                .toList();
    }
}