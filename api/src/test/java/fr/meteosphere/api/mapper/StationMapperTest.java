package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.station.StationRequest;
import fr.meteosphere.api.model.dto.station.StationResponse;
import fr.meteosphere.api.model.entity.Department;
import fr.meteosphere.api.model.entity.Station;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;

class StationMapperTest {

    private final StationMapper stationMapper = StationMapper.INSTANCE;

    @Test
    @DisplayName("Should map Station Entity to StationResponse")
    void givenStationEntity_whenToDTO_thenResultIsCorrect() {

        Department department = Department.builder()
                .deptCode("75")
                .name("Paris")
                .build();

        Station station = Station.builder()
                .id(1)
                .name("Paris Montsouris")
                .stationCode("75001")
                .latitude(new BigDecimal("48.85"))
                .longitude(new BigDecimal("2.35"))
                .altitude(75)
                .startDate(new Date())
                .department(department)
                .build();

        StationResponse response = stationMapper.toDTO(station);

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(station.getId());
        assertThat(response.getName()).isEqualTo(station.getName());
        assertThat(response.getStationCode()).isEqualTo(station.getStationCode());
        assertThat(response.getLatitude()).isEqualTo(station.getLatitude().doubleValue());
        assertThat(response.getLongitude()).isEqualTo(station.getLongitude().doubleValue());
        assertThat(response.getAltitude()).isEqualTo(station.getAltitude());
        assertThat(response.getDeptCode()).isEqualTo(department.getDeptCode());
    }

    @Test
    @DisplayName("Should map StationRequest to Station Entity")
    void givenStationRequest_whenToEntity_thenResultIsCorrect() {

        StationRequest request = StationRequest.builder()
                .name("Lyon")
                .stationCode("69001")
                .latitude(45.75)
                .longitude(4.85)
                .altitude(200)
                .deptCode("69")
                .startDate(new Date())
                .build();

        Station station = stationMapper.toEntity(request);

        assertThat(station).isNotNull();
        assertThat(station.getName()).isEqualTo(request.getName());
        assertThat(station.getStationCode()).isEqualTo(request.getStationCode());
        assertThat(station.getLatitude()).isEqualByComparingTo(BigDecimal.valueOf(request.getLatitude()));
        assertThat(station.getLongitude()).isEqualByComparingTo(BigDecimal.valueOf(request.getLongitude()));
        assertThat(station.getAltitude()).isEqualTo(request.getAltitude());

        assertThat(station.getDepartment()).isNull();
    }

    @Test
    @DisplayName("Should return null when source is null")
    void givenNull_whenToDTO_thenResultIsNull() {
        assertThat(stationMapper.toDTO(null)).isNull();
    }

    @Test
    @DisplayName("Should return null when request is null")
    void givenNull_whenToEntity_thenResultIsNull() {
        assertThat(stationMapper.toEntity(null)).isNull();
    }
}


