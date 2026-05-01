package fr.meteosphere.api.repository;

import fr.meteosphere.api.model.entity.Department;
import fr.meteosphere.api.model.entity.Region;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;
import java.util.Optional;

@DataJpaTest
@AutoConfigureTestDatabase(replace=AutoConfigureTestDatabase.Replace.ANY)
@ActiveProfiles("test")
class DepartmentRepositoryTest {
    @Autowired
    private DepartmentRepository departmentRepository;
    @Autowired
    private RegionRepository regionRepository;

    @BeforeEach
    void setUp() {
        this.departmentRepository.deleteAll();
        this.regionRepository.deleteAll();
    }

    @Test
    @DisplayName(value="Should find department by code")
    void givenCode_whenFindByDeptCode_thenReturnDepartment() {
        Region region = Region.builder().name("Île-de-France").build();
        Region savedRegion = this.regionRepository.save(region);
        Department dept = Department.builder().name("Paris").deptCode("75").region(savedRegion).build();
        this.departmentRepository.save(dept);
        Optional<Department> result = this.departmentRepository.findByDeptCode("75");
        Assertions.assertThat(result).isPresent();
        Assertions.assertThat(result.get().getName()).isEqualTo("Paris");
    }

    @Test
    @DisplayName(value="Should find all with region")
    void whenFindAllWithRegion_thenReturnList() {
        Region region = Region.builder().name("Île-de-France").build();
        Region savedRegion = this.regionRepository.save(region);
        Department dept = Department.builder().name("Paris").deptCode("75").region(savedRegion).build();
        this.departmentRepository.save(dept);
        List<Department> results = this.departmentRepository.findAllWithRegion();
        Assertions.assertThat(results).hasSize(1);
        Assertions.assertThat(results.get(0).getRegion()).isNotNull();
    }
}
