// Cortes del SQL de las tandas para Supabase (scripts/sql-tanda.ts y scripts/generar-catalogo.ts).
// El 27/11/2026 la tanda de 260 KB llegó al SQL Editor cortada a los 151 KB (el archivo se cortó al abrirlo o
// copiarlo), Postgres la rechazó entera y no se aplicó nada. Desde entonces la tanda sale en partes chicas, cortadas
// siempre entre sentencias, y el catálogo marca dónde se puede cortar.

/** Línea que separa sentencias completas en 01_catalogo.sql: la tanda puede cortar ahí. */
export const CORTE = "-- (corte)"

/** Tamaño máximo de cada parte de la tanda, en bytes. */
export const TAMANO_PARTE = 90_000

/** Parte el texto de un SQL por las líneas de corte, sin las líneas vacías de alrededor. */
export function partirPorCortes(sql: string): string[] {
  return sql
    .split(/\n*^-- \(corte\)$\n*/m)
    .map((b) => b.trim())
    .filter(Boolean)
}

/**
 * Junta bloques (cada uno, sentencias completas) en partes de hasta `maximo` bytes, en el mismo orden y sin partir
 * ningún bloque: uno más grande que el máximo queda solo en su parte.
 */
export function agruparEnPartes(bloques: string[], maximo = TAMANO_PARTE): string[][] {
  const partes: string[][] = []
  let actual: string[] = []
  let tam = 0
  for (const b of bloques) {
    const n = Buffer.byteLength(b, "utf8") + 2
    if (actual.length > 0 && tam + n > maximo) {
      partes.push(actual)
      actual = []
      tam = 0
    }
    actual.push(b)
    tam += n
  }
  if (actual.length > 0) partes.push(actual)
  return partes
}
