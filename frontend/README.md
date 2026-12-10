# ArenaUni — Frontend (React + Vite)

Interface React do ArenaUni, conectada à API REST da pasta `../backend`.

## Como rodar

Pré-requisito: Node.js 22.12 ou superior. **Suba o backend antes** (veja o README da raiz).

```bash
npm ci
npm run dev
```

Abra `http://localhost:5173`. Em desenvolvimento, o Vite encaminha `/api` e `/docs` para `http://127.0.0.1:3000`. Para outra porta, configure `VITE_PROXY_TARGET` em `.env`.

Para publicar o frontend separado da API, defina `VITE_API_URL` (por exemplo `https://sua-api.onrender.com/api/v1`) antes de `npm run build`. Na Vercel, `vercel.json` configura o redirecionamento das rotas internas para `index.html`.

## Como o frontend fala com a API

- `src/services/api.js` é o único ponto de contato com o servidor e mantém a mesma interface que as páginas já usavam (`api.listarTimes`, `api.salvarJogador` etc.).
- Todas as requisições enviam `Authorization: Bearer <token>` quando há sessão.
- Uma resposta **401** em rota protegida limpa a sessão e retorna ao login. Credenciais incorretas exibem o erro na própria tela.
- Erros **400/409** chegam como `{ message, erros: [{ campo, mensagem }] }`; `applyServerErrors` (em `components/ui.jsx`) mostra cada mensagem no campo correspondente do formulário.
- Erros **403** da API aparecem como mensagem no formulário/ação que o disparou.
- A sessão (token JWT de 2 horas) fica em `localStorage` na chave `arenauni:session:v1`.

## Telas e rotas

| Rota                      | Página                                 | Acesso                 |
| ------------------------- | -------------------------------------- | ---------------------- |
| `/`                       | Campeonatos, filtros e paginação       | Público                |
| `/login`, `/cadastro`     | Login e cadastro de capitão            | Público                |
| `/campeonatos/:id`        | Classificação, partidas e artilharia   | Público                |
| `/campeonatos/novo`       | Criar campeonato                       | Organizador            |
| `/campeonatos/:id/editar` | Editar campeonato                      | Organizador            |
| `/partidas`, `/partidas/:id` | Listagem e detalhe de partidas      | Público                |
| `/partidas/nova`, `/partidas/:id/editar`, `/partidas/:id/resultado` | Agendar, reagendar, lançar resultado | Organizador |
| `/times`, `/times/:id`    | Listagem e detalhe de times            | Autenticado            |
| `/times/novo`             | Inscrever time                         | Capitão ou organizador |
| `/times/:id/editar`       | Editar time e elenco                   | Dono ou organizador    |
| `/dashboard`              | Resumo e agenda                        | Organizador            |
| `/demonstracao`           | Contas de teste, modos lento/falha, link do Swagger | Público   |

A segurança real está na API: as rotas do frontend só melhoram a experiência.

## Testes

```bash
npm test      # regras puras de domínio usadas no formulário de resultado
npm run build
```
