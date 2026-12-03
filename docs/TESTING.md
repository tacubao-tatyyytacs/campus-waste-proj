# Test cases and results

**Last updated:** 2026-12-03. Nothing here is claimed as passed unless it was actually executed.

## How to read the results

| Status | Meaning |
| --- | --- |
| **PASSED (you)** | You ran it on your computer, with your real database, and told me the result was as expected. |
| **PASSED (simulated)** | I ran scripts that start the real server code but replace MongoDB with a stand-in and replace the browser with a simulated page. They prove the code's logic and rules. They do **not** prove how the real database or a real browser behaves. |
| **NOT RUN** | Not executed by anyone. |
| **RAN, WITH FINDINGS** | Executed by you; the result is not clean and is described in the row. |
| **FAILED** | Executed and did not give the expected result. No test is failing at the moment; problems found earlier are listed at the end. |

**Important:** the simulated scripts exist only in my workspace. They are **not saved in your project**, so you cannot re-run them. Only the manual steps below can be repeated by you. If you want the scripts added to the project as a `tests` folder, ask.

## Summary of simulated runs (2026-12-03)

| Area | Checks passed | Failed |
| --- | --- | --- |
| Server pages, input validation, error responses | 20 | 0 |
| Registration (page and server) | 9 | 0 |
| Page login check and logout | 9 | 0 |
| My Reports and dashboard counts | 18 | 0 |
| Report submission rules (backend part of an older script; its page part is outdated and was not run) | 10 | 0 |
| Staff and admin workflow (server) | 28 | 0 |
| Admin, staff and users pages | 30 | 0 |
| Login limit and security headers | 11 | 0 |
| Photo upload and display | 28 | 0 |
| Edit and delete own report | 25 | 0 |
| Categories | 32 | 0 |
| Statistics | 19 | 0 |
| System logs | 25 | 0 |
| Search | 25 | 0 |
| Admin password reset tool | 3 | 0 |
| Startup secret check (SEC-16: no secret, 31 and 32 characters, short secret) and removed `admin-check` route | 5 | 0 |
| Registration limit (new) | 9 | 0 |
| **Total** | **306** | **0** |

## Manual tests you ran (real database)

| What you did | Result you reported |
| --- | --- |
| Started the server and opened `http://localhost:3000/login.html` | Worked |
| Registered an account and logged in on the website | Worked |
| Postman: logged in as admin | 200 with `role: admin` |
| Postman: login with an empty body | 400 `Email and password are required.` (seen by accident) |
| Postman: request with a wrong token | 401 (seen by accident) |
| Postman: `GET /api/users` | 200, admin and the new account listed |
| Postman: change a role to `maintenance` | 200 |
| Submitted a report on the website; `GET /api/reports` | The report appeared |
| Postman: assign the report to staff | 200 |
| Postman: change status to Verified | 200 |
| Postman: jump from Verified straight to Resolved | 409 (refused, as expected) |
| Postman: `GET /api/reports/<id>` | History shown correctly |
| Website walkthrough: submit, assign, verify, collect, resolve with note | "It all works" |
| Logs page | Showed real entries (a login and a status change) |
| Ran the admin password reset tool | You reported it done (logging in with the new password was not separately reported) |
| Ran `npm audit` in the backend folder | 2 moderate findings, development tool only (see SEC-10) |
| Browser checklist, 2026-12-03 (you reported everything done and good; the individual screens were not shown to Claude): server start; submit reports with and without a photo; fake image refused; edit, delete and search own reports | Worked |
| Browser checklist: admin adds and turns off a category; changes a role (cannot change own); assigns staff; statistics match | Worked |
| Browser checklist: staff sees only assigned reports; skipping a status refused; Resolved needs a note; photo opens | Worked |
| Browser checklist: user sees Resolved with history and can no longer edit or delete; logs page readable with working filter | Worked |
| Browser checklist: sixth registration refused and logged; sixth wrong login refused | Worked |
| Browser checklist: phone-size view of login, submit and My Reports | Looked fine |

## Test cases

### Authentication and accounts
| ID | Test | Status |
| --- | --- | --- |
| A-01 | Register a new account on the website | PASSED (you) |
| A-02 | Registration refuses blank name, short or mismatched password (page); wrong data types, blank name, over-long password (server) | PASSED (simulated) |
| A-03 | Registering an existing email gives 409 | PASSED (simulated). The database's own unique rule: see D-02 |
| A-04 | Log in on the website with correct details | PASSED (you) |
| A-05 | After login each role goes to its own page | PASSED (simulated) |
| A-06 | Wrong password gives 401 with a generic message | PASSED (simulated) |
| A-07 | Login with an empty body gives 400 | PASSED (you, by accident) and PASSED (simulated) |
| A-08 | Login or register with an object or number instead of text gives 400 | PASSED (simulated) |
| A-09 | Five wrong tries give 401, the sixth 429; other accounts not blocked; unblocked after 15 minutes; a correct login resets the count | PASSED (simulated). PASSED (you), 2026-12-03: sixth wrong try showed "Too many login attempts" (checklist step 6) |
| A-10 | Request with no token or a wrong token gives 401 | PASSED (you, wrong token) and PASSED (simulated) |
| A-11 | A bad or expired token on a page clears it and returns to login | PASSED (simulated) |
| A-12 | Log Out clears the token and returns to login | PASSED (simulated) |
| A-13 | Admin password reset tool: updates only the admin with the matching email, refuses short passwords, does nothing if no match | PASSED (simulated). You ran it on the real database; the result of logging in with the new password was not reported |

### Reports
| ID | Test | Status |
| --- | --- | --- |
| R-01 | Submit a report on the website; it appears in the admin list | PASSED (you) |
| R-02 | Five locations accepted; unknown location, `residual`, empty, over-long or numeric inputs refused; fake `reporter` and `status` in the request are ignored | PASSED (simulated) |
| R-03 | My Reports: own reports only, newest first, paging, bad page or limit gives 400, status counts | PASSED (simulated). PASSED (you), 2026-12-03 (checklist step 1) |
| R-04 | Attach a photo on the website | PASSED (you), 2026-12-03: a JPG/PNG was attached and shown; a report without a photo also worked |
| R-05 | Photo rules: JPG, PNG, WebP by file content; fake image 400; over 5 MB 413; owner only; once; only before verification; file removed if the save is rejected; unrelated users cannot see it; path tricks blocked; not reachable as a public file | PASSED (simulated) |
| R-06 | Photo appears in the details panel; messages for no photo and load failure | PASSED (simulated). PASSED (you), 2026-12-03 |
| R-07 | Edit own report while `Reported`; fake reporter and status ignored; others get 404; after verification 409 | PASSED (simulated) |
| R-08 | Delete own report; photo file removed; after verification 409 | PASSED (simulated) |
| R-09 | Edit and delete on the website | PASSED (you), 2026-12-03: edit saved, delete removed the report |
| R-10 | Search on My Reports, admin and staff pages: matching, special characters taken literally, 100-character limit, role limits kept, status counts unaffected | PASSED (simulated). PASSED (you), 2026-12-03 on the My Reports page (checklist step 1). Admin and staff search pages were not separately reported |

### Assignment, status and roles
| ID | Test | Status |
| --- | --- | --- |
| W-01 | Admin assigns staff (Postman) | PASSED (you) |
| W-02 | Status to Verified (Postman) | PASSED (you) |
| W-03 | Skipping a status is refused with 409 | PASSED (you) |
| W-04 | History shows who, when and the note | PASSED (you) |
| W-05 | Website walkthrough from submit to resolved | PASSED (you) |
| W-06 | Staff only reach assigned reports; users cannot change status (403); staff cannot assign (403); a normal user cannot be assigned (400); no going backward (409); Resolved needs a note (400); resolved reports cannot be reassigned (409); bad ID gives 400 | PASSED (simulated) |
| W-07 | Admin and staff pages: role redirects, tables, assign form, status buttons, filter, plain-text display, role-change page | PASSED (simulated) |
| U-01 | Admin lists users (Postman) | PASSED (you) |
| U-02 | Admin changes a role (Postman) | PASSED (you) |
| U-03 | Only admin lists users; a user cannot make themselves admin (403); admin cannot change their own role (409); invalid role 400 | PASSED (simulated) |

### Categories, statistics, logs
| ID | Test | Status |
| --- | --- | --- |
| C-01 | Categories: list, add, turn on/off, last one cannot be turned off, forms accept only available ones, old reports stay valid, admin page works | PASSED (simulated). PASSED (you), 2026-12-03: category added, turned off and missing from the form (checklist step 2) |
| ST-01 | Statistics: totals, per status, all five locations (including zero), ranking, empty database, admin only, page display | PASSED (simulated). PASSED (you), 2026-12-03: counts matched the reports created |
| L-01 | Logs page shows entries made by your real actions | PASSED (you) |
| L-02 | 14 actions are logged; no passwords; a failed log write does not break the request; admin only; no edit or delete route; filter and paging | PASSED (simulated) |
| L-03 | New log entries use readable text (no IDs) | PASSED (you), 2026-12-03: new entries were readable (checklist step 5) |

### Security
| ID | Test | Status |
| --- | --- | --- |
| SEC-01 | Role restrictions return 403 or 404 on every admin and staff route tested | PASSED (simulated) |
| SEC-02 | Objects instead of text (`{"$ne":1}`), operator-style query keys and bad filters are refused or ignored | PASSED (simulated) |
| SEC-05 | `.env` is not served (404); unknown errors give a generic 500; uploads not public | PASSED (simulated) |
| SEC-06 | Security headers present on pages and API | PASSED (simulated). Not checked in a browser by you |
| SEC-07 | No cross-origin permission header is sent | PASSED (simulated) |
| SEC-08 | User-written text (for example `<img src=x>`) appears as text, not HTML | PASSED (simulated) |
| SEC-09 | A forged, altered or unsigned token against the running server | NOT RUN |
| SEC-10 | `npm audit` on the dependencies | RAN, WITH FINDINGS (you, 2026-12-03): 2 moderate findings (`minimatch` denial of service and an escape function that does not match its input), both reached only through the development tool nodemon. No runtime package was listed. Not fixed |
| SEC-11 | HTTPS | NOT RUN (production step) |
| SEC-12 | Injection attempts against the real database | NOT RUN |
| SEC-13 | Many requests in a short time on endpoints other than login and registration | NOT RUN (no limit exists on them) |
| SEC-14 | Broken JSON body gives 400 | PASSED (simulated) |
| SEC-15 | Password hashes never appear in any response | NOT RUN (reviewed in code only) |
| SEC-16 | Server refuses to start with a missing or short `JWT_SECRET`; `/api/users/admin-check` no longer exists | PASSED (run with the real `server.js` by script; route list inspected). PASSED (you), 2026-12-03: the server started normally with your real `.env` (checklist step 0) |
| SEC-17 | Registration limit: 5 accounts and 20 attempts per hour per address; 6th gets 429 with Retry-After; blocked attempt logged as `register_blocked`; other addresses unaffected | PASSED (simulated, 2026-12-03). PASSED (you), 2026-12-03: the sixth registration was refused and logged (checklist step 6) |

### Frontend
| ID | Test | Status |
| --- | --- | --- |
| F-01 | Login, registration, dashboard and report form work in a browser | PASSED (you) |
| F-02 | Admin and staff pages work in a browser | PASSED (you) |
| F-03 | Loading, empty, error and success messages (server down, refused actions) | PASSED (simulated) |
| F-04 | Layout on phone and tablet widths (the CSS has rules for narrow screens; never viewed) | PASSED (you), 2026-12-03, in the browser phone-size view (F12 device mode); not tested on a real phone |
| F-05 | Other browsers, keyboard-only use, screen reader | NOT RUN |

### Database
| ID | Test | Status |
| --- | --- | --- |
| D-01 | Server connects to MongoDB Atlas at start | PASSED (you) |
| D-02 | The database itself refuses two accounts with the same email (unique index) | NOT RUN |
| D-03 | Real create and read of users, reports with history, and logs | PASSED (you), through W-01 to W-05 and L-01 |
| D-04 | Categories are created in the real database when the server starts | PASSED (you), 2026-12-03: categories exist in the real database and appear in the form |
| D-05 | Statistics queries, search patterns, sorted paging and the photo update condition on the real database | PARTLY (you), 2026-12-03: statistics, search and paging worked on the real database through the website. Photo update condition not separately checked |

## Problems found and fixed during development

| Problem | Where found | Result |
| --- | --- | --- |
| The server loaded a file name that did not exist (`routes/reports`), so it could not start | Code review | Fixed |
| Login accepted any password | Code review and tests | Fixed |
| Inputs of the wrong type (objects, numbers) could crash or confuse login and report code | Tests | Fixed |
| Blank home page and a typo in the login page's viewport tag | Code review | Fixed |
| Log entries showed internal report IDs | You noticed it | Fixed for new entries; old entries keep the IDs |

## How to run the manual tests yourself
- Postman tests with expected results: `docs/POSTMAN.md`.
- Website tests: follow the "Everyday use" part of the README, once as each role.
- When you run a test, change its status in this file and write the date.
