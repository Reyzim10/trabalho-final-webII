import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import jwt from "jsonwebtoken";
import { afterEach, beforeEach, test } from "node:test";
import { createApp } from "../index.js";

let server;
let baseUrl;
let statements;
let db;

beforeEach(async () => {
  process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
  statements = [];
  db = {
    async query(sql, params = []) {
      statements.push({ sql, params });
      if (sql.includes("SELECT id, nome, email, perfil FROM usuarios WHERE id = ?")) {
        return [[{ id: 7, nome: "Funcionário", email: "staff@example.test", perfil: "funcionario" }], []];
      }
      if (sql.includes("INSERT INTO usuarios")) return [{ insertId: 8 }, []];
      return [[], []];
    },
    async getConnection() {
      throw new Error("Conexão transacional inesperada no teste.");
    },
  };
  server = createApp({ db }).listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

afterEach(async () => {
  if (!server) return;
  server.close();
  await once(server, "close");
  server = undefined;
});

async function request(route, options = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    ...options,
    headers: { "content-type": "application/json", ...options.headers },
  });
  return { response, body: await response.json() };
}

test("schema MariaDB define exatamente as cinco tabelas exigidas", async () => {
  const schema = await readFile(new URL("../database/schema.sql", import.meta.url), "utf8");
  const tables = [...schema.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-z_]+)/gi)].map((match) => match[1]);
  assert.deepEqual(tables.sort(), ["autores", "categorias", "livros", "livros_autores", "usuarios"]);
});

test("rotas privadas retornam 401 sem JWT", async () => {
  const { response, body } = await request("/livros");
  assert.equal(response.status, 401);
  assert.equal(body.error, "Autenticação necessária.");
  assert.equal(statements.length, 0);
});

test("página de login é servida pelo backend", async () => {
  const response = await fetch(`${baseUrl.replace("/api", "")}/`);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Acessar sua conta/);
});

test("funcionário autenticado recebe 403 ao tentar gerenciar usuários", async () => {
  const token = jwt.sign({ id: 7, perfil: "funcionario" }, process.env.JWT_SECRET);
  const { response, body } = await request("/usuarios", {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 403);
  assert.equal(body.error, "Você não tem permissão para esta ação.");
  assert.equal(statements.length, 1);
});

test("valida dados do livro antes de iniciar uma transação", async () => {
  const token = jwt.sign({ id: 7 }, process.env.JWT_SECRET);
  const { response, body } = await request("/livros", {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: JSON.stringify({
      titulo: "Livro",
      ano_publicacao: true,
      categoria_id: 1,
      autores: [],
    }),
  });
  assert.equal(response.status, 400);
  assert.equal(body.error, "Informe um ano de publicação válido.");
  assert.equal(statements.length, 1);
});

test("cadastro público sempre cria funcionário e armazena hash bcrypt", async () => {
  const { response, body } = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      nome: "Pessoa",
      email: "pessoa@example.test",
      senha: "senha-comprida",
      perfil: "administrador",
    }),
  });
  assert.equal(response.status, 201);
  assert.equal(body.usuario.perfil, "funcionario");
  assert.match(statements[0].params[2], /^\$2[aby]\$/);
  assert.match(statements[0].sql, /'funcionario'/);
});
