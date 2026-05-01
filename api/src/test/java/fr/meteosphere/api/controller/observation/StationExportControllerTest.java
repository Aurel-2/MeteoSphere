package fr.meteosphere.api.controller.observation;

import fr.meteosphere.api.exception.StationClosedException;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.JwtService;
import fr.meteosphere.api.service.ObsExportService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ObsExportController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class StationExportControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ObsExportService stationExportService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private TokenRepository tokenRepository;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @DisplayName("GET /api/exports/stations/{stationCode} should return downloadable file")
    void givenValidRequest_whenExport_thenReturnFile() throws Exception {
        byte[] content = "csv-content".getBytes(StandardCharsets.UTF_8);
        ObsExportService.ExportFilePayload payload = new ObsExportService.ExportFilePayload(
                content,
                "export_station_75001_monthly_2024-01-01_2024-12-31.csv",
                "text/csv; charset=UTF-8");

        Mockito.when(stationExportService.exportStationData(
                "75001",
                "monthly",
                LocalDate.of(2024, 1, 1),
                LocalDate.of(2024, 12, 31)
        )).thenReturn(payload);

        mockMvc.perform(get("/api/exports/stations/{stationCode}", "75001")
                        .param("type", "monthly")
                        .param("year", "2024"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"export_station_75001_monthly_2024-01-01_2024-12-31.csv\""))
                .andExpect(content().bytes(content));
    }

    @Test
    @DisplayName("GET /api/exports/stations/{stationCode} should return 409 for closed station")
    void givenClosedStation_whenExport_thenReturnConflict() throws Exception {
        Mockito.when(stationExportService.exportStationData(
                "75001",
                "daily",
                LocalDate.of(2024, 3, 1),
                LocalDate.of(2024, 3, 31)
        )).thenThrow(new StationClosedException("La station 75001 est fermée. Export impossible."));

        mockMvc.perform(get("/api/exports/stations/{stationCode}", "75001")
                        .param("type", "daily")
                        .param("month", "2024-03"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("La station 75001 est fermée. Export impossible."));
    }
}