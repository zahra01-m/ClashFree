# Deployment guide (Render x2 + Vercel + Atlas)

Order matters: Scheduler first, then Core API, then client.

## 0. Before you start
- Code must be on GitHub in ONE repo with folders `client/`, `server/`, `scheduler-service/`.
- Add a `.gitignore` in the repo root with these lines, so passwords never reach GitHub:
  ```
  node_modules
  dist
  .env
  ```
- Atlas: Network Access must allow `0.0.0.0/0`.

## 1. Make both APIs buildable
In `scheduler-service/package.json` and `server/package.json`, "scripts" must contain `build` and `start`.
Scheduler already has them. For `server`, check and add if missing:
```
"build": "tsc",
"start": "node dist/server.js"
```
Test on your PC inside `server`: `npm run build` then `npm start`. If `dist/server.js` is not found, look in
`dist/` for where `server.js` landed (for example `dist/src/server.js`) and fix the path in `start`.

## 2. CORS and port in server/src/server.ts
Find the line with `cors(` and make it:
```ts
app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(','), credentials: true }));
```
Make sure it listens with `process.env.PORT` (Render gives the port):
```ts
const PORT = Number(process.env.PORT) || 5000;
```

## 3. Push to GitHub
```powershell
cd $HOME\Desktop\ClashFree
git init
git add .
git commit -m "ClashFree"
```
Create an empty repo on github.com, then run the two lines GitHub shows (`git remote add origin ...` and `git push -u origin main`).

## 4. Render: Scheduler API (first)
1. render.com > New > Web Service > pick your repo.
2. Root Directory `scheduler-service`. Build `npm install --include=dev && npm run build`. Start `npm start`. Free plan.
3. Environment: `SERVICE_KEY` = a long random string.
4. Deploy. Open `https://<name>.onrender.com/health`: you should see `status: ok`. Copy this URL.

## 5. Render: Core API
1. New > Web Service, same repo. Root Directory `server`. Same build and start commands.
2. Health Check Path `/api/health`.
3. Environment:
   - `MONGO_URI` = your Atlas string (with `/clashfree`)
   - `JWT_SECRET` = long random string
   - `SCHEDULER_URL` = the Scheduler URL from step 4, no trailing slash
   - `SCHEDULER_KEY` = exactly the same as the Scheduler's `SERVICE_KEY`
   - `SCHEDULER_TIMEOUT_MS` = 60000
   - `CLIENT_URL` = fill in after step 6 (temporarily `http://localhost:5173`)
4. Deploy and open `https://<core>.onrender.com/api/health`.
5. Load demo data once from your PC: put the Atlas string in `server/.env` and run `npm run seed`
   (it is the same database the deployed server uses).

## 6. Vercel: client
1. vercel.com > Add New > Project > your repo. Root Directory `client`. Framework Vite.
2. Environment variable: `VITE_API_URL` = `https://<core>.onrender.com/api`
3. Deploy. Copy the Vercel URL.
4. Back on Render (Core API) set `CLIENT_URL` to the Vercel URL (no trailing slash) and let it redeploy.

## 7. Test the two-API link in production
Log in as admin. In the navbar, both dots must be green. Then Generate a timetable.
- Scheduler dot red + "did not answer in time": free tier is sleeping. Wait 30-60 s and click the status button.
- "rejected the key": `SCHEDULER_KEY` and `SERVICE_KEY` differ.
- Login works but data calls fail in the browser console with a CORS error: `CLIENT_URL` is wrong.

Free Render services sleep after 15 minutes. Open both /health URLs 2 minutes before your presentation.
