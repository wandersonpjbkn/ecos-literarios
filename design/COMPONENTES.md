# Componentes

Onze componentes, um arquivo cada em `componentes/`. Cada um traz as regras, os estados
(inclusive o vazio) e o que o consumidor precisa fornecer. Os previews ao vivo estão no
design system; aqui está o texto, que é o que decide implementação.

| Componente | O que é | Fatia |
| --- | --- | --- |
| [Button](componentes/Button.md) | Quatro pesos, um primário por tela | 1 |
| [FilterChip](componentes/FilterChip.md) | Filtro rápido e etiqueta do que está aplicado | 3 |
| [CoverBlock](componentes/CoverBlock.md) | O lugar da capa, nos três estados do acervo | 2 |
| [BookCard](componentes/BookCard.md) | A célula da grade: título, autor, quem mencionou | 2 |
| [QuoteBlock](componentes/QuoteBlock.md) | O que alguém escreveu — e quando não escreveu | 5 |
| [FilterDrawer](componentes/FilterDrawer.md) | A gaveta sobre o catálogo | 4 |
| [ListFooter](componentes/ListFooter.md) | "Você está vendo 23 de 87" + ver mais | 3 |
| [EmptyState](componentes/EmptyState.md) | Sem resultado, sem conteúdo, fora do ar | 6 |
| [NavRail](componentes/NavRail.md) | Os três destinos, no desktop | 3 |
| [TabBar](componentes/TabBar.md) | Os mesmos três, no celular | 3 |
| [Avatar](componentes/Avatar.md) | A inicial de quem é do clube, e a da sua conta | 8g |

## Controles de formulário

Cada navegador pinta `select` e caixa de marcar do seu jeito, então nenhum controle nativo aparece cru. A forma vem de uma pílula só (`BasePill`: tamanho, borda, foco, desabilitado), e os controles montam em cima dela:

- `AppButton`: os quatro pesos do [Button](componentes/Button.md).
- `AppSelect`: lista própria (`listbox`) para escolha única, como a ordenação; setas, Home/End, Enter, Esc e letra inicial.
- `AppCheck`: caixa ou rádio desenhados sobre o input nativo transparente. Desabilitado, fica cinza, como a pílula desabilitada.
- `CheckRow`: a linha de caixa de marcar do app inteiro (filtro, formatos, permissões, busca de capa e dados): caixa, rótulo, detalhe opcional embaixo e contagem opcional à direita.
- `ComboSelect`: campo com autocompletar para listas longas de escolha múltipla (Subgênero). O que já foi escolhido aparece como `FilterChip` removível.
- `AppField`: rótulo, dica (embaixo do campo), campo (linha ou texto longo), contador e erro. O erro é lido junto do campo (`aria-describedby`), nunca só pela cor. Recebe um controle próprio no slot (o `MultiSelect`, por exemplo), que ganha o id do rótulo. `trim` apara o valor quando ele é confirmado, nunca a cada tecla.
- `MultiSelect`: o gatilho é um `<button>`, e as setas funcionam mesmo sem campo de busca.

Todo campo de formulário (`AppField`, `MultiSelect`, o campo do `ComboSelect`) tem a mesma casca: branco com ou sem valor, borda de 1px `border-strong`, raio `radius-md` e borda mais clara ao passar o mouse. Nas listas de escolha (`AppSelect`, `MultiSelect`, `ComboSelect`), o escolhido tem um tique e a tinta de ação, sem fundo.

## Peças compartilhadas

- Ação de linha (Editar, Remover, Salvar, Cancelar): `AppButton` `md` com ícone **e** texto, e o item só para o leitor de tela ("Editar" + "Circe"). É o mesmo "Editar" em Livros do painel, Autores e gêneros, Meus livros e na página do livro: nenhum rótulo depende de reconhecer um ícone (COPY.md).
- `AppBadge`: etiqueta que não é controle ("você", "Incluiu os que já tinham capa"). Canto reto e sem borda, para não ser lida como chip. Com `tone="alert"`, no âmbar do aviso, marca um estado que pede atenção e tem volta ("suspensa" em Membros); o vermelho continua só para a ação sem volta. Com `tone="new"`, no azul suave de ação, marca o que chegou e ainda não foi visto ("Nova" na linha da conquista). O `CountBadge` é o `AppBadge` `new` com um número e "nova" ou "novas" para o leitor de tela.
- `SupportLink`: o link para o WhatsApp do suporte, com o ícone e a mensagem pronta. Sozinho é um link que quem usa veste (pé das áreas, trilho); com `pill`, é o botão ghost entre outras ações (entrar, volta do link, erro de carregamento). Sem número configurado, não aparece.
- `InfoTip`: ajuda que abre ao passar o mouse, ao focar e ao tocar ("Só outro Administrador muda o seu nível.").
- `AppNotice`: o aviso âmbar, com "Tentar de novo" quando repetir resolve, ou outra ação no lugar dele pelo slot ("Ver o livro", quando o livro já está no catálogo). É o erro de toda ação que não passou por diálogo: abrir a edição, a lista de leitura, recarregar o catálogo, reenviar o link, copiar o link (o aviso guarda o link para a pessoa selecionar). Erro de ação leva `take-focus`: a tela rola até o aviso e o foco vai para ele inteiro, para ser lido completo; "Tentar de novo" fica no Tab seguinte. Erro de carregamento da tela não leva, para não disputar o foco com o título da página. Quando o aviso some com o foco dentro (o "Tentar de novo" deu certo e o conteúdo entrou no lugar), o foco vai para o contêiner onde ele estava, e o Tab seguinte continua dali; se o contêiner some junto, quem usa passa `returnFocus` (no Painel do clube, o `main`). Um erro de ação que a pessoa confirmou aparece dentro do diálogo, não aqui. Com `dismissible`, o aviso ganha o X "Fechar o aviso" no canto e emite `dismiss`; quem usa decide o que fechar quer dizer.
- `.panel-box` e `.panel-row` (`main.scss`): a caixa de toda lista, tabela e cartão do painel, e as linhas à mesma distância da borda (`space-4`).
- `.notice-inverse` (`main.scss`): o fundo escuro e o texto claro de todo aviso da pilha que não é o âmbar: toast, aviso de versão nova e aviso de conquista. Raio, sombra e largura ficam em cada aviso.
- `.float-panel`, `.option-list`, `.option-row` e `.option-check` (`main.scss`): a lista que abre de um controle é a `.panel-box` com sombra (`.float-panel`), respiro `space-1` e linhas arredondadas (`.option-list`); a linha de opção tem `touch-min` e texto `font-size-ui`, e a marca de seleção só aparece na opção marcada. A caixa flutuante vale no `AppSelect`, no `ActionMenu`, no `MultiSelect` e nas sugestões da `SearchBar`; o respiro e as linhas arredondadas, no `AppSelect`, no `ActionMenu` e na `SearchBar`; a linha e a marca, no `AppSelect`, no `ActionMenu`, no `ComboSelect` e no `MultiSelect`. Posição, camada, fechar e teclado ficam em cada componente, que segue o seu padrão WAI-ARIA. O `InfoTip` é dica, não lista, e fica fora.
- `.book-grid` (`main.scss`): a grade dos cartões de livro, a mesma no catálogo, em Meus livros e no esqueleto de carregamento.
- `ConfirmModal`: diálogo de confirmação. O foco começa em "Cancelar", Tab fica dentro, Esc fecha e o foco volta ao botão que abriu; o erro aparece dentro do diálogo.
- `AppDrawer`: a moldura do FilterDrawer para qualquer painel lateral: ao lado do trilho no desktop, folha de baixo no celular. Trava a rolagem da página enquanto está aberta. Fecha por "Fechar", pelo fundo, por Esc, pelo Voltar e, no celular, arrastando a alça ou o cabeçalho para baixo (`useSheetDrag`). Hoje é usada pela gaveta de filtro, pelo formulário do livro e pelas seções das áreas no celular.
- `SectionHeader` e `BookFormDrawer`: servem o painel, o perfil e a página do livro.
- `ListTabs`: abas que trocam de lista, com a lista na URL (`?lista=`), setas, Home e End, e contagem opcional. Aba troca de lista; pílula (`FilterChip`) filtra dentro dela. Hoje: Autores e gêneros no painel e as prateleiras de Meus livros.
- `ChipStrip`: a fileira de pílulas (`FilterChip`). No celular rola de lado e, como as abas do `ListTabs`, apaga a borda que ainda tem conteúdo (`.edge-fade`, com a medida em `useScrollEdges`). A pílula marcada aparece inteira ao abrir e ao mudar, e a que recebe foco pelo Tab fica fora do degradê. Do tablet para cima a fileira quebra linha. Hoje: os segmentos de Meus livros e de Livros no painel, e os gêneros rápidos e os filtros aplicados do catálogo.
- `useDialogFocus` e `useLoadMore`: foco de diálogo e "Ver mais" com a quantidade na URL, os mesmos em todas as telas.

`PanelPagination` saiu na fatia 7, e o "Ver mais" passou a valer no app inteiro ([ListFooter](componentes/ListFooter.md)).

## Pastas (`src/components/`)

Cada componente mora na pasta de quem o usa, como em `views/`:

- `ui/`: peças sem assunto, usadas por mais de uma área (botão, campo, aviso, estado vazio, chip, diálogo).
- `books/`: peças de livro que mais de uma área usa (cartão, capa, formulário do livro).
- `catalog/`, `admin/`: o que só as telas daquela área usam, inclusive as peças da página do livro em `catalog/`.

Quando um componente passa a servir outra área, ele sobe para `books/` ou `ui/`.

Cinco peças de `ui/` são globais e não se importam: `AppButton`, `AppNotice`, `BaseIcon`, `BaseSpinner` e `EmptyState`, as que aparecem em quase toda área. A lista mora em `src/plugins/globalComponents.ts`, que registra e tipa as cinco juntas; o lint barra `app.component` fora dela. Para o tipo no script, use `GlobalComponents['EmptyState']`, que vem de `vue`. O teste que monta componente chama `setupGlobalComponents(app)` antes do `mount`, e o teste reprova quando o Vue não resolve um componente.

## Molduras (`src/layouts/`)

Cada pasta do `src` guarda uma coleção só. Os esqueletos de tela e as peças que só eles usam
ficam em `layouts/`, não em `components/`:

- `ReadingLayout`: a moldura de leitura (catálogo, livro, Meus livros, login). Traz trilho
  (`AppSidebar`, com `UserMenu`), topo (`AppHeader`), o `<main>` que rola e o "Voltar ao topo"
  (`BackTop`).
- `AreaLayout`: a moldura das áreas de cuidar, com barra, seções e pé (`AreaWho` diz quem é você).
  Duas áreas usam: `ClubPanelLayout` (Painel do clube) e `AccountLayout` (Minha conta). A lista de seções e
  o pé são o `AreaSections`, o mesmo na lateral do desktop e na gaveta do celular. No celular, um botão com o
  nome da seção atual abre a gaveta de baixo (a mesma do Filtrar), com os grupos, quem é você, "Sair da conta"
  e a outra área. Um link pode levar uma contagem (`badge`, mostrada com o `CountBadge`): na lateral, ao lado
  do link; no celular, somada no botão de seções. Hoje só "Conquistas" passa número.
- Conquistas: `AchievementMedal` é a medalha (arte do metal quando ganha, moeda plana tracejada quando não),
  em `sm`, `md` e `lg`, com rótulo para o leitor de tela quando não é decoração. `AchievementRow` é a linha
  da seção Conquistas (medalhas com a legenda da cor, nome, descrição da próxima, barra "N de M", "Nova" e
  "N vezes"). `AchievementNotice` é o aviso da pilha (em "Aviso rápido").
- `AuthLayout`: a moldura de entrar (login e callback), só com a barra da marca.
- O `App.vue` só escolhe a moldura pela rota (`meta.frame`: `area`, `auth` ou nenhuma, que é a de leitura).

No pé das áreas (na lateral ou na gaveta), o link para a outra área fica sempre no mesmo lugar, por último. "Sair da conta"
fica acima dele, com ícone e separado por uma linha: no mesmo ponto em que o painel leva a Minha
conta, a conta nunca desloga.

## Aviso rápido

`NoticeStack`, montado uma vez no `App.vue`, e `useToast().show(texto)` para qualquer tela. A pilha junta o toast, a linha de espera longa, o aviso de versão nova, o aviso de catálogo (sem internet ou plataforma fora) e o aviso de conquista: o mais novo fica em cima, no máximo três, sai primeiro o toast mais antigo e o mesmo texto não se repete. Os avisos fixos e os de conquista não saem para dar lugar a toast, e o toast mais novo fica sempre, mesmo com os três fixos na tela. O aviso de catálogo se fecha pelo X e volta quando o estado muda (de sem internet para plataforma fora, ou quando o problema passa e acontece de novo). O toast some sozinho em 3,5 s; o aviso de versão nova fica até a pessoa fechar ou atualizar. Uma região `aria-live` que já existe antes da mensagem fala tudo o que chegou junto, do mais antigo ao mais novo (dois toasts ou um lote de conquistas viram uma frase só). Com "reduzir movimento" no sistema, os avisos entram e saem só pela opacidade, sem deslocar. A pilha publica a própria altura em `--notice-stack-h`, e o "Voltar ao topo" sobe acima dela; publica também em `--notice-stack-clear` a distância do topo dela até o fim da tela, e o rodapé da `AppDrawer` reserva esse espaço, para o aviso não cobrir os botões da gaveta.

O aviso de conquista (`AchievementNotice`) é uma pílula com a medalha, "Conquista de Cobre" na cor do metal e o nome, que quebra em até duas linhas em vez de cortar; a partir de três conquistas de uma vez, um aviso só, "N conquistas novas". O aviso inteiro é o link para a linha da conquista em Minha conta (`#achievement-<chave>`), que recebe foco e destaque. Some em 6 s e espera enquanto o ponteiro ou o foco está nele. Aparece uma vez por conta, em qualquer aparelho (`PATCH /announced`, BACKEND.md §15), e toca o som curto só se a pessoa o deixou ligado no aparelho e já tocou na página.

O toast é só para sucesso. Os usos de hoje:
- "Link copiado. É só colar na conversa." (Compartilhar);
- "Nome salvo.", "Catálogo atualizado." e o vínculo feito ou desfeito (Minha conta);
- `"X" adicionado.`, `Renomeado para "X".` e `"X" removido.` (Autores e gêneros e Livros do painel);
- "O nível de X agora é Y." (Membros) e "Permissões de Y salvas." (Permissões).

O formulário do livro é a exceção de sucesso: a gaveta continua aberta, então "Livro atualizado." aparece no rodapé dela. Erro nunca vai para o toast; vai para o `AppNotice` ou para o diálogo.

## O que não é componente

Prateleiras, a faixa de relacionados e o cabeçalho de resultado são composições de
`BookCard` mais um cabeçalho de seção. Não precisam de abstração própria; se virarem uma,
vão acumular props para cobrir casos que não existem.

## Uma regra que vale para todos

Nenhum componente aceita cor por prop. A cor vem do token, e o gênero do livro é que
escolhe a tinta da capa. Um `color="blue"` em qualquer assinatura é o começo do fim da
regra de que azul quer dizer clicável.

## Link dentro de texto

Azul sozinho não basta quando o link está no meio de uma frase: quem não distingue a cor, ou
lê numa tela ruim, vê só texto. Link dentro de texto corrido usa o mixin `text-link`
(`abstracts/_a11y.scss`): azul de ação, sublinhado e foco visível. Hoje: os links de fonte
do formulário de livro, "Vincular meu nome" em Meus livros e gênero e formato na ficha do livro.

Link de ação com ícone (voltar, ver todos, onde encontrar) não leva sublinhado: o ícone e a
posição já dizem que é clicável.

## Nenhum valor solto

Todo valor visual vem de token (`src/assets/scss/themes/_ecos.scss`): cor, raio, tamanho e
peso de fonte, entrelinha, espaçamento de letra, margem, espaço interno, vão, largura, altura,
posição e colunas de grade. Os breakpoints de `@media` são variáveis SCSS
(`abstracts/_breakpoints.scss`), porque media query não lê variável CSS.

O `yarn lint` falha com arquivo e linha quando um componente escreve valor cru, inclusive
dentro de `calc()` ou `rgb()`. Isso vale também para:
- camada (`z-index`), afastamento do foco, sublinhado, duração de transição e animação, e sombra;
- o `font` abreviado, o `font: { … }` aninhado e variável `$` local, que esconderiam um valor da checagem;
- porcentagem, que só vale onde uma fração da caixa faz sentido (largura, altura, posição, base de flex, círculo de 50%).

Faltou um token? Ele entra no tema, com nome de papel (`--row-min`, `--layer-drawer`), nunca de valor.
Espessura de borda, de contorno de foco e de anel fino (até 3px) e `transform` de animação ficam fora
da checagem. O que precisa de valor cru por natureza mora nos abstracts, como o mixin `visually-hidden`
(`abstracts/_a11y.scss`).

## Chamadas à API

Toda chamada passa por uma função do `useApi` (`src/composables/useApi.ts`), que monta endereço e
cabeçalho, marca o erro para o Sentry e devolve a mensagem da API. O ESLint recusa `fetch` em qualquer
outro arquivo. A tela chama a função e mostra o erro com `errorText`.

## Revisão de 2026-09-27 (fatia 8)

**Peso destrutivo.** `AppButton variant="danger"`: fundo `bg-surface`, borda `danger-line`, texto `danger-ink`; hover com fundo `danger-soft`. Nunca fundo cheio. Tokens novos no tema:

```
--danger-ink:  #A3322B;  /* 6,9:1 sobre branco, 6,0:1 sobre danger-soft */
--danger-soft: #FBEDEC;
--danger-line: #C98078;  /* 3,1:1 sobre branco: limite de contorno de controle */
```

É o peso de toda ação sem volta: remover livro, autor, gênero, formato ou subgênero; desfazer vínculo; limpar os dados do aparelho. No `ConfirmModal` destrutivo não existe primário azul.

**"Fechar" de gaveta e folha.** Tom `neutral` do `BasePill` (branco, borda `border-strong`), não `bg-sunken` sem borda: aquele é o visual de desabilitado.

**Sombra é para o que flutua.** Separação entre áreas no fluxo continua sendo borda fina, nunca sombra. O que fica **sobre** o conteúdo usa elevação, porque é assim que se lê "está por cima":

| Token | Onde |
| --- | --- |
| `--shadow-default` | Voltar ao topo |
| `--shadow-lg` | listas suspensas, `InfoTip`, busca, toast |
| `--shadow-xl` | `ConfirmModal`, aviso de versão nova, aviso de conquista |

`--shadow-sm` não tem uso e não deve ganhar um: se algo no fluxo parece pedir sombra, o que falta é borda.

**Caixa de marcar: exceção documentada.** Marcada, a caixa (e o rádio) é preenchida com `action` e tique branco. É a única exceção à regra "azul cheio só em botão", e é de propósito: é a convenção de todo celular e navegador, e para quem não é nativo digital reconhecer vale mais que a pureza da regra. A regra continua valendo para áreas: chip, linha e item selecionados usam `action-soft` com borda.

**Largura nas áreas.** Em Minha conta e nas seções de formulário do painel, o conteúdo tem largura máxima: `--form-max` para campos, `--text-column` para linhas de escolha com contagem ou ação à direita. Tabela de várias colunas usa a largura toda.

**Acento da voz (8g).** Uma segunda cor, que nunca clica. Tokens novos no tema, ao lado dos `--alert-*`:

```
--voice-soft: #FBEFF4;  /* fundo do monograma */
--voice-line: #EFCADB;  /* borda do monograma */
--voice-mark: #C25E88;  /* estrela: 4,0:1, só objeto gráfico */
--voice-ink:  #8A3A5C;  /* texto: 7,4:1 sobre branco, 6,6:1 sobre voice-soft */
```

Três lugares, e mais nenhum: a estrela do Destaque do clube (`CoverBlock`), o monograma de pessoa do clube (`UserAvatar kind="person"`) e o rótulo do eco da semana (`EcoCard`, só o texto em `voice-ink`). Sempre do tamanho do objeto: nenhum fundo, faixa ou borda de bloco em rosa, e nunca em botão, link, chip ou item selecionado. Medido nas telas do estudo: 0,1% da área, contra 1,1–1,7% de azul. Passou de 1% em uma tela, virou tema. O vermelho destrutivo fica a 28° de matiz do rosa: os dois não dividem tela.
