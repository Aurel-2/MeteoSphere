package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.station.StationResponse;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.JwtService;
import fr.meteosphere.api.service.StationService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;

import java.util.List;

@WebMvcTest(StationController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class StationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private StationService stationService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private TokenRepository tokenRepository;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @DisplayName("GET /api/stations - Should return all stations")
    void whenGetAllStations_thenReturnList() throws Exception {
        StationResponse response = StationResponse.builder()
                .id(1)
                .name("Paris")
                .stationCode("75001")
                .build();

        Mockito.when(stationService.getAllStations()).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/stations"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].id").value(1))
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].name").value("Paris"));
    }

    @Test
    @DisplayName("GET /api/stations/{id} - Should return station by id")
    void givenId_whenGetStationById_thenReturnStation() throws Exception {
        int id = 1;
        StationResponse response = StationResponse.builder()
                .id(id)
                .name("Paris")
                .build();

        Mockito.when(stationService.getStationById(id)).thenReturn(response);

        mockMvc.perform(MockMvcRequestBuilders.get("/api/stations/{id}", id))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$.id").value(id))
                .andExpect(MockMvcResultMatchers.jsonPath("$.name").value("Paris"));
    }

    @Test
    @DisplayName("GET /api/stations/code/{code} - Should return station by code")
    void givenCode_whenGetStationByCode_thenReturnStation() throws Exception {
        String code = "75001";
        StationResponse response = StationResponse.builder()
                .stationCode(code)
                .name("Paris")
                .build();

        Mockito.when(stationService.getStationByCode(code)).thenReturn(response);

        mockMvc.perform(MockMvcRequestBuilders.get("/api/stations/code/{code}", code))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$.stationCode").value(code));
    }

    @Test
    @DisplayName("GET /api/stations/search - Should search stations by name")
    void givenName_whenSearchStationsByName_thenReturnList() throws Exception {
        String name = "Paris";
        StationResponse response = StationResponse.builder()
                .name(name)
                .build();

        Mockito.when(stationService.searchStationsByName(name)).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/stations/search").param("name", name))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].name").value(name));
    }

    @Test
    @DisplayName("GET /api/stations/dept/{deptCode} - Should return stations by department")
    void givenDeptCode_whenGetByDept_thenReturnList() throws Exception {
        String deptCode = "75";
        StationResponse response = StationResponse.builder().build();

        Mockito.when(stationService.getStationsByDepartment(deptCode)).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/stations/dept/{deptCode}", deptCode))
                .andExpect(MockMvcResultMatchers.status().isOk());
    }

    @Test
    @DisplayName("GET /api/stations/interval - Should return stations by date interval")
    void givenDates_whenGetByInterval_thenReturnList() throws Exception {
        String start = "2020-01-01";
        String end = "2023-01-01";
        StationResponse response = StationResponse.builder().build();

        Mockito.when(stationService.getStationsByDateInterval(Mockito.any(), Mockito.any())).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/stations/interval")
                .param("startDate", start)
                .param("endDate", end))
                .andExpect(MockMvcResultMatchers.status().isOk());
    }
}