import os
from urllib.parse import quote_plus

from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    "host": os.getenv("POSTGRES_HOST"),
    "port": os.getenv("POSTGRES_PORT"),
    "database": os.getenv("POSTGRES_DB"),
    "user": os.getenv("POSTGRES_USER"),
    "password": os.getenv("POSTGRES_PASSWORD"),
}


def get_connection():
    missing = [key for key, value in DB_CONFIG.items() if not value]
    if missing:
        raise ValueError(f"Missing database environment variables: {', '.join(missing)}")

    password = quote_plus(DB_CONFIG["password"]) if DB_CONFIG["password"] else ""
    user = DB_CONFIG["user"]
    host = DB_CONFIG["host"]
    database = DB_CONFIG["database"]

    return f"postgresql://{user}:{password}@{host}/{database}"
