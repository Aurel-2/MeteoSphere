-- =========================================================
-- TABLE REGION : List of regions
-- =========================================================
CREATE TABLE REGION
(
    id_region INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name      VARCHAR(100) NOT NULL UNIQUE
);

-- =========================================================
-- TABLE DEPARTMENT : List of departments linked to a region
-- =========================================================
CREATE TABLE DEPARTMENT
(
    id_department INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dept_code     VARCHAR(3)   NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    id_region     INTEGER      NOT NULL,

    CONSTRAINT fk_department_region
        FOREIGN KEY (id_region)
        REFERENCES REGION (id_region)
        ON DELETE CASCADE
);

-- =========================================================
-- TABLE STATION : Weather stations linked to a department
-- =========================================================
CREATE TABLE STATION
(
    id_station   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    station_code VARCHAR(8)    NOT NULL UNIQUE,
    name         VARCHAR(100)  NOT NULL,
    alias        VARCHAR(100),
    latitude     NUMERIC(9,6)  NOT NULL,
    longitude    NUMERIC(9,6)  NOT NULL,
    altitude     INTEGER       NOT NULL,
    start_date   DATE          NOT NULL,
    end_date     DATE,
    dept_code    VARCHAR(3)    NOT NULL,

    CONSTRAINT fk_station_department
        FOREIGN KEY (dept_code)
        REFERENCES DEPARTMENT (dept_code)
        ON DELETE CASCADE
);


-- ===================================================================
-- TABLE OBSERVATION_MONTHLY : Monthly observations per station
-- ===================================================================
CREATE TABLE OBSERVATION_MONTHLY
(
    id_observation INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    station_code   VARCHAR(8) NOT NULL,
    date           DATE       NOT NULL,

    -- TEMPERATURES (monthly averages)
    temp_max_mean NUMERIC(5,2), -- average daily maximum temperature
    temp_min_mean NUMERIC(5,2), -- average daily minimum temperature
    temp_mean     NUMERIC(5,2), -- average daily mean temperature
    temp_abs_max  NUMERIC(5,2), -- absolute monthly maximum temperature
    temp_abs_min  NUMERIC(5,2), -- absolute monthly minimum temperature

    -- HEAT & EXTREMES
    days_temp_max_30 INTEGER, -- number of days with Tmax ≥ 30°C
    days_temp_max_35 INTEGER, -- number of days with Tmax ≥ 35°C
    days_frost       INTEGER, -- number of frost days (Tmin < 0°C)
    days_hard_frost  INTEGER, -- number of severe frost days (Tmin ≤ -5°C)

    -- PRECIPITATION
    precip_total   NUMERIC(7,2), -- total monthly precipitation (mm)
    precip_max_day NUMERIC(7,2), -- maximum precipitation in 24h (mm)
    days_rain      INTEGER,      -- number of days with precipitation ≥ 1 mm
    days_rain_10mm INTEGER,      -- number of days with precipitation ≥ 10 mm
    days_rain_30mm INTEGER,      -- number of days with precipitation ≥ 30 mm

    -- WIND
    wind_max_force   NUMERIC(5,1), -- maximum wind gust (m/s)
    days_wind_10     INTEGER,      -- days with gusts ≥ 10 m/s
    days_wind_strong INTEGER,      -- days with gusts ≥ 16 m/s

    -- SNOW
    snow_fresh_total   NUMERIC(5,2), -- monthly total fresh snowfall (cm)
    snow_fresh_max     NUMERIC(5,2), -- maximum fresh snowfall in 24h (cm)
    days_snow          INTEGER,      -- number of days with snowfall
    snow_depth_max     NUMERIC(5,2), -- maximum snow depth (cm)
    days_snow_cover_10 INTEGER,      -- days with snow cover > 10 cm

    -- SUNSHINE
    sunshine_hours   INTEGER, -- total sunshine duration (minutes)
    days_no_sunshine INTEGER, -- days with no sunshine

    -- HUMIDITY
    humidity_mean INTEGER, -- monthly mean relative humidity (%)

    -- WEATHER EVENTS
    days_fog          INTEGER, -- number of fog days
    days_thunderstorm INTEGER, -- number of thunderstorm days
    days_hail         INTEGER, -- number of hail days

    CONSTRAINT fk_obs_monthly_ground_station
        FOREIGN KEY (station_code)
        REFERENCES STATION (station_code)
        ON DELETE CASCADE,

    CONSTRAINT unique_station_month
        UNIQUE (station_code, date)
);
-- =========================================================
-- TABLE OBSERVATION_DAILY : Daily observations per stations
-- =========================================================
CREATE TABLE OBSERVATION_DAILY
(
    id_observation INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    station_code   VARCHAR(8) NOT NULL,
    date           DATE       NOT NULL, -- observation date

    -- TEMPERATURES
    temp_mean NUMERIC(5,1), -- daily mean temperature (°C)
    temp_min  NUMERIC(5,1), -- daily minimum temperature (°C)
    temp_max  NUMERIC(5,1), -- daily maximum temperature (°C)

    -- PRECIPITATION
    precip_total NUMERIC(7,1), -- daily precipitation amount (mm)

    -- WIND
    wind_speed_mean NUMERIC(5,1), -- mean wind speed (m/s)
    wind_gust_max   NUMERIC(5,1), -- maximum wind gust (m/s)

    -- HUMIDITY
    humidity_mean INTEGER, -- mean relative humidity (%)
    humidity_min  INTEGER, -- minimum relative humidity (%)
    humidity_max  INTEGER, -- maximum relative humidity (%)

    -- WEATHER EVENTS
    has_snow         BOOLEAN, -- snow occurrence
    has_fog          BOOLEAN, -- fog occurrence
    has_thunderstorm BOOLEAN, -- thunderstorm occurrence
    has_hail         BOOLEAN, -- hail occurrence
    has_frost        BOOLEAN, -- frost occurrence
    has_snow_cover   BOOLEAN, -- ground covered with snow

    CONSTRAINT fk_obs_daily_ground_station
        FOREIGN KEY (station_code)
        REFERENCES STATION (station_code)
        ON DELETE CASCADE,

    CONSTRAINT unique_station_day_ground
        UNIQUE (station_code, date)
);

-- =========================================================
-- TABLE OBSERVATION_REALTIME : Real-time observations per station
-- =========================================================
CREATE TABLE OBSERVATION_REALTIME
(
    id_realtime      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    station_code     VARCHAR(255) NOT NULL,
    observation_time TIMESTAMP NOT NULL,
    temp             DOUBLE PRECISION,
    humidity         DOUBLE PRECISION,
    wind_speed       DOUBLE PRECISION,
    wind_gust        DOUBLE PRECISION,
    wind_direction   DOUBLE PRECISION,
    pressure         DOUBLE PRECISION,
    precip_intensity DOUBLE PRECISION,
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_realtime_station
        FOREIGN KEY (station_code)
        REFERENCES STATION (station_code)
        ON DELETE CASCADE
);

-- =========================================================
-- TABLE TEMP_PREDICT :  weather mean temperature predict j+1
-- =========================================================
CREATE TABLE TEMP_PREDICT
(
    id_predict INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    station_code VARCHAR(8) NOT NULL,
    date DATE NOT NULL,
    temp_pred NUMERIC(6,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_predict FOREIGN KEY (station_code) REFERENCES STATION (station_code) ON DELETE CASCADE
);


-- =========================================================
-- TABLE USER_APP : Application users
-- =========================================================
CREATE TABLE USER_APP
(
    id_user    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    last_name  VARCHAR(42)  NOT NULL,
    first_name VARCHAR(42)  NOT NULL,
    email      VARCHAR(255) NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL, -- hashed password
    role       VARCHAR(20)  NOT NULL DEFAULT 'USER', -- user role (USER / ADMIN)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP -- account creation timestamp
);

-- =========================================================
-- TABLE REFRESH_TOKEN : Authentication refresh tokens
-- =========================================================
CREATE TABLE REFRESH_TOKEN
(
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    token      VARCHAR(1024) NOT NULL UNIQUE, -- JWT refresh token
    revoked    BOOLEAN DEFAULT FALSE, -- token revocation status
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    id_user    INTEGER NOT NULL,

    CONSTRAINT fk_token_user
        FOREIGN KEY (id_user)
        REFERENCES USER_APP (id_user)
        ON DELETE CASCADE
);


-- =========================================================
-- TABLE FAVORITE : Link between users and their favorite stations
-- =========================================================
CREATE TABLE FAVORITE
(
    id_user    INTEGER   NOT NULL,
    id_station INTEGER   NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    PRIMARY KEY (id_user, id_station),

    CONSTRAINT fk_favorite_user
        FOREIGN KEY (id_user)
        REFERENCES USER_APP (id_user)
        ON DELETE CASCADE,

    CONSTRAINT fk_favorite_station
        FOREIGN KEY (id_station)
        REFERENCES STATION (id_station)
        ON DELETE CASCADE
);
