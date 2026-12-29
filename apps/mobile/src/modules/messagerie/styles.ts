import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#f4f7f5",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
  },
  title: {
    color: "#182b25",
    fontSize: 26,
    fontWeight: "700",
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#dce5df",
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  cardSubject: {
    flex: 1,
    color: "#182b25",
    fontSize: 16,
    fontWeight: "700",
  },
  preview: {
    color: "#53645d",
    fontSize: 14,
    marginTop: 6,
  },
  badge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#28725c",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  stateContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  stateText: {
    color: "#53645d",
    textAlign: "center",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
  },
  composeButton: {
    minHeight: 40,
    borderRadius: 8,
    backgroundColor: "#28725c",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  composeButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  composeModal: {
    flex: 1,
    backgroundColor: "#f4f7f5",
  },
  composeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 16,
  },
  composeContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  fieldLabel: {
    color: "#253b32",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 12,
    marginBottom: 8,
  },
  contactList: {
    gap: 8,
  },
  contactItem: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#dce5df",
    borderRadius: 8,
    padding: 14,
  },
  contactItemSelected: {
    borderColor: "#28725c",
    backgroundColor: "#edf5f1",
  },
  composeInput: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: "#c5d2cb",
    borderRadius: 8,
    backgroundColor: "#ffffff",
    color: "#182b25",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  composeMessageInput: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  composeError: {
    marginTop: 12,
  },
  composeActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  secondaryButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#c5d2cb",
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: "#253b32",
    fontWeight: "700",
  },
  createButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 8,
    backgroundColor: "#28725c",
    alignItems: "center",
    justifyContent: "center",
  },
  createButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.55,
  },
  messageRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  messageRowMine: {
    justifyContent: "flex-end",
  },
  messageRowOther: {
    justifyContent: "flex-start",
  },
  messageBubble: {
    maxWidth: "78%",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  messageBubbleMine: {
    backgroundColor: "#28725c",
    borderBottomRightRadius: 4,
  },
  messageBubbleOther: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#dce5df",
    borderBottomLeftRadius: 4,
  },
  messageAuthor: {
    color: "#53645d",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
  },
  messageText: {
    color: "#182b25",
    fontSize: 15,
  },
  messageTextMine: {
    color: "#ffffff",
  },
});
