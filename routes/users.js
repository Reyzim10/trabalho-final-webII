import { Router } from "express";
import { createUsersController } from "../controllers/usersController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function userRoutes(db, tokenService) {
  const router = Router();
  const controller = createUsersController(db);
  router.use(requireAuth(db, tokenService), requireRole("admin"));
  router.get("/", controller.list);
  router.patch("/:id/role", controller.changeRole);
  return router;
}
