# O que muda no servidor

Começa pela notícia boa: **quase nada**. Busca, filtro, ordenação, "ver mais", abertura do livro, os estados vazios e as prateleiras acontecem todos sobre a lista que `GET /books` já entrega inteira e o Pinia guarda. Ter o acervo inteiro em memória é o que torna isso possível, e é por isso que o redesign do catálogo não precisa de endpoint novo.

## 1. O campo fantasma sai do tipo

```ts
// src/types/index.ts
quem_user_id?: { _id: string; name: string; avatar_url?: string }
//                                          ^^^^^^^^^^^^^^^^^^^^
```

`avatar_url` nunca teve valor: não há upload, não há Gravatar, não há nada gravando esse campo. Ele existe só no tipo, e por isso o desenho antigo do filtro mostrava rosto de quem mencionou — um rosto que nunca ia aparecer.

Tire o campo do tipo. Onde havia avatar, a interface mostra o **nome**, que é verdade. Se um dia houver foto, o campo volta junto com o upload que o preenche.

**Feito na fatia 7:** saiu do tipo no front, do model `User` e dos dois `populate` de `/books`. Documentos antigos que ainda tenham o campo não vazam na resposta.

## 2. Preferência de formato em `users/me`

A pessoa desmarca "Mangá" em **O que você quer ver** e isso vale em todos os aparelhos, sem remarcar:

```
GET  /users/me        → { ..., hidden_midias: ["Mangá"] }
PATCH /users/me       ← { hidden_midias: ["Mangá"] }
```

O `PATCH /users/me` já existe no `ecos-api`, mas hoje só aceita `name` e responde 400 sem ele. A mudança é estender a rota: `hidden_midias` opcional, validado contra os formatos que existem, e `name` deixa de ser obrigatório. O campo também entra no model `User`.

Até a fatia 7 a preferência fica guardada no aparelho (fatia 4); na fatia 7 ela passa a ir para `users/me`, levando junto o que já estava salvo localmente.

**Como ficou (fatia 7):**

```
POST  /auth/verify   → { user: { …, hidden_midias? } }
GET   /users/me      → { user: { …, hidden_midias? }, permissions: { books: ["create", "read", …], … } }
PATCH /users/me      ← { name?, hidden_midias? }   → o usuário, com a lista guardada
```

- **Ausente não é vazio.** Sem `hidden_midias`, a conta nunca escolheu. `[]` quer dizer "não escondo nada", e isso também é uma escolha.
- **Formato que não existe mais** (renomeado ou removido) é descartado, não recusado. A resposta traz a lista guardada, e o aparelho adota essa lista. Assim uma escolha antiga nunca trava a sincronia.
- **A escolha do aparelho tem dono:** a conta que estava dentro quando ela foi feita, ou ninguém, se foi feita fora da conta.
- **Ao entrar,** a conta que nunca escolheu herda a escolha do aparelho só se for dela; escolha de outra conta ou feita fora da conta não sobe, e a conta começa sem nada escondido. Se a conta já escolheu, a conta vale. A exceção é uma mudança feita neste aparelho que ainda não chegou à conta: ela fica guardada com a conta a que pertence e sobe primeiro. Pendência de outra conta nunca é mandada para esta.
- **Ao sair,** a escolha fica no aparelho, com o mesmo dono.
- **Nível e identidade** (`_id`, nome, e-mail, nível) vêm do `users/me` a cada sessão, não só do login: uma promoção vale na próxima visita, e uma conta recriada com outro `_id` não fica com o antigo.
- **Salvar:** vários cliques seguidos viram um save só, e os saves vão um de cada vez.
- **`permissions`** é a matriz do próprio nível, lida da coleção `Permission`. O painel esconde o que o nível não pode fazer; quem decide cada pedido continua sendo o servidor.

Aplicado no cliente, sobre a lista já carregada. O servidor guarda, não filtra — filtrar no servidor quebraria o cache do Pinia e obrigaria a recarregar a cada mudança de preferência.

## 2b. "Quero ler" e "Lido"

O `COPY.md` e o `IA.md` contam com os dois botões ("Guardar em Quero ler", "Marcar como lido") e com Meus livros mostrando o que a pessoa guardou. Nada disso existe hoje, nem no cliente nem na API, e vai ser implementado. É estado por pessoa que precisa persistir, então o contrato (onde o dado mora, quais rotas, o que vê quem não entrou na conta) é proposto e aprovado antes da fatia 5, que é onde os botões aparecem.

**Contrato aprovado (fatia 5):**

```
GET    /users/me/reading          → [{ book_id, status, updated_at }]     (só a própria pessoa)
PUT    /users/me/reading/:bookId  ← { status: "quero_ler" | "lido" }      (grava ou troca)
DELETE /users/me/reading/:bookId  → 204                                  (tira da lista; repetir não dá erro)
GET    /books/:id/reading         → { quero_ler: N, lido: M }            (público, só totais)
```

- Coleção `ReadingStatus` (usuário, livro, estado, data), com índice único por pessoa e livro: **um estado por livro**; marcar como lido tira de "Quero ler".
- Quem não entrou vê os botões; o clique leva ao login e o link mágico volta para o livro (só caminhos internos).
- Sem internet ou com a plataforma fora, os botões desligam junto com "Adicionar" (escrita).
- Apagar um livro apaga as marcações dele.
- Cada troca de estado grava um `ReadingEvent` (`user_id`, `book_id`, `from`, `to`, `at`) pelo `PUT` e pelo `DELETE`; é a data das conquistas de leitura. Sai com o livro e com a pessoa.
- A tela Meus livros mostrando essas listas fica para depois (tela sem fatia).

## 3. O que **não** precisa de migração

Eu tinha previsto no inventário um script para tirar "Mangá" e "HQ" de `categoria`, supondo que `midia` e `categoria` estivessem brigando. **O catálogo real não tem essa colisão**: os livros usam os dois eixos direito — `midia` é Livro (67), Mangá (15) ou HQ (5), e `categoria` é um dos nove gêneros. Não rode migração nenhuma. Se aparecer um registro fora disso no futuro, é validação de entrada, não migração.

## 4. Painel do clube: fica e melhora

A tela de permissões continua, e é para ela existir que o painel existe: a alternativa é editar papel de membro direto no banco, às cegas. O painel ganha o visual novo. A paginação numerada, prevista aqui, saiu na fatia 7: o painel usa o mesmo "Ver mais" do resto do app (`componentes/ListFooter.md`).

## 5. Autenticação

Entrada por link mágico (Supabase), sem senha. Um link vencido é o caso normal, não uma falha do sistema (fatia 6):

- O callback não sabe se o link venceu ou se é inválido, então diz "Não foi possível entrar com esse link. Ele pode ter vencido." em vez de afirmar "expirou".
- O e-mail que pediu o link fica guardado no aparelho (`localStorage`, porque o link abre em uma aba nova) por no máximo 1 hora, a validade do link. Ele é apagado quando o login dá certo ou quando o reenvio é usado. Com ele, a tela oferece **Enviar outro link para fulano@…** e **Usar outro e-mail**; sem ele, **Pedir outro link**.
- "Enviamos outro link" só aparece depois que o reenvio foi feito de verdade. O sistema não envia sozinho.
- Quando o link funcionou mas a plataforma não respondeu, o callback diz isso e não pede outro link (veja `COPY.md`).
- Mensagens do servidor que chegam à tela seguem o `COPY.md`: sessão vencida é "Sua sessão venceu. Entre de novo.", falta de permissão é "Você não tem permissão para isso."
- **Token recusado (401):** toda chamada passa pelo `apiFetch`. O token vem do Supabase, que renova o que está para vencer. Um 401 renova uma vez, e as chamadas que falharam juntas dividem essa renovação; cada uma é reenviada uma vez. Renovação recusada, ou token novo recusado de novo, encerra a sessão. Sem internet ou com o Supabase fora, a sessão fica.
- **Sessão encerrada sem "Sair"** (renovação recusada, conta bloqueada, saída em outra aba): aparece "Sua sessão venceu. Entre de novo." e, em página que exige login (`meta.signedIn`), a pessoa vai para o login com o caminho de volta. No catálogo, ela fica onde está.

## 6. Dados que faltam, e o que fazer com eles

No levantamento feito para o estudo: 18 de 87 livros sem `cover_url`, 23 sem `page_count`, 10 sem `published_year`, 18 sem `porque`, e todos os importados com a **mesma** data de entrada (vieram de uma importação só). Os números mudam com o acervo; que sempre vai faltar algo em parte dele, não.

Nada disso é bug e nada disso deve ser preenchido com valor inventado. O servidor devolve o campo ausente; a interface já sabe o que dizer em cada caso (veja `COPY.md`). A única coisa que a ausência da data de entrada proíbe é ordenar por "mais recentes" — o campo só passa a significar alguma coisa depois da primeira adição feita pelo site.

## 7. Filtro por URL

Os filtros viram query no catálogo (veja `IA.md`). As rotas `/midia/:slug`, `/categoria/:slug`, `/autor/:slug` e `/mencao/:slug` ganham redirect permanente para a query equivalente: elas já circularam no grupo e não podem quebrar.

## 8. Níveis e pessoas do clube (fatia 8)

- **Rótulo, não chave.** `viewer` passa a aparecer como **Visitante**. A chave da API, o enum e a coleção `Permission` não mudam.
- **Vínculo vira permissão.** Recurso novo `claim` em `RESOURCES` e em `CONFIGURABLE` (`create`, `update`). Semente padrão: `update` para Administrador e Editor, `create` só para Administrador, nada para Visitante. `POST` e `DELETE /users/me/claim` exigem `claim: update`. A semente do boot insere as linhas novas sem tocar nas que já existem.
- **Quem mencionou, sem coleção nova.** Um livro é creditado a uma conta (`quem_user_id`) ou a um marcador sem dono (`quem_nome`). Livro novo sem escolha sai creditado a quem cadastra, e `quem_nome` deixa de ser obrigatório. `utils/bookPerson.ts` decide:
  - marcador existente (pela normalização dos slugs) mantém a grafia e o dono;
  - grafia quase igual é recusada (409);
  - nome novo exige `claim: create` e não pode repetir um marcador nem o nome de uma conta que já vinculou; o nome de uma conta que ainda não vinculou vira marcador, que ela pode vincular depois.
- **`GET /books/people`** (`books: create`) devolve, para o campo "Mencionado por", as contas que já vincularam um nome e os marcadores ainda sem vínculo. A conta que ainda não vinculou fica de fora, para não aparecer duas vezes ao lado do próprio marcador; se o livro já estiver creditado a ela (ou for um livro novo, que começa creditado a quem cadastra), o formulário mostra esse valor atual mesmo assim.
- **`GET /users/me`** devolve `claim_match`: o marcador sem dono com o nome da conta, para o "É você?" do formulário. Só vem para quem tem `claim: update`.
- **Desfazer o vínculo** solta só os livros do marcador reivindicado; livro creditado direto à conta continua dela.
- **Capas e sinopses vira permissão.** Recurso novo `enrichment` (`update`), padrão Administrador e Editor. `/admin/books/enrich`, `/status` e `/history` saem do `adminOnly` do router de admin e passam a exigir `authorize('enrichment', 'update')`. O `/books/:id/enrich` do formulário continua em `books: update`, e o histórico de vínculos continua só do Administrador.
- **Remover um livro** apaga as marcações de leitura dele (já é assim, §2b); o texto da confirmação passa a dizer isso.

## 9. Suspender e remover contas

Só o Administrador, e nunca na própria conta. Como só um Administrador com acesso chega a essas rotas, sempre sobra pelo menos um.

```http
PATCH  /users/:id/status  ← { status: "active" | "suspended" }  → o membro, com o estado
DELETE /users/:id                                                → { removed, books }
```

- **Suspender** vale na hora: toda requisição da conta recebe 403 com `code: "account_suspended"`, e o Supabase recusa entrar e renovar o token (`ban_duration`). Reativar desfaz os dois. A conta, os livros e a lista de leitura continuam.
- **Remover** apaga a conta no Supabase e no `ecos-api`. Os livros ficam: os creditados à conta ganham o nome dela como marcador (`quem_nome`), e os de um nome vinculado voltam para esse nome. Saem junto a lista de leitura, os favoritos, o histórico de leitura, as conquistas e os dias de acesso; o histórico de vínculo continua. A pessoa pode voltar pelo mesmo e-mail, como Visitante nova.
- **Conta nova só com conta real no Supabase:** no primeiro acesso, a API confirma que a conta existe antes de criá-la. O token de uma conta removida ainda vale por até 1 hora e não pode trazê-la de volta.
- **Token:** a API exige `aud = authenticated`, o `iss` do projeto e um e-mail.
- **No front:** a conta suspensa sai da sessão com "Esta conta está suspensa." e vai para o catálogo se estiver numa página com login. O Supabase envia o link mágico mesmo para a conta suspensa e só o recusa quando ele é usado (`user_banned`): o callback mostra a mesma frase, sem oferecer outro link. Em Membros, "Gerenciar acesso" abre a linha com suspender ou reativar e remover, cada um com confirmação, e a conta suspensa leva a etiqueta âmbar "suspensa".
- **Chaves:** a API usa a secret key (`SUPABASE_SECRET_KEY`) só no servidor, para o admin do Auth; o front e o keepalive usam a publishable key.

## 10. O catálogo no aparelho

O aparelho guarda **uma** cópia do catálogo (`books`, com a hora em que veio da API) para mostrar na hora e sem internet. Ela nunca vence e nunca é a verdade: a cada visita o app pergunta à API se mudou.

- **Como:** `GET /books` vai com `cache: 'no-cache'`, e a API responde com `ETag` e `Cache-Control: no-cache`. O próprio navegador manda o `If-None-Match`; catálogo sem mudança volta `304`, sem corpo, e o navegador entrega a cópia que já tinha. Medido na API real: 55 KB comprimido quando muda, 0 bytes de corpo quando não muda.
- **Quando:** ao abrir o app (antes de esperar a sessão, porque o catálogo é público), quando a aba volta a ficar visível depois de 10 minutos, quando a conexão volta, e depois de uma mudança feita no próprio aparelho. Uma busca em andamento serve a todos que pedirem ao mesmo tempo.
- **Plataforma fora ou sem internet:** a cópia continua na tela, e o aviso diz de quando ela é ("a lista de ontem").
- **O que decide uma ação vem da API, nunca da cópia:** os nomes livres para vincular (`available_names` em `GET /users/me/claim`) e quantos livros perdem um subgênero antes de removê-lo (`GET /subgeneros/:id/usage`).
- **Por que não um prazo:** o antigo cache de 7 dias (com uma segunda cópia sem prazo nenhum) escondia livro novo, edição, remoção e vínculo feitos em outro aparelho. A revalidação custa uma requisição de cabeçalhos por visita; no plano grátis do Render (5 GB/mês de saída) isso não chega perto do limite.
- **Se o clube crescer muito:** o `304` ainda consulta o banco para calcular a `ETag`. Uma versão do catálogo, incrementada a cada escrita, responderia `304` sem ler os livros.

## 11. Capa e dados (fatia 9)

A busca deixa de depender de um livro salvo e deixa de gravar sozinha. Quem grava é o formulário, com os valores que a pessoa conferiu. Com isso, "o que é gravado é o que foi visto" vale por construção.

### Busca nova

```http
POST /books/enrich/search   ← { title, author, isbn? }
                            → { source: "google_books" | "open_library" | null, candidates: [...] }
                            → 503 quando nenhuma das duas fontes respondeu (a vista mostra o V5)
```

- Exige `books: create` **ou** `books: update` (quem cadastra e quem edita). Mantém o `enrichmentRateLimit`.
- Até 5 candidatos (`maxResults=5` no Google, `limit=5` na Open Library). Cada um: `volume_id`, `title`, `authors`, `publisher`, `published_year`, `page_count`, `language`, `synopsis`, `cover_url`, `isbn`.
- `language`: o Google devolve `volumeInfo.language` por edição (`pt-BR`, `en`). A Open Library devolve a **obra**, com as línguas e os ISBNs de todas as edições; o servidor só devolve `language` e `isbn` dela quando há um só (um de vários seria de uma edição qualquer). O front mostra o nome ("Português").
- Ordem das estratégias: ISBN (só se veio na consulta), título e autor em português, título e autor sem idioma, e a Open Library como reserva. Devolve os candidatos da primeira estratégia que achar algo, na ordem da fonte. Título e autor vão ao Google em texto simples: em 2026-10-03, com a chave, ele devolvia zero para qualquer consulta com `intitle:`, `inauthor:` ou `isbn:` (estudo `rca/2026-10-03-ecos-api-busca-de-capa-e-dados/`). A Open Library é pedida com `fields=`: sem isso não vêm ISBN, editora, primeira frase nem páginas.
- `isbn` na consulta vem só do que a pessoa digitou. O ISBN que veio de uma busca anterior não é usado como chave (ver `isbn_source`).

### O que sai

Cada item sai junto com quem ainda o usa, para nenhum commit deixar uma tela ou uma salvaguarda sem par: as duas rotas na 9g (com o `BookEnrichmentPanel`), a busca em lote e a trava manual na 9h (a trava protege a busca em lote até ela sair).

- `POST /books/:id/enrich` e `POST /books/:id/enrich/apply`. Só o `useBookEnrichment` usava as duas.
- A busca em lote: `POST /admin/books/enrich`, `GET /admin/books/enrich/status`, `GET /admin/books/enrich/history`, o modelo `EnrichmentRun` e o recurso `enrichment` (em `RESOURCES`, `CONFIGURABLE` e na semente). A seção 8 deixa de valer no item "Capas e sinopses vira permissão". A semente do boot apaga as linhas `enrichment` da coleção `Permission`.
- A trava manual: o campo `manually_edited_at` sai do modelo, e `hasEnrichmentEdit` e a parte `enrichmentEdited` de `markBookEdit` saem de `utils/bookEdit.ts`. O histórico de edição (`edit_history`) continua.

### O que entra

- **`isbn_source`** no livro: `"person"`, `"search"` ou ausente. O formulário manda `"search"` quando o ISBN veio da busca e não foi mexido; qualquer ISBN digitado ou alterado à mão vira `"person"`. Se o `PATCH` trouxer um ISBN diferente do salvo sem `isbn_source`, o servidor grava `"person"`. Ausente quer dizer origem desconhecida e conta como não confirmado. Sem migração: os ISBNs já gravados ficam sem origem.
- **`cover_source` vindo do formulário.** Hoje, trocar a capa num `PATCH` grava `"manual"`. Passa a aceitar `"google"` ou `"openlibrary"` no payload quando a capa veio da busca; sem isso, continua `"manual"`.

### O que sai do livro

- **`google_books_id`** sai do modelo, da validação e das respostas, e a subida da API apaga o campo dos livros já gravados (`migrations/book-google-id.ts`). O dono (2026-10-02): "o catálogo é um acervo do clube do livro, não é um acervo do google ou extensão dele" e "nunca foi a intenção criar essa relação". O `volume_id` da busca serve para escolher um resultado na vista; não é gravado.

### Atribuição

Só onde o sistema mostra algo do Google: os resultados da busca e a capa. O dono (2026-10-02): "se o google exige atribuição, que fique onde de fato usa coisa deles: resultados de busca; capa". A sinopse não leva atribuição; o dono: "sinopse, não pode se valer disso... entra na questão da cópia de texto".

A página do livro mostra a atribuição quando o endereço da capa é do Google Books (`books.google.com`). O endereço é o que guarda a origem da capa; `cover_source` não serve para isso (em 2026-10-02, 63 das 75 capas do acervo estavam sem `cover_source`). Trocar a capa por outra tira a atribuição sozinho. Não precisa de campo novo.

**Diretrizes de marca (conferidas em 2026-10-02, developers.google.com/books/branding):** o logo "powered by Google" junto dos resultados ("must appear adjacent to these results"), e cada livro mostrado com um link para a página dele no Google Books. Na página do livro, o link usa o `id` que o próprio endereço da capa traz. "You must not alter results": vale para os resultados como a API devolve (a vista não reordena nem reescreve); o que a pessoa escolhe e edita passa a ser dado do livro (leitura do dono e do estudo, 2026-10-02).

## 12. Destaque do clube (fatia 8h)

- **Dado.** `Book.featured`: subdocumento `{ by, at }` (quem marcou e quando) ou `null`. Só o estado atual; marcar e desmarcar não deixam histórico (dono, 2026-11-27).
- **Permissão.** Recurso novo `featured` em `RESOURCES` e em `CONFIGURABLE` (só `update`). Semente padrão: `update` para Administrador e Editor, nada para Visitante. A semente do boot insere as linhas novas sem tocar nas que já existem.
- **Rota.** `PATCH /books/:id/featured` com corpo `{ "featured": true | false }` e mais nenhum campo; exige `featured: update`. O `PATCH /books/:id` comum recusa `featured`, então editar o livro não marca destaque.
- **Resposta pública.** `GET /books`, `GET /books/:id` e as respostas de escrita trazem `featured` como booleano. Quem marcou não sai do servidor: a tela não mostra essa informação.
- **Filtro.** "Só destaques do clube" filtra a cópia do catálogo no aparelho; a API não ganha filtro.

## 13. Leitura do clube

- **Dado.** `Book.clubReading`: subdocumento `{ month, rating }` ou `null`. `month` é `AAAA-MM`; `rating` vai de 0,5 a 5, em meios, ou `null` enquanto o clube não deu nota. Um campo só: ler o livro de novo não muda nada ("não vejo necessidade ou sentido em controlar isso via código", dono, 2026-11-27).
- **Permissão.** Recurso próprio `clubReading` em `RESOURCES` e em `CONFIGURABLE` (só `update`), separado de `featured`. Semente padrão: `update` para Administrador e Editor, nada para Visitante.
- **Rota.** `PATCH /books/:id/club-reading` com corpo `{ "clubReading": { "month": "AAAA-MM", "rating": 4.5 } }` ou `{ "clubReading": null }`, e mais nenhum campo; exige `clubReading: update`. Criar e editar livro pelas rotas comuns recusam `clubReading`.
- **Resposta pública.** `clubReading` sai só com `month` e `rating`.
- **Filtro.** "Só leituras do clube" filtra a cópia do catálogo no aparelho; a API não ganha filtro.

## 14. Livro repetido

`POST /books`, `PUT` e `PATCH /books/:id` e `PATCH /users/me/books/:id` recusam o livro que já está no catálogo (nas edições, só quando o título ou os autores mudam, comparando com os outros livros): mesmo título e mesmos autores, em qualquer ordem, com o título comparado pelo `titleKey` de `utils/global.ts` (sem diferença de maiúsculas, acentos, espaços e pontuação, e preservando letras de qualquer alfabeto; título sem letras nem números nunca é dado como repetido). O formato não conta. A resposta é `409` com `{ error: 'O livro "{título}" já está no catálogo.', book: { _id, titulo } }`, só esses dois campos do livro. No front, `toApiError` transforma essa resposta em `DuplicateBookError`, e a gaveta do livro mostra o aviso com "Ver o livro", que pede a confirmação de sair quando há algo preenchido e leva à página do livro que já existe. A trava protege também o "Tentar de novo" depois do limite de espera, quando o primeiro pedido pode ter criado o livro sem a resposta chegar.

## 15. Conquistas

Estudo e decisões: `rca/ecos/2026-11-27-ecos-literarios-conquistas` (fora do repo). Cada pessoa vê só as próprias conquistas.

**Dados.**

- `UserAchievement`: uma linha por pessoa e medalha (`user_id`, `key`, `unlocked_at`, `count`, `progress`, `seen_at`, `announced_at`), única por `(user_id, key)`. A chave é `<conquista>_<cor>` (`copper`, `silver`, `gold`). Medalha ganha nunca sai.
- `UserVisit`: um dia de acesso por pessoa (`day` em Brasília, `night`, `dawn`, `days_since_previous`), gravado pelo `authenticate`.
- Definições em código (`src/constants/achievements.ts` da API): 90 conquistas, 112 medalhas; nome, família e descrição em português vêm da API.

**Rotas.**

```
GET   /users/me/achievements        → { earned, locked, hidden }
POST  /users/me/achievements/:key   ← { ref? }                → { earned }
PATCH /users/me/achievements/seen       ← { keys: string[] }   → { seen: N }
PATCH /users/me/achievements/announced  ← { keys: string[] }   → { announced: N }
```

- `GET` avalia e grava antes de responder. `earned`: `{ key, achievement, name, family, difficulty, description, unlocked_at, count, seen, announced }`. `locked`: as visíveis ainda não ganhas, com `value` e `threshold`, menos De volta e Colecionador, que saem sem progresso. A família Legado (Jurássico, Pioneira e Primeira do clube) só aparece em `earned`, nunca em `locked` nem em `hidden`. `hidden`: só a quantidade de medalhas ocultas não ganhas; nome e critério delas não saem.
- `POST` só para as 18 conquistas de tela (`:key` é a chave da conquista, sem a cor); outra chave dá 404. Onde encontrar, Mensageiro do clube e Sua vez de ecoar mandam o livro em `ref` (id de livro do catálogo; sem ele, 400; fora do catálogo, 404). Garimpo conta o dia pelo relógio do servidor. Toque no logo e Indeciso contam a sequência na tela e chamam a rota uma vez. A resposta traz as medalhas ganhas agora, inclusive as que a de tela liberou em seguida.
- `PATCH /seen` marca como vistas só as chaves que a seção mostrou, e também como anunciadas as que ainda não estavam (quem viu na seção não recebe o aviso depois).
- `PATCH /announced` marca como anunciadas as medalhas ganhas que ainda não estavam: o aviso aparece uma vez por conta, em qualquer aparelho. Registro antigo sem `announced_at` conta como não anunciado.
- Repetível (De volta, por exemplo): quando a contagem cresce, `seen_at` e `announced_at` voltam a nulo, e o aviso e o "Nova" voltam.
- Limites por minuto: 120 pedidos de conta nas quatro rotas (`authRateLimit`); `POST` e os dois `PATCH` também no de escrita, 30 (`writeRateLimit`).

**No front** (`src/composables/achievementSync.ts`). Chamar o `GET` ao abrir o app e depois de salvar livro, marcar leitura, favoritar e vincular nome; se uma dessas leituras falha com as conquistas da conta já carregadas, a seção continua com o que tinha, e só a leitura que falha sem nada carregado mostra o erro com "Tentar de novo". O aviso mostra as de `earned` com `seen: false` e `announced: false` e, ao pôr o aviso na pilha, manda as chaves ao `PATCH /announced`. Quem marca como vista é a seção Conquistas, ao mostrar as linhas (`PATCH /seen`). O `POST` de tela sai pelo `unlockScreenAchievement`, que não repete chamada: sem livro, pula a conquista já ganha (nenhuma medalha dela em `locked`) e manda uma vez por dia; com livro, manda cada livro uma vez na sessão, mesmo com a conquista ganha, porque Sua vez de ecoar se repete. Sem internet, guarda o uso e manda quando ela volta; a troca de conta esquece o que foi mandado e guardado. Gatilhos da moldura (`src/composables/screenAchievements.ts`): Na tela inicial (`display-mode: standalone`) e Sem sinal (evento `offline`, ou a conta entra sem internet) pelo `startFrameAchievements`; Paciência quando a pilha mostra "Ainda carregando"; Página perdida ao abrir a página que não existe; Toque no logo no sétimo toque seguido, no logo do topo e no da lateral, e a sequência zera depois de 1,5 s sem toque. Gatilhos da busca do catálogo (`BooksView` com `watchCatalogSearch` e `openFromSearch`): Busca no vazio quando há termo, o catálogo carregou e nada aparece; Data de fundação quando o termo é "15/05" ou "15 de maio", sem diferença de caixa ou espaço; Achado quando um livro abre da lista com busca (o `BooksGrid` emite `open`). Ordem, filtros e lista: Outra ordem a cada troca de ordem com o catálogo aberto (abrir já ordenado não conta); Indeciso na quinta troca seguida, e a sequência zera depois de 10 s sem trocar ou ao sair do catálogo; Garimpo com filtro ligado, inclusive ao chegar por um link de gênero (o servidor conta os dias); Até o fim quando o "Ver mais" chega ao último livro (o `BooksGrid` emite `end`; lista curta, sem "Ver mais", não conta). Eco da semana (`openEco` e `watchEcoOfTheWeek`): Ouvido atento ao abrir o cartão do eco, e Eco de segunda junto quando é segunda-feira, o primeiro dia da semana do `useEcoOfTheWeek`; o cartão só aparece na grade fora do celular. Sua vez de ecoar quando o eco da semana é um livro mencionado pela conta (`quem_user_id`), com o livro no `POST`, já ao abrir o catálogo e de novo quando a conta muda. Página do livro: Onde encontrar ao abrir um link de Onde encontrar, com o livro no `POST`; Mensageiro do clube quando o compartilhar dá certo (o `ShareButton` emite `shared` depois da folha do celular ou da cópia do link; folha fechada ou cópia que falha não contam), com o livro; Fantasma (`watchMissingBook`) quando o id tem o formato de id de livro (24 caracteres hexadecimais), o livro não está no catálogo e o catálogo veio da API nesta sessão, sem carga em curso nem erro (a cópia do aparelho, sem internet, não basta, porque pode ser antiga); id mal formado é só "não encontrado".
