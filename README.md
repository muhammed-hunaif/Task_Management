# TaskFlow: Task Management System (MERN)

A full-stack task management app with role-based access control.

- **Admins** create, edit, delete and assign tasks to employees, and see every task.
- **Employees** see only the tasks assigned to them and can update only their status.

**Stack:** React (Vite), Tailwind CSS v4, React Router, Axios · Node.js, Express · MongoDB Atlas with Mongoose · JWT and bcrypt

---

## Features

| Area | Details |
|---|---|
| Auth | Register and login, bcrypt password hashing. Short-lived **access token (15m) kept in memory** and **refresh token (7d) in an HttpOnly cookie**. Refresh tokens are rotated on every use, stored hashed in the database, revoked on logout, and reuse of an old token is detected. Admin and Employee roles, protected routes on frontend and backend |
| Dashboard | Total, Pending, In Progress and Completed counts from a MongoDB aggregation. Admins see all tasks, employees see their own. Also shows the completion rate and recent tasks |
| Tasks | Fields: title, description, priority (Low/Medium/High), status (Pending/In Progress/Completed), dueDate, assignedTo (User ref), createdBy (User ref), timestamps |
| Permissions | Only an admin can create, edit or delete a task. An employee can `PATCH` the status of their own tasks only |
| List | Search by title (case-insensitive, regex-escaped). Filter by status, priority and assigned employee. Server-side pagination (`page`, `limit`, returns `totalPages`) and sorting |
| Backend | REST API, express-validator on every input, central error handler (validation, CastError, duplicate key, JWT errors), `protect` (JWT) and `authorize('Admin')` middleware, CORS allow-list from `CLIENT_URL` |
| Frontend | Responsive layout (table on desktop, cards on mobile), login and register pages, 4 stat cards, task table with debounced search, filters and pagination, create/edit modal (admin), status dropdown (employee), delete confirmation, logout |

There is no dummy data. Everything comes from MongoDB.

---

## Project structure

```
Task Management System/
├── backend/
│   ├── config/         db.js (Mongo connection), constants.js (roles, statuses, priorities)
│   ├── models/         User.js, Task.js
│   ├── controllers/    authController, taskController, userController, dashboardController
│   ├── routes/         authRoutes, taskRoutes, userRoutes, dashboardRoutes
│   ├── middleware/     auth.js (protect, authorize), validate.js, errorHandler.js
│   ├── validators/     authValidators.js, taskValidators.js (express-validator chains)
│   ├── services/       sessionService.js (create / rotate / revoke refresh-token sessions)
│   ├── utils/          ApiError, asyncHandler, tokens.js (sign/verify/hash), refreshCookie.js
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/        axios.js (instance and interceptors), auth.js, tasks.js, users.js, dashboard.js
│   │   ├── context/    AuthContext.jsx
│   │   ├── components/ Layout, ProtectedRoute, PublicOnlyRoute, StatCard, TaskForm, TaskFilters, Pagination, Modal, Badges, Alert, Spinner
│   │   ├── pages/      Login, Register, Dashboard, Tasks, NotFound
│   │   └── hooks/      useDebounce.js
│   ├── vercel.json     (SPA rewrite so deep links like /tasks work)
│   └── .env.example
├── postman/Task-Management-System.postman_collection.json
└── README.md
```

---

## Architecture

```
React SPA (Vercel)  ──HTTPS: Bearer access token + HttpOnly refresh cookie──▶  Express API (Render)  ──Mongoose──▶  MongoDB Atlas
   AuthContext (token in memory)                 cors(credentials) → json → cookieParser → routes
   Axios interceptors (single-flight refresh)    route: protect → authorize → validators → validate → controller
                                                 errors → central errorHandler → { success:false, message, code?, errors? }
```

- **Request pipeline.** Each route runs `protect`, which verifies the JWT and loads the user into `req.user`. Admin-only routes then run `authorize('Admin')`. Next come the express-validator rules and `validate`, which returns a 400 with field errors. Controllers are wrapped in `asyncHandler`, so any thrown `ApiError` or Mongoose error reaches the single `errorHandler`, which normalises the response shape.
- **Authorization is enforced on the server.** For employees, `GET /tasks` always forces `assignedTo = req.user._id` and ignores any `assignedTo` query. `GET /tasks/:id` and `PATCH /tasks/:id/status` check ownership. The UI hides admin controls, but the backend never relies on that.
- **Data model.** `Task.assignedTo` and `Task.createdBy` reference `User` and are populated with `name` and `email` in responses. Compound indexes on `{assignedTo, status}` and `{status, priority}` back the filters and dashboard counts. Passwords are hashed in a `pre('save')` hook, use `select: false`, and are removed in `toJSON`.
- **Dashboard.** A single `$match` and `$group by status` aggregation, scoped by role.
- **Frontend auth.** Nothing is stored in `localStorage` or `sessionStorage`. `ProtectedRoute` and `PublicOnlyRoute` gate the pages. See the token lifecycle below.
- **Admin sign-up.** Anyone can register as an Employee. Registering as an Admin requires `adminKey` to match `ADMIN_SIGNUP_KEY`, which stops anyone from making themselves an admin.

### Authentication: access token + refresh token

| | Access token | Refresh token |
|---|---|---|
| Lifetime | 15 minutes (`ACCESS_TOKEN_EXPIRES_IN`) | 7 days, sliding (`REFRESH_TOKEN_EXPIRES_IN`) |
| Where it lives | JS memory only (module variable in `api/axios.js`) | `HttpOnly` cookie `tms_refresh`, `SameSite=Lax`, `Secure` in production, `Path=/api/auth` |
| Signed with | `JWT_SECRET` | `JWT_REFRESH_SECRET` (different secret, so neither token can stand in for the other) |
| Sent as | `Authorization: Bearer …` on every API call | Automatically by the browser, only to `/api/auth/refresh` and `/api/auth/logout` |
| Server state | None (stateless) | `User.sessions[]` holds one entry per device: `{ _id (sid), tokenHash (SHA-256), prevTokenHash, rotatedAt, expiresAt, userAgent }` |

**Flows**

1. **Login/register.** The server creates a session, sets the refresh cookie, and returns `{ accessToken, user }`. Logging in again from the same browser revokes that browser's previous session.
2. **Page load.** `AuthContext` silently calls `POST /auth/refresh`. If the cookie is valid, the session is restored without a login screen. The call is single-flight, so React StrictMode's double effect still sends one request.
3. **Expired access token.** The API returns `401 { code: "TOKEN_EXPIRED" }`. The Axios response interceptor makes **one** shared refresh call. Every request that failed meanwhile waits on that same promise (the queue), then each is retried once with the new token. Requests that raced with an already-finished refresh are retried with the new token without refreshing again.
4. **Rotation.** Each refresh atomically swaps the stored hash (a compare-and-set `updateOne`), so a refresh token works once.
   - **Concurrent refreshes** (for example two tabs at once). A token that was rotated less than `REFRESH_REUSE_GRACE_SECONDS` (30s) ago still gets a new access token, but no new cookie. The browser already has the rotated cookie.
   - **Reuse detection.** Presenting an old token after the grace window is treated as theft. The whole session is revoked, which logs out both the attacker and the victim on that session.
5. **Logout.** `POST /auth/logout` removes the session from the database and clears the cookie. Other tabs are logged out instantly through a `BroadcastChannel`, so their in-memory tokens are dropped.
6. **Refresh failure.** The user is logged out only if the server rejects the refresh token (401/403). A network error does not log the user out.

**CSRF.** The refresh cookie is `SameSite=Lax` and limited to `/api/auth`, so other sites cannot make the browser attach it to a POST. In addition, CORS rejects any browser request whose `Origin` is not in `CLIENT_URL`, before the route runs. Every other endpoint needs the Bearer header, which a cross-site page cannot set.

---

## Local setup

**Prerequisites:** Node.js 18 or later (20+ recommended), and a MongoDB Atlas cluster or a local MongoDB.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
# edit .env (see the table below)
npm run dev               # or: npm start
```

The API runs at `http://localhost:5000/api`. Check `http://localhost:5000/api/health`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev
```

The app runs at `http://localhost:5173`.

### 3. First run

1. Go to **Register**, choose **Admin**, and enter the `ADMIN_SIGNUP_KEY` value as the Admin key.
2. Log out and register one or more **Employee** accounts. Employees must exist before tasks can be assigned.
3. Log in as the admin and create tasks. Log in as an employee and update their status.

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `PORT` | no | `5000` | Port to listen on. Render sets this automatically |
| `NODE_ENV` | no | `development` / `production` | Controls stack traces and log format |
| `MONGO_URI` | **yes** | `mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/taskmanager?retryWrites=true&w=majority` | Atlas connection string, including the DB name |
| `JWT_SECRET` | **yes** | long random string | Signs access tokens |
| `JWT_REFRESH_SECRET` | **yes** | a *different* long random string | Signs refresh tokens. The server refuses to start if it equals `JWT_SECRET` |
| `ACCESS_TOKEN_EXPIRES_IN` | no | `15m` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRES_IN` | no | `7d` | Refresh token and cookie lifetime (renewed on each refresh) |
| `REFRESH_REUSE_GRACE_SECONDS` | no | `30` | Window in which a just-rotated refresh token is still accepted (concurrent tabs) |
| `COOKIE_SAME_SITE` | no | `lax` | `lax` (default), `strict` or `none`. Use `none` only for a cross-site deployment without a proxy (see Deployment) |
| `MAX_SESSIONS_PER_USER` | no | `10` | Concurrent logged-in devices per user; the oldest session is dropped beyond this |
| `BCRYPT_SALT_ROUNDS` | no | `10` | bcrypt cost factor (8 to 15) |
| `JSON_BODY_LIMIT` | no | `100kb` | Maximum JSON request body size |
| `CLIENT_URL` | **yes in prod** | `http://localhost:5173,https://your-app.vercel.app` | CORS allow-list (credentials enabled), comma-separated, no trailing slash |
| `ADMIN_SIGNUP_KEY` | recommended | `some-secret` | Required to register as Admin. If empty, Admin sign-up is open |

Generate a JWT secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Frontend (`frontend/.env`)

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` (dev) or `/api` (Vercel proxy) | Backend base URL, including `/api`. Inlined at **build time**. If unset, dev uses `http://localhost:5000/api` and production uses `/api` |
| `VITE_API_TIMEOUT_MS` | `20000` | Optional request timeout |

All backend settings are read and validated in one place, `backend/config/env.js`. The server refuses to start with a clear message if a value is missing or invalid (for example `ACCESS_TOKEN_EXPIRES_IN=15 minutes`). Domain values (roles, statuses, priorities, field limits, page sizes) live in `backend/config/constants.js`, mirrored in `frontend/src/constants.js`. Frontend environment reads are confined to `frontend/src/config.js`.

---

## API reference

All responses look like `{ success, ... }`. Errors look like `{ success:false, message, code?, errors?: [{field, message}] }`. Auth error codes: `TOKEN_EXPIRED`, `INVALID_TOKEN`, `NO_ACCESS_TOKEN`, `NO_REFRESH_TOKEN`, `SESSION_EXPIRED`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | `{name, email, password, role?, adminKey?}` → `{accessToken, user}` and sets the refresh cookie |
| POST | `/api/auth/login` | Public | `{email, password}` → `{accessToken, user}` and sets the refresh cookie |
| POST | `/api/auth/refresh` | Refresh cookie | Rotates the cookie → `{accessToken, user}`. 401 clears the cookie |
| POST | `/api/auth/logout` | Refresh cookie (optional) | Revokes the session and clears the cookie. Always 200 |
| GET | `/api/auth/me` | Auth | Current user |
| GET | `/api/users?role=Employee` | Admin | List users (for assign and filter dropdowns) |
| GET | `/api/dashboard/stats` | Auth | `{total, pending, inProgress, completed}`, scoped by role |
| GET | `/api/tasks` | Auth | Query: `page`, `limit` (≤100), `search`, `status`, `priority`, `assignedTo` (admin), `sortBy` (`createdAt`, `updatedAt`, `dueDate`, `title`), `order` (`asc`/`desc`) → `{tasks, pagination:{total,page,limit,totalPages}}` |
| GET | `/api/tasks/:id` | Admin or assignee | Single task |
| POST | `/api/tasks` | Admin | Create: `title`, `dueDate`, `assignedTo` (an Employee id) required; `description`, `priority`, `status` optional |
| PUT | `/api/tasks/:id` | Admin | Partial update of any field |
| PATCH | `/api/tasks/:id/status` | Admin or assignee | `{status}` |
| DELETE | `/api/tasks/:id` | Admin | Delete |

### Postman

Import `postman/Task-Management-System.postman_collection.json`. Set the `baseUrl` and `adminKey` collection variables, then run the requests in this order: **Register Admin**, then **Register Employee**, then **Create Task**. Their test scripts save `adminToken`, `employeeToken`, `employeeId` and `taskId` automatically. Use the Login requests instead of Register if the accounts already exist. Postman's cookie jar keeps the refresh cookie, so when a request returns `TOKEN_EXPIRED`, run **Refresh Access Token**. It stores the new token in `adminToken` or `employeeToken` based on the role returned. The jar holds one refresh cookie per host (from the latest login).

---

## Deployment

### Step 1: MongoDB Atlas

1. Sign in at https://cloud.mongodb.com and create a project.
2. **Create a cluster.** Choose the free **M0** tier and a region close to your Render region (for example AWS / Frankfurt or Oregon).
3. **Database Access** → *Add New Database User*. Use password authentication, set a username and a strong password (avoid `@ : / ? #` or URL-encode them), and give the role *Read and write to any database*.
4. **Network Access** → *Add IP Address* → **Allow access from anywhere (`0.0.0.0/0`)**. Render's free tier has no static outbound IPs, so this is needed.
5. **Database** → *Connect* → *Drivers* → copy the connection string and insert the password and a database name:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/taskmanager?retryWrites=true&w=majority&appName=Cluster0
   ```
   This is your `MONGO_URI`. The collections are created automatically on first write.

### Step 2: Backend on Render

1. Push the project to a GitHub repository. `.env` files are gitignored.
2. Go to https://dashboard.render.com, then **New +** → **Web Service**, and connect the repository.
3. Settings:
   - **Name:** `taskflow-api` (or any name)
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
   - **Health Check Path** (Advanced): `/api/health`
4. **Environment Variables:**
   ```
   NODE_ENV=production
   MONGO_URI=<your Atlas URI>
   JWT_SECRET=<long random string #1>
   JWT_REFRESH_SECRET=<different long random string #2>
   ACCESS_TOKEN_EXPIRES_IN=15m
   REFRESH_TOKEN_EXPIRES_IN=7d
   COOKIE_SAME_SITE=lax
   ADMIN_SIGNUP_KEY=<your admin key>
   CLIENT_URL=http://localhost:5173
   ```
   Do not set `PORT`, because Render injects it. You will update `CLIENT_URL` after the frontend is deployed. `NODE_ENV=production` makes the refresh cookie `Secure`.
5. Click **Create Web Service**. When the service is live, open `https://taskflow-api.onrender.com/api/health`. It should return `{"success":true,"status":"ok"}`.

> Free Render services sleep after about 15 minutes of inactivity. The first request after that takes around 30 to 50 seconds. Open the health URL before a demo.

### Step 3: Frontend on Vercel

> **Why the API is proxied.** `*.vercel.app` and `*.onrender.com` are different *sites*. A `SameSite=Lax` refresh cookie is not sent on cross-site API calls, and Safari and Chrome increasingly block third-party cookies even when they are `SameSite=None`. If the browser called Render directly, every page reload would log the user out. The fix is to proxy `/api` through Vercel, so the browser only talks to its own origin. The cookie is then first-party and `Lax` works in every browser.

1. Edit `frontend/vercel.json` and add the API rewrite **before** the SPA rewrite, replacing the URL with your Render URL:
   ```json
   {
     "rewrites": [
       { "source": "/api/:path*", "destination": "https://taskflow-api.onrender.com/api/:path*" },
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```
   Commit and push.
2. Go to https://vercel.com/new and import the same GitHub repository.
3. Settings:
   - **Root Directory:** `frontend` (click *Edit* and select the folder)
   - **Framework Preset:** Vite (detected automatically)
   - **Build Command:** `npm run build` · **Output Directory:** `dist`
4. **Environment Variables:**
   ```
   VITE_API_URL=/api
   ```
   This relative path goes through the proxy. Vite inlines it at build time, so if you change it later you must **redeploy**.
5. Click **Deploy**. You will get a URL like `https://taskflow-xyz.vercel.app`. `/api/*` is proxied to Render, and every other path serves `index.html`, so refreshing `/tasks` works.

**Alternative without the proxy (not recommended).** Set `VITE_API_URL=https://taskflow-api.onrender.com/api` on Vercel and `COOKIE_SAME_SITE=none` on Render. This makes the cookie cross-site (`SameSite=None; Secure`). It works in Chrome while third-party cookies are allowed, but Safari, Firefox strict mode and Chrome with third-party cookies blocked will drop the cookie, so sessions will not survive a reload.

### Step 4: Connect CORS

1. In Render, go to **Environment** and set:
   ```
   CLIENT_URL=https://taskflow-xyz.vercel.app
   ```
   Use the exact origin: `https`, no trailing slash, no path. To also allow local development or preview URLs, add them comma-separated: `https://taskflow-xyz.vercel.app,http://localhost:5173`. This is still needed with the proxy, because the browser's `Origin` header is forwarded to Render.
2. Save. Render redeploys automatically.
3. Open the Vercel URL, register an Admin (with the admin key) and an Employee, and test the full flow. Reload the page: you should stay logged in. In DevTools → Application → Cookies, `tms_refresh` should show `HttpOnly` and `Secure`, and Local Storage should be empty.

### Troubleshooting

| Symptom | Fix |
|---|---|
| Browser console shows a CORS error or 403 "Origin … not allowed" | `CLIENT_URL` on Render must exactly match the Vercel origin (no trailing `/`). Save and wait for the redeploy |
| Frontend calls `localhost:5000` in production | `VITE_API_URL` was not set when the app was built. Set it in Vercel and **redeploy** |
| Render logs show `MongoServerSelectionError` | Atlas Network Access needs `0.0.0.0/0`. Check the user and password in `MONGO_URI` and URL-encode special characters |
| 404 on refresh at `/tasks` on Vercel | Make sure `frontend/vercel.json` is deployed and the Root Directory is `frontend` |
| Logged in, but a page reload logs you out (production) | The refresh cookie is not reaching the API. Use the Vercel `/api` proxy with `VITE_API_URL=/api` (Step 3). Check that `/api/auth/refresh` is called on your Vercel domain, not `onrender.com` |
| Server exits with `JWT_SECRET and JWT_REFRESH_SECRET must be different` or `Missing … JWT_REFRESH_SECRET` | Add a separate `JWT_REFRESH_SECRET` to `.env` or to the Render environment |
| Logged out after about 30s with two tabs open on a very slow network | Raise `REFRESH_REUSE_GRACE_SECONDS` |
| "Cannot reach the server" right after opening the app | The Render free instance is waking up. Wait about 30 seconds and retry |
