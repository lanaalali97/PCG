# Public hosting guide (PCG Dashboard)

You do **not** have to stay on localhost. Public hosting is permanent and you can update it anytime.

This project is already prepared for cloud deploy (`Procfile`, `render.yaml`, `gunicorn`).

---

## Recommended: Render.com (free)

### A. One-time setup

1. Create a free account: https://render.com  
2. Create a free GitHub account if you don’t have one: https://github.com  
3. Put this project on GitHub:
   - On your Mac, open **GitHub Desktop** or go to github.com → **New repository**
   - Name it e.g. `pcg-non-it-dashboard`
   - Upload / push the folder `/Users/lana/pcg-non-it-dashboard`  
     (exclude `backend/data/pcg.db` if present — it’s in `.gitignore`)

4. In Render:
   - **New** → **Web Service**
   - Connect the GitHub repo
   - Settings:
     - **Runtime:** Python
     - **Build command:** `pip install -r backend/requirements.txt`
     - **Start command:** `cd backend && gunicorn -b 0.0.0.0:$PORT app:app`
   - Click **Create Web Service**

5. When the deploy finishes, Render gives you a public link like:

   `https://pcg-non-it-dashboard.onrender.com`

   That is your public site — share it with anyone.

### B. Future edits (not one-time!)

1. Edit files on your Mac  
2. Push to GitHub  
3. Render redeploys automatically  
4. Same public URL updates  

Localhost is only for testing; the public link is what others use.

---

## Alternative: PythonAnywhere

1. Sign up: https://www.pythonanywhere.com  
2. Upload the project (Files tab)  
3. Create a Web app → Manual config → Flask  
4. Point the WSGI file at `backend/app.py` (`app` object)  
5. Reload — you get `https://yourusername.pythonanywhere.com`

---

## Important notes

| Topic | Detail |
|-------|--------|
| Free tier sleep | Render free apps sleep after idle; first open can take ~30s |
| Database | SQLite on free hosts may reset on redeploy unless you add a persistent disk |
| Security | Current Editor/Viewer has no password — fine for internal demo; add auth before sensitive data |
| Updates | Redeploy as often as you want — hosting is not “once only” |

---

## What was prepared in this repo

- `Procfile` — start command for PaaS  
- `render.yaml` — Render blueprint  
- `backend/requirements.txt` — includes `gunicorn`  
- App listens on `0.0.0.0` and `$PORT` for cloud  

After you create the GitHub repo + Render service, send me the public URL if you want help verifying it.
