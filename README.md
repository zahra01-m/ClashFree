<div align="center">

# ClashFree: Smart University Timetable Generator

**Full-stack MERN + TypeScript app that builds clash-free timetables automatically**

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)

![ClashFree login screen](docs/screenshots/login.png)

</div>

## Overview

Scheduling classes by hand easily double-books a teacher, room or section. ClashFree generates the timetable with a backtracking algorithm and checks every manual change before saving it.

**My role:** solo developer (UI, REST APIs, database, scheduling algorithm), built for CSC337 Advanced Web Technologies.

## Highlights

- **Constraint-based scheduling:** backtracking algorithm with 5 hard rules
- **Two REST APIs:** the Core API handles users and data; a separate Scheduler API runs the algorithm, protected by a service key
- **Drag-and-drop editing:** live green/red clash feedback, server-side re-check and undo
- **Helpful failures:** pre-flight checks and messages that name the session that could not be placed
- **Role-based access:** admin, teacher and student
- **Security:** JWT, bcrypt, role middleware, input validation, login rate limiting, security headers
- **Extras:** analytics dashboard, system status page, dark mode, print/PDF and CSV export

## Screenshots

### Timetable generator
![Generated timetable with drag and drop grid](docs/screenshots/timetable.png)

### Admin dashboard
![Dashboard with charts and heatmap](docs/screenshots/dashboard.png)

| Manage data | System status |
|---|---|
| ![Manage teachers, rooms, sections and courses](docs/screenshots/manage-data.png) | ![Live status of both APIs](docs/screenshots/system.png) |
| **Dark mode** | **Student view** |
| ![Dashboard in dark mode](docs/screenshots/dashboard-dark.png) | ![Student timetable](docs/screenshots/student-view.png) |
| **Login** | **Register** |
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, dnd-kit, Axios |
| Backend | Node.js, Express, TypeScript, REST API, JWT, bcrypt |
| Database | MongoDB, Mongoose |
| Testing and docs | Custom test scripts, Postman, Swagger / OpenAPI |
| Deployment config | Render, Vercel, MongoDB Atlas |

## Architecture

```mermaid
flowchart LR
  B[React client] -->|REST + JWT| C[Core API :5000]
  C -->|Mongoose| D[(MongoDB)]
  C -->|REST + service key| S[Scheduler API :5001]
```

## API overview

| Method | Route | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Sign up and log in | Public |
| CRUD | `/api/teachers`, `/api/rooms`, `/api/sections`, `/api/courses`, `/api/users` | Manage data | Admin |
| POST | `/api/timetable/generate` | Generate timetable | Admin |
| PUT | `/api/timetable/entry/:id` | Validate and save a move | Admin |
| GET | `/api/timetable/me` | Own timetable | Logged in |

Full interactive docs: `http://localhost:5000/api/docs`

## Getting started

**Requirements:** Node.js and MongoDB (local or Atlas).

```bash
git clone https://github.com/zahra01-m/ClashFree.git
cd ClashFree
```

Run each service in its own terminal. First copy `.env.example` to `.env` in each folder.

```bash
# 1. Scheduler API (set SERVICE_KEY)
cd scheduler-service && npm install && npm run dev

# 2. Core API (set MONGO_URI, JWT_SECRET; SCHEDULER_KEY must equal SERVICE_KEY)
cd server && npm install && npm run seed && npm run dev

# 3. Client
cd client && npm install && npm run dev
```

Open `http://localhost:5173`.

> **Warning:** `npm run seed` deletes existing users and timetable data before adding demo data. Use it only on a development database.

| Demo role (local seed) | Email | Password |
|---|---|---|
| Admin | admin@clashfree.com | admin123 |
| Teacher | ali@clashfree.com | teacher123 |
| Student | student7a@clashfree.com | student123 |

## Testing

```bash
cd scheduler-service && npm test       # generation and clash detection
cd server && node tests/run-all.js     # server unit tests
node smoke-test.js                     # end to end, with all services running
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for deployment steps.

## Author

**Zahra Mushtaq**, final-year BSCS student and Flutter developer

[GitHub](https://github.com/zahra01-m) · [LinkedIn](https://www.linkedin.com/in/zahra-mushtaq-)
