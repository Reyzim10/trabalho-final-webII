export async function getDashboardSummary(db) {
  const [[{ livros }]] = await db.query("SELECT COUNT(*) AS livros FROM livros");
  const [[{ autores }]] = await db.query("SELECT COUNT(*) AS autores FROM autores");
  const [[{ categorias }]] = await db.query("SELECT COUNT(*) AS categorias FROM categorias");
  return { livros, autores, categorias };
}
