/** As marcas que o NFD separa das letras: os acentos, o til e a cedilha. */
const MARCAS_DE_ACENTO = /[̀-ͯ]/g;

/** O texto como o filtro o compara: sem acentos e em minúsculas ("Saúde" → "saude"). */
function semAcentoNemMaiuscula(texto: string): string {
  return texto.normalize("NFD").replace(MARCAS_DE_ACENTO, "").toLocaleLowerCase("pt-BR");
}

/**
 * As categorias cujo caminho tem o trecho digitado em qualquer parte, sem
 * diferença de maiúsculas e acentos, na ordem em que vieram. Como o caminho
 * entra inteiro, "sau" traz "Saúde" e todas as filhas, e "so" traz "Saúde ›
 * Sono", "FAR › Habilidades sociais" e "Carreira › Concursos". Os espaços das
 * pontas do trecho não contam; sem trecho, vêm todas.
 */
export function filtrarCategorias<T extends { caminho: string }>(
  categorias: readonly T[],
  trecho: string,
): T[] {
  const procurado = semAcentoNemMaiuscula(trecho.trim());
  return categorias.filter((categoria) =>
    semAcentoNemMaiuscula(categoria.caminho).includes(procurado),
  );
}
