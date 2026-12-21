import { ApiError } from "../middleware/auth.js";
import { createCategoriesModel } from "../models/categoriesModel.js";

function validateCategory({ nome, descricao }) {
  if (typeof nome !== "string" || !nome.trim()) {
    throw new ApiError(400, "O nome da categoria é obrigatório.");
  }
  if (descricao !== undefined && descricao !== null && typeof descricao !== "string") {
    throw new ApiError(400, "Descrição inválida.");
  }
}

export function createCategoriesController(db) {
  const categories = createCategoriesModel(db);
  return {
    async list(_req, res) {
      const categorias = await categories.list();
      res.json({ categorias });
    },

    async get(req, res) {
      const categoria = await categories.findById(req.params.id);
      if (!categoria) throw new ApiError(404, "Categoria não encontrada.");
      const livros = await categories.listBooks(req.params.id);
      res.json({ categoria: { ...categoria, livros } });
    },

    async create(req, res) {
      const { nome, descricao = null } = req.body;
      validateCategory({ nome, descricao });
      const descricaoNormalizada = descricao?.trim() || null;
      const id = await categories.create({ nome: nome.trim(), descricao: descricaoNormalizada });
      res.status(201).json({
        categoria: { id, nome: nome.trim(), descricao: descricaoNormalizada },
      });
    },

    async update(req, res) {
      const { nome, descricao = null } = req.body;
      validateCategory({ nome, descricao });
      const updated = await categories.update(req.params.id, {
        nome: nome.trim(),
        descricao: descricao?.trim() || null,
      });
      if (!updated) throw new ApiError(404, "Categoria não encontrada.");
      res.json({ message: "Categoria atualizada com sucesso." });
    },

    async remove(req, res) {
      if (!(await categories.remove(req.params.id))) throw new ApiError(404, "Categoria não encontrada.");
      res.status(204).end();
    },
  };
}
