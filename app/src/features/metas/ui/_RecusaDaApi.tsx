type PropsRecusaDaApi = {
  /** A recusa do último pedido, como a API a deu, ou `null`. */
  erro: string | null;
};

/** A recusa da API dentro da janela, que continua aberta (como em Categorias). */
export function RecusaDaApi({ erro }: PropsRecusaDaApi) {
  if (erro === null) {
    return null;
  }
  return (
    <p role="alert" className="text-sm text-destructive">
      {erro}
    </p>
  );
}
