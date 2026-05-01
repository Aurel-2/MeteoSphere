package fr.meteosphere.api.model.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "OBSERVATION_MONTHLY")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class ObservationMonthly {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_observation", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Integer id;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    // TEMPÉRATURES
    @Column(name = "temp_max_mean")
    private BigDecimal tempMaxMean;

    @Column(name = "temp_min_mean")
    private BigDecimal tempMinMean;

    @Column(name = "temp_mean")
    private BigDecimal tempMean;

    @Column(name = "temp_abs_max")
    private BigDecimal tempAbsMax;

    @Column(name = "temp_abs_min")
    private BigDecimal tempAbsMin;

    // CHALEUR & EXTRÊMES
    @Column(name = "days_temp_max_30")
    private Integer daysTempMax30;

    @Column(name = "days_temp_max_35")
    private Integer daysTempMax35;

    @Column(name = "days_frost")
    private Integer daysFrost;

    @Column(name = "days_hard_frost")
    private Integer daysHardFrost;

    // PRÉCIPITATIONS
    @Column(name = "precip_total")
    private BigDecimal precipTotal;

    @Column(name = "precip_max_day")
    private BigDecimal precipMaxDay;

    @Column(name = "days_rain")
    private Integer daysRain;

    @Column(name = "days_rain_10mm")
    private Integer daysRain10mm;

    @Column(name = "days_rain_30mm")
    private Integer daysRain30mm;

    // VENT
    @Column(name = "wind_max_force")
    private BigDecimal windMaxForce;

    @Column(name = "days_wind_10")
    private Integer daysWind10;

    @Column(name = "days_wind_strong")
    private Integer daysWindStrong;

    // NEIGE
    @Column(name = "snow_fresh_total")
    private BigDecimal snowFreshTotal;

    @Column(name = "snow_fresh_max")
    private BigDecimal snowFreshMax;

    @Column(name = "days_snow")
    private Integer daysSnow;

    @Column(name = "snow_depth_max")
    private BigDecimal snowDepthMax;

    @Column(name = "days_snow_cover_10")
    private Integer daysSnowCover10;

    // ENSOLEILLEMENT
    @Column(name = "sunshine_hours")
    private Integer sunshineHours;

    @Column(name = "days_no_sunshine")
    private Integer daysNoSunshine;

    // HUMIDITÉ
    @Column(name = "humidity_mean")
    private Integer humidityMean;

    // PHÉNOMÈNES MÉTÉO
    @Column(name = "days_fog")
    private Integer daysFog;

    @Column(name = "days_thunderstorm")
    private Integer daysThunderstorm;

    @Column(name = "days_hail")
    private Integer daysHail;


    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "station_code", referencedColumnName = "station_code", nullable = false)
    @ToString.Exclude
    private Station station;
}
