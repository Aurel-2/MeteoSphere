import pandas as pd

from config.database import get_connection
from config.logger import configure_logger
from config.paths import DAILY_DATA_PATH

logger = configure_logger("extractor")

if __name__ == "__main__":
    logger.info("Starting data extraction...")
    try:
        engine = get_connection()
        logger.debug("Database engine created.")

        query = """
        SELECT station.station_code, date, temp_mean, temp_max, temp_min,
               humidity_mean, humidity_max, humidity_min,
               wind_speed_mean, wind_gust_max, precip_total
        FROM observation_daily
        INNER JOIN station ON observation_daily.station_code = station.station_code
         WHERE date BETWEEN '2015-01-01' AND CURRENT_DATE AND station.end_date IS NULL
        """

        logger.info("Executing SQL query...")
        df = pd.read_sql(query, engine)
        logger.info(f"Retrieved {len(df)} rows.")

        if df.empty:
            logger.warning("No data retrieved from the database.")
        else:
            df['date'] = pd.to_datetime(df['date'])
            output_file = DAILY_DATA_PATH
            logger.info(f"Saving data to {output_file}...")
            df.to_parquet(output_file, engine="fastparquet", index=False)
            logger.info("Extraction completed successfully.")
            
    except Exception as e:
        logger.error(f"Error during extraction: {str(e)}", exc_info=True)
        raise