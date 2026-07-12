import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Screen } from "@/components/Screen";
import { Header } from "@/components/Header";
import { Card, Empty } from "@/components/ui";
import { formatDateTime, formatMoney } from "@/lib/format";
import * as api from "@/lib/api";
import { colors, radius, space } from "@/lib/theme";
import type { LedgerEntry } from "@/lib/types";

export default function Books() {
  const router = useRouter();
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.getLedger();
      setEntries(data.entries);
      setTotal(data.totalCents);
    } catch {
      // ignore
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <Screen>
      <Header title="Books of the firm" back />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Card style={styles.totalCard}>
          <Text style={styles.totalLabel}>TOTAL RECORDED</Text>
          <Text style={styles.totalValue}>{formatMoney(total)}</Text>
        </Card>

        {entries.length === 0 ? (
          <Empty message="The ledger is empty — record an approved receipt to make the first entry." />
        ) : (
          <View style={styles.list}>
            {entries.map((e) => (
              <Card key={e.id} style={styles.entry}>
                <View style={styles.entryTop}>
                  <View style={styles.accountTag}>
                    <Text style={styles.accountText}>{e.account}</Text>
                  </View>
                  <Text style={styles.entryAmount}>{formatMoney(e.amount_cents)}</Text>
                </View>
                <Text style={styles.entryVendor}>{e.vendor}</Text>
                <Text style={styles.entryMemo} numberOfLines={2}>
                  {e.memo || e.description || "—"}
                </Text>
                {(e.branch || e.department) && (
                  <Text style={styles.entryMeta}>
                    {[e.branch, e.department].filter(Boolean).join(" · ")}
                  </Text>
                )}
                <Text style={styles.entryMeta}>
                  #{e.id} · {e.agent_name} · {formatDateTime(e.recorded_at)}
                </Text>
                <Text
                  style={styles.link}
                  onPress={() => router.push(`/purchase/${e.purchase_id}`)}
                >
                  View receipt →
                </Text>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl, gap: space.md },
  totalCard: { alignItems: "flex-end" },
  totalLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 0.5, color: colors.textFaint },
  totalValue: { marginTop: 4, fontSize: 26, fontWeight: "800", color: colors.success },
  list: { gap: space.md },
  entry: { gap: 5 },
  entryTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  accountTag: {
    backgroundColor: "#f1f5f9",
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  accountText: { fontSize: 12, fontWeight: "700", color: colors.textMuted },
  entryAmount: { fontSize: 16, fontWeight: "800", color: colors.text },
  entryVendor: { fontSize: 15, fontWeight: "700", color: colors.text, marginTop: 2 },
  entryMemo: { fontSize: 13, color: colors.textMuted },
  entryMeta: { fontSize: 12, color: colors.textFaint, marginTop: 2 },
  link: { fontSize: 13, fontWeight: "700", color: colors.primary, marginTop: 4 },
});
