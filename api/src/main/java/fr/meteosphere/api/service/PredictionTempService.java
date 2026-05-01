package fr.meteosphere.api.service;

import fr.meteosphere.api.mapper.PredictionTempMapper;
import fr.meteosphere.api.model.dto.prediction.PredictionResponse;
import fr.meteosphere.api.repository.PredictionTempRepository;
import fr.meteosphere.api.repository.StationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PredictionTempService {
    private final PredictionTempRepository predictionTempRepository;
    private final StationRepository stationRepository;
    private final PredictionTempMapper predictionTempMapper;

    public List<PredictionResponse> getAllPredictions() {
        return predictionTempRepository.findAll().stream()
                .map(predictionTempMapper::toDTO)
                .collect(Collectors.toList());
    }

    public List<PredictionResponse> getPredictionsByStation(String stationCode) {
        return predictionTempRepository.findByStationStationCode(stationCode).stream()
                .map(predictionTempMapper::toDTO)
                .collect(Collectors.toList());
    }

    public List<PredictionResponse> getPredictionsByDate(LocalDate date) {
        return predictionTempRepository.findByDate(date).stream()
                .map(predictionTempMapper::toDTO)
                .collect(Collectors.toList());
    }
    public List<PredictionResponse> getPredictionsByStationAndDate(String stationCode, LocalDate date) {
        return predictionTempRepository.findByStationStationCodeAndDate(stationCode, date).stream()
                .map(predictionTempMapper::toDTO)
                .collect(Collectors.toList());
    }
}
