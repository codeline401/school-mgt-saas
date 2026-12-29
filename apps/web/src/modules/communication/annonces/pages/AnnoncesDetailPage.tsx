import { useCallback, useEffect, useRef } from "react";
import axios from "axios";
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
  const { data: annonce, isLoading, isError, error, refetch } = useMonAnnonce(id);
  const { mutate: markRead, isError: readError, variables: readId, isPending: reading } =
    useMarkAnnonceRead();
  const accuser = useAccuserAnnonce();
  const markedId = useRef<string | null>(null);

  const markAsRead = useCallback((annonceId: string) => {
    if (markedId.current === annonceId) return;
    markedId.current = annonceId;
    markRead(annonceId, {
      onError: () => {
        if (markedId.current === annonceId) markedId.current = null;
      },
    });
  }, [markRead]);

  useEffect(() => {
    if (annonce && !annonce.lu && !(readError && readId === annonce.id)) {
      markAsRead(annonce.id);
    }
  }, [annonce, markAsRead, readError, readId]);

  const notFound = axios.isAxiosError(error) && error.response?.status === 404;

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
            {notFound ? (
              "Cette annonce n'est plus disponible (expirée ou archivée)."
            ) : (
              <>
                <p>Impossible de charger l'annonce.</p>
                <button className="btn btn-outline btn-sm mt-3" onClick={() => void refetch()}>
                  Réessayer
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {annonce && (
        <article className="card bg-base-100 shadow-sm border border-base-200">
          <div className="card-body">
            {readError && readId === annonce.id && !annonce.lu && (
              <div role="alert" className="text-sm text-error">
                Impossible de marquer cette annonce comme lue.{" "}
                <button
                  type="button"
                  className="underline"
                  disabled={reading}
                  onClick={() => markAsRead(annonce.id)}
                >
                  Réessayer
                </button>
              </div>
            )}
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
