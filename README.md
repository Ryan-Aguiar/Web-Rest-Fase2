# ArenaUni — Entrega 2 (Serviços Web com REST)

Sistema de gestão de campeonatos universitários.

| Pasta       | O que é                                                                 |
| ----------- | ----------------------------------------------------------------------- |
| `backend/`  | API REST em Node.js + Express + MongoDB (Mongoose), JWT, bcrypt, Swagger |
| `frontend/` | Interface React + Vite que consome a API                                |

**Grupo e sistema** ArenaUni

## Integrantes

- Ryan Aguiar Moreira
- Pedro Henrique Vidal Alves
- Daniel Victor Carvalho Martins
- João Pedro Nascimento Cavalcanti de Abrantes
- Pedro Isaac Lopes Ramos Souza

## Como rodar (passo a passo)

Pré-requisitos: **Node.js 22.12+** e um **MongoDB** (local com Compass, ou um cluster gratuito no Atlas).

### 1. Backend

```bash
cd backend
npm ci
cp .env.example .env     # no Windows: copy .env.example .env
# configure MONGODB_URI e um JWT_SECRET aleatório no .env
npm run seed             # cria contas e dados em um banco de demonstração
npm run dev              # API em http://localhost:3000
```

- API: `http://localhost:3000/api/v1` (teste: `/api/v1/health`)
- **Swagger:** `http://localhost:3000/docs`
- Gere um segredo local com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
- Execute o seed em um banco de demonstração. Repetir o comando preserva os registros existentes.
- Ao abrir um banco da versão anterior, a API migra a coleção `jogadors` para `jogadores` se o nome novo estiver livre. O usuário do MongoDB precisa ter permissão de renomear a coleção. Se ambas existirem e a antiga contiver registros, a API pede que os dados sejam conciliados antes de iniciar.
- Para o Atlas, use em `MONGODB_URI` a string `mongodb+srv://...` do cluster e libere seu IP em *Network Access*.

### 2. Frontend

Em outro terminal:

```bash
cd frontend
npm ci
npm run dev              # http://localhost:5173
```

Se o PowerShell bloquear `npm.ps1`, use o Prompt de Comando ou `npm.cmd`.

## Usuários de teste (criados pelo `npm run seed`, senha `Arena@123`)

| Perfil                | E-mail                      | O que pode fazer                                      |
| --------------------- | --------------------------- | ----------------------------------------------------- |
| Admin (organizador)   | `organizador@arenauni.demo` | Campeonatos e partidas (CRUD), resultados, dashboard  |
| Comum (capitão Lucas) | `capitao@arenauni.demo`     | Inscrever time, gerenciar **seus** times e elencos    |
| Comum (capitã Marina) | `marina@arenauni.demo`      | Dona de Direito United e Medicina EC (teste do 403)   |

O cadastro público (`/cadastro`) cria apenas capitães. As senhas são guardadas com **bcrypt** no banco; use somente dados fictícios.

Para mostrar no vídeo: no **MongoDB Compass/Atlas**, banco `arenauni`, coleções `usuarios`, `campeonatos`, `times`, `jogadores` e `partidas`. O que for criado na tela aparece lá.

## Endpoints principais (`/api/v1`)

| Recurso     | Rotas                                                                                                   | Acesso |
| ----------- | ------------------------------------------------------------------------------------------------------- | ------ |
| Auth        | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`                                               | público / JWT |
| Campeonatos | `GET/POST /campeonatos`, `GET/PUT/DELETE /campeonatos/:id`, `GET /campeonatos/:id/classificacao`, `/artilharia` | leitura pública; escrita: organizador |
| Times       | `GET/POST /times`, `GET/PUT/DELETE /times/:id`                                                           | JWT (dono ou organizador para alterar) |
| Jogadores   | `GET /jogadores?times=`, `POST /times/:id/jogadores`, `GET/PUT/DELETE /jogadores/:id`                       | leitura pública; escrita: dono ou organizador |
| Partidas    | `GET/POST /partidas`, `GET/PUT/DELETE /partidas/:id`, `POST /partidas/:id/resultado`, `PATCH /partidas/:id/cancelar` | leitura pública; escrita: organizador |
| Geral       | `GET /catalogo`, `GET /dashboard`, `GET /health`                                                        | público / organizador |

As listagens de campeonatos, times e partidas aceitam `page` e `limit` e devolvem `{ data, page, limit, total, totalPages }`. A **classificação** e a **artilharia** são calculadas no MongoDB com *aggregation pipeline*.

### Padrão de erros

```json
{ "message": "Esta camisa já está em uso no time.",
  "erros": [{ "campo": "numeroCamisa", "mensagem": "Esta camisa já está em uso no time." }] }
```

| Status | Quando                                                                                       |
| ------ | -------------------------------------------------------------------------------------------- |
| 400    | Corpo inválido, credenciais em formato inválido ou ID malformado                            |
| 401    | Sem token, token inválido ou expirado (frontend volta ao login)                              |
| 403    | Perfil sem permissão ou time de outro capitão                                                |
| 404    | Rota inexistente ou recurso não encontrado                                                   |
| 409    | Conflito com regra de negócio: e-mail/nome/camisa duplicados, 15 atletas, horário, resultado repetido, exclusão restrita |

## Segurança e regras implementadas no servidor

- **JWT** com expiração de 2 horas (`JWT_EXPIRES_IN`) e middleware de autenticação (401).
- **bcrypt** (`bcryptjs`) para as senhas; o hash nunca sai na API.
- Middlewares de perfil e de dono do time (403).
- Helmet configura os cabeçalhos HTTP e Morgan registra método, caminho, status e tempo da requisição.
- A API valida o formato da requisição antes dos controllers e os schemas do Mongoose validam os documentos persistidos. A listagem e o detalhe de times usam `populate()` para consultar o campeonato.
- E-mail único; nome de time único no campeonato; camisa única no time (índices únicos no MongoDB + checagem na API).
- Elenco de no máximo 15 jogadores; camisa inteira de 1 a 99.
- Partida: times distintos do mesmo campeonato, dentro do período, sem conflito de horário; só agendadas são editadas/excluídas; resultado lançado uma única vez com gols coerentes por time.
- Campeonato: precisa de 4 times para iniciar; encerrado não reabre; inscrições só com campeonato aberto.
- Campeonato, time ou jogador ligado a uma partida com placar registrado tem exclusão bloqueada, inclusive se a partida for cancelada depois. O cancelamento retira a partida da classificação e da artilharia e mantém o placar no histórico.
- As escritas que cruzam coleções são serializadas dentro do processo da API para evitar aceitar duas inscrições acima do limite ou duas partidas no mesmo horário. Esta configuração usa uma instância da API por banco.

## Swagger (`/docs`)

1. Execute `POST /auth/login` com `organizador@arenauni.demo` / `Arena@123` e copie o `token`.
2. Clique em **Authorize**, cole o token e confirme.
3. Execute um GET protegido, como `GET /auth/me`, `GET /times` ou `GET /dashboard`.
4. Para mostrar o **403**: faça login como `capitao@arenauni.demo` e execute `DELETE /campeonatos/{id}` ou `PUT /times/{id}` com o id de **Direito United**.

## Testes

No diretório `backend/`:

```bash
npm test
npm run test:integracao
```

Os testes de integração usam um banco temporário com nome próprio, removido ao final. Por padrão, conectam ao MongoDB local em `127.0.0.1:27017`. Para outra instância, defina `MONGODB_URI_TESTE` com o endereço de um servidor de teste com permissão para criar e remover o banco temporário.

No diretório `frontend/`:

```bash
npm test
npm run build
```

### Postman

Importe `docs/ArenaUni.postman_collection.json`. Com a API iniciada e o seed aplicado, execute a coleção em ordem no Collection Runner. A variável `apiUrl` vem com `http://localhost:3000/api/v1`. Use um banco de demonstração para os testes de criação e exclusão.

## Publicação

1. No MongoDB Atlas, prepare um banco de demonstração e permita a conexão da API em **Network Access**. Se quiser demonstrar a aplicação publicada com o seed, execute `npm run seed` com `MONGODB_URI` apontando para esse banco.
2. No Render, importe o repositório como Blueprint usando o arquivo `render.yaml` na raiz. Preencha `MONGODB_URI` com a URI do Atlas. O Render gera `JWT_SECRET`. Se o frontend ainda estiver em configuração, use `http://localhost:5173` como valor provisório de `FRONTEND_URL`. [Documentação do Render](https://render.com/docs/blueprint-spec)
3. Na Vercel, importe o mesmo repositório, escolha **Vite** e defina `frontend` como **Root Directory**. Defina `VITE_API_URL` com a URL HTTPS da API seguida de `/api/v1` antes de publicar. O arquivo `frontend/vercel.json` permite recarregar páginas internas do React. [Documentação da Vercel](https://vercel.com/docs/frameworks/frontend/vite)
4. Atualize `FRONTEND_URL` no Render com a origem HTTPS da Vercel, sem barra no final. Confirme o funcionamento de `/api/v1/health` e `/docs` na API e teste o login no frontend publicado.

## Repositório GitHub

O repositório reúne `backend/` e `frontend/`. Cada integrante registra sua contribuição com a própria conta. Confira os itens de envio em `docs/ENTREGA2_CHECKLIST.md`.

## Documentos da entrega

- `docs/ENTREGA2_CHECKLIST.md` — conferência de envio.
- `docs/ArenaUni.postman_collection.json` — requisições e cenários do roteiro.
- `docs/ROTEIRO_VIDEO.md` — roteiro de até 5 minutos com os cinco integrantes distribuídos na coluna "Quem".
- `docs/Entrega2_Grupo_ArenaUni.pdf` — versão preenchível com integrantes, contas de teste e campos para os links do repositório e do vídeo.
- `docs/CONTEUDO_PDF_CANVA.md` — conteúdo e orientação para finalizar o PDF no Canva.
