package fr.meteosphere.api.controller.observation;

import fr.meteosphere.api.service.ObsExportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.YearMonth;

@RestController
@RequestMapping("/api/exports")
@RequiredArgsConstructor
@Tag(name = "Export station", description = "Endpoints pour exporter les observations d'une station")
public class ObsExportController {

    private final ObsExportService stationExportService;

    @Operation(summary = "Exporter les données d'une station (mensuel ou journalier)")
    @GetMapping("/stations/{stationCode}")
    public ResponseEntity<byte[]> exportStationData(
            @Parameter(description = "Code station", required = true)
            @PathVariable String stationCode,
            @Parameter(description = "Type de données: monthly | daily", required = true)
            @RequestParam String type,
            @Parameter(description = "Année d'export pour monthly (ex: 2026)")
            @RequestParam(required = false) Integer year,
            @Parameter(description = "Mois d'export pour daily (format yyyy-MM)")
            @RequestParam(required = false) @DateTimeFormat(pattern = "yyyy-MM") YearMonth month,
            @Parameter(description = "Date de début (yyyy-MM-dd). Optionnel, compatibilité ancienne API")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @Parameter(description = "Date de fin (yyyy-MM-dd). Optionnel, compatibilité ancienne API")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        DateRange dateRange = resolveDateRange(type, year, month, startDate, endDate);

        ObsExportService.ExportFilePayload payload = stationExportService.exportStationData(
                stationCode,
                type,
                dateRange.startDate(),
                dateRange.endDate());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + payload.fileName() + "\"")
                .contentType(MediaType.parseMediaType(payload.contentType()))
                .contentLength(payload.content().length)
                .body(payload.content());
    }

    private DateRange resolveDateRange(String type, Integer year, YearMonth month, LocalDate startDate, LocalDate endDate) {
        if (startDate != null || endDate != null) {
            if (startDate == null || endDate == null) {
                throw new IllegalArgumentException("Les paramètres startDate et endDate doivent être fournis ensemble.");
            }

            return new DateRange(startDate, endDate);
        }

        if ("monthly".equalsIgnoreCase(type)) {
            if (year == null) {
                throw new IllegalArgumentException("Le paramètre 'year' est obligatoire pour un export monthly.");
            }

            return new DateRange(LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31));
        }

        if ("daily".equalsIgnoreCase(type)) {
            if (month == null) {
                throw new IllegalArgumentException("Le paramètre 'month' est obligatoire pour un export daily (yyyy-MM).");
            }

            return new DateRange(month.atDay(1), month.atEndOfMonth());
        }

        throw new IllegalArgumentException("Type d'export invalide. Valeurs autorisées : monthly, daily.");
    }

    private record DateRange(LocalDate startDate, LocalDate endDate) {
    }
}