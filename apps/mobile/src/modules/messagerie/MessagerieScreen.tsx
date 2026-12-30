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
  markConversationRead,
  sendMessage,
} from "./messagerieService";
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

const MESSAGE_VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };

type MessagerieScreenProps = {
  sessionToken: string;
  currentUserId: string;
  conversationDemandee: { sequence: number; id: string } | null;
};
export default function MessagerieScreen({
  sessionToken,
  currentUserId,
  conversationDemandee,
}: MessagerieScreenProps) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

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
  const selectedIdRef = useRef<string | null>(null);
  const detailRequestSequence = useRef(0);
  const replyAttemptSequence = useRef(0);
  const replyDrafts = useRef<Record<string, string>>({});
  const replyRequestIds = useRef<Record<string, string>>({});
  const composeRequestId = useRef<string | null>(null);
  const acknowledgedReads = useRef(new Set<string>());

  const selectConversation = useCallback(
    (
      conversationId: string | null,
      initialConversation?: ConversationDetail,
    ) => {
      detailRequestSequence.current += 1;
      replyAttemptSequence.current += 1;
      selectedIdRef.current = conversationId;
      setSelectedId(conversationId);
      setConversation(initialConversation ?? null);
      setReply(
        conversationId ? (replyDrafts.current[conversationId] ?? "") : "",
      );
      setReplyError(null);
      setDetailError(null);
      setDetailLoading(false);
      setSending(false);
      return detailRequestSequence.current;
    },
    [],
  );

  const loadConversations = useCallback(
    async (refresh = false) => {
      if (refresh) setRefreshing(true);
      else setLoading(true);

      setListError(null);

      try {
        const data = await getConversations(sessionToken);
        setConversations(data);
      } catch (loadError) {
        setListError(
          loadError instanceof Error
            ? loadError.message
            : "Impossible de charger les conversations.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [sessionToken],
  );

  /**
   * Ouvre une conversation spécifiée par son identifiant
   * @param conversationId L'identifiant de la conversation à ouvrir
   */
  async function handleSendReply() {
    if (!selectedId || !reply.trim() || sending) return;

    const conversationId = selectedId;
    const sentDraft = reply.trim();
    const openSequence = detailRequestSequence.current;
    const requestId =
      replyRequestIds.current[conversationId] ??
      (replyRequestIds.current[conversationId] = createRequestId(
        `reply-${conversationId}`,
      ));
    const attempt = ++replyAttemptSequence.current;
    setSending(true);
    setReplyError(null);
    replyDrafts.current[conversationId] = sentDraft;

    try {
      await sendMessage(conversationId, sentDraft, requestId, sessionToken);

      if (
        replyRequestIds.current[conversationId] === requestId &&
        replyDrafts.current[conversationId] === sentDraft
      ) {
        replyDrafts.current[conversationId] = "";
        delete replyRequestIds.current[conversationId];
        if (selectedIdRef.current === conversationId) setReply("");
      }

      if (
        selectedIdRef.current === conversationId &&
        detailRequestSequence.current === openSequence
      ) {
        const updatedConversation = await getConversation(
          conversationId,
          sessionToken,
        );
        if (
          selectedIdRef.current === conversationId &&
          detailRequestSequence.current === openSequence
        ) {
          setConversation(updatedConversation);
        }
      }
    } catch (sendError) {
      if (
        selectedIdRef.current === conversationId &&
        detailRequestSequence.current === openSequence
      ) {
        setReplyError(
          sendError instanceof Error
            ? sendError.message
            : "Impossible d'envoyer le message.",
        );
      }
    } finally {
      if (replyAttemptSequence.current === attempt) {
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
      const data = await getContacts(sessionToken);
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
      const created = await createConversation(
        {
          sujet: subject.trim(),
          destinataireId: selectedRecipientId,
          contenu: newMessage.trim(),
          clientRequestId: composeRequestId.current,
        },
        sessionToken,
      );

      composeRequestId.current = null;
      setComposeOpen(false);
      setSelectedRecipientId("");
      setSubject("");
      setNewMessage("");
      selectConversation(created.id, created);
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

  // Ouvre une conversation et charge ses détails si elle est sélectionnée
  // conversationId : l'ID de la conversation à ouvrir
  // Retourne une promesse qui se résout lorsque les détails de la conversation sont chargés ou en cas d'erreur
  const openConversation = useCallback(
    async (conversationId: string) => {
      const requestSequence = selectConversation(conversationId);
      const isCurrent = () =>
        selectedIdRef.current === conversationId &&
        detailRequestSequence.current === requestSequence;
      setDetailLoading(true);

      try {
        const data = await getConversation(conversationId, sessionToken);
        if (isCurrent()) setConversation(data);
      } catch (loadError) {
        if (isCurrent()) {
          setDetailError(
            loadError instanceof Error
              ? loadError.message
              : "Impossible de charger cette conversation.",
          );
        }
      } finally {
        if (isCurrent()) setDetailLoading(false);
      }
    },
    [selectConversation, sessionToken],
  );

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!conversationDemandee) return;
    void loadConversations(true); // la conversation de relance est peut-être nouvelle
    void openConversation(conversationDemandee.id);
  }, [conversationDemandee, loadConversations, openConversation]);

  const onViewableItemsChanged = useRef(
    ({
      viewableItems,
    }: {
      viewableItems: Array<{ isViewable: boolean; item: unknown }>;
    }) => {
      const conversationId = selectedIdRef.current;
      if (!conversationId) return;

      const visibleMessages = viewableItems
        .filter(
          (token) =>
            token.isViewable &&
            typeof token.item === "object" &&
            token.item !== null &&
            (token.item as ConversationDetail["messages"][number]).senderId !==
              currentUserId,
        )
        .map((token) => token.item as ConversationDetail["messages"][number])
        .filter((message) => message.senderId !== currentUserId)
        .sort(
          (left, right) =>
            new Date(left.createdAt).getTime() -
            new Date(right.createdAt).getTime(),
        );
      const latestVisibleMessage = visibleMessages.at(-1);
      if (!latestVisibleMessage) return;

      const readKey = `${conversationId}:${latestVisibleMessage.id}`;
      if (acknowledgedReads.current.has(readKey)) return;
      acknowledgedReads.current.add(readKey);

      markConversationRead(
        conversationId,
        latestVisibleMessage.id,
        sessionToken,
      ).catch(() => {
        acknowledgedReads.current.delete(readKey);
      });
    },
  ).current;

  // La liste ne doit jamais masquer une conversation ouverte
  if (loading && !selectedId) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (listError && !selectedId && conversations.length === 0) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateText}>{listError}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void loadConversations()}
        >
          <Text style={styles.preview}>Réessayer</Text>
        </Pressable>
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
              selectConversation(null);
              void loadConversations();
            }}
          >
            <Text style={styles.preview}>Retour aux conversations</Text>
          </Pressable>

          <Text style={styles.title}>
            {conversation?.sujet ?? "Conversation"}
          </Text>
        </View>

        {detailLoading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" />
          </View>
        ) : detailError ? (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>{detailError}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void openConversation(selectedId)}
            >
              <Text style={styles.preview}>Réessayer</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <FlatList
              data={conversation?.messages ?? []}
              keyExtractor={(message) => message.id}
              contentContainerStyle={styles.list}
              viewabilityConfig={MESSAGE_VIEWABILITY_CONFIG}
              onViewableItemsChanged={onViewableItemsChanged}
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
          ListHeaderComponent={
            listError ? (
              <Text style={styles.stateText}>{listError}</Text>
            ) : undefined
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
                <View style={styles.cardHeader}>
                  <Text numberOfLines={1} style={styles.cardSubject}>
                    {item.sujet}
                  </Text>

                  {item.unreadCount > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{item.unreadCount}</Text>
                    </View>
                  )}
                </View>

                {lastMessage && (
                  <Text numberOfLines={2} style={styles.preview}>
                    {lastMessage.contenu}
                  </Text>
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
                      <Text style={styles.cardSubject}>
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
