import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { api, getApiError } from "../../../../lib/api";
import type {
  ConversationDetail,
  ConversationSummary,
  CreateConversationInput,
  MessagingUser,
  SendMessageInput,
} from "../types/messagerie.types";

const BASE_URL = "/api/communication/messagerie";

export const messagerieKeys = {
  all: ["messagerie"] as const,
  contacts: () => [...messagerieKeys.all, "contacts"] as const,
  conversations: () => [...messagerieKeys.all, "conversations"] as const,
  conversation: (id: string) =>
    [...messagerieKeys.all, "conversation", id] as const,
};

export function useContacts() {
  return useQuery<MessagingUser[]>({
    queryKey: messagerieKeys.contacts(),
    queryFn: async () => {
      const { data } = await api.get<MessagingUser[]>(`${BASE_URL}/contacts`);
      return data;
    },
  });
}

export function useConversations() {
  return useQuery<ConversationSummary[]>({
    queryKey: messagerieKeys.conversations(),
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
    queryFn: async () => {
      const { data } = await api.get<ConversationSummary[]>(
        `${BASE_URL}/conversations`,
      );
      return data;
    },
  });
}

export function useConversation(conversationId: string | null) {
  return useQuery<ConversationDetail>({
    queryKey: messagerieKeys.conversation(conversationId ?? ""),
    enabled: Boolean(conversationId),
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
    queryFn: async () => {
      const { data } = await api.get<ConversationDetail>(
        `${BASE_URL}/conversations/${conversationId}`,
      );
      return data;
    },
  });
}

export function useMarkConversationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      conversationId,
      messageId,
    }: {
      conversationId: string;
      messageId: string;
    }) => {
      const { data } = await api.patch(
        `${BASE_URL}/conversations/${conversationId}/read`,
        { messageId },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: messagerieKeys.conversations(),
      });
    },
  });
}

export function useCreateConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateConversationInput) => {
      const { data } = await api.post<ConversationDetail>(
        `${BASE_URL}/conversations`,
        input,
      );
      return data;
    },
    onSuccess: (conversation) => {
      queryClient.invalidateQueries({
        queryKey: messagerieKeys.conversations(),
      });
      queryClient.setQueryData(
        messagerieKeys.conversation(conversation.id),
        conversation,
      );
      toast.success("Conversation créée.");
    },
    onError: (error) => {
      queryClient.invalidateQueries({
        queryKey: messagerieKeys.conversations(),
      });
      toast.error(getApiError(error, "Impossible de créer la conversation."));
    },
  });
}

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SendMessageInput) => {
      const { data } = await api.post(
        `${BASE_URL}/conversations/${conversationId}/messages`,
        input,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: messagerieKeys.conversation(conversationId),
      });
      queryClient.invalidateQueries({
        queryKey: messagerieKeys.conversations(),
      });
    },
    onError: (error) => {
      queryClient.invalidateQueries({
        queryKey: messagerieKeys.conversation(conversationId),
      });
      queryClient.invalidateQueries({
        queryKey: messagerieKeys.conversations(),
      });
      toast.error(getApiError(error, "Impossible d'envoyer le message."));
    },
  });
}

export function useArchiveConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data } = await api.patch(
        `${BASE_URL}/conversations/${conversationId}/archive`,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: messagerieKeys.conversations(),
      });
      toast.success("Conversation archivée.");
    },
    onError: (error) => {
      toast.error(getApiError(error, "Impossible d'archiver la conversation."));
    },
  });
}
