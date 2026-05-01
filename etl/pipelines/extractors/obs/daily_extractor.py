import asyncio
import concurrent.futures

from config import paths
from pipelines.extractors.csv_merger import CsvMerger
from pipelines.extractors.resources_downloader_csv import ResourcesDownloaderCSV


# Gère l'extraction des données quotidiennes : téléchargement depuis l'API et fusion des fichiers CSV.
# L'extracteur utilise des ressources asynchrones pour accélérer les téléchargements multiples
# et procède à un regroupement des CSV quotidiens vers un format Parquet intermédiaire (merged).
class DailyExtractor:
    def __init__(self, logger) -> None:
        self.logger = logger
        self.raw_dir = paths.RAW_DIR / "daily"
        self.raw_dir.mkdir(parents=True, exist_ok=True)

        self.merged_path = paths.OBS_DAILY_MERGED

        self.downloader = ResourcesDownloaderCSV(
            resources_api_base_url=paths.API_RESOURCES_DATAGOUV,
            dataset_api_url=paths.API_DAILY,
            raw_data_dir=self.raw_dir,
            logger=self.logger,
        )

        self.merger = CsvMerger(input_dir=self.raw_dir, output_path=self.merged_path, logger=self.logger)

    # Effectue l'extraction de manière asynchrone (téléchargement et fusion).
    # Parcourt les métadonnées DataGouv pour identifier les nouveaux fichiers CSV.
    # Télécharge les ressources manquantes en local (raw_dir).
    # Fusionne les paires de CSV (températures/vents/precip + présence des autres phénomènes) en un fichier Parquet.
    async def extract_async(self):
        log_context = {"pipeline": "daily_obs", "raw_dir": str(self.raw_dir), "merged_path": str(self.merged_path)}
        self.logger.info("Starting Daily Extraction...", extra={**log_context, "step": "start"})
        try:
            self.logger.info("Downloading resources...", extra={**log_context, "step": "download"})
            await self.downloader.download_all_resources()

            self.logger.info("Merging CSV pairs into Parquet...", extra={**log_context, "step": "merge"})
            self.merger.process_to_single_parquet()

            self.logger.info("Daily extraction completed successfully.", extra={**log_context, "step": "end"})
            return True

        except Exception as e:
            self.logger.error(f"Daily extraction failed: {e}", extra={**log_context, "step": "failure"})
            raise

    # Point d'entrée synchrone lançant l'extraction asynchrone dans une boucle d'événements.
    def extract(self):
        try:
            asyncio.get_running_loop()
            with concurrent.futures.ThreadPoolExecutor() as pool:
                future = pool.submit(asyncio.run, self.extract_async())
                return future.result()
        except RuntimeError:
            return asyncio.run(self.extract_async())