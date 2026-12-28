import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { Inbox, Plus, Send } from "lucide-react";

import { useAuthStore } from "../../../../store/authStore";
import {
  useArchiveConversation,
  useConversation,
  useConversations,
  useMarkConversationRead,
  useSendMessage,
} from "../hooks/useMessagerie";
import ConversationList from "../components/ConversationList";
import NouvelleConversationModal from "../components/NouvelleConversationModal";

export default function MessageriePage() {
  const user = useAuthStore((state) => state.user);
  const conversations = useConversations();
  const archiveConversation = useArchiveConversation();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const replyRequestIds = useRef<Record<string, string>>({});
  const initialSelectionCaptured = useRef(false);
  const markConversationRead = useMarkConversationRead();

  const activeConversationId =
    selectedId ?? conversations.data?.[0]?.id ?? null;
  const reply = activeConversationId
    ? (replyDrafts[activeConversationId] ?? "")
    : "";
  const conversation = useConversation(activeConversationId);
  const sendMessage = useSendMessage(activeConversationId ?? "");

  const canWrite =
    user?.role === "PARENT" ||
    user?.role === "USER" ||
    user?.role === "ADMIN" ||
    user?.role === "PROF";

  const handleSelectConversation = (conversationId: string) => {
    setSelectedId(conversationId);

    const conversation = conversations.data?.find(
      (item) => item.id === conversationId,
    );
    const lastMessage = conversation?.messages[0];

    if (lastMessage) {
      markConversationRead.mutate({
        conversationId,
        messageId: lastMessage.id,
      });
    }
  };

  useEffect(() => {
    if (
      !initialSelectionCaptured.current &&
      !selectedId &&
      conversations.data?.length
    ) {
      initialSelectionCaptured.current = true;
      setSelectedId(conversations.data[0].id);
    }
  }, [conversations.data, selectedId]);

  const handleSendReply = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeConversationId || !reply.trim()) return;

    replyRequestIds.current[activeConversationId] ??= crypto.randomUUID();

    sendMessage.mutate(
      {
        contenu: reply.trim(),
        clientRequestId: replyRequestIds.current[activeConversationId],
      },
      {
        onSuccess: () => {
          setReplyDrafts((drafts) => ({
            ...drafts,
            [activeConversationId]: "",
          }));
          delete replyRequestIds.current[activeConversationId];
        },
      },
    );
  };

  const handleArchive = (conversationId: string) => {
    archiveConversation.mutate(conversationId, {
      onSuccess: () => {
        if (activeConversationId === conversationId) {
          setSelectedId(null);
        }
      },
    });
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Inbox size={28} className="text-primary" />
          <div>
            <h2 className="text-xl font-bold">Messagerie interne</h2>
            <p className="text-sm text-base-content/60">
              Échanges avec les enseignants et l’administration
            </p>
          </div>
        </div>

        {canWrite && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus size={16} />
            Nouveau message
          </button>
        )}
      </div>

      <div className="grid min-h-130 overflow-hidden rounded-lg border border-base-300 bg-base-100 md:grid-cols-[300px_1fr]">
        <aside className="border-b border-base-300 md:border-b-0 md:border-r">
          {conversations.isLoading ? (
            <div className="flex min-h-72 items-center justify-center">
              <span className="loading loading-spinner loading-md" />
            </div>
          ) : conversations.isError ? (
            <div className="p-6 text-center text-error">
              Impossible de charger les conversations.
            </div>
          ) : (
            <ConversationList
              onSelectConversation={handleSelectConversation}
              onArchiveConversation={handleArchive}
              pendingId={
                archiveConversation.isPending
                  ? (archiveConversation.variables ?? null)
                  : null
              }
            />
          )}
        </aside>

        <section className="flex min-h-130 flex-col">
          {!activeConversationId ? (
            <div className="flex flex-1 items-center justify-center px-6 text-center text-base-content/60">
              Sélectionnez une conversation.
            </div>
          ) : conversation.isLoading ? (
            <div className="flex flex-1 items-center justify-center">
              <span className="loading loading-spinner loading-md" />
            </div>
          ) : conversation.isError ? (
            <div className="flex flex-1 items-center justify-center text-error">
              Impossible de charger cette conversation.
            </div>
          ) : (
            <>
              <div className="border-b border-base-300 px-5 py-4">
                <h3 className="font-bold">{conversation.data?.sujet}</h3>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                {conversation.data?.messages.map((message) => {
                  const isMine = message.senderId === user?.id;

                  return (
                    <div
                      key={message.id}
                      className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-lg px-4 py-3 ${
                          isMine
                            ? "bg-primary text-primary-content"
                            : "bg-base-200"
                        }`}
                      >
                        {!isMine && (
                          <p className="mb-1 text-xs font-semibold">
                            {message.sender.prenom} {message.sender.nom}
                          </p>
                        )}
                        <p className="whitespace-pre-wrap break-words-word text-sm">
                          {message.contenu}
                        </p>
                        <p className="mt-2 text-right text-xs opacity-70">
                          {new Intl.DateTimeFormat("fr-FR", {
                            dateStyle: "short",
                            timeStyle: "short",
                          }).format(new Date(message.createdAt))}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSendReply}
                className="border-t border-base-300 p-4"
              >
                <div className="flex gap-2">
                  <textarea
                    className="textarea textarea-bordered min-h-14 flex-1 resize-none"
                    value={reply}
                    maxLength={5000}
                    placeholder="Écrire une réponse..."
                    onChange={(event) => {
                      if (!activeConversationId) return;
                      setReplyDrafts((drafts) => ({
                        ...drafts,
                        [activeConversationId]: event.target.value,
                      }));
                    }}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={sendMessage.isPending || !reply.trim()}
                  >
                    <Send size={16} />
                    Répondre
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      <NouvelleConversationModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={handleSelectConversation}
      />
    </div>
  );
}
