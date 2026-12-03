import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, getApiError } from "../../../../../lib/api";

const BASE_URL = "/api/eleves/dossiers/attestations";

export type AttestationConfig = {
  titre: string;
  introduction: string;
  classeAffiche: boolean;
  dateNaissance: boolean;
  lieuNaissance: boolean;
  matricule: boolean;
  periodeAffiche: boolean;
  mentionSignature: boolean;
  mentionDirecteur: boolean;
  piedPage: string | null;
  formatPDF: "A4" | "A5" | "LETTER";
  orientationPDF: "portrait" | "landscape";
};

export type Attestation = {
  id: string;
  numero: string;
  type: string;
  anneeScolaire: string;
  periode: string | null;
  pdfNom: string;
  createdAt: string;
  createdBy: {
    id: string;
    nom: string;
    prenom: string;
  };
};

export type GenerateAttestationInput = {
  anneeScolaire: string;
  periode?: string | null;
  titrePersonnalise?: string | null;
  noteExplicative?: string | null;
};

export const attestationKeys = {
  config: ["attestation-config"] as const,
  list: (eleveId?: string) => ["attestations", eleveId ?? ""] as const,
};

async function getAttestationApiError(error: unknown, fallback: string) {
  const response =
    error && typeof error === "object" && "response" in error
      ? (error as { response?: { data?: unknown } }).response
      : undefined;
  const data = response?.data;

  if (typeof Blob === "undefined" || !(data instanceof Blob)) {
    return getApiError(error, fallback);
  }

  const text = await data.text();
  let parsedData: unknown = text;

  try {
    parsedData = JSON.parse(text);
  } catch {
    // Keep non-JSON server responses readable in the error toast.
  }

  return getApiError(
    { isAxiosError: true, response: { data: parsedData } },
    fallback,
  );
}

function telechargerBlob(blob: Blob, nomFichier: string) {
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");

  lien.href = url;
  lien.download = nomFichier;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function useAttestationConfig() {
  return useQuery({
    queryKey: attestationKeys.config,
    queryFn: async () => {
      const { data } = await api.get<AttestationConfig>(`${BASE_URL}/config`);
      return data;
    },
  });
}

export function useUpdateAttestationConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (config: AttestationConfig) => {
      const { data } = await api.put<AttestationConfig>(
        `${BASE_URL}/config`,
        config,
      );
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: attestationKeys.config,
      });
      toast.success("Configuration enregistrée.");
    },
    onError: (error) =>
      toast.error(
        getApiError(error, "Impossible d’enregistrer la configuration."),
      ),
  });
}

export function useAttestations(eleveId?: string) {
  return useQuery({
    queryKey: attestationKeys.list(eleveId),
    queryFn: async () => {
      const { data } = await api.get<Attestation[]>(
        `${BASE_URL}/eleve/${eleveId}`,
      );
      return data;
    },
    enabled: Boolean(eleveId),
  });
}

export function useGenerateAttestation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      eleveId,
      input,
    }: {
      eleveId: string;
      input: GenerateAttestationInput;
    }) => {
      const { data } = await api.post<Blob>(
        `${BASE_URL}/eleve/${eleveId}/generate`,
        input,
        { responseType: "blob", timeout: 60_000 },
      );

      telechargerBlob(data, `attestation-scolarite-${input.anneeScolaire}.pdf`);
    },
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({
        queryKey: attestationKeys.list(variables.eleveId),
      });
      toast.success("Attestation générée.");
    },
    onError: async (error) =>
      toast.error(
        await getAttestationApiError(
          error,
          "Impossible de générer l’attestation.",
        ),
      ),
  });
}

export function useDownloadAttestation() {
  return useMutation({
    mutationFn: async (attestationId: string) => {
      const { data } = await api.get<Blob>(
        `${BASE_URL}/${attestationId}/download`,
        { responseType: "blob" },
      );

      telechargerBlob(data, `attestation-${attestationId}.pdf`);
    },
    onError: async (error) =>
      toast.error(
        await getAttestationApiError(
          error,
          "Impossible de télécharger le PDF.",
        ),
      ),
  });
}
