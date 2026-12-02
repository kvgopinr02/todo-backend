# Daily Progress Tracker — Backend (`todo-backend`)

Node.js + Express backend for the To-Do & Habit Tracker using per-user JSON files stored on a Render Persistent Disk (`/data/users/`).

## Features

- Random private access code generation (`CG-XXXXXX`)
- Atomic per-user JSON file creation, reading, and updating
- Path traversal protection & strict code validation
- Rate limiting & restricted CORS (`FRONTEND_URL`)
- Task management with dynamic sub-options and time windows
- Daily completion records (`pending`, `completed`, `missed`, `skipped`)
- Sleep & Mood tracking records

## Local Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Default local port: `10000`.

## Environment Variables

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Server port | `10000` |
| `FRONTEND_URL` | Allowed frontend origin(s), comma-separated | `https://todo-frontend.onrender.com` |
| `DATA_DIR` | Directory where user JSON files live | `/data/users` |

## Render Deployment

1. Push this repository (`todo-backend`) to GitHub.
2. Create a **Render Web Service** pointing to `todo-backend`:
   - Build Command: `npm install`
   - Start Command: `npm start`
3. Attach a **Persistent Disk**:
   - Name: `todo-data`
   - Mount Path: `/data`
4. Set environment variables:
   - `PORT=10000`
   - `DATA_DIR=/data/users`
   - `FRONTEND_URL=https://your-frontend.onrender.com`
5. Verify health check at `GET /api/health`.
