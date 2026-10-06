---
name: separacao-dominio-ui
description: Separar regra de negócio (domínio) da apresentação (UI) num front React — reconhecer o que é domínio, UI ou orquestração e extrair domínio de dentro de componentes/hooks. Acionar ao decidir onde mora uma regra/função, ao ver lógica de negócio dentro de um .tsx ou hook, ou ao revisar um componente que "sabe demais" sobre regras. NÃO cobre placement de segmentos (skill fsd) nem como o código é escrito (skill convencoes-implementacao).
metadata:
  version: "1.0.0"
---

# Separação domínio / UI no front

Onde mora a **regra de negócio** num front React e como mantê-la **fora dos
componentes**. Cobre como *reconhecer* o que é domínio, UI ou orquestração, e a
*técnica* de extrair domínio de dentro de um componente.

Esta skill é **eixo-A (estrutura)**: responde *o que é domínio vs UI e como
separar*. Ela **não** reensina placement de segmentos/Public API (isso é da
[fsd](../fsd/SKILL.md)) nem *como* o código é escrito (classe vs `type`, estilo
de service — isso é eixo-B, da [convencoes-implementacao](../convencoes-implementacao/SKILL.md)).

## Quando acionar

- Ao decidir **onde** colocar uma função/regra: dentro do componente, num
  módulo ao lado, ou na camada de domínio.
- Ao perceber lógica de negócio escrita **dentro de um `.tsx`** (ou de um hook).
- Ao escrever um hook com `useEffect`/`useState` que esconde uma **decisão** de
  negócio.
- Ao revisar um componente que "sabe demais" sobre regras.

## Premissa: o React não dá casa ao domínio

Num back em camadas, ninguém põe regra de negócio no controller — o framework
oferece um lugar óbvio (`model`/`service`) e te empurra para lá. **O React não
oferece esse lugar.** A única estrutura que ele dá é o componente. Por padrão,
todo código gravita para o componente, porque é a única "casa" que existe — e a
função fica um scroll acima do JSX, ali do lado, tentadora.

O erro de modelo mental é: *"estou fazendo um app React, logo meu código mora em
componentes."* Mas **regra de domínio não é código React.** Uma regra como
"o prazo está aberto?" é `(Date, Date) => boolean` — não importa `react`, não
tem JSX, não tem hook. Se ela está dentro de um componente, está lá por acidente
histórico (foi onde precisou primeiro), não por pertencimento.

A disciplina é inteiramente sua: **criar a casa não-React para o domínio e
respeitar a direção de dependência.** Não é uma técnica de React — é a *ausência*
de React. Na prática, separar costuma ser só mover a função e mudar o import.

## O teste decisivo

> **Apague a dependência `react`. O seu domínio ainda compila?**

Se as regras de negócio somem junto com os arquivos `.tsx`, elas estavam no
lugar errado. Se a camada de domínio compila sozinha, sem React, a separação
está certa. Use isso como veredito objetivo, não como gosto.

## Os três baldes

Quase tudo que parece "lógica do componente" é, na verdade, uma de três coisas —
com casas e estratégias de teste diferentes:

| Balde | O que é | Mora em | Testa-se |
| --- | --- | --- | --- |
| **Domínio** | `(dado) => resposta`, regra pura; sem React, sem vocabulário de UI | camada de domínio (fora da UI) | unitário puro, alto valor |
| **UI** | apresentação e vocabulário visual: cor, variante, ícone, texto, formato | junto do componente | baixo valor unitário; é só renderização |
| **Orquestração** | coordenação com estado/efeito: quando disparar, debounce, fetch, adaptar dado de framework | hook/adaptador na camada de UI | difícil — extraia a decisão pura (ver adiante) |

### Teste de classificação

Para cada função, em ordem:

1. Importa de `react`, retorna JSX, ou devolve **vocabulário de UI** (cor,
   variante, CSS, texto de tela)? → **UI**.
2. É `(dado) => resposta` sem React e sem vocabulário de UI? → **domínio**.
3. É coordenação com **estado/efeito** (timer, fetch, ler objeto do framework)?
   → **orquestração** (e tem uma decisão pura escondida — extraia, item abaixo).

O ponto que mais escapa: **vocabulário de UI nunca é domínio.** Uma função que
devolve `"verde" | "vermelho"` ou `"2 itens"` parece regra, mas é tradução de um
estado de domínio em pixel/texto. Fica na UI.

## Onde o domínio mora (placement, não representação)

Decidido que algo é domínio, a casa se escolhe por **coesão**:

- Regra que fala de **uma** entidade e usa **só os dados dela** → fica **junto
  dessa entidade**.
- Regra que **cruza** entidades, é um **processo**, ou precisa de algo **externo**
  → vira um **módulo de domínio próprio**.

O critério evita a *god-entity*: no instante em que uma regra precisa do mundo
lá fora (outra entidade, config, transporte), ela não pertence "dentro" de uma
entidade — é um módulo.

> **Eixo-B, deferido:** *como* representar essa regra — método numa classe vs
> função pura sobre um `type`, com ou sem zod — é **convenção de implementação**,
> não estrutura. Não decida isso aqui; siga a
> [convencoes-implementacao](../convencoes-implementacao/SKILL.md).
> Esta peça só afirma que a regra é **domínio puro** e **onde** ela mora.

## Partir, não mover

Arquivos costumam vir **misturados**: formatação de tela e regra de negócio no
mesmo `.ts`, ou helpers de domínio e helpers de UI no mesmo componente.

A operação certa quase nunca é "arrastar o arquivo inteiro para outra pasta" —
é **cortar o arquivo na costura** domínio/apresentação. Um arquivo de
"formatação" que também contém "o prazo está aberto?" se parte: os formatadores
ficam na UI; a regra de prazo desce para o domínio.

## Direção de dependência no limite domínio/UI

A regra de ouro: **a UI depende do domínio; o domínio nunca depende da UI.** O
domínio é o núcleo estável — não conhece componente, hook nem framework.

Na prática, o que muda ao separar é só o **caminho do import**:

```ts
// antes — domínio preso num arquivo da camada de UI:
import { prazoAberto } from "./formatacao";

// depois — domínio é dono:
import { prazoAberto } from "@/<camada-de-dominio>/prazo";
```

Esse caminho de import *é* a arquitetura. Para a direção completa entre segmentos
(`ui → api → model → lib`), a fachada e o isolamento entre features, **siga a
[fsd](../fsd/SKILL.md)** — esta peça não a reescreve.

## Lógica com estado: núcleo puro + hook fino

O que de fato prende lógica no componente não são as funções puras — é o
**estado**. Um debounce, um auto-save, um fetch usam `useEffect`/`useRef` e
parecem intransferíveis. Parecem, mas escondem uma **decisão** que é pura.

Separe a **decisão** (o quê/se) do **efeito** (o quando/como):

```ts
// núcleo puro — domínio/decisão, testável sem React
export function proximoValorAEnviar(
  atual: string,
  ultimoEnviado: string | null,
): string | null {
  if (atual.trim() === "") return null;
  if (atual === ultimoEnviado) return null;
  return atual;
}
```

```tsx
// hook fino — só o efeito (encanamento), sem regra embutida
function useAutoSalvar(
  valor: string,
  ultimoEnviado: string | null,
  salvar: (v: string) => void,
) {
  useEffect(() => {
    const proximo = proximoValorAEnviar(valor, ultimoEnviado);
    if (proximo === null) return;
    const id = setTimeout(() => salvar(proximo), 600);
    return () => clearTimeout(id);
  }, [valor, ultimoEnviado, salvar]);
}
```

A parte que tem bug de verdade (mudou? já enviei? vale enviar?) virou função
pura no domínio; o hook ficou só com o `setTimeout`. Custom hook **organiza**,
mas continua sendo React (só testa renderizando) — quem dá **testabilidade** é o
núcleo puro por baixo.

## Árvore de decisão

Para cada pedaço de lógica, na ordem:

1. **É integridade/segurança, ou um valor que outra fonte (back) computa?**
   → o front não é dono. Não vira domínio do front; é cópia descartável de UX ou
   vem pronto de fora.
2. **É vocabulário ou aparência de UI** (cor, variante, ícone, texto, formato)?
   → **UI**, junto do componente.
3. **É regra de domínio que o front legitimamente possui?**
   → **núcleo de domínio**. Sobre uma entidade só → junto dela; cruza
   entidades/processo → módulo próprio.
4. **É coordenação com estado** (debounce, fetch, adaptar dado de framework)?
   → **hook/adaptador** na UI, com a **decisão pura extraída** para o passo 3.

## Fronteira com outras skills (donos distintos)

Para o trio não ter "dois donos da mesma decisão":

| Decisão | Dono |
| --- | --- |
| O que é domínio vs UI vs orquestração; como extrair domínio do componente | **esta peça** |
| Em que pasta/segmento o arquivo fica; fachada/Public API; direção entre segmentos; isolamento entre features | **[fsd](../fsd/SKILL.md)** |
| *Como* o código é escrito: entidade como classe vs `type`/zod, estilo de service, acesso HTTP | **[convencoes-implementacao](../convencoes-implementacao/SKILL.md)** |

## O que NÃO fazer

```ts
// ❌ vocabulário de UI dentro do domínio (sujou o núcleo puro)
export function corDoStatus(s: Status): "verde" | "vermelho" { /* ... */ }
//            ^ devolve pixel → é UI, não domínio

// ❌ regra de domínio escrita dentro do componente / da camada de UI
function MeuComponente() {
  const aberto = agora.getTime() < limite.getTime(); // regra solta no JSX
}

// ❌ hook com a regra embutida em vez de um núcleo puro por baixo
function useAlgo() {
  useEffect(() => {
    if (valor !== "" && valor !== ultimo) salvar(valor); // decisão presa no efeito
  });
}

// ❌ domínio importando UI (inverte a direção de dependência)
import { Badge } from "@/components/ui/badge"; // dentro de um arquivo de domínio
```

## Checklist ao criar/revisar

- [ ] Cada função foi classificada em **domínio / UI / orquestração** pelo teste.
- [ ] Nenhuma regra de domínio mora dentro de um `.tsx` ou de um hook.
- [ ] Nenhum vocabulário de UI (cor, variante, texto, formato) vazou para o
      domínio.
- [ ] Arquivos mistos foram **partidos na costura**, não movidos inteiros.
- [ ] A UI importa do domínio; **nenhum** arquivo de domínio importa da UI.
- [ ] Toda lógica com estado tem a **decisão pura extraída**; o hook é só efeito.
- [ ] O domínio **compila sem `react`** (teste decisivo).
- [ ] Representação (classe vs `type`, estilo de service) foi deixada para a
      [convencoes-implementacao](../convencoes-implementacao/SKILL.md), não decidida aqui.
