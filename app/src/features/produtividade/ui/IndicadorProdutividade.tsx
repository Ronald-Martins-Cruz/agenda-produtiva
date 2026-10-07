import {
  textoDoPercentual,
  textoDosPontos,
  useProdutividade,
} from "@/entities/produtividade";

const DICA_SEM_NADA = "Nenhuma tarefa conta neste período";
const DICA_FALHA = "Não foi possível carregar a produtividade";

/**
 * O "78%" compacto ao lado do título do período, sempre visível. "—" quando
 * nada conta ou a carga falhou; vazio enquanto carrega. A dica diz "18 de 23
 * pontos". Os números são os da API.
 */
export function IndicadorProdutividade() {
  const { periodo, carregando, falhou } = useProdutividade();
  const texto = carregando ? "" : textoDoPercentual(periodo?.percentual ?? null);
  const dica =
    periodo === null
      ? falhou
        ? DICA_FALHA
        : undefined
      : periodo.percentual === null
        ? DICA_SEM_NADA
        : textoDosPontos(periodo);

  return (
    <span
      role="status"
      aria-label="Produtividade do período"
      aria-busy={carregando}
      title={dica}
      className="flex h-8 min-w-14 items-center justify-center rounded-full border border-linha px-3 text-sm font-medium text-foreground"
    >
      {texto}
    </span>
  );
}
