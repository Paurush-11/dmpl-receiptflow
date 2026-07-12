import { Platform } from "react-native";
import { API_URL } from "./config";
import type {
  AdminUserRow,
  EnrollmentCode,
  LedgerEntry,
  Notification,
  Purchase,
  PurchaseStatus,
  Role,
  User,
} from "./types";

export interface Catalog {
  accounts: string[];
  showrooms: string[];
  branches: string[];
  departments: string[];
}

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (authToken) headers.set("Authorization", `Bearer ${authToken}`);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(
      `Can't reach the server at ${API_URL}. Check the backend is running and the URL is right.`,
      0
    );
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(data?.error ?? `Request failed (${res.status}).`, res.status);
  }
  return data as T;
}

// --- Auth ---
export function listDemoUsers() {
  return request<{ users: User[] }>("/api/users");
}
export function login(username: string, password: string) {
  return request<{ ok: true; token: string; user: User }>("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
}
export function demoLogin(userId: number) {
  return request<{ ok: true; token: string; user: User }>("/api/demo-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  });
}
export function me() {
  return request<{ user: User } & Catalog>("/api/me");
}
export function logout() {
  return request<{ ok: true }>("/api/logout", { method: "POST" });
}

// --- Enrollment (join with a 6-digit code) ---
export function checkEnrollmentCode(code: string) {
  return request<{ role: Role }>(`/api/enroll/check?code=${encodeURIComponent(code)}`);
}
export function enroll(input: { code: string; name: string; username: string; password: string }) {
  return request<{ ok: true; token: string; user: User }>("/api/enroll", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

// --- Admin ---
export function listAllUsers() {
  return request<{ users: AdminUserRow[] }>("/api/admin/users");
}
export function createUser(input: {
  name: string;
  username: string;
  password: string;
  role: Role;
}) {
  return request<{ ok: true; user: User }>("/api/admin/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
export function listEnrollmentCodes() {
  return request<{ codes: EnrollmentCode[] }>("/api/admin/codes");
}
export function createEnrollmentCode(role: Role) {
  return request<{ ok: true; code: EnrollmentCode }>("/api/admin/codes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
}

// --- Purchases ---
export function listPurchases(params: { status?: PurchaseStatus; view?: "decided" } = {}) {
  const q = new URLSearchParams();
  if (params.status) q.set("status", params.status);
  if (params.view) q.set("view", params.view);
  const qs = q.toString();
  return request<{ purchases: Purchase[] }>(`/api/purchases${qs ? `?${qs}` : ""}`);
}
export function getPurchase(id: number) {
  return request<{ purchase: Purchase; entry: LedgerEntry | null }>(`/api/purchases/${id}`);
}
export function decidePurchase(id: number, action: "approve" | "reject", note: string) {
  return request<{ ok: true; status: PurchaseStatus }>(`/api/purchases/${id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, note }),
  });
}
export function recordPurchase(id: number, account: string, memo: string) {
  return request<{ ok: true; entryId: number }>(`/api/purchases/${id}/record`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ account, memo }),
  });
}

export interface ReceiptAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string;
}

// Multipart upload that works on native (RN file object) and web (Blob).
export async function createPurchase(input: {
  vendor: string;
  amount: string;
  description: string;
  showroom: string;
  branch: string;
  department: string;
  receipt: ReceiptAsset;
}): Promise<{ id: number }> {
  const { receipt } = input;
  const mime = receipt.mimeType ?? guessMime(receipt.uri);
  const name = receipt.fileName ?? `receipt.${extFor(mime)}`;

  const form = new FormData();
  form.append("vendor", input.vendor);
  form.append("amount", input.amount);
  form.append("description", input.description);
  form.append("showroom", input.showroom);
  form.append("branch", input.branch);
  form.append("department", input.department);

  if (Platform.OS === "web") {
    const blob = await (await fetch(receipt.uri)).blob();
    form.append("receipt", blob, name);
  } else {
    // React Native's FormData accepts this file descriptor object.
    form.append("receipt", { uri: receipt.uri, name, type: mime } as unknown as Blob);
  }

  return request<{ id: number }>("/api/purchases", { method: "POST", body: form });
}

// --- Notifications ---
export function listNotifications() {
  return request<{ notifications: Notification[]; unread: number }>("/api/notifications");
}
export function markNotificationsRead() {
  return request<{ ok: true }>("/api/notifications/read", { method: "POST" });
}

// --- Ledger ---
export function getLedger() {
  return request<{ entries: LedgerEntry[]; totalCents: number }>("/api/ledger");
}

// --- Receipt image source (expo-image needs the auth header) ---
export function receiptSource(receiptFile: string) {
  return {
    uri: `${API_URL}/api/uploads/${receiptFile}`,
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
  };
}

function guessMime(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}
function extFor(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}
