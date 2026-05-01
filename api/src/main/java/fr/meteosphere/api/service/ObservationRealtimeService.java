package fr.meteosphere.api.service;

import fr.meteosphere.api.model.dto.realtime.RealtimeStationDTO;
import fr.meteosphere.api.model.entity.ObservationRealtime;
import fr.meteosphere.api.repository.ObservationRealtimeRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ObservationRealtimeService {

    private final ObservationRealtimeRepository repository;

    public ObservationRealtimeService(ObservationRealtimeRepository repository) {
        this.repository = repository;
    }

    public List<ObservationRealtime> getHistory(String stationCode) {
        return repository.findByStation_StationCodeOrderByObservationTimeDesc(stationCode);
    }

    public List<RealtimeStationDTO> getLatestMap() {
        return repository.findLatestForAllStations().stream()
                .map(observation -> new RealtimeStationDTO(
                        observation.getStation().getStationCode(),
                        observation.getStation().getName(),
                        observation.getStation().getLatitude() != null ? observation.getStation().getLatitude().doubleValue() : null,
                        observation.getStation().getLongitude() != null ? observation.getStation().getLongitude().doubleValue() : null,
                        observation.getObservationTime(),
                        observation.getTemp() != null ? observation.getTemp().doubleValue() : null,
                        observation.getHumidity() != null ? observation.getHumidity().doubleValue() : null,
                        observation.getWindSpeed() != null ? observation.getWindSpeed().doubleValue() : null,
                        observation.getWindGust() != null ? observation.getWindGust().doubleValue() : null,
                        observation.getWindDirection() != null ? observation.getWindDirection().doubleValue() : null,
                        observation.getPressure() != null ? observation.getPressure().doubleValue() : null,
                        observation.getPrecipIntensity() != null ? observation.getPrecipIntensity().doubleValue() : null
                ))
                .toList();
    }
}