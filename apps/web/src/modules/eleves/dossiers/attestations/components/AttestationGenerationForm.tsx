import type { FormEvent } from "react";
import { FileBadge } from "lucide-react";

type Props = {
  anneeScolaire: string;
  periode: string;
  titrePersonnalise: string;
  noteExplicative: string;
  titreDefaut: string;
  periodeAffichee: boolean;
  pending: boolean;
  onAnneeScolaireChange: (value: string) => void;
  onPeriodeChange: (value: string) => void;
  onTitreChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function AttestationGenerationForm({
  anneeScolaire,
  periode,
  titrePersonnalise,
  noteExplicative,
  titreDefaut,
  periodeAffichee,
  pending,
  onAnneeScolaireChange,
  onPeriodeChange,
  onTitreChange,
  onNoteChange,
  onSubmit,
}: Props) {
  return (
    <section className="space-y-4 rounded border border-base-300 p-4">
      <h3 className="font-semibold">Générer une attestation</h3>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="form-control">
            <span className="label-text mb-1">Année scolaire</span>
            <input
              className="input input-bordered"
              value={anneeScolaire}
              onChange={(event) => onAnneeScolaireChange(event.target.value)}
              pattern="\d{4}-\d{4}"
              placeholder="2026-2027"
              required
            />
          </label>

          {periodeAffichee && (
            <label className="form-control">
              <span className="label-text mb-1">Période</span>
              <input
                className="input input-bordered"
                value={periode}
                onChange={(event) => onPeriodeChange(event.target.value)}
                maxLength={100}
                placeholder="Trimestre 1"
              />
            </label>
          )}

          <label className="form-control sm:col-span-2">
            <span className="label-text mb-1">Titre personnalisé</span>
            <input
              className="input input-bordered"
              value={titrePersonnalise}
              onChange={(event) => onTitreChange(event.target.value)}
              maxLength={150}
              placeholder={titreDefaut}
            />
          </label>

          <label className="form-control sm:col-span-2">
            <span className="label-text mb-1">Note explicative</span>
            <textarea
              className="textarea textarea-bordered"
              value={noteExplicative}
              onChange={(event) => onNoteChange(event.target.value)}
              maxLength={2000}
              rows={3}
            />
          </label>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={pending}
        >
          {pending ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            <FileBadge size={16} />
          )}
          Générer le PDF
        </button>
      </form>
    </section>
  );
}
