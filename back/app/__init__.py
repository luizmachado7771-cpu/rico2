import os
from sqlalchemy import create_engine, MetaData, Table, Column, Integer, String
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
metadata = MetaData()

# Define a tabela filtros_campanhas sem ForeignKey
filtros_campanhas = Table(
    "filtros_campanhas",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("user_id", Integer, nullable=False),  # sem ForeignKey
    Column("nome_campanha", String(255), nullable=False),
    Column("filtros", String, nullable=False),
    Column("created_at", String(30), nullable=False),
)

# Cria a tabela no banco
metadata.create_all(engine)

print("Tabela 'filtros_campanhas' criada com sucesso!")
