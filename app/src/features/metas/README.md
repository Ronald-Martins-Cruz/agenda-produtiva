# metas (feature)

A tela Metas (fase 59; design §5.14, escopo v3.2 §4.1): "Nova meta", os cartões das metas em andamento (e das
que ainda não começaram), com o alvo, o que pedem, o progresso do período atual, o veredito e, na semanal, o
histórico; abaixo, as encerradas, recolhidas; o formulário de criar e de editar e as confirmações de encerrar e
excluir. O cálculo é todo da API (`@/entities/meta`): a tela mostra, formata e pede, e relê a lista depois de
cada ação. Sem desfazer.

## Interface pública (`@/features/metas`)

- `<TelaMetas />`: o painel da tela, desenhado pela `RotaMetas` (`routes/metas/`) com o `TituloDaTela` "Metas"
  no `NoCabecalho`. Lê `useHoje()`, `useListaDeMetas()` e, para o alvo, `useCategorias()` (precisa do
  `ProvedorCategorias`, que está acima do roteador). Nada na gaveta.

Nomes acessíveis (os do page object `spec/e2e/suporte/Metas.ts`): `button` "Nova meta"; `list` "Metas em
andamento" e, abaixo, `button` "Encerradas (N)" (`aria-expanded`) → `list` "Metas encerradas"; cada cartão é um
`listitem` com o nome "<alvo> · <o que pede>" ("Saúde › Atividade física · 3 vezes por semana"), com o
`progressbar` "Progresso" e, por `data-testid`, `alvo-da-meta`, `pedido-da-meta`, `progresso-da-meta` e
`veredito-da-meta`; `button` "Histórico (N semanas)" → `list` "Histórico"; `button` "Ações da meta" → `menu` com
`menuitem` "Editar", "Encerrar", "Excluir". As janelas são `dialog` com o título ("Nova meta", "Editar meta",
"Encerrar a meta?", "Excluir a meta?"): o `combobox` "Categoria", os `radiogroup` "Medida" e "Período", o
`spinbutton` "Valor" (nas horas, o `group` "Valor" com "Horas" e "Minutos"), "De" e "Até", e a recusa da API
como o único `alert`.

## Segmentos

- `model/`: o que o ⋮ oferece (`acoesDaMeta`, `comecouNestaSemana`: a semanal desta semana não se encerra), as
  duas seções (`secoesDasMetas`, pela situação que a API deu), o valor digitado na unidade da API
  (`valorDaMeta`, com as faixas das constantes) e os formulários (`pedidoDaNovaMeta`, `rascunhoDaEdicao`,
  `mudancasDaEdicao`, `periodoDigitado`). Sem React.
- `ui/`: os componentes, todos privados (`_`) menos a `TelaMetas`. Os textos e os formatos ("2 de 3 vezes",
  "✓ 20–26 set. · 2 de 2", "80% · de 01/10 a 31/12") ficam em `_textos.ts`, com as horas de
  `@/shared/lib/duracao`; a semana curta do histórico (`semanaCurta`, com o ano nas datas que não são do ano
  de hoje) é da própria tela, e a cor de cada veredito fica em `_corDoVeredito.ts`, para o cartão e o histórico. O alvo usa o `CampoCategoria` de
  `@/entities/tarefa`, com a opção "Todas as tarefas", e o período fixo, o `CampoData` de `@/entities/visao`
  (os do Personalizado da Análise). A janela é um diálogo no largo e uma folha pela base no compacto
  (`_JanelaDaMeta`).
