# ClashFree: Smart Timetable Generator

Generates conflict-free university timetables automatically (no teacher, room or section booked twice) and lets the
admin fix them by drag and drop with live clash feedback. Built for CSC337 Advanced Web Technologies (CLO-5 and CLO-6).

## Architecture: two REST APIs

```mermaid
flowchart LR
  B[React client<br/>Vercel] -->|REST + JWT| C[Core API<br/>Express + TypeScript]
  C -->|Mongoose| D[(MongoDB Atlas)]
  C -->|axios + x-service-key| S[Scheduler API<br/>backtracking + clash check]
```

| Service | Folder | Port | Job |
|---|---|---|---|
| React client | `client/` | 5173 | UI, drag and drop, role-based pages |
| Core API | `server/` | 5000 | Users, JWT, MongoDB, CRUD. A REST server **and** a REST client of the Scheduler |
| Scheduler API | `scheduler-service/` | 5001 | Only the algorithm. No database, no login. Accepts only requests with the secret key |

## Features
- Backtracking scheduler with 5 hard rules; a failed run explains which session could not be placed and why
- Pre-flight check that finds data problems (no lab room, overloaded teacher, full section) before generating
- Drag and drop editing: every move is checked by the Scheduler (green / red) and re-checked by the server before saving; undo last move
- Roles: admin (everything), teacher and student (read-only own timetable, today's classes)
- Dashboard with charts and heatmap, System page with live status of both APIs and a live feed of calls between them
- Dark mode, mobile menu, toasts and confirm dialogs, search in tables, print / PDF and CSV export, profile and password change
- Security: bcrypt, JWT, role middleware, service key between APIs, input validation, login rate limit, security headers
- Swagger API documentation at `/api/docs`, Postman collection in `postman/`

## Endpoints
Full, interactive list: run the Core API and open **http://localhost:5000/api/docs** (OpenAPI 3).

### Core API (`:5000/api`)
| Method | Route | Purpose | Access |
|---|---|---|---|
| POST | /auth/register, /auth/login | Sign up, log in, receive JWT (rate limited) | Public |
| PUT | /account/password | Change own password | Logged in |
| GET POST PUT DELETE | /teachers, /rooms, /sections, /courses, /users | CRUD (validated) | Admin |
| POST | /timetable/generate | Load data, call Scheduler `/generate`, save entries | Admin |
| POST | /timetable/check | Call Scheduler `/check` for one move | Admin |
| PUT | /timetable/entry/:id | Re-check on the server, then save the move | Admin |
| GET | /timetable/me, /teacher/:id, /room/:id, /section/:name | Read timetables | Logged in |
| GET | /system/status, /system/activity, /dashboard/stats | Monitoring and statistics | Admin |
| GET | /health, /docs, /openapi.json | Health check and documentation | Public |

### Scheduler API (`:5001`)
| Method | Route | Purpose | Access |
|---|---|---|---|
| GET | /health | Is the service alive | Open |
| POST | /generate | Backtracking generator | Service key |
| POST | /check | Validate one move against the 5 hard rules | Service key |

## Run locally
1. `scheduler-service`: `npm install`, copy `.env.example` to `.env` (set `SERVICE_KEY`), `npm run dev`
2. `server`: `npm install`, copy `.env.example` to `.env`, `npm run seed`, `npm run dev`
3. `client`: `npm install`, `npm run dev`, open http://localhost:5173

Demo logins (from the seed): `admin@clashfree.com / admin123`, `student7a@clashfree.com / student123`.

## Testing
| What | Command | Covers |
|---|---|---|
| Scheduler self-test | `cd scheduler-service; npm test` | generate, clash detection, impossible lab |
| Server unit tests | `cd server; node tests/run-all.js` | input validation, rate limiter, security headers, heatmap, activity log |
| Full system check | `node smoke-test.js` (servers running) | security and roles, API-to-API link, then re-verifies every hard rule on the finished timetable and that a clashing move is refused and not saved |
| API tests | import `postman/ClashFree.postman_collection.json` into Postman and run the collection | auth, CRUD, 401/403/409, timetable |

## Deployment
See `DEPLOYMENT.md` (Render for both APIs, Vercel for the client, MongoDB Atlas). `node deploy-prep.js` checks that everything is ready.
