from databases import Database
from sqlalchemy import create_engine, MetaData, Table, Column, Integer, String

# Database connection URL (using SQLite for simplicity)
DATABASE_URL = "sqlite:///./users.db"

# Initialize database
database = Database(DATABASE_URL)

# Define SQLAlchemy metadata and table
metadata = MetaData()

users = Table(
    "users",
    metadata,
    Column("id", Integer, primary_key=True, index=True),
    Column("username", String, unique=True, index=True),
    Column("hashed_password", String),
    Column("full_name", String, nullable=True),
    Column("email", String, unique=True, nullable=True),
)

# Create database engine
engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}
)

# Create the table in the database if it doesn't exist
metadata.create_all(engine)

async def connect_db():
    await database.connect()

async def disconnect_db():
    await database.disconnect() 