import { useEffect, useState } from "react";
import { Keyboard, Platform, View } from "react-native";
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
  const { count: unreadCount, refresh: refreshUnreadCount } =
    useUnreadCount(sessionToken);
  const keyboardVisible = useKeyboardVisible();

  return (
    <View style={[styles.shell, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        <View
          style={[styles.screen, activeTab !== "messagerie" && styles.hidden]}
        >
          <MessagerieScreen
            sessionToken={sessionToken}
            currentUserId={currentUserId}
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
          onChange={setActiveTab}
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
