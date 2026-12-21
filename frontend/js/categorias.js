import { API } from "./api.js";

const user = API.requireSession();
const form = document.querySelector("#category-form");
const editing = { id: null };
if (user) {
  API.buildNavigation(user);
  await loadCategories();
}

async function loadCategories() {
  try {
    const { categorias } = await API.request("/categorias");
    API.fillTable(
      document.querySelector("#categories-table"),
      ["Nome", "Descrição"],
      categorias.map((categoria) => ({
        data: categoria,
        values: [categoria.nome, categoria.descricao],
      })),
      [
        { label: "Livros", run: showBooks },
        { label: "Editar", run: editCategory },
        { label: "Excluir", run: deleteCategory },
      ],
    );
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

async function showBooks(category) {
  try {
    const { categoria } = await API.request(`/categorias/${category.id}`);
    const area = document.querySelector("#category-books");
    area.textContent = categoria.livros.length
      ? `Livros em ${category.nome}: ${categoria.livros.map((book) => book.titulo).join(", ")}`
      : `A categoria ${category.nome} ainda não possui livros.`;
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

function editCategory(category) {
  form.elements.nome.value = category.nome;
  form.elements.descricao.value = category.descricao || "";
  editing.id = category.id;
  document.querySelector("#form-title").textContent = "Editar categoria";
  form.querySelector('button[type="submit"]').textContent = "Atualizar categoria";
  document.querySelector("#cancel-edit").hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteCategory(category) {
  if (!confirm(`Excluir a categoria "${category.nome}"?`)) return;
  try {
    await API.request(`/categorias/${category.id}`, { method: "DELETE" });
    API.showMessage("Categoria excluída.");
    await loadCategories();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const wasEditing = Boolean(editing.id);
  try {
    await API.request(wasEditing ? `/categorias/${editing.id}` : "/categorias", {
      method: wasEditing ? "PUT" : "POST",
      body: JSON.stringify({
        nome: data.get("nome"),
        descricao: data.get("descricao") || null,
      }),
    });
    resetForm();
    API.showMessage(wasEditing ? "Categoria atualizada." : "Categoria cadastrada.");
    await loadCategories();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
});

document.querySelector("#cancel-edit").addEventListener("click", resetForm);

function resetForm() {
  editing.id = null;
  form.reset();
  document.querySelector("#form-title").textContent = "Cadastrar categoria";
  form.querySelector('button[type="submit"]').textContent = "Salvar categoria";
  document.querySelector("#cancel-edit").hidden = true;
}
