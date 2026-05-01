package fr.meteosphere.api.service;


import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;



import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyEvolutionDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyResponse;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyMonthComparisonDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyRegionMaxPrecipDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyRegionSunInfoDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyAvgDTO;

import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.ObservationMonthlyMapper;
import fr.meteosphere.api.model.dto.observation.monthly.*;
import fr.meteosphere.api.model.entity.ObservationMonthly;
import fr.meteosphere.api.repository.ObservationMonthlyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ObservationMonthlyService {

    private static final ZoneId PARIS_ZONE = ZoneId.of("Europe/Paris");

    private final ObservationMonthlyRepository repository;
    private final ObservationMonthlyMapper mapper;

    public ObservationMonthlyAujourdHuiDansLHistoireDTO getStatsByRegion(String regionName) {
        if (regionName == null || regionName.isBlank()) {
            throw new IllegalArgumentException("Le nom de la région doit être renseigné.");
        }

        ObservationMonthlyAujourdHuiDansLHistoireDTO result = repository.getStatsByRegion(regionName);
        if (result == null) {
            log.warn("Aucune statistique 'aujourd'hui dans l'histoire' trouvée pour la région {}", regionName);
        }
        return result;
    }

    public List<ObservationMonthlyAujourdHuiDansLHistoireDTO> getStatsAllRegions() {
        List<ObservationMonthlyAujourdHuiDansLHistoireDTO> result = repository.getStatsAllRegions();
        return result != null ? result : List.of();
    }

    /**
     * Récupère les informations météo et solaire les plus récentes pour une région.
     *
     * @param regionName le nom de la région (ex: "Bretagne")
     * @return ObservationMonthlyRegionSunInfoDTO avec lever/coucher du soleil, état du soleil, heure locale et régions proches
     */



    /**     * Récupère l'évolution des indicateurs météo sur les 12 derniers mois pour une région donnée
     * @param regionName le nom de la région        
     * @return Liste de ObservationMonthlyEvolutionDTO avec mois, année, température moyenne, précipitation moyenne, humidité moyenne et vent moyen
     */
     
        public List<ObservationMonthlyEvolutionDTO> getLast12MonthsEvolution(String regionName) {
            if (regionName == null || regionName.isBlank()) {
                throw new IllegalArgumentException("Le nom de la région doit être renseigné.");
            }
            return repository.getLast12MonthsEvolution(regionName);
        }



                        
                    /**
         * Récupère les informations sur les mois records pour une région
         */
        public List<ObservationMonthlyMonthComparisonDTO> getMonthComparison(String regionName) {

            if (regionName == null || regionName.isBlank()) {
                throw new IllegalArgumentException("Le nom de la région doit être renseigné.");
            }

            List<ObservationMonthlyMonthComparisonDTO> result =
                    repository.getMonthComparison(regionName);

            if (result == null || result.isEmpty()) {
                log.warn("Aucune donnée trouvée pour la région {}", regionName);
                return List.of();
            }

            return result;
        }






    /**
     * Récupère les statistiques mensuelles (max, min, avg) pour les 12 derniers mois d'une région
     * @param regionName le nom de la région
     * @return Liste de ObservationMonthlyStats12MonthsDTO
     */
  public List<ObservationMonthlyStats12MonthsDTO> getMonthlyStats12Months(String regionName) {
    if (regionName == null || regionName.isBlank()) {
        throw new IllegalArgumentException("Le nom de la région doit être renseigné.");
    }
    List<ObservationMonthlyStats12MonthsDTO> stats = repository.getMonthlyStats12Months(regionName);
    if (stats == null || stats.isEmpty()) {
        log.warn("Aucune statistique trouvée pour la région '{}' sur les 12 derniers mois", regionName);
        return List.of();
    }
    return stats;
}


      

    public ObservationMonthlyRegionSunInfoDTO getLatestSunInfoByRegion(String regionName) {
        if (regionName == null || regionName.isBlank()) {
            log.error("Le nom de la région doit être renseigné (null ou vide)");
            throw new IllegalArgumentException("Le nom de la région doit être renseigné.");
        }

        Object rawResult = repository.getLatestSunInfoByRegion(regionName);
        if (rawResult == null) {
            log.warn("Aucune donnée trouvée pour la région '{}'", regionName);
            return null;
        }

        if (!(rawResult instanceof Object[] row)) {
            log.error("Résultat inattendu pour getLatestSunInfoByRegion: {}", rawResult);
            return null;
        }

        if (row.length == 1 && row[0] instanceof Object[] nestedRow) {
            row = nestedRow;
        }

        if (row.length < 5) {
            log.error("Résultat inattendu pour getLatestSunInfoByRegion: {}", rawResult);
            return null;
        }

        String region = safeCast(row[0], String.class, "region");
        java.time.LocalDate lastObsDate = toLocalDate(row[1], "lastObservationDate");
        Double latitude = toDouble(row[2], "latitude");
        Double longitude = toDouble(row[3], "longitude");
        String nearbyRegionsJson = safeCast(row[4], String.class, "nearbyRegionsJson");

        if (region == null || lastObsDate == null || latitude == null || longitude == null) {
            log.error(
                "Champs obligatoires manquants dans le résultat SQL pour la région '{}': region={}, lastObsDate={}, latitude={}, longitude={}",
                regionName,
                region,
                lastObsDate,
                latitude,
                longitude
            );
            return null;
        }

        SolarTimes solarTimes = computeSolarTimes(latitude, longitude, lastObsDate);
        String currentLocalTime = ZonedDateTime.now(PARIS_ZONE).toLocalTime().toString().substring(0, 5);
        String sunrise = solarTimes.sunrise().toString();
        String sunset = solarTimes.sunset().toString();
        String sunState = isSunUp(LocalTime.parse(currentLocalTime), solarTimes)
            ? "Le soleil est levé"
            : "Le soleil est couché";

        List<ObservationMonthlyRegionSunInfoDTO.NearbyRegion> nearbyRegions = new java.util.ArrayList<>();
        if (nearbyRegionsJson != null && !nearbyRegionsJson.isBlank()) {
            try {
                com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                java.util.List<java.util.Map<String, Object>> list = mapper.readValue(nearbyRegionsJson, java.util.List.class);
                for (java.util.Map<String, Object> obj : list) {
                    String name = obj.get("name") != null ? obj.get("name").toString() : null;
                    Double temp = null;
                    if (obj.get("temp") != null) {
                        try {
                            temp = Double.valueOf(obj.get("temp").toString());
                        } catch (NumberFormatException nfe) {
                            log.warn("Température non numérique pour une région proche: {}", obj.get("temp"));
                        }
                    }
                    if (name != null) {
                        nearbyRegions.add(new ObservationMonthlyRegionSunInfoDTO.NearbyRegion(name, temp));
                    }
                }
            } catch (Exception e) {
                log.error("Erreur lors du parsing du JSON des régions proches: {}", nearbyRegionsJson, e);
            }
        } else {
            log.info("Aucune région proche trouvée ou JSON vide pour la région '{}'", regionName);
        }

        return new ObservationMonthlyRegionSunInfoDTO(region, lastObsDate, currentLocalTime, sunrise, sunset, sunState, nearbyRegions);
    }

    private SolarTimes computeSolarTimes(double latitude, double longitude, LocalDate date) {
        int dayOfYear = date.getDayOfYear();
        double offsetHours = ZonedDateTime.of(date.atStartOfDay(), PARIS_ZONE).getOffset().getTotalSeconds() / 3600d;

        LocalTime sunrise = computeSunTime(latitude, longitude, dayOfYear, offsetHours, true);
        LocalTime sunset = computeSunTime(latitude, longitude, dayOfYear, offsetHours, false);

        return new SolarTimes(sunrise, sunset);
    }

    private LocalTime computeSunTime(double latitude, double longitude, int dayOfYear, double offsetHours, boolean sunrise) {
        double lngHour = longitude / 15d;
        double approximateTime = dayOfYear + ((sunrise ? 6d : 18d) - lngHour) / 24d;
        double meanAnomaly = (0.9856d * approximateTime) - 3.289d;
        double trueLongitude = normalizeAngle(
            meanAnomaly
                + (1.916d * Math.sin(Math.toRadians(meanAnomaly)))
                + (0.020d * Math.sin(Math.toRadians(2d * meanAnomaly)))
                + 282.634d
        );

        double rightAscension = Math.toDegrees(Math.atan(0.91764d * Math.tan(Math.toRadians(trueLongitude))));
        rightAscension = normalizeAngle(rightAscension);

        double longitudeQuadrant = Math.floor(trueLongitude / 90d) * 90d;
        double ascensionQuadrant = Math.floor(rightAscension / 90d) * 90d;
        rightAscension = (rightAscension + longitudeQuadrant - ascensionQuadrant) / 15d;

        double sinDeclination = 0.39782d * Math.sin(Math.toRadians(trueLongitude));
        double cosDeclination = Math.cos(Math.asin(sinDeclination));

        double cosHourAngle = (
            Math.cos(Math.toRadians(90.833d))
                - (sinDeclination * Math.sin(Math.toRadians(latitude)))
        ) / (cosDeclination * Math.cos(Math.toRadians(latitude)));

        cosHourAngle = Math.max(-1d, Math.min(1d, cosHourAngle));

        double hourAngle = sunrise
            ? 360d - Math.toDegrees(Math.acos(cosHourAngle))
            : Math.toDegrees(Math.acos(cosHourAngle));
        hourAngle /= 15d;

        double localMeanTime = hourAngle + rightAscension - (0.06571d * approximateTime) - 6.622d;
        double universalTime = normalizeHour(localMeanTime - lngHour);
        double localTimeHours = normalizeHour(universalTime + offsetHours);

        int hour = (int) Math.floor(localTimeHours);
        int minute = (int) Math.round((localTimeHours - hour) * 60d);

        if (minute == 60) {
            hour = (hour + 1) % 24;
            minute = 0;
        }

        return LocalTime.of(hour, minute);
    }

    private boolean isSunUp(LocalTime currentLocalTime, SolarTimes solarTimes) {
        return !currentLocalTime.isBefore(solarTimes.sunrise()) && !currentLocalTime.isAfter(solarTimes.sunset());
    }

    private double normalizeAngle(double angle) {
        double normalized = angle % 360d;
        return normalized < 0 ? normalized + 360d : normalized;
    }

    private double normalizeHour(double hour) {
        double normalized = hour % 24d;
        return normalized < 0 ? normalized + 24d : normalized;
    }

    private record SolarTimes(LocalTime sunrise, LocalTime sunset) {
    }

    /**
     * Cast sécurisé avec log d'erreur si échec
     */
    private <T> T safeCast(Object value, Class<T> clazz, String fieldName) {
        if (clazz.isInstance(value)) {
            return clazz.cast(value);
        } else {
            log.warn("Champ '{}' inattendu: attendu {}, obtenu {} (valeur={})", fieldName, clazz.getSimpleName(), value != null ? value.getClass().getSimpleName() : "null", value);
            return null;
        }
    }

    private Double toDouble(Object value, String fieldName) {
        if (value instanceof Number number) {
            return number.doubleValue();
        }

        if (value instanceof String stringValue) {
            try {
                return Double.parseDouble(stringValue);
            } catch (NumberFormatException exception) {
                log.warn("Champ '{}' non convertible en double: {}", fieldName, stringValue);
                return null;
            }
        }

        log.warn("Champ '{}' inattendu: attendu Number, obtenu {} (valeur={})", fieldName, value != null ? value.getClass().getSimpleName() : "null", value);
        return null;
    }

    private LocalDate toLocalDate(Object value, String fieldName) {
        if (value instanceof LocalDate localDate) {
            return localDate;
        }

        if (value instanceof java.sql.Date sqlDate) {
            return sqlDate.toLocalDate();
        }

        if (value instanceof java.util.Date utilDate) {
            return utilDate.toInstant().atZone(PARIS_ZONE).toLocalDate();
        }

        if (value instanceof String stringValue) {
            try {
                return LocalDate.parse(stringValue);
            } catch (Exception exception) {
                log.warn("Champ '{}' non convertible en LocalDate: {}", fieldName, stringValue);
                return null;
            }
        }

        log.warn("Champ '{}' inattendu: attendu LocalDate/Date, obtenu {} (valeur={})", fieldName, value != null ? value.getClass().getSimpleName() : "null", value);
        return null;
    }


    /**
 Récupère les moyennes des observations mensuelles pour la dernière date d'une région
     */ 
     public ObservationMonthlyAvgDTO getLatestAvgByRegion(String regionName) {
        if (regionName == null || regionName.isBlank()) {
            throw new IllegalArgumentException("Le nom de la région doit être renseigné.");
        }

        ObservationMonthlyAvgDTO result = repository.avgLatestByRegion(regionName);

        if (result == null) {
            log.warn("Aucune donnée trouvée pour la région '{}'", regionName);
        }

        return result;
    }




 

    /**
     * Récupère la dernière observation mensuelle de chaque station pour un département donné (par code département)
     */
    public List<ObservationMonthlyResponse> getLatestByDepartmentCode(String departmentCode) {
        List<ObservationMonthly> observations = repository.findLatestByDepartmentCode(departmentCode);
        return mapObservations(observations, mapper::toDTO);
    }

    /**
     * Récupère la dernière observation mensuelle de chaque station pour une région donnée (par ID)
     */
    public List<ObservationMonthlyResponse> getLatestByRegionId(Integer regionId) {
        List<ObservationMonthly> observations = repository.findLatestByRegionId(regionId);
        return mapObservations(observations, mapper::toDTO);
    }

    /**
     * Récupère la dernière observation mensuelle de chaque station pour une région donnée (par nom)
     */
    public List<ObservationMonthlyResponse> getLatestByRegionName(String regionName) {
        List<ObservationMonthly> observations = repository.findLatestByRegionName(regionName);
        return mapObservations(observations, mapper::toDTO);
    }

    // Utils

    private void validatePeriod(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException("Start and end date are required");
        }
        if (startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("Start date cannot be after end date");
        }
    }

    /**
     * Transforme une liste d'observations en DTOs
     */
    private <T> List<T> mapObservations(List<ObservationMonthly> observations, Function<ObservationMonthly, T> mapperFunction) {
        if (observations == null || observations.isEmpty()) {
            log.debug("No observations found");
            return List.of();
        }
        return observations.stream()
                .map(mapperFunction)
                .collect(Collectors.toList());
    }

    /**
     * Convertit un YearMonth en période [début, fin]
     */
    private LocalDate[] toPeriod(YearMonth yearMonth) {
        return new LocalDate[]{
                yearMonth.atDay(1),
                yearMonth.atEndOfMonth()
        };
    }

    /**
     * Récupère une observation unique ou lève une exception
     */
    private <T> T getSingleObservation(List<T> observations, String entityType, String identifier) {
        if (observations.isEmpty()) {
            throw new ResourceNotFoundException(
                    String.format("No %s observation found for %s", entityType, identifier)
            );
        }
        return observations.getFirst();
    }

    // ===================== MÉTHODES GÉNÉRIQUES PAR STATION =====================

    /**
     * Récupère les observations d'une station sur une période
     */
    private List<ObservationMonthly> findObservationsByStation(String stationCode, LocalDate startDate, LocalDate endDate) {
        validatePeriod(startDate, endDate);
        return repository.findByStationCodeAndDateBetween(stationCode, startDate, endDate);
    }

    /**
     * Récupère un indicateur spécifique pour une station sur une période
     */
    private <T> List<T> getIndicatorByStation(String stationCode, LocalDate startDate, LocalDate endDate,
                                              Function<ObservationMonthly, T> mapperFunction) {
        List<ObservationMonthly> observations = findObservationsByStation(stationCode, startDate, endDate);
        return mapObservations(observations, mapperFunction);
    }

    /**
     * Récupère un indicateur spécifique pour une station sur un mois
     */
    private <T> List<T> getIndicatorByStationMonth(String stationCode, YearMonth month,
                                                   Function<ObservationMonthly, T> mapperFunction) {
        LocalDate[] period = toPeriod(month);
        return getIndicatorByStation(stationCode, period[0], period[1], mapperFunction);
    }

    // ===================== MÉTHODES GÉNÉRIQUES PAR DÉPARTEMENT =====================

    /**
     * Récupère les observations d'un département sur une période
     */
    private List<ObservationMonthly> findObservationsByDepartment(String departmentCode, LocalDate startDate, LocalDate endDate) {
        validatePeriod(startDate, endDate);
        return repository.findByDepartmentCodeAndDateBetween(departmentCode, startDate, endDate);
    }

    /**
     * Récupère un indicateur spécifique pour un département sur une période
     */
    private <T> List<T> getIndicatorByDepartment(String departmentCode, LocalDate startDate, LocalDate endDate,
                                                 Function<ObservationMonthly, T> mapperFunction) {
        List<ObservationMonthly> observations = findObservationsByDepartment(departmentCode, startDate, endDate);
        return mapObservations(observations, mapperFunction);
    }

    /**
     * Récupère un indicateur spécifique pour un département sur un mois
     */
    private <T> List<T> getIndicatorByDepartmentMonth(String departmentCode, YearMonth month,
                                                      Function<ObservationMonthly, T> mapperFunction) {
        LocalDate[] period = toPeriod(month);
        return getIndicatorByDepartment(departmentCode, period[0], period[1], mapperFunction);
    }

    // ===================== MÉTHODES GÉNÉRIQUES PAR RÉGION =====================


    private List<ObservationMonthly> findObservationsByRegion(Integer regionId, LocalDate startDate, LocalDate endDate) {
        validatePeriod(startDate, endDate);
        return repository.findByRegionIdAndDateBetween(regionId, startDate, endDate);
    }

    private <T> List<T> getIndicatorByRegion(Integer regionId, LocalDate startDate, LocalDate endDate,
                                             Function<ObservationMonthly, T> mapperFunction) {
        List<ObservationMonthly> observations = findObservationsByRegion(regionId, startDate, endDate);
        return mapObservations(observations, mapperFunction);
    }

    /**
     * Récupère un indicateur spécifique pour une région sur un mois
     */
    private <T> List<T> getIndicatorByRegionMonth(Integer regionId, YearMonth month,
                                                  Function<ObservationMonthly, T> mapperFunction) {
        LocalDate[] period = toPeriod(month);
        return getIndicatorByRegion(regionId, period[0], period[1], mapperFunction);
    }

    // ===================== OBSERVATIONS COMPLÈTES =====================

    /**
     * Récupère toutes les observations d'une station
     */
    public List<ObservationMonthlyResponse> getAllObservationsByStation(String stationCode) {
        List<ObservationMonthly> observations = repository.findByStationCode(stationCode);
        return mapObservations(observations, mapper::toDTO);
    }

    /**
     * Récupère les observations d'une station sur une période
     */
    public List<ObservationMonthlyResponse> getObservationsByStationAndPeriod(String stationCode, LocalDate start, LocalDate end) {
        List<ObservationMonthly> observations = findObservationsByStation(stationCode, start, end);
        return mapObservations(observations, mapper::toDTO);
    }

    /**
     * Récupère toutes les observations d'un département
     */
    public List<ObservationMonthlyResponse> getAllObservationsByDepartment(String departmentCode) {
        List<ObservationMonthly> observations = repository.findByDepartmentCode(departmentCode);
        return mapObservations(observations, mapper::toDTO);
    }

    /**
     * Récupère les observations d'un département sur une période
     */
    public List<ObservationMonthlyResponse> getObservationsByDepartmentAndPeriod(String departmentCode, LocalDate start, LocalDate end) {
        List<ObservationMonthly> observations = findObservationsByDepartment(departmentCode, start, end);
        return mapObservations(observations, mapper::toDTO);
    }

    /**
     * Récupère toutes les observations d'une région
     */
    public List<ObservationMonthlyResponse> getAllObservationsByRegion(Integer regionId) {
        List<ObservationMonthly> observations = repository.findByRegionId(regionId);
        return mapObservations(observations, mapper::toDTO);
    }


    /**
     * Récupère toutes les observations pour une région donnée  par nom 
     */
  /* 
    public List<ObservationMonthlyResponse> getAllObservationsByRegionName(String regionName){
        List<ObservationMonthly> observations = repository.findByRegionName(regionName);
        return mapObservations(observations , mapper::toDTO);
    }*/
        
            public Page<ObservationMonthlyResponse> getAllObservationsByRegionName(
                String regionName,
                Pageable pageable )
        {
            Page<ObservationMonthly> observations = repository.findByRegionName(regionName, pageable);

            return observations.map(mapper::toDTO);
        }







/* 
    public ObservationMonthlyResponse getGlobalObservationByRegionName(String regionName){
    ObservationMonthlyRequest globalDto = repository.findGlobalByRegionName(regionName);
    return mapper.toDTO(globalDto);  // map ton DTO global en Response
     }

    /**
     * Récupère les observations d'une région sur une période
     */
    public List<ObservationMonthlyResponse> getObservationsByRegionAndPeriod(Integer regionId, LocalDate start, LocalDate end) {
        List<ObservationMonthly> observations = findObservationsByRegion(regionId, start, end);
        return mapObservations(observations, mapper::toDTO);
    }

    // ===================== TEMPÉRATURE - STATION =====================

    public TemperatureResponse getTemperatureByStation(String stationCode, YearMonth month) {
        List<TemperatureResponse> responses = getIndicatorByStationMonth(stationCode, month, mapper::toTemperatureDTO);
        return getSingleObservation(responses, "temperature", "station " + stationCode + " in " + month);
    }

    public List<TemperatureResponse> getTemperatureByStation(String stationCode, LocalDate start, LocalDate end) {
        return getIndicatorByStation(stationCode, start, end, mapper::toTemperatureDTO);
    }

    // ===================== TEMPÉRATURE - DÉPARTEMENT =====================

    public List<TemperatureResponse> getTemperatureByDepartment(String departmentCode, YearMonth month) {
        return getIndicatorByDepartmentMonth(departmentCode, month, mapper::toTemperatureDTO);
    }

    public List<TemperatureResponse> getTemperatureByDepartment(String departmentCode, LocalDate start, LocalDate end) {
        return getIndicatorByDepartment(departmentCode, start, end, mapper::toTemperatureDTO);
    }

    // ===================== TEMPÉRATURE - RÉGION =====================

    public List<TemperatureResponse> getTemperatureByRegion(Integer regionId, YearMonth month) {
        return getIndicatorByRegionMonth(regionId, month, mapper::toTemperatureDTO);
    }

    public List<TemperatureResponse> getTemperatureByRegion(Integer regionId, LocalDate start, LocalDate end) {
        return getIndicatorByRegion(regionId, start, end, mapper::toTemperatureDTO);
    }

    // ===================== PRÉCIPITATIONS - STATION =====================

    public PrecipitationResponse getPrecipitationByStation(String stationCode, YearMonth month) {
        List<PrecipitationResponse> responses = getIndicatorByStationMonth(stationCode, month, mapper::toPrecipitationDTO);
        return getSingleObservation(responses, "precipitation", "station " + stationCode + " in " + month);
    }

    public List<PrecipitationResponse> getPrecipitationByStation(String stationCode, LocalDate start, LocalDate end) {
        return getIndicatorByStation(stationCode, start, end, mapper::toPrecipitationDTO);
    }

    // ===================== PRÉCIPITATIONS - DÉPARTEMENT =====================

    public List<PrecipitationResponse> getPrecipitationByDepartment(String departmentCode, YearMonth month) {
        return getIndicatorByDepartmentMonth(departmentCode, month, mapper::toPrecipitationDTO);
    }

    public List<PrecipitationResponse> getPrecipitationByDepartment(String departmentCode, LocalDate start, LocalDate end) {
        return getIndicatorByDepartment(departmentCode, start, end, mapper::toPrecipitationDTO);
    }

    // ===================== PRÉCIPITATIONS - RÉGION =====================

    public List<PrecipitationResponse> getPrecipitationByRegion(Integer regionId, YearMonth month) {
        return getIndicatorByRegionMonth(regionId, month, mapper::toPrecipitationDTO);
    }

    public List<PrecipitationResponse> getPrecipitationByRegion(Integer regionId, LocalDate start, LocalDate end) {
        return getIndicatorByRegion(regionId, start, end, mapper::toPrecipitationDTO);
    }

    // ===================== VENT - STATION =====================

    public WindResponse getWindByStation(String stationCode, YearMonth month) {
        List<WindResponse> responses = getIndicatorByStationMonth(stationCode, month, mapper::toWindDTO);
        return getSingleObservation(responses, "wind", "station " + stationCode + " in " + month);
    }

    public List<WindResponse> getWindByStation(String stationCode, LocalDate start, LocalDate end) {
        return getIndicatorByStation(stationCode, start, end, mapper::toWindDTO);
    }

    // ===================== VENT - DÉPARTEMENT =====================

    public List<WindResponse> getWindByDepartment(String departmentCode, YearMonth month) {
        return getIndicatorByDepartmentMonth(departmentCode, month, mapper::toWindDTO);
    }

    public List<WindResponse> getWindByDepartment(String departmentCode, LocalDate start, LocalDate end) {
        return getIndicatorByDepartment(departmentCode, start, end, mapper::toWindDTO);
    }

    // ===================== VENT - RÉGION =====================

    public List<WindResponse> getWindByRegion(Integer regionId, YearMonth month) {
        return getIndicatorByRegionMonth(regionId, month, mapper::toWindDTO);
    }

    public List<WindResponse> getWindByRegion(Integer regionId, LocalDate start, LocalDate end) {
        return getIndicatorByRegion(regionId, start, end, mapper::toWindDTO);
    }

    // ===================== NEIGE - STATION =====================

    public SnowResponse getSnowByStation(String stationCode, YearMonth month) {
        List<SnowResponse> responses = getIndicatorByStationMonth(stationCode, month, mapper::toSnowDTO);
        return getSingleObservation(responses, "snow", "station " + stationCode + " in " + month);
    }

    public List<SnowResponse> getSnowByStation(String stationCode, LocalDate start, LocalDate end) {
        return getIndicatorByStation(stationCode, start, end, mapper::toSnowDTO);
    }

    // ===================== NEIGE - DÉPARTEMENT =====================

    public List<SnowResponse> getSnowByDepartment(String departmentCode, YearMonth month) {
        return getIndicatorByDepartmentMonth(departmentCode, month, mapper::toSnowDTO);
    }

    public List<SnowResponse> getSnowByDepartment(String departmentCode, LocalDate start, LocalDate end) {
        return getIndicatorByDepartment(departmentCode, start, end, mapper::toSnowDTO);
    }

    // ===================== NEIGE - RÉGION =====================

    public List<SnowResponse> getSnowByRegion(Integer regionId, YearMonth month) {
        return getIndicatorByRegionMonth(regionId, month, mapper::toSnowDTO);
    }

    public List<SnowResponse> getSnowByRegion(Integer regionId, LocalDate start, LocalDate end) {
        return getIndicatorByRegion(regionId, start, end, mapper::toSnowDTO);
    }

    // ===================== ENSOLEILLEMENT/HUMIDITÉ - STATION =====================

    public SunshineHumidityResponse getSunshineHumidityByStation(String stationCode, YearMonth month) {
        List<SunshineHumidityResponse> responses = getIndicatorByStationMonth(stationCode, month, mapper::toSunshineHumidityDTO);
        return getSingleObservation(responses, "sunshine/humidity", "station " + stationCode + " in " + month);
    }

    public List<SunshineHumidityResponse> getSunshineHumidityByStation(String stationCode, LocalDate start, LocalDate end) {
        return getIndicatorByStation(stationCode, start, end, mapper::toSunshineHumidityDTO);
    }

    // ===================== ENSOLEILLEMENT/HUMIDITÉ - DÉPARTEMENT =====================

    public List<SunshineHumidityResponse> getSunshineHumidityByDepartment(String departmentCode, YearMonth month) {
        return getIndicatorByDepartmentMonth(departmentCode, month, mapper::toSunshineHumidityDTO);
    }

    public List<SunshineHumidityResponse> getSunshineHumidityByDepartment(String departmentCode, LocalDate start, LocalDate end) {
        return getIndicatorByDepartment(departmentCode, start, end, mapper::toSunshineHumidityDTO);
    }

    // ===================== ENSOLEILLEMENT/HUMIDITÉ - RÉGION =====================

    public List<SunshineHumidityResponse> getSunshineHumidityByRegion(Integer regionId, YearMonth month) {
        return getIndicatorByRegionMonth(regionId, month, mapper::toSunshineHumidityDTO);
    }

    public List<SunshineHumidityResponse> getSunshineHumidityByRegion(Integer regionId, LocalDate start, LocalDate end) {
        return getIndicatorByRegion(regionId, start, end, mapper::toSunshineHumidityDTO);
    }

    // ===================== PHÉNOMÈNES - STATION =====================

    public PhenomenaResponse getPhenomenaByStation(String stationCode, YearMonth month) {
        List<PhenomenaResponse> responses = getIndicatorByStationMonth(stationCode, month, mapper::toPhenomenaDTO);
        return getSingleObservation(responses, "phenomena", "station " + stationCode + " in " + month);
    }

    public List<PhenomenaResponse> getPhenomenaByStation(String stationCode, LocalDate start, LocalDate end) {
        return getIndicatorByStation(stationCode, start, end, mapper::toPhenomenaDTO);
    }

    // ===================== PHÉNOMÈNES - DÉPARTEMENT =====================

    public List<PhenomenaResponse> getPhenomenaByDepartment(String departmentCode, YearMonth month) {
        return getIndicatorByDepartmentMonth(departmentCode, month, mapper::toPhenomenaDTO);
    }

    public List<PhenomenaResponse> getPhenomenaByDepartment(String departmentCode, LocalDate start, LocalDate end) {
        return getIndicatorByDepartment(departmentCode, start, end, mapper::toPhenomenaDTO);
    }

    // ===================== PHÉNOMÈNES - RÉGION =====================

    public List<PhenomenaResponse> getPhenomenaByRegion(Integer regionId, YearMonth month) {
        return getIndicatorByRegionMonth(regionId, month, mapper::toPhenomenaDTO);
    }

    public List<PhenomenaResponse> getPhenomenaByRegion(Integer regionId, LocalDate start, LocalDate end) {
        return getIndicatorByRegion(regionId, start, end, mapper::toPhenomenaDTO);
    }
}