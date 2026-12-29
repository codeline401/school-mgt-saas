import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";

import { useSuiviAnnonce } from "../hooks/useAnnonces";
import type { AnnonceGestion } from "../types/annonce.types";
import { formatDateTime, ROLE_LABELS } from "../utils/annonce.format";
import PaginationBar from "./PaginationBar";

interface Props {
  annonce: AnnonceGestion;
  onClose: () => void;
}

type LuFilter = "all" | "unread";

export default function SuiviAnnonceModal({ annonce, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [lu, setLu] = useState<LuFilter>("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const { data, isLoading, isError, isPlaceholderData } = useSuiviAnnonce(
    annonce.id,
    { lu: lu === "unread" ? false : undefined, page, limit: 10 },
  );

  const resume = data?.resume;

  function changeLu(next: LuFilter) {
    setLu(next);
    setPage(1);
  }

  return (
    <dialog ref={dialogRef} className="modal" onClose={onClose}>
      <div className="modal-box max-w-3xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-lg">Suivi des lectures</h3>
            <p className="text-sm text-base-content/60 truncate">
              {annonce.titre}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle"
            onClick={onClose}
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        {resume && (
          <div className="stats stats-vertical sm:stats-horizontal border border-base-200 w-full mt-4">
            <div className="stat py-2">
              <div className="stat-title">Destinataires</div>
              <div className="stat-value text-2xl">{resume.destinataires}</div>
            </div>
            <div className="stat py-2">
              <div className="stat-title">Lus</div>
              <div className="stat-value text-2xl">{resume.lus}</div>
            </div>
            {annonce.accuseRequis && (
              <div className="stat py-2">
                <div className="stat-title">Accusés</div>
                <div className="stat-value text-2xl">{resume.accuses}</div>
              </div>
            )}
          </div>
        )}

        <div role="tablist" className="tabs tabs-boxed w-fit mt-4">
          <button
            role="tab"
            className={`tab ${lu === "all" ? "tab-active" : ""}`}
            onClick={() => changeLu("all")}
          >
            Tous
          </button>
          <button
            role="tab"
            className={`tab ${lu === "unread" ? "tab-active" : ""}`}
            onClick={() => changeLu("unread")}
          >
            Non lus
          </button>
        </div>

        {isLoading && (
          <div className="flex justify-center py-8">
            <span className="loading loading-spinner loading-md" />
          </div>
        )}

        {isError && (
          <p className="text-center text-sm text-error py-6">
            Impossible de charger le suivi.
          </p>
        )}

        {data && (
          <div className="overflow-x-auto mt-3">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Destinataire</th>
                  <th>Rôle</th>
                  <th>Lu le</th>
                  {annonce.accuseRequis && <th>Accusé</th>}
                </tr>
              </thead>
              <tbody>
                {data.data.length === 0 && (
                  <tr>
                    <td
                      colSpan={annonce.accuseRequis ? 4 : 3}
                      className="text-center text-base-content/40 py-6"
                    >
                      Aucun destinataire
                    </td>
                  </tr>
                )}
                {data.data.map((row) => (
                  <tr key={row.id}>
                    <td>
                      {row.user.prenom} {row.user.nom}
                    </td>
                    <td>{ROLE_LABELS[row.user.role] ?? row.user.role}</td>
                    <td>
                      {row.luAt ? (
                        formatDateTime(row.luAt)
                      ) : (
                        <span className="badge badge-warning badge-sm">
                          Non lu
                        </span>
                      )}
                    </td>
                    {annonce.accuseRequis && (
                      <td>
                        {row.accuseLe ? (
                          <span className="flex items-center gap-1 text-success">
                            <Check size={14} />
                            {formatDateTime(row.accuseLe)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <PaginationBar
          page={page}
          totalPages={data?.pagination.totalPages ?? 1}
          loading={isPlaceholderData}
          onChange={setPage}
        />
      </div>

      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>Fermer</button>
      </form>
    </dialog>
  );
}
