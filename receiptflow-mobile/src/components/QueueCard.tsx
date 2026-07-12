import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Button } from "./ui";
import { formatDateTime, formatMoney } from "@/lib/format";
import * as api from "@/lib/api";
import { colors, radius, space } from "@/lib/theme";
import type { Purchase } from "@/lib/types";

export function QueueCard({ purchase, actionLabel }: { purchase: Purchase; actionLabel: string }) {
  const router = useRouter();
  const open = () => router.push(`/purchase/${purchase.id}`);
  return (
    <View style={styles.card}>
      <Pressable onPress={open}>
        <Image
          source={api.receiptSource(purchase.receipt_file)}
          style={styles.image}
          contentFit="cover"
          transition={150}
        />
      </Pressable>
      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.vendor} numberOfLines={1}>
            {purchase.vendor}
          </Text>
          <Text style={styles.amount}>{formatMoney(purchase.amount_cents)}</Text>
        </View>
        <Text style={styles.desc} numberOfLines={2}>
          {purchase.description || "No description provided."}
        </Text>
        <Text style={styles.meta}>
          {purchase.agent_name} · {formatDateTime(purchase.created_at)}
        </Text>
        <Button label={actionLabel} onPress={open} style={{ marginTop: space.sm }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  image: { width: "100%", height: 150, backgroundColor: "#e2e8f0" },
  body: { padding: space.md, gap: 4 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm },
  vendor: { fontSize: 15, fontWeight: "700", color: colors.text, flex: 1, minWidth: 0 },
  amount: { fontSize: 15, fontWeight: "800", color: colors.text },
  desc: { fontSize: 13, color: colors.textMuted, minHeight: 34 },
  meta: { fontSize: 12, color: colors.textFaint },
});
