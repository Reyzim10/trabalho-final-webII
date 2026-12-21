import { Router } from "express";
import { createAuthorsController } from "../controllers/authorsController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function authorRoutes(db) {
  const router = Router();
  const controller = createAuthorsController(db);
  router.use(requireAuth(db));
  router.get("/", controller.list);
  router.get("/:id/livros", controller.listBooks);
  router.get("/:id", controller.get);
  router.post("/", requireRole("administrador", "funcionario"), controller.create);
  router.put("/:id", requireRole("administrador", "funcionario"), controller.update);
  router.delete("/:id", requireRole("administrador", "funcionario"), controller.remove);
  return router;
}
