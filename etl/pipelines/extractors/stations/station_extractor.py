import json
import time
from time import sleep

import pandas as pd
import requests
from dotenv import load_dotenv

from config import paths
from pipelines.utils.misc import parse_station_data

load_dotenv()


# Extrait les métadonnées des stations météorologiques via l'API de Météo-France.
# Ce processus est complexe car il nécessite une gestion rigoureuse du rate-limiting (0.65s entre requêtes)
# et une stratégie de retry pour ne pas être banni par l'API lors de la récupération massive.
class StationExtractor:
    def __init__(self, logger) -> None:
        self.logger = logger
        self.api_key = paths.API_KEY
        self.station_list_api_url = paths.API_GROUND_LIST
        self.station_info_api_url = paths.API_GROUND_INFO

        self.raw_dir = paths.RAW_DIR / "stations"
        self.raw_dir.mkdir(parents=True, exist_ok=True)

        self.station_id_json_path = self.raw_dir / "station_id.json"
        self.station_info_parquet_path = paths.STATION_MERGED

        self.rate_limit_seconds = 0.65
        self.headers = {"accept": "*/*", "apikey": self.api_key}

        self.department_codes = [
            1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
            11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
            21, 22, 23, 24, 25, 26, 27, 28, 29, 30,
            31, 32, 33, 34, 35, 36, 37, 38, 39, 40,
            41, 42, 43, 44, 45, 46, 47, 48, 49, 50,
            51, 52, 53, 54, 55, 56, 57, 58, 59, 60,
            61, 62, 63, 64, 65, 66, 67, 68, 69, 70,
            71, 72, 73, 74, 75, 76, 77, 78, 79, 80,
            81, 82, 83, 84, 85, 86, 87, 88, 89, 90,
            91, 92, 93, 94, 95, 99, 971, 972, 973,
            974, 975, 984, 985, 986, 987, 988
        ]

    # Effectue une requête HTTP GET avec une stratégie de retry exponentielle (backoff).
    # En cas d'erreur 429 (Too Many Requests), le délai d'attente double à chaque tentative
    # pour respecter les contraintes de charge du serveur API.
    def make_request_with_retry(self, url: str, max_retries: int = 10) -> dict:
        backoff = 1

        for attempt in range(1, max_retries + 1):
            log_context = {"url": url, "attempt": attempt, "max_retries": max_retries}
            try:
                response = requests.get(url, headers=self.headers)
                log_context["status_code"] = response.status_code
                if response.status_code == 429:
                    self.logger.warning(f"Rate limit hit (429). Backing off {backoff}s", extra=log_context)
                    time.sleep(backoff)
                    backoff *= 2
                    continue

                response.raise_for_status()
                return response.json()

            except requests.RequestException as e:
                log_context["error"] = str(e)
                self.logger.warning("Request failed", extra=log_context)
                time.sleep(backoff)
                backoff *= 2
        raise Exception(f"Failed to fetch {url} after {max_retries} retries.")

    # Récupère la liste exhaustive des identifiants de stations.
    # Itère sur chaque code de département pour interroger l'API de liste et stocke le résultat
    # final dans un fichier JSON index (station_id.json).
    def fetch_station_ids(self) -> list[int]:
        self.logger.info("Fetching station IDs for all departments...")
        all_station_ids = []
        for dept_code in self.department_codes:
            url = f"{self.station_list_api_url}?id-departement={dept_code}"
            try:
                data = self.make_request_with_retry(url)
                dept_station_ids = [s["id"] for s in data]
                all_station_ids.extend(dept_station_ids)
                self.logger.info(f"Dept {dept_code} fetched", extra={"dept_code": dept_code, "stations_count": len(dept_station_ids)})
                sleep(self.rate_limit_seconds)

            except Exception as e:
                self.logger.error(f"Error fetching IDs for Dept {dept_code}", extra={"dept_code": dept_code, "error": str(e)})


        with open(self.station_id_json_path, "w", encoding="utf-8") as f:
            json.dump(all_station_ids, f, ensure_ascii=False, indent=2)

        self.logger.info("Station IDs saved", extra={"total_ids": len(all_station_ids)})
        return all_station_ids

    # Récupère les informations détaillées (nom, position, dates d'activité) pour chaque station.
    # Les données sont parsées via 'parse_station_data' puis sauvegardées dans un fichier
    # Parquet fusionné (STATION_MERGED).
    def fetch_station_details(self):
        station_details_list = []
        if not self.station_id_json_path.exists():
            self.logger.warning("Station index file not found. Fetching IDs first...")
            station_ids = self.fetch_station_ids()
        else:
            with open(self.station_id_json_path, "r", encoding="utf-8") as f:
                station_ids = json.load(f)
            self.logger.info("Loaded station IDs from index", extra={"count": len(station_ids)})
        self.logger.info("Starting download of station details...")

        for station_id in station_ids:
            url = f"{self.station_info_api_url}?id-station={station_id}"
            try:
                data = self.make_request_with_retry(url)
                if data:
                    station_data = parse_station_data(station_id, data[0])
                    station_details_list.append(station_data)
                sleep(self.rate_limit_seconds)
            except Exception as e:
                self.logger.warning(f"Skipping station {station_id}",
                    extra={"station_id": station_id, "error": str(e)}
                )

        self.station_info_parquet_path.parent.mkdir(parents=True, exist_ok=True)
        df = pd.DataFrame(station_details_list)
        df.to_parquet(self.station_info_parquet_path, index=False)
        self.logger.info("Station details extraction complete", extra={"count": len(df)})

    # Point d'entrée principal coordonnant la récupération des identifiants puis des détails des stations.
    def extract(self):
        self.logger.info("Starting station extraction process...", extra={"step": "extraction_start"})
        if not self.station_id_json_path.exists():
            self.fetch_station_ids()
        if not self.station_info_parquet_path.exists():
            self.fetch_station_details()

        self.logger.info("Station extraction finished successfully.", extra={"step": "extraction_end"})
