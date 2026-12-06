
import express from "express";

import {
  login,
  logout,
  getMe,
  createUser,
  getUsers,
  updateUser,
  toggleUserStatus,
} from "../controllers/authController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/login", login);
router.post("/logout", logout);

router.get("/me", protect, getMe);

router.post(
  "/users",
  protect,
  authorize("admin"),
  createUser
);

router.get(
  "/users",
  protect,
  authorize("admin"),
  getUsers
);

router.put(
  "/users/:id",
  protect,
  authorize("admin"),
  updateUser
);

router.patch(
  "/users/:id/status",
  protect,
  authorize("admin"),
  toggleUserStatus
);

export default router;
