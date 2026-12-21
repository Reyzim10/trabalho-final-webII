import { API } from "./api.js";

if (localStorage.getItem(API.tokenKey)) location.href = "dashboard.html";

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const result = await API.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: form.get("email"), senha: form.get("senha") }),
    });
    localStorage.setItem(API.tokenKey, result.token);
    localStorage.setItem(API.userKey, JSON.stringify(result.usuario));
    location.href = "dashboard.html";
  } catch (error) {
    API.showMessage(error.message, "error");
  }
});

document.querySelector("#register-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    await API.request("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        nome: form.get("nome"),
        email: form.get("email"),
        senha: form.get("senha"),
      }),
    });
    API.showMessage("Conta de funcionário criada. Entre com seu e-mail e senha.");
    event.currentTarget.reset();
  } catch (error) {
    API.showMessage(error.message, "error");
  }
});
