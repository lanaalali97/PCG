# Code Documentation  
## Non-IT Capital Projects Dashboard (PCG)

This document explains **how the code is organized**, what each file does, and how data flows between frontend and backend.

For product / user features, see [DOCUMENTATION.md](./DOCUMENTATION.md).  
For public hosting, see [HOSTING.md](./HOSTING.md).

---

## 1. Architecture overview

```
Browser (frontend)
  index.html + CSS + JS modules
        │
        │  fetch /api/*
        ▼
Flask (backend/app.py)
        │
        ▼
SQLite (backend/data/pcg.db)
        ▲
        │  first run / reset
Excel seed (backend/data/*.xlsx via seed.py)
```

| Layer | Tech | Role |
|-------|------|------|
| UI | HTML / CSS / vanilla JS | Pages, charts, maps, forms |
| API | Flask | REST endpoints, serves static frontend |
| DB | SQLite | Projects, FOC cables, custom locations |
| Seed | openpyxl | Load initial projects from Excel |

There is **no React/Vue build step**. Scripts are plain files loaded in order from `index.html`.

---

## 2. Repository layout

```
pcg-non-it-dashboard/
├── run.py                 # Entry: adds backend/ to path, starts Flask
├── Procfile               # Cloud start: gunicorn …
├── render.yaml            # Render.com blueprint
├── frontend/
│   ├── index.html         # DOM structure, CDN libs, script tags
│   ├── css/styles.css     # Design system
│   ├── assets/            # Logo + background image
│   └── js/                # Application logic (see §4)
└── backend/
    ├── app.py             # HTTP routes
    ├── database.py        # SQLite schema + CRUD
    ├── seed.py            # Excel → DB
    ├── requirements.txt
    └── data/
        ├── PCG_Projects_IT_Infrastructure.xlsx
        └── pcg.db         # Created at runtime (gitignored)
```

---

## 3. Startup sequence

### Local

```bash
python3 run.py
```

1. `run.py` puts `backend/` on `sys.path` and calls `app.main()`.
2. `main()` calls `init_db()`, `seed(force=False)`, then `app.run(host, port)`.
3. Browser loads `/` → `frontend/index.html`.
4. JS modules load; `boot()` in `app.js` calls `Api.getState()` → fills `RAW`, cables, locations → `render()`.

### Cloud (Render / gunicorn)

```text
cd backend && gunicorn -b 0.0.0.0:$PORT app:app
```

Uses the Flask `app` object in `backend/app.py`.  
`@app.before_request` seeds the DB once if empty.

---

## 4. Frontend code

### 4.1 Script load order (`index.html`)

Order matters — later files use globals from earlier ones:

1. CDN: Chart.js, datalabels, XLSX, Mammoth, PDF.js  
2. `config.js`  
3. `api.js`  
4. `locations.js`  
5. `charts.js`  
6. `maps.js`  
7. `table.js`  
8. `infra.js`  
9. `fiber.js`  
10. `import.js`  
11. `app.js` ← defines `RAW`, boots the app  

All share one global scope (no ES modules / bundler).

### 4.2 File reference

| File | Purpose | Important symbols |
|------|---------|-------------------|
| **config.js** | Colors, stages, money formatters, equipment field defs, SVG icons | `ZONE_COLOR`, `ZONE_ORDER`, `fmtMoney`, `EQUIPMENT_FIELDS`, `ICONS` |
| **api.js** | HTTP client for `/api` | `api()`, `Api.getState`, `Api.sync`, `Api.reset`, CRUD helpers |
| **locations.js** | Master city list + helpers | `MASTER_LOCATIONS`, `CUSTOM_LOCATIONS`, `enrichProject`, `zoneOf`, `coordsOf` |
| **charts.js** | Chart.js visuals | `renderAreaDoughnut`, `renderEngineerChart`, `renderSavingByYearChart`, `renderAvoidanceByYearChart` |
| **maps.js** | Overview SVG map + zoom | `MAP_W`/`MAP_H`, `projectXY`, `buildMapBase`, `renderOverviewMap` |
| **table.js** | Projects table + inline edit | `renderTable`, `renderEditRow`, sort / delete handlers |
| **infra.js** | Infra KPIs + IT Scope panel | `renderInfraPage`, `openItScope`, `renderItScope` |
| **fiber.js** | Fiber map + FOC cable UI | `renderFiberMap`, `addFocCable`, `fmMapMode` |
| **import.js** | Bulk file import | `parseExcelFile`, `parseWordFile`, `parsePdfFile`, preview / confirm |
| **app.js** | State, filters, role, add project, sync, boot | `RAW`, `FOC_CABLES`, `render()`, `saveToStorage()`, `boot()` |

### 4.3 Core client state (`app.js`)

| Variable | Meaning |
|----------|---------|
| `RAW` | Array of project objects (live register) |
| `FOC_CABLES` | Manual FOC cable records |
| `CUSTOM_LOCATIONS` | User-added cities (in `locations.js`) |
| `filters` | Shared filter bar state |
| `sortState` | Table sort key + direction |

**Enrichment** (`locations.js` → `enrichProject`):

- Sets `isPipeline`, `zoneFrom` / `zoneTo`, `areaLabel`, `routeLabel`
- Sets internal `benefit = saving + avoidance` (used for map marker size only; **not shown in UI**)

### 4.4 Render pipeline

```text
User changes filter / data
        ▼
   getFiltered()     → subset of RAW
        ▼
   render()          → KPIs + all page widgets
        ├── renderOverviewMap
        ├── renderAreaDoughnut / engineer / year charts
        ├── renderTable
        └── renderInfraPage
```

Fiber map has its own filters (`fmFilters`) and is refreshed via `renderFiberMap()`.

### 4.5 Persistence from the browser

Mutations call `saveToStorage()` which **debounces** (~300ms) then:

```text
Api.sync({ projects, focCables, customLocations })
        → POST /api/sync
```

Reset:

```text
Api.reset() → POST /api/reset → Excel reseed
```

### 4.6 Access roles

- Landing chooses `editor` or `viewer`.
- Stored in `sessionStorage.userRole`.
- `applyRole(role)` toggles CSS class `role-viewer` / `role-editor`.
- Elements with class `editor-only` are hidden for viewers.

### 4.7 UI pages (DOM)

Controlled by `data-page` on `.tab-btn` / `.page`:

| `data-page` | Screen |
|-------------|--------|
| `overview` | Map |
| `charts` | Charts |
| `table` | Projects List |
| `infra` | Infrastructure |
| `fibermap` | Fiber Map |
| `add` | Add project (editors) |

---

## 5. Backend code

### 5.1 `app.py` — Flask application

| Responsibility | Detail |
|----------------|--------|
| Serve UI | `GET /` → `frontend/index.html`; static files from `frontend/` |
| Seed guard | `_ensure_seeded()` on first request |
| REST API | JSON under `/api/...` |
| CORS | Enabled via `flask-cors` |

**Endpoints:**

| Method | Path | Handler idea |
|--------|------|----------------|
| GET | `/api/health` | Liveness |
| GET | `/api/state` | Full dump |
| POST | `/api/sync` | Replace projects + cables + custom locations |
| POST | `/api/reset` | `seed(force=True)` |
| GET/POST | `/api/projects` | List / create |
| PUT/DELETE | `/api/projects/<bi>` | Update / delete |
| POST | `/api/projects/bulk` | Upsert many |
| GET/POST | `/api/foc-cables` | List / create |
| DELETE | `/api/foc-cables/<id>` | Delete |
| GET/POST | `/api/locations/custom` | List / create |
| DELETE | `/api/locations/custom/<id>` | Delete |

### 5.2 `database.py` — SQLite

**File:** `backend/data/pcg.db`

**Tables:**

1. **`projects`** — one row per BI# (see project fields below)  
2. **`foc_cables`** — `id`, `from`, `to`, `lengthKm`, `focs`, `biRef`, `status`  
3. **`custom_locations`** — `id`, `name`, `area`, `latitude`, `longitude`, `approximate`  

Key functions: `init_db`, `list_projects`, `upsert_project`, `sync_state`, `dump_state`, cable/location CRUD.

### 5.3 `seed.py` — Excel import

- Reads `backend/data/PCG_Projects_IT_Infrastructure.xlsx`
- Maps columns → project dicts
- Parses `"CityA to CityB"` as pipeline
- Applies name aliases (e.g. Udhailiyah → Al Udayliyah)
- `seed(force=False)` skips if DB already has projects  
- `seed(force=True)` replaces projects and clears cables/custom locations  

---

## 6. Project object shape

### Stored (API / SQLite)

```text
bi, scope, name, engineer, stage, era, erc,
location, fromLocation, toLocation, isPipeline, csvArea,
saving, avoidance,
focs, focLength, buildings, dwdm, peRouters, switches,
wifiAPs, users, rectifiers, generators, upss,
radioRepeaters, radioShelters
```

### Computed in browser only

```text
zoneFrom, zoneTo, areaLabel, routeLabel, benefit
```

Stages used in UI: `Construction`, `PP`, `DD`, `DBSP`.

---

## 7. Charts (implementation notes)

| Chart | Function | Data |
|-------|----------|------|
| Projects per area | `renderAreaDoughnut` | Count by `zoneFrom`; full area names on labels |
| Projects per engineer | `renderEngineerChart` | Vertical bars |
| Cost savings per year | `renderSavingByYearChart` | Sum `saving` by year from `era` |
| Cost avoidance per year | `renderAvoidanceByYearChart` | Sum `avoidance` by year from `era` |
| Projects by stage | `renderStageChart` | Doughnut of project counts per stage |

Year parsing: `yearOfEra()` regex on `era` string (`19xx` / `20xx`).

**Total Benefit** is intentionally omitted from all UI surfaces.

---

## 8. Maps (implementation notes)

- Custom SVG map (not Leaflet): Saudi silhouette + pins + curved routes.
- Projection: `projectXY(lon, lat)` into `MAP_W`×`MAP_H` (600×500).
- Overview: `renderOverviewMap` — pipeline dashed curves, pins sized by internal `benefit`.
- Fiber: `renderFiberMap` — existing vs new FOC modes, hub estimates via `ZONE_HUB`.

---

## 9. How to change common things

| Goal | Where to edit |
|------|----------------|
| Colors / regions | `frontend/js/config.js` (`ZONE_COLOR`, `ZONE_ORDER`) |
| KPI / page titles | `frontend/index.html` |
| Styles / branding | `frontend/css/styles.css`, `frontend/assets/` |
| Chart logic | `frontend/js/charts.js` |
| Table columns | `frontend/index.html` + `frontend/js/table.js` |
| New API route | `backend/app.py` (+ `database.py` if needed) |
| Seed Excel | Replace `backend/data/PCG_Projects_IT_Infrastructure.xlsx`, then reset |
| Equipment fields | `config.js` (`EQUIPMENT_FIELDS` / `SUMMARY_FIELDS`) + forms in `index.html` |

---

## 10. Dependencies

### Backend (`backend/requirements.txt`)

- `flask` — web framework  
- `flask-cors` — CORS  
- `openpyxl` — Excel seed  
- `gunicorn` — production WSGI server  

### Frontend (CDN in `index.html`)

- Chart.js + chartjs-plugin-datalabels  
- SheetJS (`xlsx`) — Excel/CSV import  
- Mammoth — Word `.docx` import  
- PDF.js — PDF import  

---

## 11. Conventions & pitfalls

1. **Globals** — functions and state are global; avoid duplicate `let`/`const` names across JS files.  
2. **`saveToStorage` name** — historically named for localStorage; it now syncs to the **backend**.  
3. **Flat GitHub upload** — uploading only files (not folders) breaks paths; keep `frontend/` and `backend/` directories.  
4. **SQLite on free PaaS** — DB may reset on redeploy unless you attach a persistent disk.  
5. **Auth** — Editor/Viewer is UI-only (`sessionStorage`); API is not password-protected.  

---

## 12. Quick mental model

```text
Excel ──seed──► SQLite ──/api/state──► RAW[] in browser
                                      │
                 user edits ──────────┤
                                      ▼
                                 /api/sync ──► SQLite
                                      │
                                      ▼
                         charts / map / table / infra
```

---

## Document control

| | |
|--|--|
| Doc type | Code / developer reference |
| Product | Non-IT Capital Projects Dashboard |
| Companion docs | `DOCUMENTATION.md` (product), `HOSTING.md` (deploy), `README.md` (quick start) |
