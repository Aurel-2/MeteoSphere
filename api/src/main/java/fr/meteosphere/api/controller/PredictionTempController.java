package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.prediction.PredictionResponse;
import fr.meteosphere.api.service.PredictionTempService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/predictions")
@RequiredArgsConstructor
@Tag(name = "Predictions", description = "Endpoints pour récupérer les prédictions de température")
public class PredictionTempController {

    private final PredictionTempService predictionTempService;

    @Operation(summary = "Récupérer toutes les prédictions")
    @ApiResponse(responseCode = "200", description = "Liste des prédictions",
            content = @Content(schema = @Schema(implementation = PredictionResponse.class)))
    @GetMapping
    public ResponseEntity<List<PredictionResponse>> getAllPredictions() {
        return ResponseEntity.ok(predictionTempService.getAllPredictions());
    }

    @Operation(summary = "Récupérer les prédictions pour une station")
    @ApiResponse(responseCode = "200", description = "Liste des prédictions de la station",
            content = @Content(schema = @Schema(implementation = PredictionResponse.class)))
    @GetMapping("/station/{stationCode}")
    public ResponseEntity<List<PredictionResponse>> getPredictionsByStation(@PathVariable String stationCode) {
        return ResponseEntity.ok(predictionTempService.getPredictionsByStation(stationCode));
    }

    @Operation(summary = "Récupérer les prédictions pour une date donnée")
    @ApiResponse(responseCode = "200", description = "Liste des prédictions pour la date",
            content = @Content(schema = @Schema(implementation = PredictionResponse.class)))
    @GetMapping("/date/{date}")
    public ResponseEntity<List<PredictionResponse>> getPredictionsByDate(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(predictionTempService.getPredictionsByDate(date));
    }

    @Operation(summary = "Récupérer lees prédictions par date et station")
    @ApiResponse(responseCode = "200", description = "Liste des prédictions pour la date et la station",
            content = @Content(schema = @Schema(implementation = PredictionResponse.class)))
    @GetMapping("/station/{stationCode}/date/{date}")
    public ResponseEntity<List<PredictionResponse>> getPredictionsByStationAndDate(
            @PathVariable String stationCode,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(predictionTempService.getPredictionsByStationAndDate(stationCode, date));
    }
}
