import { randomUUID } from "node:crypto";
import { ApiError } from "../middleware/auth.js";

function presentLoan(state, loan) {
  const book = state.books.find((item) => item.id === loan.bookId);
  const user = state.users.find((item) => item.id === loan.userId);
  return {
    ...loan,
    book: book ? { id: book.id, title: book.title, author: book.author } : null,
    user: user ? { id: user.id, name: user.name, email: user.email } : null,
  };
}

export function createLoansController(db) {
  return {
    async list(req, res) {
      const loans = await db.read((state) =>
        state.loans
          .filter((loan) => req.user.role !== "user" || loan.userId === req.user.id)
          .map((loan) => presentLoan(state, loan)),
      );
      res.json({ loans });
    },

    async borrow(req, res) {
      const { bookId } = req.body;
      if (typeof bookId !== "string" || !bookId) {
        throw new ApiError(400, "Informe o livro que deseja emprestar.");
      }
      const loan = await db.transaction((state) => {
        const book = state.books.find((item) => item.id === bookId);
        if (!book) throw new ApiError(404, "Livro não encontrado.");
        const activeLoans = state.loans.filter(
          (item) => item.bookId === bookId && !item.returnedAt,
        ).length;
        if (activeLoans >= book.totalCopies) {
          throw new ApiError(409, "Não há exemplares disponíveis.");
        }
        const borrowedAt = new Date();
        const newLoan = {
          id: randomUUID(),
          userId: req.user.id,
          bookId,
          borrowedAt: borrowedAt.toISOString(),
          dueAt: new Date(borrowedAt.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          returnedAt: null,
        };
        state.loans.push(newLoan);
        return presentLoan(state, newLoan);
      });
      res.status(201).json({ loan });
    },

    async returnBook(req, res) {
      const loan = await db.transaction((state) => {
        const found = state.loans.find((item) => item.id === req.params.id);
        if (!found) throw new ApiError(404, "Empréstimo não encontrado.");
        if (found.returnedAt) throw new ApiError(409, "Este empréstimo já foi encerrado.");
        found.returnedAt = new Date().toISOString();
        return presentLoan(state, found);
      });
      res.json({ loan });
    },
  };
}
