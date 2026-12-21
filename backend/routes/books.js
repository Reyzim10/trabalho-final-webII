import { Router } from "express";
import { createBooksController } from "../controllers/booksController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function bookRoutes(db) {
  const router = Router();
  const controller = createBooksController(db);
  router.use(requireAuth(db));
  router.get("/", controller.list);
  router.get("/:id/autores", controller.getAuthors);
  router.get("/:id", controller.get);
  router.post("/", requireRole("administrador", "funcionario"), controller.create);
  router.post("/:id/autores", requireRole("administrador", "funcionario"), controller.associateAuthors);
  router.delete("/:id/autores/:autorId", requireRole("administrador", "funcionario"), controller.removeAuthor);
  router.put("/:id", requireRole("administrador", "funcionario"), controller.update);
  router.delete("/:id", requireRole("administrador", "funcionario"), controller.remove);
  return router;
}
