const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

if (!apiUrl) {
  console.error(
    "Set EXPO_PUBLIC_API_URL in the selected EAS environment before building.",
  );
  process.exit(1);
}

let parsedUrl;
try {
  parsedUrl = new URL(apiUrl);
} catch {
  console.error("EXPO_PUBLIC_API_URL must be a valid absolute URL.");
  process.exit(1);
}

if (parsedUrl.protocol !== "https:") {
  console.error("EAS release builds require an HTTPS API URL.");
  process.exit(1);
}