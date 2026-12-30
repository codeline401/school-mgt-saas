import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { styles } from "./styles";

export type TabKey = "messagerie" | "annonces" | "notifications" | "compte";

const TABS = [
  {
    key: "messagerie",
    label: "Messagerie",
    icon: "chatbubbles-outline",
    iconActive: "chatbubbles",
  },
  {
    key: "annonces",
    label: "Annonces",
    icon: "megaphone-outline",
    iconActive: "megaphone",
  },
  {
    key: "notifications",
    label: "Notifications",
    icon: "notifications-outline",
    iconActive: "notifications",
  },
  {
    key: "compte",
    label: "Compte",
    icon: "person-outline",
    iconActive: "person",
  },
] as const;

type TabBarProps = {
  activeTab: TabKey;
  unreadCount: number;
  onChange: (tab: TabKey) => void;
};

export default function TabBar({
  activeTab,
  unreadCount,
  onChange,
}: TabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}
    >
      {TABS.map((tab) => {
        const selected = tab.key === activeTab;
        const badge = tab.key === "notifications" ? unreadCount : 0;

        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={
              badge > 0 ? `${tab.label}, ${badge} non lues` : tab.label
            }
            onPress={() => onChange(tab.key)}
            style={styles.tabItem}
          >
            <View>
              <Ionicons
                name={selected ? tab.iconActive : tab.icon}
                size={24}
                color={selected ? "#28725c" : "#7a8b84"}
              />
              {badge > 0 && (
                <View style={styles.tabBadge}>
                  <Text style={styles.tabBadgeText}>
                    {badge > 9 ? "9+" : badge}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.tabLabel, selected && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
