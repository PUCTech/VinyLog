from fastapi import FastAPI

from app.assistant.router import router as assistant_router
from app.core.config import settings
from app.auth.router import router as auth_router
from app.routers import dashboard
from app.discogs.client import router as discogs_router

app = FastAPI(title=settings.app_name)
app.include_router(auth_router)
app.include_router(assistant_router)
app.include_router(dashboard.router)
app.include_router(discogs_router)


@app.get("/")
def teste():
    return {"status": "funcionando"}
