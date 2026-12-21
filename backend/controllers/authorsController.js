import { ApiError } from "../middleware/auth.js";
import { createAuthorsModel } from "../models/authorsModel.js";

function validateAuthor({ nome, nacionalidade }) {
  if (typeof nome !== "string" || !nome.trim()) {
    throw new ApiError(400, "O nome do autor é obrigatório.");
  }
  if (nacionalidade !== undefined && nacionalidade !== null && typeof nacionalidade !== "string") {
    throw new ApiError(400, "Nacionalidade inválida.");
  }
}

export function createAuthorsController(db) {
  const authors = createAuthorsModel(db);
  return {
    async list(_req, res) {
      const autores = await authors.list();
      res.json({ autores });
    },

    async get(req, res) {
      const autor = await authors.findById(req.params.id);
      if (!autor) throw new ApiError(404, "Autor não encontrado.");
      const livros = await authors.listBooks(req.params.id);
      res.json({ autor: { ...autor, livros } });
    },

    async listBooks(req, res) {
      if (!(await authors.findById(req.params.id))) throw new ApiError(404, "Autor não encontrado.");
      const livros = await authors.listBooks(req.params.id);
      res.json({ livros });
    },

    async create(req, res) {
      const { nome, nacionalidade = null } = req.body;
      validateAuthor({ nome, nacionalidade });
      const nacionalidadeNormalizada = nacionalidade?.trim() || null;
      const id = await authors.create({ nome: nome.trim(), nacionalidade: nacionalidadeNormalizada });
      res.status(201).json({
        autor: { id, nome: nome.trim(), nacionalidade: nacionalidadeNormalizada },
      });
    },

    async update(req, res) {
      const { nome, nacionalidade = null } = req.body;
      validateAuthor({ nome, nacionalidade });
      const updated = await authors.update(req.params.id, {
        nome: nome.trim(),
        nacionalidade: nacionalidade?.trim() || null,
      });
      if (!updated) throw new ApiError(404, "Autor não encontrado.");
      res.json({ message: "Autor atualizado com sucesso." });
    },

    async remove(req, res) {
      if (!(await authors.remove(req.params.id))) throw new ApiError(404, "Autor não encontrado.");
      res.status(204).end();
    },
  };
}
