import express from "express";
import {
  getShipments,
  createShipment,
  updateShipment,
  deleteShipment,
} from "../controllers/shipmentController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/", getShipments);
router.post("/", createShipment);
router.put("/:id", updateShipment);
router.delete("/:id", deleteShipment);

export default router;
