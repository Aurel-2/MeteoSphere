package fr.meteosphere.api.model.dto.region;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegionRequest {
    @NotBlank(message = "Region name is required")
    private String name;
    private List<Integer> departmentDeptCode;
}
