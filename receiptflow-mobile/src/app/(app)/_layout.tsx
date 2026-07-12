import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/lib/auth";
import { FullScreenLoader } from "@/components/Screen";

export default function AppLayout() {
  const { user, loading } = useAuth();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Redirect href="/login" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
