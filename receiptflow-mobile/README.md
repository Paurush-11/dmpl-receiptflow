# ReceiptFlow — mobile (iOS + Android)

Native Expo/React Native client for the ReceiptFlow purchase-approval workflow.
Three roles — **agent** (submit a purchase + snap the receipt), **approver**
(approve/reject), **accountant** (record approved receipts in the books) — all
talking to the shared ReceiptFlow backend over HTTPS with a Bearer token.

## 1. Point the app at your backend

The app resolves the API URL in this order:

1. `EXPO_PUBLIC_API_URL` environment variable (use this for your deployed backend)
2. `extra.apiUrl` in `app.json`
3. In dev via Expo Go: your Mac's LAN IP + `:3100` (auto-detected from Metro)
4. `http://localhost:3100` (web / simulator)

For the cloud backend you deployed (see `../receiptflow/DEPLOY.md`):

```bash
export EXPO_PUBLIC_API_URL=https://your-backend.fly.dev
```

## 2. Run it

```bash
npm install
npx expo start
```

Then:

- **iOS**: press `i` (simulator) or scan the QR code with the Camera app (Expo Go).
- **Android**: press `a` (emulator) or scan the QR code in the Expo Go app.
- **Web preview**: press `w`.

> Running the backend locally instead of in the cloud? Start it
> (`cd ../receiptflow && npm run dev -- -p 3100`) and open the app through Expo Go
> **on the same Wi-Fi** — it auto-targets your Mac's LAN IP on port 3100.

## 3. Build store binaries (optional)

```bash
npm install -g eas-cli
eas login
eas build --platform ios       # App Store build
eas build --platform android   # Play Store build
```

Set `EXPO_PUBLIC_API_URL` in an EAS build profile (`eas.json`) so release builds
point at your production backend.

## Accounts

Sign in with a username + password, or tap **Try a demo account** on the login
screen for the one-tap demo users.

| Username | Password          | Role       |
| -------- | ----------------- | ---------- |
| `admin`  | `$ADMIN_PASSWORD` | admin (manages users) |
| `asha`   | `$DEMO_PASSWORD`  | agent      |
| `rohan`  | `$DEMO_PASSWORD`  | approver   |
| `priya`  | `$DEMO_PASSWORD`  | accountant |

Passwords are set by the backend's `ADMIN_PASSWORD` / `DEMO_PASSWORD` env vars
(local fallbacks: `change-me` and `demo1234`). New accounts are created by the
admin from the **Users** screen, or by handing out a 6-digit enrollment code.
