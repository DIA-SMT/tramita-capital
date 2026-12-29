// Seguimiento de expedientes (sugerencias 3.1 y 3.2 de Capital Humano, 28/12/2026): la Dirección y el rol revisor ven
// cuántos expedientes hay en cada estado y en cada departamento, los que superan o están por superar el plazo objetivo,
// y sacan un informe filtrado por departamento, tipo, estado y período. Funciones puras: las usan la pantalla y las pruebas.
import type { Enum } from "@/lib/database.types"
import { ESTADOS, fechaCorta } from "@/lib/dominio"
import { celda } from "@/lib/novedades"

export type EstadoExpediente = Enum<"estado_expediente">

export type FilaSeguimiento = {
  id: string
  numero: string
  asunto: string
  estado: EstadoExpediente
  resultado: string | null
  reservado: boolean
  prioridad: Enum<"prioridad_expediente">
  created_at: string
  /** Cuándo se cerró (archivo o rechazo); null si sigue. */
  cerrado_at: string | null
  tipo: { codigo: string; nombre: string; plazo_dias: number | null }
  area: { id: string; nombre: string } | null
  agente: string
}

/** En curso: lo que las áreas todavía trabajan, con la resolución firmada hasta el cierre. */
export const ESTADOS_SEGUIMIENTO: EstadoExpediente[] = ["iniciado", "en_tramite", "observado", "resuelto"]
export const ESTADOS_CERRADOS: EstadoExpediente[] = ["archivado", "rechazado"]
export const enCurso = (f: Pick<FilaSeguimiento, "estado">) => ESTADOS_SEGUIMIENTO.includes(f.estado)

const DIA = 86_400_000

/** Días corridos desde el ingreso hasta hoy (o hasta el cierre). El plazo objetivo se mide en días corridos. */
export function diasDesdeIngreso(f: Pick<FilaSeguimiento, "created_at" | "cerrado_at">, ahora = new Date()) {
  const hasta = f.cerrado_at ? new Date(f.cerrado_at) : ahora
  return Math.max(0, Math.floor((hasta.getTime() - new Date(f.created_at).getTime()) / DIA))
}

export type Alerta = { tipo: "vencido" | "por_vencer"; dias: number; plazo: number; restan: number }

/**
 * Alerta por plazo objetivo, solo para los expedientes en curso con plazo: vencido si lo superó; por vencer si le queda
 * el último 20 % del plazo (al menos un día).
 */
export function alertaPlazo(f: FilaSeguimiento, ahora = new Date()): Alerta | null {
  const plazo = f.tipo.plazo_dias
  if (!enCurso(f) || !plazo) return null
  const dias = diasDesdeIngreso(f, ahora)
  const restan = plazo - dias
  if (restan < 0) return { tipo: "vencido", dias, plazo, restan }
  if (restan <= Math.max(1, Math.ceil(plazo * 0.2))) return { tipo: "por_vencer", dias, plazo, restan }
  return null
}

export type Filtros = { area?: string; tipo?: string; estado?: EstadoExpediente | "en_curso" | "cerrados"; desde?: string; hasta?: string }

/** Filtra por departamento (área actual), tipo, estado y período de ingreso (fechas aaaa-mm-dd, inclusive). */
export function filtrar(filas: FilaSeguimiento[], f: Filtros): FilaSeguimiento[] {
  const desde = f.desde ? new Date(`${f.desde}T00:00:00-03:00`).getTime() : null
  const hasta = f.hasta ? new Date(`${f.hasta}T23:59:59.999-03:00`).getTime() : null
  return filas.filter((x) => {
    if (f.area && x.area?.id !== f.area) return false
    if (f.tipo && x.tipo.codigo !== f.tipo) return false
    if (f.estado === "en_curso" && !enCurso(x)) return false
    if (f.estado === "cerrados" && !ESTADOS_CERRADOS.includes(x.estado)) return false
    if (f.estado && f.estado !== "en_curso" && f.estado !== "cerrados" && x.estado !== f.estado) return false
    const t = new Date(x.created_at).getTime()
    if (desde !== null && t < desde) return false
    if (hasta !== null && t > hasta) return false
    return true
  })
}

export type Matriz = {
  /** Departamentos con expedientes en curso, de más a menos cargado. */
  filas: { area: { id: string; nombre: string }; porEstado: Record<EstadoExpediente, number>; total: number; vencidos: number }[]
  totales: Record<EstadoExpediente, number> & { total: number; vencidos: number }
}

const ceros = (): Record<EstadoExpediente, number> => ({ iniciado: 0, en_tramite: 0, observado: 0, resuelto: 0, archivado: 0, rechazado: 0 })

/** Cantidad de expedientes en curso por estado y por departamento (el área que lo tiene ahora). */
export function matrizEnCurso(filas: FilaSeguimiento[], ahora = new Date()): Matriz {
  const porArea = new Map<string, Matriz["filas"][number]>()
  const totales = { ...ceros(), total: 0, vencidos: 0 }
  for (const f of filas) {
    if (!enCurso(f) || !f.area) continue
    const fila = porArea.get(f.area.id) ?? { area: f.area, porEstado: ceros(), total: 0, vencidos: 0 }
    const vencido = alertaPlazo(f, ahora)?.tipo === "vencido"
    fila.porEstado[f.estado]++
    fila.total++
    totales[f.estado]++
    totales.total++
    if (vencido) {
      fila.vencidos++
      totales.vencidos++
    }
    porArea.set(f.area.id, fila)
  }
  return { filas: [...porArea.values()].sort((a, b) => b.total - a.total || a.area.nombre.localeCompare(b.area.nombre)), totales }
}

/** Los expedientes con alerta, primero los más atrasados. */
export function conAlerta(filas: FilaSeguimiento[], ahora = new Date()) {
  return filas
    .map((f) => ({ fila: f, alerta: alertaPlazo(f, ahora) }))
    .filter((x): x is { fila: FilaSeguimiento; alerta: Alerta } => x.alerta !== null)
    .sort((a, b) => a.alerta.restan - b.alerta.restan)
}

const COLUMNAS = [
  "Expediente",
  "Trámite",
  "Asunto",
  "Agente",
  "Estado",
  "Resultado",
  "Departamento actual",
  "Reservado",
  "Prioridad",
  "Ingreso",
  "Cierre",
  "Días corridos",
  "Plazo objetivo (días)",
  "Alerta",
]

/** Informe en CSV (separador ";" y BOM, como lo abre Excel en español). */
export function informeCSV(filas: FilaSeguimiento[], ahora = new Date()) {
  const lineas = filas.map((f) => {
    const alerta = alertaPlazo(f, ahora)
    return [
      f.numero,
      f.tipo.nombre,
      f.asunto,
      f.agente,
      ESTADOS[f.estado].etiqueta,
      f.resultado === "aprobado" ? "Hizo lugar" : f.resultado === "rechazado" ? "No hizo lugar" : "",
      f.area?.nombre ?? "",
      f.reservado ? "Sí" : "No",
      f.prioridad,
      fechaCorta(f.created_at),
      f.cerrado_at ? fechaCorta(f.cerrado_at) : "",
      String(diasDesdeIngreso(f, ahora)),
      f.tipo.plazo_dias ? String(f.tipo.plazo_dias) : "",
      alerta ? (alerta.tipo === "vencido" ? `Vencido hace ${-alerta.restan} días` : `Vence en ${alerta.restan} días`) : "",
    ]
      .map(celda)
      .join(";")
  })
  return `\uFEFF${[COLUMNAS.join(";"), ...lineas].join("\r\n")}\r\n`
}
