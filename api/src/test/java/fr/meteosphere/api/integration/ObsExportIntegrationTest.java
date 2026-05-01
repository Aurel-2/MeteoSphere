package fr.meteosphere.api.integration;

import fr.meteosphere.api.model.entity.*;
import fr.meteosphere.api.repository.*;
import fr.meteosphere.api.service.JwtService;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;

@AutoConfigureMockMvc
class ObsExportIntegrationTest extends AbstractContainerBaseTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private StationRepository stationRepository;

    @Autowired
    private RegionRepository regionRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private ObservationDailyRepository observationDailyRepository;

    @Autowired
    private ObservationMonthlyRepository observationMonthlyRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private TokenRepository tokenRepository;

    @Autowired
    private UserRepository userRepository;

    private Station station;
    private String exportToken;

    @BeforeEach
    void setUp() {
        Region region = regionRepository.save(Region.builder().name("Export Region").build());
        Department dept = departmentRepository.save(Department.builder().name("Export Dept").deptCode("98").region(region).build());

        User exportUser = userRepository.save(User.builder()
                .firstName("Export")
                .lastName("User")
                .email("export.user@example.com")
                .password("password")
                .role("USER")
                .build());

        exportToken = jwtService.generateToken(exportUser.getEmail());
        tokenRepository.save(Token.builder()
                .token(exportToken)
                .revoked(false)
                .user(exportUser)
                .build());

        station = stationRepository.save(Station.builder()
                .name("Export Station")
                .stationCode("EXP001")
                .latitude(new BigDecimal("48.0"))
                .longitude(new BigDecimal("2.0"))
                .altitude(150)
                .startDate(new Date())
                .department(dept)
                .build());

        // Ajouter une donnée journalière
        observationDailyRepository.save(ObservationDaily.builder()
                .station(station)
                .date(LocalDate.of(2026, 4, 1))
                .tempMean(new BigDecimal("15.5"))
                .build());

        // Ajouter une donnée mensuelle
        observationMonthlyRepository.save(ObservationMonthly.builder()
                .station(station)
                .date(LocalDate.of(2026, 1, 1))
                .tempMean(new BigDecimal("5.0"))
                .build());
    }

    @Test
    @DisplayName("Exporter les données journalières d'une station")
    void exportDailySuccess() throws Exception {
        mockMvc.perform(MockMvcRequestBuilders
                        .get("/api/exports/stations/{stationCode}", station.getStationCode())
                        .param("type", "daily")
                                                .param("month", "2026-04")
                                                .header(HttpHeaders.AUTHORIZATION, "Bearer " + exportToken))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.header().string(HttpHeaders.CONTENT_DISPOSITION, org.hamcrest.Matchers.containsString("export_station_EXP001_daily_2026-04-01_2026-04-30.csv")))
                .andExpect(MockMvcResultMatchers.content().contentType("text/csv; charset=UTF-8"))
                .andExpect(MockMvcResultMatchers.content().string(org.hamcrest.Matchers.containsString("EXP001")))
                .andExpect(MockMvcResultMatchers.content().string(org.hamcrest.Matchers.containsString("15.5")));
    }

    @Test
    @DisplayName("Exporter les données mensuelles d'une station")
    void exportMonthlySuccess() throws Exception {
        mockMvc.perform(MockMvcRequestBuilders
                        .get("/api/exports/stations/{stationCode}", station.getStationCode())
                        .param("type", "monthly")
                                                .param("year", "2026")
                                                .header(HttpHeaders.AUTHORIZATION, "Bearer " + exportToken))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.header().string(HttpHeaders.CONTENT_DISPOSITION, org.hamcrest.Matchers.containsString("export_station_EXP001_monthly_2026-01-01_2026-12-31.csv")))
                .andExpect(MockMvcResultMatchers.content().contentType("text/csv; charset=UTF-8"))
                .andExpect(MockMvcResultMatchers.content().string(org.hamcrest.Matchers.containsString("EXP001")))
                .andExpect(MockMvcResultMatchers.content().string(org.hamcrest.Matchers.containsString("5.0")));
    }

    @Test
    @DisplayName("Échec de l'exportation pour une station inexistante")
    void exportFailureStationNotFound() throws Exception {
        mockMvc.perform(MockMvcRequestBuilders
                        .get("/api/exports/stations/NONEXIST")
                        .param("type", "daily")
                                                .param("month", "2026-04")
                                                .header(HttpHeaders.AUTHORIZATION, "Bearer " + exportToken))
                .andExpect(MockMvcResultMatchers.status().isNotFound());
    }

    @Test
    @DisplayName("Échec de l'exportation s'il n'y a pas de données")
    void exportFailureNoData() throws Exception {
        mockMvc.perform(MockMvcRequestBuilders
                        .get("/api/exports/stations/{stationCode}", station.getStationCode())
                        .param("type", "daily")
                                                .param("month", "2026-05") // Pas de données en mai
                                                .header(HttpHeaders.AUTHORIZATION, "Bearer " + exportToken))
                .andExpect(MockMvcResultMatchers.status().isNotFound()); // NoDataAvailableException -> 404
    }

        @Test
        @DisplayName("Exporter sans authentification should return 403")
        void exportWithoutAuthentication() throws Exception {
                mockMvc.perform(MockMvcRequestBuilders
                                                .get("/api/exports/stations/{stationCode}", station.getStationCode())
                                                .param("type", "daily")
                                                .param("month", "2026-04"))
                                .andExpect(MockMvcResultMatchers.status().isForbidden());
        }
}
