package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.station.StationResponse;
import fr.meteosphere.api.service.StationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Date;
import java.util.List;

@RestController
@RequestMapping("/api/stations")
@RequiredArgsConstructor
@Tag(name = "Stations", description = "Endpoints pour récupérer les données des stations")
public class StationController {

    private final StationService stationService;

    @Operation(summary = "Récupérer toutes les stations")
    @ApiResponse(responseCode = "200", description = "Liste des stations",
            content = @Content(schema = @Schema(implementation = StationResponse.class)))
    @GetMapping
    public ResponseEntity<List<StationResponse>> getAllStations() {
        return ResponseEntity.ok(stationService.getAllStations());
    }

    @Operation(summary = "Récupérer une station par son ID")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Station trouvée",
                    content = @Content(schema = @Schema(implementation = StationResponse.class))),
            @ApiResponse(responseCode = "404", description = "Station non trouvée")
    })
    @GetMapping("/{id}")
    public ResponseEntity<StationResponse> getStationById(@PathVariable Integer id) {
        return ResponseEntity.ok(stationService.getStationById(id));
    }

    @Operation(summary = "Récupérer une station par son code")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Station trouvée",
                    content = @Content(schema = @Schema(implementation = StationResponse.class))),
            @ApiResponse(responseCode = "404", description = "Station non trouvée")
    })
    @GetMapping("/code/{stationCode}")
    public ResponseEntity<StationResponse> getStationByCode(@PathVariable String stationCode) {
        return ResponseEntity.ok(stationService.getStationByCode(stationCode));
    }

    @Operation(summary = "Rechercher des stations par nom (partiel)")
    @ApiResponse(responseCode = "200", description = "Liste des stations correspondant au nom",
            content = @Content(schema = @Schema(implementation = StationResponse.class)))
    @GetMapping("/search")
    public ResponseEntity<List<StationResponse>> searchStationsByName(@RequestParam String name) {
        return ResponseEntity.ok(stationService.searchStationsByName(name));
    }

    @Operation(summary = "Récupérer les stations d'un département")
    @ApiResponse(responseCode = "200", description = "Liste des stations du département")
    @GetMapping("/dept/{deptCode}")
    public ResponseEntity<List<StationResponse>> getStationsByDepartment(@PathVariable String deptCode) {
        return ResponseEntity.ok(stationService.getStationsByDepartment(deptCode));
    }

    @Operation(summary = "Récupérer les stations actives sur un intervalle de dates")
    @ApiResponse(responseCode = "200", description = "Liste des stations")
    @GetMapping("/interval")
    public ResponseEntity<List<StationResponse>> getStationsByDateInterval(
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) Date startDate,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) Date endDate) {
        return ResponseEntity.ok(stationService.getStationsByDateInterval(startDate, endDate));
    }
}
