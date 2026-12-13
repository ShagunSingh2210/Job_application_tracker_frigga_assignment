# Learning notes

A plain-language tour of every file, then a short glossary. Read it top to bottom once and the whole request path, from a click in the browser to MongoDB and back, should make sense.

## How a request travels

1. A component calls a callback, for example `onSubmit`, which reaches `App.jsx`.
2. `App.jsx` calls a function from the `useApplications` hook, which calls the API module.
3. `api/applications.js` sends `fetch('/api/applications')`. In development, Vite's proxy forwards it to Express on port 5000.
4. Express runs the middleware in order (helmet, cors, morgan, json), then the matching route, then the controller.
5. The controller uses the Mongoose model, which validates the data and talks to MongoDB.
6. The JSON response travels back. Any error thrown on the way is turned into JSON by `errorHandler`.
7. The hook stores the result in state, and React re-renders the components that use it.

## Root

| File | What it does and why it exists |
| --- | --- |
| `README.md` | The project's front page: what it is, how to run it, the API reference and the known limitations. |
| `.gitignore` | Tells git never to commit `node_modules`, build output or any `.env` file, so secrets stay on your machine. |
| `AI_LOG.md` | The author's own log. It is not part of the app. |
| `docs/TESTING.md` | Lists every automated test and a manual checklist for the user interface. |
| `docs/LEARNING_NOTES.md` | This file. |

## Server (`server/`)

| File | What it does and why it exists |
| --- | --- |
| `package.json` | Lists the server's dependencies and its scripts (`start`, `dev`, `test`, `seed`, `smoke`). Also holds the Jest settings. |
| `package-lock.json` | Records the exact version of every installed package, so every install is identical. |
| `.env.example` | An empty template of the settings the server needs. Copy it to `.env` and fill it in. Only the template is committed. |
| `src/server.js` | The starting point. It loads `.env`, connects to MongoDB, then starts listening. Startup problems (no `MONGO_URI`, unreachable database, port in use) print one clear line and exit with code 1. |
| `src/app.js` | Builds the Express app: security headers, CORS, logging, JSON parsing, routes, and finally the 404 and error handlers. It does not listen, which lets tests use it directly. |
| `src/config/db.js` | A single function that connects Mongoose to MongoDB. It fails fast when the connection string is missing. |
| `src/models/Application.js` | The schema: which fields an application has, their types and their validation rules (required fields, maximum lengths, allowed statuses, a valid URL, no future date). It also exports the list of statuses. |
| `src/controllers/applicationController.js` | The logic for each endpoint: list with search, filter and pagination; stats; get; create; update; delete. It copies only allowed fields from the request and throws `HttpError` for 400 and 404 cases. |
| `src/routes/applicationRoutes.js` | Connects URLs and HTTP methods to controller functions. `/stats` comes before `/:id`, so "stats" is never mistaken for an id. |
| `src/middleware/errorHandler.js` | The single place where any error becomes a JSON response with the same `{ message, errors }` shape. Unexpected errors are logged on the server, and the browser only sees a generic message. |
| `src/middleware/notFound.js` | Runs when no route matched and produces a 404 in the standard JSON shape. |
| `src/middleware/validateObjectId.js` | Checks that `:id` looks like a MongoDB id (24 hex characters), so a malformed id gets a clear 400 before reaching the database. |
| `src/utils/asyncHandler.js` | Wraps async route functions, so a failed database call goes to the error handler instead of leaving the request hanging. |
| `src/utils/escapeRegex.js` | Makes user search text safe inside a regular expression. `C++` is then searched literally instead of breaking the pattern. |
| `src/utils/HttpError.js` | A small error class that carries an HTTP status code, so controllers can simply `throw new HttpError(404, '...')`. |
| `scripts/seed.js` | Replaces all applications with 12 realistic samples for demos. It refuses to run in production. |
| `scripts/smoke.js` | Calls the running API with Node's built-in `fetch` and prints PASS or FAIL for 14 checks, then removes its own test data. |
| `tests/setup.js` | Before each test file, starts an in-memory MongoDB and connects to it. After each test it empties the collections, and at the end it shuts everything down. |
| `tests/helpers.js` | Small shared helpers for tests: a valid sample application, inserting several in order, dates relative to now, and a short wait. |
| `tests/app.test.js` | Tests app-wide behaviour: health, unknown routes and the request size limit. |
| `tests/create.test.js` | Tests creating applications, including every validation rule and the field allowlist. |
| `tests/read.test.js` | Tests the list (order, filter, search, pagination, bad query values) and fetching one application by id. |
| `tests/update.test.js` | Tests updating: the new value is saved, invalid values are rejected without changing anything, and unknown fields are ignored. |
| `tests/delete.test.js` | Tests deleting, including unknown and malformed ids. |
| `tests/stats.test.js` | Tests the counts per status and the interview rate, including the empty-database case. |

## Client (`client/`)

| File | What it does and why it exists |
| --- | --- |
| `package.json` / `package-lock.json` | The client's dependencies and scripts (`dev`, `build`, `preview`), with exact versions locked. |
| `.env.example` | Template for `VITE_API_URL`, the API address used by production builds. |
| `index.html` | The single HTML page. React fills the `<div id="root">`. |
| `vite.config.js` | Enables React in Vite and proxies `/api` to `http://localhost:5000` during development. |
| `public/favicon.svg` | The small icon shown in the browser tab. |
| `src/main.jsx` | The entry point: loads the font and global styles, then renders `<App />` inside React's StrictMode (which helps catch bugs in development). |
| `src/App.jsx` | The page. It is the only component that uses the data hook. It passes data down as props, handles callbacks, and remembers which button opened the drawer so focus can return to it. |
| `src/App.css` | Page layout: maximum width, padding and spacing between sections. |
| `src/api/applications.js` | Every HTTP call in one place (`list`, `get`, `create`, `update`, `remove`, `stats`). Failures become an `ApiError` with a readable message and per-field errors. |
| `src/hooks/useApplications.js` | Holds the list, pagination, stats and loading status. It debounces search, cancels outdated requests, resets to page 1 when filters change, and refreshes after every change. |
| `src/hooks/useDebouncedValue.js` | Returns a value only after it has stopped changing for a set time, so search waits until you pause typing. |
| `src/hooks/useNativeDialog.js` | Opens and closes a native `<dialog>` to match a prop, guarding against "already open" errors, and focuses the field marked `data-autofocus`. |
| `src/utils/statuses.js` | The five statuses in pipeline order, shared by the filter, form and validators. |
| `src/utils/formatDate.js` | Formats dates for display without shifting the day across time zones, and converts dates to and from the `YYYY-MM-DD` format date inputs use. |
| `src/utils/relativeTime.js` | Turns a timestamp into "just now", "5 minutes ago" or "yesterday". |
| `src/utils/validators.js` | The same validation rules as the server, run in the browser for instant feedback. One small function per field. |
| `src/styles/tokens.css` | Design tokens: every colour, font size, spacing step, radius, shadow and duration. Components use only these variables. |
| `src/styles/global.css` | Reset, base typography, the focus ring, shared button and input styles, the screen-reader-only class, and reduced-motion support. |
| `components/Header.jsx` + `.css` | The top bar with the product name and the **Add application** button. |
| `components/StatsBar.jsx` + `.css` | The strip of five numbers: total, applied, interview, offer and interview rate. |
| `components/Toolbar.jsx` + `.css` | The search box and the status filter above the table. |
| `components/StatusFilter.jsx` + `.css` | The segmented control with a count on each status. Each segment is a toggle button (`aria-pressed`). |
| `components/StatusBadge.jsx` + `.css` | A status shown as a coloured dot plus its name, so colour is never the only signal. The CSS also defines the dot colours used elsewhere. |
| `components/ApplicationTable.jsx` + `.css` | The table with its column headers and fixed column widths. It shows skeleton rows on the first load and switches to cards on small screens. |
| `components/ApplicationRow.jsx` + `.css` | One row: company and role (click to edit), status, applied date, last updated, and the ⋯ menu with Edit, Open job posting and Delete. |
| `components/Skeleton.jsx` + `.css` | Grey placeholder rows with the same columns as real rows, shown while data loads. |
| `components/Pagination.jsx` + `.css` | "Showing 11–20 of 34" with Previous and Next buttons. |
| `components/EmptyState.jsx` + `.css` | The message when the list is empty: either "nothing added yet" with an Add button, or "no matches" with a Clear filters button. |
| `components/ErrorBanner.jsx` + `.css` | A red-bordered banner with the error message and a Retry button. It sits above the table, so existing data stays visible. |
| `components/ApplicationDrawer.jsx` + `.css` | The side panel for adding or editing, built on `<dialog>`. It mounts a fresh form each time it opens. |
| `components/ApplicationForm.jsx` + `.css` | The form fields, with validation messages, a notes counter, a double-submit guard and server-error mapping. |
| `components/ConfirmDialog.jsx` + `.css` | The "Delete this application?" dialog, with a pending state and an error message if the delete fails. |
| `components/Toast.jsx` + `.css` | The short success message at the bottom that disappears after four seconds and is announced to screen readers. |

## Glossary

- **Middleware**: a function that runs on every request (or on certain routes) before the final handler, for example parsing JSON or checking an id. Express runs them in the order they were added, like steps in a data pipeline.
- **Schema**: the definition of what a document looks like: field names, types, defaults and validation rules. Mongoose checks every save against it, a bit like a typed, validated data frame specification.
- **Aggregation**: a MongoDB query that transforms and summarises documents inside the database. `$group` here works like `groupby('status').size()` in pandas.
- **Props**: the inputs a parent component passes to a child, such as `<StatusBadge status="Offer" />`. A child never changes its props.
- **State**: data a component remembers between renders (`useState`). Changing state makes React re-render that component.
- **Effect**: code that runs after React renders (`useEffect`), used for work outside rendering such as fetching data or timers. The function an effect returns cleans up, for example by cancelling a request.
- **Debounce**: wait until something stops changing for a short time before acting. Here, search waits 300 ms after the last keystroke before calling the API.
- **Proxy**: a server that forwards requests. In development, Vite receives `/api/...` from the browser and forwards it to Express, so the browser only ever sees one address.
- **CORS** (Cross-Origin Resource Sharing): the browser rule that stops a page from one origin (for example `localhost:5173`) reading responses from another (`localhost:5000`) unless the server allows it. The API allows only `CLIENT_URL`.
