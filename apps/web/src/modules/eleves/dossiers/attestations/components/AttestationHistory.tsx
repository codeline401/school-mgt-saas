import { Download } from "lucide-react";
import type { Attestation } from "../hooks/useAttestation";

type Props = {
  attestations?: Attestation[];
  loading: boolean;
  error: boolean;
  downloading: boolean;
  onDownload: (attestationId: string) => void;
};

export function AttestationHistory({
  attestations,
  loading,
  error,
  downloading,
  onDownload,
}: Props) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">Historique des attestations</h3>

      {loading && (
        <div className="flex justify-center py-6" aria-busy="true">
          <span className="loading loading-spinner" />
        </div>
      )}

      {error && (
        <p role="alert" className="text-error">
          Impossible de charger les attestations.
        </p>
      )}

      {!loading && !error && attestations?.length === 0 && (
        <p className="text-sm text-base-content/60">
          Aucune attestation générée pour cet élève.
        </p>
      )}

      {!!attestations?.length && (
        <div className="overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>Numéro</th>
                <th>Année scolaire</th>
                <th>Période</th>
                <th>Date</th>
                <th className="text-right">PDF</th>
              </tr>
            </thead>
            <tbody>
              {attestations.map((attestation) => (
                <tr key={attestation.id}>
                  <td>{attestation.numero}</td>
                  <td>{attestation.anneeScolaire}</td>
                  <td>{attestation.periode || "—"}</td>
                  <td>
                    {new Date(attestation.createdAt).toLocaleDateString(
                      "fr-FR",
                    )}
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      title="Télécharger l’attestation"
                      aria-label={`Télécharger l’attestation ${attestation.numero}`}
                      disabled={downloading}
                      onClick={() => onDownload(attestation.id)}
                    >
                      <Download size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
