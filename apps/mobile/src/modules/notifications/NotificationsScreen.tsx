import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notificationService";
import { styles } from "./styles";
import type { NotificationItem } from "./types";

const PAGE_SIZE = 20;

type Filter = "all" | "unread";
type LoadMode = "silent" | "refresh" | "more";

type NotificationsScreenProps = {
  sessionToken: string;
  active: boolean; // L'écran reste monté en arrière-plan : on ne charge que lorsqu'il est visible
  unreadCount: number;
  onUnreadChange: () => void;
  onOpenAnnonce: (id: string) => Promise<"opened" | "unavailable" | "ignored">;
  openingAnnonce: boolean;
  onOpenConversation: (id: string) => void; // Ouvre la conversation correspondante à l'ID donné
};

function formatDate(value: string): string {
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function showError(error: unknown, fallback: string) {
  Alert.alert(
    "Notifications",
    error instanceof Error ? error.message : fallback,
  );
}

export default function NotificationsScreen({
  sessionToken,
  active,
  unreadCount,
  onUnreadChange,
  onOpenAnnonce,
  openingAnnonce,
  onOpenConversation,
}: NotificationsScreenProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestSequence = useRef(0); // Ignore les réponses d'une requête devenue obsolète
  const requestInFlight = useRef(false);
  const filterRef = useRef<Filter>(filter);
  const activeRef = useRef(active);
  activeRef.current = active;

  const loadPage = useCallback(
    async (nextPage: number, nextFilter: Filter, mode: LoadMode) => {
      const sequence = ++requestSequence.current;
      requestInFlight.current = true;

      if (mode === "silent") setLoading(true);
      setRefreshing(false);
      setLoadingMore(false);
      if (mode === "refresh") setRefreshing(true);
      if (mode === "more") setLoadingMore(true);
      if (nextPage === 1) {
        setPage(1);
        setHasMore(false);
        if (mode === "silent") setItems([]);
      }
      setError(null);

      try {
        const data = await getNotifications(
          {
            page: nextPage,
            limit: PAGE_SIZE,
            lu: nextFilter === "unread" ? false : undefined,
          },
          sessionToken,
        );

        if (sequence !== requestSequence.current) return;

        setItems((previous) => {
          if (nextPage === 1) return data;
          // De nouvelles notifications peuvent décaler les pages : on évite les doublons
          const known = new Set(previous.map((item) => item.id));
          return [...previous, ...data.filter((item) => !known.has(item.id))];
        });
        setPage(nextPage);
        setHasMore(data.length === PAGE_SIZE);
      } catch (loadError) {
        if (sequence !== requestSequence.current) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Impossible de charger les notifications.",
        );
      } finally {
        if (sequence === requestSequence.current) {
          requestInFlight.current = false;
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [sessionToken],
  );

  useEffect(() => {
    if (!active) return;
    void loadPage(1, filter, "silent");
    return () => {
      requestSequence.current += 1;
      requestInFlight.current = true;
    };
  }, [active, filter, loadPage]);

  function changeFilter(next: Filter) {
    if (next === filterRef.current) return;
    filterRef.current = next;
    requestSequence.current += 1;
    requestInFlight.current = true;
    setItems([]);
    setHasMore(false);
    setPage(1);
    setLoading(true);
    setFilter(next);
  }

  async function handleOpen(item: NotificationItem) {
    const annonceId = item.lien?.match(
      /^\/annonces\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
    )?.[1];
    if (annonceId) {
      const result = await onOpenAnnonce(annonceId);
      if (result === "unavailable" && !item.lu) {
        try {
          await markNotificationRead(item.id, sessionToken);
          onUnreadChange();
          if (activeRef.current) {
            void loadPage(1, filterRef.current, "silent");
          }
        } catch (markError) {
          showError(
            markError,
            "Impossible de marquer la notification comme lue.",
          );
        }
      }
      return;
    }

    const conversationId = item.lien?.match(
      /^\/communication\/messagerie\?conversation=([0-9a-f-]{36})$/i, // Correspond au lien de conversation dans la messagerie
    )?.[1]; // Extrait l'ID de la conversation depuis le lien de notification
    if (conversationId) onOpenConversation(conversationId);

    if (item.lu) return;

    const initialFilter = filterRef.current;
    try {
      await markNotificationRead(item.id, sessionToken);
      const currentFilter = filterRef.current;
      if (
        currentFilter === "unread" ||
        currentFilter !== initialFilter ||
        requestInFlight.current
      ) {
        void loadPage(1, currentFilter, "silent");
      } else {
        setItems((previous) =>
          previous.map((current) =>
            current.id === item.id ? { ...current, lu: true } : current,
          ),
        );
      }
      onUnreadChange();
    } catch (markError) {
      showError(markError, "Impossible de marquer la notification comme lue.");
    }
  }

  async function handleMarkAll() {
    if (markingAll) return;
    setMarkingAll(true);

    const initialFilter = filterRef.current;
    try {
      await markAllNotificationsRead(sessionToken);
      const currentFilter = filterRef.current;
      if (
        currentFilter === "unread" ||
        currentFilter !== initialFilter ||
        requestInFlight.current
      ) {
        void loadPage(1, currentFilter, "silent");
      } else {
        setItems((previous) =>
          previous.map((current) => ({ ...current, lu: true })),
        );
      }
      onUnreadChange();
    } catch (markError) {
      showError(
        markError,
        "Impossible de marquer les notifications comme lues.",
      );
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleDelete(item: NotificationItem) {
    try {
      await deleteNotification(item.id, sessionToken);
      void loadPage(1, filterRef.current, "silent");
      onUnreadChange();
    } catch (deleteError) {
      showError(deleteError, "Impossible de supprimer la notification.");
    }
  }

  function confirmDelete(item: NotificationItem) {
    Alert.alert("Supprimer la notification", "Cette action est définitive.", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: () => void handleDelete(item),
      },
    ]);
  }

  const markAllDisabled = unreadCount === 0 || markingAll;

  return (
    <View style={styles.page}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Notifications</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: markAllDisabled }}
          disabled={markAllDisabled}
          onPress={() => void handleMarkAll()}
          style={[
            styles.markAllButton,
            markAllDisabled && styles.disabledButton,
          ]}
        >
          <Text style={styles.markAllText}>Tout marquer lu</Text>
        </Pressable>
      </View>

      {openingAnnonce && (
        <View style={styles.openingAnnonce}>
          <ActivityIndicator size="small" />
          <Text style={styles.stateText}>Chargement de l'annonce...</Text>
        </View>
      )}

      <View style={styles.filters}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: filter === "all" }}
          onPress={() => changeFilter("all")}
          style={[styles.chip, filter === "all" && styles.chipActive]}
        >
          <Text
            style={[styles.chipText, filter === "all" && styles.chipTextActive]}
          >
            Toutes
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: filter === "unread" }}
          onPress={() => changeFilter("unread")}
          style={[styles.chip, filter === "unread" && styles.chipActive]}
        >
          <Text
            style={[
              styles.chipText,
              filter === "unread" && styles.chipTextActive,
            ]}
          >
            Non lues{unreadCount > 0 ? ` (${unreadCount})` : ""}
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" />
        </View>
      ) : error && items.length === 0 ? (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setLoading(true);
              void loadPage(1, filter, "silent");
            }}
            style={styles.retryButton}
          >
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={
            items.length === 0 ? styles.listEmpty : styles.list
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadPage(1, filter, "refresh")}
            />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (
              hasMore &&
              !requestInFlight.current &&
              !loadingMore &&
              !refreshing &&
              !error
            ) {
              void loadPage(page + 1, filter, "more");
            }
          }}
          ListHeaderComponent={
            error ? <Text style={styles.errorBanner}>{error}</Text> : undefined
          }
          ListEmptyComponent={
            <View style={styles.stateContainer}>
              <Text style={styles.stateText}>
                {filter === "unread"
                  ? "Aucune notification non lue."
                  : "Aucune notification."}
              </Text>
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={styles.footerLoader} />
            ) : undefined
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                item.lu ? item.message : `Non lue : ${item.message}`
              }
              onPress={() => void handleOpen(item)}
              style={[styles.card, !item.lu && styles.cardUnread]}
            >
              <View style={[styles.dot, item.lu && styles.dotRead]} />

              <View style={styles.cardBody}>
                <Text
                  style={[styles.message, !item.lu && styles.messageUnread]}
                >
                  {item.message}
                </Text>
                <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Supprimer la notification"
                hitSlop={10}
                onPress={() => confirmDelete(item)}
                style={styles.deleteButton}
              >
                <Ionicons name="trash-outline" size={20} color="#b3261e" />
              </Pressable>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
