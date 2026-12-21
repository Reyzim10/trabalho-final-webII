export function createAuthorsModel(db) {
  return {
    async list() {
      const [rows] = await db.query("SELECT id, nome, nacionalidade FROM autores ORDER BY nome");
      return rows;
    },

    async findById(id) {
      const [rows] = await db.query("SELECT id, nome, nacionalidade FROM autores WHERE id = ?", [id]);
      return rows[0] || null;
    },

    async listBooks(id) {
      const [rows] = await db.query(
        `SELECT l.id, l.titulo, l.isbn, l.ano_publicacao, c.nome AS categoria
         FROM livros l JOIN livros_autores la ON la.livro_id = l.id
         JOIN categorias c ON c.id = l.categoria_id
         WHERE la.autor_id = ? ORDER BY l.titulo`,
        [id],
      );
      return rows;
    },

    async create({ nome, nacionalidade }) {
      const [result] = await db.query(
        "INSERT INTO autores (nome, nacionalidade) VALUES (?, ?)",
        [nome, nacionalidade],
      );
      return result.insertId;
    },

    async update(id, { nome, nacionalidade }) {
      const [existing] = await db.query("SELECT id FROM autores WHERE id = ?", [id]);
      if (!existing.length) return false;
      await db.query(
        "UPDATE autores SET nome = ?, nacionalidade = ? WHERE id = ?",
        [nome, nacionalidade, id],
      );
      return true;
    },

    async remove(id) {
      const [result] = await db.query("DELETE FROM autores WHERE id = ?", [id]);
      return result.affectedRows > 0;
    },
  };
}
