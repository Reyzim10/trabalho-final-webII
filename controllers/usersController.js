import { ApiError, publicUser } from "../middleware/auth.js";

const roles = ["user", "employee", "admin"];

export function createUsersController(db) {
  return {
    async list(_req, res) {
      const users = await db.read((state) => state.users.map(publicUser));
      res.json({ users });
    },

    async changeRole(req, res) {
      const { role } = req.body;
      if (!roles.includes(role)) {
        throw new ApiError(400, "Perfil inválido. Use user, employee ou admin.");
      }
      const user = await db.transaction((state) => {
        const target = state.users.find((item) => item.id === req.params.id);
        if (!target) throw new ApiError(404, "Usuário não encontrado.");
        if (target.id === req.user.id && role !== "admin") {
          throw new ApiError(400, "Você não pode remover o próprio perfil de administrador.");
        }
        if (target.role === "admin" && role !== "admin") {
          const admins = state.users.filter((item) => item.role === "admin" && item.active);
          if (admins.length <= 1) {
            throw new ApiError(409, "A biblioteca precisa manter pelo menos um administrador ativo.");
          }
        }
        target.role = role;
        return publicUser(target);
      });
      res.json({ user });
    },
  };
}
