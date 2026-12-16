# API REST da Biblioteca

API em Express para cadastro e autenticação de usuários, gerenciamento de livros e controle de empréstimos. Os dados ficam em `data/library.json` por padrão.

## Executar

```bash
npm install
npm start
```

O ponto de entrada da API é `index.js`, iniciado pelo comando acima. O servidor inicia na porta `3000` (ou na porta definida pela variável `PORT`). Para criar o primeiro administrador, configure `BOOTSTRAP_ADMIN_EMAIL` e `BOOTSTRAP_ADMIN_PASSWORD` antes de iniciar. A senha deve ter pelo menos 8 caracteres. `TOKEN_SECRET` pode ser definido para manter tokens válidos após reinicializações; se omitido, uma chave aleatória é usada a cada execução.

## Perfis e permissões

- **user**: registra-se, consulta o catálogo, solicita empréstimos e consulta seus próprios empréstimos.
- **employee**: gerencia livros e consulta/encerra empréstimos.
- **admin**: possui as permissões de funcionário e pode consultar usuários e alterar seus perfis.

O cadastro público sempre cria usuários com perfil `user`. Endpoints autenticados recebem `Authorization: Bearer <token>`.

## Rotas

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Público | Verifica a API |
| `POST` | `/api/auth/register` | Público | Cria usuário (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | Público | Autentica (`email`, `password`) |
| `GET` | `/api/auth/me` | Autenticado | Consulta o usuário da sessão |
| `GET` | `/api/books?q=termo` | Público | Lista/pesquisa livros |
| `GET` | `/api/books/:id` | Público | Consulta livro |
| `POST` | `/api/books` | Funcionário/admin | Cria livro (`title`, `author`, `totalCopies`, opcional `isbn`) |
| `PATCH` | `/api/books/:id` | Funcionário/admin | Atualiza livro |
| `DELETE` | `/api/books/:id` | Funcionário/admin | Exclui livro sem empréstimos ativos |
| `GET` | `/api/loans` | Autenticado | Lista empréstimos próprios; funcionário/admin veem todos |
| `POST` | `/api/loans` | Usuário | Solicita empréstimo (`bookId`); prazo padrão de 14 dias |
| `PATCH` | `/api/loans/:id/return` | Funcionário/admin | Registra devolução |
| `GET` | `/api/users` | Admin | Lista usuários |
| `PATCH` | `/api/users/:id/role` | Admin | Altera perfil (`user`, `employee` ou `admin`) |

As respostas são JSON. Erros seguem o formato `{ "error": "mensagem" }`.

## Testes

```bash
npm test
```
