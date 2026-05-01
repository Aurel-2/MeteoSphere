package fr.meteosphere.api.repository;

import fr.meteosphere.api.model.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DepartmentRepository extends JpaRepository<Department, Integer> {

    Optional<Department> findByDeptCode(String deptCode);

    @Query("SELECT d FROM Department d LEFT JOIN FETCH d.region")
    List<Department> findAllWithRegion();

    @Query("SELECT d FROM Department d LEFT JOIN FETCH d.region WHERE d.region.id = :regionId")
    List<Department> findByRegionIdWithRegion(@Param("regionId") Integer regionId);
}