import { randomBytes, randomUUID } from "node:crypto";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword } from "./controllers/authController.js";
import { authRoutes } from "./routes/auth.js";
import { bookRoutes } from "./routes/books.js";
import { loanRoutes } from "./routes/loans.js";
import { userRoutes } from "./routes/users.js";
import { createTokenService, errorHandler } from "./middleware/auth.js";
import { Database } from "./models/database.js";

const root = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ db, tokenSecret = process.env.TOKEN_SECRET || randomBytes(32).toString("hex") }) {
  const app = express();
  const tokenService = createTokenService(tokenSecret);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", authRoutes(db, tokenService));
  app.use("/api/books", bookRoutes(db, tokenService));
  app.use("/api/loans", loanRoutes(db, tokenService));
  app.use("/api/users", userRoutes(db, tokenService));
  app.use((req, res) => res.status(404).json({ error: "Rota não encontrada." }));
  app.use(errorHandler);
  return app;
}

export async function startServer() {
  const db = new Database(
    process.env.DATABASE_PATH || path.join(root, "data", "library.json"),
  );
  await db.initialize();

  if (process.env.BOOTSTRAP_ADMIN_EMAIL || process.env.BOOTSTRAP_ADMIN_PASSWORD) {
    const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 8) {
      throw new Error(
        "Defina um e-mail válido e uma senha de administrador com pelo menos 8 caracteres.",
      );
    }
    await db.transaction(async (state) => {
      if (!state.users.some((user) => user.email === email)) {
        state.users.push({
          id: randomUUID(),
          name: "Administrador",
          email,
          passwordHash: await hashPassword(password),
          role: "admin",
          active: true,
          createdAt: new Date().toISOString(),
        });
      }
    });
  }

  const app = createApp({ db });
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`API da biblioteca disponível em http://localhost:${port}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await startServer();
}
