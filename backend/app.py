"""PCG Non-IT Capital Projects — Flask backend + static frontend."""
from __future__ import annotations

import uuid
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

import database as db
from seed import seed

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "frontend"

app = Flask(__name__, static_folder=str(FRONTEND), static_url_path="")
CORS(app)


@app.before_request
def _ensure_seeded():
    # Lazy seed on first request if DB empty
    if not getattr(app, "_seeded", False):
        seed(force=False)
        app._seeded = True


@app.get("/")
def index():
    return send_from_directory(FRONTEND, "index.html")


@app.get("/api/health")
def health():
    return jsonify({"ok": True})


@app.get("/api/state")
def get_state():
    return jsonify(db.dump_state())


@app.post("/api/reset")
def reset_state():
    n = seed(force=True)
    return jsonify({"ok": True, "projects": n, "state": db.dump_state()})


@app.post("/api/sync")
def sync_state():
    payload = request.get_json(force=True) or {}
    state = db.sync_state(
        payload.get("projects") or [],
        payload.get("focCables") or [],
        payload.get("customLocations") or [],
    )
    return jsonify({"ok": True, "state": state})


@app.get("/api/projects")
def get_projects():
    return jsonify(db.list_projects())


@app.post("/api/projects")
def create_project():
    data = request.get_json(force=True) or {}
    bi = str(data.get("bi") or "").strip()
    if not bi:
        return jsonify({"error": "BI# is required"}), 400
    if db.get_project(bi):
        return jsonify({"error": f"Project {bi} already exists"}), 409
    saved = db.upsert_project(data)
    return jsonify(saved), 201


@app.put("/api/projects/<bi>")
def update_project(bi: str):
    if not db.get_project(bi):
        return jsonify({"error": "Not found"}), 404
    data = request.get_json(force=True) or {}
    data["bi"] = bi
    return jsonify(db.upsert_project(data))


@app.delete("/api/projects/<bi>")
def remove_project(bi: str):
    if not db.delete_project(bi):
        return jsonify({"error": "Not found"}), 404
    return "", 204


@app.post("/api/projects/bulk")
def bulk_projects():
    payload = request.get_json(force=True) or {}
    projects = payload.get("projects") or []
    saved = []
    for p in projects:
        if not p.get("bi"):
            continue
        saved.append(db.upsert_project(p))
    return jsonify({"saved": len(saved), "projects": saved})


@app.get("/api/foc-cables")
def get_cables():
    return jsonify(db.list_cables())


@app.post("/api/foc-cables")
def create_cable():
    data = request.get_json(force=True) or {}
    if not data.get("from") or not data.get("to"):
        return jsonify({"error": "from and to are required"}), 400
    if not data.get("id"):
        data["id"] = "foc-" + uuid.uuid4().hex[:10]
    return jsonify(db.upsert_cable(data)), 201


@app.delete("/api/foc-cables/<cid>")
def remove_cable(cid: str):
    if not db.delete_cable(cid):
        return jsonify({"error": "Not found"}), 404
    return "", 204


@app.get("/api/locations/custom")
def get_custom_locations():
    return jsonify(db.list_custom_locations())


@app.post("/api/locations/custom")
def create_custom_location():
    data = request.get_json(force=True) or {}
    if not data.get("name") or not data.get("area"):
        return jsonify({"error": "name and area are required"}), 400
    if not data.get("id"):
        slug = "".join(ch if ch.isalnum() else "-" for ch in data["name"].lower()).strip("-")
        data["id"] = f"custom-{slug}-{uuid.uuid4().hex[:6]}"
    return jsonify(db.upsert_location(data)), 201


@app.delete("/api/locations/custom/<lid>")
def remove_custom_location(lid: str):
    if not db.delete_location(lid):
        return jsonify({"error": "Not found"}), 404
    return "", 204


def main():
    import os
    db.init_db()
    seed(force=False)
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "5050"))
    print(f"PCG dashboard → http://{host}:{port}")
    app.run(host=host, port=port, debug=os.environ.get("FLASK_DEBUG") == "1")


if __name__ == "__main__":
    main()
