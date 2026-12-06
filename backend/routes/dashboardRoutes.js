import express from "express";
import {
  getDashboardOverview,
  getReports,
} from "../controllers/dashboardController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/overview", getDashboardOverview);
router.get("/reports", authorize("admin"), getReports);

export default router;
