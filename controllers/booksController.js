import { randomUUID } from "node:crypto";
import { ApiError } from "../middleware/auth.js";

function availableCopies(state, book) {
  const borrowed = state.loans.filter(
    (loan) => loan.bookId === book.id && !loan.returnedAt,
  ).length;
  return book.totalCopies - borrowed;
}

export function createBooksController(db) {
  return {
    async list(req, res) {
      const search = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
      const books = await db.read((state) =>
        state.books
          .filter(
            (book) =>
              !search ||
              `${book.title} ${book.author} ${book.isbn || ""}`.toLowerCase().includes(search),
          )
          .map((book) => ({ ...book, availableCopies: availableCopies(state, book) })),
      );
      res.json({ books });
    },

    async get(req, res) {
      const book = await db.read((state) => {
        const found = state.books.find((item) => item.id === req.params.id);
        return found
          ? { ...found, availableCopies: availableCopies(state, found) }
          : null;
      });
      if (!book) throw new ApiError(404, "Livro não encontrado.");
      res.json({ book });
    },

    async create(req, res) {
      const { title, author, isbn, totalCopies } = req.body;
      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof author !== "string" ||
        !author.trim() ||
        !Number.isInteger(totalCopies) ||
        totalCopies < 1
      ) {
        throw new ApiError(400, "Informe título, autor e quantidade de exemplares (mínimo 1).");
      }
      const book = {
        id: randomUUID(),
        title: title.trim(),
        author: author.trim(),
        isbn: typeof isbn === "string" ? isbn.trim() : "",
        totalCopies,
        createdAt: new Date().toISOString(),
      };
      await db.transaction((state) => state.books.push(book));
      res.status(201).json({ book: { ...book, availableCopies: totalCopies } });
    },

    async update(req, res) {
      const book = await db.transaction((state) => {
        const found = state.books.find((item) => item.id === req.params.id);
        if (!found) throw new ApiError(404, "Livro não encontrado.");
        const { title, author, isbn, totalCopies } = req.body;
        if (title !== undefined) {
          if (typeof title !== "string" || !title.trim()) {
            throw new ApiError(400, "O título não pode ficar vazio.");
          }
          found.title = title.trim();
        }
        if (author !== undefined) {
          if (typeof author !== "string" || !author.trim()) {
            throw new ApiError(400, "O autor não pode ficar vazio.");
          }
          found.author = author.trim();
        }
        if (isbn !== undefined) {
          if (typeof isbn !== "string") throw new ApiError(400, "ISBN inválido.");
          found.isbn = isbn.trim();
        }
        if (totalCopies !== undefined) {
          const borrowed = state.loans.filter(
            (loan) => loan.bookId === found.id && !loan.returnedAt,
          ).length;
          if (!Number.isInteger(totalCopies) || totalCopies < borrowed) {
            throw new ApiError(400, "A quantidade não pode ser menor que os empréstimos ativos.");
          }
          found.totalCopies = totalCopies;
        }
        return { ...found, availableCopies: availableCopies(state, found) };
      });
      res.json({ book });
    },

    async remove(req, res) {
      await db.transaction((state) => {
        const index = state.books.findIndex((item) => item.id === req.params.id);
        if (index < 0) throw new ApiError(404, "Livro não encontrado.");
        if (state.loans.some((loan) => loan.bookId === req.params.id && !loan.returnedAt)) {
          throw new ApiError(409, "Não é possível excluir um livro com empréstimos ativos.");
        }
        state.books.splice(index, 1);
      });
      res.status(204).end();
    },
  };
}
