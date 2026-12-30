export type TypeAnnonce = "ANNONCE" | "CIRCULAIRE";

export interface MonAnnonce {
  id: string;
  type: TypeAnnonce;
  titre: string;
  contenu: string;
  accuseRequis: boolean;
  publieLe: string | null;
  expireLe: string | null;
  auteur: { nom: string; prenom: string };
  lu: boolean;
  luAt: string | null;
  accuseLe: string | null;
}

export interface AnnoncesResponse {
  data: MonAnnonce[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AnnonceFilters {
  page: number;
  limit: number;
  lu?: boolean;
  type?: TypeAnnonce;
}
