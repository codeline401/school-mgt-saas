import { Router } from "express";
import {
  authenticate,
  authorizeRoles,
} from "../../../../middlewares/authMiddleware.js";
import { Role } from "../../../../generated/prisma/enums.js";
import {
  getConfigAttestation,
  updateConfigAttestation,
  generateAttestation,
  listerAttestation,
  telechargerAttestation,
} from "./attestation.controller.js";

const router = Router();

router.use(authenticate, authorizeRoles(Role.ADMIN, Role.SUDO_ADMIN));

router.get("/config", getConfigAttestation);
router.put("/config", updateConfigAttestation);
router.post("/eleve/:eleveId/generate", generateAttestation);
router.get("/eleve/:eleveId", listerAttestation);
router.get("/:attestationId/download", telechargerAttestation);

export default router;
