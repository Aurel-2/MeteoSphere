package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.PredictionTempMapper;
import fr.meteosphere.api.model.dto.prediction.PredictionResponse;
import fr.meteosphere.api.model.entity.PredictionTemp;
import fr.meteosphere.api.model.entity.Station;
import fr.meteosphere.api.repository.PredictionTempRepository;
import fr.meteosphere.api.repository.StationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PredictionTempServiceTest {

    @Mock
    private PredictionTempRepository predictionTempRepository;

    @Mock
    private StationRepository stationRepository;

    @Mock
    private PredictionTempMapper predictionTempMapper;

    @InjectMocks
    private PredictionTempService predictionTempService;

    private PredictionTemp predictionTemp;
    private PredictionResponse predictionResponse;
    private Station station;

    @BeforeEach
    void setUp() {
        station = Station.builder()
                .stationCode("75001")
                .name("Paris")
                .build();

        predictionTemp = PredictionTemp.builder()
                .id(1)
                .date(LocalDate.now())
                .temp(new BigDecimal("20.0"))
                .station(station)
                .build();

        predictionResponse = PredictionResponse.builder()
                .id(1)
                .date(LocalDate.now())
                .temp(new BigDecimal("20.0"))
                .stationCode("75001")
                .stationName("Paris")
                .build();
    }

    @Test
    @DisplayName("Should return all predictions")
    void getAllPredictions_shouldReturnList() {
        when(predictionTempRepository.findAll()).thenReturn(List.of(predictionTemp));
        when(predictionTempMapper.toDTO(predictionTemp)).thenReturn(predictionResponse);

        List<PredictionResponse> result = predictionTempService.getAllPredictions();

        assertThat(result).hasSize(1);
        assertThat(result.get(0)).isEqualTo(predictionResponse);
        verify(predictionTempRepository).findAll();
    }

    @Test
    @DisplayName("Should return predictions by station code")
    void getPredictionsByStation_shouldReturnList() {
        when(predictionTempRepository.findByStationStationCode("75001")).thenReturn(List.of(predictionTemp));
        when(predictionTempMapper.toDTO(predictionTemp)).thenReturn(predictionResponse);

        List<PredictionResponse> result = predictionTempService.getPredictionsByStation("75001");

        assertThat(result).hasSize(1);
        verify(predictionTempRepository).findByStationStationCode("75001");
    }

    @Test
    @DisplayName("Should return predictions by station code and date")
    void getPredictionsByStationAndDate_shouldReturnList() {
        LocalDate date = LocalDate.now();
        when(predictionTempRepository.findByStationStationCodeAndDate("75001", date)).thenReturn(List.of(predictionTemp));
        when(predictionTempMapper.toDTO(predictionTemp)).thenReturn(predictionResponse);

        List<PredictionResponse> result = predictionTempService.getPredictionsByStationAndDate("75001", date);

        assertThat(result).hasSize(1);
        verify(predictionTempRepository).findByStationStationCodeAndDate("75001", date);
    }
}
