package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.region.RegionRequest;
import fr.meteosphere.api.model.dto.region.RegionResponse;
import fr.meteosphere.api.model.entity.Region;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class RegionMapperTest {

    private final RegionMapper regionMapper = RegionMapper.INSTANCE;

    @Test
    @DisplayName("Should map Region Entity to RegionResponse")
    void givenRegionEntity_whenToDTO_thenResultIsCorrect() {

        Region region = Region.builder()
                .id(1)
                .name("Île-de-France")
                .build();

        RegionResponse response = regionMapper.toDTO(region);

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(region.getId());
        assertThat(response.getName()).isEqualTo(region.getName());
    }

    @Test
    @DisplayName("Should map RegionRequest to Region Entity")
    void givenRegionRequest_whenToEntity_thenResultIsCorrect() {

        RegionRequest request = RegionRequest.builder()
                .name("Auvergne-Rhône-Alpes")
                .build();

        Region region = regionMapper.toEntity(request);

        assertThat(region).isNotNull();
        assertThat(region.getName()).isEqualTo(request.getName());
    }

    @Test
    @DisplayName("Should return null when source is null")
    void givenNull_whenToDTO_thenResultIsNull() {
        assertThat(regionMapper.toDTO(null)).isNull();
    }

    @Test
    @DisplayName("Should return null when request is null")
    void givenNull_whenToEntity_thenResultIsNull() {
        assertThat(regionMapper.toEntity(null)).isNull();
    }
}


