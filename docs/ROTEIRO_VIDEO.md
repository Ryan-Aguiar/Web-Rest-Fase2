# Roteiro do vídeo da Entrega 2

**Grupo e sistema:** ArenaUni. **Duração planejada:** 4 min 50 s, com 10 s de margem.

Prepare uma execução com o seed, frontend, Swagger e Compass no banco `arenauni`. Abra a aba Network do navegador para mostrar os códigos HTTP. A senha das contas de demonstração é `Arena@123`. Separe o identificador de um campeonato e uma partida agendada da Copa Universitária 2026.

| Tempo | Quem | O que demonstrar |
| --- | --- | --- |
| 0:00–0:20 | Ryan Aguiar Moreira | Apresentar o grupo, o ArenaUni e a arquitetura. A interface React chama a API Express, que grava no MongoDB. |
| 0:20–0:55 | Daniel Victor Carvalho Martins | Mostrar as pastas do backend, coleções relacionadas e índices únicos de e-mail, nome de time no campeonato e camisa no elenco. |
| 0:55–1:45 | Pedro Henrique Vidal Alves | Entrar como capitão. Inscrever um time em **Intercursos de Futsal**, adicionar um atleta e repetir a mesma camisa em outro cadastro. Mostrar o 409 na rede e a mensagem no campo. Atualizar a consulta no Compass para mostrar os registros criados na tela. |
| 1:45–2:15 | João Pedro Nascimento Cavalcanti de Abrantes | Mostrar a segunda página de campeonatos e filtrar por modalidade. No Compass, mostrar que o campo `senhaHash` da conta de demonstração guarda um hash bcrypt. |
| 2:15–3:20 | Pedro Isaac Lopes Ramos Souza | Entrar como organizador. Usar dois times da **Copa Universitária 2026**, que já está em andamento. Tentar agendar no horário de uma partida existente de um deles, mostrar o 409 e usar um horário livre. Lançar um resultado com um gol e mostrar a classificação e a artilharia atualizadas. |
| 3:20–4:25 | João Pedro Nascimento Cavalcanti de Abrantes | No Swagger, executar `GET /auth/me` sem token para mostrar o 401. Fazer login como capitão, clicar em **Authorize** e repetir o GET para mostrar 200. Com o mesmo token, executar `DELETE /campeonatos/{id}` para mostrar o 403 da API. |
| 4:25–4:50 | Daniel, Pedro Henrique, João Pedro e Pedro Isaac | Mostrar repositório, contribuições, README e contas de teste. Encerrar. |

Na edição, mantenha a fala de cada integrante e confira a duração do arquivo exportado.
