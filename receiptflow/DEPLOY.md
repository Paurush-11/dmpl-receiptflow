# Deploying the ReceiptFlow backend

The backend is a Next.js server with a SQLite database and receipt images stored
on disk under `DATA_DIR` (default `./data`). Because it uses SQLite on the local
filesystem, deploy it to a host that gives you **one instance with a persistent
volume** — not a multi-instance / ephemeral-filesystem serverless platform.

The mobile app talks to it over HTTPS using a Bearer token, so once deployed just
point the app at the public URL (see `receiptflow-mobile/README.md`).

## Option A — Fly.io (recommended, has volumes)

```bash
cd receiptflow
fly launch --no-deploy          # accept the included fly.toml
fly volumes create receiptflow_data --size 1 --region sin
fly deploy
fly open                        # your public https URL, e.g. https://receiptflow.fly.dev
```

## Option B — Render.com

1. New → **Web Service** → connect this repo (root: `receiptflow`).
2. Runtime: **Docker** (it will use the `Dockerfile`).
3. Add a **Disk**: mount path `/data`, size 1 GB.
4. Environment: `DATA_DIR=/data`.
5. Deploy. Your URL is `https://<name>.onrender.com`.

## Option C — Any Docker host

```bash
cd receiptflow
docker build -t receiptflow .
docker run -d -p 3100:3100 -v receiptflow_data:/data --name receiptflow receiptflow
# API now at http://<host>:3100
```

## Verify the deploy

```bash
curl https://YOUR_URL/api/users     # should return the three seeded users as JSON
```

## Accounts

Seeded on first boot. Log in with username + password, or use the one-tap demo
buttons on the login screen for the demo accounts.

| Username | Password                | Role       | Notes                    |
| -------- | ----------------------- | ---------- | ------------------------ |
| `admin`  | `$ADMIN_PASSWORD`       | admin      | Creates/manages users    |
| `asha`   | `$DEMO_PASSWORD`        | agent      | Demo (one-tap available) |
| `rohan`  | `$DEMO_PASSWORD`        | approver   | Demo (one-tap available) |
| `priya`  | `$DEMO_PASSWORD`        | accountant | Demo (one-tap available) |

**Set the admin password before first launch** — seeding runs once, so set
`ADMIN_PASSWORD` (and optionally `DEMO_PASSWORD`) in the environment before the
server boots:

```bash
ADMIN_PASSWORD='a-strong-password' DEMO_PASSWORD='demo1234' <your start command>
```

If unset, the fallbacks are `change-me` (admin) and `demo1234` (demo accounts) —
fine for local demo, not for anything real. Accounts are created by the admin
(Users page) or via 6-digit enrollment codes. Delete the volume / `data` dir to
reset everything and re-seed.
