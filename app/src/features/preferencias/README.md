# preferencias

O diálogo "Preferências" (escopo v2.1 §3, design §5.12), aberto pelo menu do avatar. Por enquanto, uma
preferência: "Abrir a agenda em" Dia, Semana ou Mês, a visão em que a raiz `/` abre a agenda. Mostra e pede: o
que está gravado vem de `usePreferencias()` (`@/entities/preferencias`), o Salvar vai à API
(`preferenciaService.salvar`) e recarrega as preferências da sessão. Salvar não muda a tela aberta. Sem
desfazer: Cancelar fecha sem gravar.

## Interface pública (`@/features/preferencias`)

- `<DialogoPreferencias aberto aoFechar />`: o diálogo, controlado por quem o monta. Quem o abre é a casca
  (`routes/casca/RotaCasca.tsx`), pelo `aoAbrirPreferencias` do `MenuUsuario` (uma feature não importa outra).
  Precisa do `ProvedorPreferencias` acima.

## Nomes acessíveis

`dialog` "Preferências" com o `heading` "Preferências"; o `radiogroup` "Abrir a agenda em", com os `radio`
"Dia", "Semana" e "Mês"; os `button` "Cancelar" e "Salvar". A falha ao salvar é um `alert` no diálogo ("Não foi
possível salvar as preferências."), que continua aberto.

## Uma preferência nova

Um campo novo no `_FormularioPreferencias.tsx` (com o texto em `_textos.ts`), que entra no objeto do `salvar`; o
campo em `Preferencias` e `MudancasPreferencias` da entidade; e, na API, a coluna, o validador e o padrão.

## Segmentos

- `ui/`: o diálogo, o formulário e o ciclo do Salvar (`_useSalvarPreferencias`), privados com `_`, menos o
  diálogo.
