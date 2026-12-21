import { ApiError } from "../middleware/auth.js";
import { createBooksModel } from "../models/booksModel.js";

const currentYear = new Date().getFullYear();

function validAuthorIds(authorIds) {
  return Array.isArray(authorIds) &&
    authorIds.every((id) =>
      (typeof id === "number" && Number.isInteger(id) && id > 0) ||
      (typeof id === "string" && /^\d+$/.test(id) && Number(id) > 0),
    ) &&
    new Set(authorIds.map(Number)).size === authorIds.length;
}

function validInteger(value, minimum = 1, maximum = Number.MAX_SAFE_INTEGER) {
  const isInteger = (typeof value === "number" && Number.isInteger(value)) ||
    (typeof value === "string" && /^\d+$/.test(value));
  return isInteger && Number(value) >= minimum && Number(value) <= maximum;
}

function validateBook({ titulo, isbn, ano_publicacao, categoria_id, autores }) {
  if (typeof titulo !== "string" || !titulo.trim()) {
    throw new ApiError(400, "O título do livro é obrigatório.");
  }
  if (!validInteger(ano_publicacao, 1, currentYear)) {
    throw new ApiError(400, "Informe um ano de publicação válido.");
  }
  if (!validInteger(categoria_id)) {
    throw new ApiError(400, "Selecione uma categoria válida.");
  }
  if (isbn !== undefined && isbn !== null && typeof isbn !== "string") {
    throw new ApiError(400, "ISBN inválido.");
  }
  if (autores !== undefined && !validAuthorIds(autores)) {
    throw new ApiError(400, "A lista de autores deve conter IDs válidos e sem duplicatas.");
  }
}

export function createBooksController(db) {
  const books = createBooksModel(db);
  return {
    async list(_req, res) {
      res.json({ livros: await books.list() });
    },

    async get(req, res) {
      const livro = await books.findById(req.params.id);
      if (!livro) throw new ApiError(404, "Livro não encontrado.");
      res.json({ livro });
    },

    async getAuthors(req, res) {
      if (!(await books.findById(req.params.id))) throw new ApiError(404, "Livro não encontrado.");
      res.json({ autores: await books.listAuthors(req.params.id) });
    },

    async create(req, res) {
      const { titulo, isbn = null, ano_publicacao, categoria_id, autores = [] } = req.body;
      validateBook({ titulo, isbn, ano_publicacao, categoria_id, autores });
      const id = await books.create({
        titulo: titulo.trim(),
        isbn: isbn?.trim() || null,
        ano_publicacao: Number(ano_publicacao),
        categoria_id: Number(categoria_id),
        autores,
      });
      res.status(201).json({ livro: { id, titulo: titulo.trim() } });
    },

    async update(req, res) {
      const { titulo, isbn = null, ano_publicacao, categoria_id, autores = [] } = req.body;
      validateBook({ titulo, isbn, ano_publicacao, categoria_id, autores });
      const updated = await books.update(req.params.id, {
        titulo: titulo.trim(),
        isbn: isbn?.trim() || null,
        ano_publicacao: Number(ano_publicacao),
        categoria_id: Number(categoria_id),
        autores,
      });
      if (!updated) throw new ApiError(404, "Livro não encontrado.");
      res.json({ message: "Livro atualizado com sucesso." });
    },

    async associateAuthors(req, res) {
      const { autores } = req.body;
      if (!validAuthorIds(autores)) {
        throw new ApiError(400, "A lista de autores deve conter IDs válidos e sem duplicatas.");
      }
      const updated = await books.replaceAuthors(req.params.id, autores);
      if (!updated) throw new ApiError(404, "Livro não encontrado.");
      res.json({ message: "Autores associados ao livro com sucesso." });
    },

    async removeAuthor(req, res) {
      if (!(await books.removeAuthor(req.params.id, req.params.autorId))) {
        throw new ApiError(404, "Associação entre livro e autor não encontrada.");
      }
      res.status(204).end();
    },

    async remove(req, res) {
      if (!(await books.remove(req.params.id))) throw new ApiError(404, "Livro não encontrado.");
      res.status(204).end();
    },
  };
}
