import { useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Megaphone } from "lucide-react";

import { useMesAnnonces } from "../hooks/useAnnonces";
import type { TypeAnnonce } from "../types/annonce.types";
import { formatDateTime, TYPE_LABELS } from "../utils/annonce.format";
import PaginationBar from "./PaginationBar";

const PAGE_SIZE = 10;

type LuFilter = "all" | "unread";
type TypeFilter = "all" | TypeAnnonce;

export default function MesAnnoncesList() {
  const [lu, setLu] = useState<LuFilter>("all");
  const [type, setType] = useState<TypeFilter>("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, isPlaceholderData } = useMesAnnonces({
    lu: lu === "unread" ? false : undefined,
    type: type === "all" ? undefined : type,
    page,
    limit: PAGE_SIZE,
  });

  const annonces = data?.data ?? [];

  function changeLu(next: LuFilter) {
    setLu(next);
    setPage(1);
  }

  function changeType(next: TypeFilter) {
    setType(next);
    setPage(1);
  }

  return (
    <div className="card bg-base-100 shadow-sm border border-base-200">
      <div className="card-body">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div role="tablist" className="tabs tabs-boxed">
            <button
              role="tab"
              className={`tab ${lu === "all" ? "tab-active" : ""}`}
              onClick={() => changeLu("all")}
            >
              Toutes
            </button>
            <button
              role="tab"
              className={`tab ${lu === "unread" ? "tab-active" : ""}`}
              onClick={() => changeLu("unread")}
            >
              Non lues
            </button>
          </div>

          <select
            className="select select-bordered select-sm"
            value={type}
            onChange={(event) => changeType(event.target.value as TypeFilter)}
            aria-label="Filtrer par type"
          >
            <option value="all">Tous les types</option>
            <option value="ANNONCE">Annonces</option>
            <option value="CIRCULAIRE">Circulaires</option>
          </select>
        </div>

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
          <div className="text-center py-12 text-base-content/40">
            <Megaphone size={40} className="mx-auto mb-3" />
            <p className="text-sm">Aucune annonce</p>
          </div>
        )}

        <ul className="divide-y divide-base-200">
          {annonces.map((annonce) => {
            const Icon = annonce.type === "CIRCULAIRE" ? FileText : Megaphone;

            return (
              <li key={annonce.id}>
                <Link
                  to={`/annonces/${annonce.id}`}
                  className={`flex items-start gap-3 py-3 px-2 rounded-lg hover:bg-base-200 transition-colors ${!annonce.lu ? "bg-primary/5" : ""}`}
                >
                  <Icon size={20} className="mt-0.5 shrink-0 text-primary" />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-sm ${!annonce.lu ? "font-semibold" : ""}`}
                      >
                        {annonce.titre}
                      </p>
                      <span className="badge badge-outline badge-xs">
                        {TYPE_LABELS[annonce.type]}
                      </span>
                      {!annonce.lu && (
                        <span className="badge badge-primary badge-xs">
                          Nouveau
                        </span>
                      )}
                      {annonce.accuseRequis && !annonce.accuseLe && (
                        <span className="badge badge-warning badge-xs">
                          Accusé requis
                        </span>
                      )}
                      {annonce.accuseLe && (
                        <span className="badge badge-success badge-xs">
                          Réception confirmée
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-base-content/60 line-clamp-2 mt-0.5">
                      {annonce.contenu}
                    </p>
                    <p className="text-xs text-base-content/40 mt-1">
                      {annonce.auteur.prenom} {annonce.auteur.nom} ·{" "}
                      {formatDateTime(annonce.publieLe)}
                    </p>
                  </div>
                </Link>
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
      </div>
    </div>
  );
}
