import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#f4f7f5",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  title: {
    color: "#182b25",
    fontSize: 26,
    fontWeight: "700",
  },
  content: {
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#dce5df",
    padding: 16,
  },
  logoutButton: {
    minHeight: 52,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#b3261e",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: {
    color: "#b3261e",
    fontWeight: "700",
  },
});
