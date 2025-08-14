from databases import Database
from sqlalchemy import create_engine, MetaData
from dotenv import load_dotenv
import os

# Carrega as variáveis do .env
load_dotenv()

# Pega a string de conexão do banco
DATABASE_URL = os.getenv("DATABASE_URL")

# Cria a conexão para o banco async
database = Database(DATABASE_URL)

# Metadata para o SQLAlchemy
metadata = MetaData()

# Cria o engine do SQLAlchemy para conexões síncronas
engine = create_engine(DATABASE_URL)
