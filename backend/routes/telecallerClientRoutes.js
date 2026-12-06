
import express from "express";

import {
  getTelecallerClients,
  getTelecallerClientById,
  createTelecallerClient,
  updateTelecallerClient,
  finalizeTelecallerClient,
  downloadProductSheet,
  markSentToClient,
  getPublicClientForm,
  submitPublicClientForm,
  getTelecallerFollowups,
  updateTelecallerFollowup,
} from "../controllers/telecallerClientController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

import {
  uploadProductSheet,
} from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Public client requirement link routes
router.get("/public/:token", getPublicClientForm);
router.post(
  "/public/:token",
  uploadProductSheet,
  submitPublicClientForm
);

router.use(protect);

// Client follow-up routes
router.get(
  "/follow-ups",
  authorize("telecaller", "admin"),
  getTelecallerFollowups
);

router.patch(
  "/:id/follow-ups",
  authorize("telecaller", "admin"),
  updateTelecallerFollowup
);

// Existing client routes
router.get(
  "/",
  authorize("telecaller", "finance", "admin"),
  getTelecallerClients
);

router.get(
  "/:id",
  authorize("telecaller", "finance", "admin"),
  getTelecallerClientById
);

router.get(
  "/:id/product-sheet",
  authorize("telecaller", "finance", "admin"),
  downloadProductSheet
);

router.post(
  "/",
  authorize("telecaller", "admin"),
  uploadProductSheet,
  createTelecallerClient
);

router.put(
  "/:id",
  authorize("telecaller", "admin"),
  uploadProductSheet,
  updateTelecallerClient
);

router.patch(
  "/:id/finalize",
  authorize("telecaller", "admin"),
  finalizeTelecallerClient
);

router.patch(
  "/:id/send-to-accounts",
  authorize("telecaller", "admin"),
  finalizeTelecallerClient
);

router.patch(
  "/:id/send-to-client",
  authorize("telecaller", "admin"),
  markSentToClient
);

export default router;
