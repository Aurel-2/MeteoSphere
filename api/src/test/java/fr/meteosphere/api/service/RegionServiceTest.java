package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.RegionMapper;
import fr.meteosphere.api.model.dto.region.RegionResponse;
import fr.meteosphere.api.model.entity.Region;
import fr.meteosphere.api.repository.RegionRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RegionServiceTest {

    @Mock
    private RegionRepository regionRepository;

    @Mock
    private RegionMapper regionMapper;

    @InjectMocks
    private RegionService regionService;

    @Test
    @DisplayName("Should get region by id with departments")
    void givenId_whenGetRegionWithDpt_thenReturnResponse() {

        Integer id = 1;
        Region region = Region.builder().id(id).build();
        RegionResponse response = RegionResponse.builder().id(id).build();
        when(regionRepository.findByIdWithDepartements(id)).thenReturn(Optional.of(region));
        when(regionMapper.toDTO(region)).thenReturn(response);

        RegionResponse result = regionService.getRegionWithDpt(id);

        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(id);
    }

    @Test
    @DisplayName("Should return all regions")
    void whenGetAllRegions_thenReturnList() {

        Region region = new Region();
        RegionResponse response = new RegionResponse();
        when(regionRepository.findAll()).thenReturn(List.of(region));
        when(regionMapper.toDTO(region)).thenReturn(response);

        List<RegionResponse> results = regionService.getAllRegions();

        assertThat(results).hasSize(1);
    }

    @Test
    @DisplayName("Should get region by name")
    void givenName_whenGetRegionByName_thenReturnResponse() {

        String name = "Île-de-France";
        Region region = Region.builder().name(name).build();
        RegionResponse response = RegionResponse.builder().name(name).build();
        when(regionRepository.findByName(name)).thenReturn(Optional.of(region));
        when(regionMapper.toDTO(region)).thenReturn(response);

        RegionResponse result = regionService.getRegionByName(name);

        assertThat(result).isNotNull();
        assertThat(result.getName()).isEqualTo(name);
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when region not found by name")
    void givenInvalidName_whenGetRegionByName_thenThrowException() {

        String name = "Inconnu";
        when(regionRepository.findByName(name)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> regionService.getRegionByName(name))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Region with name Inconnu not found");
    }
}


