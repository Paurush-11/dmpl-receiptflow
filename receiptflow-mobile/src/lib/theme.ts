// Shared design tokens — mirrors the ReceiptFlow web app's palette.
export const colors = {
  bg: "#f1f5f9",
  card: "#ffffff",
  border: "#e2e8f0",
  borderStrong: "#cbd5e1",
  text: "#0f172a",
  textMuted: "#64748b",
  textFaint: "#94a3b8",
  primary: "#4f46e5",
  primaryDark: "#4338ca",
  primaryText: "#ffffff",

  agent: { bg: "#e0f2fe", text: "#0369a1" },
  approver: { bg: "#ede9fe", text: "#6d28d9" },
  accountant: { bg: "#d1fae5", text: "#047857" },
  admin: { bg: "#e2e8f0", text: "#334155" },

  status: {
    pending: { bg: "#fef3c7", text: "#92400e", label: "Awaiting approval" },
    approved: { bg: "#dbeafe", text: "#1e40af", label: "Approved · to record" },
    rejected: { bg: "#ffe4e6", text: "#be123c", label: "Rejected" },
    recorded: { bg: "#d1fae5", text: "#065f46", label: "Recorded in books" },
  },

  success: "#059669",
  danger: "#e11d48",
  warning: "#d97706",
} as const;

export const radius = { sm: 8, md: 12, lg: 16, full: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
