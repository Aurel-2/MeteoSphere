package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.department.DepartmentResponse;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.DepartmentService;
import fr.meteosphere.api.service.JwtService;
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

@WebMvcTest(DepartmentController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class DepartmentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DepartmentService departmentService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private TokenRepository tokenRepository;

    @MockitoBean
    private JwtService jwtService;

    @Test
    @DisplayName("GET /api/departments - Should return all departments")
    void whenGetAllDepartments_thenReturnList() throws Exception {
        DepartmentResponse response = DepartmentResponse.builder()
                .id(1)
                .deptCode("75")
                .name("Paris")
                .build();

        Mockito.when(departmentService.getAllDepartments()).thenReturn(List.of(response));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/departments"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$[0].deptCode").value("75"));
    }

    @Test
    @DisplayName("GET /api/departments/code/{code} - Should return department by code")
    void givenCode_whenGetDepartmentByCode_thenReturnDepartment() throws Exception {
        String code = "75";

        DepartmentResponse response = DepartmentResponse.builder()
                .deptCode(code)
                .name("Paris")
                .build();

        Mockito.when(departmentService.getDepartmentByDeptCode(code)).thenReturn(response);

        mockMvc.perform(MockMvcRequestBuilders.get("/api/departments/code/{code}", code))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.jsonPath("$.deptCode").value(code));
    }
}