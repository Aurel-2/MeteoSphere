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
    password = quote_plus(DB_CONFIG["password"]) if DB_CONFIG["password"] else ""
    user = DB_CONFIG["user"]
    host = DB_CONFIG["host"]
    database = DB_CONFIG["database"]

    return f"postgresql://{user}:{password}@{host}/{database}"
