



package fr.meteosphere.api.controller.observation.monthly;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyAujourdHuiDansLHistoireDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyEvolutionDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyMonthComparisonDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyRegionSunInfoDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyResponse;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyStats12MonthsDTO;

import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyAvgDTO;
import fr.meteosphere.api.model.dto.observation.monthly.*;
import fr.meteosphere.api.service.ObservationMonthlyService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/regions")
@RequiredArgsConstructor

@Tag(name = "Observations mensuelles par région", description = "Endpoints pour récupérer les observations météorologiques mensuelles par région")
public class RegionObsMonthlyController {
 private final ObservationMonthlyService observationMonthlyService;





     @Operation(summary = "ObservationMonthly - Aujourd'hui dans l'histoire : statistiques pour une région")
    @GetMapping("/name/{regionName}/stats")
    public ResponseEntity<ObservationMonthlyAujourdHuiDansLHistoireDTO> getStatsByRegion(
            @PathVariable String regionName
    ) {
        ObservationMonthlyAujourdHuiDansLHistoireDTO result = observationMonthlyService.getStatsByRegion(regionName);
        return ResponseEntity.ok(result);
    }

    @Operation(summary = "ObservationMonthly - Aujourd'hui dans l'histoire : statistiques pour toutes les régions")
    @GetMapping("/all-regions/stats")
    public ResponseEntity<List<ObservationMonthlyAujourdHuiDansLHistoireDTO>> getStatsAllRegions() {
        List<ObservationMonthlyAujourdHuiDansLHistoireDTO> result = observationMonthlyService.getStatsAllRegions();
        return ResponseEntity.ok(result);
    }





            @Operation(summary = "Récupère les statistiques mensuelles des 12 derniers mois pour une région")
            @ApiResponse(
                responseCode = "200",
                description = "Liste des évolutions mensuelles",
                content = @Content(schema = @Schema(implementation = ObservationMonthlyEvolutionDTO.class))
            )
            @GetMapping("/name/{regionName}/monthly/stats-evolution")
            public ResponseEntity<List<ObservationMonthlyEvolutionDTO>> getLast12MonthsEvolution(
                    @PathVariable String regionName
            ) {
                List<ObservationMonthlyEvolutionDTO> result = observationMonthlyService.getLast12MonthsEvolution(regionName);
                return ResponseEntity.ok(result);
            }






         @Operation(summary = "Comparer les mois les plus extrêmes (12 derniers mois vs historique)")
        @ApiResponse(
                responseCode = "200",
                description = "Comparaison des mois records",
                content = @Content(schema = @Schema(implementation = ObservationMonthlyMonthComparisonDTO.class))
        )
        @GetMapping("/name/{regionName}/monthly/month-comparison")
        public ResponseEntity<List<ObservationMonthlyMonthComparisonDTO>> getMonthComparison(
                @PathVariable String regionName) {
            List<ObservationMonthlyMonthComparisonDTO> result =
                    observationMonthlyService.getMonthComparison(regionName);

            return ResponseEntity.ok(result);
        }









    @Operation(summary = "Récupérer les statistiques mensuelles (max, min, avg) pour les 12 derniers mois d'une région")
    @ApiResponse(responseCode = "200", description = "Statistiques mensuelles pour les 12 derniers mois",
                content = @Content(schema = @Schema(implementation = ObservationMonthlyStats12MonthsDTO.class)))
    @GetMapping("/name/{regionName}/monthly/stats-12-months")
        public ResponseEntity<List<ObservationMonthlyStats12MonthsDTO>> getMonthlyStats12Months(
                @PathVariable String regionName) {
            List<ObservationMonthlyStats12MonthsDTO> stats = observationMonthlyService.getMonthlyStats12Months(regionName);
            return ResponseEntity.ok(stats);
        }

   



    
    @Operation(summary = "Récupérer les informations solaires et météorologiques les plus récentes pour une région")
    @GetMapping("/name/{regionName}/regions/nearby-sun-info")
    public ResponseEntity<ObservationMonthlyRegionSunInfoDTO> getLatestSunInfoByRegion(
            @PathVariable String regionName
    ) {
        return ResponseEntity.ok(observationMonthlyService.getLatestSunInfoByRegion(regionName));
    }


     @Operation(summary = "Récupérer les moyennes des observations mensuelles pour la dernière date d'une région" )
    @GetMapping("/name/{regionName}/monthly/latest-avg")
    public ResponseEntity<ObservationMonthlyAvgDTO> getLatestAvgByRegion(
            @PathVariable String regionName
    ) {
        ObservationMonthlyAvgDTO result =
                observationMonthlyService.getLatestAvgByRegion(regionName);

        return ResponseEntity.ok(result);
    }




  



    @Operation(summary = "Récupérer la dernière observation mensuelle de chaque station pour une région (par ID)")
    @GetMapping("/{regionId}/monthly/latest")
    public ResponseEntity<List<ObservationMonthlyResponse>> getLatestByRegion(@PathVariable Integer regionId) {
        return ResponseEntity.ok(observationMonthlyService.getLatestByRegionId(regionId));
    }

    @Operation(summary = "Récupérer la dernière observation mensuelle de chaque station pour une région (par nom)")
    @GetMapping("/name/{regionName}/monthly/latest")
    public ResponseEntity<List<ObservationMonthlyResponse>> getLatestByRegionName(@PathVariable String regionName) {
        return ResponseEntity.ok(observationMonthlyService.getLatestByRegionName(regionName));
    }

    

    @Operation(summary = "Récupérer toutes les observations mensuelles d'une région")
    @ApiResponse(responseCode = "200", description = "Liste des observations",
            content = @Content(schema = @Schema(implementation = ObservationMonthlyResponse.class)))
    @GetMapping("/{regionId}/monthly")
    public ResponseEntity<List<ObservationMonthlyResponse>> getAllObservationsByRegion(@PathVariable Integer regionId) {
        return ResponseEntity.ok(observationMonthlyService.getAllObservationsByRegion(regionId));
    }


  
     @Operation(summary = "Récupérer toutes les observations mensuelles d'une région par le nom")
    @ApiResponse(
        responseCode = "200",
        description = "Liste des observations",
        content = @Content(schema = @Schema(implementation = ObservationMonthlyResponse.class))
    )
   /*  @GetMapping("/name/{regionName}/monthly")
    public ResponseEntity<List<ObservationMonthlyResponse>> getAllObservationsByRegionName(
            @PathVariable String regionName) {
        return ResponseEntity.ok(observationMonthlyService.getAllObservationsByRegionName(regionName));
    }*/
  


                @GetMapping("/name/{regionName}/monthly")
            public ResponseEntity<Page<ObservationMonthlyResponse>> getAllObservationsByRegionName(
                    @PathVariable String regionName,
                    @RequestParam(defaultValue = "0") int page,
                    @RequestParam(defaultValue = "10") int size
            ) {
                Pageable pageable = PageRequest.of(page, size);

                return ResponseEntity.ok(
                        observationMonthlyService.getAllObservationsByRegionName(regionName, pageable)
                );
            }





    @Operation(summary = "Récupérer les observations mensuelles d'une région sur une période")
    @ApiResponse(responseCode = "200", description = "Liste des observations pour la période",
            content = @Content(schema = @Schema(implementation = ObservationMonthlyResponse.class)))
    @GetMapping("/{regionId}/monthly/period")
    public ResponseEntity<List<ObservationMonthlyResponse>> getObservationsByRegionAndPeriod(
            @PathVariable Integer regionId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(observationMonthlyService.getObservationsByRegionAndPeriod(regionId, startDate, endDate));
    }

    @Operation(summary = "Récupérer les températures mensuelles d'une région")
    @ApiResponse(responseCode = "200", description = "Température(s) de la région",
            content = @Content(schema = @Schema(implementation = TemperatureResponse.class)))
    @GetMapping("/{regionId}/monthly/temperature")
    public ResponseEntity<List<TemperatureResponse>> getTemperatureByRegion(
            @PathVariable Integer regionId,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        if (month != null) {
            return ResponseEntity.ok(observationMonthlyService.getTemperatureByRegion(regionId, month));
        }
        return ResponseEntity.ok(observationMonthlyService.getTemperatureByRegion(regionId, startDate, endDate));
    }

    @Operation(summary = "Récupérer les précipitations mensuelles d'une région")
    @ApiResponse(responseCode = "200", description = "Précipitations de la région",
            content = @Content(schema = @Schema(implementation = PrecipitationResponse.class)))
    @GetMapping("/{regionId}/monthly/precipitation")
    public ResponseEntity<List<PrecipitationResponse>> getPrecipitationByRegion(
            @PathVariable Integer regionId,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        if (month != null) {
            return ResponseEntity.ok(observationMonthlyService.getPrecipitationByRegion(regionId, month));
        }
        return ResponseEntity.ok(observationMonthlyService.getPrecipitationByRegion(regionId, startDate, endDate));
    }

    @Operation(summary = "Récupérer le vent mensuel d'une région")
    @ApiResponse(responseCode = "200", description = "Vent de la région",
            content = @Content(schema = @Schema(implementation = WindResponse.class)))
    @GetMapping("/{regionId}/monthly/wind")
    public ResponseEntity<List<WindResponse>> getWindByRegion(
            @PathVariable Integer regionId,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        if (month != null) {
            return ResponseEntity.ok(observationMonthlyService.getWindByRegion(regionId, month));
        }
        return ResponseEntity.ok(observationMonthlyService.getWindByRegion(regionId, startDate, endDate));
    }

    @Operation(summary = "Récupérer l'enneigement mensuel d'une région")
    @ApiResponse(responseCode = "200", description = "Neige de la région",
            content = @Content(schema = @Schema(implementation = SnowResponse.class)))
    @GetMapping("/{regionId}/monthly/snow")
    public ResponseEntity<List<SnowResponse>> getSnowByRegion(
            @PathVariable Integer regionId,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        if (month != null) {
            return ResponseEntity.ok(observationMonthlyService.getSnowByRegion(regionId, month));
        }
        return ResponseEntity.ok(observationMonthlyService.getSnowByRegion(regionId, startDate, endDate));
    }

    @Operation(summary = "Récupérer l'ensoleillement et humidité mensuelle d'une région")
    @ApiResponse(responseCode = "200", description = "Ensoleillement / Humidité de la région",
            content = @Content(schema = @Schema(implementation = SunshineHumidityResponse.class)))
    @GetMapping("/{regionId}/monthly/sunshine")
    public ResponseEntity<List<SunshineHumidityResponse>> getSunshineHumidityByRegion(
            @PathVariable Integer regionId,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        if (month != null) {
            return ResponseEntity.ok(observationMonthlyService.getSunshineHumidityByRegion(regionId, month));
        }
        return ResponseEntity.ok(observationMonthlyService.getSunshineHumidityByRegion(regionId, startDate, endDate));
    }

    @Operation(summary = "Récupérer les phénomènes météorologiques mensuels d'une région")
    @ApiResponse(responseCode = "200", description = "Phénomènes de la région",
            content = @Content(schema = @Schema(implementation = PhenomenaResponse.class)))
    @GetMapping("/{regionId}/monthly/phenomena")
    public ResponseEntity<List<PhenomenaResponse>> getPhenomenaByRegion(
            @PathVariable Integer regionId,
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        if (month != null) {
            return ResponseEntity.ok(observationMonthlyService.getPhenomenaByRegion(regionId, month));
        }
        return ResponseEntity.ok(observationMonthlyService.getPhenomenaByRegion(regionId, startDate, endDate));
    }
}
