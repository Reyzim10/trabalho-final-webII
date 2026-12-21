# BookManager

Sistema web para gerenciamento do catálogo de uma biblioteca. O projeto usa uma API REST com Node.js e Express, frontend em HTML/CSS/JavaScript puro e banco MariaDB com exatamente cinco tabelas.

## Tecnologias

- Node.js, Express e JavaScript ES modules
- MariaDB com `mysql2`
- `bcrypt` para hash das senhas, JWT para autenticação
- `dotenv` e `cors`
- HTML5, CSS3 e Fetch API

## Pré-requisitos

- Node.js 18 ou superior
- MariaDB em execução
- npm

## Estrutura

```text
backend/
  config/          Conexão com MariaDB
  controllers/     Regras e operações dos recursos
  database/        schema.sql e seed.js
  middleware/      Autenticação, autorização e erros
  routes/          Rotas REST
frontend/
  css/             Estilos responsivos
  js/              Integração com a API
  *.html           Login, painel e telas de catálogo
docs/der.png       Diagrama entidade-relacionamento
```

## Instalação e configuração

1. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/Reyzim10/trabalho-final-webII.git
   cd trabalho-final-webII
   npm install
   ```

2. Crie o banco e as cinco tabelas. No terminal do MariaDB:

   ```sql
   SOURCE caminho/para/backend/database/schema.sql;
   ```

   O script cria o banco `bookmanager`, caso ainda não exista, e define somente `usuarios`, `livros`, `autores`, `categorias` e `livros_autores`.

3. Copie `.env.example` para `.env` e informe os dados do MariaDB. Troque `JWT_SECRET` por uma chave aleatória de pelo menos 32 caracteres. O `.env` é ignorado pelo Git.

4. Insira os dados iniciais:

   ```bash
   npm run db:seed
   ```

   O seed cria um administrador, um funcionário, categorias, autores, livros e associações. Em desenvolvimento, as credenciais padrão são `admin@bookmanager.local` / `admin12345` e `funcionario@bookmanager.local` / `funcionario123`. Configure `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_EMPLOYEE_EMAIL` e `SEED_EMPLOYEE_PASSWORD` antes de executar para substituir os valores padrão. O seed não redefine senhas de contas existentes.

5. Inicie o backend e o frontend:

   ```bash
   npm start
   ```

   A aplicação (incluindo os arquivos estáticos do frontend) ficará disponível em `http://localhost:3000`. Verifique a API em `http://localhost:3000/api/health`.

## Banco de dados e DER

O modelo contém exatamente cinco tabelas. `categorias` possui vários `livros`; `livros` e `autores` se relacionam por `livros_autores`, cuja chave primária composta impede associações duplicadas. Usuários guardam hash bcrypt e o perfil no próprio registro. Veja [docs/der.png](docs/der.png).

## Autenticação e permissões

Faça login para receber um JWT e envie-o como `Authorization: Bearer <token>` nas rotas privadas. O cadastro público cria somente funcionários. Administradores gerenciam usuários; administradores e funcionários podem gerenciar o catálogo. As respostas usam `401` para ausência/invalidade de autenticação e `403` para perfil sem permissão.

O logout é stateless: a interface chama a rota de logout e remove o token do navegador. O token expira em oito horas.

## Rotas principais

Todas as rotas abaixo, exceto cadastro, login e health, exigem JWT.

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/api/health` | Público | Verifica conexão com o banco |
| `POST` | `/api/auth/register` | Público | Cadastro de funcionário (`nome`, `email`, `senha`) |
| `POST` | `/api/auth/login` | Público | Login (`email`, `senha`) |
| `POST` | `/api/auth/logout` | Autenticado | Logout no cliente (JWT stateless) |
| `GET` | `/api/auth/me` | Autenticado | Usuário da sessão |
| `GET` | `/api/dashboard` | Autenticado | Contagem de livros, autores e categorias |
| `GET/POST` | `/api/livros` | Leitura / Catálogo | Listagem e cadastro |
| `GET/PUT/DELETE` | `/api/livros/:id` | Leitura / Catálogo | Detalhe, edição e exclusão |
| `GET` | `/api/livros/:id/autores` | Autenticado | Autores associados |
| `POST` | `/api/livros/:id/autores` | Catálogo | Substitui associações (`autores: [ids]`) |
| `DELETE` | `/api/livros/:id/autores/:autorId` | Catálogo | Remove associação |
| `GET/POST` | `/api/autores` | Leitura / Catálogo | Listagem e cadastro |
| `GET/PUT/DELETE` | `/api/autores/:id` | Leitura / Catálogo | Detalhe com livros, edição e exclusão |
| `GET` | `/api/autores/:id/livros` | Autenticado | Livros associados ao autor |
| `GET/POST` | `/api/categorias` | Leitura / Catálogo | Listagem e cadastro |
| `GET/PUT/DELETE` | `/api/categorias/:id` | Leitura / Catálogo | Detalhe com livros, edição e exclusão |
| `GET/POST` | `/api/usuarios` | Administrador | Listagem e cadastro |
| `GET/PUT/DELETE` | `/api/usuarios/:id` | Administrador | Detalhe, edição e exclusão |

Cadastro de livro recebe `titulo`, `isbn` (opcional), `ano_publicacao`, `categoria_id` e `autores` (lista de IDs, opcional). Cadastro de autor recebe `nome` e `nacionalidade`; categoria recebe `nome` e `descricao`.

## Testes

```bash
npm test
```

Os testes automatizados verificam o esquema com cinco tabelas, autenticação e limites de autorização sem exigir uma instância MariaDB. Para verificar persistência ponta a ponta, configure um banco local, aplique `schema.sql`, execute o seed e use a aplicação.
