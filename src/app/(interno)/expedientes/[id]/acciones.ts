"use server"

import { headers } from "next/headers"
import * as z from "zod"
import type { Enum, Json } from "@/lib/database.types"
import { crearClienteServidor } from "@/lib/supabase/servidor"
import { avisarArea, avisarSinFallar, luego } from "@/lib/avisos"
import { DOCUMENTOS_REDACTABLES } from "@/lib/ia/redaccion"
import { CLAVE_FIRMA, seFirmo } from "@/lib/firma"
import { Crudo, Dispositivo, Tinta } from "@/lib/firma-esquema"
import { hastaDeLinea, periodo } from "@/lib/novedades"
import { leerEmision } from "@/lib/certificado"
import { esDevolucion, MAXIMO_MOTIVO_AGENTE, motivoParaAgente } from "@/lib/dominio"
import { clienteAdmin } from "@/lib/supabase/admin"

export type Resultado = { ok: true } | { ok: false; error: string }

const Id = z.uuid()

function fallo(error: { message: string } | null, porDefecto: string): Resultado {
  return { ok: false, error: error?.message ?? porDefecto }
}

export async function tomarExpediente(expedienteId: string): Promise<Resultado> {
  const id = Id.safeParse(expedienteId)
  if (!id.success) return { ok: false, error: "Expediente inválido" }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc("tomar_expediente", { p_expediente: id.data })
  return error ? fallo(error, "No se pudo tomar el expediente") : { ok: true }
}

/** Tilda o destilda un control de la tarea del paso; queda guardado en el expediente con quién y cuándo. */
export async function marcarControl(expedienteId: string, indice: number, hecho: boolean): Promise<Resultado> {
  const id = Id.safeParse(expedienteId)
  const i = z.number().int().min(0).max(99).safeParse(indice)
  if (!id.success || !i.success) return { ok: false, error: "Control inválido" }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc("marcar_control", { p_expediente: id.data, p_indice: i.data, p_hecho: hecho })
  return error ? fallo(error, "No se pudo guardar el control") : { ok: true }
}

export async function pasarExpediente(entrada: {
  expedienteId: string
  haciaArea?: string | null
  haciaPerfil?: string | null
  motivo?: string
}): Promise<Resultado> {
  const datos = z
    .object({
      expedienteId: Id,
      haciaArea: Id.nullish(),
      haciaPerfil: Id.nullish(),
      motivo: z.string().max(2000).optional(),
    })
    .safeParse(entrada)
  if (!datos.success) return { ok: false, error: "Datos del pase inválidos" }
  const supabase = await crearClienteServidor()
  return pasarYAvisar(supabase, datos.data)
}

/**
 * Devolver para corregir (sugerencia 2 de Capital Humano, 29/12/2026): el expediente vuelve al último paso del área
 * elegida (migración 001500), asignado a quien lo trabajó en ese paso si sigue en el área, para que pueda editar su
 * borrador. Lo que hay que corregir queda como providencia del pase y en el aviso.
 */
export async function devolverExpediente(entrada: { expedienteId: string; haciaArea: string; motivo: string }): Promise<Resultado> {
  const datos = z
    .object({ expedienteId: Id, haciaArea: Id, motivo: z.string().trim().min(10, "Explicá qué hay que corregir").max(2000) })
    .safeParse(entrada)
  if (!datos.success) return { ok: false, error: datos.error.issues[0]?.message ?? "Datos de la devolución inválidos" }
  const supabase = await crearClienteServidor()
  const { data: ultimo } = await supabase
    .from("movimientos")
    .select("desde_perfil_id")
    .eq("expediente_id", datos.data.expedienteId)
    .eq("desde_area_id", datos.data.haciaArea)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  const pase = { expedienteId: datos.data.expedienteId, haciaArea: datos.data.haciaArea, motivo: datos.data.motivo }
  if (ultimo?.desde_perfil_id) {
    const r = await pasarYAvisar(supabase, { ...pase, haciaPerfil: ultimo.desde_perfil_id })
    // Si ya no está en el área, vuelve al área sin asignar.
    if (r.ok || !/no pertenece/i.test(r.error)) return r
  }
  return pasarYAvisar(supabase, pase)
}

type Cliente = Awaited<ReturnType<typeof crearClienteServidor>>

/** El pase y sus avisos. Si vuelve a un paso anterior es una devolución: lo dicen los avisos y al agente no le llega «avanzó». */
async function pasarYAvisar(
  supabase: Cliente,
  d: { expedienteId: string; haciaArea?: string | null; haciaPerfil?: string | null; motivo?: string },
): Promise<Resultado> {
  const { data: antes } = await supabase.from("expedientes").select("paso_actual, area_actual_id").eq("id", d.expedienteId).maybeSingle()
  const { data: exp, error } = await supabase.rpc("pasar_expediente", {
    p_expediente: d.expedienteId,
    p_hacia_area: d.haciaArea ?? null,
    p_hacia_perfil: d.haciaPerfil ?? null,
    p_motivo: d.motivo?.trim() || null,
  })
  if (error || !exp) return fallo(error, "No se pudo pasar el expediente")
  const devolucion = esDevolucion({ paso_desde: antes?.paso_actual, paso_hacia: exp.paso_actual })

  luego(async () => {
    if (devolucion) {
      const { data: desde } = antes?.area_actual_id ? await supabase.from("areas").select("nombre").eq("id", antes.area_actual_id).single() : { data: null }
      const aviso = {
        expedienteId: exp.id,
        titulo: exp.asignado_a ? `Te devolvieron el expediente ${exp.numero} para corregir` : `Devuelto para corregir: ${exp.numero}`,
        cuerpo: `${desde?.nombre ? `${desde.nombre}: ` : ""}${d.motivo?.trim() || exp.asunto}`,
        ruta: `/expedientes/${exp.id}`,
      }
      if (exp.asignado_a) await avisarSinFallar({ perfilId: exp.asignado_a, ...aviso })
      else if (exp.area_actual_id) await avisarArea(exp.area_actual_id, aviso)
      return
    }
    const { data: area } = await supabase.from("areas").select("nombre").eq("id", exp.area_actual_id!).single()
    await avisarSinFallar({
      perfilId: exp.iniciador_id,
      expedienteId: exp.id,
      titulo: `Tu trámite ${exp.numero} avanzó`,
      cuerpo: `Ahora está en ${area?.nombre ?? "otra área"}.`,
      ruta: `/mis-tramites/${exp.id}`,
    })
    if (exp.asignado_a) {
      await avisarSinFallar({
        perfilId: exp.asignado_a,
        expedienteId: exp.id,
        titulo: `Te asignaron el expediente ${exp.numero}`,
        cuerpo: exp.asunto,
        ruta: `/expedientes/${exp.id}`,
      })
    } else if (exp.area_actual_id) {
      await avisarArea(exp.area_actual_id, {
        expedienteId: exp.id,
        titulo: `Ingresó el expediente ${exp.numero}`,
        cuerpo: exp.asunto,
        ruta: `/expedientes/${exp.id}`,
      })
    }
  })
  return { ok: true }
}

const Observados = z
  .array(z.object({ documento_id: Id, etiqueta: z.string().trim().max(200), motivo: z.string().trim().min(1, "Decí qué corregir en cada documento").max(1000) }))
  .max(30)

/**
 * Observa el expediente: un motivo general y, si hace falta, cada documento mal cargado con su motivo (sugerencia 2.2,
 * migración 002400). El aviso al agente lleva la lista para que sepa qué corregir sin entrar.
 */
export async function observarExpediente(
  expedienteId: string,
  motivo: string,
  documentos: z.input<typeof Observados> = [],
): Promise<Resultado> {
  const id = Id.safeParse(expedienteId)
  const docs = Observados.safeParse(documentos)
  if (!id.success) return { ok: false, error: "Expediente inválido" }
  if (!docs.success) return { ok: false, error: docs.error.issues[0]?.message ?? "Revisá los documentos observados" }
  if (!motivo.trim() && docs.data.length === 0) return { ok: false, error: "Indicá qué debe corregir el agente" }
  const supabase = await crearClienteServidor()
  const { data: exp, error } = await supabase.rpc("observar_expediente", {
    p_expediente: id.data,
    p_motivo: motivo.trim().slice(0, 4000),
    // Sin documentos no viaja: así la observación general funciona igual con la base de antes de la migración 002400.
    ...(docs.data.length ? { p_documentos: docs.data } : {}),
  })
  if (error || !exp) return fallo(error, "No se pudo observar el expediente")
  const cuerpo = [motivo.trim(), ...docs.data.map((d) => `${d.etiqueta}: ${d.motivo}`)].filter(Boolean).join(" · ")

  luego(() =>
    avisarSinFallar({
      perfilId: exp.iniciador_id,
      expedienteId: exp.id,
      titulo: `Tu trámite ${exp.numero} necesita una corrección`,
      cuerpo,
      ruta: `/mis-tramites/${exp.id}`,
    }),
  )
  return { ok: true }
}

export async function archivarExpediente(expedienteId: string, motivo?: string): Promise<Resultado> {
  const id = Id.safeParse(expedienteId)
  if (!id.success) return { ok: false, error: "Expediente inválido" }
  const supabase = await crearClienteServidor()
  const { data: exp, error } = await supabase.rpc("archivar_expediente", { p_expediente: id.data, p_motivo: motivo?.slice(0, 2000) ?? null })
  if (error || !exp) return fallo(error, "No se pudo archivar el expediente")

  luego(() =>
    avisarSinFallar({
      perfilId: exp.iniciador_id,
      expedienteId: exp.id,
      titulo: `Tu trámite ${exp.numero} finalizó`,
      cuerpo: "Podés ver cómo terminó y todo el recorrido en el detalle del trámite.",
      ruta: `/mis-tramites/${exp.id}`,
    }),
  )
  return { ok: true }
}

const Borrador = z.object({
  id: Id.optional(),
  expedienteId: Id,
  tipo: z.enum([...DOCUMENTOS_REDACTABLES, "nota"]),
  titulo: z.string().trim().min(3).max(300),
  contenido: z.string().trim().min(1).max(60000),
  iaGeneracionId: Id.nullish(),
  // Resoluciones y dictámenes: define el resultado del expediente al firmar.
  sentido: z.enum(["hace_lugar", "rechaza"]).optional(),
  // Resolución que no hace lugar: el motivo en pocas palabras que ve el agente (sugerencia 2.1).
  motivoAgente: z.string().trim().max(MAXIMO_MOTIVO_AGENTE).optional(),
  // Rectificación de una foja firmada (sugerencia 2 del 29/12): la anterior queda en el expediente y vale la nueva.
  rectificaId: Id.nullish(),
})

/** Los datos del borrador: el sentido, el motivo para el agente si la resolución no hace lugar y la foja que rectifica. */
function datosBorrador(d: z.infer<typeof Borrador>) {
  if (!d.sentido && !d.rectificaId) return null
  const motivo = d.tipo === "resolucion" && d.sentido === "rechaza" ? d.motivoAgente?.trim() : ""
  return {
    ...(d.sentido ? { sentido: d.sentido } : {}),
    ...(motivo ? { motivo_agente: motivo } : {}),
    ...(d.rectificaId ? { rectifica_id: d.rectificaId } : {}),
  }
}

export async function guardarBorrador(entrada: z.input<typeof Borrador>): Promise<Resultado & { id?: string }> {
  const datos = Borrador.safeParse(entrada)
  if (!datos.success) return { ok: false, error: "Completá el título y el texto del documento" }
  const supabase = await crearClienteServidor()
  const { data: claims } = await supabase.auth.getClaims()
  const autor = claims?.claims?.sub
  if (!autor) return { ok: false, error: "Sesión vencida" }

  const d = datos.data
  if (d.tipo === "resolucion" && d.sentido === "rechaza" && !d.motivoAgente?.trim()) {
    return { ok: false, error: "Escribí el motivo para el agente: lo ve en su trámite cuando no se hace lugar" }
  }
  const extra = datosBorrador(d)
  if (d.id) {
    const { data, error } = await supabase
      .from("actuaciones")
      .update({ titulo: d.titulo, contenido: d.contenido, tipo: d.tipo as Enum<"tipo_actuacion">, ...(extra ? { datos: extra } : {}) })
      .eq("id", d.id)
      .select("id")
    if (error) return fallo(error, "No se pudo guardar")
    // Si RLS no deja editarlo no hay error: no se actualiza ninguna fila.
    if (!data?.length) return { ok: false, error: "No se guardó: el borrador lo edita quien lo hizo, mientras el expediente esté en su área" }
    return { ok: true, id: d.id }
  }

  const { data, error } = await supabase
    .from("actuaciones")
    .insert({
      expediente_id: d.expedienteId,
      tipo: d.tipo as Enum<"tipo_actuacion">,
      titulo: d.titulo,
      contenido: d.contenido,
      autor_id: autor,
      generada_por_ia: Boolean(d.iaGeneracionId),
      ia_generacion_id: d.iaGeneracionId ?? null,
      ...(extra ? { datos: extra } : {}),
    })
    .select("id")
    .single()
  return error || !data ? fallo(error, "No se pudo guardar el borrador") : { ok: true, id: data.id }
}

export async function eliminarBorrador(actuacionId: string): Promise<Resultado> {
  const id = Id.safeParse(actuacionId)
  if (!id.success) return { ok: false, error: "Borrador inválido" }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.from("actuaciones").delete().eq("id", id.data)
  return error ? fallo(error, "No se pudo eliminar") : { ok: true }
}

/** Aviso al agente cuando se firma la resolución de su trámite. Si no hizo lugar, lleva el motivo en pocas palabras. */
function avisarResolucion(supabase: Awaited<ReturnType<typeof crearClienteServidor>>, act: { expediente_id: string; titulo: string; datos: Json }) {
  const motivo = motivoParaAgente(act.datos)
  luego(async () => {
    const { data: exp } = await supabase.from("expedientes").select("id, numero, iniciador_id").eq("id", act.expediente_id).single()
    if (exp) {
      await avisarSinFallar({
        perfilId: exp.iniciador_id,
        expedienteId: exp.id,
        titulo: `Se resolvió tu trámite ${exp.numero}`,
        cuerpo: motivo ? `No se hizo lugar: ${motivo}` : act.titulo,
        ruta: `/mis-tramites/${exp.id}`,
      })
    }
  })
}

/** Firma electrónica simple: dictámenes, informes, notas y demás fojas (no resoluciones). */
export async function firmarActuacion(actuacionId: string): Promise<Resultado> {
  const id = Id.safeParse(actuacionId)
  if (!id.success) return { ok: false, error: "Actuación inválida" }
  const supabase = await crearClienteServidor()
  const { data: act, error } = await supabase.rpc("firmar_actuacion", { p_actuacion: id.data })
  if (error || !seFirmo(act)) return fallo(error, "No se pudo firmar")
  return { ok: true }
}

const FirmaResolucion = z.object({
  actuacionId: Id,
  clave: z.string().regex(CLAVE_FIRMA, "La clave de firma tiene 6 números"),
  trazo: Crudo,
  dispositivo: Dispositivo,
  tinta: Tinta,
  entorno: z.object({ pantalla: z.string().max(40), zona: z.string().max(60), idioma: z.string().max(35) }).partial(),
})

/**
 * Firma ológrafa electrónica de una resolución: el trazo crudo dibujado en el acto (posición,
 * tiempo y presión de cada punto) y la clave de 6 números. La base calcula el patrón, lo compara
 * en forma y ritmo con la firma registrada, rechaza copias exactas de firmas anteriores, estampa
 * el trazo verificado y guarda la evidencia pericial. Si algo no coincide devuelve null y deja
 * el intento registrado.
 */
export async function firmarResolucion(entrada: z.input<typeof FirmaResolucion>): Promise<Resultado> {
  const f = FirmaResolucion.safeParse(entrada)
  if (!f.success) {
    const campo = f.error.issues[0]?.path[0]
    return { ok: false, error: campo === "clave" ? "La clave de firma tiene 6 números" : campo === "trazo" ? "Dibujá tu firma completa para firmar" : "Datos de la firma inválidos" }
  }

  const supabase = await crearClienteServidor()
  const { data: claims } = await supabase.auth.getClaims()
  const uid = claims?.claims?.sub
  if (!uid) return { ok: false, error: "Sesión vencida" }

  const h = await headers()
  const contexto = {
    ...f.data.entorno,
    navegador: (h.get("user-agent") ?? "").slice(0, 300),
    ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim().slice(0, 45) || null,
    puntos: f.data.trazo.reduce((s, t) => s + t.length, 0),
  }

  const { data: act, error } = await supabase.rpc("firmar_actuacion", {
    p_actuacion: f.data.actuacionId,
    p_clave: f.data.clave,
    p_trazo: f.data.trazo,
    p_dispositivo: f.data.dispositivo,
    p_tinta: f.data.tinta,
    p_contexto: contexto,
  })
  if (error) return fallo(error, "No se pudo firmar")
  if (!seFirmo(act)) {
    const [{ data: intento }, { data: firma }] = await Promise.all([
      supabase.from("intentos_firma").select("motivo").eq("perfil_id", uid).order("id", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("firmas_registradas").select("bloqueada_hasta").eq("perfil_id", uid).eq("activa", true).maybeSingle(),
    ])
    const motivo =
      intento?.motivo === "trazo"
        ? "La firma no coincide con la registrada (en la forma o en el ritmo). Dibujala de nuevo, con calma y como siempre."
        : intento?.motivo === "copia"
          ? "La firma es idéntica a una anterior: se rechaza como copia. Firmá de nuevo, a mano."
          : "La clave de firma no es correcta."
    const hasta = firma?.bloqueada_hasta ? new Date(firma.bloqueada_hasta) : null
    return {
      ok: false,
      error:
        hasta && hasta > new Date()
          ? `${motivo} Por seguridad, la firma quedó bloqueada hasta las ${hasta.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Tucuman" })}.`
          : motivo,
    }
  }

  avisarResolucion(supabase, act)
  return { ok: true }
}

export async function cambiarPrioridad(expedienteId: string, prioridad: Enum<"prioridad_expediente">, motivo: string): Promise<Resultado> {
  const id = Id.safeParse(expedienteId)
  const p = z.enum(["baja", "normal", "alta", "urgente"]).safeParse(prioridad)
  if (!id.success || !p.success) return { ok: false, error: "Datos inválidos" }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.rpc("fijar_prioridad", {
    p_expediente: id.data,
    p_prioridad: p.data,
    p_motivo: motivo.trim() || "Prioridad ajustada manualmente",
  })
  return error ? fallo(error, "No se pudo cambiar la prioridad") : { ok: true }
}

export async function verificarIntegridad(expedienteId: string) {
  const id = Id.safeParse(expedienteId)
  if (!id.success) return { ok: false as const, error: "Expediente inválido" }
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase.rpc("verificar_integridad", { p_expediente: id.data })
  if (error || !data) return { ok: false as const, error: error?.message ?? "No se pudo verificar" }
  const fallas = data.filter((f) => !f.hash_ok || !f.cadena_ok).map((f) => f.foja)
  return { ok: true as const, fojas: data.length, fallas }
}

const Periodo = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Indicá el período (mes y año)")
const Novedad = z
  .object({
    expedienteId: Id,
    movimiento: z.enum(["alta", "baja", "modificacion"]),
    desde: Periodo,
    hasta: Periodo.nullish(),
    // Una línea por concepto (migración 001800): en la asignación por hijo/a, una por hijo/a y la familia numerosa.
    lineas: z
      .array(
        z.object({
          item: z.string().max(80),
          codigo: z.string().min(1).max(40),
          detalle: z.record(z.string().max(80), z.string().max(300)).refine((d) => Object.keys(d).length <= 30, "Demasiados datos"),
          // Pago único (nacimiento, matrimonio): rige solo en el período desde.
          pagoUnico: z.boolean().optional(),
        }),
      )
      .min(1, "Elegí al menos una novedad")
      .max(20),
    observaciones: z.string().trim().max(2000).optional(),
    texto: z.string().trim().min(10, "Falta el texto de la novedad").max(8000),
  })
  .refine((n) => !n.hasta || n.hasta >= n.desde, "El período hasta no puede ser anterior al período desde")

/**
 * Novedad a Liquidación: agrega la foja firmada y deja la novedad estructurada,
 * pendiente de carga en Civitas. Avisa a Liquidación de Haberes.
 */
export async function registrarNovedad(entrada: z.input<typeof Novedad>): Promise<Resultado> {
  const n = Novedad.safeParse(entrada)
  if (!n.success) return { ok: false, error: n.error.issues[0]?.message ?? "Datos inválidos" }
  const supabase = await crearClienteServidor()
  const { data: registradas, error } = await supabase.rpc("registrar_novedades", {
    p_expediente: n.data.expedienteId,
    p_lineas: n.data.lineas.map((l) => ({
      item: l.item,
      codigo: l.codigo,
      movimiento: n.data.movimiento,
      vigencia_desde: `${n.data.desde}-01`,
      vigencia_hasta: (() => {
        const hasta = hastaDeLinea(l, n.data.desde, n.data.hasta)
        return hasta ? `${hasta}-01` : null
      })(),
      detalle: l.detalle,
      observaciones: n.data.observaciones || null,
    })),
    p_texto: n.data.texto,
  })
  const nov = registradas?.[0]
  if (error || !nov) return fallo(error, "No se pudo registrar la novedad")

  luego(async () => {
    const { data: liquidacion } = await clienteAdmin().from("areas").select("id").eq("codigo", "LIQ").maybeSingle()
    if (!liquidacion) return
    await avisarArea(liquidacion.id, {
      expedienteId: nov.expediente_id,
      titulo: registradas.length > 1 ? `Novedades de haberes: ${registradas.length} líneas` : `Novedad de haberes: ${nov.concepto}`,
      cuerpo: `Expediente ${nov.numero_expediente} · rige desde ${periodo(nov.vigencia_desde)}`,
      ruta: "/novedades",
    })
  })
  return { ok: true }
}

const Emision = z.object({
  expedienteId: Id,
  fechaIngreso: z.iso.date().nullish(),
  situacionRevista: z.string().trim().max(120).optional(),
})

/**
 * Registro emite el certificado de trabajo después de controlar en Civitas (migración 001900): lo firma el sistema
 * con la firma autorizada de la Dirección, cierra el trámite y deja «Liquida SÍ» al día en el perfil del agente.
 */
export async function emitirCertificado(entrada: z.input<typeof Emision>): Promise<Resultado> {
  const d = Emision.safeParse(entrada)
  if (!d.success) return { ok: false, error: d.error.issues[0]?.message ?? "Datos inválidos" }
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase.rpc("emitir_certificado", {
    p_expediente: d.data.expedienteId,
    p_fecha_ingreso: d.data.fechaIngreso ?? null,
    p_situacion_revista: d.data.situacionRevista || null,
  })
  if (error) return fallo(error, "No se pudo emitir el certificado")
  const emision = leerEmision(data)
  if (!emision?.emitido) return { ok: false, error: "No se pudo emitir el certificado" }

  luego(async () => {
    const { data: exp } = await supabase.from("expedientes").select("id, numero, iniciador_id").eq("id", d.data.expedienteId).maybeSingle()
    if (!exp) return
    await avisarSinFallar({
      perfilId: exp.iniciador_id,
      expedienteId: exp.id,
      titulo: "Tu certificado de trabajo está listo",
      cuerpo: `Certificado N.º ${emision.numero ?? ""}: descargalo desde tu trámite ${exp.numero}.`,
      ruta: `/mis-tramites/${exp.id}`,
    })
  })
  return { ok: true }
}
