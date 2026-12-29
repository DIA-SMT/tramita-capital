// Filtros de «Mis trámites» (sugerencia 1.1 de Capital Humano, 28/12/2026): los recuadros de arriba filtran por estado
// y el buscador encuentra por nombre del trámite, asunto o número de expediente.
import { ESTADOS_ACTIVOS } from "@/lib/dominio"
import type { TramiteAgente } from "@/lib/vistas"

/** Lo que filtran los recuadros de arriba (sugerencia 1.1 de Capital Humano, 28/12/2026). */
export type FiltroEstado = "todos" | "en_curso" | "accion" | "finalizados"

/** Sin acentos ni mayúsculas, para buscar «asignacion» o «000010» sin importar cómo se escriba. */
const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

export function cumpleEstado(t: Pick<TramiteAgente, "estado">, filtro: FiltroEstado) {
  if (filtro === "en_curso") return ESTADOS_ACTIVOS.includes(t.estado)
  if (filtro === "accion") return t.estado === "observado"
  if (filtro === "finalizados") return !ESTADOS_ACTIVOS.includes(t.estado)
  return true
}

/** Busca en el nombre del trámite, el asunto y el número de expediente (también solo los dígitos: «10» encuentra CH-2026-000010). */
export function cumpleBusqueda(t: Pick<TramiteAgente, "numero" | "asunto" | "tipo">, q: string) {
  const texto = normalizar(q.trim())
  if (!texto) return true
  const numero = normalizar(t.numero)
  if (numero.includes(texto)) return true
  if (/^\d+$/.test(texto) && Number(numero.split("-").at(-1)) === Number(texto)) return true
  return normalizar(`${t.tipo?.nombre ?? ""} ${t.asunto}`).includes(texto)
}

