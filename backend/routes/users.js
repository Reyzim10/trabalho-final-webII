import { Router } from "express";
import { createUsersController } from "../controllers/usersController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function userRoutes(db) {
  const router = Router();
  const controller = createUsersController(db);
  router.use(requireAuth(db), requireRole("administrador"));
  router.get("/", controller.list);
  router.get("/:id", controller.get);
  router.post("/", controller.create);
  router.put("/:id", controller.update);
  router.delete("/:id", controller.remove);
  return router;
}
