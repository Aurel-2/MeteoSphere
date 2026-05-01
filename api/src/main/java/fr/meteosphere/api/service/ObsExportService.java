package fr.meteosphere.api.service;

import com.opencsv.CSVWriter;
import fr.meteosphere.api.exception.NoDataAvailableException;
import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.exception.StationClosedException;
import fr.meteosphere.api.mapper.ObservationDailyMapper;
import fr.meteosphere.api.mapper.ObservationMonthlyMapper;
import fr.meteosphere.api.misc.PeriodType;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyResponse;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyResponse;
import fr.meteosphere.api.model.entity.ObservationDaily;
import fr.meteosphere.api.model.entity.ObservationMonthly;
import fr.meteosphere.api.model.entity.Station;
import fr.meteosphere.api.repository.ObservationDailyRepository;
import fr.meteosphere.api.repository.ObservationMonthlyRepository;
import fr.meteosphere.api.repository.StationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ObsExportService {

    private static final byte[] UTF8_BOM = new byte[]{(byte) 0xEF, (byte) 0xBB, (byte) 0xBF};
    private static final String CSV_CONTENT_TYPE = "text/csv; charset=UTF-8";

    private final StationRepository stationRepository;
    private final ObservationMonthlyRepository observationMonthlyRepository;
    private final ObservationDailyRepository observationDailyRepository;
    private final ObservationMonthlyMapper observationMonthlyMapper;
    private final ObservationDailyMapper observationDailyMapper;

    public ExportFilePayload exportStationData(String stationCode, String rawType, LocalDate startDate, LocalDate endDate) {
        validateStationCode(stationCode);

        PeriodType periodType = PeriodType.from(rawType);
        validateDateRange(startDate, endDate, periodType);

        String normalizedStationCode = stationCode.trim();
        Station station = stationRepository.findByStationCode(normalizedStationCode)
                .orElseThrow(() -> new ResourceNotFoundException("Station inexistante pour le code : " + normalizedStationCode));

        if (station.getEndDate() != null) {
            throw new StationClosedException("La station " + normalizedStationCode + " est fermée. Export impossible.");
        }

        return switch (periodType) {
            case MONTHLY -> exportMonthly(normalizedStationCode, startDate, endDate);
            case DAILY -> exportDaily(normalizedStationCode, startDate, endDate);
        };
    }
    private ExportFilePayload exportMonthly(String stationCode, LocalDate startDate, LocalDate endDate) {
        List<ObservationMonthly> observations = observationMonthlyRepository.findByStationCodeAndDateBetween(stationCode, startDate, endDate);

        List<ObservationMonthlyResponse> rows = observations.stream()
                .map(observationMonthlyMapper::toDTO)
                .toList();

        if (rows.isEmpty()) {
            throw new NoDataAvailableException(String.format(
                    "Aucune donnée mensuelle trouvée pour la station %s entre %s et %s.",
                    stationCode, startDate, endDate));
        }

        byte[] content = addUtf8Bom(exportMonthlyObservationsToCsv(rows));

        return new ExportFilePayload(content, buildFilename(stationCode, PeriodType.MONTHLY, startDate, endDate), CSV_CONTENT_TYPE);
    }

        private ExportFilePayload exportDaily(String stationCode, LocalDate startDate, LocalDate endDate) {

        List<ObservationDaily> observations = observationDailyRepository
                .findByStation_StationCodeAndDateBetweenOrderByDateAsc(stationCode, startDate, endDate);

        List<ObservationDailyResponse> rows = observations.stream()
                .map(observationDailyMapper::toDTO)
                .toList();

        if (rows.isEmpty()) {
            throw new NoDataAvailableException(String.format(
                    "Aucune donnée journalière trouvée pour la station %s entre %s et %s.",
                    stationCode, startDate, endDate));
        }

        byte[] content = addUtf8Bom(exportDailyObservationsToCsv(rows));

        return new ExportFilePayload(content, buildFilename(stationCode, PeriodType.DAILY, startDate, endDate), CSV_CONTENT_TYPE);
    }

    public byte[] exportMonthlyObservationsToCsv(List<ObservationMonthlyResponse> observations) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
             OutputStreamWriter writer = new OutputStreamWriter(baos, StandardCharsets.UTF_8);
             CSVWriter csvWriter = new CSVWriter(writer, ';',
                     CSVWriter.DEFAULT_QUOTE_CHARACTER,
                     CSVWriter.DEFAULT_ESCAPE_CHARACTER,
                     CSVWriter.DEFAULT_LINE_END)) {

            String[] header = {
                    "stationCode", "stationName", "date", "tempMean", "tempMaxMean",
                    "tempMinMean", "tempAbsMax", "tempAbsMin", "precipTotal",
                    "precipMaxDay", "windMaxForce", "sunshineHours", "humidityMean"
            };
            csvWriter.writeNext(header);

            for (ObservationMonthlyResponse obs : observations) {
                csvWriter.writeNext(new String[]{
                        obs.getStationCode(),
                        obs.getStationName(),
                        String.valueOf(obs.getDate()),
                        format(obs.getTempMean()),
                        format(obs.getTempMaxMean()),
                        format(obs.getTempMinMean()),
                        format(obs.getTempAbsMax()),
                        format(obs.getTempAbsMin()),
                        format(obs.getPrecipTotal()),
                        format(obs.getPrecipMaxDay()),
                        format(obs.getWindMaxForce()),
                        format(obs.getSunshineHours()),
                        format(obs.getHumidityMean())
                });
            }

            csvWriter.flush();
            return baos.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Erreur lors de la génération du CSV mensuel", e);
        }
    }

    public byte[] exportDailyObservationsToCsv(List<ObservationDailyResponse> observations) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
             OutputStreamWriter writer = new OutputStreamWriter(baos, StandardCharsets.UTF_8);
             CSVWriter csvWriter = new CSVWriter(writer, ';',
                     CSVWriter.DEFAULT_QUOTE_CHARACTER,
                     CSVWriter.DEFAULT_ESCAPE_CHARACTER,
                     CSVWriter.DEFAULT_LINE_END)) {

            String[] header = {
                    "stationCode", "stationName", "date", "tempMin", "tempMean", "tempMax",
                    "precipTotal", "windSpeedMean", "windGustMax", "humidityMean",
                    "humidityMin", "humidityMax", "hasSnow", "hasFog", "hasThunderstorm",
                    "hasHail", "hasFrost", "hasSnowCover"
            };
            csvWriter.writeNext(header);

            for (ObservationDailyResponse obs : observations) {
                csvWriter.writeNext(new String[]{
                        obs.getStationCode(),
                        obs.getStationName(),
                        format(obs.getDate()),
                        format(obs.getTempMin()),
                        format(obs.getTempMean()),
                        format(obs.getTempMax()),
                        format(obs.getPrecipTotal()),
                        format(obs.getWindSpeedMean()),
                        format(obs.getWindGustMax()),
                        format(obs.getHumidityMean()),
                        format(obs.getHumidityMin()),
                        format(obs.getHumidityMax()),
                        format(obs.getHasSnow()),
                        format(obs.getHasFog()),
                        format(obs.getHasThunderstorm()),
                        format(obs.getHasHail()),
                        format(obs.getHasFrost()),
                        format(obs.getHasSnowCover())
                });
            }

            csvWriter.flush();
            return baos.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Erreur lors de la génération du CSV journalier", e);
        }
    }

    private void validateStationCode(String stationCode) {
        if (stationCode == null || stationCode.isBlank()) {
            throw new IllegalArgumentException("Le code station est obligatoire.");
        }

        if (!stationCode.trim().matches("^[A-Za-z0-9]{1,8}$")) {
            throw new IllegalArgumentException("Le code station doit contenir entre 1 et 8 caractères alphanumériques.");
        }
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate, PeriodType periodType) {
        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException("Les dates de début et de fin sont obligatoires.");
        }

        if (startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("La date de début doit être antérieure ou égale à la date de fin.");
        }

        LocalDate maxEndDate = switch (periodType) {
            case MONTHLY -> startDate.plusYears(1).minusDays(1);
            case DAILY -> startDate.plusMonths(1).minusDays(1);
        };

        if (endDate.isAfter(maxEndDate)) {
            throw new IllegalArgumentException(periodType == PeriodType.MONTHLY
                    ? "La période mensuelle ne peut pas dépasser 12 mois."
                    : "La période journalière ne peut pas dépasser 1 mois.");
        }
    }

    private String buildFilename(String stationCode, PeriodType periodType, LocalDate startDate, LocalDate endDate) {
        return String.format("export_station_%s_%s_%s_%s.csv", stationCode, periodType.value, startDate, endDate);
    }

    private byte[] addUtf8Bom(byte[] content) {
        byte[] finalContent = new byte[UTF8_BOM.length + content.length];
        System.arraycopy(UTF8_BOM, 0, finalContent, 0, UTF8_BOM.length);
        System.arraycopy(content, 0, finalContent, UTF8_BOM.length, content.length);
        return finalContent;
    }

    private String format(Object val) {
        return val != null ? val.toString() : "";
    }

    public record ExportFilePayload(byte[] content, String fileName, String contentType) {}
}