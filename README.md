# Non-IT Capital Projects Dashboard (PCG)

Browser-based management platform for Non-IT capital projects — **frontend + Flask/SQLite backend**.

## Docs

| Document | Contents |
|----------|----------|
| [CODE_DOCUMENTATION.md](./CODE_DOCUMENTATION.md) | **Code** — architecture, files, APIs, how to edit |
| [DOCUMENTATION.md](./DOCUMENTATION.md) | Product features & user guide |
| [HOSTING.md](./HOSTING.md) | Public deploy (Render, etc.) |

## Quick start

```bash
pip install -r backend/requirements.txt
python3 run.py
```

Open **http://127.0.0.1:5050**

## Layout

| Path | Contents |
|------|----------|
| `frontend/` | HTML, CSS, JS, assets |
| `backend/` | Flask API, SQLite, Excel seed |
| `run.py` | Starts the server |

## Access

- **PCG Editor** — full edit / import  
- **Executive Viewer** — read-only  

## Charts

Projects per area · Projects per engineer · Cost savings per year · Cost avoidance per year · Projects by stage  

*(Total Benefit is not shown anywhere in the UI.)*
