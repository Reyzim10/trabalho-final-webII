import { Router } from "express";
import { createAuthController } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";

export function authRoutes(db, tokenService) {
  const router = Router();
  const controller = createAuthController(db, tokenService);
  router.post("/register", controller.register);
  router.post("/login", controller.login);
  router.get("/me", requireAuth(db, tokenService), controller.me);
  return router;
}
