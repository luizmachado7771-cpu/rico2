import os
from fastapi import FastAPI, HTTPException, Response, Cookie, Depends, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from databases import Database
from sqlalchemy import (
    Table, Column, Integer, String, ForeignKey, MetaData, create_engine, select, update, JSON
)
from dotenv import load_dotenv
from jose import jwt, JWTError
from datetime import datetime, timedelta
import bcrypt
import httpx
from typing import List, Optional
import json

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "changeme")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 30))
DATABASE_URL = os.getenv("DATABASE_URL")
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")  # development ou production

engine = create_engine(DATABASE_URL)
metadata = MetaData()

# =================== Tabelas =================== #
roles = Table(
    "roles", metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(50), unique=True, nullable=False),
)

users = Table(
    "users", metadata,
    Column("id", Integer, primary_key=True),
    Column("login", String(50), unique=True, index=True, nullable=False),
    Column("hashed_password", String(128), nullable=False),
    Column("role_id", Integer, ForeignKey("roles.id"), nullable=False),
    Column("max_sessions", Integer, nullable=False, default=1),
    Column("max_campaigns", Integer, nullable=False, default=1),
    Column("creditos", Integer, nullable=False, default=0),
)

sessions = Table(
    "sessions", metadata,
    Column("id", Integer, primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id"), nullable=False),
    Column("name", String(100), nullable=False),
    Column("created_at", String(30), nullable=False),
)

campaigns = Table(
    "campaigns", metadata,
    Column("id", Integer, primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id"), nullable=False),
    Column("name", String(100), nullable=False),
    Column("filepath", String(255), nullable=False),
    Column("created_at", String(30), nullable=False),
)

# Nova tabela para filtros de campanhas
filtros_campanhas = Table(
    "filtros_campanhas", metadata,
    Column("id", Integer, primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id"), nullable=False),
    Column("nome_campanha", String(255), nullable=False),
    Column("filtros", JSON, nullable=False),
    Column("created_at", String(30), nullable=False),
)

with engine.connect() as conn:
    metadata.create_all(conn)

database = Database(DATABASE_URL)

app = FastAPI()

origins = ["http://localhost:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =================== Models =================== #
class LoginData(BaseModel):
    username: str
    password: str

class CreateSessionData(BaseModel):
    name: str

class CreateCampaignData(BaseModel):
    name: str
    filepath: str

class SendMessageData(BaseModel):
    session_id: str
    number: str
    message: str

class FiltrosCampanhaData(BaseModel):
    nomeCampanha: str
    cartaoRMC: bool
    bancosRMCSelecionados: list
    cartaoRCC: bool
    bancosRCCSelecionados: list
    formaPagamento: str
    margemMin: str
    margemMax: str
    idadeMin: str
    idadeMax: str
    emprestimosMin: str
    emprestimosMax: str
    bancosPagamento: str
    bancosPagamentoSelecionados: list
    bancosContratados: str
    bancosContratadosSelecionados: list
    especieConsiderar: str
    especieDesconsiderar: str
    ufConsiderar: str
    ufDesconsiderar: str

# =================== Helpers =================== #
def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode(), hashed_password.encode())

async def get_current_user(access_token: str = Cookie(None)):
    if not access_token:
        raise HTTPException(status_code=401, detail="Usuário não autenticado")
    try:
        payload = jwt.decode(access_token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        role: str = payload.get("role")
        user_id: int = payload.get("user_id")
        if username is None or role is None or user_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
        return {"username": username, "role": role, "user_id": user_id}
    except JWTError:
        raise HTTPException(status_code=401, detail="Token inválido")

async def admin_required(current_user=Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Permissão negada, apenas administradores")
    return current_user

# =================== Baileys Client =================== #
BAILEYS_API_URL = "http://localhost:4000"

class BaileysClient:
    def __init__(self, base_url=BAILEYS_API_URL):
        self.base_url = base_url
        self.client = httpx.AsyncClient(base_url=base_url, timeout=15)

    async def list_sessions(self):
        r = await self.client.get("/sessions")
        r.raise_for_status()
        return r.json()

    async def get_qr_code(self, session_id: str):
        r = await self.client.get(f"/qr-code/{session_id}")
        r.raise_for_status()
        return r.json()

    async def get_pairing_code(self, session_id: str):
        r = await self.client.get(f"/pairing-code/{session_id}")
        r.raise_for_status()
        return r.json()

    async def disconnect_session(self, session_id: str):
        r = await self.client.post("/disconnect", json={"sessionId": session_id})
        r.raise_for_status()
        return r.json()

    async def remove_session(self, session_id: str):
        r = await self.client.post("/remove-session", json={"sessionId": session_id})
        r.raise_for_status()
        return r.json()

    async def send_message(self, session_id: str, number: str, message: str):
        r = await self.client.post("/send-message", json={"sessionId": session_id, "number": number, "message": message})
        r.raise_for_status()
        return r.json()

baileys_client = BaileysClient()

wa_router = APIRouter(prefix="/api/wa", tags=["WhatsApp"])

@wa_router.get("/sessions")
async def get_wa_sessions(current_user=Depends(get_current_user)):
    all_sessions = await baileys_client.list_sessions()
    return all_sessions

@wa_router.get("/qr-code/{session_id}")
async def get_qr(session_id: str, current_user=Depends(get_current_user)):
    qr = await baileys_client.get_qr_code(session_id)
    return qr

@wa_router.get("/pairing-code/{session_id}")
async def get_code(session_id: str, current_user=Depends(get_current_user)):
    code = await baileys_client.get_pairing_code(session_id)
    return code

@wa_router.post("/disconnect")
async def disconnect(session_id: str, current_user=Depends(get_current_user)):
    result = await baileys_client.disconnect_session(session_id)
    return result

@wa_router.post("/remove-session")
async def remove(session_id: str, current_user=Depends(get_current_user)):
    result = await baileys_client.remove_session(session_id)
    return result

@wa_router.post("/send-message")
async def send_message(data: SendMessageData, current_user=Depends(get_current_user)):
    result = await baileys_client.send_message(data.session_id, data.number, data.message)
    return result

app.include_router(wa_router)

# =================== Eventos =================== #
@app.on_event("startup")
async def startup():
    await database.connect()

@app.on_event("shutdown")
async def shutdown():
    await database.disconnect()

# =================== Login/Logout =================== #
@app.post("/api/login")
async def login(data: LoginData, response: Response):
    j = users.join(roles, users.c.role_id == roles.c.id)
    query = select(
        users.c.id, users.c.login, users.c.hashed_password, users.c.creditos, roles.c.name.label("role_name")
    ).select_from(j).where(users.c.login == data.username)
    user = await database.fetch_one(query)

    if not user or not await verify_password(data.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Usuário ou senha inválidos")

    access_token = create_access_token({
        "sub": user["login"],
        "role": user["role_name"],
        "user_id": user["id"]
    })

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        expires=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        samesite="lax",
        secure=(ENVIRONMENT == "production"),
        path="/",
    )
    return {
        "message": "Login efetuado com sucesso",
        "role": user["role_name"],
        "user_id": user["id"],
        "creditos": user["creditos"]
    }

@app.post("/api/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    return {"message": "Logout realizado com sucesso"}

@app.get("/api/painel")
async def painel(current_user=Depends(get_current_user)):
    query_user = select(
        users.c.max_sessions,
        users.c.max_campaigns,
        users.c.creditos
    ).where(users.c.id == current_user["user_id"])
    user = await database.fetch_one(query_user)

    return {
        "username": current_user["username"],
        "role": current_user["role"],
        "user_id": current_user["user_id"],
        "max_sessions": user["max_sessions"],
        "max_campaigns": user["max_campaigns"],
        "creditos": user["creditos"]
    }

@app.get("/api/check-auth")
async def check_auth(current_user=Depends(get_current_user)):
    query_user = select(
        users.c.max_sessions,
        users.c.max_campaigns,
        users.c.creditos
    ).where(users.c.id == current_user["user_id"])
    user = await database.fetch_one(query_user)

    return {
        "username": current_user["username"],
        "role": current_user["role"],
        "user_id": current_user["user_id"],
        "max_sessions": user["max_sessions"],
        "max_campaigns": user["max_campaigns"],
        "creditos": user["creditos"]
    }

@app.post("/api/descontar-credito-por-user/{user_id}")
async def descontar_credito_por_user(user_id: int):
    query_user = select(users.c.creditos).where(users.c.id == user_id)
    user = await database.fetch_one(query_user)

    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    if user["creditos"] < 1:
        raise HTTPException(status_code=400, detail="Créditos insuficientes")

    query_update = users.update().where(users.c.id == user_id).values(
        creditos=user["creditos"] - 1
    )
    await database.execute(query_update)

    return {
        "message": "1 crédito descontado",
        "creditos_restantes": user["creditos"] - 1
    }

# =================== Sessões =================== #
@app.post("/api/sessions")
async def create_session(data: CreateSessionData, current_user=Depends(get_current_user)):
    query_count = select(sessions).where(sessions.c.user_id == current_user["user_id"])
    current_sessions = await database.fetch_all(query_count)

    query_user = select(users.c.max_sessions).where(users.c.id == current_user["user_id"])
    user = await database.fetch_one(query_user)

    if user is None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    if len(current_sessions) >= user["max_sessions"]:
        raise HTTPException(status_code=403, detail="Limite de sessões atingido")

    ins = sessions.insert().values(
        user_id=current_user["user_id"],
        name=data.name,
        created_at=datetime.utcnow().isoformat(),
    )
    session_id = await database.execute(ins)
    return {"message": "Sessão criada com sucesso", "session_id": session_id}

@app.get("/api/sessions")
async def list_sessions(current_user=Depends(get_current_user)):
    query = select(sessions).where(sessions.c.user_id == current_user["user_id"])
    result = await database.fetch_all(query)
    return {
        "sessions": [
            {"id": s["id"], "name": s["name"], "created_at": s["created_at"]}
            for s in result
        ]
    }

# =================== Campanhas =================== #
@app.post("/api/campaigns")
async def create_campaign(data: CreateCampaignData, current_user=Depends(get_current_user)):
    query_count = select(campaigns).where(campaigns.c.user_id == current_user["user_id"])
    current_campaigns = await database.fetch_all(query_count)

    query_user = select(users.c.max_campaigns).where(users.c.id == current_user["user_id"])
    user = await database.fetch_one(query_user)

    if user is None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    if len(current_campaigns) >= user["max_campaigns"]:
        raise HTTPException(status_code=403, detail="Limite de campanhas atingido")

    ins = campaigns.insert().values(
        user_id=current_user["user_id"],
        name=data.name,
        filepath=data.filepath,
        created_at=datetime.utcnow().isoformat(),
    )
    campaign_id = await database.execute(ins)
    return {"message": "Campanha criada com sucesso", "campaign_id": campaign_id}

@app.get("/api/campaigns")
async def list_campaigns(current_user=Depends(get_current_user)):
    query = select(campaigns).where(campaigns.c.user_id == current_user["user_id"])
    result = await database.fetch_all(query)
    return {
        "campaigns": [
            {
                "id": c["id"],
                "name": c["name"],
                "filepath": c["filepath"],
                "created_at": c["created_at"],
            }
            for c in result
        ]
    }

# =================== Créditos =================== #
@app.get("/api/creditos")
async def consultar_creditos(current_user=Depends(get_current_user)):
    query_user = select(users.c.creditos).where(users.c.id == current_user["user_id"])
    user = await database.fetch_one(query_user)

    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")

    return {"creditos": user["creditos"]}

# =================== Filtros de Campanha =================== #
@app.post("/salvar_filtros_campanha")
async def salvar_filtros_campanha(filtros: FiltrosCampanhaData, current_user=Depends(get_current_user)):
    query = filtros_campanhas.insert().values(
        user_id=current_user["user_id"],
        nome_campanha=filtros.nomeCampanha,
        filtros=filtros.dict(),
        created_at=datetime.utcnow().isoformat()
    )
    await database.execute(query)
    return {"success": True, "message": "Filtros da campanha salvos com sucesso"}

@app.get("/api/users")
async def list_all_users(current_user=Depends(admin_required)):
    query = select(users.c.id, users.c.login)
    result = await database.fetch_all(query)
    return [
        {"user_id": u["id"], "name": u["login"]}
        for u in result
    ]

@app.get("/api/filtros-campanhas")
async def list_all_filtros_campanhas(current_user=Depends(admin_required)):
    query = select(filtros_campanhas)
    result = await database.fetch_all(query)
    return [
        {
            "id": f["id"],
            "user_id": f["user_id"],
            "nome_campanha": f["nome_campanha"],
            "filtros": f["filtros"],
            "created_at": f["created_at"]
        }
        for f in result
    ]
