"""MiMo Code Review Agent — AI-Powered Code Analysis"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from database.db import init_db
from routers import review, analyze, history, stats

app = FastAPI(
    title="MiMo Code Review Agent",
    description="AI-Powered Code Analysis with MiMo V2.5",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("static/reports", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

app.include_router(review.router, prefix="/api", tags=["Review"])
app.include_router(analyze.router, prefix="/api", tags=["Analyze"])
app.include_router(history.router, prefix="/api", tags=["History"])
app.include_router(stats.router, prefix="/api", tags=["Stats"])


@app.on_event("startup")
async def startup():
    init_db()


@app.get("/")
async def root():
    return {"status": "ok", "app": "MiMo Code Review Agent", "version": "1.0.0"}


@app.get("/api/health")
async def health():
    return {"status": "healthy"}
