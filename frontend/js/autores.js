import { API } from "./api.js";

const user = API.requireSession();
const form = document.querySelector("#author-form");
const editing = { id: null };
if (user) {
  API.buildNavigation(user);
  await loadAuthors();
}

async function loadAuthors() {
  try {
    const { autores } = await API.request("/autores");
    API.fillTable(
      document.querySelector("#authors-table"),
      ["Nome", "Nacionalidade"],
      autores.map((autor) => ({
        data: autor,
        values: [autor.nome, autor.nacionalidade],
      })),
      [
        { label: "Livros", run: showBooks },
        { label: "Editar", run: editAuthor },
        { label: "Excluir", run: deleteAuthor },
      ],
    );
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

async function showBooks(author) {
  try {
    const { livros } = await API.request(`/autores/${author.id}/livros`);
    const area = document.querySelector("#author-books");
    area.textContent = livros.length
      ? `Livros de ${author.nome}: ${livros.map((book) => book.titulo).join(", ")}`
      : `${author.nome} ainda não está associado a nenhum livro.`;
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

function editAuthor(author) {
  form.elements.nome.value = author.nome;
  form.elements.nacionalidade.value = author.nacionalidade || "";
  editing.id = author.id;
  document.querySelector("#form-title").textContent = "Editar autor";
  form.querySelector('button[type="submit"]').textContent = "Atualizar autor";
  document.querySelector("#cancel-edit").hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteAuthor(author) {
  if (!confirm(`Excluir o autor "${author.nome}"? As associações com livros também serão removidas.`)) return;
  try {
    await API.request(`/autores/${author.id}`, { method: "DELETE" });
    API.showMessage("Autor excluído.");
    await loadAuthors();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const wasEditing = Boolean(editing.id);
  try {
    await API.request(wasEditing ? `/autores/${editing.id}` : "/autores", {
      method: wasEditing ? "PUT" : "POST",
      body: JSON.stringify({
        nome: data.get("nome"),
        nacionalidade: data.get("nacionalidade") || null,
      }),
    });
    resetForm();
    API.showMessage(wasEditing ? "Autor atualizado." : "Autor cadastrado.");
    await loadAuthors();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
});

document.querySelector("#cancel-edit").addEventListener("click", resetForm);

function resetForm() {
  editing.id = null;
  form.reset();
  document.querySelector("#form-title").textContent = "Cadastrar autor";
  form.querySelector('button[type="submit"]').textContent = "Salvar autor";
  document.querySelector("#cancel-edit").hidden = true;
}
