package fr.meteosphere.api.mapper;

import fr.meteosphere.api.model.dto.observation.monthly.*;
import fr.meteosphere.api.model.entity.ObservationMonthly;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.time.LocalDate;
import java.time.YearMonth;

@Mapper(componentModel = "spring")
public interface ObservationMonthlyMapper {

    // Conversion YearMonth <-> LocalDate
    default LocalDate yearMonthToLocalDate(YearMonth yearMonth) {
        return yearMonth != null ? yearMonth.atDay(1) : null;
    }

    default YearMonth localDateToYearMonth(LocalDate date) {
        return date != null ? YearMonth.from(date) : null;
    }

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "station.stationCode", source = "stationCode")
    @Mapping(target = "date", source = "date")
    ObservationMonthly toEntity(ObservationMonthlyRequest dto);

    @Mapping(target = "date", source = "obs.date")
    @Mapping(target = "stationName", source = "obs.station.name")
    @Mapping(target = "stationCode", source = "obs.station.stationCode")
    ObservationMonthlyResponse toDTO(ObservationMonthly obs);

    @Mapping(target = "date", source = "obs.date")
    @Mapping(target = "stationName", source = "obs.station.name")
    @Mapping(target = "stationCode", source = "obs.station.stationCode")
    TemperatureResponse toTemperatureDTO(ObservationMonthly obs);

    @Mapping(target = "date", source = "obs.date")
    @Mapping(target = "stationName", source = "obs.station.name")
    @Mapping(target = "stationCode", source = "obs.station.stationCode")
    PrecipitationResponse toPrecipitationDTO(ObservationMonthly obs);

    @Mapping(target = "date", source = "obs.date")
    @Mapping(target = "stationName", source = "obs.station.name")
    @Mapping(target = "stationCode", source = "obs.station.stationCode")
    WindResponse toWindDTO(ObservationMonthly obs);

    @Mapping(target = "date", source = "obs.date")
    @Mapping(target = "stationName", source = "obs.station.name")
    @Mapping(target = "stationCode", source = "obs.station.stationCode")
    SnowResponse toSnowDTO(ObservationMonthly obs);

    @Mapping(target = "date", source = "obs.date")
    @Mapping(target = "stationName", source = "obs.station.name")
    @Mapping(target = "stationCode", source = "obs.station.stationCode")
    SunshineHumidityResponse toSunshineHumidityDTO(ObservationMonthly obs);

    @Mapping(target = "date", source = "obs.date")
    @Mapping(target = "stationName", source = "obs.station.name")
    @Mapping(target = "stationCode", source = "obs.station.stationCode")
    PhenomenaResponse toPhenomenaDTO(ObservationMonthly obs);
}
