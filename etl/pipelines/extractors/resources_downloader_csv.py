import asyncio
import gzip
import io
from pathlib import Path

import httpx
import pandas as pd


class ResourcesDownloaderCSV:
    def __init__(self, resources_api_base_url, dataset_api_url, raw_data_dir: Path, logger):
        self.resources_api_base_url = resources_api_base_url
        self.dataset_api_url = dataset_api_url
        self.raw_data_dir = raw_data_dir
        self.raw_data_dir.mkdir(parents=True, exist_ok=True)

        self.failed_resource_ids = []
        self.max_concurrent_requests = 40
        self.request_timeout = 60
        self.logger = logger

    async def download_one_resource(self, client, semaphore, resource) -> Path | None:
        resource_id = resource["id"]
        title = resource.get("title", resource_id)
        log_context = {"resource_id": resource_id, "step": "resource_download"}

        if resource.get("format") != "csv.gz":
            self.logger.warning("Skipping non-csv.gz resource", extra=log_context)
            return None

        url = resource.get("url")
        if not url:
            self.logger.warning("No URL found for resource", extra=log_context)
            self.failed_resource_ids.append(resource_id)
            return None

        async with semaphore:
            try:
                chunks = []
                async with client.stream("GET", url) as response:
                    response.raise_for_status()
                    async for chunk in response.aiter_bytes(chunk_size=8192):
                        chunks.append(chunk)
                raw_bytes = b"".join(chunks)
                try:
                    raw_bytes = gzip.decompress(raw_bytes)
                except gzip.BadGzipFile:
                    pass

                out_path = self.raw_data_dir / f"{title}.csv"
                out_path.write_bytes(raw_bytes)

                df = pd.read_csv(io.BytesIO(raw_bytes), sep=";", low_memory=False)
                self.logger.info(
                    f"Resource downloaded successfully. Title: {title}",
                    extra={**log_context, "rows": len(df), "columns": list(df.columns)},
                )
                del df

                return out_path

            except Exception as e:
                self.logger.error(f"Error downloading resource: {e}",
                                  extra={**log_context, "error": str(e), "url": url})
                self.failed_resource_ids.append(resource_id)
                return None

    async def download_all_resources(self) -> None:
        self.logger.info("Starting download of all resources", extra={"step": "batch_start"})
        try:
            async with httpx.AsyncClient(timeout=self.request_timeout) as client:
                response = await client.get(self.dataset_api_url)
                response.raise_for_status()
                resources = response.json().get("resources", [])

                semaphore = asyncio.Semaphore(self.max_concurrent_requests)
                tasks = [self.download_one_resource(client, semaphore, r) for r in resources]

                self.logger.info(f"Total resources to download: {len(tasks)}", extra={"total_resources": len(tasks)})
                await asyncio.gather(*tasks)

            if self.failed_resource_ids:
                self.logger.warning(
                    f"Download finished with failures: {self.failed_resource_ids}",
                    extra={"failed_count": len(self.failed_resource_ids), "failed_ids": self.failed_resource_ids},
                )
            else:
                self.logger.info("Download finished successfully", extra={"status": "all_success"})

        except Exception as e:
            self.logger.error("Critical failure in downloader", extra={"error": str(e)})
            raise