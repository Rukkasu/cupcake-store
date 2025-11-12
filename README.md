# Cupcake Store — v6 (Postgres-ready)

This package is the v6 of the Cupcake Store project prepared to run with **Postgres** (managed DB or local).
It includes frontend, backend (Node/Express) and helper scripts for migration.

## What is inside
- `server.js` — Node + Express server using `pg` pool and reading `process.env.DATABASE_URL`.
- `public/` — frontend files: `index.html`, `admin.html`, `styles.css`, `app.js`, `admin.js`, `cupcake-icon.svg`.
- `migrate-from-sqlite.sh` — helper script (Linux/WSL/macOS) that exports CSV from `data.sqlite` and tries to import into Postgres using `psql` (you must have `sqlite3` and `psql` installed).
- `migrate-from-sqlite-windows.ps1` — PowerShell variant for Windows environments (uses `sqlite3` and `psql`).
- `README.md` — this file.

## Quick start (local, using Docker Postgres)
1. Start a local Postgres with Docker:
   ```bash
   docker run --name pg-cupcakes -e POSTGRES_PASSWORD=pass -e POSTGRES_USER=user -e POSTGRES_DB=cupcake_db -p 5432:5432 -d postgres
   ```
2. Set the environment variable and start the app:
   - Linux / WSL / macOS:
     ```bash
     export DATABASE_URL="postgres://user:pass@localhost:5432/cupcake_db"
     npm install
     npm start
     ```
   - Windows PowerShell:
     ```powershell
     $env:DATABASE_URL = "postgres://user:pass@localhost:5432/cupcake_db"
     npm install
     npm start
     ```
3. Open the app at: http://localhost:3000 and admin at http://localhost:3000/admin.html (password: `admin123`).

## Deploying to Render / Railway / Supabase (managed Postgres)
1. Push your project to GitHub (repo).
2. Create a Postgres database on the provider (Render/Railway/Supabase) and copy the `DATABASE_URL`.
3. Create a Web Service on the provider and connect your GitHub repo.
4. Add environment variables in the service:
   - `DATABASE_URL` = (connection string from provider)
   - `ADMIN_PASSWORD` = (optional, default `admin123`)
   - `USE_SSL` = `true`  (if provider requires SSL; if you get SSL errors try setting this)
5. Start the service. The server will auto-create tables on first run.
6. (Optional) Migrate existing SQLite data using the migration scripts below.

## Migrating data from SQLite (if you have `data.sqlite`)
### Linux / WSL / macOS (migrate-from-sqlite.sh)
1. Ensure `sqlite3` and `psql` are installed and `DATABASE_URL` points to your Postgres.
2. Run:
   ```bash
   bash migrate-from-sqlite.sh
   ```
This script will create `cupcakes.csv` and `orders.csv` from `data.sqlite` and then run `psql "\copy ..."` to import to Postgres.

### Windows (PowerShell) (migrate-from-sqlite-windows.ps1)
1. Ensure `sqlite3` and `psql` are available in PATH.
2. Run the script in PowerShell after setting `$env:DATABASE_URL`.

## Notes / troubleshooting
- If you see connection refused, check `DATABASE_URL` and that the Postgres instance allows connections from your IP.
- If you see SSL errors, set `USE_SSL=true` in env (and provider often recommends this).
- The server creates the tables automatically on startup.
