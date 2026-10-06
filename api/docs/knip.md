# Sugestao de uso do Knip

Quando a API gerada a partir do projeto-padrao estiver mais madura, avalie
adotar o Knip como ferramenta de apoio para identificar codigo morto e higiene
do `package.json`.

O Knip pode ajudar com:

- Detectar arquivos que ficaram no template, mas nao sao alcancados por nenhuma
  entrada real.
- Complementar a regra ESLint que ja acusa exports sem importadores, cobrindo
  membros de classes e outros casos que ela nao alcanca.
- Mostrar dependencias instaladas e nao usadas, revelando pacotes que entraram
  no template mas nao sao consumidos pela API gerada.
- Acusar dependencias usadas mas nao declaradas no `package.json`.
- Ajudar a impedir que o projeto-padrao gere APIs ja nascendo com entulho
  tecnico.
