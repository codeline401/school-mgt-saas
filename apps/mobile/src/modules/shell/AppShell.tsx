import { useEffect, useRef, useState } from "react";
import { Alert, Keyboard, Platform, View } from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import CompteScreen from "../compte/CompteScreen";
import MessagerieScreen from "../messagerie/MessagerieScreen";
import NotificationsScreen from "../notifications/NotificationsScreen";
import { useUnreadCount } from "../notifications/useUnreadCount";
import { styles } from "./styles";
import TabBar, { type TabKey } from "./TabBar";
import AnnoncesScreen from "../annonces/AnnonceScreen";
import {
  AnnonceUnavailableError,
  getAnnonce,
} from "../annonces/annonceService";
import type { MonAnnonce } from "../annonces/types";

type AppShellProps = {
  sessionToken: string;
  currentUserId: string;
  onLogout: () => void;
};

function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, () =>
      setVisible(true),
    );
    const hideSubscription = Keyboard.addListener(hideEvent, () =>
      setVisible(false),
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  return visible;
}

function ShellContent({
  sessionToken,
  currentUserId,
  onLogout,
}: AppShellProps) {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<TabKey>("messagerie");
  const [annonceDemandee, setAnnonceDemandee] = useState<{
    sequence: number;
    annonce: MonAnnonce;
  } | null>(null);

  const [conversationDemandee, setConversationDemandee] = useState<{
    sequence: number;
    id: string;
  } | null>(null); // Contient la conversation demandée à ouvrir, si applicable
  const [openingAnnonce, setOpeningAnnonce] = useState(false);
  const navigationSequence = useRef(0);
  const { count: unreadCount, refresh: refreshUnreadCount } =
    useUnreadCount(sessionToken);
  const keyboardVisible = useKeyboardVisible();

  useEffect(() => {
    return () => {
      navigationSequence.current += 1;
    };
  }, []);

  // Change l'onglet actif et annule toute ouverture d'annonce en cours
  function changeTab(tab: TabKey) {
    navigationSequence.current += 1;
    setOpeningAnnonce(false);
    setActiveTab(tab);
  }

  // Ouvre la conversation spécifiée et annule toute annonce en cours
  function ouvrirConversation(id: string) {
    const sequence = ++navigationSequence.current; // annule une annonce en cours d'ouverture
    setOpeningAnnonce(false);
    setConversationDemandee({ sequence, id });
    setActiveTab("messagerie");
  }

  async function ouvrirAnnonce(
    id: string,
  ): Promise<"opened" | "unavailable" | "ignored"> {
    const sequence = ++navigationSequence.current;
    setOpeningAnnonce(true);
    try {
      const annonce = await getAnnonce(sessionToken, id);
      if (sequence !== navigationSequence.current) return "ignored";
      setAnnonceDemandee({ sequence, annonce });
      setActiveTab("annonces");
      return "opened";
    } catch (error) {
      if (sequence === navigationSequence.current) {
        Alert.alert(
          "Annonce",
          error instanceof Error
            ? error.message
            : "Impossible de charger l'annonce.",
        );
      }
      return error instanceof AnnonceUnavailableError
        ? "unavailable"
        : "ignored";
    } finally {
      if (sequence === navigationSequence.current) setOpeningAnnonce(false);
    }
  }

  return (
    <View style={[styles.shell, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        <View
          style={[styles.screen, activeTab !== "messagerie" && styles.hidden]}
        >
          <MessagerieScreen
            sessionToken={sessionToken}
            currentUserId={currentUserId}
            conversationDemandee={conversationDemandee}
          />
        </View>

        <View
          style={[styles.screen, activeTab !== "annonces" && styles.hidden]}
        >
          <AnnoncesScreen
            sessionToken={sessionToken}
            active={activeTab === "annonces"}
            onUnreadChange={() => void refreshUnreadCount()}
            annonceDemandee={annonceDemandee}
          />
        </View>

        <View
          style={[
            styles.screen,
            activeTab !== "notifications" && styles.hidden,
          ]}
        >
          <NotificationsScreen
            sessionToken={sessionToken}
            active={activeTab === "notifications"}
            unreadCount={unreadCount}
            onUnreadChange={() => void refreshUnreadCount()}
            onOpenAnnonce={ouvrirAnnonce}
            openingAnnonce={openingAnnonce}
            onOpenConversation={ouvrirConversation}
          />
        </View>

        <View style={[styles.screen, activeTab !== "compte" && styles.hidden]}>
          <CompteScreen onLogout={onLogout} />
        </View>
      </View>

      {!keyboardVisible && (
        <TabBar
          activeTab={activeTab}
          unreadCount={unreadCount}
          onChange={changeTab}
        />
      )}
    </View>
  );
}

export default function AppShell(props: AppShellProps) {
  return (
    <SafeAreaProvider>
      <ShellContent {...props} />
    </SafeAreaProvider>
  );
}
