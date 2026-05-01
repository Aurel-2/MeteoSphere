package fr.meteosphere.api.repository;


import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyStatsEvolutionDTO;
import fr.meteosphere.api.model.dto.observation.daily.ObservationDailyAggregatedDTO;
import fr.meteosphere.api.model.entity.ObservationDaily;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface ObservationDailyRepository extends JpaRepository<ObservationDaily, Integer> {

    // Station
    List<ObservationDaily> findByStation_StationCodeOrderByDateDesc(String stationCode);
    List<ObservationDaily> findByStation_StationCodeAndDateBetweenOrderByDateAsc(String stationCode, LocalDate startDate, LocalDate endDate);
    Optional<ObservationDaily> findByStation_StationCodeAndDate(String stationCode, LocalDate date);
    List<ObservationDaily> findByStation_StationCodeAndDateAfterOrderByDateDesc(String stationCode, LocalDate since);

    // Dept
    List<ObservationDaily> findByStation_Department_DeptCodeOrderByDateDesc(String departmentCode);
    List<ObservationDaily> findByStation_Department_DeptCodeAndDateBetweenOrderByDateAsc(String departmentCode, LocalDate startDate, LocalDate endDate
    );

    // Région
    List<ObservationDaily> findByStation_Department_Region_IdOrderByDateDesc(Integer regionId);

    List<ObservationDaily> findByStation_Department_Region_NameIgnoreCaseOrderByDateDesc(String regionName);

    List<ObservationDaily> findByStation_Department_Region_IdAndDateBetweenOrderByDateAsc(
            Integer regionId, LocalDate startDate, LocalDate endDate
    );

    List<ObservationDaily> findByStation_Department_Region_NameIgnoreCaseAndDateAfterOrderByDateDesc(
            String regionName, LocalDate since
    );

    List<ObservationDaily> findByStation_Department_Region_IdAndDateAfterOrderByDateDesc(
            Integer regionId, LocalDate since
    );

    // Lastest
    @Query("""
           SELECT o
           FROM ObservationDaily o
           JOIN o.station s
           JOIN s.department d
           JOIN d.region r
           WHERE LOWER(r.name) = LOWER(:regionName)
             AND o.date = (
                 SELECT MAX(o2.date)
                 FROM ObservationDaily o2
                 WHERE o2.station = s
             )
           ORDER BY s.name ASC
           """)
    List<ObservationDaily> findLatestByRegionName(@Param("regionName") String regionName);

    @Query("""
           SELECT o
           FROM ObservationDaily o
           JOIN o.station s
           JOIN s.department d
           WHERE d.region.id = :regionId
             AND o.date = (
                 SELECT MAX(o2.date)
                 FROM ObservationDaily o2
                 WHERE o2.station = s
             )
           ORDER BY s.name ASC
           """)
    List<ObservationDaily> findLatestByRegionId(@Param("regionId") Integer regionId);

    // Stats
    @Query(value = """
           SELECT
               ROUND(AVG(o.temp_max)::numeric, 2) AS avgMaxTemp,
               ROUND(AVG(o.temp_min)::numeric, 2)  AS avgMinTemp,
               ROUND(AVG(o.temp_mean)::numeric, 2) AS avgTemp,
               MAX(o.temp_max) AS maxTemp,
               MIN(o.temp_min) AS minTemp,
               ROUND(AVG(o.precip_total)::numeric, 2)  AS avgPrecip,
               MAX(o.precip_total) AS maxPrecip,
               ROUND(AVG(o.wind_gust_max)::numeric, 2) AS avgWindGust,
               MAX(o.wind_gust_max) AS maxWindGust,
               ROUND(AVG(o.wind_speed_mean)::numeric, 2) AS avgWindSpeed,
               ROUND(AVG(o.humidity_mean)::numeric, 2) AS avgHumidity,
               MIN(o.humidity_min)  AS minHumidity,
               MAX(o.humidity_max) AS maxHumidity
           FROM observation_daily o
           JOIN station s   ON o.station_code = s.station_code
           JOIN department d ON s.dept_code   = d.dept_code
           JOIN region r    ON d.id_region   = r.id_region
           WHERE LOWER(r.name) = LOWER(:regionName)
             AND o.date >= CURRENT_DATE - INTERVAL '12 months'
           """, nativeQuery = true)
    Object getStatsLast12MonthsByRegion(@Param("regionName") String regionName);

    @Query(value = """
           SELECT
               o.date AS date,
               ROUND(AVG(o.temp_max)::numeric, 2) AS avgMaxTemp,
               ROUND(AVG(o.temp_min)::numeric, 2)  AS avgMinTemp,
               ROUND(AVG(o.temp_mean)::numeric, 2)  AS avgTemp,
               ROUND(AVG(o.precip_total)::numeric, 2) AS avgPrecip,
               ROUND(AVG(o.wind_gust_max)::numeric, 2) AS avgWindGust,
               ROUND(AVG(o.wind_speed_mean)::numeric, 2) AS avgWindSpeed,
               ROUND(AVG(o.humidity_mean)::numeric, 2)  AS avgHumidity,
               COUNT(*) AS nbStations
           FROM observation_daily o
           JOIN station s   ON o.station_code = s.station_code
           JOIN department d ON s.dept_code   = d.dept_code
           JOIN region r    ON d.id_region   = r.id_region
           WHERE LOWER(r.name) = LOWER(:regionName)
             AND o.date >= CURRENT_DATE - INTERVAL '12 months'
           GROUP BY o.date
           ORDER BY o.date DESC
           """, nativeQuery = true)
    List<Object[]> getDailyEvolutionLast12MonthsByRegion(@Param("regionName") String regionName);
    @Query(value = """
           SELECT
               o.date AS date,
               COUNT(*) FILTER (WHERE o.has_snow = true) AS daysSnow,
               COUNT(*) FILTER (WHERE o.has_fog = true) AS daysFog,
               COUNT(*) FILTER (WHERE o.has_thunderstorm = true) AS daysThunderstorm,
               COUNT(*) FILTER (WHERE o.has_hail = true)  AS daysHail,
               COUNT(*) FILTER (WHERE o.has_frost = true) AS daysFrost,
               COUNT(*) FILTER (WHERE o.has_snow_cover = true)  AS daysSnowCover
           FROM observation_daily o
           JOIN station s   ON o.station_code = s.station_code
           JOIN department d ON s.dept_code   = d.dept_code
           JOIN region r    ON d.id_region   = r.id_region
           WHERE LOWER(r.name) = LOWER(:regionName)
             AND o.date >= CURRENT_DATE - INTERVAL '12 months'
           GROUP BY o.date
           ORDER BY o.date DESC
           """, nativeQuery = true)
    List<Object[]> getPhenomenaLast12MonthsByRegion(@Param("regionName") String regionName);



    


    @Query(value = """
        SELECT 
            o.date AS day,
            AVG(o.temp_mean) AS tempMean,
            AVG(o.temp_min) AS tempMin,
            AVG(o.temp_max) AS tempMax,
            SUM(o.precip_total) AS precipTotal,
            AVG(o.wind_speed_mean) AS windSpeedMean,
            MAX(o.wind_gust_max) AS windGustMax,
            AVG(o.humidity_mean) AS humidityMean,
            AVG(o.humidity_min) AS humidityMin,
            AVG(o.humidity_max) AS humidityMax,
            BOOL_OR(o.has_snow) AS hasSnow,
            BOOL_OR(o.has_fog) AS hasFog,
            BOOL_OR(o.has_thunderstorm) AS hasThunderstorm,
            BOOL_OR(o.has_hail) AS hasHail,
            BOOL_OR(o.has_frost) AS hasFrost,
            BOOL_OR(o.has_snow_cover) AS hasSnowCover
        FROM observation_daily o
        JOIN station s ON o.station_code = s.station_code
        JOIN department d ON s.dept_code = d.dept_code
        JOIN region r ON d.id_region = r.id_region
        WHERE LOWER(r.name) = LOWER(:regionName)
        AND (
            o.temp_mean IS NOT NULL OR
            o.precip_total IS NOT NULL OR
            o.wind_speed_mean IS NOT NULL
        )
        GROUP BY o.date
        HAVING COUNT(o.temp_mean) > 0
        ORDER BY o.date DESC
    """,
    countQuery = """
        SELECT COUNT(*) FROM (
            SELECT o.date
            FROM observation_daily o
            JOIN station s ON o.station_code = s.station_code
            JOIN department d ON s.dept_code = d.dept_code
            JOIN region r ON d.id_region = r.id_region
            WHERE LOWER(r.name) = LOWER(:regionName)
            AND (
                o.temp_mean IS NOT NULL OR
                o.precip_total IS NOT NULL OR
                o.wind_speed_mean IS NOT NULL
            )
            GROUP BY o.date
            HAVING COUNT(o.temp_mean) > 0
        ) sub
    """,
    nativeQuery = true)
    Page<ObservationDailyAggregatedDTO> getDailyAggregated(
        @Param("regionName") String regionName,
        Pageable pageable
    );






                @Query(value = """
                WITH daily AS (
                    SELECT 
                        o.date,

                        EXTRACT(MONTH FROM o.date) AS month,
                        EXTRACT(DAY FROM o.date) AS day,

                        AVG(o.temp_mean) AS tempMean,
                        MAX(o.temp_max) AS maxTempDay,
                        MIN(o.temp_min) AS minTempDay,

                        -- 🌧 pluie corrigée
                        MAX(o.precip_total) AS precipTotal,

                        AVG(o.wind_speed_mean) AS windSpeedMean,
                        MAX(o.wind_gust_max) AS windGustMax,

                        AVG(o.humidity_mean) AS humidityMean

                    FROM observation_daily o
                    JOIN station s ON o.station_code = s.station_code
                    JOIN department d ON s.dept_code = d.dept_code
                    JOIN region r ON d.id_region = r.id_region

                    WHERE LOWER(r.name) = LOWER(:regionName)

                    AND (
                        o.temp_mean IS NOT NULL OR
                        o.precip_total IS NOT NULL OR
                        o.wind_speed_mean IS NOT NULL
                    )

                    GROUP BY o.date
                ),

                historical AS (
                    SELECT 
                        EXTRACT(MONTH FROM o.date) AS month,
                        EXTRACT(DAY FROM o.date) AS day,

                        MAX(o.temp_max) AS recordMax,
                        MIN(o.temp_min) AS recordMin

                    FROM observation_daily o
                    JOIN station s ON o.station_code = s.station_code
                    JOIN department d ON s.dept_code = d.dept_code
                    JOIN region r ON d.id_region = r.id_region

                    WHERE LOWER(r.name) = LOWER(:regionName)

                    GROUP BY month, day
                )

                SELECT 
                    d.date AS day,
                    d.tempMean,
                    d.maxTempDay,
                    d.minTempDay,
                    h.recordMax,
                    h.recordMin,
                    d.precipTotal,
                    d.windSpeedMean,
                    d.windGustMax,
                    d.humidityMean,

                
                    (d.maxTempDay >= h.recordMax) AS isRecordHot,
                    (d.minTempDay <= h.recordMin) AS isRecordCold

                FROM daily d
                JOIN historical h
                    ON d.month = h.month
                    AND d.day = h.day

                ORDER BY d.date DESC
            """,
            countQuery = """
                SELECT COUNT(*) FROM (
                    SELECT DISTINCT o.date
                    FROM observation_daily o
                    JOIN station s ON o.station_code = s.station_code
                    JOIN department d ON s.dept_code = d.dept_code
                    JOIN region r ON d.id_region = r.id_region
                    WHERE LOWER(r.name) = LOWER(:regionName)
                ) sub
            """,
            nativeQuery = true)
            Page<ObservationDailyStatsEvolutionDTO> getDailyStats(
                @Param("regionName") String regionName,
                Pageable pageable
            );

}
