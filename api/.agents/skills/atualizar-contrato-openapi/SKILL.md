---
name: atualizar-contrato-openapi
description: Use em APIs Express quando adicionar, remover, renomear ou alterar endpoints, metodos HTTP, caminhos, parametros de rota, query params, headers publicos, corpo JSON, schemas de resposta, status HTTP, mensagens de erro ou qualquer comportamento observavel pelo consumidor. Sempre comparar o codigo real com docs/openapi.yaml e atualizar o contrato no mesmo trabalho quando houver mudanca publica.
---

# Atualizar Contrato OpenAPI

## Objetivo

Manter `docs/openapi.yaml` sincronizado com o comportamento HTTP real da API.

O codigo e a fonte primaria de comportamento. O OpenAPI e a documentacao formal para consumidores.

## Fluxo Obrigatorio

1. Identificar quais endpoints foram afetados.
2. Ler as rotas em `src/rotas/registrarRotas.ts` e nos roteadores adicionais, quando existirem.
3. Ler controladores, gestores, entidades, tipos, validacoes e repositorios afetados quando puderem alterar o contrato publico.
4. Comparar comportamento real com `docs/openapi.yaml`.
5. Atualizar `docs/openapi.yaml` quando houver mudanca publica.
6. Remover operacoes do OpenAPI quando endpoints forem removidos.
7. Manter o OpenAPI inalterado quando a mudanca for interna; mencionar isso na resposta final.
8. Rodar `pnpm build` quando tambem houver alteracao em TypeScript.

## O Que Conta Como Contrato Publico

- Metodo HTTP.
- Caminho da rota.
- Parametros de rota.
- Query params.
- Headers publicos obrigatorios ou opcionais.
- Corpo JSON de requisicao.
- Schema de resposta.
- Status HTTP.
- Mensagens retornadas ao consumidor.
- Regras de negocio observaveis pelo consumidor.

## Regras Para `docs/openapi.yaml`

- Usar OpenAPI em YAML, preferencialmente `openapi: 3.1.0`.
- Documentar a API para consumidores, nao para mantenedores internos.
- Nao incluir detalhes de banco, variaveis de ambiente, stack interna, comandos de desenvolvimento ou decisoes de implementacao.
- Nao inventar endpoints, campos, status, mensagens ou exemplos ausentes do codigo.
- Usar `servers` para representar a URL base.
- Usar `paths` para endpoints.
- Usar `components.schemas` para objetos reutilizaveis.
- Usar `components.responses` para respostas reutilizaveis quando fizer sentido.
- Usar `operationId` estavel, claro e unico.
- Usar `summary` curto e objetivo.
- Usar `description` apenas quando o comportamento precisar de explicacao adicional.
- Documentar parametros obrigatorios e opcionais.
- Documentar exemplos curtos e representativos.
- Documentar todos os status HTTP conhecidos.
- Documentar mensagens quando fizerem parte do comportamento observavel.
- Preferir schemas explicitos em vez de descricoes vagas.
- Em respostas de erro simples, documentar corretamente se o retorno e string, objeto ou array.
- Manter indentacao YAML correta e consistente.

## Estrutura Base

```yaml
openapi: 3.1.0
info:
  title: Nome da API
  version: 1.0.0
  description: API utilizada por sistemas consumidores.

servers:
  - url: "{baseUrl}"
    variables:
      baseUrl:
        default: "http://localhost:3000"
        description: URL base conforme o ambiente.

tags:
  - name: Dominio
    description: Operacoes relacionadas ao dominio.

paths:
  /recursos:
    get:
      tags:
        - Dominio
      operationId: listarRecursos
      summary: Lista recursos
      responses:
        "200":
          description: Recursos retornados com sucesso.
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: "#/components/schemas/Recurso"

components:
  schemas:
    Recurso:
      type: object
      required:
        - id
      properties:
        id:
          type: integer
          example: 1
```
