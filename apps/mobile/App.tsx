import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  Text,
  View,
} from "react-native";

import LoginScreen from "./src/modules/auth/LoginScreen";
import { deleteToken, getToken } from "./src/modules/auth/sessionStorage";
import { validateToken } from "./src/modules/auth/authServices";

export default function App() {
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    async function restoreSession() {
      try {
        const token = await getToken();

        if (token && (await validateToken(token))) {
          setIsAuthenticated(true);
        } else if (token) {
          await deleteToken();
        }
      } finally {
        setIsCheckingSession(false);
      }
    }

    restoreSession();
  }, []);

  async function logout() {
    await deleteToken();
    setIsAuthenticated(false);
  }

  if (isCheckingSession) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <StatusBar barStyle="dark-content" />
        <LoginScreen onAuthenticated={() => setIsAuthenticated(true)} />
      </>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
      }}
    >
      <StatusBar barStyle="dark-content" />
      <Text style={{ fontSize: 20, fontWeight: "700" }}>Session active</Text>

      <Pressable
        onPress={logout}
        style={{
          backgroundColor: "#28725c",
          borderRadius: 6,
          minHeight: 52,
          minWidth: 180,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: "#ffffff", fontWeight: "700" }}>
          Se déconnecter
        </Text>
      </Pressable>
    </View>
  );
}
