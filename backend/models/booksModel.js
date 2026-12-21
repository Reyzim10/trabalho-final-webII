async function setAuthors(connection, bookId, authorIds) {
  await connection.query("DELETE FROM livros_autores WHERE livro_id = ?", [bookId]);
  if (authorIds.length) {
    await connection.query(
      "INSERT INTO livros_autores (livro_id, autor_id) VALUES ?",
      [authorIds.map((authorId) => [bookId, Number(authorId)])],
    );
  }
}

async function withTransaction(db, work) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export function createBooksModel(db) {
  return {
    async list() {
      const [rows] = await db.query(`
        SELECT l.id, l.titulo, l.isbn, l.ano_publicacao, l.categoria_id, l.criado_em,
          c.nome AS categoria,
          GROUP_CONCAT(DISTINCT a.nome ORDER BY a.nome SEPARATOR ', ') AS autores
        FROM livros l
        JOIN categorias c ON c.id = l.categoria_id
        LEFT JOIN livros_autores la ON la.livro_id = l.id
        LEFT JOIN autores a ON a.id = la.autor_id
        GROUP BY l.id, l.titulo, l.isbn, l.ano_publicacao, l.categoria_id, l.criado_em, c.nome
        ORDER BY l.titulo
      `);
      return rows;
    },

    async findById(id) {
      const [rows] = await db.query(`
        SELECT l.id, l.titulo, l.isbn, l.ano_publicacao, l.categoria_id, l.criado_em,
          c.nome AS categoria,
          GROUP_CONCAT(DISTINCT a.nome ORDER BY a.nome SEPARATOR ', ') AS autores
        FROM livros l
        JOIN categorias c ON c.id = l.categoria_id
        LEFT JOIN livros_autores la ON la.livro_id = l.id
        LEFT JOIN autores a ON a.id = la.autor_id
        WHERE l.id = ?
        GROUP BY l.id, l.titulo, l.isbn, l.ano_publicacao, l.categoria_id, l.criado_em, c.nome
      `, [id]);
      return rows[0] || null;
    },

    async listAuthors(id) {
      const [rows] = await db.query(
        `SELECT a.id, a.nome, a.nacionalidade
         FROM autores a JOIN livros_autores la ON la.autor_id = a.id
         WHERE la.livro_id = ? ORDER BY a.nome`,
        [id],
      );
      return rows;
    },

    async create({ titulo, isbn, ano_publicacao, categoria_id, autores }) {
      return withTransaction(db, async (connection) => {
        const [result] = await connection.query(
          "INSERT INTO livros (titulo, isbn, ano_publicacao, categoria_id) VALUES (?, ?, ?, ?)",
          [titulo, isbn, ano_publicacao, categoria_id],
        );
        await setAuthors(connection, result.insertId, autores);
        return result.insertId;
      });
    },

    async update(id, { titulo, isbn, ano_publicacao, categoria_id, autores }) {
      return withTransaction(db, async (connection) => {
        const [books] = await connection.query(
          "SELECT id FROM livros WHERE id = ? FOR UPDATE",
          [id],
        );
        if (!books.length) return false;
        await connection.query(
          `UPDATE livros SET titulo = ?, isbn = ?, ano_publicacao = ?, categoria_id = ?
           WHERE id = ?`,
          [titulo, isbn, ano_publicacao, categoria_id, id],
        );
        await setAuthors(connection, id, autores);
        return true;
      });
    },

    async replaceAuthors(id, authorIds) {
      return withTransaction(db, async (connection) => {
        const [books] = await connection.query(
          "SELECT id FROM livros WHERE id = ? FOR UPDATE",
          [id],
        );
        if (!books.length) return false;
        await setAuthors(connection, id, authorIds);
        return true;
      });
    },

    async removeAuthor(bookId, authorId) {
      const [result] = await db.query(
        "DELETE FROM livros_autores WHERE livro_id = ? AND autor_id = ?",
        [bookId, authorId],
      );
      return result.affectedRows > 0;
    },

    async remove(id) {
      const [result] = await db.query("DELETE FROM livros WHERE id = ?", [id]);
      return result.affectedRows > 0;
    },
  };
}
