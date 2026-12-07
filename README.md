# VEGA-MITI — AI-Powered Flood Intelligence with Adaptive Swarm Coordination

VEGA-MITI is a unified flood intelligence platform combining machine learning discharge forecasting, empirical risk classification, autonomous heterogeneous swarm simulation, and historical flood event replay.

## Architecture

- `src/backend/app.py`: Unified FastAPI application entry point for hydrology, Swarm, and historical replay.
- `src/predict.py` & `src/prediction_service.py`: Dual-configuration river discharge prediction engine (`discharge_cfs`) evaluated under unseen-station generalization.
- `src/risk_engine.py`: Empirical flood risk classification engine computing station percentiles (P90 WATCH, P95 WARNING, P99 CRITICAL).
- `src/hydrological_evaluation.py`: Leakage-safe model evaluation benchmarking ML models against 1-day lag persistence and historical mean baselines.
- `src/swarm_simulator.py`: Swarm coordinator managing 6 heterogeneous agents across a discrete 20x20 topological grid with A* pathfinding, battery tracking, and autonomous lease revocation.
- `src/swarm_activation.py`: Dynamic swarm mobilization engine mapping hydrological risk levels to priority monitoring missions.
- `src/historical_replay.py`: Historical flood event replay engine for Yamuna River (Delhi, July 2023, 12 steps) and Susquehanna River (PA, December 2023, 13 steps).
- `run_pipeline.py`: Hydrology ML pipeline execution script.
- `run_delta_swarm.py`: Swarm simulation and static JSON artifact generator.

## Verified Dataset Inventory

| Dataset | Source | Records | Purpose | Integration Status |
|---|---|---:|---|---|
| **USGS NWIS Streamflow** | USGS National Water Information System | 16,060 rows (22 stations x 730 days) | ML training/validation and empirical percentile calculation | Integrated & Verified |
| **NASA POWER Surface Meteorology** | NASA Langley Research Center POWER API | 16,060 station-days | Weather forcings (precipitation, temperature, soil moisture) | Integrated & Verified |
| **Yamuna July 2023 Extreme Flood** | CWC Delhi Bulletin, Hathnikund Barrage Log, IMD Safdarjung | 12 daily steps (2023-07-07 to 2023-07-18) | Historical flood replay and Delhi emergency mobilization | Integrated & Verified |
| **Susquehanna Dec 2023 High-Flow** | USGS NWIS Station 01570500 & NASA POWER | 13 daily steps (2023-12-14 to 2023-12-26) | US high-flow benchmark replay | Integrated & Verified |
| **Swarm Operational Artifacts** | Swarm Simulation Engine | 9 structured JSON files | Offline/demo frontend fallback and API cache | Integrated & Verified |
| **2018 Kerala Floods** | CWC / KSDMA / IMD | ~14 reservoir spill logs | Investigated candidate; omitted due to fragmented gauge coverage | Not Integrated |
| **Caravan Hydrology** | Kratzert et al. (Zenodo) | 7,100+ global catchments | Cataloged in source registry for future multi-basin research | Not Integrated (Cataloged Only) |

## Execution

### 1. Launch Unified Backend
```powershell
python -m uvicorn src.backend.app:app --host 127.0.0.1 --port 8000
```
Swagger UI documentation is available at `http://127.0.0.1:8000/docs`.

### 2. Open Swarm in the dashboard

```sh
cd frontend
npm ci
npm run dev
```

Open the Vite URL and select **Swarm → Launch scenario**. Use **Step** or **+5 steps** to move the fleet, then select an agent to disconnect or reconnect it. **Missions** shows the same simulation state.

With FastAPI running, Vite proxies the simulation through `/api`. For separate hosting, set `VITE_API_URL` to the backend's API root (for example, `https://example.com/api`) before building the frontend. Run the in-memory FastAPI simulator with one worker so all requests share the same fleet.

A frontend served without FastAPI starts a browser demo. Demo state is shared across dashboard tabs and lasts until the page reloads. Reload the page after starting FastAPI to connect to the backend simulator.

### 3. Run Hydrological ML Pipeline
```powershell
python run_pipeline.py
```

### 4. Run Delta-Swarm Simulation Generator
```powershell
python run_delta_swarm.py
```

## Testing

Run the automated test suite with `httpx` installed. The inference and calibrated-risk tests also require the processed data and model artifacts described in the [data acquisition guide](docs/data_acquisition_guide.md):
```powershell
python -m unittest discover tests
```
