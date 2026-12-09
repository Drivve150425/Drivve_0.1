"""
DRIVVE API Configuration
"""
import os
from dotenv import load_dotenv
load_dotenv()
BASE_URL = os.getenv("BASE_URLS")
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")

class Settings:
    # API Settings
    API_TITLE = "DRIVVE API"
    API_VERSION = "2.0.1"
    API_DESCRIPTION = "DRIVVE Carpooling Application API"
    
    # Server Settings
    HOST = "0.0.0.0"  # Network accessible
    PORT = 8000
    DEBUG = True  # Set to False in production
    
    # Database Settings
    POSTGRES_USER = os.getenv("POSTGRES_USER")
    POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD")
    POSTGRES_SERVER = os.getenv("POSTGRES_SERVER")
    POSTGRES_PORT = os.getenv("POSTGRES_PORT", "5432")
    POSTGRES_DB = os.getenv("POSTGRES_DB")
    
    # CORS Settings
    ALLOWED_ORIGINS = [
        "*",  # Allow all for development
        "http://localhost:19000",
        f"{BASE_URL}:19000" if BASE_URL else "http://localhost:19000",
        "exp://192.168.1.2:19000"
    ]

settings = Settings()
