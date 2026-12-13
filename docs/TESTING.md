# Testing

There are three layers of testing:

1. **Automated API tests** (`server/tests`): Jest and Supertest, run against an in-memory MongoDB.
2. **Smoke test** (`server/scripts/smoke.js`): fourteen checks against a running server and the real database.
3. **Manual checklist** for the user interface (below).

## 1. Automated API tests

```powershell
cd server
npm test
```

How it works:

- `tests/setup.js` runs before every test file. It sets `NODE_ENV=test` (which turns off request logging), starts a throwaway MongoDB in memory and connects Mongoose to it.
- After **each** test, every collection is emptied, so no test depends on another.
- Tests import the Express app from `src/app.js` and send real HTTP requests with Supertest. No port is opened and the real database is never touched.
- The first run downloads a MongoDB binary (one-off, can take a few minutes).

### Test list (37 tests)

**`app.test.js`: application-wide behaviour**
- reports health as ok
- returns 404 JSON in the standard error shape for an unknown route
- rejects a request body larger than 10kb

**`create.test.js`: POST /api/applications**
- creates a valid application and stores it in the database
- defaults the status to Wishlist when none is given
- rejects an application without a company and names the field
- rejects a company made only of spaces
- rejects a status that is not one of the five stages
- rejects a job URL that is not an http or https link
- rejects an applied date in the future
- accepts today's date picked by a user in a time zone ahead of UTC
- rejects notes longer than 1000 characters
- ignores unknown fields instead of storing them
- returns 400 with the standard error shape for malformed JSON

**`read.test.js`: GET /api/applications and GET /api/applications/:id**
- lists applications with the most recently updated first
- filters applications by status
- rejects an unknown status filter
- searches company and role without caring about letter case
- treats regex characters such as C++ and ( as plain text
- rejects a search parameter that is not a single string
- caps the page size at 50
- falls back to the defaults for invalid page and limit values
- returns pagination fields that describe the full result set
- returns a single application by its id
- returns 404 for a well-formed id that does not exist
- returns 400 for a malformed id

**`update.test.js`: PATCH /api/applications/:id**
- changes the status in the database and moves updatedAt forward
- rejects an invalid status and leaves the database unchanged
- rejects clearing a required field
- ignores fields that are not on the allowlist
- returns 404 when updating an application that does not exist

**`delete.test.js`: DELETE /api/applications/:id**
- removes the application and returns its id
- returns 404 when deleting an application that does not exist
- returns 400 when deleting with a malformed id

**`stats.test.js`: GET /api/applications/stats**
- counts each status and computes the interview rate from submitted applications
- returns zeros and a rate of 0, not NaN, for an empty database
- returns a rate of 0 when every application is still on the wishlist

## 2. Smoke test against the running server

Start the API (`npm run dev` in `server/`), then in a second terminal:

```powershell
cd server
npm run smoke
```

It prints a PASS or FAIL line for each of these checks:
- health
- create valid
- create invalid (400 naming the field)
- list
- search with `C++`
- filter by status
- get by id
- patch status
- stats
- delete
- delete again (404)
- malformed id (400)
- unknown route (404)
- unknown valid id (404)

It deletes everything it created and exits with code 1 if anything failed. To test another server, set `SMOKE_BASE_URL`.

## 3. Manual checklist

Run both apps (see the README), open http://localhost:5173 and work through the list. Keep the browser console open: it should stay free of errors and warnings.

| # | Area | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Add | Click **Add application**, fill company and role, pick a status, save. | Drawer closes, toast "Added …", the item is first in the table, stats update. |
| 2 | Edit | Click a company name (or ⋯ → Edit), change the status, save. | Toast "Saved changes to …", status updates in the row and in the stats. Focus returns to the row. |
| 3 | Delete | ⋯ → Delete → **Delete application**. | Confirmation dialog first. Then toast "Deleted …", row gone, stats update. **Cancel** leaves it untouched. |
| 4 | Validation errors | Submit an empty form. Enter `ftp://x` as the link, a future date (type it in) or more than 1000 characters of notes. | Messages appear under the fields, the first invalid field gets focus, nothing is saved. Messages update as you fix each field. |
| 5 | Search with special characters | Search `C++`, `(`, `.*`, `[`. | No crash or error banner. Only literal matches are shown. |
| 6 | Filters | Click each status segment, then **All**. | Only that status is listed and the counts match the stats strip. With no matches, the empty state names the filter and offers **Clear filters**. |
| 7 | Rapid typing | Type a long query quickly, then delete it quickly. | No flicker of old results. The final list matches the final text. |
| 8 | Double submit | Double-click **Add application** in the drawer. | Exactly one application is created. The button shows "Saving…" while the request runs. |
| 9 | Server down and retry | Stop the API (Ctrl+C in its terminal) and reload the page. | Banner: "Cannot reach the server. Check that it is running." Restart the API, click **Retry**: the list loads. With data already on screen, the table stays visible under the banner. |
| 10 | Phone width | Use the browser's device toolbar at 390px. | Rows become stacked cards, no sideways scrolling of the page, and the drawer fills the screen. |
| 11 | Keyboard only | Use only Tab, Shift+Tab, Enter, Space and Escape. | Every control is reachable with a visible green focus ring. Escape closes the drawer, the menu or the dialog, and focus returns to the control that opened it. |
| 12 | Refresh persistence | Add or edit something, then reload the page. | The change is still there (stored in MongoDB). |
| 13 | Pagination | With more than 10 applications, use **Next** and **Previous**. Delete the only item on the last page. | "Showing 11–20 of N" is correct. After the last item on a page is deleted, the previous page is shown. |
| 14 | Time zone | Pick today's date as the applied date and save. | Accepted, and the same date is displayed (no shift by a day). |
