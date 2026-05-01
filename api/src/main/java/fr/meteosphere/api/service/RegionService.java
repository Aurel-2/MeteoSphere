package fr.meteosphere.api.service;


import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.RegionMapper;
import fr.meteosphere.api.model.dto.region.RegionResponse;
import fr.meteosphere.api.repository.RegionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RegionService {

    private final RegionRepository regionRepository;
    private final RegionMapper regionMapper;


    public RegionResponse getRegionWithDpt(Integer regionId) {
        return regionRepository.findByIdWithDepartements(regionId)
                .map(regionMapper::toDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Region with id " + regionId + " not found"));

    }

    public List<RegionResponse> getAllRegions() {
        return regionRepository.findAll().stream().map(regionMapper::toDTO).toList();
    }

    public RegionResponse getRegionByName(String regionName) {
        return regionRepository.findByName(regionName)
                .map(regionMapper::toDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Region with name " + regionName + " not found"));
    }


}
