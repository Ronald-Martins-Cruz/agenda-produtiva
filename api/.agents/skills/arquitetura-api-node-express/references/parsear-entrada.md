# Referencia de `parsearEntrada`

Consultar esta referencia apenas quando o projeto ainda nao possuir uma funcao compartilhada de parse ou quando for necessario auditar o contrato da implementacao existente.

A implementacao existente no projeto e a fonte da verdade. Nao substituir uma funcao compativel apenas para igualar o exemplo abaixo.

## Contrato esperado

- Receber um schema zod e dados externos tipados como `unknown`.
- Usar `safeParse` e retornar os dados tipados e transformados pelo schema.
- Converter falhas em `EntradaInvalidaException` (HTTP 400), coletando **todas** as mensagens de falha declaradas no schema (uma por campo inválido). A `EntradaInvalidaException` aceita `string | string[]`; a resposta HTTP final é sempre o envelope `{ "codigo": string, "errors": string[] }`.
- Manter schemas e regras de dominio fora do modulo compartilhado.

## Implementacao de referencia

```ts
// src/validacao/entrada.ts
import { z, type ZodType } from "zod";
import { EntradaInvalidaException } from "../excecoes/EntradaInvalidaException.js";

export function parsearEntrada<S extends ZodType>(
  schema: S,
  dados: unknown,
): z.infer<S> {
  const resultado = schema.safeParse(dados);

  if (!resultado.success) {
    const mensagens = resultado.error.issues.map((issue) => {
      const caminho = issue.path.join(".");
      return caminho ? `${caminho}: ${issue.message}` : issue.message;
    });

    throw new EntradaInvalidaException(
      mensagens.length ? mensagens : "Entrada invalida",
    );
  }

  return resultado.data;
}
```
