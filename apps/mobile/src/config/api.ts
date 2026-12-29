const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

if (!configuredApiUrl && !__DEV__) {
  throw new Error(
    "EXPO_PUBLIC_API_URL must be configured for non-development builds.",
  );
}

if (!__DEV__ && configuredApiUrl && !configuredApiUrl.startsWith("https://")) {
  throw new Error("Release builds require an HTTPS API URL.");
}

// The LAN fallback is development-only. Preview and store builds must choose an explicit API.
export const API_BASE_URL = configuredApiUrl ?? "http://192.168.1.164:5000";
