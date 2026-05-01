package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.NoDataAvailableException;
import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.exception.StationClosedException;
import fr.meteosphere.api.mapper.ObservationDailyMapper;
import fr.meteosphere.api.mapper.ObservationMonthlyMapper;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyResponse;
import fr.meteosphere.api.model.entity.ObservationMonthly;
import fr.meteosphere.api.model.entity.Station;
import fr.meteosphere.api.repository.ObservationDailyRepository;
import fr.meteosphere.api.repository.ObservationMonthlyRepository;
import fr.meteosphere.api.repository.StationRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Date;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StationExportServiceTest {

    @Mock
    private StationRepository stationRepository;

    @Mock
    private ObservationMonthlyRepository observationMonthlyRepository;

    @Mock
    private ObservationDailyRepository observationDailyRepository;

    @Mock
    private ObservationMonthlyMapper observationMonthlyMapper;

    @Mock
    private ObservationDailyMapper observationDailyMapper;

    @InjectMocks
    private ObsExportService stationExportService;

    @Test
    @DisplayName("Should throw when station does not exist")
    void givenMissingStation_whenExport_thenThrowResourceNotFound() {
        when(stationRepository.findByStationCode("75001")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> stationExportService.exportStationData(
                "75001",
                "monthly",
                LocalDate.of(2024, 1, 1),
                LocalDate.of(2024, 1, 31)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Station inexistante");
    }

    @Test
    @DisplayName("Should block export for closed stations")
    void givenClosedStation_whenExport_thenThrowStationClosed() {
        Station station = new Station();
        station.setStationCode("75001");
        station.setEndDate(new Date());
        when(stationRepository.findByStationCode("75001")).thenReturn(Optional.of(station));

        assertThatThrownBy(() -> stationExportService.exportStationData(
                "75001",
                "monthly",
                LocalDate.of(2024, 1, 1),
                LocalDate.of(2024, 1, 31)))
                .isInstanceOf(StationClosedException.class)
                .hasMessageContaining("fermée");
    }

    @Test
    @DisplayName("Should reject daily periods longer than one month")
    void givenDailyPeriodTooLong_whenExport_thenThrowIllegalArgument() {
        assertThatThrownBy(() -> stationExportService.exportStationData(
                "75001",
                "daily",
                LocalDate.of(2024, 1, 1),
                LocalDate.of(2024, 2, 15)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("1 mois");
    }

    @Test
    @DisplayName("Should export monthly data with BOM in CSV format")
    void givenMonthlyData_whenExportCsv_thenReturnPayload() {
        Station station = new Station();
        station.setStationCode("75001");

        ObservationMonthly observationMonthly = new ObservationMonthly();
        ObservationMonthlyResponse row = ObservationMonthlyResponse.builder().stationCode("75001").build();

        when(stationRepository.findByStationCode("75001")).thenReturn(Optional.of(station));
        when(observationMonthlyRepository.findByStationCodeAndDateBetween(
                "75001",
                LocalDate.of(2024, 1, 1),
                LocalDate.of(2024, 12, 31)))
                .thenReturn(List.of(observationMonthly));
        when(observationMonthlyMapper.toDTO(observationMonthly)).thenReturn(row);

        ObsExportService.ExportFilePayload payload = stationExportService.exportStationData(
                "75001",
                "monthly",
                LocalDate.of(2024, 1, 1),
                LocalDate.of(2024, 12, 31));

        assertThat(payload.fileName()).contains("monthly").endsWith(".csv");
        assertThat(payload.contentType()).isEqualTo("text/csv; charset=UTF-8");
        assertThat(payload.content()).startsWith((byte) 0xEF, (byte) 0xBB, (byte) 0xBF);
    }

    @Test
    @DisplayName("Should throw when no daily data exists for period")
    void givenNoDailyData_whenExport_thenThrowNoDataException() {
        Station station = new Station();
        station.setStationCode("75001");

        when(stationRepository.findByStationCode("75001")).thenReturn(Optional.of(station));
        when(observationDailyRepository.findByStation_StationCodeAndDateBetweenOrderByDateAsc(
                "75001",
                LocalDate.of(2024, 3, 1),
                LocalDate.of(2024, 3, 15)))
                .thenReturn(List.of());

        assertThatThrownBy(() -> stationExportService.exportStationData(
                "75001",
                "daily",
                LocalDate.of(2024, 3, 1),
                LocalDate.of(2024, 3, 15)))
                .isInstanceOf(NoDataAvailableException.class)
                .hasMessageContaining("Aucune donnée journalière");
    }
}