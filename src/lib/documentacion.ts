// Documentación de un pedido (sugerencias 4.1, 4.2 y 4.3 de Capital Humano, 28/12/2026): varios archivos por
// requisito, requisitos que se pueden presentar en persona y requisitos con documentación alternativa.
import type { Json } from "@/lib/database.types"
import { conAlternativa, leerOpcionesDocumentacion, presentaEnPersona, type OpcionRequisito, type Requisito } from "@/lib/dominio"
import { normalizar, type FormaDocumentacion } from "@/lib/relevamiento"

export type ArchivosPorRequisito = Record<string, File[]>
export type OpcionesDocumentacion = Record<string, OpcionRequisito>

/** Lo que falta adjuntar, por clave del requisito (los alternativos van con su propia clave). */
export function faltantes(requisitos: Requisito[], archivos: ArchivosPorRequisito, opciones: OpcionesDocumentacion): string[] {
  const falta: string[] = []
  for (const r of requisitos) {
    const opcion = opciones[r.clave]
    if (opcion === "presencial" && r.presencial) continue
    if (opcion === "alternativa" && r.alternativa) {
      // La alternativa se presenta completa: todos sus documentos obligatorios.
      for (const a of r.alternativa.requisitos) if (a.obligatorio && !archivos[a.clave]?.length) falta.push(a.clave)
      continue
    }
    if (r.obligatorio && !archivos[r.clave]?.length) falta.push(r.clave)
  }
  return falta
}

/** Los archivos que se suben, cada uno con la clave y el nombre de su requisito. Lo que va en persona no se sube. */
export function archivosParaSubir(
  requisitos: Requisito[],
  archivos: ArchivosPorRequisito,
  opciones: OpcionesDocumentacion,
): { file: File; requisito_clave: string; etiqueta: string }[] {
  return requisitos.flatMap((r) => {
    const opcion = opciones[r.clave]
    if (opcion === "presencial" && r.presencial) return []
    const lista = opcion === "alternativa" && r.alternativa ? r.alternativa.requisitos : [r]
    return lista.flatMap((x) => (archivos[x.clave] ?? []).map((file) => ({ file, requisito_clave: x.clave, etiqueta: x.nombre })))
  })
}

/** Solo las opciones que corresponden a requisitos que las admiten. Vacío si no eligió ninguna. */
export function opcionesValidas(requisitos: Requisito[], opciones: OpcionesDocumentacion): OpcionesDocumentacion {
  return Object.fromEntries(
    requisitos.flatMap((r) => {
      const o = opciones[r.clave]
      return (o === "presencial" && r.presencial) || (o === "alternativa" && r.alternativa) ? [[r.clave, o] as const] : []
    }),
  )
}

/**
 * Para la oficina, el agente y la IA: lo que el agente dijo que lleva en persona y lo que reemplazó por su documentación
 * alternativa, por nombre. Null si presentó todo como siempre.
 */
export function formaDocumentacion(requisitos: Requisito[], datos: Json): FormaDocumentacion | null {
  const opciones = leerOpcionesDocumentacion(datos)
  const presencial = presentaEnPersona(requisitos, opciones).map((r) => r.nombre)
  const alternativa = conAlternativa(requisitos, opciones).map((r) => ({ nombre: r.nombre, enSuLugar: (r.alternativa?.requisitos ?? []).map((a) => a.nombre) }))
  return presencial.length || alternativa.length ? { presencial, alternativa } : null
}

const CONTROL_EN_PERSONA = "SI EL AGENTE PRESENTA EN PERSONA"

/**
 * Cuándo recibió la oficina lo que el agente lleva en persona: el control «Si el agente presenta en persona…» tildado en
 * su paso (`expedientes.controles_hechos`, por orden del paso y por índice del control). Null si todavía no.
 */
export function recibidoEnPersona(pasos: { orden: number; controles: string[] }[], hechos: Json | undefined): string | null {
  const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
  for (const p of pasos) {
    const i = p.controles.findIndex((c) => normalizar(c).startsWith(CONTROL_EN_PERSONA))
    if (i < 0) continue
    const delPaso = esObjeto(hechos) ? hechos[String(p.orden)] : null
    const marca = esObjeto(delPaso) ? delPaso[String(i)] : null
    if (esObjeto(marca) && typeof marca.at === "string") return marca.at
  }
  return null
}
