import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#f4f7f5",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  title: {
    color: "#182b25",
    fontSize: 26,
    fontWeight: "700",
  },
  markAllButton: {
    minHeight: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#28725c",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  markAllText: {
    color: "#28725c",
    fontSize: 13,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.45,
  },
  openingAnnonce: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  filters: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  chip: {
    minHeight: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#c5d2cb",
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  chipActive: {
    borderColor: "#28725c",
    backgroundColor: "#28725c",
  },
  chipText: {
    color: "#253b32",
    fontSize: 13,
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#ffffff",
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  listEmpty: {
    flexGrow: 1,
    paddingHorizontal: 16,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#ffffff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#dce5df",
    padding: 14,
    marginBottom: 10,
  },
  cardUnread: {
    borderColor: "#28725c",
    backgroundColor: "#edf5f1",
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
    backgroundColor: "#28725c",
  },
  dotRead: {
    backgroundColor: "transparent",
  },
  cardBody: {
    flex: 1,
  },
  message: {
    color: "#253b32",
    fontSize: 14,
    lineHeight: 20,
  },
  messageUnread: {
    color: "#182b25",
    fontWeight: "700",
  },
  date: {
    color: "#7a8b84",
    fontSize: 12,
    marginTop: 6,
  },
  deleteButton: {
    padding: 2,
  },
  stateContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 48,
    gap: 12,
  },
  stateText: {
    color: "#53645d",
    textAlign: "center",
  },
  errorBanner: {
    color: "#b3261e",
    textAlign: "center",
    marginBottom: 12,
  },
  retryButton: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#c5d2cb",
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  retryButtonText: {
    color: "#253b32",
    fontWeight: "700",
  },
  footerLoader: {
    paddingVertical: 16,
  },
});
