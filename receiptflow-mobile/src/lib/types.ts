// Mirrors the backend's shapes (receiptflow/src/lib/db.ts).
export type Role = "agent" | "approver" | "accountant" | "admin";
export type PurchaseStatus = "pending" | "approved" | "rejected" | "recorded";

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

export interface EnrollmentCode {
  code: string;
  role: Role;
  created_at: string;
  used_by: number | null;
  used_at: string | null;
  used_by_name: string | null;
}
