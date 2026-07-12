import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button, Card } from "./ui";
import { RoleBadge } from "./Badge";
import * as api from "@/lib/api";
import { colors, radius, space } from "@/lib/theme";
import type { AdminUserRow, EnrollmentCode, Role } from "@/lib/types";

const ROLES: Role[] = ["agent", "approver", "accountant", "admin"];

export function AdminPanel() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [codes, setCodes] = useState<EnrollmentCode[]>([]);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("agent");
  const [codeRole, setCodeRole] = useState<Role>("agent");
  const [latestCode, setLatestCode] = useState<EnrollmentCode | null>(null);
  const [codeBusy, setCodeBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [u, c] = await Promise.all([api.listAllUsers(), api.listEnrollmentCodes()]);
      setUsers(u.users);
      setCodes(c.codes);
    } catch {
      // ignore
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function generateCode() {
    setCodeBusy(true);
    try {
      const data = await api.createEnrollmentCode(codeRole);
      setLatestCode(data.code);
      load();
    } catch {
      // ignore
    } finally {
      setCodeBusy(false);
    }
  }

  async function create() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const data = await api.createUser({ name: name.trim(), username: username.trim(), password, role });
      setNotice(`Created ${data.user.name} (@${data.user.username}).`);
      setName("");
      setUsername("");
      setPassword("");
      setRole("agent");
      load();
    } catch (e) {
      setError((e as Error).message ?? "Could not create the user.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: space.md }}>
      <Card style={{ gap: space.md }}>
        <Text style={styles.cardTitle}>Enrollment codes</Text>
        <Text style={styles.hint}>
          Generate a 6-digit code for a role and share it. Whoever enters it joins with that role.
        </Text>
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Role</Text>
          <View style={styles.chips}>
            {ROLES.map((r) => {
              const active = r === codeRole;
              return (
                <Pressable
                  key={r}
                  onPress={() => setCodeRole(r)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{r}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Button label="Generate code" onPress={generateCode} loading={codeBusy} />
        {latestCode && (
          <View style={styles.codeBox}>
            <Text style={styles.codeLabel}>NEW {latestCode.role.toUpperCase()} CODE</Text>
            <Text style={styles.codeValue}>{latestCode.code}</Text>
          </View>
        )}
        {codes.length > 0 && (
          <View style={{ gap: space.xs }}>
            {codes.map((c) => (
              <View key={c.code} style={styles.codeRow}>
                <Text style={styles.codeMono}>{c.code}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
                  <RoleBadge role={c.role} />
                  <Text style={styles.codeStatus}>
                    {c.used_by ? `used by ${c.used_by_name}` : "available"}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card style={{ gap: space.md }}>
        <Text style={styles.cardTitle}>Add a user</Text>
        <LabeledInput label="Full name" value={name} onChangeText={setName} placeholder="e.g. Neha Kapoor" />
        <LabeledInput
          label="Username"
          value={username}
          onChangeText={setUsername}
          placeholder="neha"
          autoCapitalize="none"
        />
        <LabeledInput
          label="Temporary password"
          value={password}
          onChangeText={setPassword}
          placeholder="at least 6 characters"
        />
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Role</Text>
          <View style={styles.chips}>
            {ROLES.map((r) => {
              const active = r === role;
              return (
                <Pressable
                  key={r}
                  onPress={() => setRole(r)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{r}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        <Button label="Create user" onPress={create} loading={busy} />
      </Card>

      <Text style={styles.section}>All users ({users.length})</Text>
      {users.map((u) => (
        <Card key={u.id} style={styles.userRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.userName}>{u.name}</Text>
            <Text style={styles.userMeta}>
              @{u.username}
              {u.is_demo ? " · demo" : ""}
            </Text>
          </View>
          <RoleBadge role={u.role} />
        </Card>
      ))}
    </View>
  );
}

function LabeledInput({
  label,
  value,
  onChangeText,
  placeholder,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  autoCapitalize?: "none" | "sentences";
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        autoCapitalize={autoCapitalize ?? "sentences"}
        autoCorrect={false}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontSize: 15, fontWeight: "800", color: colors.text },
  label: { fontSize: 13, fontWeight: "600", color: colors.text },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.text,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.textMuted, textTransform: "capitalize" },
  chipTextActive: { color: "#fff" },
  hint: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  codeBox: {
    backgroundColor: "#eef2ff",
    borderWidth: 1,
    borderColor: "#c7d2fe",
    borderRadius: radius.md,
    padding: space.md,
    alignItems: "center",
  },
  codeLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 0.5, color: colors.primary },
  codeValue: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: 6,
    color: colors.primaryDark,
    marginTop: 2,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  codeMono: { fontSize: 16, fontWeight: "700", letterSpacing: 3, color: colors.text },
  codeStatus: { fontSize: 12, color: colors.textFaint },
  error: { color: colors.danger, fontSize: 14 },
  notice: { color: colors.success, fontSize: 14 },
  section: { fontSize: 16, fontWeight: "800", color: colors.text, marginTop: space.sm },
  userRow: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md },
  userName: { fontSize: 15, fontWeight: "700", color: colors.text },
  userMeta: { fontSize: 13, color: colors.textFaint, marginTop: 2 },
});
