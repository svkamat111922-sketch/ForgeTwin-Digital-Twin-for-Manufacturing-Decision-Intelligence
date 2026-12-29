"""Scenario persistence with a local SQLite default and optional Oracle Database."""
import json
import os
import sqlite3
from pathlib import Path
from contextlib import contextmanager

DATA = Path(__file__).parent / "data"


class ScenarioStore:
    def __init__(self):
        self.oracle = bool(os.getenv("FORGETWIN_ORACLE_DSN"))
        if self.oracle:
            import oracledb
            self.driver = oracledb
        else:
            DATA.mkdir(exist_ok=True)

    @property
    def name(self):
        return "Oracle Database" if self.oracle else "SQLite · local"

    @contextmanager
    def connection(self):
        if self.oracle:
            conn = self.driver.connect(user=os.environ["FORGETWIN_ORACLE_USER"],
                                       password=os.environ["FORGETWIN_ORACLE_PASSWORD"],
                                       dsn=os.environ["FORGETWIN_ORACLE_DSN"])
        else:
            conn = sqlite3.connect(DATA / "forgetwin.db")
        try:
            yield conn
        finally:
            conn.close()

    def initialize(self):
        if not self.oracle:
            with self.connection() as conn:
                conn.execute("CREATE TABLE IF NOT EXISTS scenarios (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, payload TEXT NOT NULL)")
                conn.commit()
        # Oracle schema is provisioned explicitly using sql/oracle_schema.sql.

    def save(self, record):
        payload = json.dumps(record, allow_nan=False)
        with self.connection() as conn:
            if self.oracle:
                conn.cursor().execute("INSERT INTO ft_scenarios (scenario_id, created_at, payload) VALUES (:1, :2, :3)",
                                      [record["id"], record["created_at"], payload])
            else:
                conn.execute("INSERT INTO scenarios VALUES (?, ?, ?)", (record["id"], record["created_at"], payload))
            conn.commit()

    def list(self):
        with self.connection() as conn:
            sql = ("SELECT payload FROM ft_scenarios ORDER BY created_at DESC FETCH FIRST 100 ROWS ONLY"
                   if self.oracle else "SELECT payload FROM scenarios ORDER BY created_at DESC LIMIT 100")
            rows = conn.cursor().execute(sql).fetchall()
            return [json.loads(v.read() if hasattr(v, "read") else v) for (v,) in rows]
