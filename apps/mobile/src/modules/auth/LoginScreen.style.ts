// Les styles restent séparés de la structure de l'écran.
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f4f7f5" },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 48,
  },
  heading: { marginBottom: 36 },
  brand: {
    color: "#28725c",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 24,
  },
  title: { color: "#182b25", fontSize: 32, fontWeight: "700" },
  subtitle: { color: "#53645d", fontSize: 16, marginTop: 8 },
  form: { width: "100%", maxWidth: 480, alignSelf: "center" },
  label: {
    color: "#253b32",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#ffffff",
    borderColor: "#c5d2cb",
    borderWidth: 1,
    borderRadius: 6,
    color: "#182b25",
    fontSize: 16,
    minHeight: 52,
    marginBottom: 20,
    paddingHorizontal: 14,
  },
  button: {
    backgroundColor: "#28725c",
    borderRadius: 6,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    marginTop: 8,
  },
  buttonText: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
  buttonDisabled: {
    opacity: 0.6,
  },
});
