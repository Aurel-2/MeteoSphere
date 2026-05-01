package fr.meteosphere.api.controller.observation.realtime;

import fr.meteosphere.api.model.dto.realtime.RealtimeStationDTO;
import fr.meteosphere.api.model.entity.ObservationRealtime;
import fr.meteosphere.api.service.ObservationRealtimeService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/realtime")
public class ObservationRealtimeController {

    private final ObservationRealtimeService service;

    public ObservationRealtimeController(ObservationRealtimeService service) {
        this.service = service;
    }

    @GetMapping("/{stationCode}/history")
    public List<ObservationRealtime> getHistory(@PathVariable String stationCode) {
        return service.getHistory(stationCode);
    }

    @GetMapping("/latest-map")
    public List<RealtimeStationDTO> getLatestMap() {
        return service.getLatestMap();
    }

    @GetMapping("")
    public List<RealtimeStationDTO> root() {
        return service.getLatestMap();
    }
}