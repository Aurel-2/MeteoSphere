package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.region.RegionResponse;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.JwtService;
import fr.meteosphere.api.service.RegionService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;

import java.util.List;

@WebMvcTest(RegionController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class RegionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private RegionService regionService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private TokenRepository tokenRepository;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @DisplayName("GET /api/regions - Should return all regions")
    void whenGetAllRegions_thenReturnList() throws Exception {
        RegionResponse response = RegionResponse.builder()
                .id(1)
                .name("Île-de-France")
                .build();

        Mockito.when(regionService.getAllRegions()).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/regions"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].name").value("Île-de-France"));
    }

    @Test
    @DisplayName("GET /api/regions/{id} - Should return region by id")
    void givenId_whenGetRegionWithDepartements_thenReturnRegion() throws Exception {
        int id = 1;
        RegionResponse response = RegionResponse.builder()
                .id(id)
                .name("Île-de-France")
                .build();

        Mockito.when(regionService.getRegionWithDpt(id)).thenReturn(response);

        mockMvc.perform(MockMvcRequestBuilders.get("/api/regions/{id}", id))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$.id").value(id));
    }
}