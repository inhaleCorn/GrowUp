# GrowUp - Real-Time Market & Portfolio Companion

GrowUp is a web application for exploring market data, tracking investments, and managing portfolio workflows with a server-side API proxy and automatic simulated-data fallback. API credentials stay strictly on the server or in local `.env` files—never exposed in browser code or committed to Git—while visitors or local developers can run the app immediately even without a live data key.

## Project Documentation Directory

To navigate the technical details of the GrowUp project, refer to the following sections and reference guides:

### Security & Environment Architecture
Detailed overview of credential isolation and safe local/cloud configuration:
- Environment & Key Handling (`.env`, `.env.example`, `.gitignore` rules)
- Server-Side API Proxy (`/api/...` routes shielding `TWELVEDATA_API_KEY` from the browser)
- Simulated Data Fallback ("SIMULATED DATA" mode when no API key is configured)
- Deployment Secrets & Persistence (`process.env.PORT`, host environment variables, `data/db.json` caveats)

### Data & Persistence Architecture
Overview of market data flow, client assets, and local storage:
- Data Flow Diagram (Browser UI → `/api/...` routes → Twelve Data API or simulated price generator)
- Application Modules & Files (`server.js`, `package.json`, `public/`, `data/`)
- Persistence Patterns (Local JSON/data handling vs. hosted databases on ephemeral hosts)
- Runtime Modes (Live market data mode vs. simulated fallback mode)

### API & Local Setup Reference
Technical setup steps and runtime behavior for local development and hosting:
- Local Quickstart (`npm install`, `.env` setup, `npm start` on `http://localhost:3000`)
- Environment Variables (`TWELVEDATA_API_KEY`, `PORT`)
- Hosting & Deployment (Render, Railway, Fly.io build/start commands and free-tier notes)

## Key Features

- **Server-Proxied Market Data:** Browser clients call `/api/...` endpoints on your Node.js server rather than calling external data providers directly, keeping `TWELVEDATA_API_KEY` off the client.
- **Zero-Friction Simulated Fallback:** If no `TWELVEDATA_API_KEY` is provided, the app runs on simulated prices and explicitly labels them as `"SIMULATED DATA"`.
- **Safe Secret Isolation:** `.env` is ignored via `.gitignore` and never tracked in Git history, while `.env.example` documents expected environment variables without exposing secrets.
- **Single-Command Local Startup:** Runs locally with standard Node.js tooling (`npm install` and `npm start`) on `http://localhost:3000`.
- **Cloud-Ready Node Entrypoint:** Designed to deploy cleanly to Node.js web hosts (such as Render, Railway, or Fly.io) using `npm install` and `npm start`.

## Technology Stack

### Backend & Runtime
- **Runtime:** Node.js
- **Server Entrypoint:** `server.js` (serves static assets from `public/` and exposes `/api/...` routes)
- **Package & Script Runner:** npm (`package.json`, `package-lock.json`)
- **Market Data Provider:** Twelve Data API (`TWELVEDATA_API_KEY`, with built-in simulated fallback)

### Frontend & Storage
- **Frontend Assets:** HTML/CSS/JS served from `public/` (including `public/index.html` and `public/logo.png`)
- **Configuration Templates:** `.env.example` and `.gitignore`
- **Local Data Directory:** `data/` (tracked with `data/.gitkeep`; ephemeral on free cloud hosts unless backed by a hosted database)

## User & Developer Workflow

The lifecycle of running and sharing GrowUp spans local setup, secret isolation, and deployment:

1. **Local Setup & Key Configuration**
   - Clone the repository and install dependencies with `npm install`.
   - Copy `.env.example` to `.env` (`cp .env.example .env` on macOS/Linux or `copy .env.example .env` in PowerShell).
   - Add your `TWELVEDATA_API_KEY` to `.env` for live market data—or leave it unset to run with simulated prices labeled `"SIMULATED DATA"`.
2. **Safe Git Workflow**
   - Stage and commit changes (`git add .`, `git commit -m "..."`, `git push origin main`).
   - `.env` remains local and excluded by `.gitignore`; `.env.example` and `.gitignore` are committed safely.
3. **Server-Side Data Request Lifecycle**
   - The browser requests data from `/api/...` on the GrowUp server.
   - The server reads `TWELVEDATA_API_KEY` from the environment when present to fetch data, or returns simulated data marked `"SIMULATED DATA"` when absent.
4. **Cloud Deployment**
   - Connect the GitHub repository to a Node.js host (such as Render, Railway, or Fly.io).
   - Set build command to `npm install`, start command to `npm start`, and add `TWELVEDATA_API_KEY` in the host's Environment Variables panel.
   - Note that free hosting tiers can wipe local files on redeploy, so move persistent records (such as `data/db.json`) to a hosted database (such as Postgres or Supabase) beyond a demo.

## Repository Structure

Below are the key files and folders in the codebase:

```text
├── data/
│   └── .gitkeep                 # Keeps the data directory tracked in Git
├── public/
│   ├── index.html               # Main frontend entry page
│   └── logo.png                 # Application logo asset
├── .env.example                 # Template of expected environment variables
├── .gitignore                   # Ignores .env, node_modules, and local artifacts
├── package-lock.json            # Exact locked dependency tree
├── package.json                 # Project metadata, dependencies, and npm scripts
├── README.md                    # Project overview and setup documentation
└── server.js                    # Node.js server, /api/... routes, and static file serving
```

Setup & Local Development
Follow these steps to run GrowUp locally:

1. Prerequisites
Make sure you have Node.js and npm installed on your machine.

2. Environment Configuration
Copy .env.example to .env and add your Twelve Data key if you want live data:

Code snippet
TWELVEDATA_API_KEY=your_twelvedata_api_key_here
PORT=3000
No API key? GrowUp still runs and uses simulated prices labeled "SIMULATED DATA".

3. Install Dependencies
Install project packages:
```
npm install
```

4. Start the Server
Start the application and open http://localhost:3000 in your browser:
```
npm start
```
### Security & Deployment Notes
Never hardcode TWELVEDATA_API_KEY inside public/ or commit .env to Git.

When deploying to Render, Railway, or Fly.io, configure TWELVEDATA_API_KEY in the hosting provider's environment variables dashboard and ensure server.js listens on process.env.PORT || 3000.

You can paste this directly into `README.md`, then stage, commit, and push it to `main` whenever yo
