# BLOODBRIDGE — Emergency Blood Dispatch & Medical Fundraisers

A responsive, real-time community response command center for emergency blood requests, verified volunteer donors, and transparent medical fundraisers in Visakhapatnam.

## Features

- **Emergency Blood Dispatch (SOS)** — Broadcast urgent blood requests with hospital, blood group, units needed, urgency level (`Critical`, `Urgent`, `High`, `Normal`), contact details, click-to-copy phone number, one-tap `tel:` call, fulfill/reopen workflow, and live dispatch response feed.
- **Medical Fundraisers** — Launch campaigns with category, org details, goal amount in INR (`₹`), summary, and animated progress bars. Includes a full **Contribute** modal with quick preset amounts (`₹500`–`₹5,000`) and recent contributions feed.
- **Verified Volunteers Registry** — Searchable directory of donors with blood group badges, neighborhood, donation counts, live availability status cycling (`Available` / `Online` / `Active` / `Busy`), and quick call/copy controls.
- **Interactive ABO/Rh Compatibility Guide** — Click any blood group to highlight who it can donate to and receive from, and jump straight to filtering the dashboard.
- **Smart Dual-Mode Persistence**:
  - **Live API Mode**: Automatically connects to the included FastAPI backend (`main.py`) when running locally or via `VITE_API_URL`.
  - **Local Sync Mode**: When deployed statically on GitHub Pages with no backend server, all actions persist smoothly in browser `localStorage` so every feature works end-to-end.
- **GitHub Pages Ready** — Automated CI/CD deployment via GitHub Actions on every push to `main`.

## Local Development

### 1. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

### 2. Backend API (Optional — FastAPI)

```bash
pip install -r requirements.txt
uvicorn main:app --reload
```

The API runs at `http://127.0.0.1:8000` (docs at `http://127.0.0.1:8000/docs`). Once running, refresh the frontend and the header pill will switch automatically from **Local Sync** to **Live API**.

## Deploy to GitHub Pages

1. Push this repository to GitHub on the `main` branch.
2. In your GitHub repo, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. The workflow in `.github/workflows/deploy.yml` will build `frontend/dist` and publish your live site automatically.
