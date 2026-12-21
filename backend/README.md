# Kairali Match Makers — Backend API

Express + MongoDB backend for the [Kairali Match Makers](../frontend) frontend.

## Setup

```bash
npm install
npm run dev
```

Runs on `http://localhost:3000` by default (matches the frontend's `axiosInstance` baseURL).

## Requirements

- Node.js 20.19 or newer
- MongoDB 4.2 or newer, running locally at `mongodb://127.0.0.1:27017` (see `.env`), or point `MONGODB_URI` at a MongoDB Atlas connection string instead.

## Note on payments

Contact-info requests are created via `POST /contact-requests` directly — Stripe/payment collection was intentionally left out of the frontend for now, so this simply records the request without charging anything.

## Authentication

- **Members**: the frontend sends its Firebase ID token as `Authorization: Bearer <token>`. The API verifies it against Google's public certificates, so no service-account key is needed, only `FIREBASE_PROJECT_ID`. If that variable is missing, member routes answer 503 rather than letting requests through.
- **Admin panel**: `/api/admin/*` uses its own login and a JWT signed with `ADMIN_JWT_SECRET`. Create an account, or change its password, with `node scripts/createAdmin.js <username> [--name "<name>"]`. The password is asked for, and changing it ends all of that admin's sessions.
- **Site admins** (`/adminDashboard`) are members whose record has the role `admin`. List them with `node scripts/siteAdmins.js`; remove the role with `--revoke <email>`.
- Each member record is tied to one Firebase account. A different account with the same email is accepted only if Firebase has verified the address.
- **Public**: profile cards, filter locations, counters, success stories, the contact form and the OTP routes. Profile cards never contain the date of birth, phone number or email address.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB connection string |
| `FIREBASE_PROJECT_ID` | yes | Project whose ID tokens are accepted (`VITE_PROJECT_ID` is used if this is unset) |
| `FIREBASE_API_KEY` | for mobile login | The Firebase web API key (the same value as `VITE_API_KEY`, which is used if this is unset). Logging in with a mobile number checks the password with Firebase before revealing which email the number belongs to; without the key that login answers 503 and email login still works |
| `ADMIN_JWT_SECRET` | yes | Signs admin panel sessions |
| `IMGBB_API_KEY` | yes | Photo uploads. Without it uploads answer 503; everything else works |
| `CLIENT_ORIGIN` | if the site is on another origin | Allowed CORS origins, comma separated. Default `http://localhost:5173` |
| `SMTP_EMAIL`, `SMTP_PASSWORD` | yes | Account that sends registration codes |
| `SMTP_HOST`, `SMTP_PORT` | no | Default `smtp.gmail.com` and `587` |
| `SMTP_FROM_NAME` | no | Sender name |
| `CONTACT_NOTIFY_EMAIL` | no | Also emails new contact enquiries to this address. Enquiries are always saved and listed in the admin panel |

## Photos

The browser sends photos to `POST /api/uploads` (members) or `/api/admin/uploads` (staff). The server checks the size (2 MB) and real file type, forwards them to imgbb, and records who uploaded them. Only the uploader can attach a photo; photos already on a profile stay valid.

imgbb has no documented delete call, only a private delete link per photo. Photos that nothing uses any more are listed under **Unused Photos** in the admin panel, where staff open the link and the server then checks that the photo is gone.

## Removing old copies of personal data

Older `premiummembers`, `favourites` and `contactrequests` documents hold copies of profile data that the app no longer reads. After deploying, and after a normal database backup:

```bash
node scripts/removeDuplicatePersonalData.js                    # report only
node scripts/removeDuplicatePersonalData.js --apply <file>     # back up to <file>, then remove
node scripts/removeDuplicatePersonalData.js --restore <file>   # undo
```

`<file>` contains personal data. Keep it outside the project and delete it when it is no longer needed. Try this on staging first.

## Tests

```bash
npm test
```

The tests run the real app against a temporary in-memory MongoDB, whose binary is downloaded on the first run. They never touch `MONGODB_URI`.
