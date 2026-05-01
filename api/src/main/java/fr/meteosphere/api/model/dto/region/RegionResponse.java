package fr.meteosphere.api.model.dto.region;


import fr.meteosphere.api.model.dto.department.DepartmentResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegionResponse {
    private Integer id;
    private String name;
    private List<DepartmentResponse> departments;
}
