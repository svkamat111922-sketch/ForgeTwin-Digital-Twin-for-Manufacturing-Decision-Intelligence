# ForgeTwin

An operations intelligence workspace for evaluating manufacturing decisions before committing resources. ForgeTwin combines a seeded discrete-event simulation, scenario management, budget-constrained allocation and an Oracle-ready decision repository.

## Business workflow

1. **Decision overview** compares the reference assembly line with a 20% assembly speed improvement. The dashboard shows throughput, queue wait, shift cost, unit cost, throughput trajectory and baseline resource utilization.
2. **Scenario lab** changes station speeds or adds an assembly machine. Run a simulation, compare the results with the reference, and save a named decision for later review.
3. **Optimization** evaluates 24 resource configurations and uses OR-Tools CP-SAT to select the highest simulated throughput within an incremental budget. The frontier displays non-dominated cost–throughput choices.
4. **Model registry** documents the process assumptions, simulation horizon and persistence mode.

## Run locally

Prerequisites are Python 3.12 or 3.13 and Node.js 22 with npm. The built frontend is included in the distribution archive.

### Windows PowerShell

From the project directory:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). The interactive API documentation is at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

### macOS or Linux

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

### Frontend development

Start the API on port 8000, then run the following in a second terminal from the project directory.

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run dev
```

On macOS or Linux, use `npm` in place of `npm.cmd`. Vite prints its development URL and proxies API calls to port 8000. Run `npm --prefix frontend run build` to rebuild the production assets. On Windows use `npm.cmd` for that command as well.

## Oracle Database integration

The default repository is a local SQLite database at `backend/data/forgetwin.db`. Oracle mode uses the python-oracledb thin driver and requires an available Oracle database and an application schema.

1. Run `sql/oracle_schema.sql` as the schema owner. Optionally run `sql/oracle_analytics.sql` to create reporting views.
2. Set the following process environment variables before starting the API. Use your own connection details.

```powershell
$env:FORGETWIN_ORACLE_DSN = "localhost:1521/ORCLPDB1"
$env:FORGETWIN_ORACLE_USER = "forgetwin"
$env:FORGETWIN_ORACLE_PASSWORD = "<your password>"
```

3. Restart the API. The workspace displays the selected repository mode. Saved scenarios are stored in `FT_SCENARIOS` with a JSON CLOB payload. The views expose throughput, unit economics and station utilization for SQL reporting.

`sql/business_queries.sql` contains example reporting queries. The Oracle adapter uses parameterized statements. Oracle mode requires a provisioned schema and has not been verified against a live Oracle instance in this distribution. Keep credentials outside source control.

## Model and decision methodology

| Assumption | Value |
| --- | --- |
| Process | Forming → Assembly → Finishing → Inspection |
| Nominal cycles | 42 / 60 / 48 / 40 seconds |
| Arrival interval | Uniform, 46 seconds ±10% |
| Service time | Uniform, station cycle ±15% |
| Reporting horizon | 8 hours, initially empty line |
| Baseline operating cost | ₹42,000 per shift |
| Speed intervention | Cycle time divided by 1 + speed improvement |
| Incremental investment | Station-specific quadratic cost in percentage points |
| Additional assembly machine | ₹18,000 per shift |

Scenario runs average eight seeded replications. The optimizer evaluates six replications per candidate and searches assembly speeds of 0–30% in 10-point increments, finishing speeds of 0–20% in 10-point increments, and one or two assembly machines. It maximizes mean completed units within the incremental budget, breaking exact ties by lower cost. A ridge surrogate is cross-validated as a diagnostic and does not determine the selected allocation.

Queue wait is the mean wait per started station visit, including visits with zero wait. Utilization is occupied machine time divided by available machine time. Units still in process at shift end are excluded from throughput. Cost per unit is shift cost divided by mean completed units.

All inputs and cost assumptions are synthetic. The model is a decision demonstration and requires calibration against actual arrival, cycle, downtime, staffing and cost data before operational use. Small throughput differences can reflect simulation variability. The current model excludes breakdowns, rework, changeovers and parallel routing beyond the optional assembly machine.

## Architecture

```mermaid
flowchart LR
  UI[React decision console] --> API[FastAPI]
  API --> DES[SimPy simulation]
  API --> OPT[OR-Tools CP-SAT]
  OPT --> DES
  OPT --> ML[Scikit-learn diagnostic]
  API --> REPO[Scenario repository]
  REPO --> ORA[(Oracle Database)]
  REPO --> SQL[(SQLite local)]
```

The API exposes `GET /api/bootstrap`, `GET /api/health`, `POST /api/simulate`, `POST /api/optimize` and `GET/POST /api/scenarios`. The console is served by FastAPI after the frontend build. The optimizer caches its candidate simulations in the application process.

## Verification

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest -q
```

Tests cover deterministic simulation, metric consistency, intervention cost, throughput improvement, API validation, scenario persistence and budget feasibility. The local SQLite workflow is covered by automated tests. Oracle integration needs a separate database environment for verification.

## Container build

```bash
docker build -t forgetwin .
docker run --rm -p 127.0.0.1:8000:8000 forgetwin
```

The container uses local SQLite by default. For persistent container data, mount a volume at `/app/backend/data`. Oracle mode can be configured through container environment variables.

## Portfolio summary

Built an Oracle-ready manufacturing decision platform using FastAPI, React, SimPy, OR-Tools and scikit-learn. Implemented reproducible scenario simulation, budget-constrained resource allocation, cost–throughput trade-off visualization and SQL reporting views for saved decisions.
