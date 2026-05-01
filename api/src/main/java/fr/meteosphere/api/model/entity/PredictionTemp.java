package fr.meteosphere.api.model.entity;


import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "TEMP_PREDICT")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class PredictionTemp {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_predict", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Integer id;

    @Column(name="date", nullable = false)
    private LocalDate date;

    @Column(name = "temp_pred")
    private BigDecimal temp;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime creationDate;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name ="station_code", referencedColumnName = "station_code", nullable = false)
    private Station station;
}
