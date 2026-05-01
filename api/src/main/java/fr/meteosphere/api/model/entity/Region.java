package fr.meteosphere.api.model.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "REGION")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class Region {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_region", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Integer id;

    @NotBlank
    @Column(name = "name", unique = true, nullable = false, length = 100)
    private String name;

    @OneToMany(
            mappedBy = "region",
            cascade = {CascadeType.PERSIST, CascadeType.MERGE},
            orphanRemoval = true,
            fetch = FetchType.LAZY
    )
    @JsonIgnore
    @Builder.Default
    @ToString.Exclude
    private List<Department> departments = new ArrayList<>();

}
