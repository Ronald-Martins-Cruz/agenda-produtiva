# preferencias (entidade)

As preferências do usuário no app (fase 37; escopo v2.1 §3, design §5.12): o modelo como a API o devolve, o
serviço das duas rotas e o carregamento uma vez por sessão, acima das rotas, como as categorias. Por enquanto,
uma preferência: a visão em que a raiz `/` abre a agenda. Quem a mostra e pede é o diálogo
(`@/features/preferencias`); quem a usa é a raiz (`routes/agenda/RotaRaiz.tsx`) e a saída sem origem da página de
edição (`features/editar-tarefa/model/saida.ts`).

## Interface pública (`@/entities/preferencias`)

- `Preferencias` (classe com `deObjeto`): `{ visaoInicial: Visao }`, inteiras, como o `GET /preferencias` as dá.
  `Preferencias.padroes()` são as de quem nunca salvou (`VISAO_INICIAL_PADRAO`, a Semana), e as que valem enquanto
  a carga não chega ou quando ela falha.
- `MudancasPreferencias`: o corpo do `PATCH /preferencias`, só com o que muda (`{ visaoInicial? }`).
- `preferenciaService`: `buscar(signal?)` e `salvar(mudancas)`, que devolvem as preferências inteiras. Toda
  resposta não-ok vira `Error` ("Não foi possível carregar as preferências." / "...salvar as preferências.").
  Sem `alteracaoId`: as preferências não têm desfazer.
- `ProvedorPreferencias({ usuarioId, children })`: montado em `app/App.tsx`, dentro do `ProvedorCategorias`, sob a
  sessão e acima do roteador. Carrega `GET /preferencias` quando o `usuarioId` chega (cada entrada) e de novo no
  `recarregar`. Sair as descarta: quem entra, mesmo o mesmo usuário, espera a carga da sessão nova, e as de outro
  usuário nunca aparecem.
- `usePreferencias()` → `ValorPreferencias`:
  - `preferencias`: as desta sessão; os padrões enquanto a primeira carga não chega e se ela falha;
  - `carregando`: a primeira carga desta sessão ainda não terminou (a raiz espera por ela);
  - `falhou`: a última carga falhou (ficam as de antes, ou os padrões);
  - `recarregar()`: o ponto único de "recarregar"; chame depois de salvar. Estável e nunca rejeita.

## Segmentos

- `model/`: `Preferencias` e o tipo das mudanças.
- `api/`: `PreferenciaService`.
- `ui/`: o provedor, o hook e o contexto (privado).
