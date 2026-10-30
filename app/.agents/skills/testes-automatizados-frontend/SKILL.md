---
name: testes-automatizados-frontend
description: Use ao criar ou alterar qualquer funcionalidade do front-end (`app/`), mesmo que a solicitacao nao mencione testes; use tambem ao escrever ou revisar cenarios E2E, Page Objects ou a massa compartilhada exigida por um fluxo do usuario. Orienta TDD obrigatorio exclusivamente com o Playwright ja configurado no projeto, com comportamento observavel, seletores semanticos e validacao direcionada nos specs da mudanca.
---

# Testes Automatizados do Front-end

## Objetivo

Padronizar o desenvolvimento orientado a testes das funcionalidades do app. O
teste deve exercitar, pelo navegador, um comportamento que o usuario consegue
observar. Todo cenario usa Page Object para encapsular navegacao, seletores e
acoes da pagina.

Esta skill usa somente o Playwright E2E ja configurado no projeto. Nao introduza
Vitest, Jest, React Testing Library, testes de componente ou outro runner no diretório app. Ao
criar ou alterar Page Objects, consulte tambem a skill de terceiros
`playwright-page-object-model` para as convencoes estruturais detalhadas.

## Quando acionar

- Criar ou alterar uma funcionalidade, feature, pagina ou fluxo do usuario no
  app, mesmo que a solicitacao nao mencione testes.
- Adicionar ou modificar um comportamento observavel da interface.
- Escrever ou revisar um spec Playwright ou um Page Object.
- Alterar a massa SQL compartilhada para viabilizar um cenario E2E.
- Validar uma funcionalidade do app antes de conclui-la.

Nao crie testes retroativos para codigo legado que nao foi afetado pela
funcionalidade em desenvolvimento e nao adicione cenarios apenas para aumentar
cobertura.

## Fluxo TDD obrigatorio

1. Definir o comportamento esperado do ponto de vista do usuario e explicitar
   seus criterios de aceitacao.
2. Derivar desses criterios o caminho feliz e os erros ou bordas relevantes da
   funcionalidade nova ou alterada.
3. Criar ou ajustar o Page Object e escrever o cenario em
   `spec/e2e/**/*.spec.ts` **antes de alterar o codigo de producao**.
4. Alterar a massa SQL compartilhada somente se o novo cenario realmente
   precisar de um estado que ainda nao existe.
5. Executar primeiro apenas o spec afetado e confirmar que ele falha porque o
   comportamento ainda nao foi implementado. Falhas de infraestrutura,
   compilacao ou configuracao nao constituem uma etapa vermelha valida.
6. Implementar somente o necessario no codigo de producao para fazer o cenario
   passar.
7. Executar novamente o spec afetado e confirmar que esta verde.
8. Refatorar, se necessario, mantendo o spec verde.
9. Executar `pnpm test:e2e <specs da mudanca>` e confirmar que permanecem
   verdes. Quais sao os specs da mudanca, e quando a suite completa (sem
   filtro) roda, esta no `CLAUDE.md` da raiz, secao "Verificacao".

Repita o ciclo cenario vermelho -> implementacao minima -> cenario verde para
cada comportamento. Se nao for possivel executar o Playwright, ainda assim
escreva o cenario e informe claramente o impedimento; nao trate a impossibilidade
de execucao como confirmacao da etapa vermelha ou verde.

O cenario que ficou vermelho antes do codigo ja esta provado. O que passou de
primeira, ou foi escrito depois do codigo, ainda nao: quebre de proposito o
comportamento que ele protege, veja-o falhar e desfaca. Uma quebra simples por
cenario basta; nao monte bateria de mutacoes.

## Comportamento observavel

- Teste o fluxo pela mesma superficie usada pelo usuario: navegacao, campos,
  botoes, mensagens, conteudo visivel e mudancas de pagina ou estado perceptiveis.
- Afirme resultados relevantes para o usuario, nao estado interno de componente,
  nomes de funcoes, hooks, stores ou detalhes da implementacao React.
- Nao acople o cenario a chamadas internas da API quando o resultado puder ser
  verificado pela interface.
- De ao teste um nome em portugues que descreva o comportamento esperado, e nao
  os passos mecanicos da interacao.

## Massa SQL compartilhada

O setup `spec/setup/preparar-banco.setup.ts` popula antes dos specs o banco
descartavel definido em `api/.env.test`, usando a massa de `api/sql/teste/`.

- Reutilize a massa existente sempre que ela ja representar o estado necessario.
- Altere ou estenda os arquivos SQL somente quando um criterio do novo cenario
  exigir dados ausentes. Nao mude a massa apenas para facilitar a escrita do
  teste.
- Mantenha dados deterministas e ancorados em chaves conhecidas; preserve as
  regras de ordem, integridade referencial e seguranca descritas pela skill de
  testes da API.
- Considere os efeitos de escrita entre cenarios, pois a suite usa um worker e
  compartilha a mesma massa. Nao execute as suites da API e do app ao mesmo
  tempo.

## Execucao e conclusao

A partir do diretorio `app/`:

```sh
pnpm test:e2e spec/e2e/<cenario>.spec.ts
pnpm test:e2e spec/e2e/<a>.spec.ts spec/e2e/<b>.spec.ts
```

A funcionalidade so esta concluida quando:

- o spec afetado falha primeiro pelo comportamento ausente;
- o mesmo spec passa depois da implementacao minima;
- a refatoracao preserva o comportamento;
- os specs da mudanca passam juntos com `pnpm test:e2e <specs>`; a suite
  completa, sem filtro, so nos casos do `CLAUDE.md` da raiz.

## Checklist

- [ ] Criterios de aceitacao definidos pelo ponto de vista do usuario.
- [ ] Caminho feliz e erros ou bordas relevantes derivados desses criterios.
- [ ] Page Object e spec escritos antes do codigo de producao.
- [ ] Falha vermelha causada pelo comportamento ainda ausente, ou, no cenario
      que passou de primeira, uma quebra proposital que o fez falhar.
- [ ] Interacoes encapsuladas em Page Objects com responsabilidade unica.
- [ ] Seletores semanticos; sem CSS, XPath ou snapshots.
- [ ] Assercoes sobre resultados observaveis, sem detalhes internos do React.
- [ ] Massa SQL alterada somente se exigida pelo cenario.
- [ ] Spec afetado verde na execucao direcionada.
- [ ] Specs da mudanca verdes com `pnpm test:e2e <specs>` (a suite completa so
      nos casos do `CLAUDE.md` da raiz).
