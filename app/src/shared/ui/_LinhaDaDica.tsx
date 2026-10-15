type PropsLinhaDaDica = {
  /** A cor da marca, como valor CSS. */
  cor: string;
  /** O mesmo texto do nome acessível da marca. */
  texto: string;
};

/**
 * A linha do tooltip de um gráfico: um traço curto na cor da marca e o texto
 * dela, na cor do texto (o texto nunca leva a cor da série).
 */
export function LinhaDaDica({ cor, texto }: PropsLinhaDaDica) {
  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden
        className="h-3 w-1 shrink-0 rounded-[2px]"
        style={{ backgroundColor: cor }}
      />
      <span className="font-medium text-foreground">{texto}</span>
    </div>
  );
}
