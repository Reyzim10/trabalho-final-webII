import { Router } from "express";
import { createCategoriesController } from "../controllers/categoriesController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function categoryRoutes(db) {
  const router = Router();
  const controller = createCategoriesController(db);
  router.use(requireAuth(db));
  router.get("/", controller.list);
  router.get("/:id", controller.get);
  router.post("/", requireRole("administrador", "funcionario"), controller.create);
  router.put("/:id", requireRole("administrador", "funcionario"), controller.update);
  router.delete("/:id", requireRole("administrador", "funcionario"), controller.remove);
  return router;
}
