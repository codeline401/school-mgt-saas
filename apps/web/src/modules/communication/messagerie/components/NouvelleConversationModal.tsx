import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, X } from "lucide-react";

import { useAuthStore } from "../../../../store/authStore";
import { useContacts, useCreateConversation } from "../hooks/useMessagerie";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (conversationId: string) => void;
}

export default function NouvelleConversationModal({
  open,
  onClose,
  onCreated,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const user = useAuthStore((state) => state.user);
  const contacts = useContacts();
  const createConversation = useCreateConversation();

  const [destinataireId, setDestinataireId] = useState("");
  const [sujet, setSujet] = useState("");
  const [contenu, setContenu] = useState("");
  const [clientRequestId, setClientRequestId] = useState("");

  const canWrite =
    user?.role === "PARENT" ||
    user?.role === "USER" ||
    user?.role === "ADMIN" ||
    user?.role === "PROF";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (!destinataireId || !sujet.trim() || !contenu.trim()) return;

    const requestId = clientRequestId || crypto.randomUUID();
    if (!clientRequestId) setClientRequestId(requestId);

    createConversation.mutate(
      {
        destinataireId,
        sujet: sujet.trim(),
        contenu: contenu.trim(),
        clientRequestId: requestId,
      },
      {
        onSuccess: (conversation) => {
          setDestinataireId("");
          setSujet("");
          setContenu("");
          setClientRequestId("");
          onCreated(conversation.id);
          onClose();
        },
      },
    );
  };

  return (
    <dialog ref={dialogRef} className="modal">
      <div className="modal-box max-w-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg">Nouvelle conversation</h3>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        {!canWrite ? (
          <p className="py-6 text-sm text-base-content/60">
            Vous ne pouvez pas créer une nouvelle conversation.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <fieldset>
              <legend className="label-text mb-2">Destinataire</legend>
              <select
                className="select select-bordered w-full"
                value={destinataireId}
                onChange={(event) => setDestinataireId(event.target.value)}
              >
                <option value="">Sélectionner un destinataire</option>
                {contacts.data?.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.prenom} {contact.nom} - {contact.role}
                  </option>
                ))}
              </select>
            </fieldset>

            <fieldset>
              <legend className="label-text mb-2">Sujet</legend>
              <input
                className="input input-bordered w-full"
                value={sujet}
                maxLength={150}
                onChange={(event) => setSujet(event.target.value)}
                placeholder="Objet de la conversation"
              />
            </fieldset>

            <fieldset>
              <legend className="label-text mb-2">Message</legend>
              <textarea
                className="textarea textarea-bordered min-h-28 w-full"
                value={contenu}
                maxLength={5000}
                onChange={(event) => setContenu(event.target.value)}
                placeholder="Écrire votre message..."
              />
            </fieldset>

            <div className="modal-action mt-6">
              <button type="button" className="btn" onClick={onClose}>
                Annuler
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={
                  createConversation.isPending ||
                  !destinataireId ||
                  !sujet.trim() ||
                  !contenu.trim()
                }
              >
                <Send size={16} />
                {createConversation.isPending ? "Envoi..." : "Envoyer"}
              </button>
            </div>
          </form>
        )}
      </div>

      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>Fermer</button>
      </form>
    </dialog>
  );
}
