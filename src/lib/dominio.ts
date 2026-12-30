import { formatDistanceToNowStrict, format, differenceInHours } from "date-fns"
import { es } from "date-fns/locale"
import type { Enum, Json } from "@/lib/database.types"

// ---------------------------------------------------------------------
// Parametrización de trámites
// ---------------------------------------------------------------------
/**
 * `recorrido`: el agente marca en un mapa el camino de su casa al trabajo. El valor del campo es un resumen legible
 * (va a la presentación); los puntos van aparte, en `<clave>_geo` (JSON de [latitud, longitud]).
 * `hijos`: uno o más hijos/as en el mismo expediente; el valor es un resumen legible y la lista va en `<clave>_lista`.
 */
export type TipoCampo = "texto" | "texto_largo" | "numero" | "fecha" | "seleccion" | "recorrido" | "hijos"

/**
 * Un pase que vuelve a un paso anterior del circuito es una devolución para corregir (migración 001500: con un área
 * elegida a mano, el expediente va al último paso de esa área antes del actual). Sugerencia 2 de Capital Humano (29/12).
 */
export function esDevolucion(m: { paso_desde?: number | null; paso_hacia?: number | null }) {
  return m.paso_desde != null && m.paso_hacia != null && m.paso_hacia < m.paso_desde
}

/** La devolución que trajo el expediente adonde está: el último pase, si volvió a un paso anterior. */
export function devolucionVigente<M extends { created_at: string; paso_desde?: number | null; paso_hacia?: number | null }>(movimientos: M[]): M | null {
  const ultimo = movimientos.reduce<M | null>((u, m) => (!u || new Date(m.created_at).getTime() >= new Date(u.created_at).getTime() ? m : u), null)
  return ultimo && esDevolucion(ultimo) ? ultimo : null
}

/** Área a la que se puede devolver el expediente y el paso al que vuelve (la misma regla que pasar_expediente). */
export type OpcionDevolucion = { id: string; nombre: string; detalle: string }

/**
 * A dónde se puede devolver para corregir: cada área que intervino antes, a su último paso. Primero la del paso anterior
 * (la que hizo el proyecto). Con la resolución firmada no se vuelve antes de la firma, así que no hay devolución.
 */
export function opcionesDevolucion(
  pasos: { orden: number; area_id: string; area: string; nombre: string }[],
  exp: { paso_actual: number; area_actual_id: string | null; estado: string },
): OpcionDevolucion[] {
  if (exp.estado === "resuelto") return []
  const ultimoPorArea = new Map<string, (typeof pasos)[number]>()
  for (const p of [...pasos].sort((a, b) => a.orden - b.orden)) if (p.orden < exp.paso_actual && p.area_id !== exp.area_actual_id) ultimoPorArea.set(p.area_id, p)
  return [...ultimoPorArea.values()].sort((a, b) => b.orden - a.orden).map((p) => ({ id: p.area_id, nombre: p.area, detalle: `vuelve al paso ${p.orden}: ${p.nombre}` }))
}

/** La foja que rectifica un documento (`datos.rectifica_id`): la anterior queda en el expediente y vale la nueva. */
export function rectificaA(datos: Json | null | undefined): string | null {
  const v = leerDatos(datos ?? null).rectifica_id
  return typeof v === "string" && v ? v : null
}

/** El nombre de un área con su artículo: «la Dirección de Capital Humano», «el Área Bonificaciones». */
export function conArticulo(area: string) {
  return /^(Departamento|Despacho|Área|Area)\b/i.test(area.trim()) ? `el ${area.trim()}` : `la ${area.trim()}`
}

/**
 * El asunto del expediente lo arma el sistema (prueba funcional N.º 1 de Capital Humano, 14/12/2026: se saca el campo
 * manual): el nombre del trámite y, si el primer dato del formulario es un texto corto, ese dato («Licencia por familiar
 * enfermo — Ana Pérez»). El número, la fecha y el agente con su legajo ya están en la carátula y la bandeja.
 */
export function asuntoAutomatico(nombre: string, campos: Pick<CampoFormulario, "clave" | "tipo">[], valores: Record<string, string>): string {
  const primero = campos[0]
  const dato = primero?.tipo === "texto" ? (valores[primero.clave] ?? "").replace(/\s+/g, " ").trim() : ""
  return dato && dato.length <= 80 ? `${nombre} — ${dato}` : nombre
}

/**
 * Desde cuándo el expediente volvió rectificado: la última respuesta del agente a una observación, si después no hubo
 * pase (el área todavía no lo movió). Marca la fila de la bandeja (prueba funcional N.º 1 de Capital Humano, 14/12/2026).
 */
export function rectificadoDesde(fojas: { tipo: string; created_at: string }[]): string | null {
  let respuesta: string | null = null
  let pase: string | null = null
  for (const f of fojas) {
    const t = new Date(f.created_at).getTime()
    if (f.tipo === "subsanacion" && (!respuesta || t > new Date(respuesta).getTime())) respuesta = f.created_at
    if (f.tipo === "pase" && (!pase || t > new Date(pase).getTime())) pase = f.created_at
  }
  return respuesta && (!pase || new Date(respuesta).getTime() > new Date(pase).getTime()) ? respuesta : null
}

export type CampoFormulario = {
  clave: string
  etiqueta: string
  tipo: TipoCampo
  obligatorio?: boolean
  opciones?: string[]
  ayuda?: string
  /** La opción define qué trámite se inicia (opción → código): elegir otra pasa a ese formulario. */
  tramites?: Record<string, string>
}

export type Requisito = {
  clave: string
  nombre: string
  descripcion?: string
  obligatorio?: boolean
  /**
   * Se puede presentar en persona (sugerencia 4.2 de Capital Humano, 28/12/2026): el texto de la opción que tilda el
   * agente, por ejemplo si no puede descargar el acta digital. El trámite se inicia igual y la oficina no lo pasa hasta
   * recibir el papel (control del primer paso que empieza con «Si el agente presenta en persona»).
   */
  presencial?: string
  /**
   * Documentación alternativa (sugerencia 4.3): en lugar de este requisito, los de la lista, todos juntos. Por ejemplo,
   * el recibo de sueldo y la constancia del empleador en lugar de la negativa de ANSES.
   */
  alternativa?: { opcion: string; requisitos: Requisito[] }
}

/**
 * Documento que la oficina observó con su motivo (sugerencia 2.2, migración 002400): va en `datos.documentos` de la
 * foja de observación. El agente lo reemplaza subiendo otro que dice a cuál reemplaza.
 */
export type DocumentoObservado = { documento_id: string; requisito_clave: string | null; etiqueta: string; nombre_archivo: string; motivo: string }

export function leerObservados(datos: Json | undefined): DocumentoObservado[] {
  const lista = esObjeto(datos ?? null) ? (datos as { [k: string]: Json | undefined }).documentos : null
  if (!Array.isArray(lista)) return []
  return lista.filter(esObjeto).flatMap((d) =>
    typeof d.documento_id === "string" && typeof d.motivo === "string"
      ? [
          {
            documento_id: d.documento_id,
            requisito_clave: typeof d.requisito_clave === "string" ? d.requisito_clave : null,
            etiqueta: String(d.etiqueta ?? d.nombre_archivo ?? "Documento"),
            nombre_archivo: String(d.nombre_archivo ?? ""),
            motivo: d.motivo,
          },
        ]
      : [],
  )
}

/** El motivo general de una observación, sin la lista de documentos que la base le agrega al texto. */
export function motivoGeneral(contenido: string | null | undefined): string {
  return (contenido ?? "").split(/\n*Documentos a corregir:\n/)[0].trim()
}

/** Los documentos que otro reemplazó (siguen en el expediente, pero no valen ni van al legajo). */
export function reemplazados(documentos: { reemplaza_id?: string | null }[]): Set<string> {
  return new Set(documentos.flatMap((d) => (d.reemplaza_id ? [d.reemplaza_id] : [])))
}

/** Cómo cumple el agente un requisito que lo permite: en persona o con la documentación alternativa. */
export type OpcionRequisito = "presencial" | "alternativa"
/** En los datos del expediente: `{ "<clave del requisito>": "presencial" | "alternativa" }`, como texto JSON. */
export const CLAVE_OPCIONES_DOCUMENTACION = "opciones_documentacion"

export function leerOpcionesDocumentacion(datos: Json | Record<string, string>): Record<string, OpcionRequisito> {
  const crudo = (datos as Record<string, unknown> | null)?.[CLAVE_OPCIONES_DOCUMENTACION]
  if (typeof crudo !== "string" || !crudo) return {}
  try {
    const o: unknown = JSON.parse(crudo)
    if (!o || typeof o !== "object" || Array.isArray(o)) return {}
    return Object.fromEntries(Object.entries(o).filter((e): e is [string, OpcionRequisito] => e[1] === "presencial" || e[1] === "alternativa"))
  } catch {
    return {}
  }
}

/** Los requisitos con los de sus alternativas, para nombrar cualquier documento del expediente. */
export function todosLosRequisitos(requisitos: Requisito[]): Requisito[] {
  return requisitos.flatMap((r) => [r, ...(r.alternativa?.requisitos ?? [])])
}

/** Lo que el agente dijo que presenta en persona, por nombre (para la oficina, el agente y la IA). */
export function presentaEnPersona(requisitos: Requisito[], opciones: Record<string, OpcionRequisito>): Requisito[] {
  return requisitos.filter((r) => r.presencial && opciones[r.clave] === "presencial")
}

/** Los requisitos que el agente reemplazó por su documentación alternativa. */
export function conAlternativa(requisitos: Requisito[], opciones: Record<string, OpcionRequisito>): Requisito[] {
  return requisitos.filter((r) => r.alternativa && opciones[r.clave] === "alternativa")
}

function esObjeto(v: Json): v is { [k: string]: Json | undefined } {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

export function leerFormulario(valor: Json): CampoFormulario[] {
  if (!Array.isArray(valor)) return []
  return valor.filter(esObjeto).map((c) => ({
    clave: String(c.clave ?? ""),
    etiqueta: String(c.etiqueta ?? c.clave ?? ""),
    tipo: (["texto", "texto_largo", "numero", "fecha", "seleccion", "recorrido", "hijos"].includes(String(c.tipo)) ? c.tipo : "texto") as TipoCampo,
    obligatorio: c.obligatorio === true,
    opciones: Array.isArray(c.opciones) ? c.opciones.map(String) : undefined,
    ayuda: typeof c.ayuda === "string" ? c.ayuda : undefined,
    ...(esObjeto(c.tramites ?? null) && { tramites: Object.fromEntries(Object.entries(c.tramites as Record<string, Json>).map(([o, codigo]) => [o, String(codigo)])) }),
  }))
}

/** Los campos que definen el trámite, con la opción que le corresponde a este código: no se eligen, vienen puestos. */
export function valoresDelTramite(campos: Pick<CampoFormulario, "clave" | "tramites">[], codigo: string): Record<string, string> {
  return Object.fromEntries(
    campos.flatMap((c) => {
      const opcion = Object.entries(c.tramites ?? {}).find(([, destino]) => destino === codigo)?.[0]
      return opcion ? [[c.clave, opcion]] : []
    }),
  )
}

/** Solo lo que pide este formulario (y sus anexos, como la lista de hijos/as): al cambiar de trámite puede quedar algo del anterior. */
export function datosDelFormulario(campos: Pick<CampoFormulario, "clave">[], valores: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(valores).filter(([k]) => campos.some((c) => k === c.clave || k.startsWith(`${c.clave}_`))))
}

export function leerRequisitos(valor: Json | undefined): Requisito[] {
  if (!Array.isArray(valor)) return []
  return valor.filter(esObjeto).map((r) => {
    const alt = esObjeto(r.alternativa ?? null) ? (r.alternativa as { [k: string]: Json | undefined }) : null
    const alternativos = alt ? leerRequisitos(alt.requisitos) : []
    return {
      clave: String(r.clave ?? ""),
      nombre: String(r.nombre ?? r.clave ?? ""),
      descripcion: typeof r.descripcion === "string" ? r.descripcion : undefined,
      obligatorio: r.obligatorio === true,
      ...(typeof r.presencial === "string" && r.presencial ? { presencial: r.presencial } : {}),
      ...(alt && typeof alt.opcion === "string" && alternativos.length ? { alternativa: { opcion: alt.opcion, requisitos: alternativos } } : {}),
    }
  })
}

export function leerDatos(valor: Json): Record<string, string> {
  if (!esObjeto(valor)) return {}
  return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, v == null ? "" : String(v)]))
}

/**
 * Motivo del rechazo en lenguaje claro (sugerencia 2.1 de Capital Humano, 28/12/2026): lo escribe quien redacta el
 * proyecto de resolución que no hace lugar, va en `datos.motivo_agente` de la resolución (dentro de su hash al firmarla)
 * y el agente lo ve en el estado de su trámite y en el aviso. La resolución completa sigue siendo la que vale.
 */
export const MAXIMO_MOTIVO_AGENTE = 300
export function motivoParaAgente(datos: Json): string | null {
  const m = leerDatos(datos).motivo_agente?.trim()
  return m ? m : null
}

// ---------------------------------------------------------------------
// Etiquetas y estilos
// ---------------------------------------------------------------------
export const ESTADOS: Record<Enum<"estado_expediente">, { etiqueta: string; clase: string; punto: string }> = {
  iniciado:   { etiqueta: "Iniciado",    clase: "bg-sky-500/10 text-sky-700 dark:text-sky-300",            punto: "bg-sky-500" },
  en_tramite: { etiqueta: "En trámite",  clase: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",   punto: "bg-indigo-500" },
  observado:  { etiqueta: "Observado",   clase: "bg-amber-500/15 text-amber-800 dark:text-amber-300",      punto: "bg-amber-500" },
  resuelto:   { etiqueta: "Resuelto",    clase: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", punto: "bg-emerald-500" },
  archivado:  { etiqueta: "Archivado",   clase: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",         punto: "bg-zinc-400" },
  rechazado:  { etiqueta: "Rechazado",   clase: "bg-rose-500/10 text-rose-700 dark:text-rose-300",         punto: "bg-rose-500" },
}

export const PRIORIDADES: Record<Enum<"prioridad_expediente">, { etiqueta: string; clase: string; orden: number }> = {
  urgente: { etiqueta: "Urgente", clase: "bg-rose-600 text-white",                                     orden: 0 },
  alta:    { etiqueta: "Alta",    clase: "bg-orange-500/15 text-orange-700 dark:text-orange-300",       orden: 1 },
  normal:  { etiqueta: "Normal",  clase: "bg-muted text-muted-foreground",                              orden: 2 },
  baja:    { etiqueta: "Baja",    clase: "bg-muted/60 text-muted-foreground",                           orden: 3 },
}

export const TIPOS_ACTUACION: Record<Enum<"tipo_actuacion">, string> = {
  presentacion: "Presentación",
  documento: "Documento",
  providencia: "Providencia",
  informe: "Informe",
  dictamen: "Dictamen",
  resolucion: "Resolución",
  notificacion: "Notificación",
  observacion: "Observación",
  subsanacion: "Subsanación",
  pase: "Pase",
  nota: "Nota",
  certificado: "Certificado",
}

export const ROLES: Record<Enum<"rol_area">, string> = {
  operador: "Operador/a",
  dictaminante: "Dictaminante",
  firmante: "Firmante",
  jefe: "Jefe/a de área",
}

/** Responsable de área (jefe, firmante o dictaminante) o administración: además de trabajar, consulta el tablero y los circuitos. */
export const esResponsable = (u: { esAdmin: boolean; areas: { rol: Enum<"rol_area"> }[] }) => u.esAdmin || u.areas.some((a) => a.rol !== "operador")

export const ESTADOS_ACTIVOS: Enum<"estado_expediente">[] = ["iniciado", "en_tramite", "observado"]

/**
 * Lo que las áreas todavía trabajan: los activos y el expediente con la resolución firmada ("resuelto"), que sigue en
 * el circuito hasta el cierre (novedad a Liquidación, carga en Civitas, notificación). Todos los circuitos tienen un paso
 * después de la firma. Para el agente ya está resuelto; para la bandeja, no (caso del 04/12/2026: el expediente firmado
 * llegó a Bonificaciones y no aparecía en «En curso»).
 */
export const ESTADOS_EN_CURSO_AREA: Enum<"estado_expediente">[] = [...ESTADOS_ACTIVOS, "resuelto"]

/**
 * Estado simple y comprensible para el agente (especificación del relevamiento):
 * iniciado, pendiente de documentación, en revisión, en Asesoría Legal,
 * pendiente de firma, aprobado, rechazado, en reconsideración y finalizado.
 * Internamente se conserva la oficina exacta.
 */
export type EstadoVisible = { etiqueta: string; tono: "neutro" | "progreso" | "alerta" | "exito" | "error" }

export function estadoVisible(e: {
  estado: Enum<"estado_expediente">
  resultado?: string | null
  instancia?: number | null
  areaCodigo?: string | null
  accionPaso?: Enum<"accion_paso"> | null
}): EstadoVisible {
  if (e.estado === "observado") return { etiqueta: "Pendiente de documentación", tono: "alerta" }
  if (e.estado === "rechazado" || e.resultado === "rechazado") {
    return e.estado === "archivado" ? { etiqueta: "Finalizado · rechazado", tono: "error" } : { etiqueta: "Rechazado", tono: "error" }
  }
  if (e.estado === "archivado") return { etiqueta: "Finalizado", tono: "exito" }
  if (e.estado === "resuelto") return { etiqueta: "Aprobado", tono: "exito" }
  if ((e.instancia ?? 0) > 0) return { etiqueta: "En reconsideración", tono: "progreso" }
  if (e.estado === "iniciado") return { etiqueta: "Iniciado", tono: "neutro" }
  if (e.areaCodigo === "DICT") return { etiqueta: "En Asesoría Legal", tono: "progreso" }
  if (e.accionPaso === "firma") return { etiqueta: "Pendiente de firma", tono: "progreso" }
  return { etiqueta: "En revisión", tono: "progreso" }
}

// ---------------------------------------------------------------------
// Fechas y plazos
// ---------------------------------------------------------------------
export function haceCuanto(fecha: string | Date) {
  return formatDistanceToNowStrict(new Date(fecha), { locale: es, addSuffix: true })
}

export function fechaCorta(fecha: string | Date) {
  return format(new Date(fecha), "dd/MM/yyyy", { locale: es })
}

export function fechaHora(fecha: string | Date) {
  return format(new Date(fecha), "dd/MM/yyyy HH:mm", { locale: es })
}

export type Semaforo = "verde" | "amarillo" | "rojo" | "sin_plazo"

/** Semáforo de vencimiento: rojo vencido, amarillo < 24 h, verde en plazo. */
export function semaforo(venceAt: string | null, estado: Enum<"estado_expediente">): Semaforo {
  if (!venceAt || !ESTADOS_ACTIVOS.includes(estado)) return "sin_plazo"
  const horas = differenceInHours(new Date(venceAt), new Date())
  if (horas < 0) return "rojo"
  if (horas < 24) return "amarillo"
  return "verde"
}

export function nombreCompleto(p?: { nombre: string; apellido: string } | null) {
  if (!p) return "—"
  return `${p.nombre} ${p.apellido}`.trim() || "—"
}

export function iniciales(p?: { nombre: string; apellido: string } | null) {
  if (!p) return "?"
  return `${p.nombre.at(0) ?? ""}${p.apellido.at(0) ?? ""}`.toUpperCase() || "?"
}
