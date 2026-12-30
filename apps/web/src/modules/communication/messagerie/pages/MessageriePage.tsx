import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type SyntheticEvent,
} from "react";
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
import VisibleMessage from "../components/VisibleMessage";

import { useSearchParams } from "react-router-dom"; // Hook pour accéder aux paramètres de recherche dans l'URL

export default function MessageriePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const conversationDemandee = searchParams.get("conversation");

  const user = useAuthStore((state) => state.user);
  const conversations = useConversations();
  const archiveConversation = useArchiveConversation();

  const [selectedId, setSelectedId] = useState<string | null>(
    () => conversationDemandee,
  ); // Initialise la conversation sélectionnée avec celle demandée dans l'URL, si présente
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const replyRequestIds = useRef<Record<string, string>>({});
  const initialSelectionCaptured = useRef(false); // Indique si la sélection initiale de conversation a été effectuée
  const { mutateAsync: markConversationRead } = useMarkConversationRead();
  const acknowledgedMessageIds = useRef(new Set<string>());
  const pendingMessageIds = useRef(new Set<string>());
  const [messagesViewport, setMessagesViewport] =
    useState<HTMLDivElement | null>(null);

  const activeConversationId = selectedId;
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

  const acknowledgeVisibleMessage = useCallback(
    async (messageId: string): Promise<boolean> => {
      if (!activeConversationId) return false;
      const key = `${activeConversationId}:${messageId}`;
      if (acknowledgedMessageIds.current.has(key)) return true;
      if (pendingMessageIds.current.has(key)) return false;

      pendingMessageIds.current.add(key);
      try {
        await markConversationRead({
          conversationId: activeConversationId,
          messageId,
        });
        acknowledgedMessageIds.current.add(key);
        return true;
      } catch {
        return false;
      } finally {
        pendingMessageIds.current.delete(key);
      }
    },
    [activeConversationId, markConversationRead],
  );

  const handleSelectConversation = (conversationId: string) => {
    setSelectedId(conversationId); // Met à jour la conversation sélectionnée avec l'ID fourni
    initialSelectionCaptured.current = true; // Indique que la sélection initiale de conversation a été effectuée

    setSearchParams((current) => {
      const next = new URLSearchParams(current); // Crée une nouvelle instance de URLSearchParams à partir des paramètres actuels
      next.set("conversation", conversationId); // Met à jour le paramètre "conversation" dans l'URL avec l'ID de la conversation sélectionnée
      return next; // Retourne les nouveaux paramètres de recherche pour mettre à jour l'URL
    });
  };
  // Effet pour gérer la sélection initiale de conversation en fonction de l'URL
  useEffect(() => {
    if (conversationDemandee) {
      initialSelectionCaptured.current = true;
    }

    setSelectedId(conversationDemandee);
  }, [conversationDemandee]);

  // Effet pour sélectionner automatiquement la première conversation si aucune n'est sélectionnée et qu'aucune sélection initiale n'a été capturée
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
    // Archive la conversation spécifiée et met à jour l'état local et les paramètres de recherche en conséquence
    archiveConversation.mutate(conversationId, {
      onSuccess: () => {
        setSelectedId((current) =>
          current === conversationId ? null : current,
        ); // Met à jour l'état local pour désélectionner la conversation si elle a été archivée

        setSearchParams(
          (current) => {
            const next = new URLSearchParams(current);

            if (next.get("conversation") === conversationId) {
              next.delete("conversation");
            }

            return next;
          },
          { replace: true },
        ); // Met à jour les paramètres de recherche pour supprimer la conversation archivée de l'URL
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

              <div
                ref={setMessagesViewport}
                className="flex-1 space-y-3 overflow-y-auto px-5 py-4"
              >
                {conversation.data?.messages.map((message) => {
                  const isMine = message.senderId === user?.id;

                  return (
                    <VisibleMessage
                      key={message.id}
                      message={message}
                      isMine={isMine}
                      root={messagesViewport}
                      onVisible={acknowledgeVisibleMessage}
                    />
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
