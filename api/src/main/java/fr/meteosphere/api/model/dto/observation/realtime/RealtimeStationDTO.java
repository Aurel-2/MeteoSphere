package fr.meteosphere.api.model.dto.realtime;

import java.time.Instant;

public class RealtimeStationDTO {

    private String stationCode;
    private String stationName;
    private Double latitude;
    private Double longitude;
    private Instant observationTime;
    private Double temp;
    private Double humidity;
    private Double windSpeed;
    private Double windGust;
    private Double windDirection;
    private Double pressure;
    private Double precipIntensity;

    public RealtimeStationDTO(String stationCode, String stationName,
                               Double latitude, Double longitude,
                               Instant observationTime, Double temp, Double humidity,
                               Double windSpeed, Double windGust, Double windDirection,
                               Double pressure, Double precipIntensity) {
        this.stationCode = stationCode;
        this.stationName = stationName;
        this.latitude = latitude;
        this.longitude = longitude;
        this.observationTime = observationTime;
        this.temp = temp;
        this.humidity = humidity;
        this.windSpeed = windSpeed;
        this.windGust = windGust;
        this.windDirection = windDirection;
        this.pressure = pressure;
        this.precipIntensity = precipIntensity;
    }

    public String getStationCode() { return stationCode; }
    public String getStationName() { return stationName; }
    public Double getLatitude() { return latitude; }
    public Double getLongitude() { return longitude; }
    public Instant getObservationTime() { return observationTime; }
    public Double getTemp() { return temp; }
    public Double getHumidity() { return humidity; }
    public Double getWindSpeed() { return windSpeed; }
    public Double getWindGust() { return windGust; }
    public Double getWindDirection() { return windDirection; }
    public Double getPressure() { return pressure; }
    public Double getPrecipIntensity() { return precipIntensity; }
}