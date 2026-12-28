import { Archive, MessageSquare } from "lucide-react";

import { useAuthStore } from "../../../../store/authStore";
import { useConversations } from "../hooks/useMessagerie";

interface Props {
  onSelectConversation: (conversationId: string) => void;
  onArchiveConversation: (conversationId: string) => void;
  pendingId: string | null;
}

export default function ConversationList({
  onSelectConversation,
  onArchiveConversation,
  pendingId,
}: Props) {
  const user = useAuthStore((state) => state.user);
  const { data: conversations = [] } = useConversations();

  if (conversations.length === 0) {
    return (
      <div className="flex h-full min-h-72 flex-col items-center justify-center px-6 text-center">
        <MessageSquare size={32} className="mb-3 text-base-content/30" />
        <p className="font-medium">Aucune conversation</p>
        <p className="mt-1 text-sm text-base-content/60">
          Commencez un nouvel échange avec un membre de l’établissement.
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-base-300">
      {conversations.map((conversation) => {
        const otherParticipant = conversation.participants.find(
          (participant) => participant.userId !== user?.id,
        );
        const lastMessage = conversation.messages[0];

        return (
          <article
            key={conversation.id}
            className="group flex items-start gap-2 px-4 py-3 transition-colors hover:bg-base-200"
          >
            <button
              type="button"
              className="min-w-0 flex-1 text-left"
              onClick={() => onSelectConversation(conversation.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{conversation.sujet}</p>
                  <p className="mt-1 truncate text-sm text-base-content/60">
                    {otherParticipant
                      ? `${otherParticipant.user.prenom} ${otherParticipant.user.nom}`
                      : "Conversation"}
                  </p>
                </div>

                {conversation.unreadCount > 0 && (
                  <span className="badge badge-primary badge-sm">
                    {conversation.unreadCount}
                  </span>
                )}
              </div>

              {lastMessage && (
                <p className="mt-2 truncate text-sm text-base-content/70">
                  {lastMessage.senderId === user?.id ? "Vous : " : ""}
                  {lastMessage.contenu}
                </p>
              )}
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-xs opacity-0 group-hover:opacity-100 focus:opacity-100"
              title="Archiver"
              disabled={pendingId === conversation.id}
              onClick={() => onArchiveConversation(conversation.id)}
            >
              <Archive size={14} />
            </button>
          </article>
        );
      })}
    </div>
  );
}
