import { ToggleGroup, ToggleGroupItem } from "@/shared/shadcn/toggle-group";

type PropsAlternativas<T extends string> = {
  /** O nome do grupo ("Medida", "Período"), à esquerda e no nome acessível. */
  rotulo: string;
  /** As opções, na ordem, com o nome de cada uma. */
  opcoes: readonly T[];
  nomes: Readonly<Record<T, string>>;
  valor: T;
  aoMudar: (valor: T) => void;
};

/**
 * Uma escolha entre poucas opções (a medida, o período), como o Pontos |
 * Horas da Análise. Clicar na que já está marcada não a desmarca: sempre há
 * uma escolhida.
 */
export function Alternativas<T extends string>({
  rotulo,
  opcoes,
  nomes,
  valor,
  aoMudar,
}: PropsAlternativas<T>) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-20 text-sm">{rotulo}</span>
      <ToggleGroup
        type="single"
        variant="outline"
        spacing={0}
        aria-label={rotulo}
        value={valor}
        onValueChange={(escolhida) => {
          const opcao = opcoes.find((uma) => uma === escolhida);
          if (opcao !== undefined) {
            aoMudar(opcao);
          }
        }}
      >
        {opcoes.map((opcao) => (
          <ToggleGroupItem key={opcao} value={opcao} className="px-3">
            {nomes[opcao]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
