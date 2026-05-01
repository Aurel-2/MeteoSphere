package fr.meteosphere.api.model.dto.favorite;

import fr.meteosphere.api.model.dto.station.StationResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FavoriteResponse {
    private StationResponse station;
    private LocalDateTime createdAt;
}