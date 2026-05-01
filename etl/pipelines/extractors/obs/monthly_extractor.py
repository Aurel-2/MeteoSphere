import asyncio
import concurrent.futures

from config import paths
from pipelines.extractors.csv_concat import CsvConcat
from pipelines.extractors.resources_downloader_csv import ResourcesDownloaderCSV


# Gère l'extraction des données mensuelles : téléchargement et concaténation des fichiers CSV.
# À la différence du quotidien, les données mensuelles sont simplement concaténées car elles
# ne nécessitent pas de fusion complexe de paires de fichiers.
class MonthlyExtractor:
    def __init__(self, logger) -> None:
        self.logger = logger
        self.raw_dir = paths.RAW_DIR / "monthly"
        self.raw_dir.mkdir(parents=True, exist_ok=True)

        self.merged_path = paths.OBS_MONTHLY_MERGED

        self.downloader = ResourcesDownloaderCSV(
            resources_api_base_url=paths.API_RESOURCES_DATAGOUV,
            dataset_api_url=paths.API_MONTHLY,
            raw_data_dir=self.raw_dir,
            logger=self.logger,
        )

        self.concat = CsvConcat(input_dir=self.raw_dir, output_path=self.merged_path, logger=self.logger)

    # Effectue l'extraction asynchrone des données mensuelles.
    # Télécharge les derniers fichiers CSV mensuels depuis DataGouv.
    # Concatène tous les fichiers téléchargés vers un fichier Parquet (merged).
    async def extract_async(self):
        log_context = {"pipeline": "monthly_obs", "raw_dir": str(self.raw_dir), "merged_path": str(self.merged_path)}
        self.logger.info("Starting Monthly Extraction...", extra={**log_context, "step": "start"})
        try:
            self.logger.info("Downloading resources...", extra={**log_context, "step": "download"})
            await self.downloader.download_all_resources()

            self.logger.info("Concatenating CSV files into Parquet...", extra={**log_context, "step": "concat"})
            self.concat.process_to_single_parquet()

            self.logger.info("Monthly extraction completed successfully.", extra={**log_context, "step": "end"})
            return True
        except Exception as e:
            self.logger.error(f"Monthly extraction failed: {e}", extra={**log_context, "step": "failure"})
            raise

    # Point d'entrée synchrone pour lancer l'extraction asynchrone mensuelle.
    def extract(self):
        try:
            asyncio.get_running_loop()
            with concurrent.futures.ThreadPoolExecutor() as pool:
                future = pool.submit(asyncio.run, self.extract_async())
                return future.result()
        except RuntimeError:
            return asyncio.run(self.extract_async())