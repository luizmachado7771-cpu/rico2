from sqlalchemy import Table, Column, Integer, String
from app.database import metadata

users = Table(
    "users",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("login", String(50), unique=True, index=True, nullable=False),
    Column("hashed_password", String(128), nullable=False),
)
