# categoria (entidade)

As categorias do usuário no app (fase 26): o modelo da árvore como a API a devolve, o serviço das quatro rotas, o
carregamento uma vez por sessão, a busca por id com o caminho e a cor, e a paleta (os nomes e os tokens CSS). A
regra da árvore (dois níveis, arquivar levando as filhas, nome repetido, excluir só sem tarefa) é da API: aqui
nada decide, só mostra.

## Interface pública (`@/entities/categoria`)

- `Categoria` (classe com `deObjeto`): `{ id, nome, cor: CorCategoria | null, paiId: number | null, arquivada,
  subcategorias: Categoria[] }`, como o `GET /categorias` a dá (handoff 20). Na subcategoria, `cor` é nula.
- `CorCategoria` (`"vermelho" | … | "cinza"`, de `PALETA_CATEGORIAS`) e `ehCorDaPaleta(valor)`.
- `categoriaService`: `listar(signal?)`, `criar({ nome, cor } | { nome, paiId })`, `editar(id, { nome?, cor?,
  paiId?, arquivada? })` e `excluir(id)`. Toda resposta não-ok vira `Error`; no 409, a mensagem é a da API (pt-BR,
  com acento: `Já existe uma categoria chamada "Saúde".`), para a tela mostrar como veio. Sem `alteracaoId`: as
  categorias não têm desfazer (decisão 22).
- `ProvedorCategorias({ usuarioId, children })`: montado em `app/App.tsx`, sob a sessão e acima do roteador (vale
  nas quatro telas da casca e nas páginas da tarefa). Carrega `GET /categorias` quando o `usuarioId` chega e só de
  novo no `recarregar` (e a cada entrada: sair e entrar busca de novo); a árvore de outro usuário nunca
  aparece, e a do mesmo usuário fica até a nova chegar.
- `useCategorias()` → `ValorCategorias`:
  - `arvore`: a árvore da API (ativas e arquivadas, em ordem de pt-BR); vazia enquanto carrega;
  - `ativas`: `ResumoCategoria[]` para um seletor, na ordem da árvore (cada categoria seguida das subcategorias
    ativas dela);
  - `buscar(id)`: `ResumoCategoria | null`, ativa ou arquivada;
  - `carregando`, `falhou`;
  - `recarregar()`: o ponto único de "recarregar"; chame depois de toda ação que muda as categorias. Estável e
    nunca rejeita.
- `ResumoCategoria`: `{ id, nome, caminho, cor, arquivada, paiId, posicao }`. `posicao` é a da
  subcategoria entre as irmãs, na ordem da árvore (a partir de 0; nula na categoria). `caminho` é "Saúde" ou "Saúde › Sono"
  (`SEPARADOR_DO_CAMINHO`); `cor` é sempre uma cor da paleta, e na subcategoria é a da categoria.
  `resumirCategorias(arvore)` é a função pura por trás.
- `filtrarCategorias(categorias, trecho)` (fase 27, o filtro do campo Categoria): as que têm o trecho em
  qualquer parte do `caminho`, sem diferença de maiúsculas e acentos, na ordem recebida ("sau" → "Saúde" e as
  filhas; "so" → "Carreira › Concursos", "FAR › Habilidades sociais" e "Saúde › Sono"). Sem trecho, todas.
- A paleta:
  - `NOME_DA_COR[cor]`: o nome em pt-BR ("Verde");
  - `tokensDaCor(cor)` → `{ fundo: "var(--categoria-verde)", texto: "var(--categoria-verde-foreground)" }`, para
    `style` (`backgroundColor`, `color`) e para `fill` de SVG. Seguem o tema sozinhos;
  - `<AmostraCor cor className? />`: o círculo da cor (12 px; `data-testid="amostra-cor"`);
  - `tomDaCor(cor, posicao)`: a cor de uma linha do detalhe nos gráficos da Análise. Sem posição (a
    "geral"), a cor cheia; com a `posicao` da subcategoria, um tom dela: a mesma cor em outra luminosidade
    (OKLCH), quatro tons por categoria, diferentes entre si e da cor cheia nos dois temas (design §5.11).
- A cor das tarefas na agenda (fase 28), o **ponto único** de onde ela sai:
  - `useCorDaTarefa({ categoriaId, concluida })` → `CorDaTarefa` (`{ fundo, texto }`, valores CSS para `style`;
    uma `Ocorrencia` serve como argumento). É `buscar(categoriaId).cor` (na subcategoria, a do pai) passada por
    `tokensDaCor`; na concluída, o fundo é a cor esmaecida, `color-mix(in srgb, <cor> 25%, var(--background))`, e
    o texto é `var(--tarefa-concluida-foreground)`. Antes de as categorias chegarem (ou se a carga delas falhou),
    a cor neutra de antes (`--tarefa`, `--tarefa-concluida`). As grades, o
    fantasma do arraste e os detalhes usam este hook; nenhuma feature tem tabela de cores;
  - `useCategoriaDaTarefa(categoriaId)` → `ResumoCategoria | null`: a categoria da tarefa (ativa ou arquivada),
    para o caminho nos detalhes. `null` só enquanto as categorias não chegaram: o `categoriaId` é obrigatório
    desde a fase 27, e o ramo da tarefa sem categoria saiu.

## Os tokens (`index.css`)

Um par por cor e por tema, no padrão do shadcn: `--categoria-<cor>` (o fundo do bloco, da amostra, da fatia) e
`--categoria-<cor>-foreground` (o texto sobre ele), em `:root` (claro) e no bloco `prefers-color-scheme: dark`. O
`@theme inline` os expõe ao Tailwind como `bg-categoria-verde` e `text-categoria-verde-foreground`, para quem
escreve a classe por extenso. Com a cor vinda da API, use `tokensDaCor`: a classe montada em tempo de execução
não existe para o Tailwind. O contraste entre o texto e o fundo é de 4,5:1 ou mais nas dez cores, nos dois
temas (design §6).

## Segmentos

- `model/`: `Categoria`, `CorCategoria`, `resumirCategorias`, `filtrarCategorias` e os corpos dos pedidos. Sem
  React.
- `api/`: `categoriaService`.
- `ui/`: o provedor, o hook, a paleta e a amostra.
