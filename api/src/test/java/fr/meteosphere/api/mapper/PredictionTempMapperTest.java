package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.prediction.PredictionResponse;
import fr.meteosphere.api.model.entity.PredictionTemp;
import fr.meteosphere.api.model.entity.Station;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class PredictionTempMapperTest {

    private final PredictionTempMapper mapper = Mappers.getMapper(PredictionTempMapper.class);

    @Test
    @DisplayName("Should map PredictionTemp Entity to PredictionResponse DTO")
    void givenPredictionTemp_whenToResponse_thenResultIsCorrect() {
        Station station = Station.builder()
                .name("Paris")
                .stationCode("75001")
                .build();
        PredictionTemp entity = PredictionTemp.builder()
                .id(1)
                .date(LocalDate.of(2023, 1, 1))
                .temp(new BigDecimal("15.5"))
                .station(station)
                .build();

        PredictionResponse response = mapper.toDTO(entity);

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(entity.getId());
        assertThat(response.getDate()).isEqualTo(entity.getDate());
        assertThat(response.getTemp()).isEqualTo(entity.getTemp());
        assertThat(response.getStationCode()).isEqualTo("75001");
        assertThat(response.getStationName()).isEqualTo("Paris");
    }
}
