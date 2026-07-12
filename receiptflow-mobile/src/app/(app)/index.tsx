import { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { Header } from "@/components/Header";
import { RoleBadge } from "@/components/Badge";
import { Avatar, Button, Empty, StatCard } from "@/components/ui";
import { PurchaseRow } from "@/components/PurchaseRow";
import { QueueCard } from "@/components/QueueCard";
import { AdminPanel } from "@/components/AdminPanel";
import { useAuth } from "@/lib/auth";
import * as api from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { colors, space } from "@/lib/theme";
import type { LedgerEntry, Purchase } from "@/lib/types";

export default function Dashboard() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [mine, setMine] = useState<Purchase[]>([]);
  const [pending, setPending] = useState<Purchase[]>([]);
  const [decided, setDecided] = useState<Purchase[]>([]);
  const [toRecord, setToRecord] = useState<Purchase[]>([]);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [ledgerTotal, setLedgerTotal] = useState(0);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      if (user.role === "agent") {
        const d = await api.listPurchases();
        setMine(d.purchases);
      } else if (user.role === "approver") {
        const [p, dec] = await Promise.all([
          api.listPurchases({ status: "pending" }),
          api.listPurchases({ view: "decided" }),
        ]);
        setPending(p.purchases);
        setDecided(dec.purchases.slice(0, 8));
      } else if (user.role === "accountant") {
        const [tr, led] = await Promise.all([
          api.listPurchases({ status: "approved" }),
          api.getLedger(),
        ]);
        setToRecord(tr.purchases);
        setEntries(led.entries);
        setLedgerTotal(led.totalCents);
      }
      // admin: the AdminPanel loads its own data
    } catch (e) {
      Alert.alert("Couldn't load", (e as Error).message);
    }
  }, [user]);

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

  if (!user) return null;
  const title =
    user.role === "agent"
      ? "My purchases"
      : user.role === "approver"
        ? "Approvals"
        : user.role === "accountant"
          ? "Ready to record"
          : "Users";

  return (
    <Screen>
      <Header title={title} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <UserChip />
        {user.role === "agent" && <AgentView purchases={mine} />}
        {user.role === "approver" && <ApproverView pending={pending} decided={decided} />}
        {user.role === "accountant" && (
          <AccountantView
            toRecord={toRecord}
            entries={entries}
            total={ledgerTotal}
          />
        )}
        {user.role === "admin" && <AdminPanel />}
      </ScrollView>
    </Screen>
  );
}

function UserChip() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  if (!user) return null;
  const onSwitch = () => {
    signOut().then(() => router.replace("/login"));
  };
  return (
    <View style={styles.chip}>
      <Avatar name={user.name} size={38} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.chipName}>{user.name}</Text>
        <View style={{ flexDirection: "row", marginTop: 2 }}>
          <RoleBadge role={user.role} />
        </View>
      </View>
      <Pressable onPress={onSwitch} hitSlop={8} style={styles.switch}>
        <Ionicons name="swap-horizontal" size={16} color={colors.textMuted} />
        <Text style={styles.switchText}>Switch</Text>
      </Pressable>
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.section}>{children}</Text>;
}

function AgentView({ purchases }: { purchases: Purchase[] }) {
  const router = useRouter();
  const count = (s: Purchase["status"]) => purchases.filter((p) => p.status === s).length;
  return (
    <>
      <Button
        label="+ New purchase"
        onPress={() => router.push("/new")}
        style={{ marginBottom: space.md }}
      />
      <View style={styles.statRow}>
        <StatCard label="Awaiting" value={String(count("pending"))} accent={colors.warning} />
        <StatCard label="Approved" value={String(count("approved"))} accent="#1e40af" />
      </View>
      <View style={styles.statRow}>
        <StatCard label="Recorded" value={String(count("recorded"))} accent={colors.success} />
        <StatCard label="Rejected" value={String(count("rejected"))} accent={colors.danger} />
      </View>
      <SectionTitle>All purchases</SectionTitle>
      {purchases.length === 0 ? (
        <Empty message="No purchases yet — submit your first one." />
      ) : (
        <View style={styles.list}>
          {purchases.map((p) => (
            <PurchaseRow key={p.id} purchase={p} />
          ))}
        </View>
      )}
    </>
  );
}

function ApproverView({ pending, decided }: { pending: Purchase[]; decided: Purchase[] }) {
  const router = useRouter();
  return (
    <>
      <Button
        label="Open the books →"
        variant="outline"
        onPress={() => router.push("/books")}
        style={{ marginBottom: space.md }}
      />
      <SectionTitle>Awaiting your approval</SectionTitle>
      {pending.length === 0 ? (
        <Empty message="All caught up — nothing waiting for approval." />
      ) : (
        <View style={styles.list}>
          {pending.map((p) => (
            <QueueCard key={p.id} purchase={p} actionLabel="Review receipt" />
          ))}
        </View>
      )}
      <SectionTitle>Recently decided</SectionTitle>
      {decided.length === 0 ? (
        <Empty message="No decisions yet." />
      ) : (
        <View style={styles.list}>
          {decided.map((p) => (
            <PurchaseRow key={p.id} purchase={p} showAgent />
          ))}
        </View>
      )}
    </>
  );
}

function AccountantView({
  toRecord,
  entries,
  total,
}: {
  toRecord: Purchase[];
  entries: LedgerEntry[];
  total: number;
}) {
  const router = useRouter();
  return (
    <>
      <View style={styles.statRow}>
        <StatCard label="To record" value={String(toRecord.length)} accent="#1e40af" />
        <StatCard label="Entries" value={String(entries.length)} />
        <StatCard label="Total" value={formatMoney(total)} accent={colors.success} />
      </View>
      <SectionTitle>Approved — ready to record</SectionTitle>
      {toRecord.length === 0 ? (
        <Empty message="Nothing waiting — approved receipts appear here." />
      ) : (
        <View style={styles.list}>
          {toRecord.map((p) => (
            <QueueCard key={p.id} purchase={p} actionLabel="Record in books" />
          ))}
        </View>
      )}
      <Button
        label="Open the books →"
        variant="outline"
        onPress={() => router.push("/books")}
        style={{ marginTop: space.md }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl, gap: space.sm },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: space.md,
    marginBottom: space.sm,
  },
  chipName: { fontSize: 15, fontWeight: "700", color: colors.text },
  switch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  statRow: { flexDirection: "row", gap: space.sm },
  section: { fontSize: 16, fontWeight: "800", color: colors.text, marginTop: space.lg, marginBottom: space.xs },
  list: { gap: space.sm },
});
