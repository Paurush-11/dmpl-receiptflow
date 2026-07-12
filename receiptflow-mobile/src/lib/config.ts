import Constants from "expo-constants";
import { Platform } from "react-native";

// Where the ReceiptFlow backend lives. Resolution order:
//   1. EXPO_PUBLIC_API_URL           — set this to your deployed https URL
//   2. app.json  extra.apiUrl
//   3. Expo dev host (Metro) IP + :3100 — so a phone on the same Wi-Fi as your
//      Mac reaches the local backend automatically while developing
//   4. http://localhost:3100         — web / simulator fallback
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");

  const fromExtra = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl;
  if (fromExtra) return fromExtra.replace(/\/+$/, "");

  if (Platform.OS !== "web") {
    const hostUri =
      Constants.expoConfig?.hostUri ??
      (Constants as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig?.debuggerHost;
    const host = typeof hostUri === "string" ? hostUri.split(":")[0] : undefined;
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return `http://${host}:3100`;
    }
  }

  return "http://localhost:3100";
}

export const API_URL = resolveApiUrl();
