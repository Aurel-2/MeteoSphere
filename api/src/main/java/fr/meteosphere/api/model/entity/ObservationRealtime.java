package fr.meteosphere.api.model.entity;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.*;

@Entity
@Table(name = "observation_realtime")
@Getter
@Setter
@Builder
@ToString
@AllArgsConstructor
@NoArgsConstructor
public class ObservationRealtime {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_realtime")
    private Integer id;

    @Column(name = "observation_time")
    private Instant observationTime;

    @Column(name = "temp")
    private Double temp;

    @Column(name = "humidity")
    private Double humidity;

    @Column(name = "wind_speed")
    private Double windSpeed;

    @Column(name = "wind_gust")
    private Double windGust;

    @Column(name = "wind_direction")
    private Double windDirection;

    @Column(name = "pressure")
    private Double pressure;

    @Column(name = "precip_intensity")
    private Double precipIntensity;

    @Column(name = "created_at")
    private Instant createdAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "station_code",
        referencedColumnName = "station_code",
        nullable = false
    )
    @ToString.Exclude
    private Station station;
}
