import "dotenv/config";
import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./config/database.js";
import { dashboardController } from "./controllers/dashboardController.js";
import { authorRoutes } from "./routes/authors.js";
import { authRoutes } from "./routes/auth.js";
import { bookRoutes } from "./routes/books.js";
import { categoryRoutes } from "./routes/categories.js";
import { userRoutes } from "./routes/users.js";
import { errorHandler, requireAuth } from "./middleware/auth.js";

const root = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ db = pool } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: process.env.FRONTEND_ORIGIN || true }));
  app.use(express.json({ limit: "100kb" }));
  app.use((req, _res, next) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) req.body = {};
    next();
  });
  app.get("/api/health", async (_req, res) => {
    await db.query("SELECT 1");
    res.json({ status: "ok" });
  });
  app.use("/api/auth", authRoutes(db));
  app.use("/api/livros", bookRoutes(db));
  app.use("/api/autores", authorRoutes(db));
  app.use("/api/categorias", categoryRoutes(db));
  app.use("/api/usuarios", userRoutes(db));
  app.get("/api/dashboard", requireAuth(db), dashboardController(db));
  app.use("/api", (_req, res) => res.status(404).json({ error: "Rota não encontrada." }));
  app.use(express.static(path.resolve(root, "..", "frontend", "html")));
  app.use(express.static(path.resolve(root, "..", "frontend")));
  app.use(errorHandler);
  return app;
}

export async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Defina JWT_SECRET no .env com pelo menos 32 caracteres.");
  }
  await pool.query("SELECT 1");
  const port = Number(process.env.PORT) || 3000;
  createApp().listen(port, () => {
    console.log(`BookManager disponível em http://localhost:${port}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await startServer();
}
