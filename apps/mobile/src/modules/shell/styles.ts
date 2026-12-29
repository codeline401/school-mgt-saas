import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: "#f4f7f5",
  },
  content: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
  hidden: {
    display: "none",
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#dce5df",
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  tabLabel: {
    color: "#7a8b84",
    fontSize: 11,
    fontWeight: "600",
  },
  tabLabelActive: {
    color: "#28725c",
  },
  tabBadge: {
    position: "absolute",
    top: -4,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: "#b3261e",
    alignItems: "center",
    justifyContent: "center",
  },
  tabBadgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
  },
});
