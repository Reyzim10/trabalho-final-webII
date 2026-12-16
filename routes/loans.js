import { Router } from "express";
import { createLoansController } from "../controllers/loansController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function loanRoutes(db, tokenService) {
  const router = Router();
  const controller = createLoansController(db);
  router.use(requireAuth(db, tokenService));
  router.get("/", controller.list);
  router.post("/", requireRole("user"), controller.borrow);
  router.patch("/:id/return", requireRole("employee", "admin"), controller.returnBook);
  return router;
}
