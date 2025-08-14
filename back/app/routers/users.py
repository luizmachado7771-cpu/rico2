from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm, OAuth2PasswordBearer
from app.schemas import UserCreate, User, Token
from app.crud import create_user, authenticate_user, get_user_by_login
from app.auth import create_access_token, decode_access_token
from app.database import database
from typing import Optional

router = APIRouter()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

@router.post("/register", response_model=User)
async def register(user: UserCreate):
    db_user = await get_user_by_login(user.login)
    if db_user:
        raise HTTPException(status_code=400, detail="Login já existe")
    created_user = await create_user(user.login, user.password)
    return created_user

@router.post("/token", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(status_code=400, detail="Login ou senha incorretos")
    access_token = create_access_token(data={"sub": user["login"]})
    return {"access_token": access_token, "token_type": "bearer"}

async def get_current_user(token: str = Depends(oauth2_scheme)):
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Token inválido")
    login: Optional[str] = payload.get("sub")
    if not login:
        raise HTTPException(status_code=401, detail="Token inválido")
    user = await get_user_by_login(login)
    if not user:
        raise HTTPException(status_code=401, detail="Usuário não encontrado")
    return user

@router.get("/me", response_model=User)
async def read_users_me(current_user=Depends(get_current_user)):
    return current_user
