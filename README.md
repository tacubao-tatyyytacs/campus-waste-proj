# Campus Waste Reporting and Monitoring System

A web system where students and campus staff report waste concerns (with an optional photo), maintenance staff handle them, and administrators monitor everything. Reports move through four statuses: **Reported, Verified, Collected, Resolved**.

- **Stack:** HTML5, CSS3 and vanilla JavaScript (frontend); Node.js and Express 5 (backend); MongoDB with Mongoose 9 (database); REST API with JSON and the Fetch API.
- **Other documents:** [Security checklist](docs/SECURITY.md), [Test cases and results](docs/TESTING.md), [Postman guide](docs/POSTMAN.md).

## Roles

| Role | How you get it | What you can do |
| --- | --- | --- |
| **User** (student or campus personnel) | Register on the website | Submit reports with category, location, description and photo. See, search, edit and delete your own reports while they are still `Reported`. See status history. |
| **Maintenance** (waste staff) | An admin changes your role | See reports assigned to you. Move them forward one status at a time with notes. A note is required to resolve. |
| **Admin** | Created from `.env` on first start | Everything above for all reports, plus: assign staff, manage users and roles, manage categories, view statistics and system logs. |

Rules enforced by the server (not just the pages): only the next status is allowed (`Reported` to `Verified` to `Collected` to `Resolved`); only assigned staff or an admin can change a status; owners can edit or delete only before verification; an admin cannot change their own role.

## Campus locations and categories

- **Locations** (each has one recyclable and one biodegradable bin): Magis (Potato Corner), Library (Entrance), Field (in front of SBM Building), Satellite Canteen (Satellite Canteen), Church (back of the church near field). The list is in `backend/utils/locations.js`.
- **Categories** start as `recyclable` and `biodegradable`. Admins can add more or turn them on and off in the **Categories** page. They cannot be renamed or deleted, because reports store the name.

## Folder structure

```
campus-waste-proj/
  README.md                    this file
  .gitignore                   keeps backup folders out of Git
  docs/                        SECURITY.md, TESTING.md, POSTMAN.md
  backend/
    .env                       your private settings (never commit; created by you)
    .gitignore                 keeps .env, node_modules and uploads out of Git
    package.json               dependencies and the start commands
    server.js                  starts the app: loads .env, connects to MongoDB, creates the first admin and categories, listens on PORT
    app.js                     builds the Express app: security headers, JSON parsing, API routes, serves the frontend folder, 404 and error handling
    config/db.js               connects to MongoDB
    models/                    database shapes (Mongoose)
      user.js                  name, email (unique), passwordHash, role
      Report.js                reporter, location, category, description, photo name, status, assignment, embedded status history
      Category.js              category name (unique) and whether it is available
      SystemLog.js             log entries: action, who, details, address, time
    routes/                    which URL goes to which controller, and who may call it
      auth.js  report.js  users.js  categories.js  stats.js  logs.js
    controllers/               the actual work for each request
      authController.js        register and login
      reportController.js      submit a report, list my reports, list locations
      ownReportController.js   edit and delete your own report
      workflowController.js    admin/staff list, view one report, assign, change status
      photoController.js       upload and view report photos
      userController.js        list users, change roles
      categoryController.js    list, add, turn on/off
      statsController.js       statistics for admins
      logController.js         list system logs
    middleware/                code that runs before controllers
      auth.js                  checks the login token (authenticate) and the role (requireRole)
      securityHeaders.js       adds browser security headers
      loginLimiter.js          limits repeated login attempts
      errorHandler.js          turns errors into safe JSON messages
    utils/                     helpers
      locations.js  status.js  search.js  logEvent.js  seedAdmin.js  seedCategories.js
      resetAdminPassword.js    command-line tool to set a new admin password
    uploads/                   report photos (created automatically; not public)
  frontend/                    pages the browser opens (served by the backend)
    index.html                 sends you to the login page
    login.html  register.html
    user-dashboard.html  submit-report.html  my-reports.html        (users)
    staff.html                                                       (maintenance)
    admin.html  admin-users.html  admin-categories.html  admin-stats.html  admin-logs.html   (admin)
    css/style.css              the green, white and neutral theme
    js/                        one script per page group: login.js, register.js, dashboard.js (login check shared by every page),
                               submit-report.js, reports.js, my-report-detail.js, manage-reports.js, manage-users.js,
                               manage-categories.js, manage-stats.js, manage-logs.js
```

Differences from the original plan: status history is stored inside each report (`statusHistory`) instead of a separate `ReportUpdates` collection, and login uses a token (JWT) kept in the browser tab instead of server sessions.

## Setup guide (beginner)

**Where to run commands:** in the terminal inside VS Code (menu **Terminal, New Terminal**). The terminal shows the folder you are in. `cd backend` moves into the `backend` folder, and `cd ..` moves back out. Every command below says which folder to be in.

### 1. Install the tools (once)
1. **Node.js** (LTS version) from https://nodejs.org. Check it worked: open a terminal and run `node -v` and `npm -v`. Both should print a version number.
2. **VS Code** and **Postman** (Postman is only for testing the API).
3. A free **MongoDB Atlas** account at https://www.mongodb.com/atlas (or install MongoDB Community Server on your computer).

### 2. Create the database (MongoDB Atlas)
Menu names can differ slightly over time.
1. Create a free cluster.
2. **Database Access**: add a database user with a username and a password. Write them down.
3. **Network Access**: add your current IP address (or temporarily allow all addresses while developing).
4. On your cluster choose **Connect, Drivers**, and copy the connection string. It looks like `mongodb+srv://<user>:<password>@<cluster-host>/?...`.
5. Put a database name in the string right after the host and before the `?`, for example `.../campus_waste?...`. MongoDB creates the database on first use, so you do not create it by hand.
6. If your password contains characters such as `@`, `:` or `/`, replace each with its percent code (for example `@` becomes `%40`).

### 3. Create the settings file
Create a file named `.env` inside the **backend** folder (`backend/.env`) with this content, replacing the placeholders:

```
PORT=3000
MONGODB_URI="mongodb+srv://<user>:<password>@<cluster-host>/campus_waste?retryWrites=true&w=majority"
JWT_SECRET="<long random text>"
JWT_EXPIRES_IN=1h
ADMIN_EMAIL=admin@school.edu
ADMIN_PASSWORD="<a password of at least 12 characters>"
```

- `JWT_SECRET` signs login tokens. Make a strong one: in the terminal (any folder) run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` and paste the output. Never share it.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` create the first administrator the first time the server starts, only if no admin exists yet.
- `.env` is listed in `.gitignore`, so Git does not upload it. Do not paste its contents anywhere.

### 4. Install the packages
In the terminal, in the **backend** folder:
```
cd backend
npm install
```
This creates the `node_modules` folder from `package.json`.

### 5. Start the server
In the **backend** folder:
```
npm run dev
```
`npm run dev` restarts the server whenever you change a code file. For a plain start use `npm start`. You should see `MongoDB connected` and `Server running on port 3000`. Keep this terminal open. Stop the server with **Ctrl + C**. After changing `.env` you must stop and start it again.

If PowerShell says scripts are disabled, use `npm.cmd run dev` instead.

### 6. Open the website
In your browser go to **http://localhost:3000/login.html**. Use this address (not a double-clicked file and not Live Server), because the pages and the API must share one address.

### 7. Sign in as the first admin
Use `ADMIN_EMAIL` and `ADMIN_PASSWORD` from your `.env`. To create staff: ask the person to register, then in **Users** change their role to **Maintenance staff**.

## Everyday use

- **User:** *Submit a Report* (location, category, description, optional photo). Open *My Reports* to search, view status history, edit or delete while the report is `Reported`.
- **Admin:** *Reports* page: search and filter, click **View**, assign a staff member, move the status forward. Other pages: *Users*, *Categories*, *Statistics*, *Logs*.
- **Maintenance:** *Assigned Reports*: click **View**, then **Mark as Verified / Collected / Resolved** (a note is required for Resolved).

### Change the admin password
1. Edit `ADMIN_PASSWORD` in `backend/.env` (at least 12 characters) and save. Keep `ADMIN_EMAIL` the same.
2. In the **backend** folder run: `node utils/resetAdminPassword.js`
3. It prints `Admin password updated.` Log in with the new password.

## Troubleshooting

| Problem | Likely cause and fix |
| --- | --- |
| `MongoDB connection failed` | Check `MONGODB_URI`; add your IP in Atlas Network Access; percent-encode special characters in the password. |
| `EADDRINUSE` or port already in use | Another copy is running. Close the other terminal, or change `PORT` in `.env`. |
| Cannot find module / nodemon not found | You are not in the `backend` folder, or `npm install` has not been run. |
| Page looks old after a change | Press **Ctrl + F5** in the browser. |
| Redirected to the login page again and again | The token expired (default 1 hour) or the server was restarted with a new `JWT_SECRET`. Log in again. |
| `Too many login attempts` (429) | Five wrong passwords for one email from one address. Wait 15 minutes or restart the server. |
| Postman: `Email and password are required` | The request body is empty. Choose Body, raw, JSON and type the JSON. |
| Postman: `401` | The token is missing, expired or copied incompletely. Log in again and paste the whole token under Authorization, Bearer Token. |
| Photo is refused | It must be JPG, PNG or WebP and at most 5 MB. |
| `Cannot GET /something` | Use the page names in the folder structure, with `http://localhost:3000/`. |

## Project status

**Completed:** registration and login; roles with server-side checks; report submission with photo; my reports (search, edit, delete); staff assignment and status workflow with history; admin pages for users, categories, statistics and logs; search; security headers, login limit and safe error handling; admin password reset tool.

**Outstanding or optional:** an admin **Settings** page (listed in the project brief; not built); a rate limit for registration; HTTPS and deployment (production only); alerting on suspicious activity; log retention; a repeatable automated test suite inside the repository; checking responsive layout on real devices. See `docs/SECURITY.md` and `docs/TESTING.md` for details.

## Known limitations

- Photos are stored on the computer running the server (`backend/uploads/`). They are not in the database or Git, and are lost if that folder is lost. Photo metadata (such as location) is not removed.
- The login limit is kept in memory and resets when the server restarts.
- Logging out clears the token from the browser, but a copied token stays valid until it expires.
- There is no password reset by email. Only the admin password reset tool exists.
