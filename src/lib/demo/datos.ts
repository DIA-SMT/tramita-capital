// Datos de ejemplo para la vista previa de diseño (/vista-previa).
// No se guardan en ningún lado: sirven para ver y presentar la interfaz sin iniciar sesión.
// Trámites, circuitos y áreas salen del catálogo real (src/lib/semilla/catalogo.ts);
// las personas, los expedientes y las métricas son inventados.
import type { Enum, Fila, Json } from "@/lib/database.types"
import type { ExpedienteCompleto } from "@/lib/expedientes"
import type {
  CargaPersona,
  DiaSerie,
  EntradaLegajo,
  EtapaMetrica,
  FichaAgente,
  FilaBandeja,
  FilaResolucion,
  ImpactoMetricas,
  ItemFirma,
  MetricaTipo,
  ResumenMetricas,
  TipoCatalogo,
  TramiteAgente,
  UsuarioVista,
} from "@/lib/vistas"
import type { DatosParametrizacion } from "@/app/(interno)/parametrizacion/vista"
import type { PerfilVista } from "@/app/(agente)/perfil/vista"
import { AREAS_SEMILLA, CATALOGO_SEMILLA } from "@/lib/semilla/catalogo"
import { FIRMA_EJEMPLO } from "@/lib/demo/firma-ejemplo"
import { armarTramite, type DatosAsistente } from "@/lib/asistente"
import { recibidoEnPersona } from "@/lib/documentacion"
import type { FilaSeguimiento } from "@/lib/seguimiento"
import { devolucionVigente, fechaCorta, leerDatos, leerOpcionesDocumentacion, leerRequisitos, rectificadoDesde } from "@/lib/dominio"
import { leerProtocolo, leerSello } from "@/lib/firma"
import type { EstadoNovedad, FilaNovedad, Movimiento, NovedadExpediente } from "@/lib/novedades"
import { guardarPuntos, resumenRecorrido, type Punto } from "@/lib/recorrido"
import { guardarHijos, resumenHijos, type Hijo } from "@/lib/hijos"
import { CLAVE_CERTIFICADO_INGRESOS, type DatosCertificado } from "@/lib/certificado"
import type { TramiteAutomatico } from "@/app/(interno)/mi-firma/emision-automatica"
import type { ImportacionVista } from "@/app/(interno)/datos-civitas/vista"
import type { Sexo } from "@/lib/sexo"

const ahora = Date.now()
const hace = (horas: number) => new Date(ahora - horas * 3_600_000).toISOString()
const en = (horas: number) => new Date(ahora + horas * 3_600_000).toISOString()
/** Huella de ejemplo, distinta para cada semilla (FNV-1a encadenado hasta 64 caracteres hex). */
const huella = (semilla: string) => {
  let h = 2166136261
  let salida = ""
  for (let ronda = 0; salida.length < 64; ronda++) {
    for (const c of `${semilla}#${ronda}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
    salida += h.toString(16).padStart(8, "0")
  }
  return salida.slice(0, 64)
}

// ---------------------------------------------------------------------
// Organización
// ---------------------------------------------------------------------
export const AREAS = AREAS_SEMILLA.map((a) => ({ id: `a-${a.codigo.toLowerCase()}`, codigo: a.codigo, nombre: a.nombre }))
const area = (codigo: string) => AREAS.find((a) => a.codigo === codigo)!

export const PERSONAS = {
  ana: { id: "p-ana", nombre: "Ana", apellido: "Paz", legajo: "10234", reparticion: "Secretaría de Obras Públicas", email: "ana.paz@smt.gob.ar" },
  jorge: { id: "p-jorge", nombre: "Jorge", apellido: "Ruiz", legajo: "08812", reparticion: "Dirección de Tránsito", email: "jorge.ruiz@smt.gob.ar" },
  carla: { id: "p-carla", nombre: "Carla", apellido: "Gómez", legajo: "09455", reparticion: "Dirección de Espacios Verdes", email: "carla.gomez@smt.gob.ar" },
  lucia: { id: "p-lucia", nombre: "Lucía", apellido: "Medina", legajo: "11001", reparticion: "Capital Humano", email: "lmedina@smt.gob.ar" },
  elena: { id: "p-elena", nombre: "Elena", apellido: "Ríos", legajo: "11007", reparticion: "Capital Humano", email: "erios@smt.gob.ar" },
  sofia: { id: "p-sofia", nombre: "Sofía", apellido: "Herrera", legajo: "11006", reparticion: "Capital Humano", email: "sherrera@smt.gob.ar" },
  pablo: { id: "p-pablo", nombre: "Pablo", apellido: "Díaz", legajo: "11002", reparticion: "Capital Humano", email: "pdiaz@smt.gob.ar" },
  ines: { id: "p-ines", nombre: "Inés", apellido: "Vidal", legajo: "11003", reparticion: "Capital Humano", email: "ividal@smt.gob.ar" },
  martin: { id: "p-martin", nombre: "Martín", apellido: "Sosa", legajo: "11004", reparticion: "Capital Humano", email: "msosa@smt.gob.ar" },
  laura: { id: "p-laura", nombre: "Laura", apellido: "Campos", legajo: "11005", reparticion: "Capital Humano", email: "lcampos@smt.gob.ar" },
  raul: { id: "p-raul", nombre: "Raúl", apellido: "Acosta", legajo: "11008", reparticion: "Capital Humano", email: "racosta@smt.gob.ar" },
  gabriel: { id: "p-gabriel", nombre: "Gabriel", apellido: "Luna", legajo: "11009", reparticion: "Capital Humano", email: "gluna@smt.gob.ar" },
  rosa: { id: "p-rosa", nombre: "Rosa", apellido: "Medrano", legajo: "11010", reparticion: "Capital Humano", email: "rmedrano@smt.gob.ar" },
  nora: { id: "p-nora", nombre: "Nora", apellido: "Quiroga", legajo: "11011", reparticion: "Capital Humano", email: "nquiroga@smt.gob.ar" },
}
type Persona = keyof typeof PERSONAS
const NOMBRES: Record<string, string> = Object.fromEntries(Object.values(PERSONAS).map((p) => [p.id, `${p.nombre} ${p.apellido}`]))

/** Roles disponibles en la vista previa: con quién estás mirando la pantalla. */
export const ROLES_DEMO = {
  bonificaciones: { persona: PERSONAS.sofia, area: "BONIF", rol: "operador" as Enum<"rol_area">, etiqueta: "Área Bonificaciones" },
  medicina: { persona: PERSONAS.elena, area: "MEDLAB", rol: "operador" as Enum<"rol_area">, etiqueta: "Medicina Laboral" },
  dictamenes: { persona: PERSONAS.ines, area: "DICT", rol: "dictaminante" as Enum<"rol_area">, etiqueta: "Asesoría Legal" },
  direccion: { persona: PERSONAS.laura, area: "DIR", rol: "firmante" as Enum<"rol_area">, etiqueta: "Dirección" },
  mesa: { persona: PERSONAS.lucia, area: "MESA", rol: "operador" as Enum<"rol_area">, etiqueta: "Mesa de Entradas" },
  licencias: { persona: PERSONAS.pablo, area: "LIC", rol: "operador" as Enum<"rol_area">, etiqueta: "Sección Licencias" },
  despacho: { persona: PERSONAS.martin, area: "DESP", rol: "operador" as Enum<"rol_area">, etiqueta: "Despacho" },
  liquidacion: { persona: PERSONAS.raul, area: "LIQ", rol: "operador" as Enum<"rol_area">, etiqueta: "Liquidación de Haberes" },
  higiene: { persona: PERSONAS.gabriel, area: "HYS", rol: "operador" as Enum<"rol_area">, etiqueta: "Higiene y Seguridad" },
  registro: { persona: PERSONAS.rosa, area: "REG", rol: "operador" as Enum<"rol_area">, etiqueta: "Departamento de Registro" },
  // Rol revisor (sugerencia 3.2): consulta y seguimiento, sin pasos en ningún circuito.
  revisor: { persona: PERSONAS.nora, area: "REV", rol: "operador" as Enum<"rol_area">, etiqueta: "Revisión" },
}
export type RolDemo = keyof typeof ROLES_DEMO

export function usuarioDemo(rol: RolDemo | "agente"): UsuarioVista {
  if (rol === "agente") {
    const p = PERSONAS.ana
    return {
      id: p.id,
      menu: { nombre: `${p.nombre} ${p.apellido}`, email: p.email, iniciales: "AP", areas: [], esInterno: false },
      areas: [],
      esInterno: false,
      esAdmin: false,
      perfilIncompleto: true,
    }
  }
  const r = ROLES_DEMO[rol]
  const a = area(r.area)
  const rolTexto = { operador: "Operador/a", dictaminante: "Dictaminante", firmante: "Firmante", jefe: "Jefe/a de área" }[r.rol]
  return {
    id: r.persona.id,
    menu: {
      nombre: `${r.persona.nombre} ${r.persona.apellido}`,
      email: r.persona.email,
      iniciales: `${r.persona.nombre[0]}${r.persona.apellido[0]}`,
      areas: [{ nombre: a.nombre, rol: rolTexto }],
      esInterno: true,
    },
    areas: [{ id: a.id, nombre: a.nombre, rol: r.rol }],
    esInterno: true,
    esAdmin: false,
  }
}

// ---------------------------------------------------------------------
// Tipos de trámite y circuitos (del catálogo real)
// ---------------------------------------------------------------------
type Tipo = Fila<"tipos_tramite">

export const TIPOS: Tipo[] = CATALOGO_SEMILLA.map((t) => ({
  id: `t-${t.codigo.toLowerCase()}`,
  codigo: t.codigo,
  nombre: t.nombre,
  descripcion: t.descripcion,
  categoria: t.categoria,
  icono: t.icono,
  normativa: t.normativa,
  requisitos: t.requisitos as Json,
  formulario: t.formulario as Json,
  plazo_dias: t.plazo_dias,
  linea_base_dias: t.linea_base_dias,
  prioridad_base: t.prioridad_base,
  reservado: t.reservado,
  activo: true,
  version: 1,
  codigo_relevamiento: t.relevamiento,
  oficina: t.oficina,
  pasos_actuales: t.pasos_actuales,
  documentacion_final: t.documentacion_final,
  es_recurso: t.es_recurso ?? false,
  reconsideracion: t.reconsideracion ?? null,
  altas_adicionales: t.altas_adicionales ?? [],
  emision_automatica: t.emision_automatica ?? false,
  solo_sexo: t.solo_sexo ?? null,
  emision_adjunto: t.emision_adjunto ?? null,
  created_at: hace(800),
  updated_at: hace(800),
}))
const tipo = (codigo: string) => TIPOS.find((t) => t.codigo === codigo)!

const pasosDe = (codigo: string) =>
  CATALOGO_SEMILLA.find((t) => t.codigo === codigo)!.pasos.map((p, i) => ({
    orden: i + 1,
    nombre: p.nombre,
    area_id: area(p.area).id,
    accion: p.accion,
    controles: p.controles ?? [],
    revisa: p.revisa ?? [],
    genera: p.genera ?? [],
    permite_subsanacion: p.permite_subsanacion ?? true,
    destino_final: p.destino_final ?? null,
    instrucciones: p.instrucciones ?? null,
    area: area(p.area).nombre,
  }))

// Los recursos de reconsideración no están en el catálogo: se piden desde el trámite resuelto.
export const CATALOGO: TipoCatalogo[] = TIPOS.filter((t) => !t.es_recurso).map((t) => ({
  codigo: t.codigo,
  nombre: t.nombre,
  descripcion: t.descripcion,
  categoria: t.categoria,
  icono: t.icono,
  plazo_dias: t.plazo_dias,
  reservado: t.reservado,
  requisitos: t.requisitos,
}))

export const PARAMETRIZACION: DatosParametrizacion = {
  tipos: TIPOS,
  pasos: TIPOS.flatMap((t) =>
    pasosDe(t.codigo).map((p) => ({
      tipo_tramite_id: t.id,
      orden: p.orden,
      nombre: p.nombre,
      plazo_horas: CATALOGO_SEMILLA.find((c) => c.codigo === t.codigo)!.pasos[p.orden - 1].plazo_horas,
      controles: p.controles,
      revisa: p.revisa,
      genera: p.genera,
      destino_final: p.destino_final,
      area: { nombre: p.area },
    })),
  ),
  plantillas: CATALOGO_SEMILLA.flatMap((t) =>
    t.plantillas.map((pl) => ({ tipo_tramite_id: `t-${t.codigo.toLowerCase()}`, tipo_documento: pl.tipo, nombre: pl.nombre, version: 1 })),
  ),
}

// ---------------------------------------------------------------------
// Expedientes de ejemplo
// ---------------------------------------------------------------------
type FojaEntrada = [Enum<"tipo_actuacion">, string, string, Persona, number, string | null, boolean?, Record<string, Json>?]

function armar(op: {
  id: string
  numero: string
  codigo: string
  asunto: string
  iniciador: Persona
  datos: Record<string, string>
  estado: Enum<"estado_expediente">
  resultado?: "aprobado" | "rechazado"
  prioridad: Enum<"prioridad_expediente">
  prioridad_motivo?: string
  prioridad_origen?: string
  paso: number
  asignado?: Persona
  creadoHace: number
  venceEn: number
  fojas: FojaEntrada[]
  borradores?: { tipo: Enum<"tipo_actuacion">; titulo: string; contenido: string; autor: Persona; ia?: boolean; hace: number; sentido?: "hace_lugar" | "rechaza" }[]
  /** `reemplaza`: índice del documento que este reemplaza (el observado). */
  documentos: { nombre: string; requisito: string; kb: number; mime?: string; hace: number; reemplaza?: number }[]
  novedades?: NovedadExpediente[]
  /** Recurso de reconsideración: el plazo (en un trámite resuelto) o el expediente recurrido (en un recurso). */
  reconsideracion?: Partial<ExpedienteCompleto["reconsideracion"]>
  origenId?: string
}): ExpedienteCompleto {
  const t = tipo(op.codigo)
  const pasos = pasosDe(op.codigo)
  const a = AREAS.find((x) => x.id === pasos[op.paso - 1].area_id)!
  const expediente = {
    id: op.id,
    numero: op.numero,
    tipo_tramite_id: t.id,
    iniciador_id: PERSONAS[op.iniciador].id,
    asunto: op.asunto,
    datos: op.datos as Json,
    estado: op.estado,
    resultado: op.resultado ?? null,
    instancia: op.origenId ? 1 : 0,
    origen_id: op.origenId ?? null,
    prioridad: op.prioridad,
    prioridad_motivo: op.prioridad_motivo ?? null,
    prioridad_origen: op.prioridad_origen ?? "regla",
    paso_actual: op.paso,
    area_actual_id: a.id,
    asignado_a: op.asignado ? PERSONAS[op.asignado].id : null,
    reservado: t.reservado,
    vence_at: en(op.venceEn),
    resuelto_at: op.estado === "resuelto" || op.estado === "archivado" ? hace(2) : null,
    created_at: hace(op.creadoHace),
    updated_at: hace(1),
    tipo: {
      id: t.id,
      codigo: t.codigo,
      nombre: t.nombre,
      icono: t.icono,
      plazo_dias: t.plazo_dias,
      linea_base_dias: t.linea_base_dias,
      requisitos: t.requisitos,
      formulario: t.formulario,
      normativa: t.normativa,
      altas_adicionales: t.altas_adicionales,
      emision_automatica: t.emision_automatica,
    },
    area: a,
  }
  const fojas = op.fojas.map(([tipoFoja, titulo, contenido, firmante, horas, codArea, ia, datosFoja], i) => ({
    id: `${op.id}-f${i + 1}`,
    foja: i + 1,
    tipo: tipoFoja,
    titulo,
    contenido,
    datos: (datosFoja ?? {}) as Json,
    estado: "firmada" as const,
    autor_id: PERSONAS[firmante].id,
    area_id: codArea ? area(codArea).id : null,
    generada_por_ia: Boolean(ia),
    ia_generacion_id: null,
    firmada_por: PERSONAS[firmante].id,
    firmada_at: hace(horas),
    hash: huella(`${op.id}-f${i + 1}`),
    created_at: hace(horas),
    updated_at: hace(horas),
    area: codArea ? area(codArea).nombre : null,
  }))
  const borradores = (op.borradores ?? []).map((b, i) => ({
    id: `${op.id}-b${i + 1}`,
    foja: null,
    tipo: b.tipo,
    titulo: b.titulo,
    contenido: b.contenido,
    datos: (b.sentido ? { sentido: b.sentido } : {}) as Json,
    estado: "borrador" as const,
    autor_id: PERSONAS[b.autor].id,
    area_id: null,
    generada_por_ia: Boolean(b.ia),
    ia_generacion_id: null,
    firmada_por: null,
    firmada_at: null,
    hash: null,
    created_at: hace(b.hace),
    updated_at: hace(b.hace),
  }))
  const primera = pasos[0]
  const movimientos = op.fojas
    .filter(([tf]) => tf === "pase" || tf === "presentacion")
    .map(([tf, titulo, contenido, firmante, horas, codArea, , datosFoja], i) => ({
      id: `${op.id}-m${i}`,
      paso_desde: typeof datosFoja?.paso_desde === "number" ? datosFoja.paso_desde : null,
      paso_hacia: typeof datosFoja?.paso === "number" ? datosFoja.paso : null,
      desde_area_id: tf === "presentacion" ? null : codArea ? area(codArea).id : null,
      hacia_area_id: null,
      desde_perfil_id: PERSONAS[firmante].id,
      hacia_perfil_id: null,
      motivo: tf === "presentacion" ? "Ingreso del trámite" : contenido,
      created_at: hace(horas),
      desde: tf === "presentacion" ? null : codArea ? area(codArea).nombre : null,
      hacia: tf === "presentacion" ? primera.area : titulo.replace("Pase a ", ""),
    }))
  return {
    expediente,
    tipo: expediente.tipo,
    area: a,
    pasos,
    fojas,
    borradores,
    documentos: op.documentos.map((d, i) => ({
      id: `${op.id}-d${i}`,
      nombre_archivo: d.nombre,
      mime_type: d.mime ?? "application/pdf",
      tamano_bytes: d.kb * 1024,
      created_at: hace(d.hace),
      requisito_clave: d.requisito,
      reemplaza_id: d.reemplaza != null ? `${op.id}-d${d.reemplaza}` : null,
    })),
    movimientos,
    areas: AREAS,
    nombres: NOMBRES,
    novedades: op.novedades ?? [],
    reconsideracion: { origen: null, tramiteOrigen: null, plazo: null, ...op.reconsideracion },
    adicionales: TIPOS.filter((x) => expediente.tipo.altas_adicionales.includes(x.codigo)).map((x) => ({ codigo: x.codigo, nombre: x.nombre })),
  } as ExpedienteCompleto
}

const presentacion = (campos: [string, string][], asunto: string) =>
  `**Asunto:** ${asunto}\n\n${campos.map(([k, v]) => `- **${k}:** ${v}`).join("\n")}`

const adjuntos = (lista: [string, string][]) => lista.map(([archivo, etiqueta], i) => `- ${archivo} (${etiqueta}) · SHA-256 \`${huella(archivo + i).slice(0, 16)}…\``).join("\n")

/** Fecha (AAAA-MM-DD) del día hábil número `dias` posterior a `desde`, de lunes a viernes (la vista previa no usa feriados). */
function diaHabil(desde: Date, dias: number) {
  const d = new Date(desde)
  for (let n = 0; n < dias; ) {
    d.setDate(d.getDate() + 1)
    if (d.getDay() !== 0 && d.getDay() !== 6) n++
  }
  return d.toISOString().slice(0, 10)
}

// Rechazo firmado ayer: el plazo para pedir la reconsideración está abierto.
const FIRMA_RECHAZO = new Date(ahora - 26 * 3_600_000)
const ULTIMO_DIA_RECONSIDERACION = diaHabil(FIRMA_RECHAZO, 8)

const FUNDAMENTOS_DEMO =
  "La resolución dice que el título no está registrado, pero es anterior a 2012 y no figura en el registro en línea. Adjunto la constancia de la universidad."

// Recorrido de ejemplo del cambio de domicilio (por calles del centro, de la casa al trabajo).
const RECORRIDO_DEMO: Punto[] = [
  [-26.8205, -65.216],
  [-26.8205, -65.21],
  [-26.826, -65.21],
  [-26.826, -65.2065],
  [-26.8315, -65.2065],
]
const CALLES_DEMO = ""

// Dos hijos/as en el mismo expediente (ficticios).
const HIJOS_DEMO: Hijo[] = [
  { nombre: "Ruiz, Bruno", dni: "58.441.203", nacimiento: "2019-05-14" },
  { nombre: "Ruiz, Emma", dni: "60.112.874", nacimiento: "2026-09-03" },
]

// Mellizos (ficticios): nacimiento y asignación por hijo/a en el mismo expediente.
const MELLIZOS_DEMO: Hijo[] = [
  { nombre: "Gómez, Tomás", dni: "61.204.118", nacimiento: "2026-10-21" },
  { nombre: "Gómez, Clara", dni: "61.204.119", nacimiento: "2026-10-21" },
]

// Certificado de trabajo (migración 001900). Datos de Civitas de la demo: Ana tiene «Liquida SÍ» al día (su certificado
// sale al pedirlo); Jorge no tiene el dato (su pedido espera en Registro). El sexo (migración 002100): Ana, F; Jorge, M.
type CivitasDemo = { liquida: boolean | null; liquidaAl: string | null; fechaIngreso: string | null; situacionRevista: string | null; sexo: Sexo | null }
const SIN_DATO_CIVITAS: CivitasDemo = { liquida: null, liquidaAl: null, fechaIngreso: null, situacionRevista: null, sexo: null }
const CIVITAS_DEMO: Record<string, CivitasDemo> = {
  "p-ana": { liquida: true, liquidaAl: hace(24 * 6).slice(0, 10), fechaIngreso: "2014-03-03", situacionRevista: "planta permanente", sexo: "F" },
  "p-jorge": { ...SIN_DATO_CIVITAS, sexo: "M" },
}
const CUIL_DEMO: Record<string, string> = { "p-ana": "27-30111222-4", "p-jorge": "20-27444555-6" }
const AUTORIZACION_DEMO = { autorizada: true as const, aclaracion: "Laura Campos", cargo: "Directora de Capital Humano", desde: "2026-11-17T12:00:00.000Z" }
const PRESENTAR_ANTE_DEMO = "Banco Macro"

const PDF_INGRESOS_DEMO = { nombre: "certificado-ingresos-10-2026.pdf", sha256: "9f2c4a7e1b3d5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcd" }

/** El certificado como lo arma emitir_certificado, con el modelo del catálogo y el PDF que adjuntó Registro. */
function textoCertificadoDemo(p: (typeof PERSONAS)[Persona], numero: string, fecha: string, periodo: string, presentarAnte: string) {
  const c = CIVITAS_DEMO[p.id] ?? SIN_DATO_CIVITAS
  const modelo = CATALOGO_SEMILLA.find((t) => t.codigo === "CERT-TRABAJO")?.plantillas[0]?.cuerpo ?? ""
  const valores: Record<string, string> = {
    numero_certificado: numero,
    fecha_certificado: fecha,
    agente: `${p.nombre} ${p.apellido}`,
    cuil: CUIL_DEMO[p.id] ?? "—",
    legajo: p.legajo,
    desde_ingreso: c.fechaIngreso ? `, desde el ${fechaCorta(`${c.fechaIngreso}T12:00:00`)}` : "",
    situacion_revista: c.situacionRevista ? `, en ${c.situacionRevista}` : "",
    categoria: ", categoría 18",
    dependencia: "",
    reparticion: `, con prestación de servicios en ${p.reparticion}`,
    presentar_ante: presentarAnte || "quien corresponda",
    periodo,
    archivo_certificado: PDF_INGRESOS_DEMO.nombre,
    huella_certificado: PDF_INGRESOS_DEMO.sha256,
  }
  return modelo.replace(/\{\{(\w+)\}\}/g, (m, k: string) => valores[k] ?? m)
}

/** Lo que Registro ve al emitir el certificado de un expediente de la demo. */
export function certificadoDemo(expedienteId: string): DatosCertificado | null {
  const d = EXPEDIENTES[expedienteId]
  if (!d?.tipo.emision_automatica) return null
  const p = Object.values(PERSONAS).find((x) => x.id === d.expediente.iniciador_id)
  if (!p) return null
  const c = CIVITAS_DEMO[p.id] ?? SIN_DATO_CIVITAS
  return {
    agente: `${p.nombre} ${p.apellido}`,
    legajo: p.legajo,
    cuil: CUIL_DEMO[p.id] ?? null,
    dependencia: null,
    reparticion: p.reparticion,
    categoria: "18",
    fechaIngreso: c.fechaIngreso,
    situacionRevista: c.situacionRevista,
    liquida: c.liquida,
    liquidaAl: c.liquidaAl,
    presentarAnte: leerDatos(d.expediente.datos).presentar_ante ?? null,
    autorizacion: { ...AUTORIZACION_DEMO, propia: false },
  }
}

/** Importaciones de la planilla de Civitas de la demo (migración 002000). */
export const IMPORTACIONES_CIVITAS_DEMO: ImportacionVista[] = [
  {
    id: "imp-2",
    archivo: "civitas-activos-noviembre.csv",
    datosAl: hace(24 * 6).slice(0, 10),
    filas: 4412,
    actualizados: 4398,
    sinCoincidencia: 14,
    creadaAt: hace(24 * 6 - 3),
    por: "Rosa Medrano",
  },
  {
    id: "imp-1",
    archivo: "civitas-activos-octubre.csv",
    datosAl: hace(24 * 37).slice(0, 10),
    filas: 4405,
    actualizados: 4389,
    sinCoincidencia: 16,
    creadaAt: hace(24 * 37 - 2),
    por: "Raúl Acosta",
  },
]

/** Emisión automática en "Mi firma" de la demo: la Dirección ya autorizó el certificado de trabajo. */
export const EMISION_AUTOMATICA_DEMO: TramiteAutomatico[] = [
  { codigo: "CERT-TRABAJO", nombre: "Certificado de trabajo e ingresos", autorizacion: { ...AUTORIZACION_DEMO, propia: true } },
]

// Relevamiento del 16/11: Bonificaciones ya no agrega foja, revista ni informe; lo verificado queda en la providencia del pase.
const PASE_TITULO = (institucion: string) =>
  `Título verificado ante ${institucion}: confirma su emisión y los datos coinciden con la copia certificada. En Civitas: Liquida SÍ y sin antecedentes de la misma solicitud. Pase para dictamen.`

// Pedido de asignación por cónyuge con dictamen desfavorable y resolución que no hace lugar, hasta el pase a Bonificaciones.
const FOJAS_RECHAZO_CONYUGE: FojaEntrada[] = [
  [
    "presentacion",
    "Presentación: Asignación familiar por cónyuge",
    presentacion([["Cónyuge", "Luna, Diego"], ["Fecha de matrimonio", "22/08/2026"]], "Asignación familiar por cónyuge"),
    "ana",
    150,
    null,
  ],
  ["documento", "Documentación acompañada", adjuntos([["acta-matrimonio.pdf", "Acta de matrimonio"]]), "ana", 150, null],
  ["pase", "Pase a Asesoría Legal", "Documentación controlada. En Civitas, el cónyuge figura con la asignación a cargo de otro empleador.", "sofia", 120, "BONIF"],
  [
    "dictamen",
    "Dictamen",
    "**III. CONCLUSIÓN**\nEl cónyuge percibe la asignación por medio de su empleador: se aconseja no hacer lugar.",
    "ines",
    90,
    "DICT",
    true,
    { firma: { tipo: "electronica", aclaracion: "Inés Vidal", cargo: "Asesoría Legal" } },
  ],
  ["pase", "Pase a Área Bonificaciones", "Con dictamen desfavorable.", "ines", 89, "DICT"],
  ["pase", "Pase a Dirección de Capital Humano", "Se eleva el proyecto de resolución.", "sofia", 40, "BONIF"],
  [
    "resolucion",
    "Resolución: asignación por cónyuge — Res. N.º 1440/DCH/2026",
    "RESOLUCIÓN N.º 1440/DCH/2026\n\n**LA DIRECTORA DE CAPITAL HUMANO**\n**R E S U E L V E:**\n\n**Artículo 1º:** No hacer lugar al pedido de pago de la asignación familiar por cónyuge de la agente Ana Paz, afiliada N.º 10234, en relación a Diego Luna, DNI 31.222.444, por los motivos expresados en los considerandos.\n\n**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.\n\n**Artículo 3º:** Notificar a la agente por medio del sistema de expedientes electrónicos. Notificada, archívese.",
    "laura",
    26,
    "DIR",
    true,
    {
      protocolo: { numero: "1440/DCH/2026", fecha: fechaCorta(FIRMA_RECHAZO) },
      sentido: "rechaza",
      motivo_agente: "Tu cónyuge ya cobra la asignación por medio de su empleador, y no se pueden cobrar las dos.",
    },
  ],
  ["pase", "Pase a Área Bonificaciones", "Firmada. No hace lugar: sin novedad a Liquidación.", "laura", 25, "DIR"],
]

export const EXPEDIENTES: Record<string, ExpedienteCompleto> = {
  // Paso 1 de Bonificaciones: la tarjeta de tarea guía el control.
  "demo-titulo": armar({
    id: "demo-titulo",
    numero: "CH-2026-000007",
    codigo: "BONIF-TIT-SEC",
    asunto: "Adicional por título secundario",
    iniciador: "jorge",
    datos: {
      nivel_titulo: "Secundario",
      institucion: "Escuela de Comercio N.º 2",
      localidad_institucion: "San Miguel de Tucumán",
      fecha_egreso: "2019-12-13",
    },
    estado: "en_tramite",
    prioridad: "normal",
    paso: 1,
    asignado: "sofia",
    creadoHace: 20,
    venceEn: 28,
    fojas: [
      [
        "presentacion",
        "Presentación: Adicional por título secundario",
        presentacion(
          [
            ["Tipo de título", "Secundario"],
            ["Establecimiento", "Escuela de Comercio N.º 2"],
            ["Localidad", "San Miguel de Tucumán"],
            ["Fecha de egreso", "13/12/2019"],
          ],
          "Adicional por título secundario",
        ),
        "jorge",
        20,
        null,
      ],
      ["documento", "Documentación acompañada", adjuntos([["analitico.pdf", "Certificado analítico"]]), "jorge", 20, null],
      ["observacion", "Observación al agente", "El certificado analítico no se lee completo: adjuntalo escaneado de nuevo.", "sofia", 8, "BONIF"],
      ["documento", "Documentación acompañada", adjuntos([["analitico-completo.pdf", "Certificado analítico"]]), "jorge", 3, null],
      ["subsanacion", "Respuesta del agente", "Adjunto el analítico escaneado completo.", "jorge", 3, null],
    ],
    documentos: [
      { nombre: "analitico.pdf", requisito: "certificado_analitico", kb: 412, hace: 20 },
      { nombre: "analitico-completo.pdf", requisito: "certificado_analitico", kb: 538, hace: 3 },
    ],
  }),
  // Paso 2: dictamen con IA y datos por completar.
  "demo-dictamen": armar({
    id: "demo-dictamen",
    numero: "CH-2026-000003",
    codigo: "BONIF-TIT-TER",
    asunto: "Adicional por título terciario",
    iniciador: "jorge",
    datos: { nivel_titulo: "Terciario", duracion: "3", institucion: "Instituto Superior de Educación Vial", fecha_egreso: "2026-07-15" },
    estado: "en_tramite",
    prioridad: "normal",
    paso: 2,
    asignado: "ines",
    creadoHace: 72,
    venceEn: 30,
    fojas: [
      [
        "presentacion",
        "Presentación: Adicional por título terciario",
        presentacion(
          [
            ["Tipo de título", "Terciario"],
            ["Duración de la carrera (años)", "3"],
            ["Institución", "Instituto Superior de Educación Vial"],
            ["Fecha de egreso", "15/07/2026"],
          ],
          "Adicional por título terciario",
        ),
        "jorge",
        72,
        null,
      ],
      ["documento", "Documentación acompañada", adjuntos([["analitico-isev.pdf", "Certificado analítico"], ["diploma-isev.pdf", "Diploma autenticado"]]), "jorge", 72, null],
      ["pase", "Pase a Asesoría Legal", PASE_TITULO("el Instituto Superior de Educación Vial"), "sofia", 48, "BONIF"],
    ],
    borradores: [
      {
        tipo: "dictamen",
        titulo: "Dictamen",
        contenido:
          "**DICTAMEN N.º [COMPLETAR: número de dictamen]**\nRef.: Expte. N.º CH-2026-000003 — Adicional por título terciario\n\n**I. ANTECEDENTES**\nEl agente Jorge Ruiz, Legajo N.º 08812, dependiente de la Subsecretaría de Tránsito y Transporte, con prestación de servicios en la Dirección de Tránsito, solicita el pago del adicional por título terciario de [COMPLETAR: nombre del título según el diploma]. A fs. 2 obran el certificado analítico y el diploma; a fs. 3 el Área Bonificaciones deja constancia de que verificó la autenticidad del título y de que no hay antecedentes en Civitas.\n\n**II. ANÁLISIS**\nLa documentación acredita el título invocado. El porcentaje del adicional para el nivel terciario es [COMPLETAR: porcentaje según la normativa].\n\n**III. CONCLUSIÓN**\nEsta Asesoría entiende que corresponde hacer lugar a lo solicitado a partir de agosto de 2026.",
        autor: "ines",
        ia: true,
        hace: 3,
        sentido: "hace_lugar",
      },
    ],
    documentos: [
      { nombre: "analitico-isev.pdf", requisito: "certificado_analitico", kb: 380, hace: 72 },
      { nombre: "diploma-isev.pdf", requisito: "diploma", kb: 845, hace: 72 },
    ],
  }),
  // Paso 3: Bonificaciones ya guardó el proyecto de resolución; lo edita desde la tarea hasta pasarlo (sugerencia 1.1 del 29/12).
  "demo-proyecto": armar({
    id: "demo-proyecto",
    numero: "CH-2026-000026",
    codigo: "BONIF-TIT-SEC",
    asunto: "Adicional por título secundario",
    iniciador: "ana",
    datos: { nivel_titulo: "Secundario", institucion: "Escuela Normal Juan Bautista Alberdi", fecha_egreso: "2009-12-04" },
    estado: "en_tramite",
    prioridad: "normal",
    paso: 3,
    asignado: "sofia",
    creadoHace: 96,
    venceEn: 26,
    fojas: [
      ["presentacion", "Presentación: Adicional por título secundario", presentacion([["Tipo de título", "Secundario"], ["Institución", "Escuela Normal Juan Bautista Alberdi"]], "Adicional por título secundario"), "ana", 96, null],
      ["documento", "Documentación acompañada", adjuntos([["analitico-enjba.pdf", "Certificado analítico"]]), "ana", 96, null],
      ["pase", "Pase a Asesoría Legal", PASE_TITULO("la Escuela Normal Juan Bautista Alberdi"), "sofia", 80, "BONIF"],
      [
        "dictamen",
        "Dictamen",
        "**I. ANTECEDENTES**\nLa agente Ana Paz solicita el adicional por título secundario (Bachiller).\n\n**II. ANÁLISIS**\nObra el certificado analítico (fs. 2) y la verificación del título del Área Bonificaciones. Corresponde el 17,5 % de la categoría de revista.\n\n**III. CONCLUSIÓN**\nSe aconseja hacer lugar a lo solicitado a partir de octubre de 2026.",
        "ines",
        30,
        "DICT",
        true,
        { firma: { tipo: "electronica", aclaracion: "Inés Vidal", cargo: "Asesoría Legal" } },
      ],
      ["pase", "Pase a Área Bonificaciones", "Con dictamen favorable.", "ines", 28, "DICT"],
    ],
    borradores: [
      {
        tipo: "resolucion",
        titulo: "Resolución: adicional por título secundario",
        contenido:
          "RESOLUCIÓN N.º {{numero_resolucion}}\nMunicipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones\nSan Miguel de Tucumán, {{fecha_resolucion}}\n\n**VISTO:**\nEl Expediente N.º CH-2026-000026, por el cual la agente Ana Paz, afiliada N.º 10234, con prestación de servicios en la Secretaría de Obras Públicas, solicita el pago del adicional por Título Secundario de Bachiller; y\n\n**CONSIDERANDO:**\nQue a fs. 1, obra solicitud de pago del adicional por título efectuada por la agente;\nQue a fs. 2, obra copia certificada del certificado analítico de estudios secundarios;\nQue a fs. 4, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando hacer lugar al pago del adicional;\n\nPor lo expuesto, y en virtud de lo establecido por la Ordenanza N.º 3537/04;\n\n**LA DIRECTORA DE CAPITAL HUMANO**\n**R E S U E L V E:**\n\n**Artículo 1º:** Hacer lugar al pedido y otorgar a la agente Ana Paz, afiliada N.º 10234, el pago del adicional por Título Secundario de Bachiller, con porcentaje del 17,5 % de la categoría de revista, a partir de octubre de 2026.\n\n**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.\n\n**Artículo 3º:** Notificar a la agente por medio del sistema de expedientes electrónicos. Notificada, archívese.",
        autor: "sofia",
        ia: true,
        hace: 2,
        sentido: "hace_lugar",
      },
    ],
    documentos: [{ nombre: "analitico-enjba.pdf", requisito: "certificado_analitico", kb: 365, hace: 96 }],
  }),
  // Paso 4: la Dirección firma; número y fecha se asignan al firmar.
  "demo-firma": armar({
    id: "demo-firma",
    numero: "CH-2026-000005",
    codigo: "BONIF-TIT-SEC",
    asunto: "Adicional por título secundario",
    iniciador: "carla",
    datos: { nivel_titulo: "Secundario", institucion: "Colegio Nacional Bartolomé Mitre", fecha_egreso: "2012-12-07" },
    estado: "en_tramite",
    prioridad: "normal",
    paso: 4,
    asignado: "laura",
    creadoHace: 120,
    venceEn: 20,
    fojas: [
      ["presentacion", "Presentación: Adicional por título secundario", presentacion([["Tipo de título", "Secundario"], ["Institución", "Colegio Nacional Bartolomé Mitre"]], "Adicional por título secundario"), "carla", 120, null],
      ["documento", "Documentación acompañada", adjuntos([["analitico-cnbm.pdf", "Certificado analítico"]]), "carla", 120, null],
      ["pase", "Pase a Asesoría Legal", PASE_TITULO("el Colegio Nacional Bartolomé Mitre"), "sofia", 98, "BONIF"],
      [
        "dictamen",
        "Dictamen",
        "**I. ANTECEDENTES**\nLa agente Carla Gómez solicita el adicional por título secundario (Perito Mercantil).\n\n**II. ANÁLISIS**\nObran el certificado analítico (fs. 2) y la verificación del título del Área Bonificaciones (fs. 3). Corresponde el 17,5 % de la categoría de revista.\n\n**III. CONCLUSIÓN**\nSe aconseja hacer lugar a lo solicitado a partir de septiembre de 2026.",
        "ines",
        40,
        "DICT",
        true,
        { firma: { tipo: "electronica", aclaracion: "Inés Vidal", cargo: "Asesoría Legal" } },
      ],
      ["pase", "Pase a Área Bonificaciones", "Con dictamen favorable.", "ines", 39, "DICT"],
      ["pase", "Pase a Dirección de Capital Humano", "Se eleva el proyecto de resolución para la firma.", "sofia", 6, "BONIF"],
    ],
    borradores: [
      {
        tipo: "resolucion",
        titulo: "Resolución: adicional por título secundario",
        contenido:
          "RESOLUCIÓN N.º {{numero_resolucion}}\nMunicipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones\nSan Miguel de Tucumán, {{fecha_resolucion}}\n\n**VISTO:**\nEl Expediente N.º CH-2026-000005, por el cual la agente Carla Gómez, afiliada N.º 09455, con prestación de servicios en la Dirección de Espacios Verdes, solicita el pago del adicional por Título Secundario de Perito Mercantil; y\n\n**CONSIDERANDO:**\nQue a fs. 1, obra solicitud de pago del adicional por título efectuada por la agente;\nQue a fs. 2, obra copia certificada del certificado analítico de estudios secundarios de Perito Mercantil a favor de la agente, expedido por el Colegio Nacional Bartolomé Mitre;\nQue a fs. 3, el Área Bonificaciones de esta Dirección deja constancia de la verificación de su autenticidad;\nQue se consultaron en el sistema Civitas la foja de servicios y la situación de revista de la agente;\nQue a fs. 4, obra dictamen de Asesoría Letrada de la Dirección de Capital Humano, aconsejando hacer lugar al pago del adicional por Título Secundario;\n\nPor lo expuesto, y en virtud de lo establecido por los Decretos N.º 82/77, 23/81, 1320/01, 143/79, Art. 5º, y Ordenanza N.º 3537/04;\n\n**LA DIRECTORA DE CAPITAL HUMANO**\n**R E S U E L V E:**\n\n**Artículo 1º:** Hacer lugar al pedido y otorgar a la agente Carla Gómez, afiliada N.º 09455, el pago del adicional por Título Secundario de Perito Mercantil, con porcentaje del 17,5 % de la categoría de revista, a partir de septiembre de 2026.\n\n**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.\n\n**Artículo 3º:** Notificar a la agente por medio del sistema de expedientes electrónicos. Notificada, archívese.",
        autor: "sofia",
        ia: true,
        hace: 6.5,
        sentido: "hace_lugar",
      },
    ],
    documentos: [
      { nombre: "analitico-cnbm.pdf", requisito: "certificado_analitico", kb: 402, hace: 120 },
    ],
  }),
  // Segunda resolución en la cola de firma de la Dirección: una baja por divorcio (desde el relevamiento del 16/11, con dictamen).
  // Devuelto para corregir (sugerencia 2 del 29/12): la Dirección, desde la firma, se lo devolvió a la Asesoría Legal
  // porque el dictamen cita mal el porcentaje. La Asesoría lo rectifica y puede volver directo a la Dirección.
  "demo-devuelto": armar({
    id: "demo-devuelto",
    numero: "CH-2026-000027",
    codigo: "BONIF-TIT-TER",
    asunto: "Adicional por título terciario",
    iniciador: "carla",
    datos: { nivel_titulo: "Terciario", duracion: "3", institucion: "Instituto Superior del Profesorado de Tucumán", fecha_egreso: "2015-12-11" },
    estado: "en_tramite",
    prioridad: "normal",
    paso: 2,
    asignado: "ines",
    creadoHace: 150,
    venceEn: 14,
    fojas: [
      [
        "presentacion",
        "Presentación: Adicional por título terciario",
        presentacion(
          [
            ["Tipo de título", "Terciario"],
            ["Duración de la carrera (años)", "3"],
            ["Institución", "Instituto Superior del Profesorado de Tucumán"],
          ],
          "Adicional por título terciario",
        ),
        "carla",
        150,
        null,
      ],
      ["documento", "Documentación acompañada", adjuntos([["analitico-ispt.pdf", "Certificado analítico"], ["diploma-ispt.pdf", "Diploma autenticado"]]), "carla", 150, null],
      ["pase", "Pase a Asesoría Legal", PASE_TITULO("el Instituto Superior del Profesorado de Tucumán"), "sofia", 120, "BONIF", false, { paso_desde: 1, paso: 2 }],
      [
        "dictamen",
        "Dictamen",
        "**I. ANTECEDENTES**\nLa agente Carla Gómez solicita el adicional por título terciario de Profesora de Educación Primaria.\n\n**II. ANÁLISIS**\nObran el certificado analítico y el diploma (fs. 2) y la verificación del título del Área Bonificaciones. Corresponde el 17,5 % de la categoría de revista.\n\n**III. CONCLUSIÓN**\nSe aconseja hacer lugar a lo solicitado a partir de septiembre de 2026.",
        "ines",
        90,
        "DICT",
        true,
        { firma: { tipo: "electronica", aclaracion: "Inés Vidal", cargo: "Asesoría Legal" } },
      ],
      ["pase", "Pase a Área Bonificaciones", "Con dictamen favorable.", "ines", 88, "DICT", false, { paso_desde: 2, paso: 3 }],
      ["pase", "Pase a Dirección de Capital Humano", "Se eleva el proyecto de resolución para la firma.", "sofia", 30, "BONIF", false, { paso_desde: 3, paso: 4 }],
      [
        "pase",
        "Pase a Asesoría Legal",
        "Se devuelve sin firmar. El dictamen aplica el 17,5 % del título secundario: para el terciario de 3 años corresponde el 30 % (Ord. N.º 3537/04, art. 1º).",
        "laura",
        3,
        "DIR",
        false,
        { paso_desde: 4, paso: 2 },
      ],
    ],
    borradores: [
      {
        tipo: "resolucion",
        titulo: "Resolución: adicional por título terciario",
        contenido:
          "RESOLUCIÓN N.º {{numero_resolucion}}\nMunicipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones\nSan Miguel de Tucumán, {{fecha_resolucion}}\n\n**VISTO:**\nEl Expediente N.º CH-2026-000027, por el cual la agente Carla Gómez solicita el pago del adicional por Título Terciario de Profesora de Educación Primaria; y\n\n**CONSIDERANDO:**\nQue a fs. 4, obra dictamen de Asesoría Legal aconsejando hacer lugar al pago del adicional;\n\n**LA DIRECTORA DE CAPITAL HUMANO**\n**R E S U E L V E:**\n\n**Artículo 1º:** Hacer lugar al pedido y otorgar a la agente Carla Gómez el pago del adicional por Título Terciario, con porcentaje del 17,5 % de la categoría de revista, a partir de septiembre de 2026.\n\n**Artículo 2º:** Registrar y notificar. Notificada, archívese.",
        autor: "sofia",
        ia: true,
        hace: 31,
        sentido: "hace_lugar",
      },
    ],
    documentos: [
      { nombre: "analitico-ispt.pdf", requisito: "certificado_analitico", kb: 410, hace: 150 },
      { nombre: "diploma-ispt.pdf", requisito: "diploma", kb: 902, hace: 150 },
    ],
  }),
  "demo-firma-2": armar({
    id: "demo-firma-2",
    numero: "CH-2026-000016",
    codigo: "BAJA-DIVORCIO",
    asunto: "Baja de asignación por cónyuge por divorcio",
    iniciador: "jorge",
    datos: { familiar: "Paredes, Silvia", dni_familiar: "30.118.552", fecha_divorcio: "2026-09-18" },
    estado: "en_tramite",
    prioridad: "normal",
    paso: 4,
    creadoHace: 30,
    venceEn: 40,
    fojas: [
      [
        "presentacion",
        "Presentación: Baja de asignación por cónyuge por divorcio",
        presentacion([["Ex cónyuge", "Paredes, Silvia"], ["Fecha de la sentencia", "18/09/2026"]], "Baja de asignación por cónyuge por divorcio"),
        "jorge",
        30,
        null,
      ],
      ["documento", "Documentación acompañada", adjuntos([["sentencia-divorcio.pdf", "Sentencia judicial de divorcio"]]), "jorge", 30, null],
      [
        "pase",
        "Pase a Asesoría Legal",
        "Documentación controlada. En Civitas: Liquida SÍ, la cónyuge figura en el grupo familiar y la asignación está vigente. Pase para dictamen.",
        "sofia",
        20,
        "BONIF",
      ],
      [
        "dictamen",
        "Dictamen",
        "**I. ANTECEDENTES**\nEl agente Jorge Ruiz solicita la baja de la asignación por cónyuge por divorcio.\n\n**II. ANÁLISIS**\nA fs. 2 obra la sentencia judicial de divorcio de fecha 18/09/2026. Según la situación de revista consultada en Civitas, percibe la asignación por cónyuge en relación a Silvia Paredes.\n\n**III. CONCLUSIÓN**\nSe aconseja hacer lugar a la baja a partir de septiembre de 2026.",
        "ines",
        12,
        "DICT",
        true,
        { firma: { tipo: "electronica", aclaracion: "Inés Vidal", cargo: "Asesoría Legal" } },
      ],
      ["pase", "Pase a Área Bonificaciones", "Con dictamen favorable.", "ines", 11, "DICT"],
      ["pase", "Pase a Dirección de Capital Humano", "Se eleva el proyecto de resolución para la firma.", "sofia", 3, "BONIF"],
    ],
    borradores: [
      {
        tipo: "resolucion",
        titulo: "Resolución: baja de asignación por cónyuge (divorcio)",
        contenido:
          "RESOLUCIÓN N.º {{numero_resolucion}}\nMunicipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones\nSan Miguel de Tucumán, {{fecha_resolucion}}\n\n**VISTO:**\nEl Expediente N.º CH-2026-000016, por el cual el agente Jorge Ruiz, afiliado N.º 08812, con prestación de servicios en la Dirección de Tránsito, solicita el cese del pago de la asignación familiar por cónyuge; y\n\n**CONSIDERANDO:**\nQue a fs. 1, obra la solicitud de baja de la asignación familiar del agente;\nQue a fs. 2, obra la sentencia judicial de divorcio, de fecha 18/09/2026, en relación a Silvia Paredes, DNI 30.118.552;\nQue se consultaron en el sistema Civitas la foja de servicios y la situación de revista del agente;\nQue a fs. 4, obra dictamen de Asesoría Letrada de la Dirección de Capital Humano, aconsejando hacer lugar al pedido de baja de la asignación por cónyuge, a partir de septiembre de 2026;\n\nPor lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;\n\n**LA DIRECTORA DE CAPITAL HUMANO**\n**R E S U E L V E:**\n\n**Artículo 1º:** Hacer lugar al pedido y disponer el cese del pago de la asignación familiar por cónyuge en relación a Silvia Paredes, DNI 30.118.552, a partir de septiembre de 2026, al agente Jorge Ruiz, afiliado N.º 08812, conforme a lo citado en los considerandos que anteceden.\n\n**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.\n\n**Artículo 3º:** Notificar al agente por medio del sistema de expedientes electrónicos. Notificado, archívese.",
        autor: "sofia",
        ia: true,
        hace: 3.5,
        sentido: "hace_lugar",
      },
    ],
    documentos: [
      { nombre: "sentencia-divorcio.pdf", requisito: "sentencia_divorcio", kb: 318, hace: 30 },
    ],
  }),
  // Paso 5: resolución firmada; falta la novedad a Liquidación para cerrar.
  "demo-cierre": armar({
    id: "demo-cierre",
    numero: "CH-2026-000004",
    codigo: "ASIG-MATRIMONIO",
    asunto: "Asignación familiar por matrimonio",
    iniciador: "ana",
    datos: { familiar: "Luna, Diego", dni_familiar: "31222444", fecha_matrimonio: "2026-08-22" },
    estado: "resuelto",
    resultado: "aprobado",
    prioridad: "normal",
    paso: 5,
    asignado: "sofia",
    creadoHace: 96,
    venceEn: 20,
    fojas: [
      ["presentacion", "Presentación: Asignación familiar por matrimonio", presentacion([["Cónyuge", "Luna, Diego"], ["Fecha de matrimonio", "22/08/2026"]], "Asignación familiar por matrimonio"), "ana", 96, null],
      ["documento", "Documentación acompañada", adjuntos([["acta-matrimonio.pdf", "Acta de matrimonio"]]), "ana", 96, null],
      ["pase", "Pase a Asesoría Legal", "Documentación completa y pedida dentro del año de la celebración. En Civitas: Liquida SÍ y sin antecedentes.", "sofia", 79, "BONIF"],
      ["dictamen", "Dictamen", "**III. CONCLUSIÓN**\nSe aconseja hacer lugar a la asignación por matrimonio.", "ines", 50, "DICT", true],
      ["pase", "Pase a Área Bonificaciones", "Con dictamen favorable.", "ines", 49, "DICT"],
      ["pase", "Pase a Dirección de Capital Humano", "Se eleva el proyecto de resolución.", "sofia", 30, "BONIF"],
      [
        "resolucion",
        "Resolución: asignación por matrimonio — Res. N.º 1431/DCH/2026",
        "RESOLUCIÓN N.º 1431/DCH/2026\nSan Miguel de Tucumán, 07/10/2026\n\n**LA DIRECTORA DE CAPITAL HUMANO**\n**R E S U E L V E:**\n\n**Artículo 1º:** Hacer lugar al pedido y otorgar a la agente Ana Paz, afiliada N.º 10234, el pago de la asignación familiar por matrimonio, en relación a Diego Luna, DNI 31.222.444, a partir de agosto de 2026.\n\n**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.\n\n**Artículo 3º:** Notificar a la agente por medio del sistema de expedientes electrónicos. Notificada, archívese.",
        "laura",
        5,
        "DIR",
        true,
        {
          firma: {
            tipo: "olografa",
            version: 2,
            registro_id: "demo",
            aclaracion: "Laura Campos",
            cargo: "Directora de Capital Humano",
            visible: FIRMA_EJEMPLO,
            tinta: "#1e3a8a",
            dispositivo: "pen",
            forma: { puntaje: 0.081, umbral: 0.16 },
            ritmo: { puntaje: 0.022, umbral: 0.041 },
            evidencia_sha256: huella("firma-ejemplo"),
          },
          protocolo: { numero: "1431/DCH/2026", fecha: "07/10/2026" },
          sentido: "hace_lugar",
        },
      ],
      ["pase", "Pase a Área Bonificaciones", "Firmada y protocolizada. Para la novedad a Liquidación.", "laura", 4, "DIR"],
    ],
    documentos: [
      { nombre: "acta-matrimonio.pdf", requisito: "acta_matrimonio", kb: 288, hace: 96 },
    ],
  }),
  // Reservado y urgente: entra por Medicina Laboral.
  // Sugerencias 4.2 y 4.3 (28/12/2026): el acta se presenta en persona y, en lugar de la negativa de ANSES, el recibo de
  // sueldo y la constancia del empleador. El primer paso no se puede pasar hasta recibir la copia del acta.
  "demo-en-persona": armar({
    id: "demo-en-persona",
    numero: "CH-2026-000025",
    codigo: "ASIG-HIJO",
    asunto: "Asignación familiar por hijo/a",
    iniciador: "ana",
    datos: {
      hijos: resumenHijos([{ nombre: "Paz, Lucía", dni: "61.203.447", nacimiento: "2026-11-21" }]),
      hijos_lista: guardarHijos([{ nombre: "Paz, Lucía", dni: "61.203.447", nacimiento: "2026-11-21" }]),
      familia_numerosa: "No",
      progenitor: "Gómez, Daniel",
      cuil_progenitor: "20-31555222-9",
      opciones_documentacion: JSON.stringify({ acta_nacimiento: "presencial", negativa_anses: "alternativa" }),
    },
    estado: "en_tramite",
    prioridad: "normal",
    paso: 1,
    asignado: "sofia",
    creadoHace: 20,
    venceEn: 28,
    fojas: [
      [
        "presentacion",
        "Presentación: Asignación familiar por hijo/a",
        presentacion([["Hijos/as", "Paz, Lucía, DNI 61.203.447, nacida el 21/11/2026"], ["Otro progenitor", "Gómez, Daniel"]], "Asignación familiar por hijo/a"),
        "ana",
        20,
        null,
      ],
      [
        "documento",
        "Documentación acompañada",
        adjuntos([
          ["recibo-sueldo-daniel.pdf", "Recibo de sueldo del otro progenitor"],
          ["constancia-empleador.pdf", "Constancia del empleador del otro progenitor"],
        ]),
        "ana",
        20,
        null,
      ],
    ],
    documentos: [
      { nombre: "recibo-sueldo-daniel.pdf", requisito: "recibo_sueldo_progenitor", kb: 180, hace: 20 },
      { nombre: "constancia-empleador.pdf", requisito: "constancia_empleador_progenitor", kb: 95, hace: 20 },
    ],
  }),
  "demo-urgente": armar({
    id: "demo-urgente",
    numero: "CH-2026-000008",
    codigo: "ASIG-HIJO-DISC",
    asunto: "Asignación por hijo con discapacidad",
    iniciador: "ana",
    datos: { tipo_solicitud: "Alta", familiar: "Paz, Tomás", dni_familiar: "58123456", vencimiento_cud: "2031-09-30" },
    estado: "iniciado",
    prioridad: "urgente",
    prioridad_motivo: "Asignación por hijo/a con discapacidad: un corte impacta directamente en el ingreso familiar.",
    prioridad_origen: "ia",
    paso: 1,
    creadoHace: 1.5,
    venceEn: 46,
    fojas: [
      ["presentacion", "Presentación: Asignación familiar por hijo/a con discapacidad", presentacion([["Tipo de solicitud", "Alta"], ["Hijo/a", "Paz, Tomás"]], "Asignación por hijo con discapacidad"), "ana", 1.5, null],
      [
        "documento",
        "Documentación acompañada",
        adjuntos([
          ["cud-tomas.pdf", "Certificado Único de Discapacidad (CUD)"],
          ["acta-nacimiento.pdf", "Acta de nacimiento del hijo/a"],
          ["negativa-anses.pdf", "Negativa de ANSES de la madre o del padre"],
        ]),
        "ana",
        1.5,
        null,
      ],
    ],
    documentos: [
      { nombre: "cud-tomas.pdf", requisito: "cud", kb: 530, hace: 1.5 },
      { nombre: "acta-nacimiento.pdf", requisito: "acta_nacimiento", kb: 210, hace: 1.5 },
      { nombre: "negativa-anses.pdf", requisito: "negativa_anses", kb: 120, hace: 1.5 },
    ],
  }),
  "demo-licencia": armar({
    id: "demo-licencia",
    numero: "CH-2026-000002",
    codigo: "LIC-EXAMEN",
    asunto: "Licencia por examen — Derecho Administrativo",
    iniciador: "ana",
    datos: { institucion: "Universidad Nacional de Tucumán", carrera: "Abogacía", materia: "Derecho Administrativo", fecha_examen: "2026-10-09", dias_solicitados: "3" },
    estado: "en_tramite",
    prioridad: "normal",
    prioridad_motivo: "Licencia con examen en 4 días: entra en plazo normal.",
    prioridad_origen: "ia",
    paso: 2,
    asignado: "pablo",
    creadoHace: 20,
    venceEn: 6,
    fojas: [
      [
        "presentacion",
        "Presentación: Licencia por examen",
        presentacion(
          [
            ["Institución educativa", "Universidad Nacional de Tucumán"],
            ["Carrera", "Abogacía"],
            ["Materia", "Derecho Administrativo"],
            ["Fecha del examen", "09/10/2026"],
            ["Días solicitados", "3"],
          ],
          "Licencia por examen — Derecho Administrativo",
        ),
        "ana",
        20,
        null,
      ],
      ["documento", "Documentación acompañada", adjuntos([["constancia-inscripcion-unt.pdf", "Constancia de inscripción al examen"]]), "ana", 20, null],
      ["pase", "Pase a Sección Licencias", "Constancia de inscripción verificada. Pase a Licencias para control de días.", "lucia", 14, "MESA"],
    ],
    documentos: [{ nombre: "constancia-inscripcion-unt.pdf", requisito: "constancia_inscripcion", kb: 312, hace: 20 }],
  }),
  "demo-observado": armar({
    id: "demo-observado",
    numero: "CH-2026-000006",
    codigo: "LIC-ENFERMEDAD",
    asunto: "Licencia por enfermedad desde el 30/09",
    iniciador: "ana",
    datos: { fecha_desde: "2026-09-30", domicilio_reposo: "Av. Mate de Luna 2450, San Miguel de Tucumán", turno: "Mañana", dias_certificado: "3" },
    estado: "observado",
    prioridad: "normal",
    paso: 1,
    asignado: "elena",
    creadoHace: 30,
    venceEn: -6,
    fojas: [
      ["presentacion", "Presentación: Licencia por enfermedad", presentacion([["Desde qué día", "30/09/2026"], ["Turno", "Mañana"], ["Días que indica el certificado", "3"]], "Licencia por enfermedad"), "ana", 30, null],
      ["documento", "Documentación acompañada", adjuntos([["certificado.jpg", "Certificado médico"]]), "ana", 30, null],
      // Observación por documento (sugerencia 2.2, migración 002400): la lista va en los datos y en el texto.
      [
        "observacion",
        "Observación al agente",
        "Por favor, adjuntá una copia legible.\n\nDocumentos a corregir:\n1. Certificado médico (certificado.jpg): No tiene firma ni sello del profesional con su matrícula.",
        "elena",
        20,
        "MEDLAB",
        true,
        {
          documentos: [
            {
              documento_id: "demo-observado-d0",
              requisito_clave: "certificado_medico",
              etiqueta: "Certificado médico",
              nombre_archivo: "certificado.jpg",
              motivo: "No tiene firma ni sello del profesional con su matrícula.",
            },
          ],
        },
      ],
    ],
    documentos: [{ nombre: "certificado.jpg", requisito: "certificado_medico", kb: 980, mime: "image/jpeg", hace: 30 }],
  }),
  "demo-resuelto": armar({
    id: "demo-resuelto",
    numero: "CH-2026-000001",
    codigo: "LIC-EXAMEN",
    asunto: "Licencia por examen — Análisis Matemático I",
    iniciador: "ana",
    datos: { institucion: "UTN Facultad Regional Tucumán", carrera: "Ingeniería Civil", materia: "Análisis Matemático I", fecha_examen: "2026-10-02", dias_solicitados: "2" },
    estado: "archivado",
    resultado: "aprobado",
    prioridad: "normal",
    paso: 5,
    creadoHace: 50,
    venceEn: -2,
    fojas: [
      ["presentacion", "Presentación: Licencia por examen", presentacion([["Materia", "Análisis Matemático I"], ["Días solicitados", "2"]], "Licencia por examen"), "ana", 50, null],
      ["pase", "Pase a Sección Licencias", "Requisitos completos. Pase a Licencias.", "lucia", 46, "MESA"],
      ["pase", "Pase a Despacho", "La agente registra 4 días disponibles en el período.", "pablo", 30, "LIC"],
      ["pase", "Pase a Dirección de Capital Humano", "Se eleva proyecto de resolución para la firma.", "martin", 12, "DESP"],
      [
        "resolucion",
        "Resolución: concede licencia por examen — Res. N.º 1398/DCH/2026",
        "**LA DIRECCIÓN DE CAPITAL HUMANO RESUELVE:**\n\n**ARTÍCULO 1º.-** CONCEDER a la agente Ana Paz, Legajo N.º 10234, licencia por examen por el término de dos (2) días a partir del 01/10/2026.\n\n**ARTÍCULO 2º.-** Comuníquese, notifíquese y archívese.",
        "laura",
        6,
        "DIR",
        true,
      ],
      ["pase", "Pase a Mesa de Entradas", "Firmada. Notifíquese.", "laura", 5, "DIR"],
      ["nota", "Archivo del expediente", "Notificada la agente por medios electrónicos. Archívese.", "lucia", 2, "MESA"],
    ],
    documentos: [],
  }),
  // Circuito completo de una bonificación: resolución, novedad a Liquidación ya cargada en Civitas y archivo.
  "demo-haberes": armar({
    id: "demo-haberes",
    numero: "CH-2026-000015",
    codigo: "BONIF-TIT-TER",
    asunto: "Adicional por título terciario",
    iniciador: "ana",
    datos: {
      nivel_titulo: "Terciario",
      duracion: "3",
      institucion: "Instituto Superior del Profesorado de Tucumán",
      localidad_institucion: "San Miguel de Tucumán",
      fecha_egreso: "2026-06-30",
    },
    estado: "archivado",
    resultado: "aprobado",
    prioridad: "normal",
    paso: 5,
    asignado: "sofia",
    creadoHace: 260,
    venceEn: -100,
    fojas: [
      [
        "presentacion",
        "Presentación: Adicional por título terciario",
        presentacion(
          [
            ["Tipo de título", "Terciario"],
            ["Duración de la carrera (años)", "3"],
            ["Establecimiento", "Instituto Superior del Profesorado de Tucumán"],
            ["Localidad", "San Miguel de Tucumán"],
            ["Fecha de egreso", "30/06/2026"],
          ],
          "Adicional por título terciario",
        ),
        "ana",
        260,
        null,
      ],
      ["documento", "Documentación acompañada", adjuntos([["analitico-ispt.pdf", "Certificado analítico"], ["diploma-ispt.pdf", "Diploma autenticado"]]), "ana", 260, null],
      ["pase", "Pase a Asesoría Legal", PASE_TITULO("el Instituto Superior del Profesorado de Tucumán"), "sofia", 239, "BONIF"],
      ["dictamen", "Dictamen", "**III. CONCLUSIÓN**\nSe aconseja hacer lugar al adicional por título terciario a partir de julio de 2026.", "ines", 220, "DICT", true],
      ["pase", "Pase a Área Bonificaciones", "Con dictamen favorable.", "ines", 219, "DICT"],
      ["pase", "Pase a Dirección de Capital Humano", "Se eleva el proyecto de resolución.", "sofia", 210, "BONIF"],
      [
        "resolucion",
        "Resolución: adicional por título terciario — Res. N.º 1412/DCH/2026",
        "RESOLUCIÓN N.º 1412/DCH/2026\n\n**LA DIRECTORA DE CAPITAL HUMANO**\n**R E S U E L V E:**\n\n**Artículo 1º:** Hacer lugar al pedido de pago del adicional por título y otorgar a la agente Ana Paz, afiliada N.º 10234, el pago del adicional por Título Terciario de Técnica Superior en Gestión de Recursos Humanos, a partir de julio de 2026.\n\n**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.\n\n**Artículo 3º:** Notificar a la agente por medio del sistema de expedientes electrónicos. Notificada, archívese.",
        "laura",
        200,
        "DIR",
        true,
        { protocolo: { numero: "1412/DCH/2026", fecha: fechaCorta(hace(200)) }, sentido: "hace_lugar" },
      ],
      ["pase", "Pase a Área Bonificaciones", "Firmada y protocolizada. Para la novedad a Liquidación.", "laura", 199, "DIR"],
      [
        "nota",
        "Novedad a Liquidación de Haberes",
        "Se comunica a Liquidación de Haberes la Resolución N.º 1412/DCH/2026, que dispone el alta de adicional por título terciario del/de la agente Ana Paz, legajo N.º 10234, a partir del período 07/2026.\n\nSe solicita su impacto en la liquidación de haberes y su registro en Civitas.\n\nPase para su conocimiento y efectos.",
        "sofia",
        190,
        "BONIF",
      ],
      ["nota", "Archivo del expediente", "Notificada la agente por medios electrónicos. Archívese.", "sofia", 189, "BONIF"],
    ],
    documentos: [
      { nombre: "analitico-ispt.pdf", requisito: "certificado_analitico", kb: 340, hace: 260 },
      { nombre: "diploma-ispt.pdf", requisito: "diploma", kb: 712, hace: 260 },
    ],
    novedades: [
      {
        id: "n-ana",
        movimiento: "alta",
        concepto: tipo("BONIF-TIT-TER").nombre,
        vigencia_desde: "2026-07-01",
        vigencia_hasta: null,
        estado: "cargada",
        created_at: hace(190),
        cargada_at: hace(140),
      },
    ],
  }),
  // Varias altas en un expediente (migración 001800): dos hijos/as y la familia numerosa, en una resolución; la
  // novedad propone una línea por cada uno.
  "demo-hijos": armar({
    id: "demo-hijos",
    numero: "CH-2026-000020",
    codigo: "ASIG-HIJO",
    asunto: "Asignación familiar por hijo/a",
    iniciador: "jorge",
    datos: {
      hijos: resumenHijos(HIJOS_DEMO),
      hijos_lista: guardarHijos(HIJOS_DEMO),
      familia_numerosa: "Sí",
      progenitor: "Toledo, Marina",
      cuil_progenitor: "27-33444555-6",
    },
    estado: "resuelto",
    resultado: "aprobado",
    prioridad: "normal",
    paso: 5,
    asignado: "sofia",
    creadoHace: 120,
    venceEn: 12,
    fojas: [
      [
        "presentacion",
        "Presentación: Asignación familiar por hijo/a",
        presentacion(
          [
            ["Hijos/as", HIJOS_DEMO.map((h) => `${h.nombre}, DNI ${h.dni}`).join("; ")],
            ["¿Pedís también la asignación por familia numerosa?", "Sí"],
            ["Apellido y nombre del otro progenitor", "Toledo, Marina"],
          ],
          "Asignación familiar por hijo/a",
        ),
        "jorge",
        120,
        null,
      ],
      ["documento", "Documentación acompañada", adjuntos([["actas-nacimiento.pdf", "Actas de nacimiento"], ["negativa-anses.pdf", "Negativa de ANSES"]]), "jorge", 120, null],
      ["pase", "Pase a Asesoría Legal", "Dos actas de nacimiento y negativa de ANSES. En Civitas: Liquida SÍ; con estos dos, tres hijos/as a cargo, ninguno mayor de 21. Pase para dictamen.", "sofia", 100, "BONIF"],
      ["dictamen", "Dictamen", "**III. CONCLUSIÓN**\nSe aconseja hacer lugar al pago de la asignación familiar por hijo/a y por familia numerosa.", "ines", 72, "DICT", true],
      ["pase", "Pase a Área Bonificaciones", "Con dictamen favorable.", "ines", 71, "DICT"],
      ["pase", "Pase a Dirección de Capital Humano", "Se eleva el proyecto de resolución.", "sofia", 50, "BONIF"],
      [
        "resolucion",
        "Resolución: asignación por hijo/a y por familia numerosa — Res. N.º 1441/DCH/2026",
        `RESOLUCIÓN N.º 1441/DCH/2026\n\n**LA DIRECTORA DE CAPITAL HUMANO**\n**R E S U E L V E:**\n\n**Artículo 1º:** Hacer lugar al pedido y otorgar el pago de la asignación familiar por hijo/a al agente Jorge Ruiz, afiliado N.º 08812, en relación a sus hijos/as ${HIJOS_DEMO.map((h) => `${h.nombre}, DNI ${h.dni}`).join(", y ")}, a partir de noviembre de 2026.\n\n**Artículo 2º:** Hacer lugar al pedido y otorgar el pago de la asignación familiar por familia numerosa al agente Jorge Ruiz, afiliado N.º 08812, a partir de noviembre de 2026.\n\n**Artículo 3º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.\n\n**Artículo 4º:** Notificar al agente por medio del sistema de expedientes electrónicos. Notificado, archívese.`,
        "laura",
        6,
        "DIR",
        true,
        { protocolo: { numero: "1441/DCH/2026", fecha: fechaCorta(hace(6)) }, sentido: "hace_lugar" },
      ],
      ["pase", "Pase a Área Bonificaciones", "Firmada y protocolizada. Para la novedad a Liquidación.", "laura", 5, "DIR"],
    ],
    documentos: [
      { nombre: "actas-nacimiento.pdf", requisito: "acta_nacimiento", kb: 512, hace: 120 },
      { nombre: "negativa-anses.pdf", requisito: "negativa_anses", kb: 140, hace: 120 },
    ],
  }),
  // Nacimiento y asignación por hijo/a en un expediente (caso real del relevamiento: Formulario 14 con "D F"):
  // mellizos, una resolución con los dos pagos y una novedad con un pago único y una línea mensual por cada uno.
  "demo-nacimiento": armar({
    id: "demo-nacimiento",
    numero: "CH-2026-000023",
    codigo: "ASIG-NACIMIENTO",
    asunto: "Asignación familiar por nacimiento (pago único)",
    iniciador: "carla",
    datos: {
      hijos: resumenHijos(MELLIZOS_DEMO),
      hijos_lista: guardarHijos(MELLIZOS_DEMO),
      asignacion_hijo: "Sí",
      familia_numerosa: "No",
      progenitor: "Ledesma, Hernán",
      cuil_progenitor: "20-31555777-3",
    },
    estado: "resuelto",
    resultado: "aprobado",
    prioridad: "normal",
    paso: 5,
    asignado: "sofia",
    creadoHace: 110,
    venceEn: 14,
    fojas: [
      [
        "presentacion",
        "Presentación: Asignación familiar por nacimiento (pago único)",
        presentacion(
          [
            ["Hijos/as", MELLIZOS_DEMO.map((h) => `${h.nombre}, DNI ${h.dni}`).join("; ")],
            ["¿Pedís también la asignación mensual por hijo/a?", "Sí"],
            ["¿Pedís también la asignación por familia numerosa?", "No"],
            ["Apellido y nombre del otro progenitor", "Ledesma, Hernán"],
          ],
          "Asignación familiar por nacimiento (pago único)",
        ),
        "carla",
        110,
        null,
      ],
      ["documento", "Documentación acompañada", adjuntos([["actas-nacimiento.pdf", "Actas de nacimiento"], ["negativa-anses.pdf", "Negativa de ANSES"]]), "carla", 110, null],
      ["pase", "Pase a Asesoría Legal", "Dos actas de nacimiento (mellizos) y negativa de ANSES. En Civitas: Liquida SÍ; los hijos/as no generan asignación. Pase para dictamen.", "sofia", 92, "BONIF"],
      ["dictamen", "Dictamen", "**III. CONCLUSIÓN**\nSe aconseja hacer lugar al pago único de la asignación familiar por nacimiento y al pago de la asignación familiar por hijo/a, respecto de sus hijos/as mellizos.", "ines", 70, "DICT", true],
      ["pase", "Pase a Área Bonificaciones", "Con dictamen favorable.", "ines", 69, "DICT"],
      ["pase", "Pase a Dirección de Capital Humano", "Se eleva el proyecto de resolución.", "sofia", 46, "BONIF"],
      [
        "resolucion",
        "Resolución: asignación por nacimiento y por hijo/a — Res. N.º 1452/DCH/2026",
        `RESOLUCIÓN N.º 1452/DCH/2026\n\n**LA DIRECTORA DE CAPITAL HUMANO**\n**R E S U E L V E:**\n\n**Artículo 1º:** Hacer lugar al pedido y otorgar el pago único de la asignación familiar por nacimiento a la agente Carla Gómez, afiliada N.º 09455, en relación a ${MELLIZOS_DEMO.map((h) => `${h.nombre}, DNI ${h.dni}`).join(", y ")}, a partir de noviembre de 2026.\n\n**Artículo 2º:** Hacer lugar al pedido y otorgar el pago mensual de la asignación familiar por hijo/a a la agente Carla Gómez, afiliada N.º 09455, en relación a ${MELLIZOS_DEMO.map((h) => `${h.nombre}, DNI ${h.dni}`).join(", y ")}, a partir de noviembre de 2026.\n\n**Artículo 3º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.\n\n**Artículo 4º:** Notificar a la agente por medio del sistema de expedientes electrónicos. Notificada, archívese.`,
        "laura",
        5,
        "DIR",
        true,
        { protocolo: { numero: "1452/DCH/2026", fecha: fechaCorta(hace(5)) }, sentido: "hace_lugar" },
      ],
      ["pase", "Pase a Área Bonificaciones", "Firmada y protocolizada. Para la novedad a Liquidación.", "laura", 4, "DIR"],
    ],
    documentos: [
      { nombre: "actas-nacimiento.pdf", requisito: "acta_nacimiento", kb: 498, hace: 110 },
      { nombre: "negativa-anses.pdf", requisito: "negativa_anses", kb: 133, hace: 110 },
    ],
  }),
  // Certificado de trabajo e ingresos (03/12/2026): Registro lo generó en su programa, adjuntó el PDF y lo emitió con la
  // firma autorizada de la Dirección; Ana descarga el certificado firmado y el PDF.
  "demo-certificado": armar({
    id: "demo-certificado",
    numero: "CH-2026-000021",
    codigo: "CERT-TRABAJO",
    asunto: "Certificado de trabajo e ingresos",
    iniciador: "ana",
    datos: { periodo: "10/2026", presentar_ante: PRESENTAR_ANTE_DEMO },
    estado: "archivado",
    resultado: "aprobado",
    prioridad: "normal",
    paso: 1,
    creadoHace: 26,
    venceEn: 22,
    fojas: [
      [
        "presentacion",
        "Presentación: Certificado de trabajo e ingresos",
        presentacion(
          [
            ["Período de los haberes", "10/2026"],
            ["¿Ante quién lo vas a presentar?", PRESENTAR_ANTE_DEMO],
          ],
          "Certificado de trabajo e ingresos",
        ),
        "ana",
        26,
        null,
      ],
      [
        "certificado",
        "Certificado de trabajo e ingresos N.º 1/CT/2026",
        textoCertificadoDemo(PERSONAS.ana, "1/CT/2026", fechaCorta(hace(2)), "10/2026", PRESENTAR_ANTE_DEMO),
        "laura",
        2,
        "REG",
        false,
        {
          firma: {
            tipo: "automatica",
            autorizacion_id: "demo",
            autorizada_at: AUTORIZACION_DEMO.desde,
            registro_id: "demo",
            aclaracion: AUTORIZACION_DEMO.aclaracion,
            cargo: AUTORIZACION_DEMO.cargo,
            visible: FIRMA_EJEMPLO,
            tinta: "#1e3a8a",
          },
          protocolo: { numero: "1/CT/2026", fecha: fechaCorta(hace(2)) },
          certificado: { emision: "registro", verificado_por: "p-rosa", archivo: PDF_INGRESOS_DEMO.nombre, sha256: PDF_INGRESOS_DEMO.sha256 },
        },
      ],
    ],
    documentos: [{ nombre: PDF_INGRESOS_DEMO.nombre, requisito: CLAVE_CERTIFICADO_INGRESOS, kb: 164, hace: 3 }],
  }),
  // El mismo pedido recién llegado a Registro, que tiene que generarlo y adjuntarlo.
  "demo-certificado-registro": armar({
    id: "demo-certificado-registro",
    numero: "CH-2026-000022",
    codigo: "CERT-TRABAJO",
    asunto: "Certificado de trabajo e ingresos",
    iniciador: "jorge",
    datos: { periodo: "11/2026" },
    estado: "iniciado",
    prioridad: "normal",
    paso: 1,
    asignado: "rosa",
    creadoHace: 3,
    venceEn: 45,
    fojas: [
      [
        "presentacion",
        "Presentación: Certificado de trabajo e ingresos",
        presentacion([["Período de los haberes", "11/2026"]], "Certificado de trabajo e ingresos"),
        "jorge",
        3,
        null,
      ],
    ],
    documentos: [],
  }),
  // Cambio de domicilio: un solo paso en Higiene y Seguridad, con el recorrido en el mapa; cierra sin resolución.
  "demo-domicilio": armar({
    id: "demo-domicilio",
    numero: "CH-2026-000017",
    codigo: "CAMBIO-DOMICILIO",
    asunto: "Cambio de domicilio",
    iniciador: "jorge",
    datos: {
      domicilio_nuevo: "Av. Sarmiento 1250, 3.º B",
      barrio_localidad: "Barrio Norte, San Miguel de Tucumán",
      desde: "2026-10-28",
      lugar_trabajo: "Dirección de Tránsito (sede central)",
      recorrido: resumenRecorrido(RECORRIDO_DEMO, CALLES_DEMO),
      recorrido_geo: guardarPuntos(RECORRIDO_DEMO),
      recorrido_calles: CALLES_DEMO,
    },
    estado: "iniciado",
    prioridad: "normal",
    paso: 1,
    asignado: "gabriel",
    creadoHace: 5,
    venceEn: 110,
    fojas: [
      [
        "presentacion",
        "Presentación: Cambio de domicilio",
        presentacion(
          [
            ["Nuevo domicilio", "Av. Sarmiento 1250, 3.º B"],
            ["Barrio y localidad", "Barrio Norte, San Miguel de Tucumán"],
            ["Desde cuándo vivís ahí", "28/10/2026"],
            ["Dirección de tu lugar de trabajo", "Dirección de Tránsito (sede central)"],
            ["Recorrido de tu casa al trabajo", resumenRecorrido(RECORRIDO_DEMO, CALLES_DEMO)],
          ],
          "Cambio de domicilio",
        ),
        "jorge",
        5,
        null,
      ],
    ],
    documentos: [],
  }),
  // Rechazado ayer: la agente puede pedir la reconsideración (el plazo está abierto).
  "demo-rechazado": armar({
    id: "demo-rechazado",
    numero: "CH-2026-000018",
    codigo: "ASIG-CONYUGE",
    asunto: "Asignación familiar por cónyuge",
    iniciador: "ana",
    datos: { familiar: "Luna, Diego", dni_familiar: "31222444", fecha_matrimonio: "2026-08-22", conyuge_discapacidad: "No" },
    estado: "archivado",
    resultado: "rechazado",
    prioridad: "normal",
    paso: 5,
    creadoHace: 150,
    venceEn: -60,
    fojas: [
      ...FOJAS_RECHAZO_CONYUGE,
      ["nota", "Archivo del expediente", "Notificada la agente por medios electrónicos. Archívese.", "sofia", 24, "BONIF"],
    ],
    documentos: [{ nombre: "acta-matrimonio.pdf", requisito: "acta_matrimonio", kb: 288, hace: 150 }],
    reconsideracion: {
      plazo: {
        notificacion: FIRMA_RECHAZO.toISOString().slice(0, 10),
        ultimoDia: ULTIMO_DIA_RECONSIDERACION,
        // Hasta las 10 de Tucumán (13 UTC) del día hábil siguiente (migración 002200).
        limite: `${diaHabil(new Date(`${ULTIMO_DIA_RECONSIDERACION}T12:00:00`), 1)}T13:00:00.000Z`,
        vigente: true,
        recurso: null,
      },
    },
  }),
  // El mismo rechazo recién firmado, en el último paso de Bonificaciones: no hay novedad que registrar (04/12/2026).
  "demo-rechazado-cierre": armar({
    id: "demo-rechazado-cierre",
    numero: "CH-2026-000024",
    codigo: "ASIG-CONYUGE",
    asunto: "Asignación familiar por cónyuge",
    iniciador: "ana",
    datos: { familiar: "Luna, Diego", dni_familiar: "31222444", fecha_matrimonio: "2026-08-22", conyuge_discapacidad: "No" },
    estado: "resuelto",
    resultado: "rechazado",
    prioridad: "normal",
    paso: 5,
    asignado: "sofia",
    creadoHace: 150,
    venceEn: -60,
    fojas: FOJAS_RECHAZO_CONYUGE,
    documentos: [{ nombre: "acta-matrimonio.pdf", requisito: "acta_matrimonio", kb: 288, hace: 150 }],
  }),
  // Recurso de reconsideración en Asesoría Legal: expediente nuevo, vinculado al recurrido.
  "demo-recurso": armar({
    id: "demo-recurso",
    numero: "CH-2026-000019",
    codigo: "RECON-BONIF",
    asunto: "Reconsideración: Adicional por título universitario",
    iniciador: "jorge",
    origenId: "origen-demo-recurso",
    datos: {
      fundamentos: FUNDAMENTOS_DEMO,
      expediente_origen: "CH-2026-000011",
      resolucion_recurrida: "1437/DCH/2026",
      tramite_origen: "Adicional por título universitario",
    },
    estado: "iniciado",
    prioridad: "normal",
    paso: 1,
    asignado: "ines",
    creadoHace: 20,
    venceEn: 220,
    fojas: [
      [
        "presentacion",
        "Recurso de reconsideración",
        `**Asunto:** Reconsideración: Adicional por título universitario\n\nEl/la agente interpone recurso de reconsideración contra la Resolución N.º 1437/DCH/2026 del expediente CH-2026-000011 (Adicional por título universitario).\n\n**Fundamentos:**\n${FUNDAMENTOS_DEMO}`,
        "jorge",
        20,
        null,
      ],
      ["documento", "Documentación acompañada", adjuntos([["constancia-unt.pdf", "Documentación nueva"]]), "jorge", 20, null],
    ],
    documentos: [{ nombre: "constancia-unt.pdf", requisito: "documentacion_nueva", kb: 220, hace: 20 }],
    reconsideracion: {
      // El expediente recurrido no está en la vista previa: se muestra sin enlace.
      origen: {
        id: null,
        numero: "CH-2026-000011",
        tramite: "Adicional por título universitario",
        resolucion: { fojaId: null, numero: "1437/DCH/2026", sentido: "rechaza" },
      },
    },
  }),
}

/** Firma registrada de ejemplo (persona ficticia) para ver el flujo de firma con clave. */
export const FIRMA_DEMO = { aclaracion: "Laura Campos", cargo: "Directora de Capital Humano", visible: FIRMA_EJEMPLO, tinta: "#1e3a8a" }

/** Rol con el que conviene mirar cada expediente para ver su “próximo paso”. */
export const ROL_SUGERIDO: Record<string, RolDemo> = {
  "demo-titulo": "bonificaciones",
  "demo-dictamen": "dictamenes",
  "demo-proyecto": "bonificaciones",
  "demo-devuelto": "dictamenes",
  "demo-firma": "direccion",
  "demo-firma-2": "direccion",
  "demo-cierre": "bonificaciones",
  "demo-hijos": "bonificaciones",
  "demo-nacimiento": "bonificaciones",
  "demo-en-persona": "bonificaciones",
  "demo-urgente": "medicina",
  "demo-licencia": "licencias",
  "demo-observado": "mesa",
  "demo-resuelto": "mesa",
  "demo-haberes": "bonificaciones",
  "demo-domicilio": "higiene",
  "demo-certificado": "registro",
  "demo-certificado-registro": "registro",
  "demo-rechazado": "bonificaciones",
  "demo-rechazado-cierre": "bonificaciones",
  "demo-recurso": "dictamenes",
}

export const BANDEJA: FilaBandeja[] = Object.values(EXPEDIENTES)
  .filter((d) => ["iniciado", "en_tramite", "observado", "resuelto"].includes(d.expediente.estado))
  .map((d) => {
    const e = d.expediente
    const ini = Object.values(PERSONAS).find((p) => p.id === e.iniciador_id)!
    const asig = Object.values(PERSONAS).find((p) => p.id === e.asignado_a)
    return {
      id: e.id,
      numero: e.numero,
      asunto: e.asunto,
      estado: e.estado,
      prioridad: e.prioridad,
      prioridad_motivo: e.prioridad_motivo,
      prioridad_origen: e.prioridad_origen,
      vence_at: e.vence_at,
      created_at: e.created_at,
      reservado: e.reservado,
      asignado_a: e.asignado_a,
      area_actual_id: e.area_actual_id,
      tipo: { nombre: d.tipo.nombre, icono: d.tipo.icono },
      area: { nombre: d.area?.nombre ?? "" },
      iniciador: { nombre: ini.nombre, apellido: ini.apellido, legajo: ini.legajo },
      asignado: asig ? { nombre: asig.nombre, apellido: asig.apellido } : null,
      rectificadoAt: e.estado === "observado" ? null : rectificadoDesde(d.fojas.filter((f) => f.estado === "firmada")),
      enPersonaPendiente:
        Object.values(leerOpcionesDocumentacion(e.datos)).includes("presencial") && !recibidoEnPersona(d.pasos, e.controles_hechos),
      devuelto: (() => {
        const v = devolucionVigente(d.movimientos)
        return v ? { at: v.created_at, motivo: v.motivo } : null
      })(),
    }
  })
  .sort((a, b) => ({ urgente: 0, alta: 1, normal: 2, baja: 3 })[a.prioridad] - ({ urgente: 0, alta: 1, normal: 2, baja: 3 })[b.prioridad])

/** "Pasados por mi área": los que el área pasó y hoy están en otra oficina, con desde cuándo y cuándo los pasó. */
export function pasadosDemo(misAreas: string[]): FilaBandeja[] {
  return BANDEJA.flatMap((f) => {
    const d = EXPEDIENTES[f.id]
    if (!d || !f.area_actual_id || misAreas.includes(f.area_actual_id)) return []
    const pases = d.movimientos.filter((m) => m.desde_area_id && misAreas.includes(m.desde_area_id))
    if (pases.length === 0) return []
    const ultimo = (lista: typeof pases) => lista.reduce((a, m) => (m.created_at > a.created_at ? m : a)).created_at
    return [{ ...f, seguimiento: { enAreaDesde: ultimo(d.movimientos), pasadoAt: ultimo(pases) } }]
  })
}

export const TRAMITES_AGENTE: TramiteAgente[] = Object.values(EXPEDIENTES)
  .filter((d) => d.expediente.iniciador_id === PERSONAS.ana.id)
  .map((d) => ({
    id: d.expediente.id,
    numero: d.expediente.numero,
    asunto: d.expediente.asunto,
    estado: d.expediente.estado,
    resultado: d.expediente.resultado,
    instancia: d.expediente.instancia,
    paso_actual: d.expediente.paso_actual,
    updated_at: d.expediente.updated_at,
    created_at: d.expediente.created_at,
    tipo: { nombre: d.tipo.nombre, icono: d.tipo.icono },
    area: d.area ? { codigo: d.area.codigo, nombre: d.area.nombre } : null,
    pasos: d.pasos.map((p) => ({ orden: p.orden, nombre: p.nombre, accion: p.accion })),
  }))

// ---------------------------------------------------------------------
// Novedades de haberes (planilla para Civitas)
// ---------------------------------------------------------------------
function novedad(
  id: string,
  quien: Persona,
  cuil: string,
  codigo: string,
  movimiento: Movimiento,
  desde: string,
  detalle: Record<string, string>,
  [resolucion, fecha]: [string, string],
  expediente: string,
  estado: EstadoNovedad,
  registradaHace: number,
  cargada?: [number, string],
): FilaNovedad {
  const p = PERSONAS[quien]
  return {
    id,
    estado,
    movimiento,
    concepto: tipo(codigo).nombre,
    codigo,
    vigenciaDesde: desde,
    vigenciaHasta: null,
    detalle,
    observaciones: null,
    agente: `${p.nombre} ${p.apellido}`,
    legajo: p.legajo,
    cuil,
    expediente: { id: null, numero: expediente },
    resolucion: { numero: resolucion, fecha },
    registradaAt: hace(registradaHace),
    cargadaAt: cargada ? hace(cargada[0]) : null,
    referencia: cargada?.[1] ?? null,
  }
}

export const NOVEDADES_DEMO: FilaNovedad[] = [
  novedad("n-1", "jorge", "20-27444555-6", "BONIF-TIT-UNI", "alta", "2026-10-01", { "Tipo de título": "Universitario (incluye licenciaturas)", "Grado o pregrado": "De grado", Institución: "Universidad Nacional de Tucumán" }, ["1440/DCH/2026", "2026-10-16"], "CH-2026-000011", "pendiente", 52),
  novedad("n-2", "carla", "27-29888777-1", "ASIG-NACIMIENTO", "alta", "2026-09-01", { "Hijo/a": "Gómez, Tomás", DNI: "58.112.334", "Fecha de nacimiento": "14/09/2026" }, ["1436/DCH/2026", "2026-10-13"], "CH-2026-000010", "pendiente", 120),
  novedad("n-3", "lucia", "27-31222333-5", "BAJA-DIVORCIO", "baja", "2026-10-01", { Cónyuge: "Paredes, Hernán", DNI: "27.554.901" }, ["1438/DCH/2026", "2026-10-14"], "CH-2026-000012", "pendiente", 30),
  novedad("n-4", "martin", "20-30555666-8", "BONIF-TIT-TER", "alta", "2026-09-01", { "Tipo de título": "Terciario" }, ["1425/DCH/2026", "2026-09-30"], "CH-2026-000009", "cargada", 400, [330, "Lote Civitas 10/2026"]),
  novedad("n-5", "elena", "27-28999111-0", "ASIG-HIJO", "alta", "2026-09-01", { "Hijo/a": "Ríos, Martina", DNI: "55.321.876" }, ["1421/DCH/2026", "2026-09-24"], "CH-2026-000013", "cargada", 560, [500, "Lote Civitas 09/2026"]),
  {
    ...novedad("n-ana", "ana", "27-30111222-4", "BONIF-TIT-TER", "alta", "2026-07-01", { "Tipo de título": "Terciario" }, ["1412/DCH/2026", hace(200).slice(0, 10)], "CH-2026-000015", "cargada", 190, [140, "Lote Civitas 10/2026"]),
    expediente: { id: "demo-haberes", numero: "CH-2026-000015" },
  },
  novedad("n-6", "pablo", "20-33444222-7", "ASIG-PRENATAL", "alta", "2026-08-01", { "Fecha probable de parto": "03/12/2026" }, ["1409/DCH/2026", "2026-09-10"], "CH-2026-000014", "cargada", 880, [810, "Lote Civitas 09/2026"]),
]

// ---------------------------------------------------------------------
// Firma de resoluciones y registro
// ---------------------------------------------------------------------
const idPorNombre = (nombre: string) => Object.values(PERSONAS).find((p) => `${p.nombre} ${p.apellido}` === nombre)?.id ?? null

const sentidoDe = (datos: Json): "hace_lugar" | "rechaza" | null => {
  const s = leerDatos(datos).sentido
  return s === "hace_lugar" || s === "rechaza" ? s : null
}

/** Cola de firma de la Dirección: los expedientes de la demo que están en su paso de firma. */
export const COLA_FIRMA_DEMO: ItemFirma[] = Object.values(EXPEDIENTES)
  .filter((d) => ["en_tramite", "resuelto"].includes(d.expediente.estado) && d.pasos.find((p) => p.orden === d.expediente.paso_actual)?.accion === "firma")
  .map((d) => {
    const e = d.expediente
    const p = d.borradores.findLast((b) => b.tipo === "resolucion")
    return {
      id: e.id,
      numero: e.numero,
      asunto: e.asunto,
      prioridad: e.prioridad,
      reservado: e.reservado,
      vence_at: e.vence_at,
      llegoAt: d.movimientos.at(-1)?.created_at ?? e.created_at,
      firmada: e.estado === "resuelto",
      tipo: { nombre: d.tipo.nombre, icono: d.tipo.icono },
      agente: NOMBRES[e.iniciador_id],
      proyecto: p ? { titulo: p.titulo, sentido: sentidoDe(p.datos), conIA: p.generada_por_ia, incompleto: (p.contenido ?? "").includes("[COMPLETAR") } : null,
    }
  })
  .sort((a, b) => a.llegoAt.localeCompare(b.llegoAt))

/**
 * Registro de resoluciones de la demo: las firmadas en los expedientes de ejemplo, las que citan las
 * novedades de haberes y una rechazada, para ver los dos sentidos.
 */
export const RESOLUCIONES_DEMO: FilaResolucion[] = (() => {
  const propias: FilaResolucion[] = Object.values(EXPEDIENTES).flatMap((d) =>
    d.fojas
      .filter((f) => f.tipo === "resolucion" && f.firmada_at)
      .map((f) => {
        const sello = leerSello(f.datos)
        return {
          id: f.id,
          numero: leerProtocolo(f.datos)?.numero ?? f.titulo.match(/N\.º\s*(\S+)/)?.[1] ?? null,
          firmadaAt: f.firmada_at!,
          sentido: sentidoDe(f.datos) ?? "hace_lugar",
          olografa: sello?.tipo === "olografa",
          firmante: sello?.aclaracion ?? NOMBRES[f.firmada_por!] ?? null,
          agente: NOMBRES[d.expediente.iniciador_id],
          agenteId: d.expediente.iniciador_id,
          tramite: { nombre: d.tipo.nombre, icono: d.tipo.icono },
          expediente: { id: d.expediente.id, numero: d.expediente.numero, reservado: d.expediente.reservado },
        }
      }),
  )
  const vistas = new Set(propias.map((r) => r.numero))
  const deNovedades: FilaResolucion[] = NOVEDADES_DEMO.filter((n) => n.resolucion.numero && n.resolucion.fecha && !vistas.has(n.resolucion.numero)).map((n) => ({
    id: null,
    numero: n.resolucion.numero,
    firmadaAt: `${n.resolucion.fecha}T12:00:00-03:00`,
    sentido: "hace_lugar",
    olografa: true,
    firmante: "Laura Campos",
    agente: n.agente,
    agenteId: idPorNombre(n.agente),
    tramite: { nombre: n.concepto, icono: tipo(n.codigo).icono },
    expediente: { id: null, numero: n.expediente.numero, reservado: false },
  }))
  const rechazada: FilaResolucion = {
    id: null,
    numero: "1434/DCH/2026",
    firmadaAt: "2026-10-09T11:20:00-03:00",
    sentido: "rechaza",
    olografa: true,
    firmante: "Laura Campos",
    agente: "Martín Sosa",
    agenteId: PERSONAS.martin.id,
    tramite: { nombre: tipo("BONIF-TIT-UNI").nombre, icono: tipo("BONIF-TIT-UNI").icono },
    expediente: { id: null, numero: "CH-2026-000008", reservado: false },
  }
  return [...propias, ...deNovedades, rechazada]
})()

/**
 * Legajo digital de la demo: las resoluciones firmadas en sus expedientes de ejemplo, las que citan sus
 * novedades de haberes y la documentación de los expedientes archivados.
 */
export function legajoDemo(perfilId: string): EntradaLegajo[] {
  const propios = Object.values(EXPEDIENTES).filter((d) => d.expediente.iniciador_id === perfilId)
  const tramite = (d: ExpedienteCompleto) => ({ expedienteId: d.expediente.id, numero: d.expediente.numero, nombre: d.tipo.nombre })
  const resoluciones: EntradaLegajo[] = propios.flatMap((d) =>
    d.fojas
      .filter((f) => f.tipo === "resolucion" && f.firmada_at)
      .map((f) => ({
        id: `legajo-${f.id}`,
        titulo: f.titulo,
        fecha: f.firmada_at!,
        tramite: tramite(d),
        resolucion: { fojaId: f.id, numero: leerProtocolo(f.datos)?.numero ?? f.titulo.match(/N\.º\s*(\S+)/)?.[1] ?? null, sentido: sentidoDe(f.datos) ?? "hace_lugar" },
        documento: null,
      })),
  )
  const vistas = new Set(resoluciones.map((r) => r.resolucion?.numero))
  const deNovedades: EntradaLegajo[] = NOVEDADES_DEMO.filter(
    (n) => idPorNombre(n.agente) === perfilId && n.resolucion.numero && n.resolucion.fecha && !vistas.has(n.resolucion.numero),
  ).map((n) => ({
    id: `legajo-${n.id}`,
    titulo: `Resolución: ${n.concepto.toLowerCase()}`,
    fecha: `${n.resolucion.fecha}T12:00:00-03:00`,
    tramite: { expedienteId: null, numero: n.expediente.numero, nombre: n.concepto },
    resolucion: { fojaId: null, numero: n.resolucion.numero, sentido: "hace_lugar" },
    documento: null,
  }))
  const documentos: EntradaLegajo[] = propios
    .filter((d) => d.expediente.estado === "archivado")
    .flatMap((d) =>
      d.documentos.map((doc) => ({
        id: `legajo-${doc.id}`,
        titulo: doc.nombre_archivo,
        fecha: d.expediente.resuelto_at ?? doc.created_at,
        tramite: tramite(d),
        resolucion: null,
        documento: { id: doc.id, nombre: doc.nombre_archivo, bytes: doc.tamano_bytes },
      })),
    )
  return [...resoluciones, ...deNovedades, ...documentos].sort((a, b) => b.fecha.localeCompare(a.fecha))
}

/** Ficha de un agente de la demo; `conNovedades` si quien mira trabaja con las novedades de haberes. */
export function fichaDemo(perfilId: string, conNovedades: boolean): FichaAgente | null {
  const p = Object.values(PERSONAS).find((x) => x.id === perfilId)
  if (!p) return null
  const nombre = `${p.nombre} ${p.apellido}`
  const suyas = NOVEDADES_DEMO.filter((n) => n.agente === nombre)
  return {
    id: p.id,
    nombre,
    perfil: {
      legajo: p.legajo,
      cuil: CUIL_DEMO[p.id] ?? suyas[0]?.cuil ?? null,
      reparticion: p.reparticion,
      categoria: "18",
      email: p.email,
      telefono: null,
      civitas: CIVITAS_DEMO[p.id] ?? SIN_DATO_CIVITAS,
    },
    tramites: Object.values(EXPEDIENTES)
      .filter((d) => d.expediente.iniciador_id === perfilId)
      .map((d) => {
        const e = d.expediente
        return {
          id: e.id,
          numero: e.numero,
          asunto: e.asunto,
          estado: e.estado,
          resultado: e.resultado,
          reservado: e.reservado,
          created_at: e.created_at,
          resuelto_at: e.resuelto_at,
          tipo: { nombre: d.tipo.nombre, icono: d.tipo.icono },
          area: d.area?.nombre ?? null,
        }
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    legajo: legajoDemo(perfilId),
    novedades: conNovedades
      ? suyas.map((n) => ({ id: n.id, concepto: n.concepto, movimiento: n.movimiento, vigenciaDesde: n.vigenciaDesde, estado: n.estado, resolucion: n.resolucion.numero }))
      : null,
  }
}

/** Lo que consulta el asistente en la demo: los trámites de Ana y el catálogo real. */
export function asistenteDemo(enfocado: string | null): DatosAsistente {
  const propios = Object.values(EXPEDIENTES).filter((d) => d.expediente.iniciador_id === PERSONAS.ana.id)
  const foco = propios.some((d) => d.expediente.id === enfocado) ? enfocado : null
  return {
    nombre: "Ana",
    enfocado: foco,
    tramites: propios.map((d) => armarTramite(d, d.expediente.id === foco)),
    catalogo: TIPOS.map((t) => ({
      codigo: t.codigo,
      nombre: t.nombre,
      descripcion: t.descripcion,
      plazoDias: t.plazo_dias,
      requisitos: leerRequisitos(t.requisitos),
      normativa: t.normativa,
    })),
  }
}

export const PERFIL_AGENTE: PerfilVista = {
  nombre: "Ana",
  apellido: "Paz",
  email: "ana.paz@smt.gob.ar",
  telefono: null,
  cuil: "27-30111222-4",
  legajo: "10234",
  reparticion: "Secretaría de Obras Públicas",
  dependencia: "Secretaría de Obras Públicas",
  categoria: "18",
}

// ---------------------------------------------------------------------
// Métricas (inventadas para la presentación)
// ---------------------------------------------------------------------
export const RESUMEN: ResumenMetricas = {
  activos: 38,
  ingresados_hoy: 6,
  resueltos_30d: 112,
  vencidos: 2,
  urgentes: 7,
  promedio_dias: 1.9,
  linea_base_dias: 35,
  hojas_evitadas: 1284,
  borradores_ia: 96,
  borradores_ia_aceptados: 81,
}

/** Métricas de impacto del período; las cantidades crecen con los días elegidos. */
export function impactoDemo(dias: number): ImpactoMetricas {
  const enPeriodo = (n30: number) => Math.round((n30 * dias) / 30)
  return {
    resoluciones: enPeriodo(87),
    resoluciones_olografas: enPeriodo(87),
    novedades_registradas: enPeriodo(34),
    novedades_pendientes: NOVEDADES_DEMO.filter((n) => n.estado === "pendiente").length,
    novedades_cargadas: enPeriodo(31),
    novedades_demora_carga: 2.7,
    resolucion_a_civitas: 4.1,
    consultas_migue: enPeriodo(412),
    personas_migue: enPeriodo(188),
    consultas_migue_ok: enPeriodo(405),
    hojas_anio: 1284,
  }
}

const metrica = (codigo: string, promedio: number, resueltos: number, total: number): MetricaTipo => {
  const t = tipo(codigo)
  return { codigo, nombre: t.nombre, promedio, lineaBase: t.linea_base_dias, plazo: t.plazo_dias, resueltos, cerrados: resueltos, total }
}

export const POR_TIPO: MetricaTipo[] = [
  metrica("LIC-EXAMEN", 1.6, 64, 71),
  metrica("BONIF-TIT-SEC", 6.1, 14, 17),
  metrica("BONIF-TIT-UNI", 7.4, 9, 12),
  metrica("ASIG-HIJO-DISC", 2.4, 5, 6),
  metrica("ASIG-NACIMIENTO", 4.2, 11, 13),
  metrica("ASIG-MATRIMONIO", 3.8, 6, 7),
  metrica("LIC-ENFERMEDAD", 1.1, 11, 14),
]

export const CARGA: CargaPersona[] = [
  { perfil_id: "p-sofia", nombre: "Sofía Herrera", area: "Área Bonificaciones", asignados: 11, fojas_30d: 96 },
  { perfil_id: "p-pablo", nombre: "Pablo Díaz", area: "Sección Licencias", asignados: 9, fojas_30d: 74 },
  { perfil_id: "p-ines", nombre: "Inés Vidal", area: "Asesoría Legal", asignados: 6, fojas_30d: 22 },
  { perfil_id: "p-lucia", nombre: "Lucía Medina", area: "Mesa de Entradas", asignados: 4, fojas_30d: 61 },
  { perfil_id: "p-laura", nombre: "Laura Campos", area: "Dirección de Capital Humano", asignados: 2, fojas_30d: 69 },
]

export const ETAPAS: EtapaMetrica[] = [
  { area: "Asesoría Legal", estadias: 41, horas_promedio: 52.4, horas_maximo: 140.2 },
  { area: "Área Bonificaciones", estadias: 96, horas_promedio: 21.7, horas_maximo: 70.5 },
  { area: "Dirección de Capital Humano", estadias: 58, horas_promedio: 9.3, horas_maximo: 31 },
  { area: "Sección Licencias", estadias: 71, horas_promedio: 6.2, horas_maximo: 22.8 },
]

export function serieDemo(dias: number): DiaSerie[] {
  return Array.from({ length: dias }, (_, i) => {
    const fecha = new Date(ahora - (dias - 1 - i) * 86_400_000)
    const finde = fecha.getDay() === 0 || fecha.getDay() === 6
    const ola = Math.sin(i / 3) * 1.5
    const ingresados = finde ? Math.round(Math.abs(ola) * 0.4) : Math.max(1, Math.round(4 + ola + ((i * 7) % 3)))
    const resueltos = finde ? 0 : Math.max(0, Math.round(3.6 + Math.cos(i / 4) * 1.4 + ((i * 5) % 2)))
    return { dia: fecha.toISOString().slice(0, 10), ingresados, resueltos }
  })
}

/** Seguimiento (sugerencias 3.1 y 3.2): todos los expedientes de ejemplo, como los ve la Dirección. */
export const SEGUIMIENTO_DEMO: FilaSeguimiento[] = Object.values(EXPEDIENTES).map((d) => {
  const e = d.expediente
  const ini = Object.values(PERSONAS).find((p) => p.id === e.iniciador_id)
  return {
    id: e.id,
    numero: e.numero,
    asunto: e.asunto,
    estado: e.estado,
    resultado: e.resultado,
    reservado: e.reservado,
    prioridad: e.prioridad,
    created_at: e.created_at,
    cerrado_at: ["archivado", "rechazado"].includes(e.estado) ? e.updated_at : null,
    tipo: { codigo: d.tipo.codigo, nombre: d.tipo.nombre, plazo_dias: d.tipo.plazo_dias },
    area: d.area ? { id: d.area.id, nombre: d.area.nombre } : null,
    agente: ini ? `${ini.nombre} ${ini.apellido}` : "—",
  }
})
