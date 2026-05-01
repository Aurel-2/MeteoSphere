package fr.meteosphere.api.model.dto.observation.monthly;

import java.time.LocalDate;
import java.util.List;

public class ObservationMonthlyRegionSunInfoDTO {
    private String regionName;
    private LocalDate lastObservationDate;
    private String currentLocalTime;
    private String sunrise;
    private String sunset;
    private String sunState;
    private List<NearbyRegion> nearbyRegions;

    public ObservationMonthlyRegionSunInfoDTO() {}

    public ObservationMonthlyRegionSunInfoDTO(String regionName, LocalDate lastObservationDate,
                                               String currentLocalTime, String sunrise, String sunset,
                                               String sunState, List<NearbyRegion> nearbyRegions) {
        this.regionName = regionName;
        this.lastObservationDate = lastObservationDate;
        this.currentLocalTime = currentLocalTime;
        this.sunrise = sunrise;
        this.sunset = sunset;
        this.sunState = sunState;
        this.nearbyRegions = nearbyRegions;
    }

    public String getRegionName() { return regionName; }
    public void setRegionName(String regionName) { this.regionName = regionName; }

    public LocalDate getLastObservationDate() { return lastObservationDate; }
    public void setLastObservationDate(LocalDate lastObservationDate) { this.lastObservationDate = lastObservationDate; }

    public String getCurrentLocalTime() { return currentLocalTime; }
    public void setCurrentLocalTime(String currentLocalTime) { this.currentLocalTime = currentLocalTime; }

    public String getSunrise() { return sunrise; }
    public void setSunrise(String sunrise) { this.sunrise = sunrise; }

    public String getSunset() { return sunset; }
    public void setSunset(String sunset) { this.sunset = sunset; }

    public String getSunState() { return sunState; }
    public void setSunState(String sunState) { this.sunState = sunState; }

    public List<NearbyRegion> getNearbyRegions() { return nearbyRegions; }
    public void setNearbyRegions(List<NearbyRegion> nearbyRegions) { this.nearbyRegions = nearbyRegions; }

    public static class NearbyRegion {
        private String name;
        private Double temp;

        public NearbyRegion() {}
        public NearbyRegion(String name, Double temp) {
            this.name = name;
            this.temp = temp;
        }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public Double getTemp() { return temp; }
        public void setTemp(Double temp) { this.temp = temp; }
    }
}
