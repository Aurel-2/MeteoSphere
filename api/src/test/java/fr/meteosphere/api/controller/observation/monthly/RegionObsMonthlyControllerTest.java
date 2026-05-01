package fr.meteosphere.api.controller.observation.monthly;

import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyResponse;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyAvgDTO;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.JwtService;
import fr.meteosphere.api.service.ObservationMonthlyService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RegionObsMonthlyController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class RegionObsMonthlyControllerTest {

    static class ObservationMonthlyAvgTestImpl implements ObservationMonthlyAvgDTO {
        @Override public LocalDate getLastDate() { return LocalDate.of(2024, 1, 1); }
        @Override public BigDecimal getAvgTempMaxMean() { return BigDecimal.TEN; }
        @Override public BigDecimal getAvgTempMinMean() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgTempMean() { return BigDecimal.valueOf(5); }
        @Override public BigDecimal getAvgTempAbsMax() { return BigDecimal.valueOf(15); }
        @Override public BigDecimal getAvgTempAbsMin() { return BigDecimal.valueOf(-5); }
        @Override public BigDecimal getAvgDaysTempMax30() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgDaysTempMax35() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgDaysFrost() { return BigDecimal.ONE; }
        @Override public BigDecimal getAvgDaysHardFrost() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgPrecipTotal() { return BigDecimal.valueOf(50); }
        @Override public BigDecimal getAvgPrecipMaxDay() { return BigDecimal.valueOf(20); }
        @Override public BigDecimal getAvgDaysRain() { return BigDecimal.valueOf(10); }
        @Override public BigDecimal getAvgDaysRain10mm() { return BigDecimal.valueOf(2); }
        @Override public BigDecimal getAvgDaysRain30mm() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgWindMaxForce() { return BigDecimal.valueOf(80); }
        @Override public BigDecimal getAvgDaysWind10() { return BigDecimal.valueOf(5); }
        @Override public BigDecimal getAvgDaysWindStrong() { return BigDecimal.ONE; }
        @Override public BigDecimal getAvgSnowFreshTotal() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgSnowFreshMax() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgDaysSnow() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgSnowDepthMax() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgDaysSnowCover10() { return BigDecimal.ZERO; }
        @Override public BigDecimal getAvgSunshineHours() { return BigDecimal.valueOf(150); }
        @Override public BigDecimal getAvgDaysNoSunshine() { return BigDecimal.valueOf(5); }
        @Override public BigDecimal getAvgHumidityMean() { return BigDecimal.valueOf(75.5); }
        @Override public BigDecimal getAvgDaysFog() { return BigDecimal.valueOf(2); }
        @Override public BigDecimal getAvgDaysThunderstorm() { return BigDecimal.ONE; }
        @Override public BigDecimal getAvgDaysHail() { return BigDecimal.ZERO; }
    }

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ObservationMonthlyService observationMonthlyService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private TokenRepository tokenRepository;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @DisplayName("GET /api/regions/name/{regionName}/monthly/latest - Should return latest observations by region name")
    void shouldGetLatestByRegionName() throws Exception {
        String regionName = "Bretagne";
        ObservationMonthlyResponse response = ObservationMonthlyResponse.builder()
                .id(1)
                .stationName("Brest")
                .build();

        Mockito.when(observationMonthlyService.getLatestByRegionName(regionName))
                .thenReturn(List.of(response));

        mockMvc.perform(get("/api/regions/name/{regionName}/monthly/latest", regionName))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].stationName").value("Brest"));
    }

    @Test
    @DisplayName("GET /api/regions/name/{regionName}/monthly/latest-avg - Should return latest average by region name")
    void shouldGetLatestAvgByRegionName() throws Exception {
        String regionName = "Bretagne";
        ObservationMonthlyAvgDTO avg = new ObservationMonthlyAvgTestImpl();

        Mockito.when(observationMonthlyService.getLatestAvgByRegion(regionName))
                .thenReturn(avg);

        mockMvc.perform(get("/api/regions/name/{regionName}/monthly/latest-avg", regionName))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avgHumidityMean").value(75.5));
    }

    @Test
    @DisplayName("GET /api/regions/{regionId}/monthly/latest - Should return latest observations by region id")
    void shouldGetLatestByRegionId() throws Exception {
        Integer regionId = 1;
        ObservationMonthlyResponse response = ObservationMonthlyResponse.builder()
                .id(1)
                .stationName("Brest")
                .build();

        Mockito.when(observationMonthlyService.getLatestByRegionId(regionId))
                .thenReturn(List.of(response));

        mockMvc.perform(get("/api/regions/{regionId}/monthly/latest", regionId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].stationName").value("Brest"));
    }
}
