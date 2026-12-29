import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { api, getApiError } from "../../../../lib/api";
import type {
  NotificationFilters,
  NotificationItem,
  UnreadCountResponse,
} from "../types/notification.types";

const BASE_URL = "/api/communication/notifications";
const POLLING_INTERVAL = 30_000;

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (filters: NotificationFilters) =>
    [...notificationKeys.all, "list", filters] as const,
  unreadCount: () => [...notificationKeys.all, "unread-count"] as const,
};

/** Nombre de notifications non lues (badge de la cloche) */
export function useUnreadCount() {
  return useQuery<number>({
    queryKey: notificationKeys.unreadCount(),
    refetchInterval: POLLING_INTERVAL,
    refetchIntervalInBackground: false,
    queryFn: async () => {
      const { data } = await api.get<UnreadCountResponse>(
        `${BASE_URL}/unread-count`,
      );
      return data.count;
    },
  });
}

export function useNotifications(
  filters: NotificationFilters = {},
  enabled = true,
) {
  return useQuery<NotificationItem[]>({
    queryKey: notificationKeys.list(filters),
    enabled,
    refetchInterval: POLLING_INTERVAL,
    refetchIntervalInBackground: false,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const { data } = await api.get<NotificationItem[]>(BASE_URL, {
        params: filters,
      });
      return data;
    },
  });
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.patch<NotificationItem>(
        `${BASE_URL}/${id}/read`,
      );
      return data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
    onError: (error) =>
      toast.error(
        getApiError(error, "Impossible de marquer la notification comme lue"),
      ),
  });
}

export function useMarkAllAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await api.patch<{ ok: boolean; count: number }>(
        `${BASE_URL}/read-all`,
      );
      return data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
    onError: (error) =>
      toast.error(
        getApiError(
          error,
          "Impossible de marquer les notifications comme lues",
        ),
      ),
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`${BASE_URL}/${id}`);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
    onError: (error) =>
      toast.error(
        getApiError(error, "Impossible de supprimer la notification"),
      ),
  });
}
