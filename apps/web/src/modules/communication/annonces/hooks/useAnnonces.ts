import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { api, getApiError } from "../../../../lib/api";
import { notificationKeys } from "../../notifications/hooks/useNotifications";
import type {
  AnnonceGestion,
  AnnonceInput,
  AnnonceResultat,
  ClasseOption,
  GestionFilters,
  MesAnnoncesFilters,
  MonAnnonce,
  Paginated,
  SuiviFilters,
  SuiviResponse,
} from "../types/annonce.types";

const BASE_URL = "/api/communication/annonces";
const GESTION_URL = `${BASE_URL}/gestion`;

export const annonceKeys = {
  all: ["annonces"] as const,
  mine: (filters: MesAnnoncesFilters) =>
    [...annonceKeys.all, "mine", filters] as const,
  mineOne: (id: string) => [...annonceKeys.all, "mine", "one", id] as const,
  gestion: (filters: GestionFilters) =>
    [...annonceKeys.all, "gestion", filters] as const,
  suivi: (id: string, filters: SuiviFilters) =>
    [...annonceKeys.all, "suivi", id, filters] as const,
};

function notifierResultat(resultat: AnnonceResultat) {
  if (resultat.statut === "PUBLIEE") {
    toast.success(
      `Publiée : ${resultat.nombreDestinataires} destinataire(s) notifié(s)`,
    );
  } else if (resultat.statut === "PROGRAMMEE") {
    toast.success("Publication programmée");
  } else {
    toast.success("Brouillon enregistré");
  }
}

// --- Destinataires ----------------------------------------------------------

// --- Mes annonces (utilisateur) ---------------------------------------------
export function useMesAnnonces(filters: MesAnnoncesFilters = {}) {
  return useQuery<Paginated<MonAnnonce>>({
    queryKey: annonceKeys.mine(filters),
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const { data } = await api.get<Paginated<MonAnnonce>>(BASE_URL, {
        params: filters,
      });
      return data;
    },
  });
}

// --- Mon annonce (utilisateur) -----------------------------------------------
export function useMonAnnonce(id: string) {
  return useQuery<MonAnnonce>({
    queryKey: annonceKeys.mineOne(id),
    enabled: Boolean(id),
    retry: false,
    queryFn: async () => {
      const { data } = await api.get<MonAnnonce>(`${BASE_URL}/${id}`);
      return data;
    },
  });
}

// --- Marquer une annonce comme lue ------------------------------------------
export function useMarkAnnonceRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.patch<MonAnnonce>(`${BASE_URL}/${id}/read`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: annonceKeys.all });
      queryClient.invalidateQueries({ queryKey: notificationKeys.all }); // le badge de la cloche baisse
    },
  });
}

// --- Accuser réception d'une annonce ----------------------------------------
export function useAccuserAnnonce() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.patch<MonAnnonce>(`${BASE_URL}/${id}/accuse`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: annonceKeys.all });
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      toast.success("Réception confirmée");
    },
    onError: (error) =>
      toast.error(getApiError(error, "Impossible de confirmer la réception")),
  });
}

// --- Gestion (administrateurs) -----------------------------------------------

// --- Annonces en gestion (administrateurs) -----------------------------------
export function useAnnoncesGestion(filters: GestionFilters = {}) {
  return useQuery<Paginated<AnnonceGestion>>({
    queryKey: annonceKeys.gestion(filters),
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const { data } = await api.get<Paginated<AnnonceGestion>>(GESTION_URL, {
        params: filters,
      });
      return data;
    },
  });
}

// --- Suivi d'une annonce (administrateurs) -----------------------------------
export function useSuiviAnnonce(id: string, filters: SuiviFilters = {}) {
  return useQuery<SuiviResponse>({
    queryKey: annonceKeys.suivi(id, filters),
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const { data } = await api.get<SuiviResponse>(
        `${GESTION_URL}/${id}/suivi`,
        { params: filters },
      );
      return data;
    },
  });
}

// --- Options des classes (administrateurs) -----------------------------------------------
export function useClassesOptions(enabled: boolean) {
  return useQuery<ClasseOption[]>({
    queryKey: ["communication", "classes-options"],
    enabled,
    queryFn: async () => {
      const { data } = await api.get<ClasseOption[]>("/api/classes");
      return data;
    },
  });
}

// --- Création d'une annonce (administrateurs) ---------------------------------
export function useCreateAnnonce() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AnnonceInput) => {
      const { data } = await api.post<AnnonceResultat>(GESTION_URL, input);
      return data;
    },
    onSuccess: (resultat) => {
      queryClient.invalidateQueries({ queryKey: annonceKeys.all });
      notifierResultat(resultat);
    },
    onError: (error) =>
      toast.error(getApiError(error, "Impossible d'enregistrer l'annonce")),
  });
}

// --- Mise à jour d'une annonce (administrateurs) ---------------------------------
export function useUpdateAnnonce() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: AnnonceInput }) => {
      const { data } = await api.put<AnnonceResultat>(
        `${GESTION_URL}/${id}`,
        input,
      );
      return data;
    },
    onSuccess: (resultat) => {
      queryClient.invalidateQueries({ queryKey: annonceKeys.all });
      notifierResultat(resultat);
    },
    onError: (error) =>
      toast.error(getApiError(error, "Impossible de modifier l'annonce")),
  });
}

// --- Publication d'une annonce (administrateurs) ---------------------------------
export function usePublierAnnonce() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<AnnonceResultat>(
        `${GESTION_URL}/${id}/publier`,
      );
      return data;
    },
    onSuccess: (resultat) => {
      queryClient.invalidateQueries({ queryKey: annonceKeys.all });
      notifierResultat(resultat);
    },
    onError: (error) =>
      toast.error(getApiError(error, "Impossible de publier l'annonce")),
  });
}

// --- Archivage d'une annonce (administrateurs) ---------------------------------
export function useArchiverAnnonce() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<AnnonceResultat>(
        `${GESTION_URL}/${id}/archiver`,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: annonceKeys.all });
      toast.success("Annonce archivée");
    },
    onError: (error) =>
      toast.error(getApiError(error, "Impossible d'archiver l'annonce")),
  });
}

// --- Suppression d'une annonce (administrateurs) ---------------------------------
export function useDeleteAnnonce() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`${GESTION_URL}/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: annonceKeys.all });
      toast.success("Annonce supprimée");
    },
    onError: (error) =>
      toast.error(getApiError(error, "Impossible de supprimer l'annonce")),
  });
}
