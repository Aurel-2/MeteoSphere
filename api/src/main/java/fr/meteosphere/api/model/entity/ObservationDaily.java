package fr.meteosphere.api.model.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "OBSERVATION_DAILY")
@Getter
@Setter
@Builder
@ToString
@AllArgsConstructor
@NoArgsConstructor
public class ObservationDaily {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_observation", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Integer id;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    // TEMPÉRATURES
    @Column(name = "temp_min")
    private BigDecimal tempMin;

    @Column(name = "temp_mean")
    private BigDecimal tempMean;

    @Column(name = "temp_max")
    private BigDecimal tempMax;

    @Column(name = "precip_total")
    private BigDecimal precipTotal;

    @Column(name = "wind_speed_mean")
    private BigDecimal windSpeedMean;

    @Column(name = "wind_gust_max")
    private BigDecimal windGustMax;

    @Column(name = "humidity_mean")
    private Integer humidityMean;

    @Column(name = "humidity_min")
    private Integer humidityMin;

    @Column(name = "humidity_max")
    private Integer humidityMax;

    @Column(name = "has_snow")
    private Boolean hasSnow;

    @Column(name = "has_fog")
    private Boolean hasFog;

    @Column(name = "has_thunderstorm")
    private Boolean hasThunderstorm;

    @Column(name = "has_hail")
    private Boolean hasHail;

    @Column(name = "has_frost")
    private Boolean hasFrost;

    @Column(name = "has_snow_cover")
    private Boolean hasSnowCover;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "station_code", referencedColumnName = "station_code", nullable = false)
    @ToString.Exclude
    private Station station;

}
