import express, { Router } from "express";
import progressionRoutes from "./parcours/progression/progression.routes.js";

import sanctionRoutes from "./absences/sanctions/sanction.routes.js";
import ficheRoutes from "./informations/fiche/fiche.routes.js";
import responsableRoutes, {
  activationRouter,
} from "./informations/responsable/responsable.routes.js";
import emergencyContactRoutes from "./informations/emergencyContact/emergencyContact.routes.js";
import historiqueRoutes from "./informations/historique/historique.routes.js";
import paiementRoutes from "./ecolages/paiement/paiement.routes.js";
import santeRoutes from "./vie-scolaire/sante/sante.routes.js";
import pjRoutes from "./dossiers/pieces-jointes/pj.routes.js";
import ajournementRoutes from "./ecolages/ajournement/ajournement.routes.js";
import relanceRoutes from "./ecolages/relances/relance.routes.js";
import cantineAffectationRoutes from "./vie-scolaire/cantine/cantineAffectation.routes.js";
import suiviAbsenceRoutes from "./absences/suivi/suivi.routes.js";
import justificationRoutes from "./absences/justifications/justification.routes.js";
import alerteRoutes from "./absences/alertes/alerte.routes.js";
import regleRoutes from "./absences/regles/regle.routes.js";

import noteRoutes from "./parcours/notes/note.routes.js";
import factureRoutes from "./ecolages/factures/facture.routes.js";
import attestationRoutes from "./dossiers/attestations/attestation.routes.js";
import {
  authenticate,
  authorizeRoles,
} from "../../middlewares/authMiddleware.js";
import { Role } from "../../generated/prisma/enums.js";
import { importElevesController } from "./informations/fiche/importEleves.controller.js";
// import santeRoutes from "./vie-scolaire/sante/sante.routes.js";

const router = Router();

router.post(
  "/import",
  authenticate,
  authorizeRoles(Role.ADMIN, Role.SUDO_ADMIN),
  express.json({ limit: "1mb" }),
  importElevesController,
);

/**
 * ROUTES CENTRALES DU MODULE ELEVES
 *
 * Ce fichier regroupe toutes les sous-routes du module de gestion logistique :
 * - /api/eleves/informations : Gestion du fiche eleve, responsable, classe, contact d'urgence, historique, etc.
 * - /api/eleves/ecolages : paiement, factures, ajournement, relances, garanties
 * - /api/eleves/abesences : suivi absence, jusitification, retard, alerte, sanctions
 * - /api/eleves/parcours : gestion des notes, bulletin, progression, orientation, projets
 * - /api/eleves/viescolaire : suivi de comportement, activite, récompense, sante & sécurité, transport & cantine
 */

router.use("/informations", activationRouter); // public : avant toute authentification
router.use("/informations", ficheRoutes);
router.use("/informations", responsableRoutes);
router.use("/informations", emergencyContactRoutes);
router.use("/informations", historiqueRoutes);

router.use("/ecolages/ajournements", ajournementRoutes);
router.use("/ecolages/relances", relanceRoutes);
router.use("/ecolages", paiementRoutes);

/**
 * Facture routes mounted under /ecolages:
 * - GET /api/eleves/ecolages/factures (lister les factures)
 * - GET /api/eleves/ecolages/factures/:factureId (obtenir une facture)
 * - GET /api/eleves/ecolages/factures/:factureId/print (imprimer une facture en PDF)
 */
router.use("/ecolages", factureRoutes);
router.use("/absences/suivi", suiviAbsenceRoutes);

router.use("/absences/justifications", justificationRoutes);
router.use("/absences/alertes/regles", regleRoutes);
router.use("/absences/alertes", alerteRoutes);
router.use("/absences/sanctions", sanctionRoutes);

router.use("/parcours/notes", noteRoutes);
router.use("/parcours/progression", progressionRoutes);

router.use("/vie-scolaire/sante", santeRoutes);
router.use("/vie-scolaire/cantine/affectations", cantineAffectationRoutes);

router.use("/dossiers/pieces-jointes", pjRoutes);
router.use("/dossiers/attestations", attestationRoutes);

export default router;
