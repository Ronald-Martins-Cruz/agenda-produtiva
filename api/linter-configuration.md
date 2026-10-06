# Analise estatica da API

## Objetivo

Este documento especifica a analise estatica de cada API criada a partir do
projeto-padrao. A configuracao pertence a cada projeto gerado: cada API mantem
suas dependencias, seus arquivos de configuracao e seus comandos de validacao.

A documentacao descreve as politicas para pessoas; as configuracoes das
ferramentas sao a especificacao executavel dessas politicas.

O pipeline recomendado e:

```text
TypeScript -> typescript-eslint -> type-coverage -> dependency-cruiser -> Semgrep
```

## Principio de responsabilidade unica

Cada politica deve ter uma ferramenta proprietaria. Nao se deve implementar a
mesma regra em ESLint, dependency-cruiser e Semgrep simultaneamente apenas
porque isso e tecnicamente possivel. Duplicacoes produzem diagnosticos
repetidos, excecoes divergentes e manutencao desnecessaria.

Uma regra deve ficar na ferramenta que possui o modelo de analise mais adequado:

| Ferramenta | Responsabilidade principal |
| --- | --- |
| TypeScript | Correcao de tipos e validade da compilacao |
| ESLint | Problemas locais de TypeScript e exports sem importadores |
| type-coverage | Medida global da presenca de tipos seguros no projeto |
| dependency-cruiser | Grafo de imports e limites entre camadas |
| Semgrep | Seguranca e padroes estruturais proprios da API |

## TypeScript

O `tsconfig.json` e a fonte da verdade para a interpretacao do codigo. Deve
manter `strict: true` e as opcoes de compilacao do projeto.

O TypeScript e responsavel por:

- incompatibilidades de tipos;
- nulabilidade e fluxo de tipos;
- resolucao de modulos durante a compilacao;
- validade do artefato gerado.

Variaveis locais e parametros nao utilizados pertencem ao ESLint, que permite
tratar explicitamente nomes iniciados por `_`. Por isso, `noUnusedLocals` e
`noUnusedParameters` nao precisam ser usados como uma segunda politica no
projeto-padrao.

Testes TypeScript que nao participam do build devem possuir um TSConfig proprio,
por exemplo `spec/tsconfig.json` com `noEmit: true`. Isso permite que editores e
ferramentas type-aware analisem `spec/**/*.ts` sem incluir os testes no build de
producao.

## typescript-eslint

### Configuracao-base

Usar ESLint em flat config, no arquivo `eslint.config.mjs`, com:

- `@eslint/js`;
- `typescript-eslint`;
- `globals` para os ambientes Node.js necessarios;
- `js.configs.recommended`;
- `tseslint.configs.recommendedTypeChecked`;
- `tseslint.configs.stylisticTypeChecked`;
- `parserOptions.projectService: true`.

`strictTypeChecked` nao faz parte da configuracao-base. Ele pode ser adotado por
um projeto depois de avaliacao explicita, pois e mais opinativo e sua composicao
de regras nao e considerada estavel entre versoes menores.

O lint deve analisar:

- `src/**/*.ts`;
- `spec/**/*.ts`;
- scripts operacionais `.cjs` mantidos pelo projeto;
- o proprio arquivo de configuracao do ESLint.

Deve ignorar artefatos como `node_modules/`, `dist/`, `coverage/`, logs e arquivos
gerados.

### Politicas pertencentes ao ESLint

- detectar promises esquecidas ou usadas em callbacks incompativeis;
- impedir operacoes inseguras sobre valores `any`;
- proibir `any` explicito, salvo excecao local justificada;
- exigir `import type` e `export type` quando aplicavel;
- detectar `switch` nao exaustivo sobre unions;
- detectar variaveis e parametros locais nao utilizados;
- proibir exports sem importadores em `src/**/*.ts` e `spec/**/*.ts`, salvo os
  pontos de extensao explicitos do template;
- aceitar parametro intencionalmente nao utilizado apenas com prefixo `_`;
- proibir `process.env` em `src/`, exceto em `src/config/env.ts`;
- reportar diretivas `eslint-disable` que nao sejam mais necessarias;
- encerrar com erro se houver qualquer warning.

`console.*` e leitura direta de ambiente podem ser permitidos por override em
scripts operacionais e na infraestrutura de testes quando forem necessarios.

O ESLint nao deve fiscalizar dependencias entre camadas, modulos orfaos, SQL ou
fluxos de dados sensiveis. Entre as formas de codigo morto global, apenas exports
sem importadores pertencem ao ESLint.

### Regras concretas recomendadas

A primeira politica ja materializada em regra concreta e a de variaveis e
parametros nao utilizados. A regra base `no-unused-vars` deve ser desligada para
nao duplicar diagnostico com a versao type-aware; a fiscalizacao fica com
`@typescript-eslint/no-unused-vars`, que aceita a excecao por prefixo `_`:

```js
rules: {
  'no-unused-vars': 'off',
  '@typescript-eslint/no-unused-vars': [
    'error',
    {
      argsIgnorePattern: '^_',
      varsIgnorePattern: '^_',
      caughtErrorsIgnorePattern: '^_',
    },
  ],
}
```

O papel de cada item:

- `no-unused-vars: 'off'` evita diagnostico repetido entre a regra base do ESLint
  e a versao type-aware, aplicando o principio de responsabilidade unica dentro
  da propria ferramenta.
- `argsIgnorePattern: '^_'` libera parametro que existe por contrato, mas nao e
  usado, como `_req`.
- `varsIgnorePattern: '^_'` libera variavel local intencionalmente nao usada.
- `caughtErrorsIgnorePattern: '^_'` libera `catch (_e)` que nao usa o erro.

Essa regra e a expressao concreta das politicas "detectar variaveis e parametros
locais nao utilizados" e "aceitar parametro intencionalmente nao utilizado apenas
com prefixo `_`". Por pertencer ao ESLint, `noUnusedLocals` e `noUnusedParameters`
nao devem ser mantidos no `tsconfig.json`, conforme a secao TypeScript.

Exports sem importadores devem ser detectados por `import-x/no-unused-modules`,
do `eslint-plugin-import-x`, com `unusedExports: true`. A analise inclui codigo de
producao e testes, e nao ignora exports de tipos. O
`eslint-import-resolver-typescript` deve resolver imports NodeNext escritos com
extensao `.js` para seus fontes `.ts`:

```js
rules: {
  'import-x/no-unused-modules': [
    'error',
    {
      unusedExports: true,
      ignoreExports: [
        'src/excecoes/NaoAutorizadoException.ts',
        'src/excecoes/NaoEncontradoException.ts',
        'src/excecoes/RegraNegocioException.ts',
        'src/validacao/entrada.ts',
      ],
    },
  ],
}
```

Essa politica nao detecta arquivos inteiros que nao sejam alcancados por nenhuma
entrada. Modulos orfaos continuam fora do pipeline-base.

As quatro entradas de `ignoreExports` sao pontos de extensao entregues antes do
primeiro dominio: a funcao compartilhada de validacao e as excecoes padrao de
autorizacao, recurso ausente e regra de negocio. A lista deve permanecer nominal
e minima; diretorios ou globs amplos fariam novos exports mortos passarem sem
diagnostico. Quando um projeto remover um desses pontos de extensao, deve remover
tambem sua excecao da configuracao.

O ESLint deve permanecer no major 9 enquanto `import-x/no-unused-modules`
depender da API `FileEnumerator`, removida no ESLint 10. No ESLint 10, a regra e
inoperante; portanto, atualizar o major sem substituir ou revalidar essa politica
eliminaria silenciosamente o bloqueio.

No flat config do ESLint 9, essa mesma API ainda consulta um arquivo legado para
enumerar os arquivos ignorados. Por isso, `.eslintrc.json` deve existir apenas
como ponte de compatibilidade, com `root: true` e os mesmos artefatos ignorados em
`eslint.config.mjs`. As regras continuam definidas exclusivamente no flat config.

## type-coverage

O type-coverage mede a proporcao de identificadores cujo tipo nao e `any`. Seu
papel e fornecer um indicador global e impedir a degradacao silenciosa da
cobertura de tipos.

Diretrizes:

- executar em modo `strict`, para considerar tipos compostos que contenham
  `any`;
- analisar o mesmo TSConfig usado pelo codigo correspondente;
- definir um limite minimo explicito;
- iniciar com meta de 100%;
- evitar comentarios de ignore; toda excecao deve ser pequena e justificada.

O ESLint continua responsavel pelo diagnostico pontual de usos inseguros. O
type-coverage e responsavel pela metrica agregada e pela sua regressao.

## dependency-cruiser

O dependency-cruiser e a fonte da verdade para a arquitetura de modulos. Suas
regras devem usar caminhos relativos ao projeto e representar as camadas da API.

### Politicas obrigatorias

- nenhum modulo de `src/` pode importar arquivos de `spec/`;
- gestores nao podem importar Express, drivers de banco, controladores ou
  implementacoes `*EmBDR`;
- controladores nao podem importar drivers de banco, conexoes ou repositorios
  concretos;
- entidades e DTOs nao podem depender de Express ou drivers de banco;
- contratos de repositorio nao podem depender de Express ou de implementacoes
  concretas;
- repositorios concretos nao podem depender de controladores ou gestores;
- excecoes de dominio e HTTP nao podem depender de controladores, gestores ou
  repositorios;
- dependencias circulares sao proibidas;
- imports nao resolviveis sao proibidos;
- codigo de producao nao pode depender de arquivos exclusivos de teste.

As regras devem possuir nome, comentario explicando a fronteira e severidade de
erro. Excecoes devem ser pontuais por caminho; nao devem liberar uma camada
inteira.

O detector de modulos orfaos do dependency-cruiser nao deve ser habilitado no
pipeline-base. O ESLint ja detecta exports sem importadores; arquivos orfaos e
higiene do `package.json` ficam fora do escopo atual do projeto-padrao.
`api/docs/knip.md` registra o Knip como opcao futura, caso essa decisao seja
reavaliada.

## Semgrep

Semgrep deve implementar invariantes estruturais e de seguranca especificos da
API que nao sejam bem representados por tipos ou pelo grafo de imports.

### Politicas iniciais recomendadas

- detectar entrada externa usada na construcao dinamica de SQL;
- detectar dados sensiveis enviados ao logger;
- detectar respostas HTTP que exponham stack trace, SQL, credenciais ou detalhes
  de conexao;
- impedir serializacao de erro bruto em resposta HTTP, exceto `res.json(error)`
  dentro de bloco protegido por `error instanceof ExcecaoHttp`;
- detectar blocos `catch` de controladores que nao encaminhem o erro com
  `next(error)`;
- proibir APIs inseguras ou depreciadas definidas pela organizacao;
- em repositorios, exigir `type` para aliases estruturais de linhas SQL, em vez
  de `interface Linha*`.

Regras para autenticacao de rotas devem ser adicionadas somente depois que a
convencao de middleware/autorizacao estiver estabilizada no template. Antes
disso, a regra tenderia a gerar falsos positivos e excecoes prematuras.

`ExcecaoHttp` pode ser serializada diretamente apenas porque define um contrato
publico de `toJSON()`, retornando o DTO de erro exposto ao cliente. Subclasses
podem carregar detalhes internos para log/diagnostico, mas esses detalhes nao
podem aparecer no JSON publico.


Regras Semgrep proprias devem possuir:

- identificador estavel;
- mensagem que explique o risco e a correcao esperada;
- severidade explicita;
- caminhos incluidos e excluidos;
- exemplos positivos, que devem produzir finding;
- exemplos negativos, que nao devem produzir finding.

Uma nova regra deve ser executada inicialmente em modo de auditoria. Ela so deve
bloquear o CI depois que seus falsos positivos forem corrigidos e seus testes
forem adicionados.

Semgrep nao deve repetir regras simples que ja fornecem feedback imediato pelo
ESLint, como `process.env`.

## Estrutura esperada

Cada API gerada deve convergir para uma estrutura semelhante a:

```text
api/
|-- .eslintrc.json
|-- eslint.config.mjs
|-- dependency-cruiser.config.mjs
|-- semgrep/
|   |-- rules/
|   |   |-- api-security.yml
|   |   `-- api-conventions.yml
|   `-- tests/
|-- spec/
|   `-- tsconfig.json
`-- tsconfig.json
```

Os nomes exatos podem acompanhar convencoes das ferramentas, mas a separacao de responsabilidades deste documento deve ser preservada.

<!-- LIDO ATÉ AQUI -->

## Comandos e integracao

O `package.json` deve expor comandos independentes, com nomes equivalentes a:

```text
typecheck
lint
type-coverage
deps:check
semgrep:validate
semgrep:test
semgrep:audit
semgrep
check:static
```

Semgrep e uma CLI externa ao ecossistema npm do projeto. O setup registra os
scripts, mas a maquina/CI precisa disponibilizar o comando `semgrep` no `PATH`
antes de executar `pnpm semgrep` ou `pnpm check:static`.

`check:static` deve executar todas as verificacoes e falhar na primeira
violacao. Testes automatizados e build continuam sendo gates separados, podendo
ser reunidos por um comando `check`:

```text
check = check:static + test + build
```

No editor e durante o desenvolvimento, o ESLint oferece o ciclo de feedback mais
rapido. No CI, todas as ferramentas sao obrigatorias. O cache de cada ferramenta
pode ser utilizado localmente, mas seus arquivos nao devem ser versionados.

## Supressoes

Supressoes sao excecoes de arquitetura e devem ser tratadas como tal:

- usar o menor escopo possivel;
- registrar o motivo junto da supressao;
- evitar listas globais de arquivos ignorados;
- remover a supressao quando ela deixar de ser necessaria;
- nao reduzir a severidade de uma regra apenas para fazer o pipeline passar.

Quando uma ferramenta detectar um problema pertencente a outra, a correcao deve
ser feita na configuracao da ferramenta proprietaria, evitando manter duas
implementacoes da mesma politica.

## Criterios de aceite

A analise estatica do projeto-padrao estara completa quando:

- todas as ferramentas tiverem configuracao versionada;
- cada politica deste documento estiver associada a uma unica ferramenta;
- `check:static` terminar sem erros nem warnings;
- uma promise esquecida fizer o ESLint falhar;
- um export sem importador e fora da lista nominal de pontos de extensao fizer o
  ESLint falhar;
- uma importacao proibida entre camadas fizer o dependency-cruiser falhar;
- uma queda abaixo da meta de tipos fizer o type-coverage falhar;
- um exemplo inseguro coberto pelas regras fizer o Semgrep falhar;
- os exemplos negativos das regras Semgrep permanecerem sem findings;
- supressoes existentes forem justificadas e revisaveis.

## Referencias

- [typescript-eslint: typed linting](https://typescript-eslint.io/getting-started/typed-linting/)
- [typescript-eslint: configuracoes compartilhadas](https://typescript-eslint.io/users/configs/)
- [eslint-plugin-import-x: `no-unused-modules`](https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/no-unused-modules.md)
- [eslint-import-resolver-typescript](https://github.com/import-js/eslint-import-resolver-typescript)
- [type-coverage](https://github.com/plantain-00/type-coverage)
- [dependency-cruiser: referencia de regras](https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md)
- [Semgrep: ideias e estrutura de regras](https://semgrep.dev/docs/writing-rules/rule-ideas)
- [Semgrep: testes de regras](https://semgrep.dev/docs/writing-rules/testing-rules)
