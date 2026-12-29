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
  hasInvalidatedSession,
} from "./src/modules/auth/sessionStorage";
import { validateToken } from "./src/modules/auth/authServices";
import MessagerieScreen from "./src/modules/messagerie/MessagerieScreen";

export default function App() {
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutCleanupBlocked, setLogoutCleanupBlocked] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);

  useEffect(() => {
    async function restoreSession() {
      try {
        if (await hasInvalidatedSession()) {
          await deleteToken();
          return;
        }

        const [token, userId] = await Promise.all([getToken(), getUserId()]);

        if (token && userId && (await validateToken(token))) {
          setSessionToken(token);
          setSessionUserId(userId);
          setIsAuthenticated(true);
        } else {
          await deleteToken().catch(() => undefined);
        }
      } catch {
        await deleteToken().catch(() => undefined);
      } finally {
        setIsCheckingSession(false);
      }
    }

    restoreSession();
  }, []);

  async function logout() {
    setIsLoggingOut(true);
    setIsAuthenticated(false);
    setSessionToken(null);
    setSessionUserId(null);
    const result = await deleteToken();
    setLogoutCleanupBlocked(!result.logoutSafe);
    setIsLoggingOut(false);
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
    if (isLoggingOut || logoutCleanupBlocked) {
      return (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <StatusBar barStyle="dark-content" />
          {isLoggingOut ? (
            <ActivityIndicator size="large" />
          ) : (
            <>
              <Text style={{ color: "#182b25", marginBottom: 16 }}>
                Déconnexion incomplète. Réessaie avant de te reconnecter.
              </Text>
              <Pressable
                onPress={() => void logout()}
                style={{
                  backgroundColor: "#28725c",
                  minHeight: 48,
                  justifyContent: "center",
                  paddingHorizontal: 18,
                  borderRadius: 8,
                }}
              >
                <Text style={{ color: "#ffffff", fontWeight: "700" }}>
                  Réessayer
                </Text>
              </Pressable>
            </>
          )}
        </View>
      );
    }

    return (
      <>
        <StatusBar barStyle="dark-content" />
        <LoginScreen
          onAuthenticated={(token, userId) => {
            setSessionToken(token);
            setSessionUserId(userId);
            setIsAuthenticated(true);
          }}
        />
      </>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#f4f7f5" }}>
      <StatusBar barStyle="dark-content" />
      {sessionToken && sessionUserId && (
        <MessagerieScreen
          sessionToken={sessionToken}
          currentUserId={sessionUserId}
        />
      )}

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
