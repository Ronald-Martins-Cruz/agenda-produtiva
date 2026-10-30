---
name: fsd
description: Estruturar e validar features no padrão Feature-Sliced Design (FSD) — slices em src/features/ com segmentos ui/api/model/lib, fachada index.ts como Public API, isolamento entre features e direção de dependência entre segmentos. Acionar ao criar ou mover uma feature, decidir onde um arquivo deve ficar, definir os imports/exports entre features ou revisar a arquitetura de pastas do front. Cobre placement/fiação, não COMO o código é escrito (skill convencoes-implementacao) nem domínio vs UI (skill separacao-dominio-ui).
metadata:
  version: "1.0.0"
---

# Feature-Sliced Design (FSD)

Guia para organizar o front em **features encapsuladas**: cada feature vive em `src/features/`, é dividida em segmentos (`ui/`, `api/`, `model/`, `lib/`) e expõe uma **única fachada** (`index.ts`). O resto do app só conhece a fachada — nunca o interior da feature.

O objetivo é **baixo acoplamento e alta coesão**: cada feature pode ser lida, alterada ou removida sem caçar dependências espalhadas, porque tudo que a define está num só lugar e sua superfície pública é explícita.

## Quando acionar

- Ao criar uma feature nova ou mover código para dentro de uma feature.
- Ao decidir **onde** um arquivo (componente, hook, service, tipo, util) deve ficar.
- Ao escrever um `import` que cruza a fronteira de uma feature.
- Ao revisar a arquitetura de pastas, exports ou a fachada (`index.ts`) de uma feature.

## Vocabulário FSD

Três níveis hierárquicos. Nomeie e raciocine sempre nesses termos:

| Nível       | É                                            | Exemplo               |
| ----------- | -------------------------------------------- | --------------------- |
| **Layer**   | a categoria arquitetural (pasta de 1º nível) | `features/`           |
| **Slice**   | uma feature de negócio dentro da layer       | `features/jogos/`     |
| **Segment** | o tipo técnico de código dentro do slice     | `features/jogos/ui/`  |

Esta skill foca na layer **`features`**. O FSD completo tem outras layers (`shared`, `entities`, `widgets`, `pages`/`routes`, `app`); o que importa aqui é: **código compartilhado por várias features não mora em nenhuma feature** — ele desce para uma layer inferior (`shared/`, `entities/`). Veja [Isolamento entre features](#isolamento-entre-features-regra-central).

## Estrutura

```
features/
  jogos/
    ├── ui/                      # SEGMENT: componentes React, view
    │   ├── CartaoJogo.tsx
    │   ├── PlacarJogo.tsx
    │   ├── _LinhaInterna.tsx    # privado (prefixo _), não reexporta
    │   └── index.ts             # export { CartaoJogo, PlacarJogo }
    ├── api/                     # SEGMENT: HTTP, services, hooks de dados
    │   ├── JogoService.ts
    │   ├── useJogos.ts
    │   └── index.ts             # export { jogoService, useJogos }
    ├── model/                   # SEGMENT: tipos/entidades, lógica de domínio
    │   ├── Jogo.ts
    │   ├── resultado.ts
    │   └── index.ts             # export { Jogo, resultadoDoJogo }
    ├── lib/                     # SEGMENT (opcional): utils puros da feature
    │   └── index.ts
    ├── index.ts                 # FACHADA (Public API): reexporta ui/api/model
    └── README.md                # propósito e interface pública
```

## Segmentos (o que vai em cada um)

| Segmento  | Responsabilidade                                         | Pode importar de   |
| --------- | -------------------------------------------------------- | ------------------ |
| `model/`  | entidades/tipos, lógica de domínio, stores               | `lib`              |
| `api/`    | chamadas HTTP, services, hooks de dados (fetch/queries)  | `model`, `lib`     |
| `ui/`     | componentes React e hooks de view                        | `model`, `api`, `lib` |
| `lib/`    | utilitários **puros** locais da feature                  | — (autônomo)       |
| `config/` | constantes/configuração locais (opcional)                | — (autônomo)       |

Crie só os segmentos que a feature precisa. Uma feature pequena pode ter apenas `ui/`. Se faltar `api/` ou `model/`, tudo bem — não crie pasta vazia só para cumprir o template.

Esta skill decide **o que vai em cada segmento e a direção entre eles**, não *como* o código é escrito dentro deles (representação de entidade, estilo de service, acesso HTTP) — isso é da [convencoes-implementacao](../convencoes-implementacao/SKILL.md).

## Public API: a fachada `index.ts`

A regra que faz o FSD funcionar: **de fora, só se importa pela fachada da feature**.

**Fluxo de reexportação**: arquivo real → `segment/index.ts` → `feature/index.ts` → consumidor

> Os exemplos abaixo mostram só a **fiação**: imports (direção de dependência), assinaturas e os `index.ts` (Public API). O **corpo** e o **estilo** de cada segmento — entidade como classe + `deObjeto`, service por composição, acesso HTTP — são da [convencoes-implementacao](../convencoes-implementacao/SKILL.md); a FSD não os decide.

```ts
// model/Jogo.ts — entidade do domínio (corpo/estilo: ver convencoes-implementacao)
export class Jogo { /* campos no construtor + static deObjeto(any): Jogo */ }
```

```ts
// model/resultado.ts — lógica de domínio pura (model não importa api nem ui)
import { Jogo } from "./Jogo";

export type Resultado = "mandante" | "visitante" | "empate" | "indefinido";

export function resultadoDoJogo(j: Jogo): Resultado { /* ... */ }
```

```ts
// model/index.ts — Public API do segmento
export { Jogo } from "./Jogo";
export { resultadoDoJogo } from "./resultado";
export type { Resultado } from "./resultado";
```

```ts
// api/JogoService.ts — api importa de model, nunca o contrário
import { Jogo } from "../model";

// corpo (HTTP + deObjeto) e estilo (classe por composição): ver convencoes-implementacao
export class JogoService {
  async listar(signal?: AbortSignal): Promise<Jogo[]> { /* ... */ }
}
export const jogoService = new JogoService();
```

```ts
// api/index.ts
export { jogoService, JogoService } from "./JogoService";
export { useJogos } from "./useJogos";
```

```tsx
// ui/CartaoJogo.tsx — ui pode importar de model e api
import { resultadoDoJogo, type Jogo } from "../model";

export function CartaoJogo({ jogo }: { jogo: Jogo }) { /* ... usa resultadoDoJogo(jogo) */ }
```

```ts
// ui/index.ts — só o que é público; _LinhaInterna NÃO entra aqui
export { CartaoJogo } from "./CartaoJogo";
export { PlacarJogo } from "./PlacarJogo";
```

```ts
// features/jogos/index.ts — FACHADA da feature
export { CartaoJogo, PlacarJogo } from "./ui";
export { jogoService, useJogos } from "./api";
export { Jogo, resultadoDoJogo } from "./model";
export type { Resultado } from "./model";
```

```tsx
// routes/jogos.tsx — consumidor: importa só pela fachada
import { CartaoJogo, useJogos, type Jogo } from "@/features/jogos";
```

## Regra de ouro dos imports

- **De fora da feature**: sempre `@/features/<nome>` (a fachada). **Nunca** alcance uma subpasta de fora (`@/features/jogos/ui/CartaoJogo` é proibido).
- **De dentro da feature**: pode importar direto da subpasta irmã (`../model`, `../api`).
- **Componentes/arquivos privados**: prefixo `_` e **não** são reexportados em nenhum `index.ts`.

## Direção de dependência entre segmentos

Dentro de uma feature, a dependência tem **mão única**: `ui` → `api` → `model` → `lib`.

- `ui` pode usar `api` e `model`.
- `api` pode usar `model`, mas **não** `ui`.
- `model` não importa `ui` nem `api` (é o núcleo de domínio, o mais estável).

Se você se pegar importando `ui` dentro de `model` ou `api`, a responsabilidade está no segmento errado — mova o código.

## Isolamento entre features (regra central)

Uma feature **nunca** importa de outra feature:

```ts
// ❌ proibido — cruzar de uma slice para outra
// dentro de features/palpites/...
import { Jogo } from "@/features/jogos";
```

Se duas features precisam do mesmo código, ele **não pertence a nenhuma das duas**. Há duas saídas:

1. **Descer para uma layer inferior compartilhada**: mova o tipo/util/componente para `shared/` (genérico) ou `entities/` (entidade de domínio reutilizada). Aí ambas as features importam de lá.
2. **Compor numa layer acima**: se uma página/rota usa `jogos` **e** `palpites` juntas, é a **rota** quem importa as duas fachadas e as conecta — as features seguem sem se conhecer.

Isso mantém cada feature removível e testável isoladamente.

## Layer `shared`: vendored (shadcn) vs autoral

Quando um componente desce para `shared/`, separe o que a CLI gera do que é seu:

- `shared/shadcn/` — primitivos do **shadcn** (vendored: a CLI/registry gera e sobrescreve). Aponte o `aliases.ui` do `components.json` para cá. **Não** escreva componente de produto aqui.
- `shared/ui/` — componentes de UI **autorais** compartilhados (business-agnostic, usados por 2+ features).

Separar deixa explícito quem é dono de cada arquivo (CLI vs você) e evita que um `shadcn add` sobrescreva código seu.

## O que NÃO fazer

```ts
// ❌ importar o interior de outra feature (fura a fachada e o isolamento)
import { CartaoJogo } from "@/features/jogos/ui/CartaoJogo";

// ❌ feature importando feature
import { palpiteService } from "@/features/palpites"; // dentro de features/jogos

// ❌ model dependendo de ui ou api (inverte a direção de dependência)
import { CartaoJogo } from "../ui"; // dentro de model/

// ❌ reexportar um arquivo privado na fachada
export { _LinhaInterna } from "./ui/_LinhaInterna";

// ❌ arquivo solto na raiz da feature, sem segmento e fora da fachada
features/jogos/helpers.ts
```

## Fluxo ao criar ou alterar uma feature

1. Acionar a skill
   [testes-automatizados-frontend](../testes-automatizados-frontend/SKILL.md)
   antes de escrever codigo de producao e seguir seu fluxo TDD durante toda a
   funcionalidade.
2. Definir os comportamentos observaveis e os criterios de aceitacao da feature;
   derivar deles o caminho feliz e os erros ou bordas relevantes.
3. Criar ou ajustar os Page Objects, escrever o primeiro cenario Playwright e
   executar o spec direcionado para confirmar a falha pelo comportamento ainda
   ausente.
4. Implementar somente o incremento necessario nos segmentos adequados e na
   fachada da feature ate o cenario passar.
5. Repetir o ciclo cenario vermelho -> incremento minimo -> cenario verde para
   cada comportamento, mantendo a direcao de dependencias e o isolamento da
   slice.
6. Refatorar com o spec direcionado verde e, ao final, executar os specs da
   mudanca com `pnpm test:e2e <specs>` (a suite completa, sem filtro, so nos
   casos do `CLAUDE.md` da raiz).

## Checklist ao criar/revisar uma feature

- [ ] A skill `testes-automatizados-frontend` foi acionada antes do codigo de
      producao e o fluxo TDD foi seguido.

- [ ] A feature vive em `src/features/<nome>/` (uma slice por domínio de negócio).
- [ ] O código está nos segmentos certos (`ui/`, `api/`, `model/`, `lib/`); sem segmento vazio só por template.
- [ ] Cada segmento usado tem `index.ts` que reexporta sua Public API.
- [ ] `features/<nome>/index.ts` existe e é a **única** fachada da feature.
- [ ] Direção de dependência respeitada: `ui → api → model → lib` (nunca o inverso).
- [ ] Nenhum import de fora alcança uma subpasta da feature (só a fachada).
- [ ] Nenhuma feature importa de outra feature; código comum desceu para `shared/`/`entities/` ou é composto na rota.
- [ ] Arquivos privados têm prefixo `_` e não aparecem em nenhum `index.ts`.
- [ ] `README.md` documenta o propósito e a interface pública da feature.
- [ ] Componentes em `shared/` separam vendored (`shared/shadcn/`) de autoral (`shared/ui/`).
- [ ] O *estilo* de cada segmento (representação, service, HTTP) seguiu a [convencoes-implementacao](../convencoes-implementacao/SKILL.md), não foi decidido aqui.
