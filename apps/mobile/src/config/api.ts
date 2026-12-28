// API publique utilisée par les builds Android de test et la production.
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  "https://school-mgt-saas.onrender.com";
