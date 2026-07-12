import { StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/lib/theme";
import type { PurchaseStatus, Role } from "@/lib/types";

const ROLE_STYLE: Record<Role, { bg: string; text: string }> = {
  agent: colors.agent,
  approver: colors.approver,
  accountant: colors.accountant,
  admin: colors.admin,
};

export function RoleBadge({ role }: { role: Role }) {
  const s = ROLE_STYLE[role];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.text, { color: s.text, textTransform: "capitalize" }]}>{role}</Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: PurchaseStatus }) {
  const s = colors.status[status];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.text, { color: s.text }]}>{s.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  text: { fontSize: 12, fontWeight: "700" },
});
