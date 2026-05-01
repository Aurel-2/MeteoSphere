package fr.meteosphere.api.integration;

import fr.meteosphere.api.model.entity.Department;
import fr.meteosphere.api.model.entity.Region;
import fr.meteosphere.api.model.entity.Station;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.*;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Date;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@Transactional
class FavoriteIntegrationTest extends AbstractContainerBaseTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private FavoriteRepository favoriteRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StationRepository stationRepository;

    @Autowired
    private RegionRepository regionRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    private User user;
    private Station station;

    @BeforeEach
    void setUp() {
        Region region = regionRepository.save(
                Region.builder()
                        .name("Integration Region")
                        .build()
        );

        Department department = departmentRepository.save(
                Department.builder()
                        .name("Integration Dept")
                        .deptCode("99")
                        .region(region)
                        .build()
        );

        user = userRepository.save(
                User.builder()
                        .firstName("John")
                        .lastName("Doe")
                        .email("integration@example.com")
                        .password("password")
                        .role("USER")
                        .build()
        );

        station = stationRepository.save(
                Station.builder()
                        .name("Integration Station")
                        .stationCode("INT001")
                        .latitude(new BigDecimal("45.0"))
                        .longitude(new BigDecimal("5.0"))
                        .altitude(100)
                        .startDate(new Date())
                        .department(department)
                        .build()
        );

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user.getEmail(), user.getPassword())
        );
    }

    @Test
    @DisplayName("Complete favorite flow: add, list, delete")
    void favoriteFlowTest() throws Exception {
        // Add favorite
        mockMvc.perform(MockMvcRequestBuilders
                        .post("/api/favorites/{stationId}", station.getId())
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(MockMvcResultMatchers.status().isOk());

        Assertions.assertThat(favoriteRepository.existsByUserIdAndStationId(user.getId(), station.getId()))
                .isTrue();

        // List favorites
        mockMvc.perform(MockMvcRequestBuilders
                        .get("/api/favorites")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$").isArray())
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].station.name").value("Integration Station"));

        // Delete favorite
        mockMvc.perform(MockMvcRequestBuilders
                        .delete("/api/favorites/{stationId}", station.getId())
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(MockMvcResultMatchers.status().isNoContent());

        Assertions.assertThat(favoriteRepository.existsByUserIdAndStationId(user.getId(), station.getId()))
                .isFalse();
    }
}