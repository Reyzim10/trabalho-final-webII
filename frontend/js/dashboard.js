import { API } from "./api.js";

const user = API.requireSession();
if (user) {
  API.buildNavigation(user);
  document.querySelector("#welcome").textContent = `Olá, ${user.nome}. Confira o resumo atual do catálogo.`;
  try {
    const data = await API.request("/dashboard");
    document.querySelector("#book-count").textContent = data.livros;
    document.querySelector("#author-count").textContent = data.autores;
    document.querySelector("#category-count").textContent = data.categorias;
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}
