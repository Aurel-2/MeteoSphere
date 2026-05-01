package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.observation.monthly.*;
import fr.meteosphere.api.model.entity.ObservationMonthly;
import fr.meteosphere.api.model.entity.Station;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;

import static org.assertj.core.api.Assertions.assertThat;

class ObservationMonthlyMapperTest {

    private final ObservationMonthlyMapper mapper = Mappers.getMapper(ObservationMonthlyMapper.class);

    @Test
    @DisplayName("Should map ObservationMonthly Entity to ObservationMonthlyResponse - All Fields")
    void givenObservationMonthly_whenToDTO_thenResultIsCorrect() {

        Station station = Station.builder().name("Paris").stationCode("75001").build();
        ObservationMonthly obs = ObservationMonthly.builder()
                .id(1)
                .date(LocalDate.of(2023, 1, 1))
                .station(station)
                .tempMinMean(new BigDecimal("10.5"))
                .tempMaxMean(new BigDecimal("20.0"))
                .tempMean(new BigDecimal("15.2"))
                .precipTotal(new BigDecimal("50.5"))
                .windMaxForce(new BigDecimal("80.0"))
                .sunshineHours(120)
                .humidityMean(75)
                .build();

        ObservationMonthlyResponse response = mapper.toDTO(obs);

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(obs.getId());
        assertThat(response.getDate()).isEqualTo(YearMonth.of(2023, 1));
        assertThat(response.getStationName()).isEqualTo("Paris");
        assertThat(response.getStationCode()).isEqualTo("75001");
        assertThat(response.getTempMean()).isEqualByComparingTo("15.2");
        assertThat(response.getPrecipTotal()).isEqualByComparingTo("50.5");
        assertThat(response.getWindMaxForce()).isEqualByComparingTo("80.0");
        assertThat(response.getSunshineHours()).isEqualTo(120);
        assertThat(response.getHumidityMean()).isEqualTo(75);
    }

    @Test
    @DisplayName("Should map to TemperatureResponse using InheritConfiguration")
    void givenObservationMonthly_whenToTemperatureDTO_thenResultIsCorrect() {

        Station station = Station.builder().name("Paris").stationCode("75001").build();
        ObservationMonthly obs = ObservationMonthly.builder()
                .id(1)
                .date(LocalDate.of(2023, 1, 1))
                .station(station)
                .tempMinMean(new BigDecimal("5.0"))
                .tempMaxMean(new BigDecimal("15.0"))
                .tempMean(new BigDecimal("10.0"))
                .build();

        TemperatureResponse response = mapper.toTemperatureDTO(obs);

        assertThat(response).isNotNull();
        assertThat(response.getTempMinMean()).isEqualByComparingTo("5.0");
        assertThat(response.getTempMaxMean()).isEqualByComparingTo("15.0");
        assertThat(response.getTempMean()).isEqualByComparingTo("10.0");
        assertThat(response.getStationName()).isEqualTo("Paris");
    }

    @Test
    @DisplayName("Should map to PrecipitationResponse using InheritConfiguration")
    void givenObservationMonthly_whenToPrecipitationDTO_thenResultIsCorrect() {

        Station station = Station.builder().name("Paris").stationCode("75001").build();
        ObservationMonthly obs = ObservationMonthly.builder()
                .date(LocalDate.of(2023, 1, 1))
                .station(station)
                .precipTotal(new BigDecimal("50.5"))
                .precipMaxDay(new BigDecimal("15.0"))
                .build();

        PrecipitationResponse response = mapper.toPrecipitationDTO(obs);

        assertThat(response).isNotNull();
        assertThat(response.getPrecipTotal()).isEqualByComparingTo("50.5");
        assertThat(response.getPrecipMaxDay()).isEqualByComparingTo("15.0");
        assertThat(response.getStationName()).isEqualTo("Paris");
    }

    @Test
    @DisplayName("Should map ObservationMonthlyRequest to Entity")
    void givenObservationMonthlyRequest_whenToEntity_thenResultIsCorrect() {

        ObservationMonthlyRequest request = ObservationMonthlyRequest.builder()
                .date(YearMonth.of(2023, 1))
                .stationCode("75001")
                .tempMean(new BigDecimal("15.2"))
                .build();

        ObservationMonthly entity = mapper.toEntity(request);

        assertThat(entity).isNotNull();
        assertThat(entity.getDate()).isEqualTo(LocalDate.of(2023, 1, 1));
        assertThat(entity.getTempMean()).isEqualByComparingTo("15.2");
        assertThat(entity.getStation()).isNotNull();
        assertThat(entity.getStation().getStationCode()).isEqualTo("75001");
    }

    @Test
    @DisplayName("Should return null when source is null (Null Safety)")
    void givenNull_whenToDTO_thenResultIsNull() {
        assertThat(mapper.toDTO(null)).isNull();
    }

    @Test
    @DisplayName("Should map to WindResponse using InheritConfiguration")
    void givenObservationMonthly_whenToWindDTO_thenResultIsCorrect() {

        Station station = Station.builder().name("Paris").stationCode("75001").build();
        ObservationMonthly obs = ObservationMonthly.builder()
                .date(LocalDate.of(2023, 1, 1))
                .station(station)
                .windMaxForce(new BigDecimal("95.5"))
                .daysWindStrong(5)
                .build();

        WindResponse response = mapper.toWindDTO(obs);

        assertThat(response).isNotNull();
        assertThat(response.getWindMaxForce()).isEqualByComparingTo("95.5");
        assertThat(response.getDaysWindStrong()).isEqualTo(5);
        assertThat(response.getStationName()).isEqualTo("Paris");
    }

    @Test
    @DisplayName("Should map to SnowResponse using InheritConfiguration")
    void givenObservationMonthly_whenToSnowDTO_thenResultIsCorrect() {

        Station station = Station.builder().name("Paris").stationCode("75001").build();
        ObservationMonthly obs = ObservationMonthly.builder()
                .date(LocalDate.of(2023, 1, 1))
                .station(station)
                .snowFreshTotal(new BigDecimal("10.0"))
                .daysSnow(3)
                .build();

        SnowResponse response = mapper.toSnowDTO(obs);

        assertThat(response).isNotNull();
        assertThat(response.getSnowFreshTotal()).isEqualByComparingTo("10.0");
        assertThat(response.getDaysSnow()).isEqualTo(3);
        assertThat(response.getStationName()).isEqualTo("Paris");
    }

    @Test
    @DisplayName("Should map to SunshineHumidityResponse using InheritConfiguration")
    void givenObservationMonthly_whenToSunshineHumidityDTO_thenResultIsCorrect() {

        Station station = Station.builder().name("Paris").stationCode("75001").build();
        ObservationMonthly obs = ObservationMonthly.builder()
                .date(LocalDate.of(2023, 1, 1))
                .station(station)
                .sunshineHours(200)
                .humidityMean(65)
                .build();

        SunshineHumidityResponse response = mapper.toSunshineHumidityDTO(obs);

        assertThat(response).isNotNull();
        assertThat(response.getSunshineHours()).isEqualTo(200);
        assertThat(response.getHumidityMean()).isEqualTo(65);
        assertThat(response.getStationName()).isEqualTo("Paris");
    }

    @Test
    @DisplayName("Should map to PhenomenaResponse using InheritConfiguration")
    void givenObservationMonthly_whenToPhenomenaDTO_thenResultIsCorrect() {

        Station station = Station.builder().name("Paris").stationCode("75001").build();
        ObservationMonthly obs = ObservationMonthly.builder()
                .date(LocalDate.of(2023, 1, 1))
                .station(station)
                .daysFog(2)
                .daysThunderstorm(1)
                .build();

        PhenomenaResponse response = mapper.toPhenomenaDTO(obs);

        assertThat(response).isNotNull();
        assertThat(response.getDaysFog()).isEqualTo(2);
        assertThat(response.getDaysThunderstorm()).isEqualTo(1);
        assertThat(response.getStationName()).isEqualTo("Paris");
    }
}


