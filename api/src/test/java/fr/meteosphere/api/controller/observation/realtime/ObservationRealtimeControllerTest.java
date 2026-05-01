package fr.meteosphere.api.controller.observation.realtime;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import fr.meteosphere.api.model.dto.realtime.RealtimeStationDTO;
import fr.meteosphere.api.model.entity.ObservationRealtime;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.JwtService;
import fr.meteosphere.api.service.ObservationRealtimeService;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ObservationRealtimeController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class ObservationRealtimeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ObservationRealtimeService service;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private TokenRepository tokenRepository;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @DisplayName(
        "GET /api/realtime/{stationCode}/history - Should return history"
    )
    void shouldGetHistory() throws Exception {
        String stationCode = "75001";
        ObservationRealtime obs = ObservationRealtime.builder()
            .id(1)
            .temp(Double.valueOf(15.5))
            .observationTime(Instant.parse("2024-04-12T10:00:00Z"))
            .build();

        Mockito.when(service.getHistory(stationCode)).thenReturn(List.of(obs));

        mockMvc
            .perform(get("/api/realtime/{stationCode}/history", stationCode))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].temp").value(15.5))
            .andExpect(
                jsonPath("$[0].observationTime").value("2024-04-12T10:00:00Z")
            );
    }

    @Test
    @DisplayName("GET /api/realtime/latest-map - Should return latest map data")
    void shouldGetLatestMap() throws Exception {
        RealtimeStationDTO dto = new RealtimeStationDTO(
            "75001",
            "Paris",
            48.85,
            2.35,
            Instant.parse("2024-04-12T10:00:00Z"),
            15.5,
            60.0,
            10.0,
            20.0,
            180.0,
            1013.0,
            0.0
        );

        Mockito.when(service.getLatestMap()).thenReturn(List.of(dto));

        mockMvc
            .perform(get("/api/realtime/latest-map"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].stationCode").value("75001"))
            .andExpect(jsonPath("$[0].temp").value(15.5));
    }
}
