from app.models import users
from app.database import database
from app.auth import get_password_hash, verify_password

async def get_user_by_login(login: str):
    query = users.select().where(users.c.login == login)
    return await database.fetch_one(query)

async def create_user(login: str, password: str):
    hashed_password = get_password_hash(password)
    query = users.insert().values(login=login, hashed_password=hashed_password)
    user_id = await database.execute(query)
    return { "id": user_id, "login": login }

async def authenticate_user(login: str, password: str):
    user = await get_user_by_login(login)
    if not user:
        return False
    if not verify_password(password, user["hashed_password"]):
        return False
    return user
