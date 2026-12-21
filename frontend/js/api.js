const API_BASE = "/api";
const tokenKey = "bookmanager-token";
const userKey = "bookmanager-user";

function showMessage(message, type = "success") {
  const box = document.querySelector("#message");
  if (!box) return;
  box.textContent = message;
  box.className = `message ${type}`;
  box.hidden = false;
}

async function request(path, options = {}) {
  const token = localStorage.getItem(tokenKey);
  const headers = { ...options.headers };
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 401 && !location.pathname.endsWith("/index.html") && location.pathname !== "/") {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    location.href = "index.html";
    throw new Error("Sua sessão expirou. Entre novamente.");
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Não foi possível concluir a operação.");
  return data;
}

function requireSession() {
  const token = localStorage.getItem(tokenKey);
  const user = JSON.parse(localStorage.getItem(userKey) || "null");
  if (!token || !user) {
    location.href = "index.html";
    return null;
  }
  return user;
}

function buildNavigation(user) {
  const header = document.querySelector("#site-nav");
  if (!header) return;
  const nav = document.createElement("nav");
  nav.className = "navigation";
  const brand = document.createElement("a");
  brand.className = "brand";
  brand.href = "dashboard.html";
  brand.innerHTML = "Book<span>Manager</span>";
  nav.append(brand);
  const links = document.createElement("div");
  links.className = "nav-links";
  const items = [
    ["Painel", "dashboard.html"],
    ["Livros", "livros.html"],
    ["Autores", "autores.html"],
    ["Categorias", "categorias.html"],
  ];
  if (user.perfil === "administrador") items.push(["Usuários", "usuarios.html"]);
  for (const [label, href] of items) {
    const link = document.createElement("a");
    link.href = href;
    link.textContent = label;
    links.append(link);
  }
  const identity = document.createElement("span");
  identity.className = "nav-identity";
  identity.textContent = `${user.nome} · ${user.perfil}`;
  const logout = document.createElement("button");
  logout.type = "button";
  logout.className = "button-quiet";
  logout.textContent = "Sair";
  logout.addEventListener("click", async () => {
    try {
      await request("/auth/logout", { method: "POST" });
    } finally {
      localStorage.removeItem(tokenKey);
      localStorage.removeItem(userKey);
      location.href = "index.html";
    }
  });
  nav.append(links, identity, logout);
  header.append(nav);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function fillTable(table, headers, rows, actions = []) {
  table.replaceChildren();
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const header of headers) headRow.append(element("th", header));
  if (actions.length) headRow.append(element("th", "Ações"));
  thead.append(headRow);
  const tbody = document.createElement("tbody");
  for (const row of rows) {
    const tr = document.createElement("tr");
    for (const value of row.values) tr.append(element("td", value ?? "—"));
    if (actions.length) {
      const td = element("td", undefined, "row-actions");
      for (const action of actions) {
        const button = element("button", action.label, "button-small");
        button.type = "button";
        button.addEventListener("click", () => action.run(row.data));
        td.append(button);
      }
      tr.append(td);
    }
    tbody.append(tr);
  }
  table.append(thead, tbody);
}

export const API = {
  request,
  requireSession,
  buildNavigation,
  showMessage,
  element,
  fillTable,
  tokenKey,
  userKey,
};
