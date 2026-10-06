---
name: arquitetura-api-node-express
description: Use em APIs Node.js + Express + TypeScript que devem seguir uma arquitetura em camadas com bootstrap enxuto, env centralizado via dotenv, persistencia relacional em PostgreSQL via `pg` (pool injetado, placeholders `$1`), controladores HTTP, gestores de aplicacao, repositorios de banco, entidades/DTOs simples, infraestrutura transversal e build TypeScript. Acione ao criar novos dominios, rotas, gestores, repositorios, entidades, conexoes, middlewares, variaveis de ambiente ou ao portar esta arquitetura para outro sistema.
---

# Arquitetura API Node Express

## Objetivo

Aplicar uma arquitetura simples, previsivel e facil de portar para APIs de consulta em Node.js, Express e TypeScript.

Use a estrutura como padrao, mas adapte nomes de dominio, bancos, autenticacao e regras de negocio ao sistema alvo.

## Estrutura Recomendada

- `src/index.ts`: bootstrap da API, middlewares globais, composicao inicial, chamada de `registrarRotas` e middleware global de erro.
- `src/rotas/registrarRotas.ts`: cria os controladores pelo `Instanciador` e registra as rotas da aplicacao.
- `src/config/env.ts`: modulo de ambiente que expoe `carregarEnv()` — carrega o arquivo indicado por `ENV_FILE`, valida as variaveis obrigatorias e devolve o objeto `env` normalizado (memoizado). Importar o modulo nao tem efeito colateral: `dotenv` e a validacao so rodam na 1a chamada. Evite acessar `process.env` fora deste modulo.
- `src/conexao`: `GestorConexao` cria pools `pg` (`await conexaoPostgres(...)` -> `Pool` validado) para bancos ou servicos externos.
- `src/modulos/<Dominio>/<Dominio>Controlador.ts`: adaptadores HTTP. Ler `req.params`, `req.query` e `req.body`; repassar a entrada bruta aos gestores; retornar JSON. Em Express 5, erros lancados ou rejeicoes de Promises retornadas seguem automaticamente para o middleware de erro.
- `src/modulos/<Dominio>/Validador<Dominio>.ts`: schemas zod das entradas HTTP do dominio, tipos inferidos (`z.infer`) e classe concreta (sem interface) com um metodo por operacao. Declarar os schemas no topo deste arquivo e validar a entrada bruta delegando a funcao `parsearEntrada`. Injetar o validador no gestor. Nao criar um arquivo separado apenas para os schemas.
- `src/modulos/<Dominio>/Gestor<Dominio>.ts`: orquestracao de regras de aplicacao. Delega a validacao de entrada ao `Validador<Dominio>`, acessa persistencia exclusivamente por repositorios e aplica as regras que dependem de I/O. Nao injetar nem expor pool ou conexao de banco ao gestor.
- `src/modulos/<Dominio>/Repositorio<Dominio>.ts`: contrato do repositorio.
- `src/modulos/<Dominio>/Repositorio<Dominio>EmBDR.ts`: SQL, parametros, acesso ao pool e mapeamento de linhas.
- `src/modulos/<Dominio>/<Dominio>.ts`: entidade de dominio. Criar DTOs de saida separados somente quando o contrato HTTP exigir outra representacao.
- `src/modulos/<FonteNaoDeterministica>`: contrato e implementacao de cada fonte nao-deterministica em arquivos separados, nomeados pelo tipo (por exemplo, `relogio/Relogio.ts` e `relogio/GestorRelogio.ts`).
- `src/excecoes`: excecoes tipadas da aplicacao.
- `src/validacao/entrada.ts`: funcao pura `parsearEntrada`, compartilhada pelos validadores para executar schemas zod e converter falhas em `EntradaInvalidaException`. Nao colocar schemas de dominio neste modulo. Se o projeto ja possuir essa funcao, trata-la como fonte da verdade; se nao possuir, consultar [a referencia de `parsearEntrada`](references/parsear-entrada.md).
- `src/infraestrutura`: middlewares, logging, autorizacao e tratamento transversal.
- `src/instanciador`: composicao lazy de gestores e repositorios com injecao de dependencias.
- `docs/openapi.yaml`: contrato publico HTTP.

## Tratamento de exceções

- A lógica dos métodos dos repositórios deve estar envolvida num try/catch e repositórios devem sempre lançar `RepositorioException` com uma mensagem de erro genérica. Por exemplo: erro ao buscar `nomeDoDominio`.
- Erros de entrada inválida devem ser lançados como `EntradaInvalidaException` com mensagens como: `Campo X é obrigatório` ou `Campo Y deve ser um número`.
- **Corpo da resposta de erro:** toda exceção HTTP é traduzida sempre para o mesmo envelope JSON `{ "codigo": string, "errors": string[] }`. A base `ExcecaoHttp` carrega `mensagens: string[]`; exceções de mensagem única resultam em `{ "errors": ["mensagem"] }`, e `EntradaInvalidaException` pode carregar várias (uma por campo inválido). O front trata sempre um array, distinguindo sucesso de erro pelo status HTTP.
- **O campo `codigo`** é o nome da classe da exceção (`this.name`, por exemplo `"NaoAutorizadoException"`), ou `"ErroInesperado"` quando o erro não estende `ExcecaoHttp`. Ele existe para o cliente decidir por código, não por texto: duas exceções podem compartilhar o mesmo status HTTP e exigir tratamentos diferentes — é assim que o front distingue "não há sessão" de "a sessão expirou", ambas 401. Toda exceção nova deve atribuir `this.name` no construtor, senão o `codigo` sai como `"Error"`.

## Validação de Entrada com Zod

A validação de forma das entradas HTTP usa zod e ocorre dentro da chamada do gestor, não como middleware.

- **Onde:** o gestor delega a validação a um `Validador<Dominio>` injetado. A controladora permanece burra: repassa a entrada bruta (`req.body`, `req.params`, `req.query`) ao gestor sem validar.
- **Forma:** declarar os schemas zod e seus tipos inferidos no topo de `Validador<Dominio>.ts`. No mesmo arquivo, expor uma classe concreta (sem interface) com um metodo por operacao, que delega a funcao `parsearEntrada`. Manter os schemas encapsulados no modulo do validador e exportar apenas os tipos necessarios pelas demais camadas. Manter `parsearEntrada` em `src/validacao/entrada.ts`.
- **O que o schema cobre:** forma, tipos, coerção (`z.coerce`), transformação (`.trim()`, `.transform()`) e restrições estáticas (`.min`/`.max`, `enum`, tamanho).
- **Autorizacao:** colocar em middleware a autenticacao e a autorizacao transversal decidida apenas pelo contexto da requisicao, como perfil ou permissao. Manter no gestor a autorizacao que depende do recurso consultado ou de regras/estado do dominio, acessando dados somente por repositorios.
- **O que fica no gestor:** regras que dependem de I/O — existencia via repositorio, unicidade, relogio/janelas e autorizacao dependente do dominio.
- **Erro → 400 (ou o `status` pedido):** `parsearEntrada(schema, dados, status?)` faz `safeParse` e, na falha, lança `EntradaInvalidaException` com o `status` (400 por padrão). Os módulos da agenda (`tarefa`, `produtividade`) passam 422; usuário e autenticação seguem em 400. O módulo de exceções (`GestorExcecaoHttp`) não muda e não conhece zod; sem isso, um `ZodError` cru chegaria ao middleware e viraria 500 "Erro inesperado".
- **Tipo de entrada:** usar `z.infer<typeof schema>` como DTO de entrada do gestor — ja e o tipo de saida (transformado/coergido). Exportar somente os tipos realmente importados por outros arquivos; tipos usados apenas dentro do validador permanecem privados ao modulo.
- **Entrada bruta:** tipar como `unknown` os parametros de entrada externa recebidos pelo gestor e pelo validador ate o parse pelo schema zod.
- **Mensagens:** definir no codigo uma mensagem especifica para cada falha que o schema zod possa produzir; nao depender das mensagens padrao da biblioteca.

## Ambiente e arquivos `.env.*`

Preferir um modulo simples de ambiente, sem classe ou gestor dedicado. O modulo deve expor uma funcao `carregarEnv()` que exige `ENV_FILE`, carrega com `dotenv` o arquivo explicitamente selecionado, valida as variaveis obrigatorias e devolve um objeto `env` ja normalizado (memoizado).

Mantenha arquivos separados por ambiente: `.env.development`, `.env.test` e `.env.production`, criados a partir dos respectivos `.example`. Os scripts do pacote devem selecionar explicitamente o arquivo correto, por exemplo `ENV_FILE=.env.development` em `pnpm dev`, `ENV_FILE=.env.test` em `pnpm test` e `ENV_FILE=.env.production` em `pnpm start`. Use `cross-env` para que os comandos funcionem de forma portavel no Windows e em sistemas Unix.

## Retornos Estruturados de Aplicação

- Todo valor estruturado retornado por método público de gestor deve ser uma instância de uma classe de entidade ou DTO.
- Instanciar explicitamente o retorno com `new`; não retornar objeto literal.

**Importar o modulo nao pode ter efeito colateral**: nem `dotenv.config()` nem a validacao rodam no import — so na 1a chamada de `carregarEnv()`. Isso preserva o fail-fast (o boot chama a funcao cedo, em `index.ts`) sem forcar que qualquer `import` transitivo exija um arquivo de ambiente completo, o que quebraria testes de logica pura no carregamento do modulo.

Padrao recomendado:

```ts
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type Env, validarEnv } from "./validarEnv.js";

const raizApi = fileURLToPath(new URL("../../", import.meta.url));

let envCache: Env | undefined;

function resolverArquivoEnv(): string {
  const arquivoEnv = process.env.ENV_FILE?.trim();
  if (!arquivoEnv) {
    throw new Error("Variavel de ambiente obrigatoria ausente: ENV_FILE");
  }

  return path.resolve(raizApi, arquivoEnv);
}

// Importar este modulo nao tem efeito colateral: dotenv e a validacao
// so rodam na 1a chamada (memoizada) de carregarEnv().
export function carregarEnv(): Env {
  if (!envCache) {
    const arquivoEnv = resolverArquivoEnv();
    const resultado = dotenv.config({
      path: arquivoEnv,
      override: true,
      quiet: true,
    });
    if (resultado.error) {
      throw new Error(`Nao foi possivel carregar o arquivo ${arquivoEnv}`, {
        cause: resultado.error,
      });
    }

    // `validarEnv` concentra obrigatoriedade, conversoes, defaults e enums.
    envCache = validarEnv(resultado.parsed ?? {});
  }

  return envCache;
}
```

- Adaptar as chaves ao sistema alvo, mantendo nomes explicitos e conversoes na validacao centralizada (`validarEnv`).
- Exigir `ENV_FILE`; nao escolher silenciosamente um arquivo padrao.
- Usar fallback apenas para configuracoes opcionais ou com padrao claro, como `PORT`.
- Chamar `carregarEnv()` no boot (`index.ts`) e onde precisar do ambiente (conexoes, clientes externos); nunca usar `export const env` avaliado no import, nem ler `process.env` diretamente fora de `src/config/env.ts`. A unica informacao lida diretamente do processo e `ENV_FILE`; as variaveis da aplicacao devem vir do conteudo parseado do arquivo selecionado.
- Evitar registrar valores de `env`, strings de conexao, tokens ou senhas em logs e respostas HTTP.

## Fluxo de Bootstrap

1. Garantir que o script de execucao definiu `ENV_FILE` e chamar `carregarEnv()` de `src/config/env.ts` cedo, carregando o arquivo selecionado e validando variaveis obrigatorias (fail-fast).
2. Usar valores ja normalizados de `env` para porta, CORS, bancos e servicos externos.
3. Criar pools/conexoes por um gestor de conexao.
4. Encerrar o processo se uma conexao obrigatoria falhar na inicializacao.
5. Criar a aplicacao Express.
6. Registrar middlewares globais antes das rotas.
7. Criar o instanciador com as dependencias compartilhadas.
8. Chamar `registrarRotas(app, instanciador)`, que cria os controladores e registra as rotas.
9. Registrar middleware global de erro depois das rotas.
10. Iniciar `app.listen`.

## Fluxo de Requisicao

1. Express recebe a requisicao.
2. Middlewares globais tratam origem, autenticacao e autorizacao transversal quando aplicavel.
3. A callback assincrona da rota usa `await` ao chamar o controlador e retorna sua propria Promise ao Express.
4. O controlador chama o gestor pelo instanciador, repassando a entrada bruta.
5. O gestor delega a validacao ao `Validador<Dominio>` (que parseia via `parsearEntrada`), obtem dados ja tipados/transformados e orquestra as operacoes necessarias.
6. O repositorio executa a consulta parametrizada, mapeia as linhas para entidades e as devolve ao gestor.
7. O gestor aplica as regras restantes e, quando necessario, monta o DTO de saida antes de devolver o resultado ao controlador.
8. O controlador retorna JSON.
9. O Express 5 encaminha erros lancados e Promises rejeitadas para o middleware global de erro.

## Regras de Camadas

- Manter `index.ts` limitado a bootstrap, middlewares e composicao inicial.
- **Um repositorio e um gestor por modulo:** cada pasta em `src/modulos/` declara no maximo um repositorio (o contrato `Repositorio<Dominio>.ts` e sua implementacao `Repositorio<Dominio>EmBDR.ts` contam como um so) e um gestor (`Gestor<Dominio>.ts`). Precisar de um segundo repositorio ou gestor no mesmo modulo e sinal de que existe outro dominio: criar uma nova pasta em `src/modulos/` com o repositorio e o gestor dele, em vez de acumular `RepositorioOutraCoisa` ou `GestorOutraCoisa` no modulo existente. O limite vale para os arquivos que o modulo declara, nao para as dependencias do gestor: um gestor pode injetar o contrato de repositorio de outro modulo quando a regra de negocio exigir.
- Nao colocar SQL em controladores ou gestores.
- Nao injetar pool, conexao ou cliente de banco em gestores; todo acesso a persistencia passa por um contrato de repositorio.
- Nao colocar regra de negocio extensa em controladores.
- Nao usar `try/catch` em controladores quando o `catch` servir apenas para chamar `next(error)`. Em Express 5, retornar a Promise do handler e suficiente para encaminhar a falha ao middleware de erro.
- Nao acessar Express nem banco dentro de entidades/DTOs.
- Preferir injecao de dependencias via construtor.
- **Fontes não-determinísticas (relógio, aleatoriedade, geração de id):** definir uma interface para cada uma e injetá-la no gestor pelo construtor; registrar a implementação concreta no `Instanciador`. No gestor, obter tempo, aleatoriedade e ids gerados exclusivamente por esses colaboradores — não chamar `new Date()`, `Date.now()`, `Math.random()` ou geradores de id diretamente.
- Criar contratos de repositorio para isolar acesso a banco.
- Fazer repositorios retornarem entidades, nunca DTOs de saida HTTP. Quando o endpoint exigir DTO, monta-lo no gestor.
- Ao montar DTOs para colecoes, obter entidades relacionadas em lote por operacoes de repositorio apropriadas; nao executar uma consulta adicional por item. Preferir joins ou consultas em lote para evitar N + 1.
- Declarar tipos de linha de consulta no proprio repositorio que executa a query, usando `type` (e nao `interface`). Com `pg`, as linhas voltam como objetos simples em `result.rows`; declare `type LinhaDominio = { ... }` e passe esse tipo como generico de `pool.query<LinhaDominio>(...)`. Tipos de linha sao aliases estruturais de dados SQL; `type LinhaEstendida = Linha & { ... }` comunica melhor essa intencao e evita declaration merging silencioso.
- Mapear nulos e indefinidos antes de construir entidades.
- Usar parametros em queries; nao concatenar entrada do usuario em SQL.
- Nao adicionar escrita em banco em APIs originalmente desenhadas como consulta sem aprovacao explicita.

## Pseudocodigo por Camada

Use estes exemplos como molde de responsabilidade, nao como codigo final obrigatorio. Adaptar nomes, parametros, pools e bibliotecas ao sistema alvo.

### Conexao

O `GestorConexao` centraliza a criacao e a validacao do pool PostgreSQL. Como o `Pool` do `pg` conecta preguiçosamente, `conexaoPostgres(...)` deve ser assincrono e chamar internamente `validarConexao(pool)` antes de devolver o pool validado. A sonda `await pool.query("select 1")` fica encapsulada no gestor, nao no bootstrap.

```ts
import { Pool } from "pg";

type ConfigConexaoPostgres = {
  database: string;
  host: string;
  port: number;
  user: string;
  password: string;
  /** Numero maximo de conexoes no pool. Padrao: 20. */
  max?: number;
};

export class GestorConexao {
  async conexaoPostgres(config: ConfigConexaoPostgres): Promise<Pool> {
    const pool = new Pool({
      database: config.database,
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      max: config.max ?? 20,
    });

    try {
      await this.validarConexao(pool);
      return pool;
    } catch (error) {
      await pool.end().catch(() => undefined);
      throw error;
    }
  }

  /**
   * Forca uma consulta simples para abrir uma conexao do Pool.
   *
   * O pg cria pools de forma lazy: new Pool(...) monta o objeto, mas
   * nao garante que host, porta, credenciais e banco estao validos.
   * Esta sonda preserva o fail-fast na criacao da conexao.
   */
  private async validarConexao(pool: Pool): Promise<void> {
    await pool.query("select 1");
  }
}
```

### Controlador

Controladores devem apenas adaptar HTTP para a camada de aplicacao: ler entrada, repassar a entrada bruta ao gestor e responder JSON. Nao validar nem normalizar entrada no controlador — isso e responsabilidade do gestor (via validador). Em Express 5, nao receber `NextFunction` nem usar `try/catch` apenas para encaminhar erros; deixar que erros lancados e Promises rejeitadas cheguem automaticamente ao middleware global.

```ts
export class DominioControlador {
  constructor(private readonly gestorDominio: GestorDominio) {}

  async buscarPorId(req: Request, res: Response) {
    const resultado = await this.gestorDominio.buscarPorId(req.params);

    return res.json(resultado);
  }

  async listar(req: Request, res: Response) {
    const resultado = await this.gestorDominio.listar(req.query);

    return res.json(resultado);
  }
}

app.get("/dominios/:id", async (req, res) => {
  await dominioControlador.buscarPorId(req, res);
});

app.get("/dominios", async (req, res) => {
  await dominioControlador.listar(req, res);
});
```

As chamadas `app.get(...)` pertencem a `src/rotas/registrarRotas.ts`. O exemplo omite middlewares de rota porque eles variam entre projetos. Rotas reais podem — e normalmente vao — incluir middlewares de autenticacao, autorizacao ou outros requisitos transversais antes do controlador; preservar a ordem exigida pelo projeto.

Declarar a callback da rota como `async` e usar `await` ao chamar o controlador. O `await` suspende apenas essa callback enquanto a Promise esta pendente; ele nao bloqueia o Node.js nem impede o atendimento de outras requisicoes. Se o controlador rejeitar, a Promise da callback tambem rejeita e o Express 5 encaminha o erro ao middleware global. Nao chamar o controlador sem `await` ou `return`, pois isso deixaria sua Promise desconectada do ciclo da requisicao.

### Validador e schemas de entrada

Declarar no topo do arquivo um schema zod por operacao, cobrindo forma, coercao, transformacao e restricoes estaticas. Definir uma mensagem especifica no codigo para cada falha possivel. Inferir desses schemas os DTOs de entrada e exportar somente os tipos necessarios pelas demais camadas. Como `params` e `query` chegam como strings, usar `z.coerce` quando for preciso converte-los.

No mesmo arquivo, manter uma classe concreta (sem interface) com um metodo por operacao. Cada metodo recebe `unknown` e delega a `parsearEntrada`. Injetar a classe no gestor pelo `Instanciador`.

```ts
// ValidadorDominio.ts
import { z } from "zod";
import { parsearEntrada } from "../../validacao/entrada.js";

const buscarDominioSchema = z.object({
  id: z.coerce
    .number({ error: "ID deve ser um numero" })
    .int({ error: "ID deve ser um numero inteiro" })
    .positive({ error: "ID deve ser maior que zero" }),
}, { error: "Parametros da busca devem formar um objeto" });

const listarDominioSchema = z.object({
  codigo: z
    .string({ error: "Codigo deve ser texto" })
    .trim()
    .min(1, { error: "Codigo nao pode ser vazio" })
    .optional(),
  nome: z
    .string({ error: "Nome deve ser texto" })
    .trim()
    .min(1, { error: "Nome nao pode ser vazio" })
    .optional(),
}, { error: "Filtros devem formar um objeto" });

type ParametrosBuscarDominio = z.infer<typeof buscarDominioSchema>;
export type FiltrosDominio = z.infer<typeof listarDominioSchema>;

export class ValidadorDominio {
  buscarPorId(brutos: unknown): ParametrosBuscarDominio {
    return parsearEntrada(buscarDominioSchema, brutos);
  }

  listar(brutos: unknown): FiltrosDominio {
    return parsearEntrada(listarDominioSchema, brutos);
  }
}
```

No exemplo, `ParametrosBuscarDominio` permanece interno porque nenhum outro arquivo o importa. `FiltrosDominio` e exportado porque tambem tipa o contrato do repositorio. Esses tipos nao precisam ser sempre exportados. Ajustar a sintaxe de mensagens a versao de zod instalada, mantendo as mensagens explicitas.

### Fontes não-determinísticas

Quando um gestor depender de relógio, aleatoriedade ou geração de id, criar um módulo próprio em `src/modulos/`. Manter a interface e a implementação em arquivos separados, cada um com o nome do seu tipo. Por exemplo:

```ts
// src/modulos/relogio/Relogio.ts
export interface Relogio {
  agora(): Date;
}
```

```ts
// src/modulos/relogio/GestorRelogio.ts
import type { Relogio } from "./Relogio.js";

export class GestorRelogio implements Relogio {
  agora(): Date {
    return new Date();
  }
}
```

Somente a implementação concreta acessa a fonte não-determinística diretamente. O gestor de domínio depende da interface e o `Instanciador` faz a fiação com a implementação concreta.

### Gestor

Gestores delegam a validacao de entrada ao validador injetado e concentram as regras que dependem de I/O (existencia, unicidade, relogio/janelas e autorizacao dependente do recurso ou do estado do dominio). Autenticacao e autorizacao transversal permanecem nos middlewares.

```ts
import type { Relogio } from "../relogio/Relogio.js";
import type { ValidadorDominio } from "./ValidadorDominio.js";

export class GestorDominio {
  constructor(
    private readonly repositorioDominio: RepositorioDominio,
    private readonly validadorDominio: ValidadorDominio,
    private readonly relogio: Relogio,
  ) {}

  async buscarPorId(parametrosBrutos: unknown): Promise<Dominio> {
    const { id } = this.validadorDominio.buscarPorId(parametrosBrutos);
    const dominio = await this.repositorioDominio.buscarPorId(id);

    if (!dominio) {
      throw new NaoEncontradoException("Dominio nao encontrado");
    }

    if (dominio.expirouEm(this.relogio.agora())) {
      throw new RegraNegocioException("Dominio expirado");
    }

    return dominio;
  }

  async listar(filtrosBrutos: unknown): Promise<Dominio[]> {
    const filtros = this.validadorDominio.listar(filtrosBrutos);

    return this.repositorioDominio.listar(filtros);
  }
}
```

### Repositorio

O contrato deve expressar a necessidade do gestor sem expor detalhes do banco.

```ts
export interface RepositorioDominio {
  buscarPorId(id: number): Promise<Dominio | null>;
  listar(filtros: FiltrosDominio): Promise<Dominio[]>;
}
```

A implementacao em banco deve conter SQL, parametros, tipos de linha, tratamento de falhas e mapeamento para entidades.

Orientacoes para evitar SQL injection:

- Nunca concatenar valores vindos de `req.params`, `req.query`, `req.body` ou qualquer entrada externa diretamente na string SQL.
- Usar consultas parametrizadas com `pool.query(sql, valores)`, passando os valores externos em array posicional e lendo o resultado em `.rows`.
- Para filtros opcionais, selecionar apenas fragmentos SQL completos e constantes definidos no codigo, como `AND NOME LIKE $1`, e vincular cada valor externo pelos parametros posicionais de `query(sql, valores)`. Nunca formar o fragmento, operador ou nome da coluna a partir de texto externo.
- Placeholders protegem valores, mas nao parametrizam identificadores ou palavras-chave SQL. Para coluna de ordenacao e direcao `ASC`/`DESC`, mapear cada opcao externa aceita para um fragmento interno constante — por exemplo, `nome` para `NOME` — e rejeitar opcoes fora dessa whitelist.
- Em `pg`, o mesmo placeholder pode ser reutilizado quando o mesmo valor aparece mais de uma vez na query, por exemplo `$1` em duas condicoes.

```ts
import { type Pool } from "pg";

type LinhaDominio = {
  ID: string | number | null;
  NOME: string | null;
};

export class RepositorioDominioEmBDR implements RepositorioDominio {
  constructor(private readonly pool: Pool) {}

  async buscarPorId(id: number): Promise<Dominio | null> {
    try {
      const { rows } = await this.pool.query<LinhaDominio>(
        "select ID, NOME from DOMINIO where ID = $1",
        [id],
      );

      const linha = rows[0];
      if (!linha) {
        return null;
      }

      return this.mapearLinha(linha);
    } catch (error) {
      throw new RepositorioException("Erro ao buscar dominio");
    }
  }

  async listar(filtros: FiltrosDominio): Promise<Dominio[]> {
    try {
      let nome: string | null = null;
      if (filtros.nome) {
        nome = `%${filtros.nome}%`;
      }
      // `$1` reutilizado; o cast `::text` fixa o tipo do parametro para o `is null`.
      const { rows } = await this.pool.query<LinhaDominio>(
        "select ID, NOME from DOMINIO where ($1::text is null or NOME like $1)",
        [nome],
      );

      return rows.map((linha) => this.mapearLinha(linha));
    } catch (error) {
      throw new RepositorioException("Erro ao listar dominios");
    }
  }

  private mapearLinha(linha: LinhaDominio): Dominio {
    return new Dominio({
      id: String(linha.ID ?? ""),
      nome: linha.NOME ?? "",
    });
  }
}
```

### Instanciador

O instanciador deve montar dependencias uma vez e reutilizar instancias de forma lazy.

O `Pool` recebido pelo instanciador ja deve vir validado de `await new GestorConexao().conexaoPostgres(config)`. O instanciador nao chama `validarConexao` e nao deve ter metodo para instanciar `GestorConexao` (`getGestorConexao()`, `criarGestorConexao()` ou equivalente), porque a criacao e validacao da conexao pertencem ao bootstrap (`index.ts`).

```ts
import { type Pool } from "pg";

export class Instanciador {
  private gestorDominio?: GestorDominio;
  private repositorioDominio?: RepositorioDominio;
  private validadorDominio?: ValidadorDominio;
  private relogio?: Relogio;

  constructor(private readonly pool: Pool) {}

  getGestorDominio(): GestorDominio {
    if (!this.gestorDominio) {
      this.gestorDominio = new GestorDominio(
        this.getRepositorioDominio(),
        this.getValidadorDominio(),
        this.getRelogio(),
      );
    }

    return this.gestorDominio;
  }

  private getRepositorioDominio(): RepositorioDominio {
    if (!this.repositorioDominio) {
      this.repositorioDominio = new RepositorioDominioEmBDR(this.pool);
    }

    return this.repositorioDominio;
  }

  private getValidadorDominio(): ValidadorDominio {
    if (!this.validadorDominio) {
      this.validadorDominio = new ValidadorDominio();
    }

    return this.validadorDominio;
  }

  private getRelogio(): Relogio {
    if (!this.relogio) {
      this.relogio = new GestorRelogio();
    }

    return this.relogio;
  }
}
```

## Criando Um Novo Dominio

1. Acionar a skill `testes-automatizados-backend` antes de escrever codigo de
   producao e seguir seu fluxo TDD durante toda a funcionalidade.
2. Definir os comportamentos esperados e os criterios de aceitacao do dominio;
   derivar deles o caminho feliz e os erros e bordas relevantes. Se algum
   comportamento pedir um segundo repositorio ou gestor em um modulo que ja
   existe, trata-lo como um dominio novo, em pasta propria (ver "Regras de
   Camadas").
3. Escrever no spec do gestor o primeiro comportamento e executar o spec
   direcionado para confirmar a falha esperada pelo comportamento ausente.
4. Implementar somente o incremento necessario nas camadas envolvidas —
   entidade ou DTO, validador, contrato e implementacao do repositorio, gestor e
   controlador — ate esse teste passar. Executar novamente o spec direcionado.
5. Repetir o ciclo teste vermelho -> incremento minimo -> teste verde para cada
   comportamento definido, sem antecipar codigo para casos ainda nao exercitados.
6. Registrar as dependencias lazy no `Instanciador` e a rota em `src/rotas/registrarRotas.ts`
   quando os comportamentos correspondentes estiverem implementados.
7. Se criar ou alterar erros, acionar a skill de excecoes.
8. Como validacoes finais, atualizar e conferir `docs/openapi.yaml` com a skill
   `atualizar-contrato-openapi` quando houver mudanca no contrato publico, rodar
   `pnpm build` e, por ultimo, executar a suite completa com `pnpm test`.

## Convencoes

- Preservar o idioma e o padrao de nomes existentes no projeto alvo.
- Usar TypeScript estrito.
- Usar a biblioteca **`date-fns`** para manipulação de datas e horas, concentrando essas operações em um gestor separado e injetado onde necessário; não chamar `date-fns` diretamente nos gestores de domínio.
- Retornar uma instância de domínio ou DTO nos endpoints.
- Cada excecao carrega seu proprio status HTTP e suas mensagens publicas (estende `ExcecaoHttp`, que expoe `status` e `mensagens: string[]`); o middleware de excecoes e o ponto unico de traducao excecao->resposta, lendo `error.status` e `error.mensagens` genericamente e respondendo sempre com o envelope `{ "codigo": string, "errors": string[] }`.
- Nao registrar credenciais, tokens, strings de conexao ou payloads sensiveis.
- Nao expor detalhes internos de SQL, conexao ou stack trace em respostas HTTP.
- Ao adicionar middlewares, documentar a ordem e o motivo no `AGENTS.md` do projeto alvo quando a ordem afetar o comportamento.

## Validacao

- Executar os testes automatizados do projeto (por exemplo, `pnpm test`) e corrigir falhas antes de finalizar.
- Rodar `pnpm build` quando houver alteracao em TypeScript.
- Para mudancas em validadores, cobrir entradas validas, coercao/transformacao e cada falha relevante, verificando as mensagens especificas.
- Para mudancas de contrato HTTP, conferir `docs/openapi.yaml`.
- Para mudancas em excecoes, conferir status HTTP, corpo da resposta (envelope `{ "codigo": string, "errors": string[] }`), atribuicao de `this.name` no construtor e logging.
