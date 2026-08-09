# Non-IT Capital Projects Dashboard  
## Project Coordination Group (PCG) — Full Documentation

**Version:** 1.0  
**Platform:** Browser-based management dashboard  
**Stack:** HTML / CSS / JavaScript (frontend) · Flask + SQLite (backend)  
**Data source:** `PCG_Projects_IT_Infrastructure.xlsx`

---

## Table of contents

1. [Overview](#1-overview)  
2. [Purpose & audience](#2-purpose--audience)  
3. [Access model](#3-access-model)  
4. [Features by page](#4-features-by-page)  
5. [Design language](#5-design-language)  
6. [Project structure](#6-project-structure)  
7. [Data model](#7-data-model)  
8. [Backend & API](#8-backend--api)  
9. [Frontend modules](#9-frontend-modules)  
10. [Installation & local run](#10-installation--local-run)  
11. [Hosting & deployment](#11-hosting--deployment)  
12. [Bulk import](#12-bulk-import)  
13. [Operations & maintenance](#13-operations--maintenance)  
14. [Troubleshooting](#14-troubleshooting)  
15. [Glossary](#15-glossary)

---

## 1. Overview

The **Non-IT Capital Projects Dashboard** is a management platform for the **Project Coordination Group (PCG)** to track, visualize, and report on a portfolio of fiber-optic, IT infrastructure, and pipeline communication projects across Saudi Arabia’s Southern, Northern, Western, Central, and offshore operating areas.

It replaces a static spreadsheet with a living dashboard: financials (cost savings, cost avoidance), locations/routes, delivery stage, and IT/network equipment (FOCs, routers, switches, Wi‑Fi, power, radio, etc.) can be filtered, mapped, charted, edited, and reported from one place.

| Item | Detail |
|------|--------|
| Frontend | Single-page UI (`frontend/`) |
| Backend | Flask REST API + SQLite (`backend/`) |
| Default port | `5050` |
| Seed data | Excel workbook in `backend/data/` |
| Branding | Aramco logo (top right), factory background with blue fade overlay |

**Financial display:** amounts are shown in **SAR** abbreviated as **MM** (millions), e.g. `SAR 62.60MM`.

**Removed metric:** **Total Benefit** (saving + avoidance) is not shown in KPIs, charts, tables, or detail panels. The combined figure is used only internally to size map markers.

---

## 2. Purpose & audience

| Role | Typical use |
|------|-------------|
| **PCG Editors** | Add/edit/delete projects, FOC cables, locations; bulk import; edit IT Scope |
| **Executive Viewers** | Browse all pages, filter, search, open IT Scope, print/export — no write actions |

The portfolio covers Non‑IT capital work: fiber backbones, campus networks, pipeline telecom, shelters, wireless, and related infrastructure.

---

## 3. Access model

On open, a **landing screen** (same branding as the app) offers two choices — **no password**:

| Access | Capabilities |
|--------|----------------|
| **PCG Editor** | Full access: create, edit, delete, import, FOC/location management |
| **Executive Viewer** | Read-only: all views, filters, IT Scope, print/export; write controls hidden |

- Role is stored in `sessionStorage` for the browser session.  
- Header shows a role badge and **Switch Access** to return to the landing screen.  
- Editor-only UI uses the CSS class / selector `editor-only`.

---

## 4. Features by page

Persistent chrome on all pages after login:

- Aramco-branded header (logo **top right**)  
- KPI strip: **Total Projects**, **Cost Savings**, **Cost Avoidance**  
- Tab bar: Overview · Charts · Table · Infrastructure · Fiber Map · Add project (editors)

### 4.1 Overview

- Shared filter bar: area, location, stage, engineer, BI# search, ERA date  
- Interactive map of Saudi project locations  
- Pipeline projects: curved, dashed, color-coded routes between endpoints  
- Single-site projects: markers sized by internal benefit, colored by region  
- Zoom (scroll / pinch / on-screen controls), pan by drag  

### 4.2 Charts

All charts respect active filters. Values are labeled on the chart (not only on hover):

| Chart | Type |
|-------|------|
| Projects per area | Doughnut |
| Projects per engineer | Vertical bars |
| Cost savings per year | Vertical bars |
| Cost avoidance per year | Vertical bars |
| Projects by stage | Doughnut |

Years are derived from each project’s **ERA** date.

### 4.3 Table (Projects List)

Columns: BI#, name, engineer, stage, ERA, ERC, location/route, area, saving, avoidance, actions.

- Sort by column header  
- **IT Scope** — slide-over detail panel  
- **Edit** — inline editing (editors)  
- **Delete** — in-app confirm dialog (editors)  

### 4.4 Infrastructure

- 18 KPI tiles (Total Projects + 17 equipment categories)  
- Toggle: **All Projects** vs **Filtered Projects**  
- Equipment inventory table (one row per project)  

Categories include: FOCs, FOC length, buildings, DWDM, PE routers, switches, Wi‑Fi APs, users, rectifiers, generators, UPS's, indoor radio repeaters, radio shelters, radio towers, IP phones, analog phones, radio base stations.

### 4.5 Fiber Map

Dedicated network map with filters (area, engineer, stage, min FOC length/count, search).

View modes:

| Mode | Meaning |
|------|---------|
| **Existing Network** | Estimated runs to regional hubs + manually confirmed cables |
| **New / Upcoming FOCs** | Planned cables (distinct dashed style) |

Editors can add FOC cables (From/To, length, FOC count, optional BI#, status).

### 4.6 Add project (editors)

Sections:

1. **Project details** — BI#, name, scope, engineer, stage, dates, financials  
2. **Location** — single site or From/To pipeline (dropdowns only)  
3. **IT Scope & Infrastructure** — optional equipment fields (default 0)  
4. **Add a new location** — region + coordinates or approximate placement near region center (`≈`)  
5. **Bulk import** — Excel / CSV / Word / PDF  
6. **Reset to original data** — restores seed Excel dataset via API  

### 4.7 IT Scope panel

Opened from any project row:

- Route/title, meta (engineer, stage, area, dates, saving, avoidance)  
- Headline stats: FOCs, FOC length, buildings, DWDM  
- Searchable equipment grid  
- **Edit IT Scope** (editors) with Save/Cancel  
- Previous / Next through filtered list  
- Export / Print (control-free print layout)  

---

## 5. Design language

| Element | Specification |
|---------|----------------|
| Background | Factory / refinery photo + blue faded transparent overlay (stronger at top) |
| Logo | Aramco mark, top right |
| Palette | Deep navy panels, teal & amber accents, region-specific colors |
| Typography | Space Grotesk (headings), Inter (body), JetBrains Mono (data / codes) |
| Patterns | Shared filter bars, panels, hover states, confirm dialogs, toasts |
| Responsiveness | Collapses to single column on small screens; map touch gestures supported |

**Region colors (maps / charts / legends):**

| Region | Color |
|--------|--------|
| Southern Area | Teal `#3FA9A2` |
| Northern Area | Blue `#5B8DEF` |
| Western Region | Amber `#D7A85B` |
| Central Region | Rust `#C4694C` |
| Central Area | Purple `#9B7FD4` |
| Off Shore | Gray-blue `#7F9CB0` |

---

## 6. Project structure

```
pcg-non-it-dashboard/
├── README.md                 # Quick start
├── DOCUMENTATION.md          # This document
├── run.py                    # Launch Flask (serves frontend + API)
├── frontend/
│   ├── index.html            # App shell & markup
│   ├── css/
│   │   └── styles.css        # Full design system
│   ├── assets/
│   │   ├── aramco-logo.png
│   │   └── factory-bg.png
│   └── js/
│       ├── config.js         # Zones, colors, formatters, equipment defs
│       ├── api.js            # HTTP client → /api/*
│       ├── locations.js      # Approved locations + enrich helpers
│       ├── charts.js         # Chart.js visualizations
│       ├── maps.js           # Overview SVG map, zoom, projection
│       ├── table.js          # Project table + inline edit
│       ├── infra.js          # Infrastructure KPIs + IT Scope panel
│       ├── fiber.js          # Fiber map + FOC cable UI
│       ├── import.js         # Bulk file import parsers
│       └── app.js            # Filters, role, boot, add project, sync
└── backend/
    ├── app.py                # Flask routes
    ├── database.py           # SQLite schema & CRUD
    ├── seed.py               # Excel → database
    ├── requirements.txt
    └── data/
        ├── PCG_Projects_IT_Infrastructure.xlsx   # Seed workbook
        └── pcg.db                                # Created at runtime
```

---

## 7. Data model

### 7.1 Approved locations

A fixed master list of Saudi cities/facilities (in `locations.js`), each with:

- `id`, `name`, `area` (one of six operating regions)  
- `latitude`, `longitude`  

Dropdowns, filters, and maps use this list. Editors may add **custom locations** (stored in SQLite).

**Regional hubs** (for estimated existing FOC paths):

| Region | Hub |
|--------|-----|
| Southern Area | Abqaiq |
| Northern Area | Jubail |
| Western Region | Jeddah |
| Central Region | Riyadh |
| Central Area | Dhahran |
| Off Shore | Mishaab |

### 7.2 Project record

| Field | Description |
|-------|-------------|
| `bi` | Business identifier (primary key), e.g. `10-00001` |
| `scope`, `name`, `engineer`, `stage` | Core metadata |
| `era`, `erc` | Dates (string, typically `m/d/yyyy`) |
| `location` / `fromLocation` / `toLocation` | Site or pipeline endpoints |
| `isPipeline` | Boolean |
| `csvArea` | Area label from Excel (informational) |
| `saving`, `avoidance` | Cost figures (SAR, numeric) |
| Equipment | `focs`, `focLength`, `buildings`, `dwdm`, `peRouters`, `switches`, `wifiAPs`, `users`, `rectifiers`, `generators`, `upss`, `radioRepeaters`, `radioShelters`, `radioTowers`, `ipPhones`, `analogPhones`, `radioBaseStations` |

**Computed on the client** (not stored as source of truth):

- `zoneFrom`, `zoneTo`, `areaLabel`, `routeLabel`  
- `benefit` = saving + avoidance (internal / map sizing only)  

Stages: `Construction`, `PP`, `DD`, `Study`, `DBSP` (Study comes before DBSP).

### 7.3 FOC cables

| Field | Description |
|-------|-------------|
| `id` | Unique id |
| `from`, `to` | Location names |
| `lengthKm`, `focs` | Length and count |
| `biRef` | Optional linked project BI# |
| `status` | `existing` or new/upcoming |

### 7.4 Persistence

- **Server:** SQLite file `backend/data/pcg.db`  
- **Client sync:** mutations debounce into `POST /api/sync` with full collections  
- **Reset:** `POST /api/reset` reloads projects from Excel and clears cables/custom locations  

---

## 8. Backend & API

**Framework:** Flask  
**Database:** SQLite  
**CORS:** enabled for local/dev flexibility  
**Static files:** `frontend/` served from the same process  

### 8.1 Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | Serve `index.html` |
| `GET` | `/api/health` | `{ "ok": true }` |
| `GET` | `/api/state` | `{ projects, focCables, customLocations }` |
| `POST` | `/api/sync` | Replace all three collections from body |
| `POST` | `/api/reset` | Reseed from Excel; return fresh state |
| `GET` | `/api/projects` | List projects |
| `POST` | `/api/projects` | Create project (`bi` required) |
| `PUT` | `/api/projects/<bi>` | Update project |
| `DELETE` | `/api/projects/<bi>` | Delete project |
| `POST` | `/api/projects/bulk` | Upsert many projects |
| `GET` | `/api/foc-cables` | List FOC cables |
| `POST` | `/api/foc-cables` | Create cable |
| `DELETE` | `/api/foc-cables/<id>` | Delete cable |
| `GET` | `/api/locations/custom` | List custom locations |
| `POST` | `/api/locations/custom` | Create custom location |
| `DELETE` | `/api/locations/custom/<id>` | Delete custom location |

### 8.2 Seed from Excel

File: `backend/data/PCG_Projects_IT_Infrastructure.xlsx`  
Sheet: first/active sheet (`Projects`)

Expected headers (matched by name):

`BI#`, `Scope`, `Project Name`, `Engineer`, `Stage`, `ERA`, `ERC`, `Location`, `Area`, `Cost Savings` (or `Cost Saving`), `Cost Avoidance`, `Total FOCs`, `FOC Length (km)`, `Buildings`, `DWDM`, `PE Routers`, `Switches`, `Wi-Fi Access Points`, `Users`, `Rectifiers`, `Generators`, `UPSs`, `Indoor Radio Repeaters`, `Radio Shelters`, `Radio Towers`, `IP Phones`, `Analog Phones`, `Radio Base Stations`

Notes:

- Pipeline locations use `"A to B"` in the Location column.  
- Name aliases (e.g. Udhailiyah → Al Udayliyah) are applied in `seed.py`.  
- Excel **Total Benefit** column is ignored (not stored for display).  

Manual reseed:

```bash
cd backend
python3 seed.py
```

---

## 9. Frontend modules

| File | Responsibility |
|------|----------------|
| `config.js` | Zone colors/order, stage colors, money formatters, equipment field defs, icons |
| `api.js` | `fetch` wrappers for `/api/*` |
| `locations.js` | Master locations, indexes, `enrichProject` / `enrichAll` |
| `charts.js` | Doughnut + bar charts (Chart.js + datalabels) |
| `maps.js` | SVG projection, zoom/pan, overview map |
| `table.js` | Sortable table, inline edit, delete |
| `infra.js` | Infra KPIs/table, IT Scope panel |
| `fiber.js` | Fiber filters, FOC CRUD UI, fiber map draw |
| `import.js` | Parse xlsx/csv/docx/pdf, preview, commit |
| `app.js` | Boot, role, filters, `render()`, add project, `saveToStorage` → sync |

**CDN libraries** (loaded in `index.html`): Chart.js, chartjs-plugin-datalabels, SheetJS (XLSX), Mammoth (docx), PDF.js.

---

## 10. Installation & local run

### Requirements

- Python **3.10+** (3.14 tested)  
- Network access on first run for CDN scripts and `pip` packages  

### Setup

```bash
cd /Users/lana/pcg-non-it-dashboard
pip install -r backend/requirements.txt
python3 run.py
```

Open: **http://127.0.0.1:5050**

### Dependencies (`backend/requirements.txt`)

- `flask`  
- `flask-cors`  
- `openpyxl`  

### LAN access (other devices on same network)

```bash
cd /Users/lana/pcg-non-it-dashboard
python3 -c "
from pathlib import Path
import sys
sys.path.insert(0, str(Path('backend').resolve()))
from app import app
import database as db
from seed import seed
db.init_db(); seed(force=False)
app.run(host='0.0.0.0', port=5050)
"
```

Then use `http://<your-computer-ip>:5050`.

---

## 11. Hosting & deployment

### 11.1 Options

| Target | Approach |
|--------|----------|
| Office LAN | `host='0.0.0.0'` as above |
| Cloud (Render, Railway, etc.) | Deploy Flask app; set start command |
| VPS | nginx + gunicorn + this repo |

### 11.2 Production-oriented example (gunicorn)

```bash
pip install gunicorn
# from project root, with PYTHONPATH including backend:
cd backend
gunicorn -b 0.0.0.0:5050 app:app
```

Or from repo root with module path adjusted to match your host’s layout.

### 11.3 Checklist for public / shared hosting

1. Use a process manager (systemd, Docker, platform start command).  
2. Prefer **gunicorn** (or similar) over Flask’s built-in server.  
3. Put **SQLite** on a **persistent volume** (many free PaaS disks are ephemeral).  
4. For heavy multi-user write load, plan a move to PostgreSQL.  
5. Terminate TLS (HTTPS) at the reverse proxy / platform.  
6. Restrict write APIs if you need stronger auth than the UI role toggle (current model is trust-based, session role only).  

### 11.4 Environment notes

- Default bind in `run.py` / `app.main()`: `127.0.0.1:5050`  
- Database path: `backend/data/pcg.db` (created automatically)  
- Updating seed Excel: replace the file under `backend/data/`, then call **Reset to original data** in the UI or `POST /api/reset` / `python3 seed.py`  

---

## 12. Bulk import

**Location:** Add project → Bulk import  

**Formats:** `.xlsx`, `.xls`, `.csv`, `.docx`, `.pdf`

Behavior:

- Matches columns by header name (aliases supported in `import.js`)  
- Accepts a combined “IT Scope” text blob (e.g. `28 FOCs; 310 km; …`)  
- Handles comma-formatted numbers, currency prefixes, Excel date serials, `DD/MM/YYYY`  
- Shows a **row-by-row preview** with errors before commit  
- On confirm, rows are merged into the live dataset and synced to the backend  

---

## 13. Operations & maintenance

| Task | How |
|------|-----|
| Start app | `python3 run.py` |
| Health check | `GET /api/health` |
| Backup data | Copy `backend/data/pcg.db` |
| Restore seed | UI “Reset to original data” or `POST /api/reset` |
| Replace seed Excel | Update `backend/data/PCG_Projects_IT_Infrastructure.xlsx`, then reset |
| Clear browser role | Switch Access, or clear `sessionStorage` key `userRole` |

**CDN:** Charts/import libraries load from cdnjs; clients need outbound HTTPS to those CDNs unless you vendor the scripts locally later.

---

## 14. Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Landing works but data empty / toast about backend | API not reachable | Ensure `run.py` is running; open via `:5050`, not a static file open |
| Charts blank | CDN blocked | Allow cdnjs / Chart.js; check browser console |
| Map empty | JS error before `buildMapBase` | Hard refresh; confirm `maps.js` loads; check console |
| Changes lost after restart on cloud | Ephemeral disk | Attach persistent storage for `pcg.db` |
| Port in use | Another process on 5050 | Stop old process or change port in `app.py` / `run.py` |
| Excel not loading on reset | Missing/wrong path | Confirm `backend/data/PCG_Projects_IT_Infrastructure.xlsx` exists |

---

## 15. Glossary

| Term | Meaning |
|------|---------|
| **PCG** | Project Coordination Group |
| **BI#** | Business / project identifier |
| **ERA / ERC** | Project schedule dates (as stored in the register) |
| **FOC** | Fiber optic cable |
| **DWDM** | Dense Wavelength Division Multiplexing equipment |
| **MM** | Millions of SAR |
| **PP / DD / DBSP** | Project stage codes used in the register |

---

## Document control

| | |
|--|--|
| Product name | Non-IT Capital Projects Dashboard |
| Owner | Project Coordination Group (PCG) |
| Technical package | `pcg-non-it-dashboard` |
| Related quick start | `README.md` |

For questions about deployment targets (LAN vs cloud vs company intranet), choose the hosting path in [§11](#11-hosting--deployment) and configure bind address, process manager, and database persistence accordingly.
