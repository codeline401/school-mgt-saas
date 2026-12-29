import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { getUnreadCount } from "./notificationService";

const POLLING_INTERVAL = 30_000;

export function useUnreadCount(sessionToken: string) {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      setCount(await getUnreadCount(sessionToken));
    } catch {
      // Le badge conserve sa dernière valeur ; les écrans affichent leurs propres erreurs.
    }
  }, [sessionToken]);

  useEffect(() => {
    void refresh();

    const timer = setInterval(() => {
      if (AppState.currentState === "active") void refresh();
    }, POLLING_INTERVAL);

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refresh]);

  return { count, refresh };
}
