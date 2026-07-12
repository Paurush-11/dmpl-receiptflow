import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Screen } from "@/components/Screen";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/Badge";
import { Button, Card } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import * as api from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/format";
import { colors, radius, space } from "@/lib/theme";
import type { LedgerEntry, Purchase } from "@/lib/types";

export default function PurchaseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const purchaseId = Number(id);
  const { user, accounts } = useAuth();
  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [entry, setEntry] = useState<LedgerEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.getPurchase(purchaseId);
      setPurchase(data.purchase);
      setEntry(data.entry);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [purchaseId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <Screen>
      <Header title="Purchase" back />
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : notFound || !purchase ? (
        <View style={styles.center}>
          <Text style={styles.muted}>This purchase couldn&apos;t be found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.vendor}>{purchase.vendor}</Text>
              <Text style={styles.amount}>{formatMoney(purchase.amount_cents)}</Text>
            </View>
            <StatusBadge status={purchase.status} />
          </View>
          <Text style={styles.sub}>
            Submitted by {purchase.agent_name} on {formatDateTime(purchase.created_at)}
          </Text>

          <Image
            source={api.receiptSource(purchase.receipt_file)}
            style={styles.receipt}
            contentFit="contain"
            transition={150}
          />

          <Card style={{ gap: space.sm }}>
            <Text style={styles.cardTitle}>Details</Text>
            <DetailRow label="Vendor" value={purchase.vendor} />
            <DetailRow label="Amount" value={formatMoney(purchase.amount_cents)} />
            <DetailRow label="Agent" value={purchase.agent_name} />
            <DetailRow label="Showroom" value={purchase.showroom || "—"} />
            <DetailRow label="Branch" value={purchase.branch || "—"} />
            <DetailRow label="Department" value={purchase.department || "—"} />
            <DetailRow label="Description" value={purchase.description || "—"} />
          </Card>

          <Timeline purchase={purchase} entry={entry} />

          {purchase.decision_note ? (
            <Card>
              <Text style={styles.cardTitle}>Approver&apos;s note</Text>
              <Text style={styles.note}>{purchase.decision_note}</Text>
            </Card>
          ) : null}

          {user?.role === "approver" && purchase.status === "pending" && (
            <DecisionPanel purchaseId={purchase.id} onDone={load} />
          )}
          {user?.role === "accountant" && purchase.status === "approved" && (
            <RecordPanel purchaseId={purchase.id} accounts={accounts} onDone={load} />
          )}

          {entry ? (
            <Card style={{ backgroundColor: "#ecfdf5", borderColor: "#a7f3d0" }}>
              <Text style={[styles.cardTitle, { color: "#065f46" }]}>Ledger entry #{entry.id}</Text>
              <View style={{ gap: space.sm, marginTop: space.sm }}>
                <DetailRow label="Account" value={entry.account} tint="#065f46" />
                <DetailRow label="Memo" value={entry.memo || "—"} tint="#065f46" />
                <DetailRow label="Recorded by" value={entry.accountant_name} tint="#065f46" />
                <DetailRow label="Recorded on" value={formatDateTime(entry.recorded_at)} tint="#065f46" />
              </View>
            </Card>
          ) : null}
        </ScrollView>
      )}
    </Screen>
  );
}

function DetailRow({ label, value, tint }: { label: string; value: string; tint?: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={[styles.detailLabel, tint ? { color: tint, opacity: 0.7 } : null]}>{label}</Text>
      <Text style={[styles.detailValue, tint ? { color: tint } : null]} numberOfLines={3}>
        {value}
      </Text>
    </View>
  );
}

function Timeline({ purchase, entry }: { purchase: Purchase; entry: LedgerEntry | null }) {
  const rejected = purchase.status === "rejected";
  const approved = purchase.status === "approved" || purchase.status === "recorded";
  const recorded = purchase.status === "recorded";

  const steps = [
    {
      title: "Submitted",
      detail: `${purchase.agent_name} · ${formatDateTime(purchase.created_at)}`,
      color: colors.success,
    },
    {
      title: rejected ? "Rejected" : approved ? "Approved" : "Approval",
      detail:
        purchase.decided_at && purchase.decider_name
          ? `${purchase.decider_name} · ${formatDateTime(purchase.decided_at)}`
          : "Waiting for the approver",
      color: rejected ? colors.danger : approved ? colors.success : colors.borderStrong,
    },
    {
      title: recorded ? "Recorded in books" : "Books",
      detail: recorded
        ? `${entry?.accountant_name ?? "Accountant"} · entry #${entry?.id ?? "—"}`
        : rejected
          ? "Not applicable"
          : "Waiting for the accountant",
      color: recorded ? colors.success : colors.borderStrong,
    },
  ];

  return (
    <Card>
      <Text style={styles.cardTitle}>Progress</Text>
      <View style={{ marginTop: space.md, gap: space.md }}>
        {steps.map((s) => (
          <View key={s.title} style={styles.step}>
            <View style={[styles.dot, { backgroundColor: s.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.stepTitle}>{s.title}</Text>
              <Text style={styles.stepDetail}>{s.detail}</Text>
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}

function DecisionPanel({ purchaseId, onDone }: { purchaseId: number; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState("");

  async function decide(action: "approve" | "reject") {
    if (action === "reject" && !note.trim()) {
      setError("Add a note so the agent knows why it was rejected.");
      return;
    }
    setBusy(action);
    setError("");
    try {
      await api.decidePurchase(purchaseId, action, note.trim());
      onDone();
    } catch (e) {
      setError((e as Error).message ?? "Something went wrong.");
      setBusy(null);
    }
  }

  return (
    <Card>
      <Text style={styles.cardTitle}>Your decision</Text>
      <Text style={styles.hint}>
        Check the receipt against the details, then approve or reject.
      </Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Note for the agent (required when rejecting)…"
        placeholderTextColor={colors.textFaint}
        multiline
        style={styles.noteInput}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.actionRow}>
        <Button
          label="Approve"
          variant="success"
          onPress={() => decide("approve")}
          loading={busy === "approve"}
          disabled={busy !== null}
          style={{ flex: 1 }}
        />
        <Button
          label="Reject"
          variant="danger"
          onPress={() => decide("reject")}
          loading={busy === "reject"}
          disabled={busy !== null}
          style={{ flex: 1 }}
        />
      </View>
    </Card>
  );
}

function RecordPanel({
  purchaseId,
  accounts,
  onDone,
}: {
  purchaseId: number;
  accounts: string[];
  onDone: () => void;
}) {
  const [account, setAccount] = useState(accounts[0] ?? "");
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function record() {
    if (!account) {
      setError("Pick an expense account.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.recordPurchase(purchaseId, account, memo.trim());
      onDone();
    } catch (e) {
      setError((e as Error).message ?? "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <Card>
      <Text style={styles.cardTitle}>Record in the books</Text>
      <Text style={styles.hint}>Post this approved receipt to the firm&apos;s ledger.</Text>
      <Text style={[styles.detailLabel, { marginTop: space.md, marginBottom: 6 }]}>
        Expense account
      </Text>
      <View style={styles.chips}>
        {accounts.map((a) => {
          const active = a === account;
          return (
            <Pressable
              key={a}
              onPress={() => setAccount(a)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{a}</Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        value={memo}
        onChangeText={setMemo}
        placeholder="Optional memo for the ledger…"
        placeholderTextColor={colors.textFaint}
        style={styles.memoInput}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button
        label="Record entry"
        onPress={record}
        loading={busy}
        style={{ marginTop: space.md }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl, gap: space.md },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl },
  muted: { color: colors.textMuted, fontSize: 15 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: space.md },
  vendor: { fontSize: 20, fontWeight: "800", color: colors.text },
  amount: { fontSize: 18, fontWeight: "800", color: colors.text, marginTop: 2 },
  sub: { fontSize: 13, color: colors.textMuted, marginTop: -space.xs },
  receipt: {
    width: "100%",
    height: 300,
    backgroundColor: "#f1f5f9",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 15, fontWeight: "800", color: colors.text },
  detailRow: { flexDirection: "row", justifyContent: "space-between", gap: space.md },
  detailLabel: { fontSize: 13, color: colors.textFaint, fontWeight: "600" },
  detailValue: { fontSize: 13, fontWeight: "600", color: colors.text, flex: 1, textAlign: "right" },
  note: { marginTop: 6, fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  step: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  dot: { width: 11, height: 11, borderRadius: 6, marginTop: 3 },
  stepTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  stepDetail: { fontSize: 12, color: colors.textFaint, marginTop: 1 },
  hint: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  noteInput: {
    marginTop: space.md,
    minHeight: 60,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: "top",
  },
  actionRow: { flexDirection: "row", gap: space.md, marginTop: space.md },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  chipTextActive: { color: "#fff" },
  memoInput: {
    marginTop: space.md,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space.md,
    fontSize: 14,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: 14, marginTop: space.sm },
});
