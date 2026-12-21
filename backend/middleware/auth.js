import jwt from "jsonwebtoken";
import { createUsersModel } from "../models/usersModel.js";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function requireAuth(db) {
  const users = createUsersModel(db);
  return async (req, _res, next) => {
    let claims;
    try {
      const match = (req.get("authorization") || "").match(/^Bearer\s+(.+)$/i);
      if (!match) throw new ApiError(401, "Autenticação necessária.");
      claims = jwt.verify(match[1], process.env.JWT_SECRET);
    } catch (error) {
      return next(error instanceof ApiError ? error : new ApiError(401, "Token inválido ou expirado."));
    }
    const user = await users.findSessionUser(claims.id);
    if (!user) return next(new ApiError(401, "Sessão inválida."));
    req.user = user;
    return next();
  };
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.perfil)) {
      return next(new ApiError(403, "Você não tem permissão para esta ação."));
    }
    return next();
  };
}

export function errorHandler(error, _req, res, _next) {
  if (Number.isInteger(error.status) && error.status < 500) {
    return res.status(error.status).json({ error: error.message || "Requisição inválida." });
  }
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ error: "Já existe um registro com esses dados únicos." });
  }
  if (error.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ error: "Categoria, livro ou autor informado não existe." });
  }
  if (error.code === "ER_ROW_IS_REFERENCED_2") {
    return res.status(409).json({ error: "Não é possível excluir um registro que possui livros associados." });
  }
  console.error(error);
  return res.status(500).json({ error: "Erro interno do servidor." });
}
