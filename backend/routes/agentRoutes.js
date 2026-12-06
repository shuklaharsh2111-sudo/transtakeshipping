import express from "express";
import {
  getAgents,
  getAgentById,
  createAgent,
  updateAgent,
  deleteAgent,
} from "../controllers/agentController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/", authorize("admin", "finance"), getAgents);
router.get("/:id", authorize("admin", "finance"), getAgentById);
router.post("/", authorize("admin"), createAgent);
router.put("/:id", authorize("admin"), updateAgent);
router.delete("/:id", authorize("admin"), deleteAgent);

export default router;
