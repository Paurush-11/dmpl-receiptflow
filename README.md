# DMPLreceiptflow

A role-based purchase-approval and bookkeeping app. An **agent** submits a
purchase with a photo of the receipt, an **approver** approves or rejects it, and
an **accountant** records approved receipts in the firm's books. An **admin**
manages accounts. Ships as a web app and native iOS/Android apps sharing one
backend.

## Repository layout

| Path | What it is |
| ---- | ---------- |
| [`receiptflow/`](receiptflow) | Next.js 15 web app **+ the shared backend API** (SQLite via better-sqlite3). Runs on port 3100. |
| [`receiptflow-mobile/`](receiptflow-mobile) | Expo / React Native app (iOS + Android) that talks to the same backend over HTTP. |

## The flow

1. **Agent** submits a purchase — vendor, amount, showroom / branch / department,
   and a receipt photo.
2. **Approver** is notified, reviews the receipt, and approves or rejects it
   (a note is required on rejection). Approvers can also view the books.
3. **Accountant** is notified of approved receipts and posts each to the ledger
   ("books of the firm") under an expense account.
4. Everyone is kept in sync with in-app notifications.

## Accounts & roles

- **Login** is username + password. **Admins** create accounts (Users screen) or
  hand out a **6-digit enrollment code** tied to a role — whoever enters the code
  joins with that role.
- Seeded demo accounts (one-tap on the login screen): `asha`, `rohan`, `priya`
  (agent / approver / accountant), plus an `admin`. Their passwords are set by the
  `DEMO_PASSWORD` and `ADMIN_PASSWORD` environment variables.

> ⚠️ **Set `ADMIN_PASSWORD` in the environment before first launch.** Seeding runs
> once, so an unset admin password falls back to the placeholder `change-me` —
> fine for local demo, never for a real deployment. Demo accounts fall back to
> `demo1234`. See [`receiptflow/DEPLOY.md`](receiptflow/DEPLOY.md).

## Running it

**Backend + web app**

```bash
cd receiptflow
npm install
npm run dev -- -p 3100      # http://localhost:3100
```

**Mobile app**

```bash
cd receiptflow-mobile
npm install
npx expo start              # scan the QR with Expo Go
```

The mobile app auto-targets the backend (env `EXPO_PUBLIC_API_URL`, else your
Mac's LAN IP on port 3100). See [`receiptflow-mobile/README.md`](receiptflow-mobile/README.md)
and [`receiptflow/DEPLOY.md`](receiptflow/DEPLOY.md) for details.

## Tech

Next.js 15 (App Router) · better-sqlite3 · Tailwind CSS v4 · scrypt password
hashing · Expo SDK 57 · expo-router · React Native.
