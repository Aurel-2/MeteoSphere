package fr.meteosphere.api.repository;

import fr.meteosphere.api.model.entity.Department;
import fr.meteosphere.api.model.entity.Region;
import fr.meteosphere.api.model.entity.Station;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;
import java.util.Optional;

@DataJpaTest
@ActiveProfiles("test")
class StationRepositoryTest {
    @Autowired
    private StationRepository stationRepository;
    @Autowired
    private DepartmentRepository departmentRepository;
    @Autowired
    private RegionRepository regionRepository;
    private Department savedDept;

    @BeforeEach
    void setUp() {
        this.stationRepository.deleteAll();
        this.departmentRepository.deleteAll();
        this.regionRepository.deleteAll();
        Region region = Region.builder().name("Île-de-France").build();
        Region savedRegion = this.regionRepository.save(region);
        Department department = Department.builder().name("Paris").deptCode("75").region(savedRegion).build();
        this.savedDept = this.departmentRepository.save(department);
    }

    @Test
    @DisplayName(value="Should find station by code")
    void givenCode_whenFindByStationCode_thenReturnStation() {
        Station station = Station.builder().name("Paris Montsouris").stationCode("75001").latitude(new BigDecimal("48.85")).longitude(new BigDecimal("2.35")).altitude(Integer.valueOf(75)).startDate(new Date()).department(this.savedDept).build();
        this.stationRepository.save(station);
        Optional<Station> result = this.stationRepository.findByStationCode("75001");
        Assertions.assertThat(result).isPresent();
        Assertions.assertThat(result.get().getName()).isEqualTo("Paris Montsouris");
    }

}
