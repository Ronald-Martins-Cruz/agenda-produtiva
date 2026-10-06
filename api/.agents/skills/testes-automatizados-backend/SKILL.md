---
name: testes-automatizados-backend
description: Use ao criar ou alterar qualquer funcionalidade do back-end (`api/`), especialmente classes gestoras (`GestorDominio`), regras de negócio e domínios, mesmo que a solicitação não mencione testes; use também ao escrever ou revisar specs, ajustar a massa de teste ou validar a suite. Orienta TDD obrigatório com Vitest, derivação dos casos a partir dos critérios de aceitação, massa DML (`api/sql/teste/`) preferida a mocks, estrutura dos specs, exceções tipadas e verificação de efeitos no banco.
---

# Testes Automatizados do Back-end

## Nunca exclua testes automatizados, caso alguma função pare de existir ou algum teste deixe de fazer sentido me informe, mas não exclua.

## Objetivo

Padronizar a escrita de testes automatizados da API. O foco são as **classes gestoras** (`Gestor<Dominio>`), exercitadas contra um **banco de teste real populado por DML**, e não contra dados mockados. Mockar só quando o gestor não tocar banco (lógica pura).

A massa de teste vive como DML em [api/sql/teste/](../../../sql/teste/). Preferir DML adequado a mock: é mais fiel ao comportamento real (FKs, tipos, colação, fuso) e cobre cenários de regra de negócio de uma só vez para vários specs.

## Quando acionar

- Criar ou alterar um domínio, uma classe gestora ou uma regra de negócio da API.
- Adicionar ou modificar um comportamento público, mesmo que a solicitação não
  mencione testes.
- Criar um novo spec para uma classe gestora.
- Ajustar/estender a massa de teste em `api/sql/teste/` para cobrir um cenário.
- Revisar se um teste respeita as convenções (nome, local, seed, determinismo).
- Rodar e validar a suite.

## Fluxo TDD obrigatório

1. Definir o comportamento esperado e identificar os critérios de aceitação da
   funcionalidade.
2. Derivar dos critérios de aceitação os casos de teste: cobrir o caminho feliz
   e os erros e bordas relevantes da funcionalidade nova ou alterada.
3. Escrever ou ajustar o spec **antes de alterar o código de produção**.
4. Executar primeiro o spec afetado e confirmar que ele falha pelo comportamento
   ainda não implementado. Falhas de infraestrutura, compilação ou configuração
   não constituem uma etapa vermelha válida.
5. Implementar somente o necessário no código de produção para fazer o teste
   passar.
6. Executar novamente o spec afetado e confirmar que está verde.
7. Refatorar, se necessário, mantendo o spec verde.
8. Executar a suite completa e confirmar que permanece verde.


## Stack e comandos

- Runner: **Vitest** (`vitest`, em `devDependencies`).
- Rodar a suite: `pnpm test` (= `cross-env ENV_FILE=.env.test vitest run --no-file-parallelism`).
- Popular manualmente o banco de testes (debug): `pnpm db:seed` (= `node scripts/popular-dados-teste.cjs`, que carrega `.env.test`).
- `--no-file-parallelism` é **obrigatório**: todos os specs compartilham o mesmo banco de teste e cada arquivo re-popula a massa no `beforeAll`. Rodar arquivos em paralelo faria um corromper a massa do outro.

## Pré-requisitos (ambiente)

Os testes rodam contra um PostgreSQL real e separado dos demais ambientes, configurado em `.env.test`:

1. Crie `api/.env.test` a partir de `api/.env.test.example`, mantenha `ENVIRONMENT=test` e preencha `DB_NAME`, `DB_HOST`, `DB_PORT`, `DB_USER` e `DB_PASSWORD` com as credenciais de um banco exclusivo de testes. Inclua também os segredos exigidos pelo caminho exercitado. Testes de lógica pura que não chamam `carregarEnv()` não exigem o arquivo completo.
2. Crie o banco de testes e aplique nele as migrações do projeto (`pnpm db:migrar:teste`; o `pnpm db:seed` também aplica as pendentes, a partir de `api/sql/migracoes/`). Não reutilize os bancos de desenvolvimento ou produção.
3. **Banco de testes descartável e separado.** O comando `pnpm test` seleciona `.env.test` por meio de `ENV_FILE=.env.test`; o script de seed também carrega `.env.test` diretamente. A suíte e o seed compartilham somente esse banco de testes, cujas tabelas são limpas e repovoadas. O seed exige `ENVIRONMENT=test` e recusa os demais ambientes como salvaguarda, mas essa validação não substitui a separação física do banco.

## Convenções de arquivo

- Local: `api/spec/`.
- Nome: **`NomeDaClasseTestada.spec.ts`** (ex.: `GestorUsuario.spec.ts`, `GestorPedido.spec.ts`). O nome do arquivo espelha exatamente a classe sob teste.
- `tsconfig.json` tem `rootDir: "src"` e `include: ["src/**/*"]`, então `pnpm build` **não** type-checa a pasta `spec/`. A validação de tipos e comportamento dos testes vem de `pnpm test` (Vitest usa esbuild).

## Organização por classe e método

- Criar exatamente um `describe` de nível superior com o nome da classe testada.
- Para cada método público testado, criar um `describe` filho com o nome exato do método.
- Colocar todo `it` dentro do `describe` do método que ele exercita.
- Nunca colocar um `it` diretamente dentro do `describe` da classe.
- Manter hooks, fábrica do gestor e recursos compartilhados no `describe` da classe.

## Massa de teste em DML (`api/sql/teste/`)

Os arquivos `.sql` vivem em `api/sql/teste/` e são nomeados com prefixo numérico para fixar a ordem (ex.: `001-limpar-tabelas.sql`, `010-usuarios.sql`, `020-pedidos.sql`).

Como o seed funciona ([scripts/popular-dados-teste.cjs](../../../scripts/popular-dados-teste.cjs)):

- Carrega as variáveis diretamente de `api/.env.test`, independentemente do arquivo selecionado para desenvolvimento ou produção.
- Recusa execução se o `ENVIRONMENT` declarado em `.env.test` não for `test` (guard de segurança).
- Conecta no banco (`DB_*`) via cliente `pg` e roda **todos os `.sql` numa única transação** (`BEGIN`/`COMMIT`; `ROLLBACK` em qualquer erro).
- `pg` executa múltiplos statements num único `query(texto)` **nativamente** — não existe (nem é preciso) a flag `multipleStatements` do MySQL.
- Define `SET LOCAL TIME ZONE 'UTC'` (as datas dos arquivos são UTC) e `SELECT set_config('app.agora_seed', CURRENT_TIMESTAMP::text, true)` — um parâmetro de configuração transaction-local, lido nos `.sql` por `current_setting('app.agora_seed')`.
- Lê e aplica os arquivos em **ordem alfabética do nome** (por isso os prefixos numéricos); o script não mantém lista fixa de arquivos.
- **A limpeza é um `.sql`, não parte do script.** Um arquivo de limpeza (ex.: `001-limpar-tabelas.sql`) apaga na ordem filho→pai; os arquivos de inserção vêm depois, na ordem pai→filho (respeitando FK).

Regras ao mexer na massa:

- **Ordem importa.** O prefixo numérico do nome define a ordem: limpeza primeiro, depois pais, depois filhos. Ao adicionar uma tabela nova, escolha um prefixo que a posicione corretamente e acrescente o `DELETE` correspondente ao arquivo de limpeza (na ordem inversa).
- **Datas em UTC** e no formato `'YYYY-MM-DD HH:MM:SS'`. Para linhas que precisam ser relativas ao "agora" do teste, use `current_setting('app.agora_seed')::timestamp` (ex.: `current_setting('app.agora_seed')::timestamp + INTERVAL '30 minutes'` para um registro "agendado").
- **Ancorar cenários em IDs/chaves fixas e conhecidas.** Os specs dependem de chaves estáveis (ex.: um `id` que tem filhos; um registro já encerrado; um registro sem relacionamento definido). Documente no comentário do `.sql` o que cada bloco representa e não reaproveite uma chave para dois cenários conflitantes.
- Preferir **estender** a massa existente a duplicar; um mesmo conjunto serve a vários specs.

## Estrutura padrão de um spec de gestor (com banco)

Use este esqueleto. Importe a classe gestora, seus repositórios `...EmBDR` e as exceções tipadas que for verificar.

```ts
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../src/config/env.js";
import { GestorConexao } from "../src/conexao/GestorConexao.js";
// import { GestorDominio } from "../src/modulos/Dominio/GestorDominio.js";
// import { RepositorioDominioEmBDR } from "../src/modulos/Dominio/RepositorioDominioEmBDR.js";
// import { type Relogio } from "../src/modulos/relogio/Relogio.js";
// import { NaoEncontradoException } from "../src/excecoes/NaoEncontradoException.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "..");

// Constantes ancoradas na massa de api/sql/teste/*.sql.
const idComFilhos = 156;
const agoraComJanelaAberta = "2026-05-20T12:00:00.000Z";

describe("GestorDominio", () => {
  let pool: Pool | undefined;

  beforeAll(async () => {
    // `pnpm test` define ENV_FILE=.env.test; carregarEnv() valida e normaliza
    // esse arquivo. O seed abaixo também carrega `.env.test` diretamente.
    const env = carregarEnv();
    if (env.environment !== "test") {
      throw new Error(
        "Testes com banco so podem usar ENVIRONMENT=test",
      );
    }

    // Repopula a massa de teste antes da suite do arquivo.
    await execFileAsync(
      process.execPath,
      [path.join(raizApi, "scripts", "popular-dados-teste.cjs")],
      { cwd: raizApi },
    );

    // O pool `pg` e validado por `conexaoPostgres(...)` antes de ser devolvido.
    pool = await new GestorConexao().conexaoPostgres({
      database: env.dbName,
      host: env.dbHost,
      port: env.dbPort,
      user: env.dbUser,
      password: env.dbPassword,
    });
  }, 60_000);

  afterAll(async () => {
    await pool?.end();
  });

  // Fabrica o gestor com repositórios reais sobre o pool.
  // Para gestores sensíveis a tempo, injete um dublê da interface `Relogio`
  // fixado num instante — o mesmo contrato que o `Instanciador` liga ao
  // `GestorRelogio` em produção.
  function criarGestor(agoraIso = agoraComJanelaAberta): GestorDominio {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    const relogio: Relogio = { agora: () => new Date(agoraIso) };

    return new GestorDominio(
      new RepositorioDominioEmBDR(pool),
      relogio,
    );
  }

  describe("algumMetodo", () => {
    it("descreve o comportamento esperado", async () => {
      const resultado = await criarGestor().algumMetodo(idComFilhos);

      // Asserções: tipo, campos relevantes, exceção tipada, etc.
    });
  });
});
```

Pontos-chave:

- **Unidade sob teste = o gestor**, montado à mão com `new Repositorio<Dominio>EmBDR(pool)` (mesma composição do `Instanciador`, sem passar pelo HTTP).
- A conexão do spec vem de `carregarEnv()` e, portanto, do `.env.test` selecionado pelo script `pnpm test`; não leia credenciais de banco diretamente de `process.env`.
- `beforeAll` com timeout generoso (`60_000`) porque inclui o seed.
- O pool `pg` é criado e validado de forma **assíncrona** (`await new GestorConexao().conexaoPostgres(...)`); a assinatura exata de `conexaoPostgres(...)` é definida pela camada de conexão do projeto (skill de arquitetura) — aqui é ilustrativa e espelha a composição do `Instanciador`/bootstrap.
- `afterAll` sempre fecha o pool (`pool?.end()`).
- A fábrica `criarGestor(...)` centraliza a montagem e checa o pool.
- O `describe` externo identifica a classe; cada `describe` filho identifica um método; todo `it` fica dentro do método correspondente.

## Determinismo

- **Relógio injetável:** gestores que dependem de tempo recebem a interface `Relogio` (`agora(): Date`) no construtor, implementada em produção por `GestorRelogio` e ligada pelo `Instanciador`. Nos testes, injete um dublê dessa interface fixado num instante (`{ agora: () => new Date(iso) }`) e crie constantes nomeadas por cenário (`agoraComJanelaAberta`, `agoraAposEncerramento...`). Nunca dependa do relógio real.
- **Configuração custosa memoizada:** se o caminho sob teste usar uma configuração cara vinda de `carregarEnv()` (por exemplo, o custo de um hash), reduza o valor no `beforeAll` e restaure no `afterAll`, guardando o original (o objeto de `env` é memoizado, então a mutação vale para o código sob teste). Mantenha o teste rápido sem alterar o comportamento.
- **Mutações compartilham estado dentro do arquivo:** o seed roda uma vez por arquivo (`beforeAll`) e os `it` rodam em ordem. Testes que escrevem (ex.: `salvar`) mutam a massa para os seguintes. Para evitar interferência, use fixtures distintas por cenário (ex.: uma chave "sem filhos" só para o teste de inserção) e não dependa de um estado que um teste anterior alterou.

## Quando NÃO precisa de banco

Se o gestor for **lógica pura** (sem repositório/IO), não rode o seed nem abra pool. Teste a classe diretamente: basta instanciá-la e verificar suas operações, ajustando no `beforeAll` qualquer configuração cara que ela leia de `carregarEnv()` (ex.: o custo de um hash). Seed e pool só quando houver acesso a banco.

## Asserções

**A expectativa vem do DML que conhecemos, escrita como literal no teste.** Como a massa é fixa e conhecida, o resultado esperado de um método de leitura já é sabido de antemão — escreva-o como valor literal. **Nunca re-consulte o banco (SQL) para montar o esperado de um método de leitura:** a busca é justamente o que está sob teste, então comparar o retorno do gestor com outra consulta apenas reimplementa a query e é circular e contraproducente. O teste afirma "a busca retorna os registros que sabemos estar no DML", não "a busca retorna o que outra busca retorna".

- Instância e igualdade parcial de objetos: verifique primeiro se o retorno possui o tipo concreto esperado com `expect(x).toBeInstanceOf(ClasseEsperada)`; depois, compare os campos relevantes com `expect(x).toEqual(expect.objectContaining({ ... }))`. Em listas, verifique a instância do item relevante com `expect(item).toBeInstanceOf(ClasseEsperada)` e sua presença com `expect(lista).toContainEqual(expect.objectContaining({ ... }))`.
- Matchers de tipo/forma quando o valor é dinâmico: `expect.any(Number)`, `expect.stringMatching(/.../)`.
- **Exceções tipadas** (preferir verificar o tipo e, quando a mensagem for contrato, também a mensagem):
  ```ts
  await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
  await expect(promessa).rejects.toThrow("Pedido nao encontrado");
  ```
- **Leitura (obter/listar):** afirme que o retorno contém/iguala as entidades que o DML garante existir, comparando contra literais conhecidos (quantidade, ids, campos). Ex.: `expect(itens).toHaveLength(3)` e `expect(itens).toContainEqual(expect.objectContaining({ pedidoId: 42, status: "aprovado" }))`. Sem consulta SQL para descobrir o esperado — ele já é conhecido.
- **Escrita (salvar/processar):** prefira afirmar o **retorno do próprio gestor**, que descreve o efeito, contra literais conhecidos. Consulte o `pool` **apenas** para confirmar a **persistência** de um efeito que o retorno não expõe (ex.: uma coluna `status` após o processamento), com consulta parametrizada por placeholders `$1` e tipando a linha pelo genérico de `pool.query<{ status: string }>(sql, [id])` — leia o resultado em `.rows` (o `pg` não usa `RowDataPacket`). Mesmo assim, compare o que foi lido contra o valor esperado conhecido, nunca contra outra consulta usada como "verdade".

## Exceções disponíveis (`src/excecoes`)

`EntradaInvalidaException`, `NaoEncontradoException`, `NaoAutorizadoException`, `RegraNegocioException`, `RepositorioException`. Verifique a exceção que o gestor realmente lança para cada cenário (entrada inválida, recurso ausente, autorização, regra de negócio, falha de repositório).

## Boas práticas

- Manter um arquivo de spec por classe gestora e agrupar todos os `it` pelo método exercitado, em `describe` aninhado ao da classe.
- Nomes de `it` descrevem o comportamento, em português, no padrão do projeto.
- Derivar os casos dos critérios de aceitação e cobrir o caminho feliz e os
  cenários de erro/borda relevantes da funcionalidade nova ou alterada.
- Ancore os dados em constantes nomeadas no topo do arquivo, ligadas a chaves conhecidas da massa.
- Não registre credenciais/segredos; não logue `env`.
- Se um cenário novo exigir dados que a massa não tem, **estenda o DML** em `api/sql/teste/` (com comentário) em vez de mockar.
- Nos testes do gestor, usar o **validador real** injetado; não mockar o validador — a validação de entrada faz parte do comportamento do gestor.

## Validação

- Rode primeiro o spec afetado, por exemplo com
  `pnpm test -- caminhoDaSpec.ts`, e garanta que esteja verde.
- Depois, rode `pnpm test` sem filtro e garanta a suite completa verde. A
  funcionalidade só está concluída quando as duas validações passam.
- Lembre que `pnpm build` não cobre `spec/`; a verificação dos testes é o próprio `pnpm test`.
- Se a massa foi alterada, confirme que `node scripts/popular-dados-teste.cjs` carrega o `.env.test` e roda sem erro de FK/SQL antes de rodar a suite.

## Checklist

- [ ] Casos derivados dos critérios de aceitação antes da implementação.
- [ ] Spec escrito ou ajustado antes do código de produção e falha esperada
  confirmada pelo comportamento ausente.
- [ ] Arquivo em `api/spec/` nomeado `NomeDaClasseTestada.spec.ts`.
- [ ] `.env.test` aponta para um banco exclusivo de testes e declara `ENVIRONMENT=test`.
- [ ] Gestor com banco: `beforeAll` roda o seed e abre pool; `afterAll` fecha pool; fábrica `criarGestor(...)`.
- [ ] Gestor de lógica pura: sem seed/pool, instanciação direta.
- [ ] Tempo tratado por um dublê da interface `Relogio` injetado; nada depende do relógio real.
- [ ] Dados ancorados em chaves conhecidas da massa; novos cenários estendem o DML, não mockam.
- [ ] Leitura asserida contra valores literais conhecidos do DML, sem re-consultar o banco para montar o esperado.
- [ ] Cenários de erro verificam exceção tipada (e mensagem, quando for contrato).
- [ ] Escrita: retorno do gestor asserido; consulta ao banco só para confirmar persistência que o retorno não expõe.
- [ ] Spec afetado verde em execução direcionada.
- [ ] Suite completa verde com `pnpm test` sem filtro.
