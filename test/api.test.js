import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { createApp } from "../index.js";
import { hashPassword } from "../controllers/authController.js";
import { Database } from "../models/database.js";

let server;
let directory;
let baseUrl;
let db;

beforeEach(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), "library-api-"));
  db = new Database(path.join(directory, "library.json"));
  await db.initialize();
  const tokenSecret = "test-secret";
  await db.transaction(async (state) => {
    state.users.push({
      id: "employee-1",
      name: "Funcionário",
      email: "employee@example.com",
      passwordHash: await hashPassword("password123"),
      role: "employee",
      active: true,
    });
  });
  server = createApp({ db, tokenSecret }).listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

afterEach(async () => {
  if (server) {
    server.close();
    await once(server, "close");
    server = undefined;
  }
  if (directory) {
    await rm(directory, { recursive: true, force: true });
    directory = undefined;
  }
});

async function request(route, options = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    ...options,
    headers: { "content-type": "application/json", ...options.headers },
  });
  const body = response.status === 204 ? null : await response.json();
  return { response, body };
}

async function register(email = "reader@example.com") {
  const { response, body } = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name: "Leitor", email, password: "password123" }),
  });
  assert.equal(response.status, 201);
  return body.user;
}

async function login(email, password = "password123") {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

test("usuário pode se cadastrar, consultar livro e pegar emprestado somente exemplares disponíveis", async () => {
  const user = await register();
  const { body: loginBody } = await login(user.email);
  const userHeaders = { authorization: `Bearer ${loginBody.token}` };
  const { body: staffLogin } = await login("employee@example.com");
  const staffHeaders = { authorization: `Bearer ${staffLogin.token}` };

  const created = await request("/books", {
    method: "POST",
    headers: staffHeaders,
    body: JSON.stringify({ title: "Dom Casmurro", author: "Machado de Assis", totalCopies: 1 }),
  });
  assert.equal(created.response.status, 201);

  const borrowed = await request("/loans", {
    method: "POST",
    headers: userHeaders,
    body: JSON.stringify({ bookId: created.body.book.id }),
  });
  assert.equal(borrowed.response.status, 201);

  const unavailable = await request("/loans", {
    method: "POST",
    headers: userHeaders,
    body: JSON.stringify({ bookId: created.body.book.id }),
  });
  assert.equal(unavailable.response.status, 409);

  const ownLoans = await request("/loans", { headers: userHeaders });
  assert.equal(ownLoans.body.loans.length, 1);
  assert.equal(ownLoans.body.loans[0].book.title, "Dom Casmurro");
});

test("cadastro não permite privilégios e membro não pode gerenciar livros", async () => {
  const user = await register();
  const { body } = await login(user.email);
  assert.equal(user.role, "user");
  const result = await request("/books", {
    method: "POST",
    headers: { authorization: `Bearer ${body.token}` },
    body: JSON.stringify({ title: "Livro", author: "Autor", totalCopies: 1 }),
  });
  assert.equal(result.response.status, 403);
});

test("devolução libera o exemplar e o empréstimo é encerrado uma única vez", async () => {
  const user = await register();
  const { body: userLogin } = await login(user.email);
  const { body: staffLogin } = await login("employee@example.com");
  const staffHeaders = { authorization: `Bearer ${staffLogin.token}` };
  const { body: book } = await request("/books", {
    method: "POST",
    headers: staffHeaders,
    body: JSON.stringify({ title: "Livro", author: "Autor", totalCopies: 1 }),
  });
  const { body: loan } = await request("/loans", {
    method: "POST",
    headers: { authorization: `Bearer ${userLogin.token}` },
    body: JSON.stringify({ bookId: book.book.id }),
  });

  const returned = await request(`/loans/${loan.loan.id}/return`, {
    method: "PATCH",
    headers: staffHeaders,
  });
  assert.equal(returned.response.status, 200);
  assert.ok(returned.body.loan.returnedAt);

  const secondReturn = await request(`/loans/${loan.loan.id}/return`, {
    method: "PATCH",
    headers: staffHeaders,
  });
  assert.equal(secondReturn.response.status, 409);
});
