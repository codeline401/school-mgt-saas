import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { FicheEleveComplete } from "@school-mgt/types";
import { StudentSearchSelect } from "../../../informations/emergencyContact/components/StudentSearchSelect";
import { useAuthStore } from "../../../../../store/authStore";
import { AttestationConfigForm } from "./AttestationConfigForm";
import { AttestationGenerationForm } from "./AttestationGenerationForm";
import { AttestationHistory } from "./AttestationHistory";
import {
  useAttestationConfig,
  useAttestations,
  useDownloadAttestation,
  useGenerateAttestation,
  useUpdateAttestationConfig,
  type AttestationConfig,
} from "../hooks/useAttestation";

type Props = {
  initialEleveId?: string;
};

const DEFAULT_CONFIG: AttestationConfig = {
  titre: "CERTIFICAT DE SCOLARITÉ",
  introduction:
    "Le directeur soussigné certifie que l'élève mentionné ci-dessous est régulièrement inscrit dans notre établissement.",
  classeAffiche: true,
  dateNaissance: true,
  lieuNaissance: true,
  matricule: true,
  periodeAffiche: true,
  mentionSignature: true,
  mentionDirecteur: true,
  piedPage: null,
  formatPDF: "A4",
  orientationPDF: "portrait",
};

function anneeScolaireActuelle() {
  const date = new Date();
  const anneeDebut =
    date.getMonth() >= 8 ? date.getFullYear() : date.getFullYear() - 1;

  return `${anneeDebut}-${anneeDebut + 1}`;
}

export function AttestationsSection({ initialEleveId }: Props) {
  const user = useAuthStore((state) => state.user);
  const peutGerer = user?.role === "ADMIN" || user?.role === "SUDO_ADMIN";

  const [eleve, setEleve] = useState<FicheEleveComplete | null>(null);
  const [eleveIdInitial, setEleveIdInitial] = useState(initialEleveId);
  const [anneeScolaire, setAnneeScolaire] = useState(anneeScolaireActuelle());
  const [periode, setPeriode] = useState("");
  const [titrePersonnalise, setTitrePersonnalise] = useState("");
  const [noteExplicative, setNoteExplicative] = useState("");
  const [configEditee, setConfigEditee] =
    useState<AttestationConfig | null>(null);

  const eleveId = eleve?.id ?? eleveIdInitial;
  const configQuery = useAttestationConfig();
  const attestationsQuery = useAttestations(eleveId);
  const updateConfig = useUpdateAttestationConfig();
  const generate = useGenerateAttestation();
  const download = useDownloadAttestation();

  const orientationPDF: AttestationConfig["orientationPDF"] =
    configQuery.data &&
    ["landscape", "paysage"].includes(
      String(configQuery.data.orientationPDF).toLowerCase(),
    )
      ? "landscape"
      : "portrait";
  const configurationChargee: AttestationConfig = configQuery.data
    ? {
        ...DEFAULT_CONFIG,
        ...configQuery.data,
        orientationPDF,
      }
    : DEFAULT_CONFIG;
  const config = configEditee ?? configurationChargee;

  function modifierConfig<K extends keyof AttestationConfig>(
    cle: K,
    valeur: AttestationConfig[K],
  ) {
    setConfigEditee((actuelle) => ({
      ...(actuelle ?? configurationChargee),
      [cle]: valeur,
    }));
  }

  function generer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!eleveId) return;

    generate.mutate({
      eleveId,
      input: {
        anneeScolaire,
        periode: periode.trim() || null,
        titrePersonnalise: titrePersonnalise.trim() || null,
        noteExplicative: noteExplicative.trim() || null,
      },
    });
  }

  if (!peutGerer) {
    return (
      <p role="alert" className="alert alert-warning">
        Cette section est réservée aux administrateurs.
      </p>
    );
  }

  return (
    <section className="space-y-5">
      <header className="flex items-center gap-3">
        <ShieldCheck className="text-primary" size={22} />
        <div>
          <h2 className="text-lg font-bold">Attestations de scolarité</h2>
          <p className="text-sm text-base-content/60">
            Génération et historique des attestations de l’élève.
          </p>
        </div>
      </header>

      <StudentSearchSelect
        selectedStudentId={eleveId}
        onSelect={(selection: FicheEleveComplete) => {
          setEleve(selection);
          setEleveIdInitial(undefined);
        }}
      />

      {!eleveId && (
        <p className="rounded border border-dashed border-base-300 p-6 text-center text-base-content/60">
          Sélectionnez un élève pour consulter ou générer ses attestations.
        </p>
      )}

      {eleveId && (
        <div className="grid gap-5 xl:grid-cols-2">
          <AttestationGenerationForm
            anneeScolaire={anneeScolaire}
            periode={periode}
            titrePersonnalise={titrePersonnalise}
            noteExplicative={noteExplicative}
            titreDefaut={config.titre}
            periodeAffichee={config.periodeAffiche}
            pending={generate.isPending}
            onAnneeScolaireChange={setAnneeScolaire}
            onPeriodeChange={setPeriode}
            onTitreChange={setTitrePersonnalise}
            onNoteChange={setNoteExplicative}
            onSubmit={generer}
          />

          <AttestationConfigForm
            config={config}
            loading={configQuery.isLoading}
            saving={updateConfig.isPending}
            loadError={configQuery.isError}
            onChange={modifierConfig}
            onSubmit={(event) => {
              event.preventDefault();
              updateConfig.mutate(config);
            }}
          />

          <div className="xl:col-span-2">
            <AttestationHistory
              attestations={attestationsQuery.data}
              loading={attestationsQuery.isLoading}
              error={attestationsQuery.isError}
              downloading={download.isPending}
              onDownload={(attestationId) => download.mutate(attestationId)}
            />
          </div>
        </div>
      )}
    </section>
  );
}
