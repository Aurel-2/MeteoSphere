package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.department.DepartmentResponse;
import fr.meteosphere.api.service.DepartmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
@RequiredArgsConstructor
@Tag(name = "Départements", description = "Endpoints pour récupérer les données des départements")
public class DepartmentController {

    private final DepartmentService departmentService;

    @Operation(summary = "Récupérer tous les départements")
    @ApiResponse(responseCode = "200", description = "Liste de tous les départements",
            content = @Content(schema = @Schema(implementation = DepartmentResponse.class)))
    @GetMapping
    public ResponseEntity<List<DepartmentResponse>> getAllDepartments() {
        return ResponseEntity.ok(departmentService.getAllDepartments());
    }

    @Operation(summary = "Récupérer un département par son code")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Département trouvé",
                    content = @Content(schema = @Schema(implementation = DepartmentResponse.class))),
            @ApiResponse(responseCode = "404", description = "Département non trouvé")
    })
    @GetMapping("/code/{code}")
    public ResponseEntity<DepartmentResponse> getDepartmentByCode(@PathVariable String code) {
        return ResponseEntity.ok(departmentService.getDepartmentByDeptCode(code));
    }

    @Operation(summary = "Récupérer tous les départements d'une région")
    @ApiResponse(responseCode = "200", description = "Liste des départements de la région",
            content = @Content(schema = @Schema(implementation = DepartmentResponse.class)))
    @GetMapping("/region/{regionId}")
    public ResponseEntity<List<DepartmentResponse>> getDepartmentsByRegion(@PathVariable Integer regionId) {
        return ResponseEntity.ok(departmentService.getAllDepartmentsByRegionId(regionId));
    }
}
