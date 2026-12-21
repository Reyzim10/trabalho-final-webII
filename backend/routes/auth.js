import { Router } from "express";
import { createAuthController } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";

export function authRoutes(db) {
  const router = Router();
  const controller = createAuthController(db);
  router.post("/register", controller.register);
  router.post("/login", controller.login);
  router.post("/logout", requireAuth(db), controller.logout);
  router.get("/me", requireAuth(db), controller.me);
  return router;
}
