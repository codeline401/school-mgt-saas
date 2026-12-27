import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  Text,
  Pressable,
  TextInput,
} from "react-native";

import { styles } from "./LoginScreen.style";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleLogin() {
    // L'authetification sera branchee a l'api puls tard
    if (!email.trim() || !password) {
      Alert.alert("Champs requis", "Veuillez remplir tous les champs");
      return;
    }

    Alert.alert(
      "A venir",
      "Cette fonctionnalité sera disponible prochainement",
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.heading}>
          <Text style={styles.brand}>INTSA</Text>
          <Text style={styles.title}>Connexion</Text>
          <Text style={styles.subtitle}>Accede a ton espace scolaire</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Adresse email</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Adresse email"
            placeholder="nom@exemple.com"
            placeholderTextColor="#687773"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
          />

          <Text style={styles.label}>Mot de passe</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Mot de passe"
            placeholder="Ton mot de passe"
            placeholderTextColor="#687773"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            onSubmitEditing={handleLogin}
          />

          <Pressable
            accessibilityRole="button"
            style={styles.button}
            onPress={handleLogin}
          >
            <Text style={styles.buttonText}>Se connecter</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
