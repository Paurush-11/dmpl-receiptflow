import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { StatusBadge } from "./Badge";
import { formatDateTime, formatMoney } from "@/lib/format";
import { colors, radius, space } from "@/lib/theme";
import type { Purchase } from "@/lib/types";

export function PurchaseRow({ purchase, showAgent }: { purchase: Purchase; showAgent?: boolean }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push(`/purchase/${purchase.id}`)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: "#f8fafc" }]}
    >
      <View style={styles.main}>
        <Text style={styles.vendor} numberOfLines={1}>
          {purchase.vendor}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {showAgent ? `${purchase.agent_name} · ` : ""}
          {formatDateTime(purchase.created_at)}
        </Text>
        <View style={styles.badgeRow}>
          <StatusBadge status={purchase.status} />
        </View>
      </View>
      <Text style={styles.amount}>{formatMoney(purchase.amount_cents)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space.md,
  },
  main: { flex: 1, minWidth: 0, gap: 3 },
  vendor: { fontSize: 15, fontWeight: "700", color: colors.text },
  meta: { fontSize: 12, color: colors.textFaint },
  badgeRow: { marginTop: 4, flexDirection: "row" },
  amount: { fontSize: 15, fontWeight: "800", color: colors.text },
});
