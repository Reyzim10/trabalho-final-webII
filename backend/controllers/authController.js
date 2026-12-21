import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ApiError } from "../middleware/auth.js";
import { createUsersModel } from "../models/usersModel.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createAuthController(db) {
  const users = createUsersModel(db);
  return {
    async register(req, res) {
      const { nome, email, senha } = req.body;
      if (
        typeof nome !== "string" ||
        !nome.trim() ||
        typeof email !== "string" ||
        !emailPattern.test(email.trim()) ||
        typeof senha !== "string" ||
        senha.length < 8
      ) {
        throw new ApiError(400, "Informe nome, e-mail válido e senha com pelo menos 8 caracteres.");
      }

      const senhaHash = await bcrypt.hash(senha, 12);
      const emailNormalizado = email.trim().toLowerCase();
      const userId = await users.createEmployee({
        nome: nome.trim(),
        email: emailNormalizado,
        senha: senhaHash,
      });
      const user = {
        id: userId,
        nome: nome.trim(),
        email: emailNormalizado,
        perfil: "funcionario",
      };
      res.status(201).json({ usuario: user });
    },

    async login(req, res) {
      const { email, senha } = req.body;
      if (typeof email !== "string" || typeof senha !== "string") {
        throw new ApiError(400, "Informe e-mail e senha.");
      }
      const user = await users.findByEmail(email.trim().toLowerCase());
      if (!user || !(await bcrypt.compare(senha, user.senha))) {
        throw new ApiError(401, "E-mail ou senha inválidos.");
      }
      const { senha: _senha, ...usuario } = user;
      const token = jwt.sign(
        { id: usuario.id, perfil: usuario.perfil },
        process.env.JWT_SECRET,
        { expiresIn: "8h" },
      );
      res.json({ token, usuario });
    },

    logout(_req, res) {
      res.json({ message: "Logout realizado. Remova o token armazenado no navegador." });
    },

    me(req, res) {
      res.json({ usuario: req.user });
    },
  };
}
