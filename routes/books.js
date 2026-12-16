import { Router } from "express";
import { createBooksController } from "../controllers/booksController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function bookRoutes(db, tokenService) {
  const router = Router();
  const controller = createBooksController(db);
  router.get("/", controller.list);
  router.get("/:id", controller.get);
  router.post("/", requireAuth(db, tokenService), requireRole("employee", "admin"), controller.create);
  router.patch(
    "/:id",
    requireAuth(db, tokenService),
    requireRole("employee", "admin"),
    controller.update,
  );
  router.delete(
    "/:id",
    requireAuth(db, tokenService),
    requireRole("employee", "admin"),
    controller.remove,
  );
  return router;
}
