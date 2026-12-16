import { createHmac, timingSafeEqual } from "node:crypto";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function createTokenService(secret) {
  function sign(value) {
    return createHmac("sha256", secret).update(value).digest("base64url");
  }

  return {
    create(userId) {
      const payload = Buffer.from(
        JSON.stringify({ userId, expiresAt: Date.now() + 8 * 60 * 60 * 1000 }),
      ).toString("base64url");
      return `${payload}.${sign(payload)}`;
    },
    verify(token) {
      const [payload, signature, extra] = token.split(".");
      if (!payload || !signature || extra) return null;
      const expected = Buffer.from(sign(payload));
      const received = Buffer.from(signature);
      if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
        return null;
      }

      try {
        const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        return claims.expiresAt > Date.now() ? claims : null;
      } catch {
        return null;
      }
    },
  };
}

export function requireAuth(db, tokenService) {
  return async (req, _res, next) => {
    const authorization = req.get("authorization") || "";
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    const claims = match ? tokenService.verify(match[1]) : null;
    if (!claims) return next(new ApiError(401, "Autenticação necessária."));

    const user = await db.read((state) =>
      state.users.find((item) => item.id === claims.userId && item.active),
    );
    if (!user) return next(new ApiError(401, "Sessão inválida."));
    req.user = user;
    return next();
  };
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, "Você não tem permissão para esta ação."));
    }
    return next();
  };
}

export function publicUser(user) {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

export function errorHandler(error, _req, res, _next) {
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).json({
    error: status === 500 ? "Erro interno do servidor." : error.message,
  });
}
