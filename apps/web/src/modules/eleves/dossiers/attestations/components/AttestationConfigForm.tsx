import type { FormEvent } from "react";
import { Save } from "lucide-react";
import type { AttestationConfig } from "../hooks/useAttestation";

type BooleanConfigKey =
  | "classeAffiche"
  | "dateNaissance"
  | "lieuNaissance"
  | "matricule"
  | "periodeAffiche"
  | "mentionSignature"
  | "mentionDirecteur";

const OPTIONS: { key: BooleanConfigKey; label: string }[] = [
  { key: "classeAffiche", label: "Afficher la classe" },
  { key: "dateNaissance", label: "Afficher la date de naissance" },
  { key: "lieuNaissance", label: "Afficher le lieu de naissance" },
  { key: "matricule", label: "Afficher le matricule" },
  { key: "periodeAffiche", label: "Afficher la période" },
  { key: "mentionSignature", label: "Afficher la zone de signature" },
  { key: "mentionDirecteur", label: "Afficher la mention du directeur" },
];

type Props = {
  config: AttestationConfig;
  loading: boolean;
  saving: boolean;
  loadError: boolean;
  onChange: <K extends keyof AttestationConfig>(
    key: K,
    value: AttestationConfig[K],
  ) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function AttestationConfigForm({
  config,
  loading,
  saving,
  loadError,
  onChange,
  onSubmit,
}: Props) {
  return (
    <section className="space-y-4 rounded border border-base-300 p-4">
      <div>
        <h3 className="font-semibold">Configuration</h3>
        <p className="text-sm text-base-content/60">
          Personnalisez le contenu et la mise en page du PDF.
        </p>
      </div>

      {loadError && (
        <p role="alert" className="text-sm text-error">
          Impossible de charger la configuration.
        </p>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <fieldset
          disabled={loading || saving || loadError}
          className="space-y-4"
        >
          <label className="form-control">
            <span className="label-text mb-1">Titre</span>
            <input
              className="input input-bordered"
              value={config.titre}
              onChange={(event) => onChange("titre", event.target.value)}
              minLength={2}
              maxLength={150}
              required
            />
          </label>

          <label className="form-control">
            <span className="label-text mb-1">Introduction</span>
            <textarea
              className="textarea textarea-bordered"
              value={config.introduction}
              onChange={(event) => onChange("introduction", event.target.value)}
              minLength={10}
              maxLength={4000}
              rows={3}
              required
            />
          </label>

          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {OPTIONS.map(({ key, label }) => (
              <label
                key={key}
                className="label cursor-pointer justify-start gap-3"
              >
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={config[key]}
                  onChange={(event) => onChange(key, event.target.checked)}
                />
                <span className="label-text">{label}</span>
              </label>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="form-control">
              <span className="label-text mb-1">Format PDF</span>
              <select
                className="select select-bordered"
                value={config.formatPDF}
                onChange={(event) =>
                  onChange(
                    "formatPDF",
                    event.target.value as AttestationConfig["formatPDF"],
                  )
                }
              >
                <option value="A4">A4</option>
                <option value="A5">A5</option>
                <option value="LETTER">Letter</option>
              </select>
            </label>

            <label className="form-control">
              <span className="label-text mb-1">Orientation</span>
              <select
                className="select select-bordered"
                value={config.orientationPDF}
                onChange={(event) =>
                  onChange(
                    "orientationPDF",
                    event.target.value as AttestationConfig["orientationPDF"],
                  )
                }
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Paysage</option>
              </select>
            </label>
          </div>

          <label className="form-control">
            <span className="label-text mb-1">Pied de page</span>
            <textarea
              className="textarea textarea-bordered"
              value={config.piedPage ?? ""}
              onChange={(event) =>
                onChange("piedPage", event.target.value || null)
              }
              maxLength={2000}
              rows={2}
            />
          </label>
        </fieldset>

        <button
          type="submit"
          className="btn btn-outline btn-sm"
          disabled={loading || saving || loadError}
        >
          {saving ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            <Save size={16} />
          )}
          Enregistrer
        </button>
      </form>
    </section>
  );
}
