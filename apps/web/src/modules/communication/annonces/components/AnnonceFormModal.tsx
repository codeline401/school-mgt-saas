import { useEffect, useRef, useState } from "react";
import { Save, Send, X } from "lucide-react";

import {
  useClassesOptions,
  useCreateAnnonce,
  useUpdateAnnonce,
} from "../hooks/useAnnonces";
import type {
  AnnonceGestion,
  AnnonceInput,
  CibleAnnonce,
  RoleDestinataire,
  TypeAnnonce,
} from "../types/annonce.types";
import {
  CIBLE_LABELS,
  fromInputValue,
  ROLE_LABELS,
  ROLES_PAR_CLASSE,
  ROLES_PAR_ROLE,
  toInputValue,
} from "../utils/annonce.format";

interface Props {
  type: TypeAnnonce;
  annonce: AnnonceGestion | null;
  onClose: () => void;
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

export default function AnnonceFormModal({ type, annonce, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const create = useCreateAnnonce();
  const update = useUpdateAnnonce();

  const [titre, setTitre] = useState(annonce?.titre ?? "");
  const [contenu, setContenu] = useState(annonce?.contenu ?? "");
  const [cible, setCible] = useState<CibleAnnonce>(annonce?.cible ?? "ECOLE");
  const [roles, setRoles] = useState<RoleDestinataire[]>(annonce?.roles ?? []);
  const [classeIds, setClasseIds] = useState<string[]>(
    annonce?.classeIds ?? [],
  );
  const [accuseRequis, setAccuseRequis] = useState(
    annonce?.accuseRequis ?? type === "CIRCULAIRE",
  );
  const [publieLe, setPublieLe] = useState(
    toInputValue(annonce?.publieLe ?? null),
  );
  const [expireLe, setExpireLe] = useState(
    toInputValue(annonce?.expireLe ?? null),
  );
  const [publieLeModifie, setPublieLeModifie] = useState(false);
  const [expireLeModifie, setExpireLeModifie] = useState(false);

  const classes = useClassesOptions(cible === "CLASSES");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const pending = create.isPending || update.isPending;
  const rolesDisponibles =
    cible === "CLASSES" ? ROLES_PAR_CLASSE : ROLES_PAR_ROLE;

  const rolesValides = cible === "ECOLE" || roles.length > 0;
  const ciblageValide =
    rolesValides && (cible !== "CLASSES" || classeIds.length > 0);

  const publication = fromInputValue(
    publieLe,
    annonce?.publieLe ?? null,
    publieLeModifie,
  );
  const expiration = fromInputValue(
    expireLe,
    annonce?.expireLe ?? null,
    expireLeModifie,
  );
  const debut = publication ? new Date(publication) : new Date();
  const expireInvalide = expiration !== null && new Date(expiration) <= debut;
  const programmee =
    publication !== null &&
    new Date(publication).getTime() - new Date().getTime() > 60_000;

  const valid =
    titre.trim().length >= 3 &&
    contenu.trim().length > 0 &&
    ciblageValide &&
    !expireInvalide;

  function changeCible(next: CibleAnnonce) {
    setCible(next);

    if (next === "ECOLE") {
      setRoles([]);
    } else if (next === "CLASSES") {
      setRoles((previous) => {
        const kept = previous.filter((role) => ROLES_PAR_CLASSE.includes(role));
        return kept.length > 0 ? kept : ["PARENT", "PROF"];
      });
    }
  }

  function submit(publier: boolean) {
    if (!valid || pending) return;

    const input: AnnonceInput = {
      type,
      titre: titre.trim(),
      contenu: contenu.trim(),
      cible,
      roles: cible === "ECOLE" ? [] : roles,
      classeIds: cible === "CLASSES" ? classeIds : [],
      accuseRequis,
      publieLe: publication,
      expireLe: expiration,
      publier,
    };

    if (annonce) {
      update.mutate({ id: annonce.id, input }, { onSuccess: onClose });
    } else {
      create.mutate(input, { onSuccess: onClose });
    }
  }

  const label = type === "CIRCULAIRE" ? "circulaire" : "annonce";

  return (
    <dialog ref={dialogRef} className="modal" onClose={onClose}>
      <div className="modal-box max-w-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg">
            {annonce
              ? `Modifier ${type === "CIRCULAIRE" ? "la circulaire" : "l'annonce"}`
              : `Nouvelle ${label}`}
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle"
            onClick={onClose}
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit(true);
          }}
          className="mt-5 space-y-4"
        >
          <fieldset>
            <legend className="label-text mb-2">Titre</legend>
            <input
              className="input input-bordered w-full"
              value={titre}
              maxLength={150}
              onChange={(event) => setTitre(event.target.value)}
              placeholder={`Titre de la ${label}`}
            />
          </fieldset>

          <fieldset>
            <legend className="label-text mb-2">Contenu</legend>
            <textarea
              className="textarea textarea-bordered min-h-32 w-full"
              value={contenu}
              maxLength={10000}
              onChange={(event) => setContenu(event.target.value)}
              placeholder="Rédigez le message..."
            />
          </fieldset>

          <fieldset>
            <legend className="label-text mb-2">Destinataires</legend>
            <div className="flex flex-wrap gap-4">
              {(Object.keys(CIBLE_LABELS) as CibleAnnonce[]).map((value) => (
                <label
                  key={value}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="cible"
                    className="radio radio-sm radio-primary"
                    checked={cible === value}
                    onChange={() => changeCible(value)}
                  />
                  <span className="text-sm">{CIBLE_LABELS[value]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {cible !== "ECOLE" && (
            <fieldset>
              <legend className="label-text mb-2">
                {cible === "CLASSES" ? "Personnes à atteindre" : "Rôles"}
              </legend>
              <div className="flex flex-wrap gap-4">
                {rolesDisponibles.map((role) => (
                  <label
                    key={role}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm checkbox-primary"
                      checked={roles.includes(role)}
                      onChange={() =>
                        setRoles((previous) => toggle(previous, role))
                      }
                    />
                    <span className="text-sm">{ROLE_LABELS[role]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {cible === "CLASSES" && (
            <fieldset>
              <legend className="label-text mb-2">Classes</legend>
              {classes.isLoading && (
                <span className="loading loading-spinner loading-sm" />
              )}
              {classes.isError && (
                <p className="text-sm text-error">
                  Impossible de charger les classes.
                </p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                {classes.data?.map((classe) => (
                  <label
                    key={classe.id}
                    className="flex items-center gap-2 cursor-pointer text-sm"
                  >
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm checkbox-primary"
                      checked={classeIds.includes(classe.id)}
                      onChange={() =>
                        setClasseIds((previous) => toggle(previous, classe.id))
                      }
                    />
                    {classe.nom}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="checkbox checkbox-sm checkbox-primary"
              checked={accuseRequis}
              onChange={(event) => setAccuseRequis(event.target.checked)}
            />
            <span className="text-sm">
              Demander un accusé de réception aux destinataires
            </span>
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <fieldset>
              <legend className="label-text mb-2">
                Publication programmée (optionnel)
              </legend>
              <input
                type="datetime-local"
                className="input input-bordered w-full"
                value={publieLe}
                onChange={(event) => {
                  setPublieLe(event.target.value);
                  setPublieLeModifie(true);
                }}
              />
            </fieldset>
            <fieldset>
              <legend className="label-text mb-2">
                Expiration (optionnel)
              </legend>
              <input
                type="datetime-local"
                className="input input-bordered w-full"
                value={expireLe}
                onChange={(event) => {
                  setExpireLe(event.target.value);
                  setExpireLeModifie(true);
                }}
              />
            </fieldset>
          </div>

          {expireInvalide && (
            <p className="text-xs text-error">
              L'expiration doit être postérieure à la publication.
            </p>
          )}

          <div className="modal-action mt-6">
            <button type="button" className="btn" onClick={onClose}>
              Annuler
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={!valid || pending}
              onClick={() => submit(false)}
            >
              <Save size={16} />
              Enregistrer le brouillon
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!valid || pending}
            >
              <Send size={16} />
              {pending ? "Envoi..." : programmee ? "Programmer" : "Publier"}
            </button>
          </div>
        </form>
      </div>

      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>Fermer</button>
      </form>
    </dialog>
  );
}
