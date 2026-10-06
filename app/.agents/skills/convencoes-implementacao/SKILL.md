---
name: convencoes-implementacao
description: Convenções de implementação do frontend — COMO o código é escrito (eixo-B). Acionar ao escrever ou revisar entidades (classe + deObjeto), services (classe por composição), chamadas HTTP (via RequisicaoService) ou a granularidade de arquivo (uma unidade exportável por arquivo). NÃO cobre placement (isso é da skill fsd) nem domínio vs UI (isso é da skill separacao-dominio-ui).
metadata:
  version: "1.0.0"
---

# Convenções de Implementação

Estas são as regras de **como o código do front é escrito** — a representação de entidades, o estilo de service, o acesso HTTP e a granularidade de arquivo. É o **eixo-B** do front: muda se você trocar a stack de mapeamento (ex.: zod) ou de transporte (ex.: react-query).

Esta skill **não** decide *onde* o arquivo mora (segmento, fachada, isolamento — isso é da [fsd](../fsd/SKILL.md)) nem *o que é domínio vs UI* (isso é da [separacao-dominio-ui](../separacao-dominio-ui/SKILL.md)). Quando uma regra aqui falar de pasta, ela **defere o placement à FSD**.

> Os exemplos usam o domínio `jogos` apenas para ilustrar; troque pelo seu domínio. Os caminhos (`features/jogos/model/…`, `features/jogos/api/…`) seguem o placement da FSD.

## Quando acionar

- Ao criar ou revisar um tipo que representa um retorno da API.
- Ao escrever um service (comunicação com o backend) ou uma chamada HTTP.
- Ao decidir quantas unidades (componente, classe) cabem num arquivo.
- Ao revisar se o código segue o estilo da casa (representação, instanciação, transporte).

---

## 1. Entidade = classe + `deObjeto`

Todo tipo que representa um retorno da API **deve** ser uma **classe** com um conversor estático `deObjeto`. Não use `interface`, `type` alias nem declare o tipo dentro do arquivo que faz a requisição. **Sem biblioteca de validação (zod etc.) por padrão** — `deObjeto` é o único ponto de narrowing.

### Regras

- **Uma classe de entity por arquivo** (PascalCase, construtor com todos os campos). Se uma entidade depende de outra, a dependente fica em outro arquivo e é importada.
- A classe **deve** ter um `static deObjeto(any): Entidade` — o **único** ponto onde o dado bruto da API vira entidade tipada.
- Envolva `deObjeto` com `/* eslint-disable @typescript-eslint/no-explicit-any */` / `/* eslint-enable */` para silenciar o lint **só** nesse trecho.
- Quem consome (service, loader, action) **importa** a classe e chama `deObjeto`; nunca redeclara o tipo nem faz cast direto.
- **Placement** (em que segmento o arquivo mora): `features/<dominio>/model/` — ver [fsd](../fsd/SKILL.md).

```ts
// features/jogos/model/TimeDoJogo.ts
export class TimeDoJogo {
  constructor(
    public readonly id: number,
    public readonly nome: string,
    public readonly sigla: string | null,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ id, nome, sigla }: any): TimeDoJogo {
    return new TimeDoJogo(Number(id), String(nome), sigla ?? null);
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
```

```ts
// features/jogos/model/Jogo.ts
import { TimeDoJogo } from "./TimeDoJogo";

export type StatusJogo = "agendado" | "ao_vivo" | "encerrado";

export class Jogo {
  constructor(
    public readonly id: number,
    public readonly fase: string,
    public readonly mandante: TimeDoJogo | null,
    public readonly visitante: TimeDoJogo | null,
    public readonly inicio: Date,
    public readonly status: StatusJogo,
    public readonly golsMandante: number | null,
    public readonly golsVisitante: number | null,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ id, fase, mandante, visitante, inicio, status, golsMandante, golsVisitante }: any): Jogo {
    return new Jogo(
      Number(id),
      String(fase),
      mandante ? TimeDoJogo.deObjeto(mandante) : null,
      visitante ? TimeDoJogo.deObjeto(visitante) : null,
      new Date(inicio),
      status as StatusJogo,
      golsMandante != null ? Number(golsMandante) : null,
      golsVisitante != null ? Number(golsVisitante) : null,
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
```

### O que **não** fazer

```ts
// ❌ interface/type em vez de classe
interface Jogo { id: number; /* ... */ }

// ❌ classe sem deObjeto — o caller faz o cast diretamente
const jogos = (await res.json()) as Jogo[];

// ❌ duas classes de entity no mesmo arquivo
export class TimeDoJogo { /* ... */ }
export class Jogo { /* ... */ }
```

---

## 2. Service = classe por composição

Toda lógica de comunicação com o backend mora num **service de domínio**. O estilo da casa é **classe que _tem_ um `RequisicaoService`** (composição) — **nunca** uma classe que o estende.

### Regras

- Uma classe de service por domínio: `JogoService`, `PalpiteService`, etc.
- O service **usa** a instância compartilhada `requisicaoService` (importa/recebe); **não estende** `RequisicaoService` — herdar vazaria `.fetch` no objeto de domínio, acoplaria à hierarquia de transporte e fragmentaria a config do wrapper em N cópias.
- O service encapsula URL, método HTTP e parsing, e **deve** converter o dado bruto com `Entidade.deObjeto`. Nunca faça cast direto (`as Jogo[]`) nem retorne JSON cru.
- **Stateless vs stateful** é a decisão que importa:
  - **Stateless** (só embrulha fetch, sem campos): classe-vs-função é só estilo; a casa usa **classe**. Exporte uma instância compartilhada (`export const jogoService = new JogoService()`); não re-instancie por call site.
  - **Stateful** (config/cache/auth no construtor): **uma instância única**, criada num ponto só (composition root). O `RequisicaoService` é o exemplar stateful.
- **Placement**: `features/<dominio>/api/` — ver [fsd](../fsd/SKILL.md). O `api/index.ts` reexporta o que é público (`jogoService`, hooks).

```ts
// onde o RequisicaoService e sua instância única moram é placement (FSD: shared).
// Aqui importa-se a instância stateful compartilhada, criada uma vez (composition root):
//   export const requisicaoService = new RequisicaoService(baseURL);
import { requisicaoService } from "@/shared/api";
import { Jogo } from "../model";

// features/jogos/api/JogoService.ts — classe por composição (TEM um requisicaoService)
export class JogoService {
  async listar(signal?: AbortSignal): Promise<Jogo[]> {
    const res = await requisicaoService.fetch("/jogos", { signal });
    if (!res.ok) throw new Error("Falha ao buscar jogos");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dados = (await res.json()) as any[];
    return dados.map(Jogo.deObjeto);
  }

  async buscar(id: number, signal?: AbortSignal): Promise<Jogo> {
    const res = await requisicaoService.fetch(`/jogos/${id}`, { signal });
    if (!res.ok) throw new Error("Jogo não encontrado");
    return Jogo.deObjeto(await res.json());
  }
}

export const jogoService = new JogoService();
```

### O que **não** fazer

```ts
// ❌ herança: vaza .fetch no objeto de domínio, acopla à hierarquia, fragmenta a config
export class JogoService extends RequisicaoService { /* ... */ }

// ❌ re-instanciar o service a cada call site (em vez da instância compartilhada)
const jogos = await new JogoService().listar();

// ❌ cast direto — bypassa o deObjeto e retorna dado sem conversão
return res.json() as Promise<Jogo[]>;

// ❌ retorno sem entidade — o consumidor recebe objeto anônimo
return res.json();
```

---

## 3. `RequisicaoService` é a única forma de fazer fetch

Toda requisição HTTP **deve** passar pela instância compartilhada `requisicaoService` (ou por um service de domínio que a use internamente). **`fetch` nativo nunca é chamado diretamente** no código da aplicação.

- O `RequisicaoService` é a infra de transporte da casa: API fina **`.fetch(...)` que devolve `Response`** (o service faz `res.ok` / `res.json()` / `map(deObjeto)`).
- É um service **stateful** → **uma única instância** compartilhada, criada uma vez. Ela centraliza `credentials: "include"` e `Content-Type: application/json` em todas as chamadas, sem repetição manual.

```ts
// ✅ correto — dentro de um service de domínio
const res = await requisicaoService.fetch("/palpites", {
  method: "POST",
  body: JSON.stringify(payload),
  signal,
});
```

```ts
// ❌ errado — fetch nativo chamado em loader/componente/service
const res = await fetch(`${baseAPIURL}/palpites`, { /* ... */ });
```

---

## 4. Granularidade: uma unidade exportável por arquivo

Um arquivo carrega **no máximo uma** unidade exportável "de primeira classe" — um componente React **ou** uma classe de entity. Funções auxiliares **puras** (formatação, cálculo) podem coexistir.

### Regras

- Se uma função retorna JSX, ela é um componente e **precisa de arquivo próprio** — mesmo um componente auxiliar **sem `export`** (usado só dentro do arquivo) não é exceção.
- Componente privado → arquivo `_`-prefixado e **fora** do `index.ts` (integra com o isolamento da [fsd](../fsd/SKILL.md)).
- Uma classe de entity por arquivo (ver §1).

```
features/jogos/ui/
  CartaoJogo.tsx      → um componente
  EstadoJogo.tsx      → um componente
  _LinhaInterna.tsx   → componente privado (fora do index.ts)
  index.ts            → reexporta só o público
```

```
// ❌ errado — múltiplos componentes no mesmo arquivo
// CartaoJogo.tsx exportando também EstadoJogo e AreaPalpite
```

---

## Resumo rápido

| Decisão | Resposta |
|---|---|
| Como represento um retorno da API? | Classe em `model/` com `deObjeto` (sem zod) |
| Quantas classes de entity por arquivo? | Uma |
| Estilo de service? | Classe por composição (tem `requisicaoService`, **não** estende) |
| Stateless vs stateful? | Stateless = instância compartilhada; stateful = instância única no composition root |
| Posso chamar `fetch` nativo? | Não — sempre via `requisicaoService.fetch` |
| Quantos componentes por arquivo? | Um (mesmo sem `export`) |
| Onde o arquivo mora (pasta/segmento)? | Não é aqui — ver [fsd](../fsd/SKILL.md) |
| Isto é domínio ou UI? | Não é aqui — ver [separacao-dominio-ui](../separacao-dominio-ui/SKILL.md) |
