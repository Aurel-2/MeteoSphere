from pathlib import Path

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq


class CsvConcat:
    def __init__(self, input_dir: Path, output_path: Path, logger):
        self.input_dir = Path(input_dir)
        self.output_path = Path(output_path)
        self.logger = logger

    def process_to_single_parquet(self) -> None:
        self.logger.info(f"Starting concat from {self.input_dir}")
        all_files = sorted(self.input_dir.glob("*.csv"))

        if not all_files:
            self.logger.error("No CSV files found, aborting.")
            return

        self.output_path.parent.mkdir(parents=True, exist_ok=True)

        writer = None
        unified_schema = None
        total_rows = 0

        try:
            for path in all_files:
                try:
                    df = pd.read_csv(path, sep=";", low_memory=False)
                    if df.empty:
                        continue

                    table = pa.Table.from_pandas(df, preserve_index=False)
                    del df

                    if unified_schema is None:
                        unified_schema = table.schema
                        writer = pq.ParquetWriter(self.output_path, unified_schema)

                    for field in unified_schema:
                        if field.name not in table.schema.names:
                            table = table.append_column(
                                field, pa.array([None] * len(table), type=field.type)
                            )
                    table = table.select([f.name for f in unified_schema]).cast(unified_schema)

                    writer.write_table(table)
                    total_rows += len(table)
                    del table

                except Exception as e:
                    self.logger.error(f"Failed to process {path.name}: {e}")

        finally:
            if writer:
                writer.close()

        self.logger.info("Concat parquet saved", extra={"path": str(self.output_path), "total_rows": total_rows, "sources": len(all_files)})
