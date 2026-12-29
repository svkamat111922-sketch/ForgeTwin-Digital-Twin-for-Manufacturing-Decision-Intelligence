from datetime import datetime, timezone
from contextlib import asynccontextmanager
from functools import lru_cache
from pathlib import Path
from uuid import uuid4
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from .model import Configuration, STATIONS, SHIFT_HOURS, evaluate
from .store import ScenarioStore
from .optimizer import optimize

store = ScenarioStore()


@asynccontextmanager
async def lifespan(app):
    store.initialize()
    yield


app = FastAPI(title="ForgeTwin Decision API", version="1.0.0", lifespan=lifespan)


class ScenarioInput(BaseModel):
    name: str = Field(default="Untitled scenario", min_length=1, max_length=80)
    speeds: list[int] = Field(default_factory=lambda: [0, 0, 0, 0], min_length=4, max_length=4)
    extra_assembly: bool = False

    @field_validator("speeds")
    @classmethod
    def valid_speeds(cls, values):
        if any(v < 0 or v > 30 for v in values):
            raise ValueError("Speed improvements must be between 0 and 30 percent")
        return values


class BudgetInput(BaseModel):
    budget: int = Field(ge=0, le=1000000)


@lru_cache(maxsize=1)
def reference():
    return evaluate(Configuration(), 8)


@lru_cache(maxsize=1)
def featured():
    return evaluate(Configuration((0, 20, 0, 0)), 8)


@app.get("/api/health")
def health():
    return {"status": "ok", "storage": store.name}


@app.get("/api/bootstrap")
def bootstrap():
    return {"baseline": reference(), "featured": featured(), "stations": STATIONS,
            "shift_hours": SHIFT_HOURS, "storage": store.name, "scenarios": store.list()}


@app.post("/api/simulate")
def simulate(data: ScenarioInput):
    return evaluate(Configuration(tuple(data.speeds), data.extra_assembly), 8)


@app.post("/api/optimize")
def run_optimizer(data: BudgetInput):
    return optimize(data.budget)


@app.get("/api/scenarios")
def list_scenarios():
    return store.list()


@app.post("/api/scenarios", status_code=201)
def save_scenario(data: ScenarioInput):
    record = {**data.model_dump(), "id": str(uuid4()),
              "created_at": datetime.now(timezone.utc).isoformat(),
              "metrics": evaluate(Configuration(tuple(data.speeds), data.extra_assembly), 8)}
    store.save(record)
    return record


DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="console")
