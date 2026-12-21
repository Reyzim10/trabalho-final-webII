import { API } from "./api.js";

const user = API.requireSession();
const form = document.querySelector("#book-form");
const editing = { id: null };
if (user) {
  API.buildNavigation(user);
  await loadData();
}

async function loadData() {
  try {
    const [categories, authors] = await Promise.all([
      API.request("/categorias"),
      API.request("/autores"),
    ]);
    const categorySelect = form.elements.categoria_id;
    categorySelect.replaceChildren(new Option("Selecione uma categoria", ""));
    for (const category of categories.categorias) {
      categorySelect.add(new Option(category.nome, category.id));
    }
    const authorList = document.querySelector("#author-options");
    authorList.replaceChildren();
    for (const author of authors.autores) {
      const label = API.element("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.name = "autores";
      checkbox.value = author.id;
      label.append(checkbox, document.createTextNode(author.nome));
      authorList.append(label);
    }
    await loadBooks();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

async function loadBooks() {
  const { livros } = await API.request("/livros");
  API.fillTable(
    document.querySelector("#books-table"),
    ["Título", "Ano", "Categoria", "Autores", "ISBN"],
    livros.map((livro) => ({
      data: livro,
      values: [livro.titulo, livro.ano_publicacao, livro.categoria, livro.autores, livro.isbn],
    })),
    [
      { label: "Editar", run: editBook },
      { label: "Excluir", run: deleteBook },
    ],
  );
}

async function editBook(book) {
  const { autores } = await API.request(`/livros/${book.id}/autores`);
  form.elements.titulo.value = book.titulo;
  form.elements.isbn.value = book.isbn || "";
  form.elements.ano_publicacao.value = book.ano_publicacao;
  form.elements.categoria_id.value = book.categoria_id;
  const ids = new Set(autores.map((author) => String(author.id)));
  form.querySelectorAll('input[name="autores"]').forEach((input) => {
    input.checked = ids.has(input.value);
  });
  editing.id = book.id;
  document.querySelector("#form-title").textContent = "Editar livro";
  form.querySelector('button[type="submit"]').textContent = "Atualizar livro";
  document.querySelector("#cancel-edit").hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteBook(book) {
  if (!confirm(`Excluir "${book.titulo}"?`)) return;
  try {
    await API.request(`/livros/${book.id}`, { method: "DELETE" });
    API.showMessage("Livro excluído.");
    await loadBooks();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const payload = {
    titulo: data.get("titulo"),
    isbn: data.get("isbn") || null,
    ano_publicacao: Number(data.get("ano_publicacao")),
    categoria_id: Number(data.get("categoria_id")),
    autores: data.getAll("autores").map(Number),
  };
  const wasEditing = Boolean(editing.id);
  try {
    await API.request(wasEditing ? `/livros/${editing.id}` : "/livros", {
      method: wasEditing ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    resetForm();
    API.showMessage(wasEditing ? "Livro atualizado." : "Livro cadastrado.");
    await loadBooks();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
});

document.querySelector("#cancel-edit").addEventListener("click", resetForm);

function resetForm() {
  editing.id = null;
  form.reset();
  document.querySelector("#form-title").textContent = "Cadastrar livro";
  form.querySelector('button[type="submit"]').textContent = "Salvar livro";
  document.querySelector("#cancel-edit").hidden = true;
}
