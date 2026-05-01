CREATE INDEX idx_obs_daily_station_date
ON OBSERVATION_DAILY (station_code, date);

CREATE INDEX idx_obs_monthly_station_date
ON OBSERVATION_MONTHLY(station_code, date);

CREATE INDEX idx_realtime_station_time
ON OBSERVATION_REALTIME (station_code, observation_time DESC);
