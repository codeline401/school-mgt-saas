export type TypeAnnonce = "ANNONCE" | "CIRCULAIRE";
export type StatutAnnonce = "BROUILLON" | "PROGRAMMEE" | "PUBLIEE" | "ARCHIVEE";
export type CibleAnnonce = "ECOLE" | "ROLES" | "CLASSES";
export type RoleDestinataire = "ADMIN" | "USER" | "PROF" | "ELEVE" | "PARENT";

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: Pagination;
}

export interface AnnonceStats {
  destinataires: number;
  lus: number;
  accuses: number;
}

// Annonce reçue par l'utilisateur connecté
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

// Annonce vue par un administrateur
export interface AnnonceGestion {
  id: string;
  schoolId: string;
  createdById: string;
  type: TypeAnnonce;
  titre: string;
  contenu: string;
  statut: StatutAnnonce;
  cible: CibleAnnonce;
  roles: RoleDestinataire[];
  classeIds: string[];
  accuseRequis: boolean;
  publieLe: string | null;
  expireLe: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: { id: string; nom: string; prenom: string };
  stats: AnnonceStats;
}

export interface AnnonceInput {
  type: TypeAnnonce;
  titre: string;
  contenu: string;
  cible: CibleAnnonce;
  roles: RoleDestinataire[];
  classeIds: string[];
  accuseRequis: boolean;
  publieLe: string | null;
  expireLe: string | null;
  publier: boolean; // false : enregistre un brouillon
}

export interface AnnonceResultat {
  id: string;
  statut: StatutAnnonce;
  nombreDestinataires: number;
}

export interface SuiviDestinataire {
  id: string;
  luAt: string | null;
  accuseLe: string | null;
  user: { id: string; nom: string; prenom: string; role: string };
}

export interface SuiviResponse extends Paginated<SuiviDestinataire> {
  resume: AnnonceStats;
}

export interface MesAnnoncesFilters {
  type?: TypeAnnonce;
  lu?: boolean;
  page?: number;
  limit?: number;
}

export interface GestionFilters {
  type?: TypeAnnonce;
  statut?: StatutAnnonce;
  accuseRequis?: boolean;
  page?: number;
  limit?: number;
}

export interface SuiviFilters {
  lu?: boolean;
  page?: number;
  limit?: number;
}

export interface ClasseOption {
  id: string;
  nom: string;
}
