import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv(override=False)

# Validate required environment variables
_required_db_vars = [
    "POSTGRES_USER",
    "POSTGRES_PASSWORD",
    "POSTGRES_SERVER",
    "POSTGRES_DB",
]

_missing_db_vars = [
    var for var in _required_db_vars
    if not os.getenv(var)
]

if _missing_db_vars:
    raise RuntimeError(
        f"Missing database environment variables: "
        f"{', '.join(_missing_db_vars)}"
    )

# Database configuration
POSTGRES_USER = os.environ["POSTGRES_USER"].strip()
POSTGRES_PASSWORD = os.environ["POSTGRES_PASSWORD"]
POSTGRES_SERVER = os.environ["POSTGRES_SERVER"].strip()
POSTGRES_PORT = int(os.getenv("POSTGRES_PORT", "6543"))
POSTGRES_DB = os.environ["POSTGRES_DB"].strip()

# Create secure database URL
DATABASE_URL = URL.create(
    drivername="postgresql+psycopg2",
    username=POSTGRES_USER,
    password=POSTGRES_PASSWORD,
    host=POSTGRES_SERVER,
    port=POSTGRES_PORT,
    database=POSTGRES_DB,
    query={"sslmode": "require"},
)

# Safe diagnostic logs (no password)
print(f"Database user: {POSTGRES_USER}")
print(f"Database server: {POSTGRES_SERVER}")
print(f"Database port: {POSTGRES_PORT}")
print(f"Database name: {POSTGRES_DB}")

# Create database engine
engine = create_engine(
    DATABASE_URL,
    echo=False,
    pool_pre_ping=True,
    pool_recycle=300,
    pool_size=5,
    max_overflow=5,
    pool_timeout=30,
    connect_args={
        "connect_timeout": 10
    },
)

# Create session
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

# Base class for models
Base = declarative_base()


# Database session dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()