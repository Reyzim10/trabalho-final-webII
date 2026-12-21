import bcrypt from "bcrypt";
import { ApiError } from "../middleware/auth.js";
import { createUsersModel } from "../models/usersModel.js";

const profiles = new Set(["administrador", "funcionario"]);

function publicUser({ senha: _senha, ...usuario }) {
  return usuario;
}

export function createUsersController(db) {
  const users = createUsersModel(db);
  return {
    async list(_req, res) {
      const usuarios = await users.list();
      res.json({ usuarios });
    },

    async get(req, res) {
      const usuario = await users.findById(req.params.id);
      if (!usuario) throw new ApiError(404, "Usuário não encontrado.");
      res.json({ usuario });
    },

    async create(req, res) {
      const { nome, email, senha, perfil = "funcionario" } = req.body;
      if (
        typeof nome !== "string" || !nome.trim() ||
        typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof senha !== "string" || senha.length < 8 ||
        !profiles.has(perfil)
      ) {
        throw new ApiError(400, "Informe nome, e-mail válido, senha com pelo menos 8 caracteres e perfil válido.");
      }
      const senhaHash = await bcrypt.hash(senha, 12);
      const emailNormalizado = email.trim().toLowerCase();
      const id = await users.create({
        nome: nome.trim(),
        email: emailNormalizado,
        senha: senhaHash,
        perfil,
      });
      res.status(201).json({
        usuario: publicUser({
          id,
          nome: nome.trim(),
          email: emailNormalizado,
          perfil,
        }),
      });
    },

    async update(req, res) {
      const { nome, email, senha, perfil } = req.body;
      if (typeof nome !== "string" || !nome.trim()) {
        throw new ApiError(400, "O nome é obrigatório.");
      }
      if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new ApiError(400, "Informe um e-mail válido.");
      }
      if (perfil !== undefined && !profiles.has(perfil)) {
        throw new ApiError(400, "Perfil inválido.");
      }
      if (senha !== undefined && (typeof senha !== "string" || senha.length < 8)) {
        throw new ApiError(400, "A senha deve ter pelo menos 8 caracteres.");
      }
      if (String(req.user.id) === req.params.id && perfil && perfil !== "administrador") {
        throw new ApiError(400, "Você não pode remover seu próprio perfil de administrador.");
      }

      const target = await users.findProfileById(req.params.id);
      if (!target) throw new ApiError(404, "Usuário não encontrado.");
      if (target.perfil === "administrador" && perfil && perfil !== "administrador") {
        const adminCount = await users.countAdministrators();
        if (adminCount <= 1) {
          throw new ApiError(409, "O sistema precisa manter pelo menos um administrador.");
        }
      }
      const senhaHash = senha ? await bcrypt.hash(senha, 12) : null;
      await users.update(req.params.id, {
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        perfil: perfil || target.perfil,
        senha: senhaHash,
      });
      res.json({ message: "Usuário atualizado com sucesso." });
    },

    async remove(req, res) {
      if (String(req.user.id) === req.params.id) {
        throw new ApiError(400, "Não é possível excluir sua própria conta.");
      }
      if (!(await users.remove(req.params.id))) throw new ApiError(404, "Usuário não encontrado.");
      res.status(204).end();
    },
  };
}
