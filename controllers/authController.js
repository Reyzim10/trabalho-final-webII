import {
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { ApiError, publicUser } from "../middleware/auth.js";

const scrypt = promisify(scryptCallback);

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

async function passwordMatches(password, storedHash) {
  const [salt, originalHash] = storedHash.split(":");
  if (!salt || !originalHash) return false;
  const candidate = await scrypt(password, salt, 64);
  const original = Buffer.from(originalHash, "hex");
  return candidate.length === original.length && timingSafeEqual(candidate, original);
}

export function createAuthController(db, tokenService) {
  return {
    async register(req, res) {
      const { name, email, password } = req.body;
      if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== "string" ||
        password.length < 8
      ) {
        throw new ApiError(400, "Informe nome, e-mail válido e senha com pelo menos 8 caracteres.");
      }

      const user = await db.transaction(async (state) => {
        const normalizedEmail = email.trim().toLowerCase();
        if (state.users.some((item) => item.email === normalizedEmail)) {
          throw new ApiError(409, "Já existe uma conta com este e-mail.");
        }
        const newUser = {
          id: randomUUID(),
          name: name.trim(),
          email: normalizedEmail,
          passwordHash: await hashPassword(password),
          role: "user",
          active: true,
          createdAt: new Date().toISOString(),
        };
        state.users.push(newUser);
        return newUser;
      });

      res.status(201).json({ user: publicUser(user) });
    },

    async login(req, res) {
      const { email, password } = req.body;
      if (typeof email !== "string" || typeof password !== "string") {
        throw new ApiError(400, "Informe e-mail e senha.");
      }
      const user = await db.read((state) =>
        state.users.find((item) => item.email === email.trim().toLowerCase()),
      );
      if (!user || !user.active || !(await passwordMatches(password, user.passwordHash))) {
        throw new ApiError(401, "E-mail ou senha inválidos.");
      }
      res.json({ token: tokenService.create(user.id), user: publicUser(user) });
    },

    async me(req, res) {
      res.json({ user: publicUser(req.user) });
    },
  };
}
