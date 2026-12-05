
import express from "express";

import {
  login,
  logout,
  getMe,
  createUser,
  getUsers,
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

export default router;
