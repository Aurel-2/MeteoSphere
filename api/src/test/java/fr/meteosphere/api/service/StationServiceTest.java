package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.StationMapper;
import fr.meteosphere.api.model.dto.station.StationResponse;
import fr.meteosphere.api.model.entity.Station;
import fr.meteosphere.api.repository.StationRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Date;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StationServiceTest {

    @Mock
    private StationRepository stationRepository;

    @Mock
    private StationMapper stationMapper;

    @InjectMocks
    private StationService stationService;

    @Test
    @DisplayName("Should return all stations")
    void whenGetAllStations_thenReturnList() {

        Station station = new Station();
        StationResponse response = new StationResponse();
        when(stationRepository.findAll()).thenReturn(List.of(station));
        when(stationMapper.toDTO(station)).thenReturn(response);

        List<StationResponse> results = stationService.getAllStations();

        assertThat(results).hasSize(1);
    }

    @Test
    @DisplayName("Should get station by id")
    void givenId_whenGetStationById_thenReturnResponse() {

        Integer id = 1;
        Station station = Station.builder().id(id).build();
        StationResponse response = StationResponse.builder().id(id).build();
        when(stationRepository.findById(id)).thenReturn(Optional.of(station));
        when(stationMapper.toDTO(station)).thenReturn(response);

        StationResponse result = stationService.getStationById(id);

        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(id);
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when station not found by id")
    void givenInvalidId_whenGetStationById_thenThrowException() {

        when(stationRepository.findById(1)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> stationService.getStationById(1))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Station not found with id: 1");
    }

    @Test
    @DisplayName("Should get station by code")
    void givenCode_whenGetStationByCode_thenReturnResponse() {

        String code = "75001";
        Station station = Station.builder().stationCode(code).build();
        StationResponse response = StationResponse.builder().stationCode(code).build();
        when(stationRepository.findByStationCode(code)).thenReturn(Optional.of(station));
        when(stationMapper.toDTO(station)).thenReturn(response);

        StationResponse result = stationService.getStationByCode(code);

        assertThat(result).isNotNull();
        assertThat(result.getStationCode()).isEqualTo(code);
    }

    @Test
    @DisplayName("Should search stations by name")
    void givenName_whenSearchStationsByName_thenReturnList() {

        String name = "Paris";
        Station station = Station.builder().name(name).build();
        StationResponse response = StationResponse.builder().name(name).build();
        when(stationRepository.findByNameContainingIgnoreCase(name)).thenReturn(List.of(station));
        when(stationMapper.toDTO(station)).thenReturn(response);

        List<StationResponse> results = stationService.searchStationsByName(name);

        assertThat(results).hasSize(1);
        assertThat(results.get(0).getName()).isEqualTo(name);
    }

    @Test
    @DisplayName("Should get stations by department")
    void givenDeptCode_whenGetStationsByDepartment_thenReturnList() {

        String deptCode = "75";
        Station station = new Station();
        StationResponse response = new StationResponse();
        when(stationRepository.findByDepartment_DeptCode(deptCode)).thenReturn(List.of(station));
        when(stationMapper.toDTO(station)).thenReturn(response);

        List<StationResponse> results = stationService.getStationsByDepartment(deptCode);

        assertThat(results).hasSize(1);
    }

    @Test
    @DisplayName("Should get stations by date interval")
    void givenDates_whenGetStationsByDateInterval_thenReturnList() {

        Date start = new Date();
        Date end = new Date();
        Station station = new Station();
        StationResponse response = new StationResponse();
        when(stationRepository.findStationsByDateInterval(start, end)).thenReturn(List.of(station));
        when(stationMapper.toDTO(station)).thenReturn(response);

        List<StationResponse> results = stationService.getStationsByDateInterval(start, end);

        assertThat(results).hasSize(1);
    }
}


