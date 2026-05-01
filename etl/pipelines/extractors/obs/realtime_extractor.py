import os
import time
import pandas as pd
import requests
from config import database
from sqlalchemy import create_engine
from concurrent.futures import ThreadPoolExecutor, as_completed
import traceback

class RealtimeExtractor:

    BASE_URL = "https://public-api.meteofrance.fr/public/DPPaquetObs/v1/paquet/infrahoraire-6m"

    def __init__(self, logger):
        self.logger = logger
        self.api_key = os.getenv("API_KEY_REALTIME")

        if not self.api_key:
            raise ValueError("API_KEY_REALTIME manquant")
        self.engine = create_engine(database.get_connection())

    def fetch_station_codes(self):
        query = """
        SELECT station_code
        FROM station
        WHERE LENGTH(station_code) = 8
        """
        return pd.read_sql(query, self.engine)["station_code"].tolist()

    def fetch_station(self, code):
        headers = {"apikey": self.api_key}
        params = {"id_station": code, "format": "json"}

        for attempt in range(3):
            try:
                r = requests.get(self.BASE_URL, headers=headers, params=params, timeout=30)

                if r.status_code == 429:

                    time.sleep(5)
                    continue

                r.raise_for_status()
                data = r.json()

                if not data:
                    return pd.DataFrame()

                df = pd.DataFrame(data)
                df["station_code"] = code
                return df

            except Exception as e:
                self.logger.error(f"Error fetching {code}: {e}\n{traceback.format_exc()}")
                time.sleep(2)

        return pd.DataFrame()

    def extract(self):
        stations = self.fetch_station_codes()
        dfs = []

        max_workers = 2
        self.logger.info(f"Starting parallel fetch with {max_workers} threads")

        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            futures = {executor.submit(self.fetch_station, s): s for s in stations}

            for i, future in enumerate(as_completed(futures)):
                station = futures[future]
                try:
                    df = future.result()
                    if not df.empty:
                        dfs.append(df)

                    if i % 20 == 0:
                        self.logger.info(f"{i}/{len(stations)} stations processed")

                except Exception as e:
                    self.logger.error(f"Error for station {station}: {e}\n{traceback.format_exc()}")

        if dfs:
            result = pd.concat(dfs, ignore_index=True)
            self.logger.info(f"{len(result)} realtime rows extracted")
            return result

        return pd.DataFrame()
