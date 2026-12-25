from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import APP_NAME, APP_VERSION, CORS_ORIGINS
from app.core.database import seed_db_if_empty
from app.api.routes_assets import router as assets_router
from app.api.routes_schedule import router as schedule_router
from app.api.routes_agents import router as agents_router
from app.api.routes_hitl import router as hitl_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_db_if_empty()
    yield


app = FastAPI(title=APP_NAME, version=APP_VERSION, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(assets_router)
app.include_router(schedule_router)
app.include_router(agents_router)
app.include_router(hitl_router)


@app.get("/")
def health():
    return {"app": APP_NAME, "version": APP_VERSION, "status": "ok"}
