import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCheck } from "lucide-react";

import {
  useAccuserAnnonce,
  useMarkAnnonceRead,
  useMonAnnonce,
} from "../hooks/useAnnonces";
import { formatDateTime, TYPE_LABELS } from "../utils/annonce.format";

export default function AnnonceDetailPage() {
  const { id = "" } = useParams();
  const { data: annonce, isLoading, isError } = useMonAnnonce(id);
  const { mutate: markRead } = useMarkAnnonceRead();
  const accuser = useAccuserAnnonce();
  const markedId = useRef<string | null>(null);

  useEffect(() => {
    if (annonce && !annonce.lu && markedId.current !== annonce.id) {
      markedId.current = annonce.id;
      markRead(annonce.id);
    }
  }, [annonce, markRead]);

  return (
    <div className="max-w-3xl">
      <Link to="/annonces" className="btn btn-ghost btn-sm gap-2 mb-4">
        <ArrowLeft size={16} />
        Retour aux annonces
      </Link>

      {isLoading && (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-md" />
        </div>
      )}

      {isError && (
        <div className="card bg-base-100 border border-base-200">
          <div className="card-body text-center text-sm text-base-content/60">
            Cette annonce n'est plus disponible (expirée ou archivée).
          </div>
        </div>
      )}

      {annonce && (
        <article className="card bg-base-100 shadow-sm border border-base-200">
          <div className="card-body">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-outline badge-sm">
                {TYPE_LABELS[annonce.type]}
              </span>
              {annonce.accuseRequis && !annonce.accuseLe && (
                <span className="badge badge-warning badge-sm">
                  Accusé de réception requis
                </span>
              )}
            </div>

            <h2 className="text-xl font-bold">{annonce.titre}</h2>
            <p className="text-xs text-base-content/50">
              {annonce.auteur.prenom} {annonce.auteur.nom} ·{" "}
              {formatDateTime(annonce.publieLe)}
              {annonce.expireLe &&
                ` · valable jusqu'au ${formatDateTime(annonce.expireLe)}`}
            </p>

            <p className="whitespace-pre-wrap text-sm leading-relaxed mt-4">
              {annonce.contenu}
            </p>

            {annonce.accuseRequis && (
              <div className="border-t border-base-200 mt-6 pt-4">
                {annonce.accuseLe ? (
                  <p className="flex items-center gap-2 text-sm text-success">
                    <CheckCheck size={18} />
                    Réception confirmée le {formatDateTime(annonce.accuseLe)}
                  </p>
                ) : (
                  <button
                    className="btn btn-primary btn-sm gap-2"
                    onClick={() => accuser.mutate(annonce.id)}
                    disabled={accuser.isPending}
                  >
                    <CheckCheck size={16} />
                    {accuser.isPending
                      ? "Confirmation..."
                      : "Confirmer la réception"}
                  </button>
                )}
              </div>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
