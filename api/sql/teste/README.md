# Massa de teste

Coloque neste diretorio os arquivos `.sql` usados para popular exclusivamente o
banco de testes configurado em `api/.env.test`.

A mesma massa e usada pelos specs Vitest da API e pelos testes E2E Playwright do
app. Como ambos executam o seed destrutivo, as suites devem rodar em sequencia.

O template ja nasce com dois arquivos, que sustentam os specs da autenticacao:

- `001-limpar-tabelas.sql`: zera a massa antes de qualquer insercao. Acrescente
  aqui cada tabela nova do projeto.
- `005-usuarios-login.sql`: os tres usuarios que cobrem os desfechos do login
  (ativo, inativo e sem senha), com ids fixos de 1 a 3.

Acrescente as massas dos demais dominios em arquivos numerados posteriores.

O comando `node scripts/popular-dados-teste.cjs` carrega diretamente `.env.test`
e executa os arquivos em ordem alfabetica, dentro de uma transacao. Use prefixos
numericos para deixar a ordem explicita, especialmente quando houver chaves
estrangeiras:

```text
001-limpar-tabelas.sql
005-usuarios-login.sql
010-pedidos.sql
```

## Valores gerados pelo seed

Alguns valores nao podem ser escritos no `.sql`: o hash de senha depende do
`PEPPER` e do `BCRYPT_ROUNDS` do ambiente, e um hash colado no arquivo quebraria
assim que alguem trocasse a pimenta. O script calcula esses valores e os publica
como parametros de sessao validos apenas dentro da transacao do seed, que o SQL
le com `current_setting`:

| Parametro | Conteudo |
|---|---|
| `app.agora_seed` | `CURRENT_TIMESTAMP` do inicio da transacao, para datas relativas estaveis |
| `app.senha_hash_usuario_teste` | hash da senha `senha-correta` |

Para acrescentar outro hash, some uma chamada a `gerarSenhaHash` e mais um
`set_config` em `scripts/popular-dados-teste.cjs`.

O arquivo de limpeza pode usar `TRUNCATE ... RESTART IDENTITY CASCADE` quando
a massa puder ser reiniciada por completo. Se usar `DELETE`, remova primeiro os
registros filhos e depois os pais. Os arquivos de insercao devem fazer o
inverso.

Como todos os arquivos rodam dentro de uma unica transacao, nao inclua comandos
que nao podem ser executados em transacao, como `CREATE DATABASE`, `VACUUM` ou
`CREATE INDEX CONCURRENTLY`.

Por seguranca, o script exige que `.env.test` declare `ENVIRONMENT=test` e recusa
a execucao para qualquer outro valor. As credenciais `DB_*` desse arquivo devem
apontar para um banco exclusivo e descartavel, separado de desenvolvimento e
producao.
