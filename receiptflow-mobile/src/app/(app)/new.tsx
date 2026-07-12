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
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import * as api from "@/lib/api";
import { colors, radius, space } from "@/lib/theme";

const AMOUNT_RE = /^\d{1,9}(\.\d{1,2})?$/;

export default function NewPurchase() {
  const router = useRouter();
  const { showrooms, branches, departments } = useAuth();
  const [vendor, setVendor] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [showroom, setShowroom] = useState("");
  const [branch, setBranch] = useState("");
  const [department, setDepartment] = useState("");
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [camPerm, requestCam] = ImagePicker.useCameraPermissions();

  // Default each picker to its first option once the catalog loads.
  useEffect(() => {
    if (!showroom && showrooms[0]) setShowroom(showrooms[0]);
    if (!branch && branches[0]) setBranch(branches[0]);
    if (!department && departments[0]) setDepartment(departments[0]);
  }, [showrooms, branches, departments, showroom, branch, department]);

  async function takePhoto() {
    setError("");
    if (!camPerm?.granted) {
      const res = await requestCam();
      if (!res.granted) {
        setError("Camera permission is needed to photograph a receipt.");
        return;
      }
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.6,
    });
    if (!result.canceled && result.assets?.[0]) setAsset(result.assets[0]);
  }

  async function pickPhoto() {
    setError("");
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.6,
    });
    if (!result.canceled && result.assets?.[0]) setAsset(result.assets[0]);
  }

  async function submit() {
    setError("");
    if (!vendor.trim()) return setError("Vendor is required.");
    if (!AMOUNT_RE.test(amount.trim()) || Number(amount) <= 0) {
      return setError("Enter a valid amount greater than zero, with at most 2 decimals.");
    }
    if (!showroom || !branch || !department) return setError("Pick showroom, branch, and department.");
    if (!asset) return setError("Attach a photo of the receipt.");

    setSubmitting(true);
    try {
      const { id } = await api.createPurchase({
        vendor: vendor.trim(),
        amount: amount.trim(),
        description: description.trim(),
        showroom,
        branch,
        department,
        receipt: { uri: asset.uri, fileName: asset.fileName, mimeType: asset.mimeType },
      });
      router.replace(`/purchase/${id}`);
    } catch (e) {
      setError((e as Error).message ?? "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Header title="New purchase" back />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.intro}>
            Attach the receipt — it goes to an approver, and once approved the accountant records
            it in the books.
          </Text>

          <Field label="Vendor">
            <TextInput
              value={vendor}
              onChangeText={setVendor}
              placeholder="e.g. Croma Electronics"
              placeholderTextColor={colors.textFaint}
              style={styles.input}
            />
          </Field>

          <Field label="Amount (₹)">
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor={colors.textFaint}
              keyboardType="decimal-pad"
              style={styles.input}
            />
          </Field>

          <Field label="What was purchased?">
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Short description…"
              placeholderTextColor={colors.textFaint}
              multiline
              style={[styles.input, styles.multiline]}
            />
          </Field>

          <ChipPicker label="Showroom" options={showrooms} value={showroom} onSelect={setShowroom} />
          <ChipPicker label="Branch" options={branches} value={branch} onSelect={setBranch} />
          <ChipPicker
            label="Department"
            options={departments}
            value={department}
            onSelect={setDepartment}
          />

          <Text style={styles.label}>Receipt photo</Text>
          {asset ? (
            <View style={styles.previewWrap}>
              <Image source={{ uri: asset.uri }} style={styles.preview} contentFit="contain" />
              <Pressable style={styles.change} onPress={() => setAsset(null)}>
                <Ionicons name="close-circle" size={26} color={colors.text} />
              </Pressable>
            </View>
          ) : (
            <View style={styles.pickRow}>
              <PickButton icon="camera" label="Take photo" onPress={takePhoto} />
              <PickButton icon="images" label="Choose photo" onPress={pickPhoto} />
            </View>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button
            label="Submit for approval"
            onPress={submit}
            loading={submitting}
            style={{ marginTop: space.md }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function ChipPicker({
  label,
  options,
  value,
  onSelect,
}: {
  label: string;
  options: string[];
  value: string;
  onSelect: (v: string) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const active = o === value;
          return (
            <Pressable
              key={o}
              onPress={() => onSelect(o)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{o}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function PickButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.pick, pressed && { backgroundColor: "#f8fafc" }]}
    >
      <Ionicons name={icon} size={26} color={colors.primary} />
      <Text style={styles.pickText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl, gap: space.md },
  intro: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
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
  multiline: { minHeight: 76, textAlignVertical: "top" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  chipTextActive: { color: "#fff" },
  pickRow: { flexDirection: "row", gap: space.md },
  pick: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: space.xl,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderStyle: "dashed",
    borderRadius: radius.lg,
  },
  pickText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  previewWrap: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.sm,
  },
  preview: { width: "100%", height: 260, borderRadius: radius.md },
  change: { position: "absolute", top: 14, right: 14 },
  error: { color: colors.danger, fontSize: 14 },
});
