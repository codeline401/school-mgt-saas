import { useState } from "react";
import { Archive, Eye, Megaphone, Pencil, Send, Trash2 } from "lucide-react";

import {
  useAnnoncesGestion,
  useArchiverAnnonce,
  useDeleteAnnonce,
  usePublierAnnonce,
} from "../hooks/useAnnonces";
import type {
  AnnonceGestion,
  StatutAnnonce,
  TypeAnnonce,
} from "../types/annonce.types";
import {
  describeCible,
  describeDates,
  STATUT_BADGE,
  STATUT_LABELS,
} from "../utils/annonce.format";
import PaginationBar from "./PaginationBar";
import SuiviAnnonceModal from "./SuiviAnnonceModal";

const PAGE_SIZE = 10;

interface Props {
  type: TypeAnnonce;
  statuts: StatutAnnonce[]; // Statuts proposés ; le premier est sélectionné par défaut
  accuseRequis?: boolean;
  emptyLabel: string;
  onEdit: (annonce: AnnonceGestion) => void;
}

export default function AnnoncesGestionList({
  type,
  statuts,
  accuseRequis,
  emptyLabel,
  onEdit,
}: Props) {
  const [statut, setStatut] = useState<StatutAnnonce>(statuts[0] ?? "PUBLIEE");
  const [page, setPage] = useState(1);
  const [suivi, setSuivi] = useState<AnnonceGestion | null>(null);

  const { data, isLoading, isError, isPlaceholderData } = useAnnoncesGestion({
    type,
    statut,
    accuseRequis,
    page,
    limit: PAGE_SIZE,
  });

  const publier = usePublierAnnonce();
  const archiver = useArchiverAnnonce();
  const remove = useDeleteAnnonce();
  const busy = publier.isPending || archiver.isPending || remove.isPending;

  const annonces = data?.data ?? [];

  function changeStatut(next: StatutAnnonce) {
    setStatut(next);
    setPage(1);
  }

  function handlePublier(annonce: AnnonceGestion) {
    if (
      window.confirm(
        `Publier « ${annonce.titre} » ? Les destinataires seront notifiés.`,
      )
    ) {
      publier.mutate(annonce.id);
    }
  }

  function handleArchiver(annonce: AnnonceGestion) {
    if (window.confirm(`Archiver « ${annonce.titre} » ?`)) {
      archiver.mutate(annonce.id);
    }
  }

  function handleDelete(annonce: AnnonceGestion) {
    if (window.confirm(`Supprimer définitivement « ${annonce.titre} » ?`)) {
      remove.mutate(annonce.id);
    }
  }

  return (
    <div>
      {statuts.length > 1 && (
        <div role="tablist" className="tabs tabs-boxed w-fit mb-4">
          {statuts.map((value) => (
            <button
              key={value}
              role="tab"
              className={`tab ${statut === value ? "tab-active" : ""}`}
              onClick={() => changeStatut(value)}
            >
              {STATUT_LABELS[value]}
            </button>
          ))}
        </div>
      )}

      {isLoading && (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-md" />
        </div>
      )}

      {isError && (
        <p className="text-center text-sm text-error py-8">
          Impossible de charger les annonces.
        </p>
      )}

      {!isLoading && !isError && annonces.length === 0 && (
        <div className="card bg-base-100 border border-base-200">
          <div className="card-body items-center text-center text-base-content/40 py-12">
            <Megaphone size={40} />
            <p className="text-sm">{emptyLabel}</p>
          </div>
        </div>
      )}

      <ul className="space-y-3">
        {annonces.map((annonce) => {
          const modifiable =
            annonce.statut === "BROUILLON" || annonce.statut === "PROGRAMMEE";
          const diffusee =
            annonce.statut === "PUBLIEE" || annonce.statut === "ARCHIVEE";
          const expiree =
            annonce.statut === "PUBLIEE" &&
            annonce.expireLe !== null &&
            new Date(annonce.expireLe) < new Date();

          return (
            <li
              key={annonce.id}
              className="card bg-base-100 border border-base-200 shadow-sm"
            >
              <div className="card-body p-4 gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{annonce.titre}</h3>
                    <p className="text-xs text-base-content/50 mt-0.5">
                      {describeDates(annonce)} · {describeCible(annonce)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <span
                      className={`badge badge-sm ${STATUT_BADGE[annonce.statut]}`}
                    >
                      {STATUT_LABELS[annonce.statut]}
                    </span>
                    {expiree && (
                      <span className="badge badge-ghost badge-sm">
                        Expirée
                      </span>
                    )}
                    {annonce.accuseRequis && (
                      <span className="badge badge-warning badge-sm">
                        Accusé requis
                      </span>
                    )}
                  </div>
                </div>

                {diffusee && annonce.stats.destinataires > 0 && (
                  <div>
                    <progress
                      className="progress progress-primary w-full"
                      value={annonce.stats.lus}
                      max={annonce.stats.destinataires}
                    />
                    <p className="text-xs text-base-content/50 mt-1">
                      {annonce.stats.lus} / {annonce.stats.destinataires} lus
                      {annonce.accuseRequis &&
                        ` · ${annonce.stats.accuses} accusé(s)`}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {diffusee && (
                    <button
                      className="btn btn-outline btn-xs gap-1"
                      onClick={() => setSuivi(annonce)}
                    >
                      <Eye size={14} />
                      Suivi
                    </button>
                  )}
                  {modifiable && (
                    <button
                      className="btn btn-outline btn-xs gap-1"
                      onClick={() => onEdit(annonce)}
                      disabled={busy}
                    >
                      <Pencil size={14} />
                      Modifier
                    </button>
                  )}
                  {annonce.statut === "BROUILLON" && (
                    <button
                      className="btn btn-primary btn-xs gap-1"
                      onClick={() => handlePublier(annonce)}
                      disabled={busy}
                    >
                      <Send size={14} />
                      Publier
                    </button>
                  )}
                  {(annonce.statut === "PROGRAMMEE" ||
                    annonce.statut === "PUBLIEE") && (
                    <button
                      className="btn btn-outline btn-xs gap-1"
                      onClick={() => handleArchiver(annonce)}
                      disabled={busy}
                    >
                      <Archive size={14} />
                      Archiver
                    </button>
                  )}
                  {modifiable && (
                    <button
                      className="btn btn-ghost btn-xs gap-1 text-error"
                      onClick={() => handleDelete(annonce)}
                      disabled={busy}
                    >
                      <Trash2 size={14} />
                      Supprimer
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <PaginationBar
        page={page}
        totalPages={data?.pagination.totalPages ?? 1}
        loading={isPlaceholderData}
        onChange={setPage}
      />

      {suivi && (
        <SuiviAnnonceModal annonce={suivi} onClose={() => setSuivi(null)} />
      )}
    </div>
  );
}
