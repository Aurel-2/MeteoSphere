package fr.meteosphere.api.model.dto.department;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DepartmentResponse {
    private Integer id;
    private String name;
    private String deptCode;
    private Integer regionId;
    private String regionName;
}
