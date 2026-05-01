package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.favorite.FavoriteResponse;
import fr.meteosphere.api.model.entity.Favorite;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = {StationMapper.class})
public interface FavoriteMapper {

    @Mapping(target = "station", source = "station")
    FavoriteResponse toDTO(Favorite favorite);
}
