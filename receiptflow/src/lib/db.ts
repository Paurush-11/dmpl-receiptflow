import Database from "better-sqlite3";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { formatMoney } from "./format";

export type Role = "agent" | "approver" | "accountant" | "admin";
export type PurchaseStatus = "pending" | "approved" | "rejected" | "recorded";

// Roles that participate in the purchase workflow (admin is management-only).
export const WORKFLOW_ROLES: Role[] = ["agent", "approver", "accountant"];

export interface User {
  id: number;
  name: string;
  role: Role;
  username: string | null;
  is_demo: number;
}

export interface AdminUserRow {
  id: number;
  name: string;
  role: Role;
  username: string | null;
  is_demo: number;
  created_at: string | null;
}

export interface Purchase {
  id: number;
  agent_id: number;
  vendor: string;
  description: string;
  amount_cents: number;
  receipt_file: string;
  showroom: string | null;
  branch: string | null;
  department: string | null;
  status: PurchaseStatus;
  created_at: string;
  decided_by: number | null;
  decided_at: string | null;
  decision_note: string | null;
  recorded_at: string | null;
  agent_name: string;
  decider_name: string | null;
}

export interface LedgerEntry {
  id: number;
  purchase_id: number;
  account: string;
  memo: string | null;
  amount_cents: number;
  recorded_by: number;
  recorded_at: string;
  vendor: string;
  description: string;
  receipt_file: string;
  showroom: string | null;
  branch: string | null;
  department: string | null;
  agent_name: string;
  accountant_name: string;
}

export interface Notification {
  id: number;
  user_id: number;
  purchase_id: number | null;
  message: string;
  read: number;
  created_at: string;
}

export const ACCOUNT_CATEGORIES = [
  "Travel",
  "Meals & Entertainment",
  "Office Supplies",
  "Software & Subscriptions",
  "Equipment",
  "Marketing",
  "Other",
] as const;

// Organisational dimensions the agent tags each purchase with.
// Placeholder option lists — swap in the firm's real values here.
export const SHOWROOMS = [
  "Main Showroom",
  "Pre-Owned",
  "Commercial Vehicles",
] as const;

export const BRANCHES = [
  "Head Office",
  "City Branch",
  "Highway Branch",
  "Suburb Branch",
] as const;

export const DEPARTMENTS = [
  "Sales",
  "Service",
  "Spare Parts",
  "Bodyshop",
  "Insurance",
  "Finance",
  "Administration",
  "Marketing",
] as const;

// DATA_DIR lets a cloud host point the DB + uploads at a persistent volume.
const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), "data");
export const uploadsDir = path.join(dataDir, "uploads");

// Columns safe to return to clients — never includes password_hash.
const USER_COLUMNS = "id, name, role, username, is_demo";

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const hashBuf = Buffer.from(hash, "hex");
  const computed = crypto.scryptSync(password, salt, 64);
  return hashBuf.length === computed.length && crypto.timingSafeEqual(hashBuf, computed);
}

// Seeded demo accounts (one-tap login) + a starter admin who creates real users.
// Passwords come from env vars so real deployments keep secrets out of source
// control; the fallbacks are placeholders for local demo only. Seeding runs once
// (first boot / after deleting data/), so set these before first launch.
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo1234";
const DEMO_ACCOUNTS: { name: string; role: Role; username: string }[] = [
  { name: "Asha Verma", role: "agent", username: "asha" },
  { name: "Rohan Mehta", role: "approver", username: "rohan" },
  { name: "Priya Iyer", role: "accountant", username: "priya" },
];
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "change-me";

function createDb(): Database.Database {
  fs.mkdirSync(uploadsDir, { recursive: true });
  const db = new Database(path.join(dataDir, "app.db"));
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('agent','approver','accountant','admin')),
      username TEXT UNIQUE,
      password_hash TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id INTEGER NOT NULL REFERENCES users(id),
      vendor TEXT NOT NULL,
      description TEXT NOT NULL,
      amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
      receipt_file TEXT NOT NULL,
      showroom TEXT,
      branch TEXT,
      department TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','recorded')),
      created_at TEXT NOT NULL,
      decided_by INTEGER REFERENCES users(id),
      decided_at TEXT,
      decision_note TEXT,
      recorded_at TEXT
    );
    CREATE TABLE IF NOT EXISTS ledger_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_id INTEGER NOT NULL UNIQUE REFERENCES purchases(id),
      account TEXT NOT NULL,
      memo TEXT,
      amount_cents INTEGER NOT NULL,
      recorded_by INTEGER NOT NULL REFERENCES users(id),
      recorded_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      purchase_id INTEGER REFERENCES purchases(id),
      message TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS enrollment_codes (
      code TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK (role IN ('agent','approver','accountant','admin')),
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL,
      used_by INTEGER REFERENCES users(id),
      used_at TEXT
    );
  `);
  migrateUsers(db);
  migratePurchases(db);
  seedUsers(db);
  return db;
}

// Adds the showroom/branch/department columns to an existing purchases table.
// Plain ADD COLUMN — no CHECK/FK involved, so no table rebuild needed.
function migratePurchases(db: Database.Database): void {
  const cols = db.prepare("PRAGMA table_info(purchases)").all() as { name: string }[];
  const names = new Set(cols.map((c) => c.name));
  for (const col of ["showroom", "branch", "department"]) {
    if (!names.has(col)) db.exec(`ALTER TABLE purchases ADD COLUMN ${col} TEXT`);
  }
}

// Upgrades an old-schema users table (roles without 'admin', no auth columns) to
// the new one. Rebuilding the table means dropping the parent of existing FK
// references, so foreign-key enforcement is toggled off for the migration only
// (the ids are preserved, so nothing is actually orphaned). PRAGMA foreign_keys
// is a no-op inside a transaction, so it must be set outside of one.
function migrateUsers(db: Database.Database): void {
  const cols = db.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  if (cols.some((c) => c.name === "username")) return; // already migrated

  const fkWasOn = db.pragma("foreign_keys", { simple: true }) === 1;
  db.pragma("foreign_keys = OFF");
  try {
    const rebuild = db.transaction(() => {
      db.exec(`
        CREATE TABLE users_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('agent','approver','accountant','admin')),
          username TEXT UNIQUE,
          password_hash TEXT,
          is_demo INTEGER NOT NULL DEFAULT 0,
          created_at TEXT
        );
        INSERT INTO users_new (id, name, role, is_demo) SELECT id, name, role, 0 FROM users;
        DROP TABLE users;
        ALTER TABLE users_new RENAME TO users;
      `);
    });
    rebuild.immediate();
  } finally {
    if (fkWasOn) db.pragma("foreign_keys = ON");
  }
}

// Idempotent: gives the demo accounts usernames + passwords (backfilling migrated
// rows by name) and ensures a starter admin exists.
function seedUsers(db: Database.Database): void {
  const seed = db.transaction(() => {
    const byUsername = db.prepare("SELECT id FROM users WHERE username = ?");
    const legacyByName = db.prepare("SELECT id FROM users WHERE name = ? AND username IS NULL");
    const insert = db.prepare(
      "INSERT INTO users (name, role, username, password_hash, is_demo, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    );
    const backfill = db.prepare(
      "UPDATE users SET username = ?, password_hash = ?, is_demo = 1 WHERE id = ?"
    );
    for (const acc of DEMO_ACCOUNTS) {
      if (byUsername.get(acc.username)) continue;
      const legacy = legacyByName.get(acc.name) as { id: number } | undefined;
      const hash = hashPassword(DEMO_PASSWORD);
      if (legacy) backfill.run(acc.username, hash, legacy.id);
      else insert.run(acc.name, acc.role, acc.username, hash, 1, now());
    }
    if (!byUsername.get(ADMIN_USERNAME)) {
      insert.run("Admin", "admin", ADMIN_USERNAME, hashPassword(ADMIN_PASSWORD), 0, now());
    }
  });
  seed.immediate();
}

// Cache on globalThis so Next.js dev-mode hot reloads reuse one connection.
const globalForDb = globalThis as unknown as { __receiptflowDb?: Database.Database };
const db = globalForDb.__receiptflowDb ?? (globalForDb.__receiptflowDb = createDb());

function now(): string {
  return new Date().toISOString();
}

// Only the seeded demo users — powers the one-tap demo login picker.
export function getDemoUsers(): User[] {
  return db
    .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE is_demo = 1 ORDER BY id`)
    .all() as User[];
}

// Full roster for the admin console.
export function listAllUsers(): AdminUserRow[] {
  return db
    .prepare(
      "SELECT id, name, role, username, is_demo, created_at FROM users ORDER BY (role = 'admin') DESC, role, name"
    )
    .all() as AdminUserRow[];
}

// --- Credentials ---

export function authenticate(username: string, password: string): User | null {
  const row = db
    .prepare(`SELECT ${USER_COLUMNS}, password_hash FROM users WHERE username = ?`)
    .get(username) as (User & { password_hash: string | null }) | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) return null;
  const { password_hash: _ignored, ...user } = row;
  void _ignored;
  return user;
}

export function isUsernameTaken(username: string): boolean {
  return !!db.prepare("SELECT 1 FROM users WHERE username = ?").get(username);
}

// Admin-only user creation.
export function createUser(input: {
  name: string;
  username: string;
  password: string;
  role: Role;
}): User {
  if (isUsernameTaken(input.username)) {
    throw new Error("That username is already taken.");
  }
  const info = db
    .prepare(
      "INSERT INTO users (name, role, username, password_hash, is_demo, created_at) VALUES (?, ?, ?, ?, 0, ?)"
    )
    .run(input.name, input.role, input.username, hashPassword(input.password), now());
  return getUser(Number(info.lastInsertRowid))!;
}

// --- Enrollment codes (admin hands out a 6-digit code that carries a role) ---

export interface EnrollmentCodeRow {
  code: string;
  role: Role;
  created_at: string;
  used_by: number | null;
  used_at: string | null;
  used_by_name: string | null;
}

export function createEnrollmentCode(role: Role, adminId: number): EnrollmentCodeRow {
  // 6-digit numeric code, retried until unique.
  let code = "";
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
    if (!db.prepare("SELECT 1 FROM enrollment_codes WHERE code = ?").get(candidate)) {
      code = candidate;
      break;
    }
  }
  if (!code) throw new Error("Could not generate a unique code, try again.");
  db.prepare(
    "INSERT INTO enrollment_codes (code, role, created_by, created_at) VALUES (?, ?, ?, ?)"
  ).run(code, role, adminId, now());
  return getEnrollmentCode(code)!;
}

const ENROLLMENT_SELECT = `
  SELECT c.code, c.role, c.created_at, c.used_by, c.used_at, u.name AS used_by_name
  FROM enrollment_codes c
  LEFT JOIN users u ON u.id = c.used_by
`;

export function getEnrollmentCode(code: string): EnrollmentCodeRow | undefined {
  return db.prepare(`${ENROLLMENT_SELECT} WHERE c.code = ?`).get(code) as
    | EnrollmentCodeRow
    | undefined;
}

export function listEnrollmentCodes(): EnrollmentCodeRow[] {
  return db.prepare(`${ENROLLMENT_SELECT} ORDER BY c.created_at DESC`).all() as EnrollmentCodeRow[];
}

// Redeems a code: creates a user with the code's role and marks the code used.
export function enrollWithCode(input: {
  code: string;
  name: string;
  username: string;
  password: string;
}): User {
  const runTxn = db.transaction(() => {
    const row = db
      .prepare("SELECT role, used_by FROM enrollment_codes WHERE code = ?")
      .get(input.code) as { role: Role; used_by: number | null } | undefined;
    if (!row) throw new Error("That code isn't valid.");
    if (row.used_by !== null) throw new Error("That code has already been used.");
    if (isUsernameTaken(input.username)) throw new Error("That username is already taken.");

    const info = db
      .prepare(
        "INSERT INTO users (name, role, username, password_hash, is_demo, created_at) VALUES (?, ?, ?, ?, 0, ?)"
      )
      .run(input.name, row.role, input.username, hashPassword(input.password), now());
    const userId = Number(info.lastInsertRowid);
    db.prepare("UPDATE enrollment_codes SET used_by = ?, used_at = ? WHERE code = ?").run(
      userId,
      now(),
      input.code
    );
    return userId;
  });
  return getUser(runTxn())!;
}

// --- Sessions (bearer-token auth for the mobile apps) ---

export function createSession(userId: number): string {
  const token = crypto.randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)").run(
    token,
    userId,
    now()
  );
  return token;
}

export function getUserByToken(token: string): User | undefined {
  return db
    .prepare(
      `SELECT u.id, u.name, u.role, u.username, u.is_demo
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`
    )
    .get(token) as User | undefined;
}

export function deleteSession(token: string): void {
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function getUser(id: number): User | undefined {
  if (!Number.isInteger(id)) return undefined;
  return db.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).get(id) as User | undefined;
}

function usersByRole(role: Role): User[] {
  return db.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE role = ?`).all(role) as User[];
}

const PURCHASE_SELECT = `
  SELECT p.*, a.name AS agent_name, d.name AS decider_name
  FROM purchases p
  JOIN users a ON a.id = p.agent_id
  LEFT JOIN users d ON d.id = p.decided_by
`;

export function getPurchase(id: number): Purchase | undefined {
  if (!Number.isInteger(id)) return undefined;
  return db.prepare(`${PURCHASE_SELECT} WHERE p.id = ?`).get(id) as Purchase | undefined;
}

export function listPurchases(
  filter: { agentId?: number; status?: PurchaseStatus | PurchaseStatus[] } = {}
): Purchase[] {
  const where: string[] = [];
  const args: (number | string)[] = [];
  if (filter.agentId !== undefined) {
    where.push("p.agent_id = ?");
    args.push(filter.agentId);
  }
  if (filter.status !== undefined) {
    const statuses = Array.isArray(filter.status) ? filter.status : [filter.status];
    where.push(`p.status IN (${statuses.map(() => "?").join(",")})`);
    args.push(...statuses);
  }
  const sql =
    PURCHASE_SELECT +
    (where.length ? ` WHERE ${where.join(" AND ")}` : "") +
    " ORDER BY p.id DESC";
  return db.prepare(sql).all(...args) as Purchase[];
}

export function listRecentlyDecided(limit: number): Purchase[] {
  return db
    .prepare(
      `${PURCHASE_SELECT} WHERE p.decided_at IS NOT NULL ORDER BY p.decided_at DESC, p.id DESC LIMIT ?`
    )
    .all(limit) as Purchase[];
}

export function createPurchase(input: {
  agentId: number;
  vendor: string;
  description: string;
  amountCents: number;
  receiptFile: string;
  showroom: string;
  branch: string;
  department: string;
}): Purchase {
  const info = db
    .prepare(
      `INSERT INTO purchases (agent_id, vendor, description, amount_cents, receipt_file, showroom, branch, department, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
    .run(
      input.agentId,
      input.vendor,
      input.description,
      input.amountCents,
      input.receiptFile,
      input.showroom,
      input.branch,
      input.department,
      now()
    );
  const purchase = getPurchase(Number(info.lastInsertRowid))!;
  const money = formatMoney(purchase.amount_cents);
  for (const approver of usersByRole("approver")) {
    addNotification(
      approver.id,
      purchase.id,
      `${purchase.agent_name} submitted a ${money} purchase from ${purchase.vendor} — awaiting your approval.`
    );
  }
  return purchase;
}

export function decidePurchase(
  id: number,
  approver: User,
  action: "approve" | "reject",
  note: string
): Purchase {
  const purchase = getPurchase(id);
  if (!purchase) throw new Error("Purchase not found.");
  const status = action === "approve" ? "approved" : "rejected";
  const result = db
    .prepare(
      "UPDATE purchases SET status = ?, decided_by = ?, decided_at = ?, decision_note = ? WHERE id = ? AND status = 'pending'"
    )
    .run(status, approver.id, now(), note || null, id);
  if (result.changes === 0) throw new Error("This purchase has already been decided.");

  const money = formatMoney(purchase.amount_cents);
  if (action === "approve") {
    addNotification(
      purchase.agent_id,
      id,
      `${approver.name} approved your ${money} purchase from ${purchase.vendor}.`
    );
    for (const accountant of usersByRole("accountant")) {
      addNotification(
        accountant.id,
        id,
        `Approved receipt: ${money} from ${purchase.vendor} (submitted by ${purchase.agent_name}) is ready to be recorded in the books.`
      );
    }
  } else {
    addNotification(
      purchase.agent_id,
      id,
      `${approver.name} rejected your ${money} purchase from ${purchase.vendor}.${note ? ` Note: ${note}` : ""}`
    );
  }
  return getPurchase(id)!;
}

export function recordPurchase(
  id: number,
  accountant: User,
  account: string,
  memo: string
): LedgerEntry {
  const purchase = getPurchase(id);
  if (!purchase) throw new Error("Purchase not found.");
  const runTxn = db.transaction(() => {
    const result = db
      .prepare("UPDATE purchases SET status = 'recorded', recorded_at = ? WHERE id = ? AND status = 'approved'")
      .run(now(), id);
    if (result.changes === 0) throw new Error("Only approved purchases can be recorded.");
    const info = db
      .prepare(
        `INSERT INTO ledger_entries (purchase_id, account, memo, amount_cents, recorded_by, recorded_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(id, account, memo || null, purchase.amount_cents, accountant.id, now());
    return Number(info.lastInsertRowid);
  });
  const entryId = runTxn();
  addNotification(
    purchase.agent_id,
    id,
    `${accountant.name} recorded your ${formatMoney(purchase.amount_cents)} purchase from ${purchase.vendor} in the books (entry #${entryId}).`
  );
  return getLedgerEntryForPurchase(id)!;
}

const LEDGER_SELECT = `
  SELECT l.*, p.vendor, p.description, p.receipt_file,
         p.showroom, p.branch, p.department,
         a.name AS agent_name, acc.name AS accountant_name
  FROM ledger_entries l
  JOIN purchases p ON p.id = l.purchase_id
  JOIN users a ON a.id = p.agent_id
  JOIN users acc ON acc.id = l.recorded_by
`;

export function getLedgerEntries(): LedgerEntry[] {
  return db.prepare(`${LEDGER_SELECT} ORDER BY l.id DESC`).all() as LedgerEntry[];
}

export function getLedgerEntryForPurchase(purchaseId: number): LedgerEntry | undefined {
  return db.prepare(`${LEDGER_SELECT} WHERE l.purchase_id = ?`).get(purchaseId) as
    | LedgerEntry
    | undefined;
}

function addNotification(userId: number, purchaseId: number | null, message: string) {
  db.prepare(
    "INSERT INTO notifications (user_id, purchase_id, message, read, created_at) VALUES (?, ?, ?, 0, ?)"
  ).run(userId, purchaseId, message, now());
}

export function listNotifications(userId: number): Notification[] {
  return db
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30")
    .all(userId) as Notification[];
}

export function unreadCount(userId: number): number {
  const row = db
    .prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0")
    .get(userId) as { n: number };
  return row.n;
}

export function markAllRead(userId: number) {
  db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0").run(userId);
}
