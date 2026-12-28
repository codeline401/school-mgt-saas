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

import { saveToken, saveUserId } from "./sessionStorage"; // Stocke la session de manière sécurisée

import { login } from "./authServices"; // Fonction pour effectuer la connexion de l'utilisateur

type LoginScreenProps = {
  onAuthenticated: () => void; // Fonction appelée lorsque l'utilisateur est authentifié
};

export default function LoginScreen({ onAuthenticated }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false); // Indique si la connexion est en cours

  async function handleLogin() {
    if (isLoading) return;

    if (!email.trim() || !password) {
      Alert.alert("Champs requis", "Veuillez remplir tous les champs.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await login({ email, password });

      await saveToken(result.token); // Enregistre le jeton de manière sécurisée
      await saveUserId(result.user.id);
      onAuthenticated(); // Appelle la fonction lorsque l'utilisateur est authentifié
      setPassword(""); // Réinitialise le champ du mot de passe après la connexion réussie
      Alert.alert("Connexion vérifiée", `Bienvenue ${result.user.prenom}.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Une erreur est survenue.";

      Alert.alert("Connexion impossible", message);
    } finally {
      setIsLoading(false);
    }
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
            accessibilityState={{ disabled: isLoading, busy: isLoading }}
            disabled={isLoading}
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleLogin}
          >
            <Text style={styles.buttonText}>
              {isLoading ? "Connexion..." : "Se connecter"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
