import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

import { accuserAnnonce, getAnnonces, markAnnonceRead } from "./annonceService";
import { styles } from "./styles";
import type { AnnonceFilters, MonAnnonce, TypeAnnonce } from "./types";

const PAGE_SIZE = 20;

type TypeFilter = "TOUTES" | TypeAnnonce;
type ReadFilter = "TOUTES" | "NON_LUES";

type Props = {
  sessionToken: string;
  active: boolean;
  onUnreadChange: () => void;
  annonceDemandee: { sequence: number; annonce: MonAnnonce } | null;
};

function formatDate(value: string | null): string {
  if (!value) return "Date inconnue";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date inconnue";

  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function erreurMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function AnnoncesScreen({
  sessionToken,
  active,
  onUnreadChange,
  annonceDemandee,
}: Props) {
  const [items, setItems] = useState<MonAnnonce[]>([]);
  const [selected, setSelected] = useState<MonAnnonce | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("TOUTES");
  const [readFilter, setReadFilter] = useState<ReadFilter>("TOUTES");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [markingRead, setMarkingRead] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const requestSequence = useRef(0);
  const requestInFlight = useRef(false);
  const selectedId = useRef<string | null>(null);
  const readRequests = useRef(new Set<string>());
  const confirmRequests = useRef(new Set<string>());
  const ouvertureTraitee = useRef<number | null>(null);
  const filterRef = useRef({ typeFilter, readFilter });
  filterRef.current = { typeFilter, readFilter };

  const loadPage = useCallback(
    async (
      nextPage: number,
      filters: { typeFilter: TypeFilter; readFilter: ReadFilter },
      mode: "initial" | "refresh" | "more",
    ) => {
      const sequence = ++requestSequence.current;
      requestInFlight.current = true;

      if (mode === "initial") setLoading(true);
      if (mode === "refresh") setRefreshing(true);
      if (mode === "more") setLoadingMore(true);

      if (nextPage === 1) {
        setPage(1);
        setHasMore(false);
      }
      setError(null);

      const apiFilters: AnnonceFilters = {
        page: nextPage,
        limit: PAGE_SIZE,
        ...(filters.typeFilter !== "TOUTES"
          ? { type: filters.typeFilter }
          : {}),
        ...(filters.readFilter === "NON_LUES" ? { lu: false } : {}),
      };

      try {
        const response = await getAnnonces(sessionToken, apiFilters);
        if (sequence !== requestSequence.current) return;

        setItems((previous) => {
          if (nextPage === 1) return response.data;

          const known = new Set(previous.map((item) => item.id));
          return [
            ...previous,
            ...response.data.filter((item) => !known.has(item.id)),
          ];
        });
        setPage(nextPage);
        setHasMore(response.data.length === PAGE_SIZE);
      } catch (loadError) {
        if (sequence !== requestSequence.current) return;
        setError(
          erreurMessage(loadError, "Impossible de charger les annonces."),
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
    if (!active || selectedId.current) return;

    void loadPage(1, { typeFilter, readFilter }, "initial");
    return () => {
      requestSequence.current += 1;
      requestInFlight.current = true;
    };
  }, [active, typeFilter, readFilter, loadPage]);

  const filterAnnonces = useCallback(
    (next: { typeFilter: TypeFilter; readFilter: ReadFilter }) => {
      setItems([]);
      setPage(1);
      setHasMore(false);
      setLoading(true);
      setError(null);
      void loadPage(1, next, "initial");
    },
    [loadPage],
  );

  function changeTypeFilter(next: TypeFilter) {
    if (next === typeFilter) return;
    setTypeFilter(next);
    filterAnnonces({ typeFilter: next, readFilter });
  }

  function changeReadFilter(next: ReadFilter) {
    if (next === readFilter) return;
    setReadFilter(next);
    filterAnnonces({ typeFilter, readFilter: next });
  }

  const updateLocalAnnonce = useCallback((annonce: MonAnnonce) => {
    setItems((previous) =>
      previous.map((item) => (item.id === annonce.id ? annonce : item)),
    );

    if (selectedId.current === annonce.id) {
      setSelected(annonce);
    }
  }, []);

  const handleRead = useCallback(async (annonce: MonAnnonce) => {
    if (annonce.lu || readRequests.current.has(annonce.id)) return;

    readRequests.current.add(annonce.id);
    setMarkingRead(true);
    setActionError(null);

    const filterAtStart = filterRef.current;

    try {
      const updated = await markAnnonceRead(sessionToken, annonce.id);
      updateLocalAnnonce(updated);
      onUnreadChange();

      const currentFilter = filterRef.current;
      if (
        currentFilter.readFilter === "NON_LUES" ||
        currentFilter.typeFilter !== filterAtStart.typeFilter ||
        currentFilter.readFilter !== filterAtStart.readFilter
      ) {
        void loadPage(1, currentFilter, "refresh");
      }
    } catch (readError) {
      if (selectedId.current === annonce.id) {
        setActionError(
          erreurMessage(readError, "Impossible de marquer l'annonce comme lue."),
        );
      }
    } finally {
      readRequests.current.delete(annonce.id);
      if (selectedId.current === annonce.id) setMarkingRead(false);
    }
  }, [sessionToken, updateLocalAnnonce, onUnreadChange, loadPage]);

  useEffect(() => {
    if (
      !active ||
      !annonceDemandee ||
      ouvertureTraitee.current === annonceDemandee.sequence
    ) {
      return;
    }

    ouvertureTraitee.current = annonceDemandee.sequence;
    const annonce = annonceDemandee.annonce;
    selectedId.current = annonce.id;
    setSelected(annonce);
    setActionError(null);
    setMarkingRead(readRequests.current.has(annonce.id));
    setConfirming(confirmRequests.current.has(annonce.id));
    void handleRead(annonce);
  }, [active, annonceDemandee, handleRead]);

  function openAnnonce(annonce: MonAnnonce) {
    selectedId.current = annonce.id;
    setSelected(annonce);
    setActionError(null);
    setMarkingRead(readRequests.current.has(annonce.id));
    setConfirming(confirmRequests.current.has(annonce.id));
    void handleRead(annonce);
  }

  function closeAnnonce() {
    selectedId.current = null;
    setSelected(null);
    setActionError(null);
    void loadPage(1, filterRef.current, "refresh");
  }

  async function handleAccuser() {
    if (!selected || confirmRequests.current.has(selected.id)) return;

    confirmRequests.current.add(selected.id);
    setConfirming(true);
    setActionError(null);
    const id = selected.id;

    try {
      const updated = await accuserAnnonce(sessionToken, id);
      updateLocalAnnonce(updated);
      onUnreadChange();
      if (filterRef.current.readFilter === "NON_LUES") {
        void loadPage(1, filterRef.current, "refresh");
      }
    } catch (ackError) {
      if (selectedId.current === id) {
        setActionError(
          erreurMessage(ackError, "Impossible de confirmer la réception."),
        );
      }
    } finally {
      confirmRequests.current.delete(id);
      if (selectedId.current === id) setConfirming(false);
    }
  }

  const typeChoices: { value: TypeFilter; label: string }[] = [
    { value: "TOUTES", label: "Toutes" },
    { value: "ANNONCE", label: "Annonces" },
    { value: "CIRCULAIRE", label: "Circulaires" },
  ];

  if (selected) {
    return (
      <View style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Pressable
              accessibilityRole="button"
              onPress={closeAnnonce}
              style={styles.backButton}
            >
              <Text style={styles.backText}>‹ Retour</Text>
            </Pressable>
            <Text style={styles.title}>
              {selected.type === "CIRCULAIRE" ? "Circulaire" : "Annonce"}
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.detail}>
          <Text style={styles.meta}>
            {selected.auteur.prenom} {selected.auteur.nom} ·{" "}
            {formatDate(selected.publieLe)}
          </Text>

          {selected.expireLe && (
            <Text style={styles.meta}>
              Expire le {formatDate(selected.expireLe)}
            </Text>
          )}

          <Text style={styles.detailTitle}>{selected.titre}</Text>
          <Text style={styles.content}>{selected.contenu}</Text>

          {markingRead && <ActivityIndicator style={styles.footer} />}

          {actionError && (
            <View style={styles.state}>
              <Text style={styles.error}>{actionError}</Text>
              {!selected.lu && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleRead(selected)}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryText}>Réessayer</Text>
                </Pressable>
              )}
            </View>
          )}

          {selected.accuseRequis &&
            (selected.accuseLe ? (
              <Text style={[styles.meta, { marginTop: 20 }]}>
                Réception confirmée le {formatDate(selected.accuseLe)}
              </Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                disabled={confirming || markingRead}
                onPress={() => void handleAccuser()}
                style={[
                  styles.actionButton,
                  (confirming || markingRead) && styles.disabled,
                ]}
              >
                {confirming ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.actionButtonText}>
                    Confirmer la réception
                  </Text>
                )}
              </Pressable>
            ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Annonces</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={styles.filters}
      >
        {typeChoices.map((choice) => (
          <Pressable
            key={choice.value}
            accessibilityRole="button"
            accessibilityState={{ selected: typeFilter === choice.value }}
            onPress={() => changeTypeFilter(choice.value)}
            style={[
              styles.filterChip,
              typeFilter === choice.value && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                typeFilter === choice.value && styles.filterTextActive,
              ]}
            >
              {choice.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.filters}>
        {(["TOUTES", "NON_LUES"] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: readFilter === value }}
            onPress={() => changeReadFilter(value)}
            style={[
              styles.filterChip,
              readFilter === value && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                readFilter === value && styles.filterTextActive,
              ]}
            >
              {value === "TOUTES" ? "Toutes" : "Non lues"}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator size="large" />
        </View>
      ) : error && items.length === 0 ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadPage(1, filterRef.current, "initial")}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadPage(1, filterRef.current, "refresh")}
            />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (
              active &&
              hasMore &&
              !requestInFlight.current &&
              !loadingMore &&
              !error
            ) {
              void loadPage(page + 1, filterRef.current, "more");
            }
          }}
          ListEmptyComponent={
            <View style={styles.state}>
              <Text style={styles.stateText}>Aucune annonce à afficher.</Text>
            </View>
          }
          ListHeaderComponent={
            error ? <Text style={styles.error}>{error}</Text> : undefined
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={styles.footer} />
            ) : undefined
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.lu ? "" : "Non lue : "}${item.titre}`}
              onPress={() => openAnnonce(item)}
              style={[styles.card, !item.lu && styles.cardUnread]}
            >
              <View style={[styles.unreadDot, item.lu && styles.readDot]} />
              <View style={styles.cardBody}>
                <Text numberOfLines={2} style={styles.cardTitle}>
                  {item.titre}
                </Text>
                <Text style={styles.meta}>
                  {item.type === "CIRCULAIRE" ? "Circulaire" : "Annonce"} ·{" "}
                  {formatDate(item.publieLe)}
                </Text>
                <Text numberOfLines={2} style={styles.preview}>
                  {item.contenu}
                </Text>
                <View style={styles.badgeRow}>
                  {!item.lu && <Text style={styles.badge}>Non lue</Text>}
                  {item.accuseRequis && !item.accuseLe && (
                    <Text style={[styles.badge, styles.warning]}>
                      Accusé requis
                    </Text>
                  )}
                  {item.accuseLe && (
                    <Text style={styles.badge}>Réception confirmée</Text>
                  )}
                </View>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
