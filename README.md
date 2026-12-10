# GrowUp v2

Run locally: `npm install && cp .env.example .env` (add your Twelve Data key) `&& npm start` → http://localhost:3000
No key? It runs on simulated prices and labels them "SIMULATED DATA".

## Putting it online without exposing your key
The browser only ever calls `/api/...` on YOUR server. The server adds the key and talks to the data provider.
1. `git init`, commit (`.env` is in `.gitignore`, so the key never reaches GitHub).
2. Push to GitHub, then create a Web Service on Render / Railway / Fly.io from the repo.
3. Build: `npm install`, Start: `npm start`.
4. Add `TWELVEDATA_API_KEY` in the host's Environment Variables panel (not in the code).
5. Use the HTTPS URL they give you. Attach a custom domain later if you want.
Note: free hosts wipe local files on redeploy, so move `data/db.json` to a hosted database (Postgres/Supabase) when you go beyond a demo.
