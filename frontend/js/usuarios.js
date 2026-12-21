import { API } from "./api.js";

const user = API.requireSession();
const form = document.querySelector("#user-form");
const editing = { id: null };
if (user) {
  API.buildNavigation(user);
  if (user.perfil !== "administrador") {
    API.showMessage("A área de usuários é exclusiva para administradores.", "error");
    form.querySelectorAll("input, select, button").forEach((control) => { control.disabled = true; });
  } else {
    await loadUsers();
  }
}

async function loadUsers() {
  try {
    const { usuarios } = await API.request("/usuarios");
    API.fillTable(
      document.querySelector("#users-table"),
      ["Nome", "E-mail", "Perfil", "Criado em"],
      usuarios.map((usuario) => ({
        data: usuario,
        values: [
          usuario.nome,
          usuario.email,
          usuario.perfil,
          usuario.criado_em ? new Date(usuario.criado_em).toLocaleDateString("pt-BR") : "—",
        ],
      })),
      [
        { label: "Editar", run: editUser },
        { label: "Excluir", run: deleteUser },
      ],
    );
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

function editUser(target) {
  form.elements.nome.value = target.nome;
  form.elements.email.value = target.email;
  form.elements.senha.value = "";
  form.elements.perfil.value = target.perfil;
  editing.id = target.id;
  document.querySelector("#form-title").textContent = "Editar usuário";
  form.querySelector('button[type="submit"]').textContent = "Atualizar usuário";
  form.elements.senha.required = false;
  document.querySelector("#cancel-edit").hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteUser(target) {
  if (!confirm(`Excluir o usuário "${target.nome}"?`)) return;
  try {
    await API.request(`/usuarios/${target.id}`, { method: "DELETE" });
    API.showMessage("Usuário excluído.");
    await loadUsers();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const wasEditing = Boolean(editing.id);
  const payload = {
    nome: data.get("nome"),
    email: data.get("email"),
    perfil: data.get("perfil"),
  };
  if (data.get("senha")) payload.senha = data.get("senha");
  if (!wasEditing && !payload.senha) {
    API.showMessage("Informe uma senha com pelo menos 8 caracteres.", "error");
    return;
  }
  try {
    await API.request(wasEditing ? `/usuarios/${editing.id}` : "/usuarios", {
      method: wasEditing ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    resetForm();
    API.showMessage(wasEditing ? "Usuário atualizado." : "Usuário cadastrado.");
    await loadUsers();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
});

document.querySelector("#cancel-edit").addEventListener("click", resetForm);

function resetForm() {
  editing.id = null;
  form.reset();
  form.elements.senha.required = true;
  document.querySelector("#form-title").textContent = "Cadastrar usuário";
  form.querySelector('button[type="submit"]').textContent = "Salvar usuário";
  document.querySelector("#cancel-edit").hidden = true;
}
