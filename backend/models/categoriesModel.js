export function createCategoriesModel(db) {
  return {
    async list() {
      const [rows] = await db.query("SELECT id, nome, descricao FROM categorias ORDER BY nome");
      return rows;
    },

    async findById(id) {
      const [rows] = await db.query("SELECT id, nome, descricao FROM categorias WHERE id = ?", [id]);
      return rows[0] || null;
    },

    async listBooks(id) {
      const [rows] = await db.query(
        "SELECT id, titulo, isbn, ano_publicacao FROM livros WHERE categoria_id = ? ORDER BY titulo",
        [id],
      );
      return rows;
    },

    async create({ nome, descricao }) {
      const [result] = await db.query(
        "INSERT INTO categorias (nome, descricao) VALUES (?, ?)",
        [nome, descricao],
      );
      return result.insertId;
    },

    async update(id, { nome, descricao }) {
      const [existing] = await db.query("SELECT id FROM categorias WHERE id = ?", [id]);
      if (!existing.length) return false;
      await db.query(
        "UPDATE categorias SET nome = ?, descricao = ? WHERE id = ?",
        [nome, descricao, id],
      );
      return true;
    },

    async remove(id) {
      const [result] = await db.query("DELETE FROM categorias WHERE id = ?", [id]);
      return result.affectedRows > 0;
    },
  };
}
