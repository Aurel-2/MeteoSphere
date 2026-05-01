package fr.meteosphere.api.model.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

@Entity
@Table(name = "STATION")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class Station {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_station", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Integer id;

    @NotBlank
    @Column(name = "name", nullable = false)
    private String name;

    @NotBlank
    @Column(name = "station_code", nullable = false, unique = true)
    private String stationCode;

    @NotNull
    @Column(name = "latitude", nullable = false)
    private BigDecimal latitude;

    @NotNull
    @Column(name = "longitude", nullable = false)
    private BigDecimal longitude;

    @NotNull
    @Column(name = "altitude", nullable = false)
    private Integer altitude;

    @NotNull
    @Column(name = "start_date", nullable = false)
    @Temporal(TemporalType.DATE)
    private Date startDate;

    @Column(name = "end_date", nullable = true)
    @Temporal(TemporalType.DATE)
    private Date endDate;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "dept_code",
        referencedColumnName = "dept_code",
        nullable = false
    )
    @ToString.Exclude
    private Department department;

    @OneToMany(
        mappedBy = "station",
        cascade = CascadeType.ALL,
        orphanRemoval = true,
        fetch = FetchType.LAZY
    )
    @JsonIgnore
    @ToString.Exclude
    @Builder.Default
    private List<ObservationMonthly> observationMonthlies = new ArrayList<>();
}
