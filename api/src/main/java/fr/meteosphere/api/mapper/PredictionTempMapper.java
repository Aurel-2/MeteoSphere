package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.prediction.PredictionResponse;
import fr.meteosphere.api.model.entity.PredictionTemp;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface PredictionTempMapper {
    @Mapping(target = "date", source = "predictionTemp.date")
    @Mapping(target = "stationName", source = "predictionTemp.station.name")
    @Mapping(target = "stationCode", source = "predictionTemp.station.stationCode")
    PredictionResponse toDTO(PredictionTemp predictionTemp);
}
