import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  createConversation,
  getContacts,
  getConversations,
  getConversation,
  sendMessage,
} from "./messagerieService";
import { getToken, getUserId } from "../auth/sessionStorage";
import { styles } from "./styles";
import type {
  ConversationDetail,
  ConversationSummary,
  MessagingUser,
} from "./types";

function createRequestId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `${prefix}-${Date.now()}-${randomPart}`;
}

export default function MessagerieScreen() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [conversation, setConversation] = useState<ConversationDetail | null>(
    null,
  );
  const [detailLoading, setDetailLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [contacts, setContacts] = useState<MessagingUser[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [selectedRecipientId, setSelectedRecipientId] = useState("");
  const [subject, setSubject] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [creating, setCreating] = useState(false);
  const [composeError, setComposeError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const replyDrafts = useRef<Record<string, string>>({});
  const replyRequestIds = useRef<Record<string, string>>({});
  const composeRequestId = useRef<string | null>(null);

  const loadConversations = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError(null);

    try {
      const data = await getConversations();
      setConversations(data);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Impossible de charger les conversations.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  /**
   * Ouvre une conversation spécifiée par son identifiant
   * @param conversationId L'identifiant de la conversation à ouvrir
   */
  async function handleSendReply() {
    if (!selectedId || !reply.trim() || sending) return;

    const conversationId = selectedId;
    setSending(true);
    setReplyError(null);

    replyDrafts.current[conversationId] = reply.trim();
    replyRequestIds.current[conversationId] ??= createRequestId(
      `reply-${conversationId}`,
    );

    try {
      await sendMessage(
        conversationId,
        replyDrafts.current[conversationId],
        replyRequestIds.current[conversationId],
      );

      if (selectedIdRef.current !== conversationId) return;

      setReply("");
      replyDrafts.current[conversationId] = "";
      delete replyRequestIds.current[conversationId];

      const updatedConversation = await getConversation(conversationId);
      if (selectedIdRef.current === conversationId) {
        setConversation(updatedConversation);
      }
    } catch (sendError) {
      if (selectedIdRef.current === conversationId) {
        setReplyError(
          sendError instanceof Error
            ? sendError.message
            : "Impossible d'envoyer le message.",
        );
      }
    } finally {
      if (selectedIdRef.current === conversationId) {
        setSending(false);
      }
    }
  }

  async function openComposer() {
    setComposeOpen(true);
    setComposeError(null);

    if (contacts.length > 0) return;

    setContactsLoading(true);

    try {
      const data = await getContacts();
      setContacts(data);
    } catch (contactsError) {
      setComposeError(
        contactsError instanceof Error
          ? contactsError.message
          : "Impossible de charger les destinataires.",
      );
    } finally {
      setContactsLoading(false);
    }
  }

  function closeComposer() {
    if (creating) return;

    composeRequestId.current = null;
    setComposeOpen(false);
    setSelectedRecipientId("");
    setSubject("");
    setNewMessage("");
    setComposeError(null);
  }

  async function handleCreateConversation() {
    if (
      !selectedRecipientId ||
      !subject.trim() ||
      !newMessage.trim() ||
      creating
    ) {
      return;
    }

    setCreating(true);
    setComposeError(null);

    composeRequestId.current ??= createRequestId("conversation");

    try {
      const created = await createConversation({
        sujet: subject.trim(),
        destinataireId: selectedRecipientId,
        contenu: newMessage.trim(),
        clientRequestId: composeRequestId.current,
      });

      composeRequestId.current = null;
      setComposeOpen(false);
      setSelectedRecipientId("");
      setSubject("");
      setNewMessage("");
      setSelectedId(created.id);
      setConversation(created);
      await loadConversations(true);
    } catch (createError) {
      setComposeError(
        createError instanceof Error
          ? createError.message
          : "Impossible de créer la conversation.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function openConversation(conversationId: string) {
    selectedIdRef.current = conversationId;
    setSending(false);
    setSelectedId(conversationId);
    setReply(replyDrafts.current[conversationId] ?? "");
    setReplyError(null);
    setDetailLoading(true);

    try {
      const data = await getConversation(conversationId);
      if (selectedIdRef.current === conversationId) {
        setConversation(data);
      }
    } catch (detailError) {
      if (selectedIdRef.current === conversationId) {
        setError(
          detailError instanceof Error
            ? detailError.message
            : "Impossible de charger cette conversation.",
        );
      }
    } finally {
      if (selectedIdRef.current === conversationId) {
        setDetailLoading(false);
      }
    }
  }

  useEffect(() => {
    loadConversations();
    getUserId().then(setCurrentUserId);
  }, [loadConversations]);

  if (loading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateText}>{error}</Text>
      </View>
    );
  }

  if (selectedId) {
    return (
      <KeyboardAvoidingView
        style={styles.page}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              selectedIdRef.current = null;
              setSelectedId(null);
              setConversation(null);
              setReply("");
              setReplyError(null);
              setSending(false);
            }}
          >
            <Text style={styles.preview}>Retour</Text>
          </Pressable>

          <Text style={styles.title}>
            {conversation?.sujet ?? "Conversation"}
          </Text>
        </View>

        {detailLoading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" />
          </View>
        ) : (
          <>
            <FlatList
              data={conversation?.messages ?? []}
              keyExtractor={(message) => message.id}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => {
                const isMine = item.senderId === currentUserId;

                return (
                  <View
                    style={[
                      styles.messageRow,
                      isMine ? styles.messageRowMine : styles.messageRowOther,
                    ]}
                  >
                    <View
                      style={[
                        styles.messageBubble,
                        isMine
                          ? styles.messageBubbleMine
                          : styles.messageBubbleOther,
                      ]}
                    >
                      {!isMine && (
                        <Text style={styles.messageAuthor}>
                          {item.sender.prenom} {item.sender.nom}
                        </Text>
                      )}
                      <Text
                        style={[
                          styles.messageText,
                          isMine && styles.messageTextMine,
                        ]}
                      >
                        {item.contenu}
                      </Text>
                    </View>
                  </View>
                );
              }}
            />

            {replyError && (
              <Text style={[styles.stateText, { paddingHorizontal: 16 }]}>
                {replyError}
              </Text>
            )}

            <View
              style={{
                flexDirection: "row",
                alignItems: "flex-end",
                gap: 8,
                paddingHorizontal: 16,
                paddingBottom: 16,
              }}
            >
              <TextInput
                style={{
                  flex: 1,
                  maxHeight: 100,
                  minHeight: 48,
                  borderWidth: 1,
                  borderColor: "#c5d2cb",
                  borderRadius: 8,
                  backgroundColor: "#ffffff",
                  color: "#182b25",
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                }}
                value={reply}
                onChangeText={(text) => {
                  setReply(text);
                  if (selectedId) {
                    if (text !== reply) {
                      delete replyRequestIds.current[selectedId];
                    }
                    replyDrafts.current[selectedId] = text;
                  }
                }}
                placeholder="Écrire une réponse..."
                placeholderTextColor="#687773"
                multiline
                maxLength={5000}
                editable={!sending}
              />

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: sending || !reply.trim() }}
                disabled={sending || !reply.trim()}
                onPress={handleSendReply}
                style={{
                  minHeight: 48,
                  minWidth: 48,
                  borderRadius: 8,
                  backgroundColor: "#28725c",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: sending || !reply.trim() ? 0.6 : 1,
                }}
              >
                {sending ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={{ color: "#ffffff", fontWeight: "700" }}>
                    Envoyer
                  </Text>
                )}
              </Pressable>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    );
  }

  return (
    <>
      <View style={styles.page}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Messagerie</Text>
          <Pressable
            accessibilityRole="button"
            onPress={openComposer}
            style={styles.composeButton}
          >
            <Text style={styles.composeButtonText}>Nouveau</Text>
          </Pressable>
        </View>

        <FlatList
          data={conversations}
          keyExtractor={(conversation) => conversation.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadConversations(true)}
            />
          }
          ListEmptyComponent={
            <View style={styles.stateContainer}>
              <Text style={styles.stateText}>Aucune conversation.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const lastMessage = item.messages[0];

            return (
              <Pressable
                style={styles.card}
                onPress={() => openConversation(item.id)}
              >
                <Text style={styles.subject}>{item.sujet}</Text>

                {lastMessage && (
                  <Text numberOfLines={2} style={styles.preview}>
                    {lastMessage.contenu}
                  </Text>
                )}

                {item.unreadCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.unreadCount}</Text>
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      </View>

      <Modal
        visible={composeOpen}
        animationType="slide"
        onRequestClose={closeComposer}
      >
        <KeyboardAvoidingView
          style={styles.composeModal}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.composeHeader}>
            <Text style={styles.title}>Nouvelle conversation</Text>
            <Pressable
              accessibilityRole="button"
              onPress={closeComposer}
              disabled={creating}
            >
              <Text style={styles.preview}>Fermer</Text>
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.composeContent}
          >
            <Text style={styles.fieldLabel}>Destinataire</Text>

            {contactsLoading ? (
              <ActivityIndicator size="small" />
            ) : (
              <View style={styles.contactList}>
                {contacts.map((contact) => {
                  const selected = selectedRecipientId === contact.id;

                  return (
                    <Pressable
                      key={contact.id}
                      accessibilityRole="button"
                      onPress={() => {
                        setSelectedRecipientId(contact.id);
                        composeRequestId.current = null;
                      }}
                      style={[
                        styles.contactItem,
                        selected && styles.contactItemSelected,
                      ]}
                    >
                      <Text style={styles.subject}>
                        {contact.prenom} {contact.nom}
                      </Text>
                      <Text style={styles.preview}>{contact.role}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Text style={styles.fieldLabel}>Sujet</Text>
            <TextInput
              style={styles.composeInput}
              value={subject}
              onChangeText={(text) => {
                setSubject(text);
                composeRequestId.current = null;
              }}
              placeholder="Objet de la conversation"
              placeholderTextColor="#687773"
              maxLength={150}
              editable={!creating}
            />

            <Text style={styles.fieldLabel}>Message</Text>
            <TextInput
              style={[styles.composeInput, styles.composeMessageInput]}
              value={newMessage}
              onChangeText={(text) => {
                setNewMessage(text);
                composeRequestId.current = null;
              }}
              placeholder="Écrire votre message..."
              placeholderTextColor="#687773"
              multiline
              maxLength={5000}
              editable={!creating}
            />

            {composeError && (
              <Text style={[styles.stateText, styles.composeError]}>
                {composeError}
              </Text>
            )}

            <View style={styles.composeActions}>
              <Pressable
                accessibilityRole="button"
                onPress={closeComposer}
                disabled={creating}
                style={[
                  styles.secondaryButton,
                  creating && styles.disabledButton,
                ]}
              >
                <Text style={styles.secondaryButtonText}>Annuler</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{
                  disabled:
                    creating ||
                    !selectedRecipientId ||
                    !subject.trim() ||
                    !newMessage.trim(),
                }}
                disabled={
                  creating ||
                  !selectedRecipientId ||
                  !subject.trim() ||
                  !newMessage.trim()
                }
                onPress={handleCreateConversation}
                style={[
                  styles.createButton,
                  (creating ||
                    !selectedRecipientId ||
                    !subject.trim() ||
                    !newMessage.trim()) &&
                    styles.disabledButton,
                ]}
              >
                {creating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.createButtonText}>Envoyer</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
