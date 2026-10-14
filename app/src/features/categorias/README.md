# categorias

A tela Categorias (escopo v2 §6, design §5.10): a árvore das ativas, com a cor de cada categoria, as ações de cada
linha e a seção recolhida das arquivadas. Mostra e pede: cada ação vai à API (`categoriaService`, de
`@/entities/categoria`), que recusa o que não vale, e a tela recarrega a árvore (`useCategorias().recarregar`).
Sem desfazer (decisão 22).

## Interface pública (`@/features/categorias`)

- `<TelaCategorias />`: o conteúdo da tela, no painel principal da casca (quem põe o título no cabeçalho é a rota,
  `routes/categorias/RotaCategorias.tsx`). Precisa do `ProvedorCategorias` acima.

## Nomes acessíveis

- `button` "Nova categoria"; `list` "Categorias ativas", com um `listitem` por categoria (o nome acessível é o
  nome dela); as subcategorias numa `list` "Subcategorias de <nome>" dentro dele; em cada categoria ativa, o
  `button` "Nova subcategoria".
- Em cada linha, o `button` "Ações de <nome>" abre o `menu` com os `menuitem` que valem para ela: "Renomear",
  "Trocar a cor" (categoria) ou "Mover" (subcategoria), "Arquivar" ou "Desarquivar", e "Excluir".
- `button` "Arquivadas (N)" (`aria-expanded`) mostra e esconde a `list` "Categorias arquivadas". A subcategoria
  arquivada de uma categoria ativa aparece lá sozinha, com o caminho ("Saúde › Sono").
- Os diálogos (`dialog`, com o título da ação): `textbox` "Nome", `radio` por cor ("Vermelho" … "Cinza"),
  `combobox` "Para", `button` "Cancelar" e "Salvar" (ou "Excluir"). A recusa da API e o nome longo são um
  `alert` no diálogo; a recusa de arquivar e desarquivar é um `alert` na linha.

## Segmentos

- `model/`: o que é puro e sem React: as seções da tela (`secoesDaTela`), as ações de cada linha
  (`acoesDaLinha`), os destinos do mover, a cor sugerida (`corSugerida`: a primeira da paleta que nenhuma ativa
  usa) e o nome que não pode ir à API (`problemaDoNome`).
- `ui/`: a tela, as linhas, o menu, a seção das arquivadas e os diálogos (privados, com `_`).
