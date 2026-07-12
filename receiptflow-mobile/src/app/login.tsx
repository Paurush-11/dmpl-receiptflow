import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Redirect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen, FullScreenLoader } from "@/components/Screen";
import { Avatar, Button } from "@/components/ui";
import { RoleBadge } from "@/components/Badge";
import { useAuth } from "@/lib/auth";
import * as api from "@/lib/api";
import { colors, radius, space } from "@/lib/theme";
import type { Role, User } from "@/lib/types";

export default function LoginScreen() {
  const { user, loading, signIn, signInDemo, signInWithCode } = useAuth();
  const [mode, setMode] = useState<"signin" | "join">("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [showDemo, setShowDemo] = useState(false);
  const [demoBusyId, setDemoBusyId] = useState<number | null>(null);

  // Join-with-a-code state
  const [code, setCode] = useState("");
  const [codeRole, setCodeRole] = useState<Role | null>(null);
  const [codeError, setCodeError] = useState("");
  const [joinName, setJoinName] = useState("");
  const [joinUsername, setJoinUsername] = useState("");
  const [joinPassword, setJoinPassword] = useState("");

  useEffect(() => {
    api
      .listDemoUsers()
      .then((d) => setDemoUsers(d.users))
      .catch(() => {});
  }, []);

  // Reveal the role the moment a full 6-digit code is entered.
  useEffect(() => {
    setCodeRole(null);
    setCodeError("");
    if (!/^\d{6}$/.test(code)) return;
    let cancelled = false;
    api
      .checkEnrollmentCode(code)
      .then((d) => {
        if (!cancelled) setCodeRole(d.role);
      })
      .catch((e) => {
        if (!cancelled) setCodeError((e as Error).message ?? "That code isn't valid.");
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (loading) return <FullScreenLoader />;
  if (user) return <Redirect href="/" />;

  async function join() {
    setError("");
    if (!codeRole) return setError("Enter a valid 6-digit code first.");
    if (!joinName.trim()) return setError("Enter your name.");
    if (joinUsername.trim().length < 3) return setError("Choose a username (3+ characters).");
    if (joinPassword.length < 6) return setError("Choose a password (6+ characters).");
    setBusy(true);
    try {
      await signInWithCode({
        code,
        name: joinName.trim(),
        username: joinUsername.trim(),
        password: joinPassword,
      });
    } catch (e) {
      setError((e as Error).message ?? "Could not complete enrollment.");
      setBusy(false);
    }
  }

  async function submit() {
    if (!username.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await signIn(username.trim(), password);
    } catch (e) {
      setError((e as Error).message ?? "Could not sign in.");
      setBusy(false);
    }
  }

  async function demo(userId: number) {
    setDemoBusyId(userId);
    setError("");
    try {
      await signInDemo(userId);
    } catch (e) {
      setError((e as Error).message ?? "Could not sign in.");
      setDemoBusyId(null);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>R</Text>
            </View>
            <Text style={styles.brand}>DMPLreceiptflow</Text>
            <Text style={styles.tagline}>
              Purchases get approved, receipts get recorded — nothing slips through.
            </Text>
          </View>

          <View style={styles.segment}>
            <Pressable
              onPress={() => {
                setMode("signin");
                setError("");
              }}
              style={[styles.segmentBtn, mode === "signin" && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, mode === "signin" && styles.segmentTextActive]}>
                Sign in
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMode("join");
                setError("");
              }}
              style={[styles.segmentBtn, mode === "join" && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, mode === "join" && styles.segmentTextActive]}>
                Join with a code
              </Text>
            </Pressable>
          </View>

          {mode === "signin" ? (
            <>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>Username</Text>
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="your username"
                  placeholderTextColor={colors.textFaint}
                  style={styles.input}
                />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="••••••••"
                  placeholderTextColor={colors.textFaint}
                  style={styles.input}
                  onSubmitEditing={submit}
                />
              </View>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button label="Sign in" onPress={submit} loading={busy} />
            </>
          ) : (
            <>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>Enrollment code</Text>
                <TextInput
                  value={code}
                  onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))}
                  keyboardType="number-pad"
                  placeholder="6-digit code"
                  placeholderTextColor={colors.textFaint}
                  style={[styles.input, styles.codeInput]}
                />
              </View>
              {codeError ? <Text style={styles.error}>{codeError}</Text> : null}
              {codeRole && (
                <View style={styles.roleReveal}>
                  <Text style={styles.roleRevealText}>You&apos;ll join as</Text>
                  <RoleBadge role={codeRole} />
                </View>
              )}
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  value={joinName}
                  onChangeText={setJoinName}
                  placeholder="Your name"
                  placeholderTextColor={colors.textFaint}
                  style={styles.input}
                />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>Choose a username</Text>
                <TextInput
                  value={joinUsername}
                  onChangeText={setJoinUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="username"
                  placeholderTextColor={colors.textFaint}
                  style={styles.input}
                />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>Choose a password</Text>
                <TextInput
                  value={joinPassword}
                  onChangeText={setJoinPassword}
                  secureTextEntry
                  placeholder="at least 6 characters"
                  placeholderTextColor={colors.textFaint}
                  style={styles.input}
                />
              </View>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button label="Join" onPress={join} loading={busy} disabled={!codeRole} />
            </>
          )}

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.line} />
          </View>

          <Pressable style={styles.demoToggle} onPress={() => setShowDemo((v) => !v)}>
            <Text style={styles.demoToggleText}>Try a demo account</Text>
            <Ionicons
              name={showDemo ? "chevron-up" : "chevron-down"}
              size={18}
              color={colors.textMuted}
            />
          </Pressable>

          {showDemo &&
            demoUsers.map((u) => (
              <Pressable
                key={u.id}
                onPress={() => demo(u.id)}
                disabled={demoBusyId !== null}
                style={({ pressed }) => [
                  styles.demoRow,
                  { opacity: demoBusyId !== null && demoBusyId !== u.id ? 0.5 : pressed ? 0.85 : 1 },
                ]}
              >
                <Avatar name={u.name} size={38} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.demoTop}>
                    <Text style={styles.demoName}>{u.name}</Text>
                    <RoleBadge role={u.role} />
                  </View>
                  <Text style={styles.demoUser}>@{u.username}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
              </Pressable>
            ))}

          <Text style={styles.foot}>
            New accounts are created by an administrator, who then shares the username and password.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingTop: space.xl, gap: space.md },
  header: { alignItems: "center", marginBottom: space.sm },
  segment: {
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    borderRadius: radius.md,
    padding: 3,
  },
  segmentBtn: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: radius.sm },
  segmentBtnActive: { backgroundColor: "#fff" },
  segmentText: { fontSize: 14, fontWeight: "600", color: colors.textMuted },
  segmentTextActive: { color: colors.text },
  codeInput: {
    textAlign: "center",
    fontSize: 22,
    letterSpacing: 8,
    fontWeight: "700",
  },
  roleReveal: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    backgroundColor: "#ecfdf5",
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
  },
  roleRevealText: { fontSize: 14, color: "#065f46", fontWeight: "600" },
  logo: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: { color: "#fff", fontWeight: "800", fontSize: 24 },
  brand: { marginTop: space.md, fontSize: 24, fontWeight: "800", color: colors.text },
  tagline: {
    marginTop: space.sm,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: "center",
    maxWidth: 320,
    lineHeight: 20,
  },
  label: { fontSize: 14, fontWeight: "600", color: colors.text },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: 14 },
  divider: { flexDirection: "row", alignItems: "center", gap: space.md, marginVertical: space.xs },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 12, fontWeight: "700", color: colors.textFaint },
  demoToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: space.sm,
  },
  demoToggleText: { fontSize: 14, fontWeight: "600", color: colors.textMuted },
  demoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.md,
  },
  demoTop: { flexDirection: "row", alignItems: "center", gap: space.sm, flexWrap: "wrap" },
  demoName: { fontSize: 15, fontWeight: "700", color: colors.text },
  demoUser: { marginTop: 2, fontSize: 13, color: colors.textFaint },
  foot: {
    marginTop: space.sm,
    fontSize: 12,
    color: colors.textFaint,
    textAlign: "center",
    lineHeight: 18,
  },
});
