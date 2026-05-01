package fr.meteosphere.api.service;

import fr.meteosphere.api.mapper.ObservationMonthlyMapper;
import fr.meteosphere.api.model.dto.observation.monthly.ObservationMonthlyResponse;
import fr.meteosphere.api.model.dto.observation.monthly.TemperatureResponse;
import fr.meteosphere.api.model.entity.ObservationMonthly;
import fr.meteosphere.api.repository.ObservationMonthlyRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ObservationMonthlyServiceTest {

    @Mock
    private ObservationMonthlyRepository repository;

    @Mock
    private ObservationMonthlyMapper mapper;

    @InjectMocks
    private ObservationMonthlyService service;

    @Test
    @DisplayName("Should get latest observations by department code")
    void givenDeptCode_whenGetLatestByDepartmentCode_thenReturnList() {

        String deptCode = "75";
        ObservationMonthly obs = new ObservationMonthly();
        ObservationMonthlyResponse response = new ObservationMonthlyResponse();
        when(repository.findLatestByDepartmentCode(deptCode)).thenReturn(List.of(obs));
        when(mapper.toDTO(obs)).thenReturn(response);

        List<ObservationMonthlyResponse> results = service.getLatestByDepartmentCode(deptCode);

        assertThat(results).hasSize(1);
    }

    @Test
    @DisplayName("Should get observations by station and period")
    void givenStationAndPeriod_whenGetObservationsByStationAndPeriod_thenReturnList() {

        String stationCode = "75001";
        LocalDate start = LocalDate.of(2023, 1, 1);
        LocalDate end = LocalDate.of(2023, 12, 31);
        ObservationMonthly obs = new ObservationMonthly();
        ObservationMonthlyResponse response = new ObservationMonthlyResponse();
        when(repository.findByStationCodeAndDateBetween(stationCode, start, end))
                .thenReturn(List.of(obs));
        when(mapper.toDTO(obs)).thenReturn(response);

        List<ObservationMonthlyResponse> results = service.getObservationsByStationAndPeriod(stationCode, start, end);

        assertThat(results).hasSize(1);
    }

    @Test
    @DisplayName("Should get temperature by department and month")
    void givenDeptAndMonth_whenGetTemperatureByDepartment_thenReturnList() {

        String deptCode = "75";
        YearMonth month = YearMonth.of(2023, 1);
        ObservationMonthly obs = new ObservationMonthly();
        TemperatureResponse response = new TemperatureResponse();
        when(repository.findByDepartmentCodeAndDateBetween(eq(deptCode), any(), any()))
                .thenReturn(List.of(obs));
        when(mapper.toTemperatureDTO(obs)).thenReturn(response);

        List<TemperatureResponse> results = service.getTemperatureByDepartment(deptCode, month);

        assertThat(results).hasSize(1);
    }
}


