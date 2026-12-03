# Postman guide

Postman lets you call the API directly, without the website. Use it to check what the server allows and refuses.

**Before you start:** the server must be running (`npm run dev` in the `backend` folder) and your `backend/.env` must be set up (see README). All addresses start with `http://localhost:3000` (change the port if you changed `PORT`).

## How to send a request
1. In Postman click **+** for a new tab and choose the method (GET, POST, PATCH, DELETE).
2. Type the full address, for example `http://localhost:3000/api/auth/login`.
3. For requests with a body: open **Body**, choose **raw**, set the dropdown to **JSON**, and type the JSON.
4. For requests that need a login: open **Authorization**, choose **Bearer Token**, and paste the token **without quotation marks and without the word Bearer**.
5. Click **Send** and compare the status code and message with the **Expected** column.

To get a token, send the login request below and copy the `token` value from the response. Tokens expire (default 1 hour). Do not share tokens or passwords, and hide them in screenshots.

## Requests in a sensible order

Status of **Run by you**: `Yes` means you ran it and reported the expected result in our conversation. `No` means it has not been run in Postman by you.

### Accounts
| # | Request | Body | Token | Expected | Run by you |
| --- | --- | --- | --- | --- | --- |
| 1 | POST `/api/auth/login` | `{"email":"<admin email>","password":"<admin password>"}` | none | 200, response has `token` and `user.role` = `admin` | Yes |
| 2 | POST `/api/auth/login` | empty body | none | 400 `Email and password are required.` | Yes (seen by accident) |
| 3 | POST `/api/auth/login` | right email, wrong password | none | 401 `Invalid email or password.` | No |
| 4 | POST `/api/auth/login` | wrong password 6 times in a row, same email | none | first 5 give 401, the 6th gives 429 and `Retry-After` | No |
| 5 | POST `/api/auth/register` | `{"name":"Test","email":"test@example.com","password":"long-enough-1"}` | none | 201, role `user` | No (done on the website) |
| 6 | POST `/api/auth/register` | same email again | none | 409 | No |
| 7 | GET `/api/users/me` | none | any user | 200 your name and role, no password hash | No |

### Users (admin only)
| # | Request | Body | Token | Expected | Run by you |
| --- | --- | --- | --- | --- | --- |
| 8 | GET `/api/users` | none | admin | 200 list of users | Yes |
| 9 | GET `/api/users` | none | user or staff | 403 | No |
| 10 | PATCH `/api/users/<USER_ID>/role` | `{"role":"maintenance"}` | admin | 200 role is `maintenance` | Yes |
| 11 | PATCH `/api/users/<YOUR_OWN_ID>/role` | `{"role":"user"}` | admin | 409 cannot change own role | No |
| 12 | PATCH `/api/users/<USER_ID>/role` | `{"role":"boss"}` | admin | 400 | No |

### Reports
| # | Request | Body | Token | Expected | Run by you |
| --- | --- | --- | --- | --- | --- |
| 13 | GET `/api/reports/locations` | none | any | 200 the five locations | No |
| 14 | POST `/api/reports` | `{"location":{"name":"Library"},"category":"recyclable","description":"Bin is full"}` | any | 201, status `Reported` (done on the website) | No (website: yes) |
| 15 | POST `/api/reports` | `category` that is not available, or `location.name` not in the list | any | 400 | No |
| 16 | GET `/api/reports/mine?page=1&limit=10&search=lib` | none | any | 200 only your reports, with `pagination` | No |
| 17 | GET `/api/reports?status=Reported&search=lib` | none | admin (all) or staff (assigned only) | 200 | Yes (without filters) |
| 18 | GET `/api/reports` | none | user | 403 | No |
| 19 | GET `/api/reports/<REPORT_ID>` | none | admin or the owner | 200 with `statusHistory` | Yes |
| 20 | GET `/api/reports/<REPORT_ID>` | none | another user | 404 | No |
| 21 | PATCH `/api/reports/<REPORT_ID>` | `{"location":{"name":"Field"},"category":"biodegradable","description":"New text"}` | the owner, status `Reported` | 200 | No |
| 22 | DELETE `/api/reports/<REPORT_ID>` | none | the owner, status `Reported` | 200 | No |
| 23 | PATCH or DELETE the same report after it is Verified | as above | the owner | 409 | No |

### Assignment and status
| # | Request | Body | Token | Expected | Run by you |
| --- | --- | --- | --- | --- | --- |
| 24 | PATCH `/api/reports/<REPORT_ID>/assignment` | `{"staffId":"<STAFF_ID>"}` | admin | 200 | Yes |
| 25 | same, with a staffId of a normal user | `{"staffId":"<USER_ID>"}` | admin | 400 | No |
| 26 | PATCH `/api/reports/<REPORT_ID>/status` | `{"status":"Verified","note":"Checked on site"}` | admin or assigned staff | 200 | Yes |
| 27 | same, jumping ahead | `{"status":"Resolved","note":"Skipping"}` | admin | 409 | Yes |
| 28 | same, `Resolved` without a note | `{"status":"Resolved"}` | staff, status `Collected` | 400 | No |
| 29 | same, by staff not assigned to it | any | other staff | 404 | No |

### Photos (the body is the image file, not JSON)
| # | Request | Setup | Token | Expected | Run by you |
| --- | --- | --- | --- | --- | --- |
| 30 | POST `/api/reports/<REPORT_ID>/photo` | Body, **binary**, choose a JPG; Headers: `Content-Type: image/jpeg` | the owner, status `Reported` | 201 | No (website: not reported) |
| 31 | same, a text file renamed to `.jpg` | Content-Type `image/jpeg` | the owner | 400 | No |
| 32 | same again on the same report | | the owner | 409 | No |
| 33 | GET `/api/reports/<REPORT_ID>/photo` | | owner, admin or assigned staff | 200 the image (use **Send and Download** to see it) | No |

### Categories, statistics, logs (admin only unless noted)
| # | Request | Body | Expected | Run by you |
| --- | --- | --- | --- | --- |
| 34 | GET `/api/categories` (any login) | none | 200 available categories | No |
| 35 | GET `/api/categories?all=true` | none | 200 including turned-off ones | No |
| 36 | POST `/api/categories` | `{"name":"glass"}` | 201 | No |
| 37 | PATCH `/api/categories/<ID>` | `{"active":false}` | 200 (409 if it is the last available one) | No |
| 38 | GET `/api/stats` | none | 200 totals, per status, per location, per category | No |
| 39 | GET `/api/logs?page=1&limit=20&action=login_failed` | none | 200 | No |
| 40 | DELETE `/api/logs` | none | 404 (logs cannot be deleted through the API) | No |

### Security checks worth doing once
| Request | Expected |
| --- | --- |
| Any protected request with no token | 401 |
| Any protected request with the token changed by one character | 401 |
| `POST /api/auth/login` with body `{"email":{"$ne":""},"password":{"$ne":""}}` | 400 (objects are refused) |
| Any admin URL with a normal user's token | 403 |
| `GET /.env` and `GET /uploads/anything.jpg` | 404 |
| `GET /api/health` | 200 `{"status":"ok"}` |
