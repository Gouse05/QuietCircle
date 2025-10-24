from sqlmodel import SQLModel, create_engine, Session
from sqlalchemy import Engine
import os
from pathlib import Path

# Database URL configuration
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./quietcircle.db")

# Create engine
engine: Engine = create_engine(
    DATABASE_URL,
    echo=os.getenv("DEBUG", "false").lower() == "true",
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)

def create_db_and_tables():
    """Create database tables"""
    SQLModel.metadata.create_all(engine)

def get_session():
    """Get database session"""
    with Session(engine) as session:
        yield session

def get_session_sync():
    """Get database session (synchronous)"""
    return Session(engine)
