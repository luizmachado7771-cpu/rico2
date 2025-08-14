from sqlalchemy import (
    create_engine, Table, Column, Integer, String, ForeignKey, MetaData, select, Boolean, inspect, text
)
from sqlalchemy.exc import IntegrityError
import bcrypt
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError("DATABASE_URL não está definido. Verifique seu .env")

engine = create_engine(DATABASE_URL)
metadata = MetaData()

# Tabela roles
roles = Table(
    "roles", metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(50), unique=True, nullable=False),
)

# Tabela users
users = Table(
    "users", metadata,
    Column("id", Integer, primary_key=True),
    Column("login", String(50), unique=True, index=True, nullable=False),
    Column("hashed_password", String(128), nullable=False),
    Column("role_id", Integer, ForeignKey("roles.id"), nullable=False, default=1),
    Column("max_sessions", Integer, nullable=False, default=1),
    Column("max_campaigns", Integer, nullable=False, default=1),
    Column("creditos", Integer, nullable=False, default=0),  # coluna de créditos
)

# Tabelas campanhas e sessões (exemplo)
campaigns = Table(
    "campaigns", metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(100), nullable=False),
    Column("owner_user_id", Integer, ForeignKey("users.id"), nullable=False),
)

sessions = Table(
    "sessions", metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(100), nullable=False),
    Column("owner_user_id", Integer, ForeignKey("users.id"), nullable=False),
    Column("active", Boolean, default=True),
)

def criar_tabelas():
    metadata.create_all(engine)
    print("Tabelas criadas ou já existiam.")

def criar_roles_padrao():
    with engine.begin() as conn:
        result = conn.execute(select(roles)).fetchall()
        if len(result) == 0:
            conn.execute(roles.insert(), [{"name": "user"}, {"name": "admin"}])
            print("Roles padrão criadas: user, admin")
        else:
            print("Roles já existentes")

def garantir_coluna_creditos():
    inspector = inspect(engine)
    colunas = [c['name'] for c in inspector.get_columns('users')]
    if 'creditos' not in colunas:
        with engine.begin() as conn:
            conn.execute(text('ALTER TABLE users ADD COLUMN creditos INTEGER DEFAULT 0 NOT NULL'))
            print("Coluna 'creditos' adicionada na tabela users.")

def criar_usuario(login: str, senha: str, role_name: str = "user", max_sessions=1, max_campaigns=1, creditos_iniciais=0):
    senha_hashed = bcrypt.hashpw(senha.encode(), bcrypt.gensalt()).decode()
    with engine.begin() as conn:
        query = select(roles.c.id).where(roles.c.name == role_name)
        role = conn.execute(query).fetchone()
        if not role:
            print(f"Role '{role_name}' não existe.")
            return
        try:
            conn.execute(users.insert().values(
                login=login,
                hashed_password=senha_hashed,
                role_id=role.id,
                max_sessions=max_sessions,
                max_campaigns=max_campaigns,
                creditos=creditos_iniciais
            ))
            print(f"Usuário '{login}' criado com role '{role_name}', max_sessions={max_sessions}, max_campaigns={max_campaigns}, créditos={creditos_iniciais}.")
        except IntegrityError:
            print(f"Erro: Usuário '{login}' já existe.")

def modificar_usuario(login: str, nova_senha: str = None, novos_creditos: int = None):
    with engine.begin() as conn:
        query = select(users.c.id).where(users.c.login == login)
        user = conn.execute(query).fetchone()
        if not user:
            print(f"Usuário '{login}' não encontrado.")
            return

        if nova_senha:
            senha_hashed = bcrypt.hashpw(nova_senha.encode(), bcrypt.gensalt()).decode()
            conn.execute(users.update().where(users.c.id == user.id).values(hashed_password=senha_hashed))
            print(f"Senha de '{login}' atualizada.")

        if novos_creditos is not None:
            conn.execute(users.update().where(users.c.id == user.id).values(creditos=novos_creditos))
            print(f"Créditos de '{login}' atualizados para {novos_creditos}.")

def main():
    criar_tabelas()
    criar_roles_padrao()
    garantir_coluna_creditos()  # garante que a coluna existe antes de qualquer operação

    while True:
        print("\n1 - Criar usuário/admin")
        print("2 - Modificar usuário existente")
        escolha = input("Escolha uma opção (1/2): ").strip()
        
        if escolha == "1":
            login = input("Login: ").strip()
            senha = input("Senha: ").strip()
            role = input("Role ('user' ou 'admin'): ").strip().lower()
            if role not in ("user", "admin"):
                print("Role inválida. Usando 'user' como padrão.")
                role = "user"
            try:
                max_sess = int(input("Máximo de sessões permitidas (padrão 1): ") or 1)
                max_camp = int(input("Máximo de campanhas permitidas (padrão 1): ") or 1)
                cred = int(input("Créditos iniciais (padrão 0): ") or 0)
            except ValueError:
                print("Entrada inválida, usando valores padrão.")
                max_sess, max_camp, cred = 1, 1, 0
            criar_usuario(login, senha, role, max_sess, max_camp, cred)
        
        elif escolha == "2":
            login = input("Login do usuário a modificar: ").strip()
            nova_senha = input("Nova senha (enter para manter atual): ").strip() or None
            try:
                novos_creditos = input("Novos créditos (enter para manter atual): ").strip()
                novos_creditos = int(novos_creditos) if novos_creditos else None
            except ValueError:
                print("Créditos inválidos, mantendo atuais.")
                novos_creditos = None
            modificar_usuario(login, nova_senha, novos_creditos)
        
        cont = input("Deseja continuar? (s/n): ").strip().lower()
        if cont != "s":
            break

if __name__ == "__main__":
    main()
