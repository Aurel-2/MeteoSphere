package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.region.RegionResponse;
import fr.meteosphere.api.service.RegionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/regions")
@RequiredArgsConstructor
@Tag(name = "Régions", description = "Endpoints pour récupérer les données des régions")
public class RegionController {

    private final RegionService regionService;

    @Operation(summary = "Récupérer toutes les régions")
    @ApiResponse(responseCode = "200", description = "Liste de toutes les régions",
            content = @Content(schema = @Schema(implementation = RegionResponse.class)))
    @GetMapping
    public ResponseEntity<List<RegionResponse>> getAllRegions() {
        return ResponseEntity.ok(regionService.getAllRegions());
    }

    @Operation(summary = "Récupérer une région avec ses départements par ID")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Région trouvée avec ses départements",
                    content = @Content(schema = @Schema(implementation = RegionResponse.class))),
            @ApiResponse(responseCode = "404", description = "Région non trouvée")
    })
    @GetMapping("/{id}")
    public ResponseEntity<RegionResponse> getRegionWithDepartements(@PathVariable Integer id) {
        return ResponseEntity.ok(regionService.getRegionWithDpt(id));
    }

    @Operation(summary = "Récupérer une région par son nom")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Région trouvée",
                    content = @Content(schema = @Schema(implementation = RegionResponse.class))),
            @ApiResponse(responseCode = "404", description = "Région non trouvée")
    })
    @GetMapping("/name/{name}")
    public ResponseEntity<RegionResponse> getRegionByName(@PathVariable String name) {
        return ResponseEntity.ok(regionService.getRegionByName(name));
    }
}
