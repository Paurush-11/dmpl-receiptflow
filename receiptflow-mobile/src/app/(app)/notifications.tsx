import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Screen } from "@/components/Screen";
import { Header } from "@/components/Header";
import { Empty } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import * as api from "@/lib/api";
import { colors, radius, space } from "@/lib/theme";
import type { Notification } from "@/lib/types";

export default function Notifications() {
  const router = useRouter();
  const [items, setItems] = useState<Notification[]>([]);

  const load = useCallback(async () => {
    try {
      const data = await api.listNotifications();
      setItems(data.notifications);
      // Opening this screen counts as seeing them.
      if (data.unread > 0) api.markNotificationsRead().catch(() => {});
    } catch {
      // ignore
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <Screen>
      <Header title="Notifications" back />
      <ScrollView contentContainerStyle={styles.content}>
        {items.length === 0 ? (
          <Empty message="Nothing here yet." />
        ) : (
          items.map((n) => (
            <Pressable
              key={n.id}
              disabled={!n.purchase_id}
              onPress={() => n.purchase_id && router.push(`/purchase/${n.purchase_id}`)}
              style={({ pressed }) => [
                styles.item,
                !n.read && styles.itemUnread,
                pressed && { backgroundColor: "#f8fafc" },
              ]}
            >
              {!n.read && <View style={styles.dot} />}
              <View style={{ flex: 1 }}>
                <Text style={[styles.message, !n.read && styles.messageUnread]}>{n.message}</Text>
                <Text style={styles.time}>{timeAgo(n.created_at)}</Text>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl, gap: space.sm },
  item: {
    flexDirection: "row",
    gap: space.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: space.md,
  },
  itemUnread: { borderColor: "#c7d2fe", backgroundColor: "#f5f7ff" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 5 },
  message: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  messageUnread: { color: colors.text, fontWeight: "600" },
  time: { fontSize: 12, color: colors.textFaint, marginTop: 4 },
});
