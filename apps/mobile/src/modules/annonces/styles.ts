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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backButton: {
    minHeight: 40,
    justifyContent: "center",
  },
  backText: {
    color: "#28725c",
    fontWeight: "700",
  },
  title: {
    color: "#182b25",
    fontSize: 24,
    fontWeight: "700",
    flex: 1,
  },
  filters: {
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  filterChip: {
    minHeight: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#c5d2cb",
    backgroundColor: "#ffffff",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  filterChipActive: {
    borderColor: "#28725c",
    backgroundColor: "#28725c",
  },
  filterText: {
    color: "#253b32",
    fontSize: 13,
    fontWeight: "600",
  },
  filterTextActive: {
    color: "#ffffff",
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#dce5df",
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  cardUnread: {
    borderColor: "#28725c",
    backgroundColor: "#edf5f1",
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginTop: 5,
    backgroundColor: "#28725c",
  },
  readDot: {
    backgroundColor: "transparent",
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    color: "#182b25",
    fontSize: 15,
    fontWeight: "700",
  },
  meta: {
    color: "#718078",
    fontSize: 12,
    marginTop: 5,
  },
  preview: {
    color: "#53645d",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 7,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  badge: {
    color: "#28725c",
    fontSize: 11,
    fontWeight: "700",
  },
  warning: {
    color: "#9a6500",
  },
  state: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
    gap: 12,
  },
  stateText: {
    color: "#53645d",
    textAlign: "center",
  },
  retryButton: {
    minHeight: 44,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#c5d2cb",
    borderRadius: 8,
    paddingHorizontal: 18,
    backgroundColor: "#ffffff",
  },
  retryText: {
    color: "#253b32",
    fontWeight: "700",
  },
  detail: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  detailTitle: {
    color: "#182b25",
    fontSize: 22,
    fontWeight: "700",
    marginTop: 14,
  },
  content: {
    color: "#253b32",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 20,
  },
  actionButton: {
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#28725c",
    paddingHorizontal: 16,
    marginTop: 20,
  },
  actionButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  disabled: {
    opacity: 0.55,
  },
  error: {
    color: "#b3261e",
    fontSize: 13,
  },
  footer: {
    paddingVertical: 16,
  },
});
