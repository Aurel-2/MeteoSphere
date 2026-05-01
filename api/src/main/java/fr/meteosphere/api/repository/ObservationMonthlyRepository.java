package fr.meteosphere.api.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;


import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyAujourdHuiDansLHistoireDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyEvolutionDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyMonthComparisonDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyStats12MonthsDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyRegionMaxPrecipDTO;

import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyRegionSunInfoDTO;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyAvgDTO;

import fr.meteosphere.api.model.entity.ObservationMonthly;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;




import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface ObservationMonthlyRepository extends JpaRepository<ObservationMonthly, Integer> {

        /**
         * Récupère la dernière observation mensuelle de chaque station pour un département donné (par code département)
         */
        @Query("""
                SELECT o
                FROM ObservationMonthly o
                JOIN o.station s
                WHERE s.department.deptCode = :departmentCode
                    AND o.date = (
                        SELECT MAX(o2.date)
                        FROM ObservationMonthly o2
                        WHERE o2.station = s
                    )
                ORDER BY s.name ASC
        """)
        List<ObservationMonthly> findLatestByDepartmentCode(@Param("departmentCode") String departmentCode);

        /**
         * Récupère la dernière observation mensuelle de chaque station pour une région donnée (par ID)
         */
        @Query("""
                SELECT o
                FROM ObservationMonthly o
                JOIN o.station s
                JOIN s.department d
                WHERE d.region.id = :regionId
                    AND o.date = (
                        SELECT MAX(o2.date)
                        FROM ObservationMonthly o2
                        WHERE o2.station = s
                    )
                ORDER BY s.name ASC
        """)
        List<ObservationMonthly> findLatestByRegionId(@Param("regionId") Integer regionId);

        /**
         * Récupère la dernière observation mensuelle de chaque station pour une région donnée (par nom)
         */
        @Query("""
                SELECT o
                FROM ObservationMonthly o
                JOIN o.station s
                JOIN s.department d
                JOIN d.region r
                WHERE LOWER(r.name) = LOWER(:regionName)
                    AND o.date = (
                        SELECT MAX(o2.date)
                        FROM ObservationMonthly o2
                        WHERE o2.station = s
                    )
                ORDER BY s.name ASC
        """)
        List<ObservationMonthly> findLatestByRegionName(@Param("regionName") String regionName);

    // ========== Station level ==========

    /**
     * Récupère toutes les observations pour une station donnée
     */
    @Query("""
        SELECT o
        FROM ObservationMonthly o
        WHERE o.station.stationCode = :stationCode
        ORDER BY o.date DESC
    """)
    List<ObservationMonthly> findByStationCode(@Param("stationCode") String stationCode);

    /**
     * Récupère l'observation d'une station pour une année et un mois donnés
     */
    @Query("""
        SELECT o
        FROM ObservationMonthly o
        WHERE o.station.stationCode = :stationCode
          AND YEAR(o.date) = :year
          AND MONTH(o.date) = :month
    """)
    Optional<ObservationMonthly> findByStationCodeAndYearAndMonth(
            @Param("stationCode") String stationCode,
            @Param("year") int year,
            @Param("month") int month
    );

    /**
     * Récupère les observations d'une station sur une période
     */
    @Query("""
        SELECT o
        FROM ObservationMonthly o
        WHERE o.station.stationCode = :stationCode
          AND o.date BETWEEN :startDate AND :endDate
        ORDER BY o.date ASC
    """)
    List<ObservationMonthly> findByStationCodeAndDateBetween(
            @Param("stationCode") String stationCode,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    // ========== Department level ==========

    /**
     * Récupère toutes les observations pour un département donné
     */
    @Query("""
        SELECT o
        FROM ObservationMonthly o
        JOIN o.station s
        WHERE s.department.deptCode = :departmentCode
        ORDER BY o.date DESC, s.name ASC
    """)
    List<ObservationMonthly> findByDepartmentCode(@Param("departmentCode") String departmentCode);

    /**
     * Récupère les observations d'un département sur une période
     */
    @Query("""
        SELECT o
        FROM ObservationMonthly o
        JOIN o.station s
        WHERE s.department.deptCode = :departmentCode
          AND o.date BETWEEN :startDate AND :endDate
        ORDER BY o.date ASC, s.name ASC
    """)
    List<ObservationMonthly> findByDepartmentCodeAndDateBetween(
            @Param("departmentCode") String departmentCode,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    // ========== Region level ==========

    /**
     * Récupère toutes les observations pour une région donnée
     */
    @Query("""
        SELECT o
        FROM ObservationMonthly o
        JOIN o.station s
        JOIN s.department d
        WHERE d.region.id = :regionId
        ORDER BY o.date DESC, s.name ASC
    """)
    List<ObservationMonthly> findByRegionId(@Param("regionId") Integer regionId);



                @Query("""
            SELECT o
            FROM ObservationMonthly o
            JOIN o.station s
            JOIN s.department d
            JOIN d.region r
            WHERE LOWER(r.name) = LOWER(:regionName)
            ORDER BY o.date DESC, s.name ASC
        """)
        Page<ObservationMonthly> findByRegionName(
                @Param("regionName") String regionName,
                Pageable pageable
        );




                            @Query(value = """
                    WITH last_date AS (
                        SELECT MAX(o.date) AS date
                        FROM observation_monthly o
                        JOIN station s ON o.station_code = s.station_code
                        JOIN department d ON s.dept_code = d.dept_code
                        JOIN region r ON d.id_region = r.id_region
                        WHERE LOWER(r.name) = LOWER(:regionName)
                    )
                    SELECT 
                        ld.date AS lastDate,
                        COALESCE(AVG(o.temp_max_mean),0) AS avgTempMaxMean,
                        COALESCE(AVG(o.temp_min_mean),0) AS avgTempMinMean,
                        COALESCE(AVG(o.temp_mean),0) AS avgTempMean,
                        COALESCE(AVG(o.temp_abs_max),0) AS avgTempAbsMax,
                        COALESCE(AVG(o.temp_abs_min),0) AS avgTempAbsMin,
                        COALESCE(AVG(o.days_temp_max_30),0) AS avgDaysTempMax30,
                        COALESCE(AVG(o.days_temp_max_35),0) AS avgDaysTempMax35,
                        COALESCE(AVG(o.days_frost),0) AS avgDaysFrost,
                        COALESCE(AVG(o.days_hard_frost),0) AS avgDaysHardFrost,
                        COALESCE(AVG(o.precip_total),0) AS avgPrecipTotal,
                        COALESCE(AVG(o.precip_max_day),0) AS avgPrecipMaxDay,
                        COALESCE(AVG(o.days_rain),0) AS avgDaysRain,
                        COALESCE(AVG(o.days_rain_10mm),0) AS avgDaysRain10mm,
                        COALESCE(AVG(o.days_rain_30mm),0) AS avgDaysRain30mm,
                        COALESCE(AVG(o.wind_max_force),0) AS avgWindMaxForce,
                        COALESCE(AVG(o.days_wind_10),0) AS avgDaysWind10,
                        COALESCE(AVG(o.days_wind_strong),0) AS avgDaysWindStrong,
                        COALESCE(AVG(o.snow_fresh_total),0) AS avgSnowFreshTotal,
                        COALESCE(AVG(o.snow_fresh_max),0) AS avgSnowFreshMax,
                        COALESCE(AVG(o.days_snow),0) AS avgDaysSnow,
                        COALESCE(AVG(o.snow_depth_max),0) AS avgSnowDepthMax,
                        COALESCE(AVG(o.days_snow_cover_10),0) AS avgDaysSnowCover10,
                        COALESCE(AVG(o.sunshine_hours),0) AS avgSunshineHours,
                        COALESCE(AVG(o.days_no_sunshine),0) AS avgDaysNoSunshine,
                        COALESCE(AVG(o.humidity_mean),0) AS avgHumidityMean,
                        COALESCE(AVG(o.days_fog),0) AS avgDaysFog,
                        COALESCE(AVG(o.days_thunderstorm),0) AS avgDaysThunderstorm,
                        COALESCE(AVG(o.days_hail),0) AS avgDaysHail
                    FROM observation_monthly o
                    JOIN station s ON o.station_code = s.station_code
                    JOIN department d ON s.dept_code = d.dept_code
                    JOIN region r ON d.id_region = r.id_region
                    CROSS JOIN last_date ld
                    WHERE LOWER(r.name) = LOWER(:regionName)
                    AND o.date = ld.date
                    GROUP BY ld.date
                """, nativeQuery = true)
                ObservationMonthlyAvgDTO avgLatestByRegion(@Param("regionName") String regionName);

                              
                                            
                    @Query(value = """
                            WITH region_center AS (
                                SELECT r.id_region, r.name,
                                    AVG(s.latitude) AS lat, AVG(s.longitude) AS lon
                                FROM region r
                                JOIN department d ON r.id_region = d.id_region
                                JOIN station s ON d.dept_code = s.dept_code
                                WHERE s.latitude IS NOT NULL AND s.longitude IS NOT NULL
                                GROUP BY r.id_region, r.name
                            ),
                            target_region AS (
                                SELECT * FROM region_center
                                WHERE LOWER(name) = LOWER(:regionName)
                            ),
                            last_date AS (
                                SELECT MAX(o.date) AS last_observation_date
                                FROM observation_monthly o
                                JOIN station s ON o.station_code = s.station_code
                                JOIN department d ON s.dept_code = d.dept_code
                                JOIN region r ON d.id_region = r.id_region
                                WHERE LOWER(r.name) = LOWER(:regionName)
                            ),
                            nearby_regions AS (
                                SELECT r2.name AS region_name,
                                    ROUND(AVG(o.temp_mean),1) AS temp
                                FROM target_region tr
                                CROSS JOIN region_center r2
                                JOIN department d2 ON r2.id_region = d2.id_region
                                JOIN station s2 ON d2.dept_code = s2.dept_code
                                JOIN observation_monthly o ON o.station_code = s2.station_code
                                JOIN last_date ld ON o.date = ld.last_observation_date
                                WHERE r2.id_region != tr.id_region
                                GROUP BY r2.id_region, r2.name, r2.lat
                                ORDER BY ABS(r2.lat - (SELECT lat FROM target_region))
                                LIMIT 3
                            )
                            SELECT
                                sp.name,
                                ld.last_observation_date,
                                sp.lat,
                                sp.lon,
                                (SELECT json_agg(json_build_object('name', nr.region_name, 'temp', nr.temp))
                                FROM nearby_regions nr)
                            FROM target_region sp
                            CROSS JOIN last_date ld
                        """, nativeQuery = true)
                        Object[] getLatestSunInfoByRegion(@Param("regionName") String regionName);




                    @Query(value = """
                        SELECT 
                            r.id AS regionId,
                            r.name AS regionName,
                            o.date AS date,
                            AVG(o.precipTotal) AS precipTotalMm,
                            ROW_NUMBER() OVER(PARTITION BY r.id ORDER BY AVG(o.precipTotal) DESC) AS regionRank
                        FROM ObservationMonthly o
                        JOIN o.station s
                        JOIN s.department d
                        JOIN d.region r
                        WHERE o.precipTotal IS NOT NULL
                        GROUP BY r.id, r.name, o.date
                        HAVING ROW_NUMBER() OVER(PARTITION BY r.id ORDER BY AVG(o.precipTotal) DESC) = 1
                        ORDER BY precipTotalMm DESC
                    """, nativeQuery = true)
             List<ObservationMonthlyRegionMaxPrecipDTO> findMaxPrecipByRegion();
    /**
     * Récupère les observations d'une région sur une période
     */
    @Query("""
        SELECT o
        FROM ObservationMonthly o
        JOIN o.station s
        JOIN s.department d
        WHERE d.region.id = :regionId
          AND o.date BETWEEN :startDate AND :endDate
        ORDER BY o.date ASC, s.name ASC
    """)
    List<ObservationMonthly> findByRegionIdAndDateBetween(
            @Param("regionId") Integer regionId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );


                @Query(value = """
            WITH last_12_months AS (
                SELECT o.date,
                    o.temp_max_mean,
                    o.temp_min_mean,
                    o.precip_total,
                    o.wind_max_force
                FROM observation_monthly o
                JOIN station s ON o.station_code = s.station_code
                JOIN department d ON s.dept_code = d.dept_code
                JOIN region r ON d.id_region = r.id_region
                                        WHERE o.date >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 year'
                                            AND o.date < DATE_TRUNC('month', CURRENT_DATE)
                AND LOWER(r.name) = LOWER(:regionName)
            ),

            temp_max_stats AS (
                SELECT
                    MAX(temp_max_mean) AS max_val,
                    MIN(temp_max_mean) AS min_val,
                    ROUND(AVG(temp_max_mean)::numeric,2) AS avg_val,
                    (SELECT CONCAT(temp_max_mean,' °C (',CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM date)::int],' ',EXTRACT(YEAR FROM date)::text),')')
                     FROM last_12_months
                     WHERE temp_max_mean IS NOT NULL
                     ORDER BY temp_max_mean DESC
                     LIMIT 1) AS max_label,
                    (SELECT CONCAT(temp_max_mean,' °C (',CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM date)::int],' ',EXTRACT(YEAR FROM date)::text),')')
                     FROM last_12_months
                     WHERE temp_max_mean IS NOT NULL
                     ORDER BY temp_max_mean ASC
                     LIMIT 1) AS min_label
                FROM last_12_months
            ),

            temp_min_stats AS (
                SELECT
                    ROUND(AVG(temp_min_mean)::numeric,2) AS avg_val,
                    (SELECT CONCAT(temp_min_mean,' °C (',CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM date)::int],' ',EXTRACT(YEAR FROM date)::text),')')
                     FROM last_12_months
                     WHERE temp_min_mean IS NOT NULL
                     ORDER BY temp_min_mean DESC
                     LIMIT 1) AS max_label,
                    (SELECT CONCAT(temp_min_mean,' °C (',CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM date)::int],' ',EXTRACT(YEAR FROM date)::text),')')
                     FROM last_12_months
                     WHERE temp_min_mean IS NOT NULL
                     ORDER BY temp_min_mean ASC
                     LIMIT 1) AS min_label
                FROM last_12_months
            ),

            precip_stats AS (
                SELECT
                    ROUND(AVG(precip_total)::numeric,2) AS avg_val,
                    (SELECT CONCAT(precip_total,' mm (',CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM date)::int],' ',EXTRACT(YEAR FROM date)::text),')')
                     FROM last_12_months
                     WHERE precip_total IS NOT NULL
                     ORDER BY precip_total DESC
                     LIMIT 1) AS max_label,
                    (SELECT CONCAT(precip_total,' mm (',CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM date)::int],' ',EXTRACT(YEAR FROM date)::text),')')
                     FROM last_12_months
                     WHERE precip_total IS NOT NULL
                     ORDER BY precip_total ASC
                     LIMIT 1) AS min_label
                FROM last_12_months
            ),

            wind_stats AS (
                SELECT
                    ROUND(AVG(wind_max_force)::numeric,2) AS avg_val,
                    (SELECT CONCAT(wind_max_force,' km/h (',CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM date)::int],' ',EXTRACT(YEAR FROM date)::text),')')
                     FROM last_12_months
                     WHERE wind_max_force IS NOT NULL
                     ORDER BY wind_max_force DESC
                     LIMIT 1) AS max_label,
                    (SELECT CONCAT(wind_max_force,' km/h (',CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM date)::int],' ',EXTRACT(YEAR FROM date)::text),')')
                     FROM last_12_months
                     WHERE wind_max_force IS NOT NULL
                     ORDER BY wind_max_force ASC
                     LIMIT 1) AS min_label
                FROM last_12_months
            )

            SELECT 'Haute température (°C)' AS indicateur,
                max_label AS max,
                avg_val AS moyenne,
                min_label AS min
            FROM temp_max_stats

            UNION ALL

            SELECT 'Basse température (°C)',
                max_label,
                avg_val,
                min_label
            FROM temp_min_stats

            UNION ALL

            SELECT 'Précipitations (mm)',
                max_label,
                avg_val,
                min_label
            FROM precip_stats

            UNION ALL

            SELECT 'Vent (km/h)',
                max_label,
                avg_val,
                min_label
            FROM wind_stats
            """, nativeQuery = true)
   List<ObservationMonthlyStats12MonthsDTO> getMonthlyStats12Months(
                    @Param("regionName") String regionName);



        @Query(value = """
            WITH monthly_avg AS (
                SELECT 
                    DATE_TRUNC('month', o.date) AS month_date,
                    AVG(o.temp_mean) AS temp_mean,
                    AVG(o.temp_max_mean) AS temp_max_mean,
                    AVG(o.temp_min_mean) AS temp_min_mean,
                    SUM(o.precip_total) AS precip_total,
                    AVG(o.wind_max_force) AS wind_max_force
                FROM observation_monthly o
                JOIN station s ON o.station_code = s.station_code
                JOIN department d ON s.dept_code = d.dept_code
                JOIN region r ON d.id_region = r.id_region
                WHERE LOWER(r.name) = LOWER(:regionName)
                GROUP BY DATE_TRUNC('month', o.date)
            ),

            last_12_months AS (
                SELECT *
                FROM monthly_avg
                WHERE month_date >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '12 months'
            ),

            --  12 derniers mois
            hot_12 AS (
                SELECT 'Mois le plus chaud' AS indicateur,
                    CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM month_date)::int],' ',EXTRACT(YEAR FROM month_date)::text) AS mois
                FROM last_12_months
                WHERE temp_max_mean IS NOT NULL
                ORDER BY temp_max_mean DESC
                LIMIT 1
            ),

            cold_12 AS (
                SELECT 'Mois le plus froid' AS indicateur,
                    CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM month_date)::int],' ',EXTRACT(YEAR FROM month_date)::text) AS mois
                FROM last_12_months
                WHERE temp_min_mean IS NOT NULL
                ORDER BY temp_min_mean ASC
                LIMIT 1
            ),

            humid_12 AS (
                SELECT 'Mois le plus humide' AS indicateur,
                    CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM month_date)::int],' ',EXTRACT(YEAR FROM month_date)::text) AS mois
                FROM last_12_months
                ORDER BY precip_total DESC
                LIMIT 1
            ),

            wind_12 AS (
                SELECT 'Mois le plus venteux' AS indicateur,
                    CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM month_date)::int],' ',EXTRACT(YEAR FROM month_date)::text) AS mois
                FROM last_12_months
                ORDER BY wind_max_force DESC
                LIMIT 1
            ),

            -- Historique complet
            hot_hist AS (
                SELECT 'Mois le plus chaud' AS indicateur,
                    CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM month_date)::int],' ',EXTRACT(YEAR FROM month_date)::text) AS mois
                FROM monthly_avg
                WHERE temp_max_mean IS NOT NULL
                ORDER BY temp_max_mean DESC
                LIMIT 1
            ),

            cold_hist AS (
                SELECT 'Mois le plus froid' AS indicateur,
                    CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM month_date)::int],' ',EXTRACT(YEAR FROM month_date)::text) AS mois
                FROM monthly_avg
                WHERE temp_min_mean IS NOT NULL
                ORDER BY temp_min_mean ASC
                LIMIT 1
            ),

            humid_hist AS (
                SELECT 'Mois le plus humide' AS indicateur,
                    CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM month_date)::int],' ',EXTRACT(YEAR FROM month_date)::text) AS mois
                FROM monthly_avg
                ORDER BY precip_total DESC
                LIMIT 1
            ),

            wind_hist AS (
                SELECT 'Mois le plus venteux' AS indicateur,
                    CONCAT((ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM month_date)::int],' ',EXTRACT(YEAR FROM month_date)::text) AS mois
                FROM monthly_avg
                ORDER BY wind_max_force DESC
                LIMIT 1
            )

            SELECT 
                i.indicateur,
                MAX(CASE WHEN source = '12mois' THEN mois END) AS derniers12Mois,
                MAX(CASE WHEN source = 'historique' THEN mois END) AS historique
            FROM (
                SELECT indicateur, mois, '12mois' AS source FROM hot_12
                UNION ALL
                SELECT indicateur, mois, '12mois' FROM cold_12
                UNION ALL
                SELECT indicateur, mois, '12mois' FROM humid_12
                UNION ALL
                SELECT indicateur, mois, '12mois' FROM wind_12

                UNION ALL

                SELECT indicateur, mois, 'historique' FROM hot_hist
                UNION ALL
                SELECT indicateur, mois, 'historique' FROM cold_hist
                UNION ALL
                SELECT indicateur, mois, 'historique' FROM humid_hist
                UNION ALL
                SELECT indicateur, mois, 'historique' FROM wind_hist
            ) i
            GROUP BY indicateur
            ORDER BY indicateur
            """, nativeQuery = true)
        List<ObservationMonthlyMonthComparisonDTO> getMonthComparison(
                @Param("regionName") String regionName
        );






  
        @Query(value = """
        SELECT 
            EXTRACT(YEAR FROM o.date) AS annee,
            EXTRACT(MONTH FROM o.date) AS mois,
            (ARRAY['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[EXTRACT(MONTH FROM o.date)::int] AS moisNom,
            ROUND(AVG(o.temp_max_mean)::numeric,2) AS temperaturemaxmoyenne,
            ROUND(AVG(o.temp_min_mean)::numeric,2) AS temperatureminmoyenne,
            ROUND(AVG(o.temp_mean)::numeric,2) AS temperaturemoyenne,
            ROUND(AVG(o.precip_total)::numeric,2) AS precipitationmoyenne,
            ROUND(AVG(o.wind_max_force)::numeric,2) AS ventmaxmoyen,
            ROUND(AVG(o.humidity_mean)::numeric,2) AS humiditemoyenne,
            ROUND(AVG(o.sunshine_hours)::numeric,2) AS ensoleillementmoyen,
            COUNT(*) AS nbmois
        FROM observation_monthly o
        JOIN station s ON o.station_code = s.station_code
        JOIN department d ON s.dept_code = d.dept_code
        JOIN region r ON d.id_region = r.id_region
        WHERE LOWER(r.name) = LOWER(:regionName)
        GROUP BY annee, mois, moisNom, DATE_TRUNC('month', o.date)
        ORDER BY annee DESC, mois DESC
        """, nativeQuery = true)
        List<ObservationMonthlyEvolutionDTO> getLast12MonthsEvolution(@Param("regionName") String regionName);

    





                        // Statistiques pour une seule région
                    @Query(value = """
            WITH base AS (
                SELECT 
                    r.name AS region,
                    o.*
                FROM observation_monthly o
                JOIN station s ON o.station_code = s.station_code
                JOIN department d ON s.dept_code = d.dept_code
                JOIN region r ON d.id_region = r.id_region
                WHERE LOWER(r.name) = LOWER(:regionName)
            ),
            temp_max_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    temp_abs_max AS tempRecordChaud,
                    date AS dateTempRecordChaud
                FROM base
                WHERE temp_abs_max IS NOT NULL
                ORDER BY region, temp_abs_max DESC
            ),
            temp_min_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    temp_abs_min AS tempRecordFroid,
                    date AS dateTempRecordFroid
                FROM base
                WHERE temp_abs_min IS NOT NULL
                ORDER BY region, temp_abs_min ASC
            ),
            pluie_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    precip_max_day AS recordPluieJour,
                    date AS dateRecordPluieJour
                FROM base
                WHERE precip_max_day IS NOT NULL
                ORDER BY region, precip_max_day DESC
            ),
            neige_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    snow_fresh_max AS recordNeige,
                    date AS dateRecordNeige
                FROM base
                WHERE snow_fresh_max IS NOT NULL
                ORDER BY region, snow_fresh_max DESC
            ),
            humidite_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    humidity_mean AS recordHumidite,
                    date AS dateRecordHumidite
                FROM base
                WHERE humidity_mean IS NOT NULL
                ORDER BY region, humidity_mean DESC
            ),
            vent_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    wind_max_force AS recordVent,
                    date AS dateRecordVent
                FROM base
                WHERE wind_max_force IS NOT NULL
                ORDER BY region, wind_max_force DESC
            )
            SELECT 
                b.region,
                AVG(b.temp_max_mean) AS tempMaxMoyenne,
                AVG(b.temp_min_mean) AS tempMinMoyenne,
                tmax.tempRecordChaud,
                tmax.dateTempRecordChaud,
                tmin.tempRecordFroid,
                tmin.dateTempRecordFroid,
                AVG(b.precip_total) AS pluieMoyenne,
                pr.recordPluieJour,
                pr.dateRecordPluieJour,
                AVG(b.snow_fresh_total) AS neigeMoyenne,
                nr.recordNeige,
                nr.dateRecordNeige,
                AVG(b.humidity_mean) AS humiditeMoyenne,
                hr.recordHumidite,
                hr.dateRecordHumidite,
                AVG(b.wind_max_force) AS ventMoyen,
                vr.recordVent,
                vr.dateRecordVent
            FROM base b
            LEFT JOIN temp_max_record tmax ON b.region = tmax.region
            LEFT JOIN temp_min_record tmin ON b.region = tmin.region
            LEFT JOIN pluie_record pr ON b.region = pr.region
            LEFT JOIN neige_record nr ON b.region = nr.region
            LEFT JOIN humidite_record hr ON b.region = hr.region
            LEFT JOIN vent_record vr ON b.region = vr.region
            GROUP BY 
                b.region,
                tmax.tempRecordChaud, tmax.dateTempRecordChaud,
                tmin.tempRecordFroid, tmin.dateTempRecordFroid,
                pr.recordPluieJour, pr.dateRecordPluieJour,
                nr.recordNeige, nr.dateRecordNeige,
                hr.recordHumidite, hr.dateRecordHumidite,
                vr.recordVent, vr.dateRecordVent
            """, nativeQuery = true)
    ObservationMonthlyAujourdHuiDansLHistoireDTO getStatsByRegion(@Param("regionName") String regionName);


                // Statistiques pour toutes les régions
        @Query(value = """
            WITH base AS (
                SELECT 
                    r.name AS region,
                    o.*
                FROM observation_monthly o
                JOIN station s ON o.station_code = s.station_code
                JOIN department d ON s.dept_code = d.dept_code
                JOIN region r ON d.id_region = r.id_region
            ),
            temp_max_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    temp_abs_max AS tempRecordChaud,
                    date AS dateTempRecordChaud
                FROM base
                WHERE temp_abs_max IS NOT NULL
                ORDER BY region, temp_abs_max DESC
            ),
            temp_min_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    temp_abs_min AS tempRecordFroid,
                    date AS dateTempRecordFroid
                FROM base
                WHERE temp_abs_min IS NOT NULL
                ORDER BY region, temp_abs_min ASC
            ),
            pluie_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    precip_max_day AS recordPluieJour,
                    date AS dateRecordPluieJour
                FROM base
                WHERE precip_max_day IS NOT NULL
                ORDER BY region, precip_max_day DESC
            ),
            neige_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    snow_fresh_max AS recordNeige,
                    date AS dateRecordNeige
                FROM base
                WHERE snow_fresh_max IS NOT NULL
                ORDER BY region, snow_fresh_max DESC
            ),
            humidite_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    humidity_mean AS recordHumidite,
                    date AS dateRecordHumidite
                FROM base
                WHERE humidity_mean IS NOT NULL
                ORDER BY region, humidity_mean DESC
            ),
            vent_record AS (
                SELECT DISTINCT ON (region)
                    region,
                    wind_max_force AS recordVent,
                    date AS dateRecordVent
                FROM base
                WHERE wind_max_force IS NOT NULL
                ORDER BY region, wind_max_force DESC
            )
            SELECT 
                b.region,
                AVG(b.temp_max_mean) AS tempMaxMoyenne,
                AVG(b.temp_min_mean) AS tempMinMoyenne,
                tmax.tempRecordChaud,
                tmax.dateTempRecordChaud,
                tmin.tempRecordFroid,
                tmin.dateTempRecordFroid,
                AVG(b.precip_total) AS pluieMoyenne,
                pr.recordPluieJour,
                pr.dateRecordPluieJour,
                AVG(b.snow_fresh_total) AS neigeMoyenne,
                nr.recordNeige,
                nr.dateRecordNeige,
                AVG(b.humidity_mean) AS humiditeMoyenne,
                hr.recordHumidite,
                hr.dateRecordHumidite,
                AVG(b.wind_max_force) AS ventMoyen,
                vr.recordVent,
                vr.dateRecordVent
            FROM base b
            LEFT JOIN temp_max_record tmax ON b.region = tmax.region
            LEFT JOIN temp_min_record tmin ON b.region = tmin.region
            LEFT JOIN pluie_record pr ON b.region = pr.region
            LEFT JOIN neige_record nr ON b.region = nr.region
            LEFT JOIN humidite_record hr ON b.region = hr.region
            LEFT JOIN vent_record vr ON b.region = vr.region
            GROUP BY 
                b.region,
                tmax.tempRecordChaud, tmax.dateTempRecordChaud,
                tmin.tempRecordFroid, tmin.dateTempRecordFroid,
                pr.recordPluieJour, pr.dateRecordPluieJour,
                nr.recordNeige, nr.dateRecordNeige,
                hr.recordHumidite, hr.dateRecordHumidite,
                vr.recordVent, vr.dateRecordVent
            """, nativeQuery = true)
     List<ObservationMonthlyAujourdHuiDansLHistoireDTO> getStatsAllRegions();

}



