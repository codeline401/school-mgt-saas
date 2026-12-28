import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  Text,
  View,
} from "react-native";

import LoginScreen from "./src/modules/auth/LoginScreen";
import {
  deleteToken,
  getToken,
  getUserId,
} from "./src/modules/auth/sessionStorage";
import { validateToken } from "./src/modules/auth/authServices";
import MessagerieScreen from "./src/modules/messagerie/MessagerieScreen";

export default function App() {
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    async function restoreSession() {
      try {
        const [token, userId] = await Promise.all([
          getToken(),
          getUserId(),
        ]);

        if (token && userId && (await validateToken(token))) {
          setIsAuthenticated(true);
        } else {
          await deleteToken().catch(() => undefined);
        }
      } finally {
        setIsCheckingSession(false);
      }
    }

    restoreSession();
  }, []);

  async function logout() {
    setIsAuthenticated(false);
    await deleteToken().catch(() => undefined);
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
    <View style={{ flex: 1, backgroundColor: "#f4f7f5" }}>
      <StatusBar barStyle="dark-content" />
      <MessagerieScreen />

      <Pressable
        onPress={logout}
        style={{
          backgroundColor: "#28725c",
          minHeight: 52,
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
