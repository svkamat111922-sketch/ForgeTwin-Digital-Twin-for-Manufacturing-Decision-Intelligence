from fastapi.testclient import TestClient
from pathlib import Path
from uuid import uuid4
import pytest
from backend.main import app, store
from backend import store as storage


@pytest.fixture
def data_dir():
    path = Path(__file__).parent / (".testdata-" + str(uuid4()))
    path.mkdir()
    yield path
    for child in path.iterdir():
        child.unlink()
    path.rmdir()


def test_api_workflow(data_dir, monkeypatch):
    monkeypatch.setattr(storage, "DATA", data_dir)
    monkeypatch.setattr(store, "oracle", False)
    with TestClient(app) as client:
        assert client.get("/api/health").json()["status"] == "ok"
        payload = {"name": "Test allocation", "speeds": [0, 20, 0, 0], "extra_assembly": False}
        result = client.post("/api/simulate", json=payload)
        assert result.status_code == 200
        saved = client.post("/api/scenarios", json=payload)
        assert saved.status_code == 201
        assert client.get("/api/scenarios").json()[0]["id"] == saved.json()["id"]
        assert client.post("/api/simulate", json={"speeds": [50, 0, 0, 0]}).status_code == 422


def test_budget_constraint(data_dir, monkeypatch):
    monkeypatch.setattr(storage, "DATA", data_dir)
    monkeypatch.setattr(store, "oracle", False)
    with TestClient(app) as client:
        response = client.post("/api/optimize", json={"budget": 8000})
        assert response.status_code == 200
        result = response.json()
        assert result["incremental_cost"] <= 8000
        assert result["solver_status"] == "OPTIMAL"
        assert result["evaluated"] == 24
