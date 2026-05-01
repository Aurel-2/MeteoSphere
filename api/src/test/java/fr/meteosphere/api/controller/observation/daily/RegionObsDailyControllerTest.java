package fr.meteosphere.api.controller.observation.daily;

import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyAggregatedDTO;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyStatsEvolutionDTO;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.JwtService;
import fr.meteosphere.api.service.ObservationDailyService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RegionObsDailyController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class RegionObsDailyControllerTest {

    static class ObservationDailyStatsEvolutionTestImpl implements ObservationDailyStatsEvolutionDTO {
        @Override public LocalDate getDay() { return LocalDate.of(2024, 4, 12); }
        @Override public Double getTempMean() { return 11.2; }
        @Override public Double getMaxTempDay() { return 16.0; }
        @Override public Double getMinTempDay() { return 5.0; }
        @Override public Double getRecordMax() { return 22.0; }
        @Override public Double getRecordMin() { return 1.0; }
        @Override public Double getPrecipTotal() { return 4.5; }
        @Override public Double getWindSpeedMean() { return 12.3; }
        @Override public Double getWindGustMax() { return 30.0; }
        @Override public Double getHumidityMean() { return 68.0; }
        @Override public Boolean getIsRecordHot() { return Boolean.FALSE; }
        @Override public Boolean getIsRecordCold() { return Boolean.TRUE; }
    }

    static class ObservationDailyAggregatedTestImpl implements ObservationDailyAggregatedDTO {
        @Override public LocalDate getDay() { return LocalDate.of(2024, 4, 11); }
        @Override public Double getTempMean() { return 10.5; }
        @Override public Double getTempMin() { return 4.2; }
        @Override public Double getTempMax() { return 17.1; }
        @Override public Double getPrecipTotal() { return 3.3; }
        @Override public Double getWindSpeedMean() { return 8.4; }
        @Override public Double getWindGustMax() { return 24.5; }
        @Override public Double getHumidityMean() { return 72.0; }
        @Override public Double getHumidityMin() { return 50.0; }
        @Override public Double getHumidityMax() { return 91.0; }
        @Override public Boolean getHasSnow() { return Boolean.TRUE; }
        @Override public Boolean getHasFog() { return Boolean.FALSE; }
        @Override public Boolean getHasThunderstorm() { return Boolean.FALSE; }
        @Override public Boolean getHasHail() { return Boolean.FALSE; }
        @Override public Boolean getHasFrost() { return Boolean.FALSE; }
        @Override public Boolean getHasSnowCover() { return Boolean.TRUE; }
    }

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ObservationDailyService observationDailyService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private TokenRepository tokenRepository;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @DisplayName("GET /api/regions/name/{regionName}/daily/stats - Should return paginated daily stats")
    void shouldGetDailyStatsByRegionName() throws Exception {
        String regionName = "Bretagne";
        var page = new PageImpl<ObservationDailyStatsEvolutionDTO>(
            List.of(new ObservationDailyStatsEvolutionTestImpl()),
            PageRequest.of(0, 31),
            1
        );

        Mockito.when(observationDailyService.getDailyStats(ArgumentMatchers.eq(regionName), ArgumentMatchers.any(Pageable.class)))
                .thenReturn(page);

        mockMvc.perform(get("/api/regions/name/{regionName}/daily/stats", regionName)
                        .param("page", "0")
                        .param("size", "31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].day").value("2024-04-12"))
                .andExpect(jsonPath("$.content[0].tempMean").value(11.2));
    }

    @Test
    @DisplayName("GET /api/regions/name/{regionName}/daily/aggregated - Should return paginated daily aggregated data")
    void shouldGetDailyAggregatedByRegionName() throws Exception {
        String regionName = "Bretagne";
        var page = new PageImpl<ObservationDailyAggregatedDTO>(
            List.of(new ObservationDailyAggregatedTestImpl()),
            PageRequest.of(0, 31),
            1
        );

        Mockito.when(observationDailyService.getDailyAggregated(ArgumentMatchers.eq(regionName), ArgumentMatchers.any(Pageable.class)))
                .thenReturn(page);

        mockMvc.perform(get("/api/regions/name/{regionName}/daily/aggregated", regionName)
                        .param("page", "0")
                        .param("size", "31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].day").value("2024-04-11"))
                .andExpect(jsonPath("$.content[0].hasSnow").value(true));
    }
}