import "dotenv/config";
import bcrypt from "bcrypt";
import { pool } from "../config/database.js";

async function ensureUser(nome, email, password, perfil) {
  const hash = await bcrypt.hash(password, 12);
  await pool.query(
    `INSERT IGNORE INTO usuarios (nome, email, senha, perfil)
     VALUES (?, ?, ?, ?)`,
    [nome, email, hash, perfil],
  );
}

async function ensureNamedRecord(table, name, extraColumn, extraValue) {
  const [rows] = await pool.query(`SELECT id FROM ${table} WHERE nome = ? LIMIT 1`, [name]);
  if (rows.length) return rows[0].id;
  const columns = extraColumn ? `(nome, ${extraColumn})` : "(nome)";
  const placeholders = extraColumn ? "?, ?" : "?";
  const values = extraColumn ? [name, extraValue] : [name];
  const [result] = await pool.query(
    `INSERT INTO ${table} ${columns} VALUES (${placeholders})`,
    values,
  );
  return result.insertId;
}

try {
  await ensureUser(
    "Administrador",
    process.env.SEED_ADMIN_EMAIL || "admin@bookmanager.local",
    process.env.SEED_ADMIN_PASSWORD || "admin12345",
    "administrador",
  );
  await ensureUser(
    "Funcionário",
    process.env.SEED_EMPLOYEE_EMAIL || "funcionario@bookmanager.local",
    process.env.SEED_EMPLOYEE_PASSWORD || "funcionario123",
    "funcionario",
  );

  const categoryId = await ensureNamedRecord(
    "categorias",
    "Literatura brasileira",
    "descricao",
    "Autores e obras da literatura brasileira.",
  );
  const machadoId = await ensureNamedRecord("autores", "Machado de Assis", "nacionalidade", "Brasileira");
  const clariceId = await ensureNamedRecord("autores", "Clarice Lispector", "nacionalidade", "Brasileira");

  const books = [
    { titulo: "Dom Casmurro", isbn: "9788535910663", ano: 1899, autor: machadoId },
    { titulo: "A Hora da Estrela", isbn: "9788532508126", ano: 1977, autor: clariceId },
  ];
  for (const book of books) {
    let [rows] = await pool.query("SELECT id FROM livros WHERE isbn = ?", [book.isbn]);
    let bookId;
    if (rows.length) {
      bookId = rows[0].id;
    } else {
      const [result] = await pool.query(
        "INSERT INTO livros (titulo, isbn, ano_publicacao, categoria_id) VALUES (?, ?, ?, ?)",
        [book.titulo, book.isbn, book.ano, categoryId],
      );
      bookId = result.insertId;
    }
    await pool.query(
      "INSERT IGNORE INTO livros_autores (livro_id, autor_id) VALUES (?, ?)",
      [bookId, book.autor],
    );
  }
  console.log("Seed BookManager concluído.");
} finally {
  await pool.end();
}
