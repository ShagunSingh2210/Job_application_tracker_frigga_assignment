# Job application tracker

A small full-stack MERN app (MongoDB, Express, React, Node) for keeping every job application in one place: log where you applied, move each application through its stages, find it again quickly and see how the search is going.

## Problem

Job seekers apply to many companies across many sites: company career pages, job boards, referrals, recruiters. After a few weeks it becomes hard to answer basic questions. Did I already apply there? Which applications are waiting on me? Is anything actually turning into interviews?

## Solution

A single-user web app that tracks applications. It does not submit them. Each application has a company, a role, one of five stages (**Wishlist, Applied, Interview, Offer, Rejected**), an optional applied date, job posting link and notes. A summary strip shows the totals and an interview rate, so you can see whether the search is working.

## Features

- **Add** an application in a side drawer, with validation that explains exactly what to fix.
- **Edit** an application and **change its status**.
- **Delete** an application after a confirmation dialog.
- **Search** by company or role. Search is case-insensitive, safe with characters such as `C++` or `(`, and debounced while typing.
- **Filter** by status with a segmented control that shows the count for each status.
- **Paginate** through results, ten at a time, with the most recently updated first.
- **Stats**: total, Applied, Interview and Offer counts, plus the interview rate (interviews and offers out of submitted applications).
- Loading skeletons, distinct empty states ("no applications yet" vs "no matches"), an error banner with retry, and success toasts.
- Works at phone width (rows become stacked cards), with the keyboard alone, and with screen readers.

## Technologies

| Technology | Why it is here |
| --- | --- |
| Node.js 22 | Runs the API. One language (JavaScript) across the whole stack. |
| Express 5 | Minimal HTTP framework. Routes and middleware stay easy to read. |
| MongoDB Atlas + Mongoose 9 | Document storage that fits one record per application. Mongoose adds a schema with validation. |
| helmet | Sets secure HTTP headers with one line. |
| cors | Lets only the React app's origin call the API from a browser. |
| morgan | Logs each request during development. |
| dotenv | Loads secrets from `server/.env` instead of hard-coding them. |
| React 19 | Component-based UI. State changes re-render only what changed. |
| Vite 8 (+ @vitejs/plugin-react) | Fast dev server with a proxy to the API, and the production build. The plugin compiles JSX. |
| lucide-react | One consistent set of line icons. |
| IBM Plex Sans (@fontsource) | A clear, neutral typeface, self-hosted so no external font requests. |
| Plain CSS with variables | Design tokens in one file. No UI framework to learn or override. |
| Jest + Supertest + mongodb-memory-server | Real HTTP requests against the real app and a throwaway in-memory MongoDB. |

## Architecture

### Three tiers

```mermaid
flowchart LR
  subgraph Browser
    UI["React app<br/>(components)"] --> Hook["useApplications hook"]
    Hook --> API["api/applications.js<br/>(fetch wrapper)"]
  end
  API -- "HTTP JSON /api/*<br/>(Vite proxy in development)" --> Express
  subgraph Server["Node + Express"]
    Express["app.js<br/>helmet, cors, morgan, json"] --> Routes["applicationRoutes"]
    Routes --> Controller["applicationController"]
    Controller --> Model["Application model<br/>(Mongoose schema)"]
    Express -. errors .-> ErrorHandler["errorHandler"]
  end
  Model -- "MongoDB driver" --> DB[("MongoDB Atlas")]
```

### Save flow (add or edit)

```mermaid
flowchart TD
  A[User submits the form] --> B{Client validation passes?}
  B -- No --> C[Show messages under fields<br/>and focus the first invalid one]
  B -- Yes --> D[Disable submit and send POST or PATCH]
  D --> E[Express parses JSON, checks id format]
  E --> F[Controller keeps only allowed fields]
  F --> G{Mongoose validation passes?}
  G -- No --> H[errorHandler: 400 with field errors]
  H --> I[Form shows server messages on the same fields]
  G -- Yes --> J[Saved to MongoDB, 201 or 200 returned]
  J --> K[Drawer closes, toast appears]
  K --> L[List and stats are fetched again]
```

### Folder structure

```text
.
├── client/                      React app (Vite)
│   ├── index.html
│   ├── vite.config.js           /api proxy to http://localhost:5000
│   ├── public/favicon.svg
│   └── src/
│       ├── main.jsx             entry: fonts, global styles, <App />
│       ├── App.jsx / App.css    the page; the only user of the data hook
│       ├── api/applications.js  fetch wrapper and ApiError
│       ├── hooks/               useApplications, useDebouncedValue, useNativeDialog
│       ├── components/          one .jsx + one .css per component
│       ├── utils/               formatDate, relativeTime, validators, statuses
│       └── styles/              tokens.css (design tokens), global.css
├── server/                      Express API
│   ├── src/
│   │   ├── app.js               builds the Express app (no listen)
│   │   ├── server.js            loads .env, connects, then listens
│   │   ├── config/db.js
│   │   ├── models/Application.js
│   │   ├── controllers/applicationController.js
│   │   ├── routes/applicationRoutes.js
│   │   ├── middleware/          errorHandler, notFound, validateObjectId
│   │   └── utils/               asyncHandler, escapeRegex, HttpError
│   ├── scripts/                 seed.js, smoke.js
│   └── tests/                   Jest + Supertest suites and setup
└── docs/                        TESTING.md, LEARNING_NOTES.md
```

### Design decisions

- **`app.js` is separate from `server.js`.** Tests import the app and send requests to it in memory, without opening a port or touching the real database.
- **One central error handler and one error shape.** Every failure, from validation to bad JSON to unknown routes, returns `{ message, errors: [{ field, message }] }`, so the client handles errors one way. Unexpected errors are logged on the server and reach the browser only as a generic message.
- **Field allowlist on create and update.** Only `company, role, status, appliedDate, jobUrl, notes` are copied from the body, which blocks mass assignment (for example sending `_id` or `createdAt`).
- **Search input is escaped and type-checked.** `escapeRegex` makes `C++` match literally. Query parameters that are not plain strings (for example `?q=a&q=b`) are rejected with 400, so arrays or objects never reach a database query.
- **Stable ordering.** The list is sorted by `updatedAt`, newest first, with `_id` as a tie-breaker, so pages never shuffle when two items share a timestamp.
- **Stats use one aggregation (`$group`).** MongoDB counts per status in one query. Missing statuses are filled with 0, and the interview rate is 0 rather than `NaN` when nothing has been submitted.
- **Dates are day-precise and time-zone safe.** The form sends `YYYY-MM-DD`, which is stored as midnight UTC and displayed in UTC. The "not in the future" rule allows 24 hours of tolerance, so a user ahead of UTC (for example in India) can always pick today.
- **`returnDocument: 'after'` instead of `new: true`.** Mongoose 9 deprecates `new` and logs a warning for it. `returnDocument: 'after'` has the same meaning: return the document after the update.
- **One data hook, used only by `App.jsx`.** Components receive data and callbacks as props and never call `fetch`, which keeps them simple and the data flow easy to follow.
- **Stale responses cannot win.** Every list request has an `AbortController`. A newer search cancels the older request, and cancelled requests never show an error.
- **Native `<dialog>` for the drawer and the delete confirmation.** The browser provides focus trapping, Escape to close and an inert background, so less custom code is needed and fewer accessibility bugs are possible.
- **Design tokens.** Every colour, size, radius, shadow and duration lives in `client/src/styles/tokens.css`. Components only reference variables.

## Setup

Prerequisites: **Node.js 22** and a **MongoDB connection string** (for example a free MongoDB Atlas cluster, with your IP address allowed under Network Access).

```powershell
git clone <this-repo-url>
cd <repo-folder>

# Server
cd server
npm install
Copy-Item .env.example .env    # macOS/Linux: cp .env.example .env
# Edit server/.env and fill in PORT, MONGO_URI and CLIENT_URL (see below)

# Client
cd ..\client
npm install
```

Optional: load 12 sample applications. **This deletes all existing applications first.** It refuses to run when `NODE_ENV` is `production`.

```powershell
cd server
npm run seed
```

## Running the app (two terminals)

**Terminal 1: API**

```powershell
cd server
npm run dev
```

Wait for `Connected to MongoDB` and `API listening on http://localhost:5000`.

**Terminal 2: React app**

```powershell
cd client
npm run dev
```

Open **http://localhost:5173**. In development, Vite forwards every `/api` request to `http://localhost:5000`.

For a production-style build: `cd client && npm run build`, then serve `client/dist` from any static host, with `VITE_API_URL` set at build time.

## Environment variables

| File | Variable | Example | Purpose |
| --- | --- | --- | --- |
| `server/.env` | `PORT` | `5000` | Port the API listens on (default 5000). |
| `server/.env` | `MONGO_URI` | `mongodb+srv://…` | MongoDB connection string. Never commit it. |
| `server/.env` | `CLIENT_URL` | `http://localhost:5173` | The only browser origin CORS allows. |
| `client/.env` | `VITE_API_URL` | `https://api.example.com` | API base URL for production builds. Leave empty in development. |

Only the `.env.example` templates are committed. `.gitignore` excludes every other `.env*` file.

## API reference

All endpoints are under `/api`. Errors always look like `{ "message": "...", "errors": [{ "field": "...", "message": "..." }] }`.

| Method | Path | Description | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | Liveness check | 200 `{ status: "ok" }` | |
| GET | `/api/applications` | List. Query: `q` (company or role, case-insensitive), `status`, `page` (default 1), `limit` (default 10, max 50). Newest update first. | 200 `{ data, page, limit, total, totalPages }` | 400 for an invalid status, or `q`/`status` that is not a single string |
| GET | `/api/applications/stats` | Totals per status and interview rate | 200 `{ total, byStatus, interviewRate }` | |
| GET | `/api/applications/:id` | One application | 200 | 400 malformed id, 404 not found |
| POST | `/api/applications` | Create (allowed fields only) | 201 | 400 validation or bad JSON, 413 body over 10kb |
| PATCH | `/api/applications/:id` | Update the fields sent, with validation | 200 | 400, 404 |
| DELETE | `/api/applications/:id` | Delete | 200 `{ id }` | 400, 404 |

Invalid `page` or `limit` values fall back to the defaults. Unknown routes return 404 in the same JSON shape.

**Validation rules:**
- `company` and `role` are required, at most 100 characters.
- `status` must be one of the five stages and defaults to Wishlist.
- `appliedDate` cannot be in the future.
- `jobUrl` must be an `http://` or `https://` link.
- `notes` can be at most 1000 characters.

## Testing

- **Automated (server):** `cd server && npm test` runs 37 Jest + Supertest tests against a throwaway in-memory MongoDB. They never touch your real database. They cover create, read, list, search, filter, pagination, update, delete, stats, error shapes and edge cases. The first run downloads a MongoDB binary, which can take a few minutes.
- **Smoke test (running server):** with the API running, `cd server && npm run smoke` prints PASS or FAIL for 14 end-to-end checks against the real database, then deletes the data it created.
- **Manual:** a checklist for the UI (validation, rapid typing, double submit, server down, phone width, keyboard-only use, and more).

Full details: [docs/TESTING.md](docs/TESTING.md).

## Known limitations

- **No authentication; single user.** Anyone who can reach the API can read and change the data. Fine for local, personal use only.
- **Search uses a regular expression,** which cannot use an index. That is fast for hundreds or thousands of applications, but a text index would be needed at a much larger scale.
- **Offset pagination** (`skip`/`limit`): if items change while you are paging, an item can appear on two pages or be skipped.
- **Counts ignore the search text.** The status filter counts and the stats strip always describe all applications, not the current search.
- **Relative times** ("5 minutes ago") update only when the list reloads.
- **Closing the drawer discards unsaved changes** without asking.
- **The client refetches after every change** instead of updating optimistically, so each save makes two extra requests (list and stats).
- **No rate limiting** on the API.
- **The frontend has no automated tests.** It is covered by the manual checklist in `docs/TESTING.md`.
- In development, "Cannot reach the server" is detected from the proxy's non-JSON error response, so another proxy error would show the same message.
- `npm install` in `server/` shows deprecation warnings for `glob` and moderate `npm audit` findings. All of them come from inside the latest Jest and nodemon, which are dev-only tools. `npm audit --omit=dev` reports 0 vulnerabilities for what the API actually runs.

## Future work

- **Login**, so each person sees only their own applications.
- **Reminders** to follow up on applications that have gone quiet.
- **A browser extension** that saves a job posting to the tracker in one click.

## Screenshots

<img width="342" height="251" alt="stats" src="https://github.com/user-attachments/assets/c19733b6-390c-4f0b-a593-237bb19b46da" />

<img width="342" height="273" alt="search" src="https://github.com/user-attachments/assets/89e9c6c9-c8a2-49fb-ade9-8cb0e060dc8d" />

<img width="341" height="396" alt="add_application" src="https://github.com/user-attachments/assets/9dc29c71-b77a-44e0-ba07-61fc7a70549d" />


## AI development experience

I built this project with AI assistance and reviewed everything myself. An AI coding assistant generated the initial structure of the API and interface from a specification I wrote. I then ran the application against MongoDB Atlas, executed the test suite, read the code file by file.
