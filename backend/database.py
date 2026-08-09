"""SQLite persistence for PCG Non-IT Capital Projects."""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "data" / "pcg.db"

PROJECT_COLUMNS = [
    "bi", "scope", "name", "engineer", "stage", "projectStatus", "era", "erc",
    "location", "fromLocation", "toLocation", "isPipeline", "csvArea",
    "saving", "avoidance",
    "focs", "focLength", "buildings", "dwdm", "peRouters", "switches",
    "wifiAPs", "users", "rectifiers", "generators", "upss",
    "radioRepeaters", "radioShelters",
    "radioTowers", "ipPhones", "analogPhones", "radioBaseStations",
]

NUMERIC_COLUMNS = (
    "saving", "avoidance", "focs", "focLength", "buildings", "dwdm",
    "peRouters", "switches", "wifiAPs", "users", "rectifiers",
    "generators", "upss", "radioRepeaters", "radioShelters",
    "radioTowers", "ipPhones", "analogPhones", "radioBaseStations",
)


def connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with connect() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS projects (
              bi TEXT PRIMARY KEY,
              scope TEXT,
              name TEXT,
              engineer TEXT,
              stage TEXT,
              projectStatus TEXT DEFAULT 'Active',
              era TEXT,
              erc TEXT,
              location TEXT,
              fromLocation TEXT,
              toLocation TEXT,
              isPipeline INTEGER DEFAULT 0,
              csvArea TEXT,
              saving REAL DEFAULT 0,
              avoidance REAL DEFAULT 0,
              focs REAL DEFAULT 0,
              focLength REAL DEFAULT 0,
              buildings REAL DEFAULT 0,
              dwdm REAL DEFAULT 0,
              peRouters REAL DEFAULT 0,
              switches REAL DEFAULT 0,
              wifiAPs REAL DEFAULT 0,
              users REAL DEFAULT 0,
              rectifiers REAL DEFAULT 0,
              generators REAL DEFAULT 0,
              upss REAL DEFAULT 0,
              radioRepeaters REAL DEFAULT 0,
              radioShelters REAL DEFAULT 0,
              radioTowers REAL DEFAULT 0,
              ipPhones REAL DEFAULT 0,
              analogPhones REAL DEFAULT 0,
              radioBaseStations REAL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS foc_cables (
              id TEXT PRIMARY KEY,
              "from" TEXT,
              "to" TEXT,
              lengthKm REAL DEFAULT 0,
              focs REAL DEFAULT 0,
              biRef TEXT,
              status TEXT DEFAULT 'existing'
            );

            CREATE TABLE IF NOT EXISTS custom_locations (
              id TEXT PRIMARY KEY,
              name TEXT,
              area TEXT,
              latitude REAL,
              longitude REAL,
              approximate INTEGER DEFAULT 0
            );
            """
        )
        # Migrate older databases missing newer equipment columns
        existing = {r[1] for r in conn.execute("PRAGMA table_info(projects)").fetchall()}
        for col in ("radioTowers", "ipPhones", "analogPhones", "radioBaseStations"):
            if col not in existing:
                conn.execute(f"ALTER TABLE projects ADD COLUMN {col} REAL DEFAULT 0")
        if "projectStatus" not in existing:
            conn.execute("ALTER TABLE projects ADD COLUMN projectStatus TEXT DEFAULT 'Active'")
            conn.execute("UPDATE projects SET projectStatus='Active' WHERE projectStatus IS NULL OR TRIM(projectStatus)=''")


def _normalize_status(v: str | None) -> str:
    raw = str(v or "").strip().lower().replace("_", " ").replace("-", " ")
    if raw in ("on hold", "onhold", "hold"):
        return "On Hold"
    if raw in ("completed", "complete", "done"):
        return "Completed"
    return "Active"


def _row_to_project(row: sqlite3.Row) -> dict:
    d = dict(row)
    d["isPipeline"] = bool(d.get("isPipeline"))
    d["projectStatus"] = _normalize_status(d.get("projectStatus"))
    for k in NUMERIC_COLUMNS:
        d[k] = float(d.get(k) or 0)
    return d


def list_projects() -> list[dict]:
    with connect() as conn:
        rows = conn.execute("SELECT * FROM projects ORDER BY bi").fetchall()
    return [_row_to_project(r) for r in rows]


def upsert_project(p: dict) -> dict:
    vals = []
    for col in PROJECT_COLUMNS:
        v = p.get(col)
        if col == "isPipeline":
            v = 1 if v else 0
        elif col == "projectStatus":
            v = _normalize_status(v)
        if col in NUMERIC_COLUMNS:
            v = float(v or 0)
        vals.append(v)
    placeholders = ",".join("?" for _ in PROJECT_COLUMNS)
    cols = ",".join(f'"{c}"' if c in ("from", "to") else c for c in PROJECT_COLUMNS)
    updates = ",".join(
        f'{c}=excluded.{c}' if c not in ("from", "to") else f'"{c}"=excluded."{c}"'
        for c in PROJECT_COLUMNS if c != "bi"
    )
    sql = f"INSERT INTO projects ({cols}) VALUES ({placeholders}) ON CONFLICT(bi) DO UPDATE SET {updates}"
    with connect() as conn:
        conn.execute(sql, vals)
    return get_project(p["bi"])


def get_project(bi: str) -> dict | None:
    with connect() as conn:
        row = conn.execute("SELECT * FROM projects WHERE bi=?", (bi,)).fetchone()
    return _row_to_project(row) if row else None


def delete_project(bi: str) -> bool:
    with connect() as conn:
        cur = conn.execute("DELETE FROM projects WHERE bi=?", (bi,))
        return cur.rowcount > 0


def replace_all_projects(projects: list[dict]) -> None:
    with connect() as conn:
        conn.execute("DELETE FROM projects")
    for p in projects:
        upsert_project(p)


def list_cables() -> list[dict]:
    with connect() as conn:
        rows = conn.execute("SELECT * FROM foc_cables").fetchall()
    out = []
    for r in rows:
        d = dict(r)
        d["lengthKm"] = float(d.get("lengthKm") or 0)
        d["focs"] = float(d.get("focs") or 0)
        out.append(d)
    return out


def upsert_cable(c: dict) -> dict:
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO foc_cables (id, "from", "to", lengthKm, focs, biRef, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              "from"=excluded."from",
              "to"=excluded."to",
              lengthKm=excluded.lengthKm,
              focs=excluded.focs,
              biRef=excluded.biRef,
              status=excluded.status
            """,
            (
                c["id"], c.get("from"), c.get("to"),
                float(c.get("lengthKm") or 0), float(c.get("focs") or 0),
                c.get("biRef") or "", c.get("status") or "existing",
            ),
        )
    return c


def delete_cable(cid: str) -> bool:
    with connect() as conn:
        cur = conn.execute("DELETE FROM foc_cables WHERE id=?", (cid,))
        return cur.rowcount > 0


def clear_cables() -> None:
    with connect() as conn:
        conn.execute("DELETE FROM foc_cables")


def list_custom_locations() -> list[dict]:
    with connect() as conn:
        rows = conn.execute("SELECT * FROM custom_locations").fetchall()
    out = []
    for r in rows:
        d = dict(r)
        d["approximate"] = bool(d.get("approximate"))
        out.append(d)
    return out


def upsert_location(loc: dict) -> dict:
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO custom_locations (id, name, area, latitude, longitude, approximate)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              name=excluded.name, area=excluded.area,
              latitude=excluded.latitude, longitude=excluded.longitude,
              approximate=excluded.approximate
            """,
            (
                loc["id"], loc["name"], loc["area"],
                float(loc["latitude"]), float(loc["longitude"]),
                1 if loc.get("approximate") else 0,
            ),
        )
    return loc


def delete_location(lid: str) -> bool:
    with connect() as conn:
        cur = conn.execute("DELETE FROM custom_locations WHERE id=?", (lid,))
        return cur.rowcount > 0


def clear_custom_locations() -> None:
    with connect() as conn:
        conn.execute("DELETE FROM custom_locations")


def dump_state() -> dict:
    return {
        "projects": list_projects(),
        "focCables": list_cables(),
        "customLocations": list_custom_locations(),
    }


def sync_state(projects: list[dict], cables: list[dict], locations: list[dict]) -> dict:
    """Replace all mutable collections with the payload from the client."""
    replace_all_projects(projects or [])
    clear_cables()
    for c in cables or []:
        if c.get("id"):
            upsert_cable(c)
    clear_custom_locations()
    for loc in locations or []:
        if loc.get("id"):
            upsert_location(loc)
    return dump_state()
