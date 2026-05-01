package fr.meteosphere.api.controller.observation.daily;

import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyAggregatedDTO;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyEvolutionDTO;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyPhenomenaDTO;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyResponse;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyStatsEvolutionDTO;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyStatsDTO;
import fr.meteosphere.api.service.ObservationDailyService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/regions")
@RequiredArgsConstructor
@Tag(name = "Observations quotidiennes par région", description = "Endpoints pour les observations météo quotidiennes")
public class RegionObsDailyController {

    private final ObservationDailyService service;

    @Operation(summary = "Récupérer les observations des 12 derniers mois (nom région)")
    @ApiResponse(responseCode = "200", description = "Liste des observations",
            content = @Content(schema = @Schema(implementation = ObservationDailyResponse.class)))
    @GetMapping("/name/{regionName}/daily")
    public ResponseEntity<List<ObservationDailyResponse>> getByRegionName(@PathVariable String regionName) {
        return ResponseEntity.ok(service.getObservationsByRegionName(regionName));
    }

    @Operation(summary = "Récupérer les observations des 12 derniers mois (id région)")
    @GetMapping("/{regionId}/daily")
    public ResponseEntity<List<ObservationDailyResponse>> getByRegionId(@PathVariable Integer regionId) {
        return ResponseEntity.ok(service.getObservationsByRegionId(regionId));
    }

    @Operation(summary = "Dernières observations par station (nom région)")
    @GetMapping("/name/{regionName}/daily/latest")
    public ResponseEntity<List<ObservationDailyResponse>> getLatestByRegionName(@PathVariable String regionName) {
        return ResponseEntity.ok(service.getLatestObservationsByRegionName(regionName));
    }

    @Operation(summary = "Dernières observations par station (id région)")
    @GetMapping("/{regionId}/daily/latest")
    public ResponseEntity<List<ObservationDailyResponse>> getLatestByRegionId(@PathVariable Integer regionId) {
        return ResponseEntity.ok(service.getLatestObservationsByRegionId(regionId));
    }

    @Operation(summary = "Statistiques des 12 derniers mois")
    @ApiResponse(responseCode = "200", description = "Statistiques météo",
            content = @Content(schema = @Schema(implementation = ObservationDailyStatsDTO.class)))
    @GetMapping("/name/{regionName}/daily/stats-12-months")
    public ResponseEntity<ObservationDailyStatsDTO> getStats(@PathVariable String regionName) {
        return ResponseEntity.ok(service.getStatsLast12MonthsByRegion(regionName));
    }

    @Operation(summary = "Évolution journalière sur 12 mois")
    @GetMapping("/name/{regionName}/daily/evolution")
    public ResponseEntity<List<ObservationDailyEvolutionDTO>> getEvolution(@PathVariable String regionName) {
        return ResponseEntity.ok(service.getDailyEvolutionLast12MonthsByRegion(regionName));
    }
    @Operation(summary = "Phénomènes météo sur 12 mois")
    @GetMapping("/name/{regionName}/daily/phenomena")
    public ResponseEntity<List<ObservationDailyPhenomenaDTO>> getPhenomena(@PathVariable String regionName) {
        return ResponseEntity.ok(service.getPhenomenaLast12MonthsByRegion(regionName));
    }

    @Operation(summary = "Statistiques journalières paginées")
    @ApiResponse(responseCode = "200", description = "Statistiques journalières",
            content = @Content(schema = @Schema(implementation = ObservationDailyStatsEvolutionDTO.class)))
    @GetMapping("/name/{regionName}/daily/stats")
    public ResponseEntity<Page<ObservationDailyStatsEvolutionDTO>> getDailyStats(
            @PathVariable String regionName,
            Pageable pageable
    ) {
        return ResponseEntity.ok(service.getDailyStats(regionName, pageable));
    }

    @Operation(summary = "Données journalières agrégées paginées")
    @ApiResponse(responseCode = "200", description = "Données journalières agrégées",
            content = @Content(schema = @Schema(implementation = ObservationDailyAggregatedDTO.class)))
    @GetMapping("/name/{regionName}/daily/aggregated")
    public ResponseEntity<Page<ObservationDailyAggregatedDTO>> getDailyAggregated(
            @PathVariable String regionName,
            Pageable pageable
    ) {
        return ResponseEntity.ok(service.getDailyAggregated(regionName, pageable));
    }
}