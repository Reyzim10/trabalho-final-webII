export function createUsersModel(db) {
  return {
    async findByEmail(email) {
      const [rows] = await db.query(
        "SELECT id, nome, email, senha, perfil FROM usuarios WHERE email = ?",
        [email],
      );
      return rows[0] || null;
    },

    async findSessionUser(id) {
      const [rows] = await db.query(
        "SELECT id, nome, email, perfil FROM usuarios WHERE id = ?",
        [id],
      );
      return rows[0] || null;
    },

    async createEmployee({ nome, email, senha }) {
      const [result] = await db.query(
        "INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, 'funcionario')",
        [nome, email, senha],
      );
      return result.insertId;
    },

    async list() {
      const [rows] = await db.query(
        "SELECT id, nome, email, perfil, criado_em FROM usuarios ORDER BY nome",
      );
      return rows;
    },

    async findById(id) {
      const [rows] = await db.query(
        "SELECT id, nome, email, perfil, criado_em FROM usuarios WHERE id = ?",
        [id],
      );
      return rows[0] || null;
    },

    async findProfileById(id) {
      const [rows] = await db.query("SELECT id, perfil FROM usuarios WHERE id = ?", [id]);
      return rows[0] || null;
    },

    async countAdministrators() {
      const [rows] = await db.query(
        "SELECT COUNT(*) AS total FROM usuarios WHERE perfil = 'administrador'",
      );
      return rows[0].total;
    },

    async create({ nome, email, senha, perfil }) {
      const [result] = await db.query(
        "INSERT INTO usuarios (nome, email, senha, perfil) VALUES (?, ?, ?, ?)",
        [nome, email, senha, perfil],
      );
      return result.insertId;
    },

    async update(id, { nome, email, perfil, senha }) {
      await db.query(
        `UPDATE usuarios SET nome = ?, email = ?, perfil = ?,
         senha = COALESCE(?, senha) WHERE id = ?`,
        [nome, email, perfil, senha, id],
      );
    },

    async remove(id) {
      const [result] = await db.query("DELETE FROM usuarios WHERE id = ?", [id]);
      return result.affectedRows > 0;
    },
  };
}
