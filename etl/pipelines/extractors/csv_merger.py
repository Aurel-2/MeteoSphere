import re
from collections import defaultdict
from pathlib import Path

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

PATTERN = re.compile(r"^(.+?)_(RR-T-Vent|autres-parametres)\.csv$", re.IGNORECASE)
MERGE_KEYS = ["NUM_POSTE", "AAAAMMJJ"]


class CsvMerger:
    def __init__(self, input_dir: Path, output_path: Path, logger):
        self.input_dir = Path(input_dir)
        self.output_path = Path(output_path)
        self.logger = logger

    def safe_read_csv(self, path: Path | None) -> pd.DataFrame:
        if path is None or not path.exists():
            return pd.DataFrame()
        try:
            df = pd.read_csv(path, sep=";", low_memory=False)
            return df if not df.empty else pd.DataFrame()
        except Exception as e:
            self.logger.error(f"Error reading {path.name}: {e}")
            return pd.DataFrame()

    @staticmethod
    def sanitize_dataframe(df: pd.DataFrame) -> pd.DataFrame:
        for col in MERGE_KEYS:
            if col in df.columns:
                df[col] = df[col].astype(str).str.strip().replace(["nan", "None", "NAT"], "")
        for col in df.columns:
            if col not in MERGE_KEYS and df[col].dtype == "object":
                df[col] = pd.to_numeric(df[col], errors="coerce")
        df = df.convert_dtypes()
        for col in df.columns:
            if col not in MERGE_KEYS and pd.api.types.is_integer_dtype(df[col]):
                df[col] = df[col].astype("float64")
        return df

    def merge_pair(self, df_a: pd.DataFrame, df_b: pd.DataFrame) -> pd.DataFrame:
        for df in [df_a, df_b]:
            for k in MERGE_KEYS:
                if k in df.columns:
                    df[k] = df[k].astype(str)
        common_keys = [c for c in MERGE_KEYS if c in df_a.columns and c in df_b.columns]
        merged = pd.merge(df_a, df_b, on=common_keys, how="outer", suffixes=("", "_drop"))
        return merged.loc[:, ~merged.columns.str.endswith("_drop")]

    def df_to_table(self, df: pd.DataFrame, schema: pa.Schema | None) -> tuple[pa.Table, pa.Schema]:
        df = self.sanitize_dataframe(df)
        table = pa.Table.from_pandas(df, preserve_index=False)
        del df

        if schema is None:
            schema = table.schema
        else:
            for field in schema:
                if field.name not in table.schema.names:
                    table = table.append_column(field, pa.array([None] * len(table), type=field.type))

            new_fields = []
            for field in schema:
                if (
                        field.name in table.schema.names
                        and pa.types.is_integer(field.type)
                        and pa.types.is_floating(table.schema.field(field.name).type)
                ):
                    new_fields.append(pa.field(field.name, pa.float64()))
                else:
                    new_fields.append(field)
            schema = pa.schema(new_fields)

            table = table.select([f.name for f in schema]).cast(schema)

        return table, schema

    def process_to_single_parquet(self) -> None:
        self.logger.info(f"Starting global merge from {self.input_dir}")
        all_files = list(self.input_dir.glob("*.csv"))
        pairs: dict[str, dict] = defaultdict(dict)
        orphans = []

        for f in all_files:
            match = PATTERN.match(f.name)
            if match:
                pairs[match.group(1)][match.group(2)] = f
            else:
                orphans.append(f)

        self.output_path.parent.mkdir(parents=True, exist_ok=True)
        writer = None
        unified_schema = None
        total_rows = 0

        try:
            for base, group in pairs.items():
                df_a = self.safe_read_csv(group.get("RR-T-Vent"))
                df_b = self.safe_read_csv(group.get("autres-parametres"))

                if df_a.empty and df_b.empty:
                    continue

                df = self.merge_pair(df_a, df_b) if not df_a.empty and not df_b.empty \
                    else (df_a if not df_a.empty else df_b)
                del df_a, df_b

                try:
                    table, unified_schema = self.df_to_table(df, unified_schema)
                    del df
                    if writer is None:
                        writer = pq.ParquetWriter(self.output_path, unified_schema)
                    writer.write_table(table)
                    total_rows += len(table)
                    del table
                except Exception as e:
                    self.logger.error(f"Failed to write pair {base}: {e}")

            for f in orphans:
                df = self.safe_read_csv(f)
                if df.empty:
                    continue
                try:
                    table, unified_schema = self.df_to_table(df, unified_schema)
                    del df
                    if writer is None:
                        writer = pq.ParquetWriter(self.output_path, unified_schema)
                    writer.write_table(table)
                    total_rows += len(table)
                    del table
                except Exception as e:
                    self.logger.error(f"Failed to write orphan {f.name}: {e}")

        finally:
            if writer:
                writer.close()

        if total_rows == 0:
            self.logger.error("No data written to parquet.")
            return

        self.logger.info(
            f"Success: {total_rows} rows merged into {self.output_path}",
            extra={"total_rows": total_rows, "pairs": len(pairs), "orphans": len(orphans)},
        )