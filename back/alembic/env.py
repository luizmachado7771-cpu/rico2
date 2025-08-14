from logging.config import fileConfig
from sqlalchemy import engine_from_config, pool
from alembic import context
from dotenv import load_dotenv
import os

# Carrega variáveis de ambiente
load_dotenv()

# Importa o metadata do seu app
from app.database import metadata

config = context.config

# Pega a URL do banco da variável de ambiente
DATABASE_URL = os.getenv("DATABASE_URL")

def run_migrations_online():
    connectable = engine_from_config(
        {"sqlalchemy.url": DATABASE_URL},
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=metadata,
            compare_type=True  # opcional, detecta mudanças em tipos de colunas
        )
        with context.begin_transaction():
            context.run_migrations()

if context.is_offline_mode():
    # Você pode configurar o modo offline se quiser gerar scripts SQL
    pass
else:
    run_migrations_online()
