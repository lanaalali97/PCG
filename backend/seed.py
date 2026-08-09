"""Seed SQLite from the PCG data file (CSV preferred, Excel fallback)."""
from __future__ import annotations

import csv
from pathlib import Path

from database import (
    clear_cables,
    clear_custom_locations,
    init_db,
    replace_all_projects,
)

DATA_DIR = Path(__file__).resolve().parent / "data"
CSV_PATH = DATA_DIR / "PCG_Projects_IT_Infrastructure.csv"
XLSX_PATH = DATA_DIR / "PCG_Projects_IT_Infrastructure.xlsx"

NAME_MAP = {
    "Udhailiyah": "Al Udayliyah",
    "AlKharj": "Al Kharj",
    "Al-Kharj": "Al Kharj",
    "Shaibah": "Shaybah",
    "Jua'ymah": "Ju'aymah",
}

# Separators that mark a pipeline route between two locations,
# e.g. "Abqaiq to Jazan", "Riyadh-Al Kharj", "Abqaiq\u2013Haradh".
PIPELINE_SEPARATORS = [" to ", "\u2013", "\u2014", "\u2192", "-"]


def split_pipeline(loc_raw: str) -> tuple[str, str] | None:
    for sep in PIPELINE_SEPARATORS:
        if sep in loc_raw:
            a, b = (x.strip() for x in loc_raw.split(sep, 1))
            if a and b:
                return NAME_MAP.get(a, a), NAME_MAP.get(b, b)
    return None


def _num(v) -> float:
    if v is None:
        return 0.0
    s = str(v).strip().replace(",", "").replace("SAR", "").replace("$", "").strip()
    try:
        return float(s or 0)
    except (TypeError, ValueError):
        return 0.0


def _normalize_status(v) -> str:
    raw = str(v or "").strip().lower().replace("_", " ").replace("-", " ")
    if raw in ("on hold", "onhold", "hold"):
        return "On Hold"
    if raw in ("completed", "complete", "done"):
        return "Completed"
    return "Active"


def _row_to_project(d: dict) -> dict | None:
    bi = str(d.get("BI#") or "").strip()
    if not bi:
        return None
    loc_raw = str(d.get("Location") or "").strip()
    loc_raw = NAME_MAP.get(loc_raw, loc_raw)
    pipe = split_pipeline(loc_raw)
    is_pipe = pipe is not None
    if pipe:
        from_loc, to_loc = pipe
        location = f"{from_loc} to {to_loc}"
    else:
        from_loc = to_loc = None
        location = NAME_MAP.get(loc_raw, loc_raw)

    return {
        "bi": bi,
        "scope": str(d.get("Scope") or "").strip(),
        "name": str(d.get("Project Name") or "").strip(),
        "engineer": str(d.get("Engineer") or "").strip(),
        "stage": str(d.get("Stage") or "").strip(),
        "projectStatus": _normalize_status(d.get("Project Status") or d.get("Status")),
        "era": str(d.get("ERA") or "").strip(),
        "erc": str(d.get("ERC") or "").strip(),
        "location": location,
        "fromLocation": from_loc,
        "toLocation": to_loc,
        "isPipeline": is_pipe,
        "csvArea": str(d.get("Area") or "").strip(),
        "saving": _num(d.get("Cost Saving") or d.get("Cost Savings")),
        "avoidance": _num(d.get("Cost Avoidance")),
        "focs": _num(d.get("Total FOCs")),
        "focLength": _num(d.get("FOC Length (km)")),
        "buildings": _num(d.get("Buildings")),
        "dwdm": _num(d.get("DWDM")),
        "peRouters": _num(d.get("PE Routers")),
        "switches": _num(d.get("Switches")),
        "wifiAPs": _num(d.get("Wi-Fi Access Points")),
        "users": _num(d.get("Users")),
        "rectifiers": _num(d.get("Rectifiers")),
        "generators": _num(d.get("Generators")),
        "upss": _num(d.get("UPSs") or d.get("UPS's")),
        "radioRepeaters": _num(d.get("Indoor Radio Repeaters")),
        "radioShelters": _num(d.get("Radio Shelters")),
        "radioTowers": _num(d.get("Radio Towers")),
        "ipPhones": _num(d.get("IP Phones")),
        "analogPhones": _num(d.get("Analog Phones")),
        "radioBaseStations": _num(d.get("Radio Base Stations")),
    }


def load_projects_from_csv(path: Path | None = None) -> list[dict]:
    path = path or CSV_PATH
    projects = []
    with open(path, newline="", encoding="utf-8-sig") as f:
        for d in csv.DictReader(f):
            p = _row_to_project({(k or "").strip(): v for k, v in d.items()})
            if p:
                projects.append(p)
    return projects


def load_projects_from_excel(path: Path | None = None) -> list[dict]:
    from openpyxl import load_workbook

    path = path or XLSX_PATH
    wb = load_workbook(path, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    headers = [str(h).strip() if h is not None else "" for h in rows[0]]
    projects = []
    for row in rows[1:]:
        p = _row_to_project(dict(zip(headers, row)))
        if p:
            projects.append(p)
    return projects


def load_projects() -> list[dict]:
    if CSV_PATH.exists():
        return load_projects_from_csv()
    return load_projects_from_excel()


def seed(force: bool = False) -> int:
    init_db()
    from database import list_projects

    existing = list_projects()
    if existing and not force:
        return len(existing)

    projects = load_projects()
    replace_all_projects(projects)
    if force:
        clear_cables()
        clear_custom_locations()
    return len(projects)


if __name__ == "__main__":
    n = seed(force=True)
    print(f"Seeded {n} projects from {'CSV' if CSV_PATH.exists() else 'Excel'}.")
