import { Pressable, Text, View } from "react-native";

import { styles } from "./styles";

type CompteScreenProps = {
  onLogout: () => void;
};

export default function CompteScreen({ onLogout }: CompteScreenProps) {
  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Compte</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.card}>
          <Pressable
            accessibilityRole="button"
            onPress={onLogout}
            style={styles.logoutButton}
          >
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
