import json
import pandas as pd


def boolean_to_numeric(dataframe: pd.DataFrame) -> None:
    bool_cols = dataframe.select_dtypes(include=["bool"]).columns
    for col in bool_cols:
        dataframe[col] = dataframe[col].astype(int)
    obj_cols = dataframe.select_dtypes(include=["object"]).columns
    for col in obj_cols:
        converted = pd.to_numeric(dataframe[col], errors="coerce")
        if not converted.isna().all():
            dataframe[col] = converted


def save_json(json_path, object_file, failed_files, resource_id, logger=None):
    log_context = {"resource_id": resource_id, "json_path": str(json_path), "step": "file_io"}
    try:
        if object_file:
            json_path.parent.mkdir(parents=True, exist_ok=True)
            with open(json_path, "w", encoding="utf-8") as f:
                json.dump(object_file, f, ensure_ascii=False, indent=2)
        else:
            failed_files.append(resource_id)
            if logger:
                logger.warning("Resource empty, nothing to save", extra=log_context)

    except Exception as e:
        failed_files.append(resource_id)
        if logger:
            logger.error("IO Error saving JSON", extra={**log_context, "error": str(e)})


def get_department_code(station_id: int) -> str:
    station_str = str(station_id)
    if station_str.startswith(("97", "98")):
        return station_str[:3]
    return station_str[:2]


def parse_station_data(station_id: int, raw_data: dict) -> dict:
    position = raw_data.get("positions", [{}])[0]
    return {
        "station_code": raw_data.get("id"),
        "name": raw_data.get("nom"),
        "alias": raw_data.get("lieuDit"),
        "longitude": position.get("longitude"),
        "latitude": position.get("latitude"),
        "altitude": position.get("altitude"),
        "start_date": raw_data.get("dateDebut"),
        "end_date": raw_data.get("dateFin"),
        "dept_code": get_department_code(station_id),
    }
