package fr.meteosphere.api.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import fr.meteosphere.api.model.dto.prediction.PredictionResponse;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.JwtService;
import fr.meteosphere.api.service.PredictionTempService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;

@WebMvcTest(PredictionTempController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class PredictionTempControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private PredictionTempService predictionTempService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private TokenRepository tokenRepository;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @DisplayName("GET /api/predictions - Should return all predictions")
    void whenGetAllPredictions_thenReturnList() throws Exception {
        PredictionResponse response = PredictionResponse.builder()
                .id(1)
                .date(LocalDate.now())
                .temp(new BigDecimal("20.0"))
                .stationCode("75001")
                .stationName("Paris")
                .build();

        Mockito.when(predictionTempService.getAllPredictions()).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/predictions"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].id").value(1))
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].stationCode").value("75001"));
    }

    @Test
    @DisplayName("GET /api/predictions/station/{stationCode} - Should return predictions for station")
    void givenStationCode_whenGetPredictionsByStation_thenReturnList() throws Exception {
        String stationCode = "75001";
        PredictionResponse response = PredictionResponse.builder()
                .stationCode(stationCode)
                .temp(new BigDecimal("20.0"))
                .build();

        Mockito.when(predictionTempService.getPredictionsByStation(stationCode)).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/predictions/station/{stationCode}", stationCode))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].stationCode").value(stationCode));
    }

    @Test
    @DisplayName("GET /api/predictions/date/{date} - Should return predictions for date")
    void givenDate_whenGetPredictionsByDate_thenReturnList() throws Exception {
        LocalDate date = LocalDate.of(2023, 1, 1);
        PredictionResponse response = PredictionResponse.builder()
                .date(date)
                .temp(new BigDecimal("20.0"))
                .build();

        Mockito.when(predictionTempService.getPredictionsByDate(date)).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/predictions/date/{date}", "2023-01-01"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].date").value("2023-01-01"));
    }

    @Test
    @DisplayName("GET /api/predictions/station/{stationCode}/date/{date} - Should return predictions for station and date")
    void givenStationAndDate_whenGetByStationAndDate_thenReturnList() throws Exception {
        String stationCode = "75001";
        LocalDate date = LocalDate.of(2023, 1, 1);
        PredictionResponse response = PredictionResponse.builder()
                .stationCode(stationCode)
                .date(date)
                .build();

        Mockito.when(predictionTempService.getPredictionsByStationAndDate(stationCode, date)).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/predictions/station/{stationCode}/date/{date}", stationCode, "2023-01-01"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].stationCode").value(stationCode))
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].date").value("2023-01-01"));
    }
}
