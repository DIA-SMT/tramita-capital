// =====================================================================
// Catálogo base de Capital Humano (semilla de la base de datos)
//
// Relevamiento de Capital Humano del 16/11/2026 (29 trámites) y su informe de
// actualización para la Dirección de IA, circuito FINAL DIGITAL, con los
// modelos reales de dictamen, resolución e informe del área. Los códigos de
// `relevamiento` siguen el índice del 16/11 (001–029; el prenatal se separó en
// mujer 018 y varón 019, y la maternidad en postparto 025 y preparto 026).
// Lo que depende de una respuesta del área está marcado con "A validar con el
// área".
//
// Decisiones del área que rigen en todo el catálogo:
// - "Se elimina el formulario": los datos del agente salen del legajo de
//   Civitas. Acá salen del perfil; el formulario pide solo lo propio del pedido.
// - El primer paso ya no agrega foja de servicios ni situación de revista: la
//   Asesoría (o Medicina Laboral) las consulta en Civitas. Los modelos citan esa
//   consulta en lugar de una foja. Con API de Civitas aparecerían solas.
// - Requisito de Civitas para iniciar cualquier trámite: "Liquida SÍ" y sin
//   baja cargada ni en curso. Sin API se controla en el primer paso.
//
// 008 y 010 (certificados en término) y 021 (cambio de domicilio, Higiene y
// Seguridad, con el recorrido en un mapa) cierran sin resolución (migración
// 001600): su circuito no tiene firma y el área los cierra en el último paso.
// 022 (certificado de trabajo e ingresos) lo genera Registro con su programa, lo
// adjunta y sale con la firma autorizada de la Dirección. Sin cargar: 015 (hijo y familia
// numerosa) el área lo eliminó porque lo absorbe la asignación por hijo/a; 029
// (reducción horaria) "no tendrá versión digital por ahora" (depende de
// Fiscalía). La licencia por examen sigue provisoria: no vino en el relevamiento.
//
// La base de datos es la fuente de verdad en ejecución: este archivo solo
// genera supabase/seeds/01_catalogo.sql (npm run catalogo) y alimenta la
// vista previa de diseño. Cambiar un circuito en producción = editar la base.
// =====================================================================
import type { Enum } from "@/lib/database.types"
import type { CampoFormulario, Requisito } from "@/lib/dominio"

export type AreaSemilla = { codigo: string; nombre: string; descripcion: string }

export type PasoSemilla = {
  nombre: string
  area: string
  accion: Enum<"accion_paso">
  plazo_horas: number
  controles?: string[]
  revisa?: string[]
  genera?: string[]
  permite_subsanacion?: boolean
  destino_final?: string
  instrucciones?: string
}

export type PlantillaSemilla = { tipo: Enum<"tipo_actuacion">; nombre: string; cuerpo: string; instrucciones: string }

export type TramiteSemilla = {
  codigo: string
  relevamiento: string | null
  nombre: string
  descripcion: string
  categoria: string
  icono: string
  normativa: string
  plazo_dias: number
  linea_base_dias: number | null
  prioridad_base: Enum<"prioridad_expediente">
  reservado: boolean
  pasos_actuales: number | null
  oficina: string | null
  requisitos: Requisito[]
  formulario: CampoFormulario[]
  documentacion_final: string[]
  pasos: PasoSemilla[]
  plantillas: PlantillaSemilla[]
  /** Trámite de recurso: no se inicia desde el catálogo, solo desde un trámite resuelto (migración 001700). */
  es_recurso?: boolean
  /** Código del trámite de recurso de reconsideración que usa este trámite; null si no la admite. */
  reconsideracion?: string | null
  /** Altas de otros trámites que se pueden pedir y registrar en el mismo expediente (migración 001800). */
  altas_adicionales?: string[]
  /** El sistema emite el documento con una firma autorizada, sin pasar por nadie si el dato de Civitas alcanza (migración 001900). */
  emision_automatica?: boolean
  /** Clave del documento que el certificado firma: el área lo adjunta antes de emitir (migración 002300). */
  emision_adjunto?: string
  /** Solo para agentes de ese sexo según Civitas (`perfiles.sexo`); a quien no tiene el dato se le ofrece igual (migración 002100). */
  solo_sexo?: "F" | "M"
}

// ---------------------------------------------------------------------
// Áreas
// ---------------------------------------------------------------------
export const AREAS_SEMILLA: AreaSemilla[] = [
  { codigo: "MESA", nombre: "Mesa de Entradas", descripcion: "Recepción y notificaciones. En el circuito digital de Bonificaciones no interviene." },
  {
    codigo: "BONIF",
    nombre: "Área Bonificaciones",
    descripcion: "Adicionales por título, asignaciones familiares y escolaridad: control, proyectos de resolución y novedades a Liquidación",
  },
  { codigo: "LIC", nombre: "Sección Licencias", descripcion: "Control de días disponibles de la licencia por examen (provisorio)" },
  { codigo: "MEDLAB", nombre: "Departamento de Medicina Laboral", descripcion: "Licencias médicas y por maternidad, entrevistas e informes médicos" },
  // "Asesoría Legal" en circuitos, dictámenes y resoluciones; nunca "Asesoría Letrada" (respuesta del área del 26/11/2026).
  { codigo: "DICT", nombre: "Asesoría Legal", descripcion: "Dictámenes jurídicos de la Dirección de Capital Humano" },
  { codigo: "DESP", nombre: "Despacho", descripcion: "Proyectos de resolución de la licencia por examen (provisorio)" },
  { codigo: "DIR", nombre: "Dirección de Capital Humano", descripcion: "Control y firma de resoluciones" },
  { codigo: "LIQ", nombre: "Liquidación de Haberes", descripcion: "Impacto de las novedades en la liquidación" },
  {
    codigo: "HYS",
    nombre: "Departamento de Higiene y Seguridad",
    descripcion: "Control del recorrido entre el domicilio y el lugar de trabajo (cobertura de accidentes in itinere)",
  },
  {
    codigo: "REG",
    nombre: "Departamento de Registro",
    descripcion: "Certificados de trabajo y datos de Civitas del personal («Liquida SÍ», ingreso, situación de revista y sexo)",
  },
  // Sugerencia 3.2 de Capital Humano (28/12/2026): el rol revisor consulta y sigue los expedientes como la Dirección, y
  // saca informes, pero no firma ni modifica. Es un área sin pasos en ningún circuito: como todas las RPC del expediente
  // piden ser del área que lo tiene, no puede tomar, pasar, observar ni redactar. Con `ve_reservados` ve los reservados.
  { codigo: "REV", nombre: "Revisión", descripcion: "Consulta y seguimiento de todos los expedientes e informes, sin firmar ni modificar" },
]

/**
 * Áreas que no pertenecen a Capital Humano y se quitan de la base si no tienen uso.
 * Fiscalía Municipal y Secretaría de Gobierno son organismos externos: cuando se modele
 * la segunda reconsideración, intervendrán como remisión a otro organismo, no como áreas.
 */
export const AREAS_RETIRADAS = ["FISC", "SGOB"]

/**
 * Líneas de base del tablero (respuesta del área del 26/11/2026, Informe de Manejo de Expedientes DCH 2024): permanencia
 * promedio en Capital Humano, en días hábiles, desde el ingreso hasta la salida o el archivo. El informe no discrimina
 * subtipos: cada trámite toma la de su categoría. El tablero mide igual (días hábiles hasta el cierre, migración 002100).
 * Sin dato: certificado de trabajo y reconsideraciones. Reducción horaria (58) no está en el catálogo.
 */
const LINEA_BASE = {
  /** Todos los trámites del Área Bonificaciones. */
  bonificaciones: 68,
  cambioDomicilio: 87,
  accidente: 29,
  /**
   * Licencias médicas y por maternidad: el área propuso la de "Notas médicas" (53) y pidió confirmarla frente a la de
   * "Licencias" (67). Se toma la más baja, que no agranda la mejora.
   */
  notasMedicas: 53,
} as const

// Recursos de reconsideración (migración 001700; los trámites de recurso, al final del archivo). Según el relevamiento del 16/11:
// - Primera: siempre que el/la agente no esté de acuerdo con lo resuelto, dentro de 8 días hábiles
//   (con el plazo extraordinario del art. 25 de la OPA, se admite incluso en las 2 primeras horas del
//   día hábil siguiente), con una nota de reconsideración y documentación nueva opcional. Circuito:
//   Asesoría Legal (plazo y fondo, nuevo dictamen) → Bonificaciones (resolución) → Dirección (firma)
//   → Bonificaciones (novedad si se admite y carga en Civitas).
// - Segunda (jerárquica): se habilita si se rechaza la primera, con una nota de segunda
//   reconsideración. Sigue en papel porque el expediente sale impreso de la repartición: Asesoría
//   Legal (informe) → Fiscalía Municipal (dictamen) → Secretaría de Gobierno (resolución).
// No la admiten: baja por interrupción de estudios y certificados en término. A validar con el área:
// el inicio de clases fuera de término dice que no la admite, pero su circuito la incluye.

// ---------------------------------------------------------------------
// Bloques comunes del circuito FINAL DIGITAL
// ---------------------------------------------------------------------
const FORMULARIO = "Formulario"
const DICTAMEN = "Dictamen"
const RESOLUCION = "Resolución"
const FIRMADA = "Resolución firmada"
const NOVEDAD = "Novedad a Liquidación de Haberes"
const INFORME_MEDLAB = "Informe de Medicina Laboral"

// Condiciones de Civitas. El relevamiento las pone como requisito para poder iniciar; sin API de
// Civitas no se pueden comprobar al iniciar, así que las controla el área en el primer paso.
/** Requisito de todos los trámites del relevamiento del 16/11 ("no es posible iniciar el trámite, el agente no se encuentra activo"). */
const CIVITAS_ACTIVO = "Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso"
/** Ya no se adjuntan: el relevamiento pide que la Asesoría vea estos datos de Civitas sin que nadie los agregue. */
const CERTIFICADO_INGRESOS = "Certificado de ingresos"
const CIVITAS_DATOS = "Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)"
const CIVITAS_ALTA = "Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud"
const CIVITAS_BAJA = "Verificar en Civitas que la asignación esté vigente y desde cuándo se liquida"
const CIVITAS_HIJO_PERCIBE = "Verificar en Civitas que el hijo/a esté registrado/a y que el/la agente perciba la asignación por hijo/a por él/ella (requisito excluyente)"
const civitasNoPercibe = (quien: string) =>
  `Verificar en Civitas que ${quien} no esté declarado/a en el grupo familiar o, si lo está, que figure en el ítem Asignación con código A (a cargo) o N (no genera asignación); si ya genera asignación, no corresponde el trámite`
const civitasDeclarado = (quien: string) => `Verificar en Civitas que ${quien} esté declarado/a en el grupo familiar`
const CIERRE = "Notificación electrónica al agente, incorporación al legajo digital y archivo"

const dictamen = (revisa: string[], foco: string): PasoSemilla => ({
  nombre: "Dictamen",
  area: "DICT",
  accion: "dictamen",
  plazo_horas: 48,
  controles: ["Controlar la documentación", CIVITAS_DATOS, foco],
  revisa,
  genera: [DICTAMEN],
})

const proyecto = (revisa: string[]): PasoSemilla => ({
  nombre: "Proyecto de resolución",
  area: "BONIF",
  accion: "resolucion",
  plazo_horas: 24,
  controles: ["Revisar el dictamen", "Preparar el proyecto de resolución en el sentido del dictamen"],
  revisa,
  genera: [RESOLUCION],
})

const firma = (revisa: string[]): PasoSemilla => ({
  nombre: "Control y firma de la resolución",
  area: "DIR",
  accion: "firma",
  plazo_horas: 24,
  controles: ["Controlar el proyecto y la documentación", "Firmar la resolución (el número y la fecha se asignan al firmar)"],
  revisa,
  genera: [FIRMADA],
  permite_subsanacion: false,
})

const novedad = (extra: string[] = []): PasoSemilla => ({
  nombre: "Novedad a Liquidación y cierre",
  area: "BONIF",
  accion: "liquidacion",
  plazo_horas: 24,
  controles: ["Informar la novedad a Liquidación de Haberes", "Registrar la novedad en Civitas", ...extra],
  revisa: [FIRMADA],
  genera: [NOVEDAD],
  permite_subsanacion: false,
  destino_final: CIERRE,
})

/** Cierre de la escolaridad admitida: se carga en el sistema de escolaridad (externo) y en la foja; no es novedad de haberes. */
const cierreEscolaridad: PasoSemilla = {
  nombre: "Carga en el sistema de escolaridad y cierre",
  area: "BONIF",
  accion: "notificacion",
  plazo_horas: 24,
  controles: ["Cargar el certificado admitido en el sistema de escolaridad", "Registrar la escolaridad en la foja de servicios"],
  revisa: [FIRMADA],
  genera: [],
  permite_subsanacion: false,
  destino_final: CIERRE,
}

/** Circuito estándar de 5 pasos: control → dictamen → proyecto → firma → novedad (u otro cierre). */
function circuitoEstandar(op: { control: PasoSemilla; aportados: string[]; focoDictamen: string; extraNovedad?: string[]; cierre?: PasoSemilla }): PasoSemilla[] {
  const generados = op.control.genera ?? []
  const base = [...op.aportados, ...generados]
  return [
    op.control,
    dictamen(base, op.focoDictamen),
    proyecto([DICTAMEN, ...base]),
    firma([RESOLUCION, DICTAMEN, ...op.aportados]),
    op.cierre ?? novedad(op.extraNovedad),
  ]
}

/**
 * Primer paso de Bonificaciones: controla y verifica. Ya no agrega foja de servicios ni situación de
 * revista (las consulta la Asesoría en Civitas); lo controlado queda en la providencia del pase.
 */
const control = (nombre: string, controles: string[], revisa: string[], genera: string[] = []): PasoSemilla => ({
  nombre,
  area: "BONIF",
  accion: "analisis",
  plazo_horas: 48,
  controles: [...controles, CIVITAS_ACTIVO],
  revisa,
  genera,
})

// Pago único (matrimonio y nacimiento): la novedad se registra con un solo período (el sistema lo hace solo: ver
// `pagoUnico` en src/lib/novedades.ts).
const PAGO_UNICO = "Es pago único: la novedad se registra para un solo período, el mes desde el que rige"

// ---------------------------------------------------------------------
// Datos comunes de formularios
// ---------------------------------------------------------------------
const campo = (clave: string, etiqueta: string, tipo: CampoFormulario["tipo"], extra: Partial<CampoFormulario> = {}): CampoFormulario => ({
  clave,
  etiqueta,
  tipo,
  obligatorio: true,
  ...extra,
})
const req = (clave: string, nombre: string, descripcion?: string, obligatorio = true): Requisito => ({ clave, nombre, descripcion, obligatorio })

const CAMPOS_FAMILIAR = [campo("familiar", "Apellido y nombre del familiar", "texto"), campo("dni_familiar", "DNI del familiar", "texto")]
const CAMPOS_HIJO = [
  campo("familiar", "Apellido y nombre del hijo/a", "texto"),
  campo("dni_familiar", "DNI del hijo/a", "texto"),
  campo("fecha_nacimiento", "Fecha de nacimiento del hijo/a", "fecha"),
]
// Uno o más hijos/as en el mismo expediente (migración 001800): el relevamiento pide que, si se presenta por más de un
// hijo/a, vaya todo en la misma resolución y el mismo expediente. La novedad de haberes lleva una línea por hijo/a.
const campoHijos = (ayuda: string) => campo("hijos", "Hijos/as", "hijos", { ayuda })
// Cada requisito admite varios archivos (sugerencia 4.1, 28/12/2026): una acta por hijo/a.
const ACTAS_EN_UN_ARCHIVO = "Una por cada hijo/a del pedido: podés subir un archivo por acta"
// Sugerencias 4.2 y 4.3 de Capital Humano (28/12/2026), para la asignación por hijo/a. A validar con el área: que valgan
// también en el nacimiento, el hijo/a con discapacidad y la familia numerosa, que piden los mismos documentos.
// 4.2: quien no tiene el acta digital presenta en persona la copia autenticada por el Registro Civil. El trámite se
// inicia igual y el primer control (CONTROL_ACTA_EN_PERSONA) no deja pasar hasta que la oficina la recibe.
const ACTA_EN_PERSONA = "No tengo el acta digital: presento en persona la copia autenticada por el Registro Civil"
const actaNacimiento = (descripcion?: string): Requisito => ({ ...req("acta_nacimiento", "Acta de nacimiento del hijo/a", descripcion), presencial: ACTA_EN_PERSONA })
const CONTROL_ACTA_EN_PERSONA =
  "Si el agente presenta en persona la copia del acta autenticada por el Registro Civil: recibirla, controlarla y dejar constancia en el expediente"
// 4.3: en lugar de la negativa de ANSES del otro progenitor, el recibo de sueldo y la constancia de su empleador de que no
// percibe la asignación, los dos.
const negativaAnses = (descripcion?: string): Requisito => ({
  ...req("negativa_anses", "Negativa de ANSES de la madre o del padre", descripcion),
  alternativa: {
    opcion: "No tengo la negativa de ANSES: presento el recibo de sueldo del otro progenitor y la constancia de su empleador",
    requisitos: [
      req("recibo_sueldo_progenitor", "Recibo de sueldo del otro progenitor", "El último que cobró, completo"),
      req("constancia_empleador_progenitor", "Constancia del empleador del otro progenitor", "Que no percibe asignaciones familiares por el/la mismo/a hijo/a"),
    ],
  },
})
const CONTROL_NEGATIVA =
  "Controlar la negativa de ANSES del otro progenitor o, en su lugar, su recibo de sueldo y la constancia de su empleador de que no percibe la asignación"
const INSTRUCCIONES_DOCUMENTACION_AGENTE =
  'Mirá en <documentacion> cómo presentó el/la agente cada documento. Si en lugar de la negativa de ANSES presentó el recibo de sueldo del otro progenitor y la constancia de su empleador, citá esos dos documentos donde el modelo cita la certificación negativa ("recibo de sueldo de {{progenitor}} y constancia de su empleador, donde consta que no percibe asignaciones familiares"), con su foja. Si el acta de nacimiento se presentó en persona, citá la "copia del acta de nacimiento autenticada por el Registro de Estado Civil y Capacidad de las Personas, presentada en Capital Humano" y la foja del pase que deja constancia de la recepción ([COMPLETAR: fs.] si no surge).'
// En los modelos, {{hijos}} es la lista que sale de ese campo.
const INSTRUCCIONES_HIJOS =
  'Los hijos/as salen del campo "Hijos/as" del formulario. {{hijos}}: cada uno como "[apellido y nombre], DNI [dni], nacido/a el [fecha]", separados por punto y coma y con "y" antes del último. Si son varios, pasá a plural las frases que los nombran ("las actas de nacimiento ... correspondientes a", "sus hijos/as").'
const CAMPOS_CONYUGE = CAMPOS_FAMILIAR.map((c) => ({ ...c, etiqueta: c.etiqueta.replace("del familiar", "del/de la cónyuge") }))
// El dictamen cita la negativa de ANSES del otro progenitor con su nombre y CUIL.
const CAMPOS_PROGENITOR = [
  campo("progenitor", "Apellido y nombre del otro progenitor", "texto", { obligatorio: false, ayuda: "El de la negativa de ANSES" }),
  campo("cuil_progenitor", "CUIL del otro progenitor", "texto", { obligatorio: false }),
]
const OBSERVACIONES = campo("observaciones", "Observaciones", "texto_largo", { obligatorio: false })

// ---------------------------------------------------------------------
// Modelos de dictamen y resolución (anonimizados y adaptados al expediente digital)
// Los artículos de registro y notificación reemplazan la protocolización
// manual y la notificación a través de la repartición: validar con el área.
// ---------------------------------------------------------------------
const encabezadoResolucion = (oficina: string) => `RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · ${oficina}
San Miguel de Tucumán, {{fecha_resolucion}}`
const ENCABEZADO = encabezadoResolucion("Área Bonificaciones")

const ART_REGISTRO = "Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano."
const ART_NOTIFICACION = "Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese."

// Los modelos de título nombran la categoría del agente; los de asignaciones y bajas, no.
const VISTO_AGENTE = "el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}"
const VISTO_AGENTE_CATEGORIA = "el/la agente {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}"

// Así nombran a la Asesoría los modelos de resolución: "Asesoría Legal", como sus dictámenes (respuesta del área del 26/11/2026).
const ASESORIA = "Asesoría Legal de la Dirección de Capital Humano"

// Foja de servicios y situación de revista ya no se agregan al expediente: se citan como consulta a Civitas.
const CONSULTA_CIVITAS = "Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;"

const INSTRUCCIONES_COMUNES = [
  "Las referencias \"a fs.\" tomalas de la numeración de fojas del expediente.",
  "Si el sentido indicado es NO hacer lugar, el Artículo 1º dice \"No hacer lugar al pedido...\" con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto.",
  "Concordá el género (el/la agente) con los datos del agente.",
].join(" ")

const INSTRUCCIONES_DICTAMEN = [
  "El dictamen no lleva número. {{fecha}} es la fecha de hoy.",
  "Las referencias \"A fs.\" tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]).",
  "Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta.",
  "Concordá el género (el/la agente) con los datos del agente.",
].join(" ")

const encabezadoDictamen = (asunto: string) => `Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: ${asunto}

A la Dirección de Capital Humano
S/D

**DICTAMEN**`

// --- Adicional por título ---------------------------------------------
type NivelTitulo = "Secundario" | "Terciario" | "Universitario"

/**
 * «Tipo de título» (respuesta del área del 17/12/2026): reemplaza a «Título obtenido» en el formulario. Cada tipo tiene
 * sus requisitos, su porcentaje y sus modelos, así que la opción define qué trámite se inicia.
 */
const TIPO_DE_TITULO = campo("nivel_titulo", "Tipo de título", "seleccion", {
  opciones: ["Secundario", "Terciario", "Universitario (incluye licenciaturas)"],
  tramites: {
    Secundario: "BONIF-TIT-SEC",
    Terciario: "BONIF-TIT-TER",
    "Universitario (incluye licenciaturas)": "BONIF-TIT-UNI",
  },
  ayuda: "Define qué documentación te pedimos",
})

// El nombre del título («Perito Mercantil») ya no lo escribe el agente, pero los modelos del área lo citan: se completa
// una vez, en el dictamen, con el diploma a la vista; la resolución lo toma de ahí.
const INSTRUCCIONES_NOMBRE_TITULO =
  "{{titulo_obtenido}} es el nombre del título tal como figura en el diploma o en el certificado analítico (por ejemplo, «Perito Mercantil»). El formulario no lo pide: tomalo del dictamen o de otra foja del expediente que lo nombre; si no está, escribí [COMPLETAR: nombre del título según el diploma]. Nunca pongas en su lugar el tipo de título ni lo deduzcas del establecimiento."

/** Qué documento acredita el título, según el nivel (modelos del área). */
const DOCUMENTO_TITULO: Record<NivelTitulo, string> = {
  Secundario: "certificado analítico de estudios secundarios",
  Terciario: "certificado analítico y del diploma de estudios terciarios",
  Universitario: "diploma universitario",
}

function resolucionTitulo(nivel: NivelTitulo, porcentaje: string, conDuracion: boolean) {
  return `${ENCABEZADO}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual ${VISTO_AGENTE_CATEGORIA}, solicita el pago del adicional por Título ${nivel} de {{titulo_obtenido}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago del adicional por título efectuada por el/la agente;
Que a fs. {{fs}}, obra copia certificada del ${DOCUMENTO_TITULO[nivel]} a favor del/de la agente, expedido por {{institucion}};
Que a fs. {{fs}}, el Área Bonificaciones de esta Dirección deja constancia de la verificación de su autenticidad;
${CONSULTA_CIVITAS}
Que a fs. {{fs}}, obra dictamen de ${ASESORIA}, aconsejando hacer lugar al pago del adicional por Título ${nivel};

Por lo expuesto, y en virtud de lo establecido por los Decretos N.º 82/77, 23/81, 1320/01, 143/79, Art. 5º, y Ordenanza N.º 3537/04;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido de pago del adicional por título y otorgar al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, el pago del adicional por Título ${nivel} de {{titulo_obtenido}}${conDuracion ? ", con duración de {{duracion}} años" : ""}, con porcentaje del ${porcentaje} de la categoría de revista${conDuracion ? "{{minimo_categoria}}" : ""}, a partir de {{mes_anio_efecto}}, por los motivos expresados en los considerandos que anteceden.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`
}

function dictamenTitulo(nivel: NivelTitulo, porcentaje: string, conDuracion: boolean) {
  const n = nivel.toLowerCase()
  return `${encabezadoDictamen("PAGO ADICIONAL POR TÍTULO")}

Vienen a dictamen los presentes autos por medio de los cuales el/la agente {{agente}}, AF {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, solicita el pago del adicional por título ${n} de "{{titulo_obtenido}}", expedido por {{institucion}}.

Se acompaña la siguiente documentación:
A fs. {{fs}}, solicitud de pago del adicional por título.
A fs. {{fs}}, copia certificada del ${DOCUMENTO_TITULO[nivel]}.
A fs. {{fs}}, verificación del título realizada por {{verificador}}, en fecha {{fecha_verificacion}}.
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista con fecha de alta el {{fecha_alta}}, {{vinculo_laboral}}.

Las normas legales vigentes que regulan la materia de títulos y su pago, que resultan aplicables al caso son: Decreto N.º 82/77, Decreto N.º 1320/01, el Decreto N.º 143/79, artículo 5, y art. 1 de la Ordenanza N.º 3537/04.

El/la peticionante ha cumplido con los requisitos legales necesarios para acreditar título ${n}${conDuracion ? " de {{duracion}} años de duración" : ""}.

Por lo expuesto, sugiero DISPONER EL PAGO DEL ${porcentaje} en concepto de adicional por título ${n}, al/a la agente {{agente}}, AF {{legajo}}, dependiente de {{dependencia}}, a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.`
}

// --- Asignaciones familiares ------------------------------------------
// Modelos reales del área: dictamen y resolución del pago por nacimiento y por hijo/a.
// Las demás asignaciones siguen la misma estructura.
/** Las altas que se pueden pedir junto con la principal: la familia numerosa y, en el nacimiento, la asignación por hijo/a. */
type AltasJuntas = { porHijo?: boolean; familiaNumerosa?: boolean }
const marcadoresAltas = (op: AltasJuntas) => `${op.porHijo ? "{{y_por_hijo}}" : ""}${op.familiaNumerosa ? "{{y_familia_numerosa}}" : ""}`

/**
 * `familiaNumerosa`: la asignación por hijo/a deja pedir en el mismo expediente la de familia numerosa; el modelo lleva
 * un considerando y un artículo que la IA completa o borra según el formulario (ver INSTRUCCIONES_FAMILIA_NUMEROSA).
 * `porHijo`: el nacimiento deja pedir, en el mismo expediente y la misma resolución, la asignación mensual por hijo/a
 * (ver INSTRUCCIONES_POR_HIJO).
 */
function resolucionAlta(op: { asignacion: string; acredita: string[]; pagoUnico?: boolean } & AltasJuntas) {
  const pago = op.pagoUnico ? "pago único" : "pago"
  const altas = marcadoresAltas(op)
  return `${ENCABEZADO}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual ${VISTO_AGENTE}, solicita el pago de la asignación familiar ${op.asignacion}${altas}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación familiar ${op.asignacion};
${op.acredita.map((a) => `Que a fs. {{fs}}, obra ${a};`).join("\n")}
${CONSULTA_CIVITAS}${op.porHijo ? "\n{{considerando_por_hijo}}" : ""}${op.familiaNumerosa ? "\n{{considerando_familia_numerosa}}" : ""}
Que a fs. {{fs}}, obra dictamen de ${ASESORIA}, indicando que corresponde hacer lugar al pedido de ${pago} de la asignación familiar ${op.asignacion}{{en_relacion_a}}${altas}. Dicho pago debe efectuarse desde el mes de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el ${pago} de la asignación familiar ${op.asignacion} al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}{{en_relacion_a}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.
${op.porHijo ? "\n{{articulo_por_hijo}}\n" : ""}${op.familiaNumerosa ? "\n{{articulo_familia_numerosa}}\n" : ""}
**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`
}

function dictamenAsignacion(op: { asignacion: string; documentacion: string[]; analisis: string; pagoUnico?: boolean; articulos?: string; conclusion?: string } & AltasJuntas) {
  const fn = marcadoresAltas(op)
  return `${encabezadoDictamen("PAGO DE ASIGNACIÓN FAMILIAR")}

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, inicia expediente por pago de asignación familiar ${op.asignacion}${fn}.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de pago de asignación familiar;
${op.documentacion.map((d) => `A fs. {{fs}}, obra ${d};`).join("\n")}
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista en planta {{planta}}, con fecha de alta el {{fecha_alta}}, dependiente de {{dependencia}}.

La normativa vigente que regula el caso planteado es, a saber: ${op.articulos ?? "la Ordenanza N.º 546/75, artículos N.º 2, 6 y 8, y el Decreto Reglamentario N.º 584/75, artículos N.º 3, 5, 7 y 15"}, respecto del pago de asignación familiar ${op.asignacion}.

Análisis.-
Entrando a analizar los presentes autos bajo la normativa vigente, resulta que ${op.analisis}
${op.porHijo ? "\n{{analisis_por_hijo}}\n" : ""}${op.familiaNumerosa ? "\n{{analisis_familia_numerosa}}\n" : ""}
En consecuencia, de las presentes actuaciones surge que el/la agente acredita los requisitos establecidos por la normativa vigente a fin de poder acceder al pago de la asignación familiar ${op.asignacion}${fn}.

Por ello, y conforme a lo considerado, se aconseja HACER LUGAR al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, al ${op.pagoUnico ? "PAGO ÚNICO" : "PAGO"} DE LA ASIGNACIÓN FAMILIAR ${op.asignacion.toUpperCase()}{{en_relacion_a}}${fn}${op.conclusion ?? ""}. El mismo deberá efectuarse a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.`
}

const INSTRUCCIONES_ALTA = `${INSTRUCCIONES_COMUNES} El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa.`

// La familia numerosa pedida dentro de la asignación por hijo/a (campo "familia_numerosa" del formulario). Requisitos
// según el área: tercer hijo/a o más, ninguno de los tres mayor de 21 años y los mayores de 15 con escolaridad. Se
// liquida mensualmente sobre el hijo/a menor declarado/a, en un único concepto, hasta que el/la mayor de los tres cumpla
// 21 años o alguno/a se dé de baja (respuesta del área del 02/12/2026).
const SI_PIDE_FAMILIA_NUMEROSA = 'Si en el formulario pide también la asignación por familia numerosa ("Sí")'
const INSTRUCCIONES_FAMILIA_NUMEROSA_DICTAMEN = `${SI_PIDE_FAMILIA_NUMEROSA}: {{y_familia_numerosa}} es " y por familia numerosa" (en el párrafo que aconseja, en mayúsculas: " Y POR FAMILIA NUMEROSA"), y {{analisis_familia_numerosa}} es un párrafo que, con la consulta del grupo familiar en Civitas, analiza que se trata del tercer hijo/a o más, que ninguno de los tres pasa los 21 años y que los mayores de 15 perciben la asignación por escolaridad (si no surge del expediente, [REVISAR: grupo familiar en Civitas]). Si no la pide, {{y_familia_numerosa}} queda vacío y se borra el párrafo de {{analisis_familia_numerosa}}.`
const CONSIDERANDO_FAMILIA_NUMEROSA =
  "Que de la consulta del grupo familiar en el sistema Civitas surge que el/la agente tiene a su cargo tres o más hijos/as, ninguno de los tres mayor de 21 años, y que los mayores de 15 perciben la asignación por escolaridad;"
const articuloFamiliaNumerosa = (n: string) =>
  `**Artículo ${n}:** Hacer lugar al pedido y otorgar el pago mensual de la asignación familiar por familia numerosa al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, en un único concepto liquidado sobre su hijo/a menor declarado/a, [apellido y nombre], DNI [dni], a partir de {{mes_anio_efecto}} y hasta que el/la mayor de los/as tres hijos/as cumpla 21 años o alguno/a sea dado/a de baja, en atención a las razones invocadas en los considerandos que anteceden.`
const INSTRUCCIONES_FAMILIA_NUMEROSA_RESOLUCION = `${SI_PIDE_FAMILIA_NUMEROSA}: {{y_familia_numerosa}} es " y por familia numerosa"; {{considerando_familia_numerosa}} es "${CONSIDERANDO_FAMILIA_NUMEROSA}"; {{articulo_familia_numerosa}} es "${articuloFamiliaNumerosa("2º")}", y los artículos siguientes pasan a ser 3º y 4º. Si no la pide, {{y_familia_numerosa}} queda vacío y se borran las líneas de {{considerando_familia_numerosa}} y de {{articulo_familia_numerosa}}.`

// Nacimiento y asignación por hijo/a en el mismo expediente (caso real del relevamiento del 16/11: el Formulario 14
// marca "D F", nacimiento más hijo/a, con un solo expediente y una sola resolución). El campo "asignacion_hijo" del
// formulario dice si se pide también la asignación mensual; la novedad lleva, por cada hijo/a, una línea de pago único
// por nacimiento y otra mensual por hijo/a.
const SI_PIDE_POR_HIJO = 'Si en el formulario pide también la asignación mensual por hijo/a ("Sí")'
const CONSIDERANDO_POR_HIJO =
  "Que de la consulta del grupo familiar en el sistema Civitas surge que el/la agente no percibe la asignación familiar por hijo/a en relación a {{hijos}};"
const ARTICULO_POR_HIJO =
  "**Artículo 2º:** Hacer lugar al pedido y otorgar el pago mensual de la asignación familiar por hijo/a al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, en relación a {{hijos}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden."
const ENUMERACION_ALTAS =
  'Si pide también la familia numerosa, enumerá las asignaciones con comas y una sola "y" ("por nacimiento, por hijo/a y por familia numerosa").'
const INSTRUCCIONES_POR_HIJO_DICTAMEN = `${SI_PIDE_POR_HIJO}: {{y_por_hijo}} es " y por hijo/a" (en el párrafo que aconseja, en mayúsculas: " Y AL PAGO DE LA ASIGNACIÓN FAMILIAR POR HIJO/A"), y {{analisis_por_hijo}} es un párrafo que analiza que, con la misma acta de nacimiento (fs. {{fs}}), el/la agente acredita el vínculo con {{hijos}}, que de la consulta en Civitas no surge que perciba por él/ella la asignación por hijo/a (si no surge del expediente, [REVISAR: grupo familiar en Civitas]) y que su pago es mensual, desde el mes de la solicitud. Si no la pide ("No"), {{y_por_hijo}} queda vacío y se borra el párrafo de {{analisis_por_hijo}}. ${ENUMERACION_ALTAS}`
const INSTRUCCIONES_POR_HIJO_RESOLUCION = `${SI_PIDE_POR_HIJO}: {{y_por_hijo}} es " y por hijo/a"; {{considerando_por_hijo}} es "${CONSIDERANDO_POR_HIJO}"; {{articulo_por_hijo}} es "${ARTICULO_POR_HIJO}". Si no la pide ("No"), {{y_por_hijo}} queda vacío y se borran las líneas de {{considerando_por_hijo}} y de {{articulo_por_hijo}}. ${SI_PIDE_FAMILIA_NUMEROSA}: {{y_familia_numerosa}} es " y por familia numerosa"; {{considerando_familia_numerosa}} es "${CONSIDERANDO_FAMILIA_NUMEROSA}"; {{articulo_familia_numerosa}} es "${articuloFamiliaNumerosa("[N]º")}". Si no la pide, {{y_familia_numerosa}} queda vacío y se borran las líneas de {{considerando_familia_numerosa}} y de {{articulo_familia_numerosa}}. Numerá los artículos en orden y sin saltos: el 1º es el pago único por nacimiento; después, los que queden de la asignación por hijo/a y de la familia numerosa; al final, el registro y la notificación. ${ENUMERACION_ALTAS}`
// El dictamen modelo cita estos artículos para nacimiento y por hijo/a. El área (01/12/2026) no dio una equivalencia
// general: se determinan según cada concepto.
const ARTICULOS_A_CONFIRMAR =
  "Los artículos de la Ordenanza N.º 546/75 y del Decreto N.º 584/75 del modelo corresponden al pago por nacimiento y por hijo/a: para esta asignación escribí [COMPLETAR: artículos aplicables de la Ordenanza N.º 546/75 y del Decreto N.º 584/75]."
const NEGATIVA_ANSES = "certificación negativa de ANSES de {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}}, donde consta que no percibe asignaciones familiares"
const ANALISIS_NEGATIVA = "De la constancia de certificación negativa correspondiente a {{progenitor}} (fs. {{fs}}), surge que no registra liquidación de asignaciones familiares."

// --- Bajas de asignaciones --------------------------------------------
// Modelos del área (01/12/2026) para la baja por divorcio, por fallecimiento de hijo/a y por motivos particulares.
// `concepto` es lo que cesa ("la asignación familiar por cónyuge"); `relacion`, el familiar.
function resolucionBaja(
  concepto: string,
  acredita: string,
  conDictamen: boolean,
  relacion = " en relación a {{familiar}}, DNI {{dni_familiar}}",
  solicitud = "la solicitud de baja de la asignación familiar del/de la agente",
) {
  return `${ENCABEZADO}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual ${VISTO_AGENTE}, solicita el cese del pago de ${concepto}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra ${solicitud};
Que a fs. {{fs}}, obra ${acredita};
${CONSULTA_CIVITAS}${
    conDictamen
      ? `\nQue a fs. {{fs}}, obra dictamen de ${ASESORIA}, aconsejando hacer lugar al pedido de baja de ${concepto}${relacion}, a partir de {{mes_anio_cese}};`
      : ""
  }

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y disponer el cese del pago de ${concepto}${relacion}, y a partir de {{mes_anio_cese}}, al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, conforme a lo citado en los considerandos que anteceden.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`
}

// La baja de la asignación por hijo/a corta todo lo de ese hijo/a; la familia numerosa se analiza en cada caso
// (respuestas del área del 01/12/2026, Ordenanza N.º 546/75, arts. 10 y 14).
const INSTRUCCIONES_BAJA_HIJO =
  "{{asignaciones}} enumera lo que el/la agente percibe por ese hijo/a, según Civitas o el dictamen: la baja de la asignación por hijo/a corta todas las de ese hijo/a (la escolaridad es accesoria: Ordenanza N.º 546/75, art. 14). Por ejemplo, «hijo/a y escolaridad» o «hijo/a, hijo/a con discapacidad y escolaridad»; si no surge, «hijo/a [REVISAR: demás asignaciones por ese hijo/a]». La familia numerosa se liquida mientras haya tres hijos/as a cargo (hasta que el/la mayor cumpla 21 años o alguno/a se dé de baja): si el/la agente la percibe y con esta baja le quedan menos de tres, cesa también (sumala, «... y familia numerosa»); si le quedan tres o más, o no surge, marcá [REVISAR: familia numerosa] para que el área lo analice."
const CONTROL_BAJA_HIJO =
  "Verificar en Civitas qué percibe por ese hijo/a (asignación por hijo/a, con discapacidad, escolaridad) y si cobra familia numerosa: la baja corta todo lo de ese hijo/a, y la familia numerosa se analiza según los hijos/as que quedan a cargo"

// --- Certificados escolares presentados fuera de término ---------------
function resolucionEscolaridad(momento: "inicio" | "fin") {
  const palabra = momento === "inicio" ? "inicio" : "finalización"
  const sigla = momento === "inicio" ? "CIC" : "CFC"
  return `${ENCABEZADO}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, presenta en forma extemporánea el certificado escolar de ${palabra} de clases del ciclo lectivo {{ciclo_lectivo}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra el pedido del/de la agente, solicitando admitir ${sigla}/{{ciclo_lectivo}};
Que a fs. {{fs}}, obra certificado de ${palabra} de clases correspondiente al ciclo lectivo {{ciclo_lectivo}}, perteneciente a {{hijos}}, hijos/as del/de la agente;
Que se consultó en el sistema Civitas la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de ${ASESORIA}, indicando admitir la carga extemporánea del certificado de ${palabra} de clases {{ciclo_lectivo}}, presentado por el/la agente;

Por ello y en uso de las facultades conferidas en el Anexo III del Decreto N.º 2118/SG/04 y su ampliatorio Decreto N.º 2683/SEH/08;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y admitir el certificado escolar de ${palabra} de clases del ciclo lectivo {{ciclo_lectivo}}, presentado extemporáneamente por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, perteneciente a {{hijos}}, y liquidar a favor del/de la agente la asignación familiar por escolaridad {{nivel_escolaridad}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`
}

// ---------------------------------------------------------------------
// Normativa
// ---------------------------------------------------------------------
// Respuestas del área (30/11 y 01/12/2026): porcentajes del art. 1º de la Ordenanza N.º 3537/04, con un mínimo sobre la
// categoría 13; pueden pedirlo los agentes de planta permanente y los contratados.
const NORMATIVA_TITULO =
  "Ordenanza N.º 3537/04, art. 1º (porcentajes sobre la asignación de la categoría de revista), y Decretos N.º 82/77, 23/81, 204/91, 1320/01 y 143/79 (art. 5º), según el formulario y los modelos del Área Bonificaciones. Pueden pedirlo los agentes de planta permanente y los contratados."
const NORMATIVA_ASIGNACIONES =
  "Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario."
const NORMATIVA_ALTAS = `${NORMATIVA_ASIGNACIONES} En el pago por nacimiento y por hijo/a, el dictamen modelo cita la Ordenanza N.º 546/75, arts. 2º, 6º y 8º, y el Decreto Reglamentario N.º 584/75, arts. 3º, 5º, 7º y 15; el art. 6º de la Ordenanza exige una antigüedad y un plazo para solicitar la asignación. El Formulario 14 cita además la Ordenanza N.º 646/86, los Decretos N.º 302/90, 550/86 y 557/99, la Ley N.º 24.195 y el Dictamen de Fiscalía Municipal N.º 19963 (el área confirmó que se suman a la normativa). [COMPLETAR por Capital Humano: antigüedad mínima y plazo para solicitar].`
const NORMATIVA_ESCOLARIDAD =
  "Competencia: Anexo III del Decreto N.º 2118/SG/04 y su ampliatorio Decreto N.º 2683/SEH/08 (según los modelos de resolución del Área Bonificaciones). Régimen: Ordenanza N.º 546/75 (la escolaridad es accesoria de la asignación por hijo/a, art. 14) y Decreto Reglamentario N.º 584/SEH/75. Plazos: el certificado de inicio de clases se presenta en término hasta el 30 de abril inclusive y el de fin de clases hasta el 31 de diciembre inclusive; fuera de término, hasta dos años después del vencimiento. Cubre los niveles inicial, primario, secundario y superior, de los 3 a los 21 años, y se puede presentar por varios hijos/as en un mismo trámite. Fuera de término, el inicio de clases se liquida desde marzo del ciclo lectivo si el hijo/a ya estaba declarado/a con la asignación por hijo/a vigente, o desde el mes en que se declaró. Estos certificados no van al legajo. [COMPLETAR por Liquidación de Haberes: desde qué mes se liquida el certificado de fin de clases fuera de término y cómo se aplica el límite de edad]."

// ---------------------------------------------------------------------
// Trámites del Área Bonificaciones (relevamiento 16/11/2026)
// ---------------------------------------------------------------------
const titulo = (op: {
  codigo: string
  relevamiento: string
  nivel: NivelTitulo
  icono: string
  conAnalitico: boolean
  conDiploma: boolean
  porcentaje: string
  normativa: string
  instruccionesPorcentaje: string
  /** Control del primer paso sobre la duración o el tipo de título (define el porcentaje). */
  controlDuracion?: string
  camposExtra?: CampoFormulario[]
}): TramiteSemilla => {
  const aportados = [FORMULARIO, ...(op.conAnalitico ? ["Certificado analítico"] : []), ...(op.conDiploma ? ["Diploma autenticado"] : [])]
  const conDuracion = op.nivel !== "Secundario"
  const n = op.nivel.toLowerCase()
  return {
    codigo: op.codigo,
    relevamiento: op.relevamiento,
    nombre: `Adicional por título ${n}`,
    descripcion: `Pago del adicional salarial por título ${n}.`,
    categoria: "Bonificaciones por título",
    icono: op.icono,
    normativa: `${NORMATIVA_TITULO} ${op.normativa}`,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    requisitos: [
      ...(op.conAnalitico ? [req("certificado_analitico", "Certificado analítico", "Copia certificada")] : []),
      ...(op.conDiploma ? [req("diploma", "Diploma autenticado", "Copia certificada, anverso y reverso")] : []),
    ],
    // Formulario 17: el área lo elimina y los datos del agente salen del legajo de Civitas (acá, del perfil). Quedan
    // los del título, que Civitas no tiene. El domicilio y el lugar de trabajo también salen de Civitas (respuesta del 26/11).
    formulario: [
      TIPO_DE_TITULO,
      ...(conDuracion ? [campo("duracion", "Duración de la carrera (años)", "numero", { ayuda: "Según el plan de estudios" })] : []),
      ...(op.camposExtra ?? []),
      campo("institucion", "Establecimiento que lo expide", "texto"),
      campo("localidad_institucion", "Localidad del establecimiento", "texto"),
      campo("domicilio_institucion", "Domicilio del establecimiento", "texto", { obligatorio: false }),
      campo("mail_institucion", "Mail del establecimiento", "texto", { obligatorio: false, ayuda: "Sirve para pedir la verificación del título" }),
      campo("fecha_egreso", "Fecha de egreso", "fecha", { obligatorio: false }),
      OBSERVACIONES,
    ],
    // Al legajo: lo que adjuntó el agente y la resolución firmada (el informe de verificación ya no va).
    documentacion_final: [...(op.conAnalitico ? ["certificado_analitico"] : []), ...(op.conDiploma ? ["diploma"] : [])],
    pasos: circuitoEstandar({
      // La verificación queda en la providencia del pase ("se verifica o no se verifica la documentación").
      control: control(
        "Control de documentación y verificación del título",
        [
          "Controlar la documentación adjunta",
          op.nivel === "Universitario"
            ? "Verificar el título online en el Registro Público de Graduados Universitarios (SIU-CIN) o, si es extranjero, en el de convalidaciones; si es anterior a 2012 (el registro empieza ese año), pedir la verificación a la institución por correo electrónico o en forma presencial"
            : "Verificar la autenticidad del título",
          CIVITAS_ALTA,
          `Verificar en Civitas que el/la agente no esté cobrando ya el adicional por título ${n}`,
          ...(op.controlDuracion ? [op.controlDuracion] : []),
        ],
        aportados,
      ),
      aportados,
      focoDictamen: "Dictaminar sobre la procedencia del adicional por título",
    }),
    plantillas: [
      {
        tipo: "dictamen",
        nombre: `Dictamen sobre adicional por título ${n}`,
        cuerpo: dictamenTitulo(op.nivel, op.porcentaje, conDuracion),
        instrucciones: `${INSTRUCCIONES_DICTAMEN} El adicional rige a partir del mes de la solicitud (fecha del expediente). Si se acompaña un título de posgrado, no se paga: indicá que deberá registrarse en los antecedentes laborales del/de la agente y agregarse la copia al legajo. ${INSTRUCCIONES_NOMBRE_TITULO} ${op.instruccionesPorcentaje}`,
      },
      {
        tipo: "resolucion",
        nombre: `Resolución de adicional por título ${n}`,
        cuerpo: resolucionTitulo(op.nivel, op.porcentaje, conDuracion),
        instrucciones: `${INSTRUCCIONES_COMUNES} El adicional rige a partir del mes de la solicitud salvo que el dictamen diga otra cosa. ${INSTRUCCIONES_NOMBRE_TITULO} ${op.instruccionesPorcentaje}${conDuracion ? ` ${INSTRUCCIONES_MINIMO}` : ""}`,
      },
    ],
  }
}

// Certificados escolares dentro de término (008 y 010): un solo paso de Bonificaciones (control y carga en el sistema de
// escolaridad y en la foja), sin dictamen ni resolución. Cierran sin resolución (migración 001600): el área los cierra
// con la constancia de lo hecho. No admiten recurso de reconsideración. En término: inicio hasta el 30 de abril y fin
// hasta el 31 de diciembre; nada va al legajo (respuesta del área del 01/12/2026).
const certificadoEnTermino = (op: { codigo: string; relevamiento: string; momento: "inicio" | "fin" }): TramiteSemilla => {
  const clave = `certificado_${op.momento}_clases`
  const certificado = `Certificado escolar de ${op.momento} de clases`
  return {
    codigo: op.codigo,
    relevamiento: op.relevamiento,
    nombre: `Certificado de ${op.momento} de clases`,
    descripcion:
      op.momento === "inicio"
        ? "Presentación del certificado de inicio de clases en término (hasta el 30 de abril inclusive), para cobrar la asignación por escolaridad. Si ya pasó el plazo, iniciá el de fuera de término."
        : "Presentación del certificado de fin de clases en término (hasta el 31 de diciembre inclusive), para cobrar la asignación por escolaridad. Si ya pasó el plazo, iniciá el de fuera de término.",
    categoria: "Escolaridad",
    icono: "backpack",
    normativa: NORMATIVA_ESCOLARIDAD,
    plazo_dias: 5,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 3,
    oficina: "Área Bonificaciones",
    requisitos: [req(clave, certificado, "Formulario de concurrencia escolar del Portal del Empleado, con sello y firma del establecimiento")],
    formulario: [
      campo("ciclo_lectivo", "Ciclo lectivo", "numero"),
      campo("hijos", "Hijos/as que incluye el certificado", "texto_largo", {
        ayuda: "Solo los que te generan asignación por hijo/a. Para cada uno: apellido y nombre, DNI, curso o grado, e institución a la que asiste",
      }),
      OBSERVACIONES,
    ],
    documentacion_final: [],
    pasos: [
      {
        nombre: "Control y carga en el sistema de escolaridad",
        area: "BONIF",
        accion: "notificacion",
        plazo_horas: 48,
        controles: [
          "Controlar la documentación adjunta",
          "Controlar que el certificado corresponda al ciclo lectivo, esté en término (inicio: hasta el 30 de abril; fin: hasta el 31 de diciembre) y tenga sello y firma del establecimiento",
          CIVITAS_HIJO_PERCIBE,
          CIVITAS_ALTA,
          CIVITAS_ACTIVO,
          "Cargar el certificado en el sistema de escolaridad",
          "Registrar la escolaridad en la foja de servicios",
        ],
        revisa: [FORMULARIO, certificado],
        genera: [],
        destino_final: CIERRE,
      },
    ],
    plantillas: [],
  }
}

// Certificados escolares fuera de término (009 y 011): pasan por la Asesoría y terminan en resolución.
const certificadoFueraDeTermino = (op: { codigo: string; relevamiento: string; momento: "inicio" | "fin" }): TramiteSemilla => {
  const clave = `certificado_${op.momento}_clases`
  const certificado = `Certificado escolar de ${op.momento} de clases`
  const aportados = [FORMULARIO, certificado]
  return {
    codigo: op.codigo,
    relevamiento: op.relevamiento,
    nombre: `Certificado de ${op.momento} de clases fuera de término`,
    descripcion:
      op.momento === "inicio"
        ? "Presentación del certificado de inicio de clases después del 30 de abril, hasta dos años después, para cobrar la asignación por escolaridad."
        : "Presentación del certificado de fin de clases después del 31 de diciembre, hasta dos años después, para cobrar la asignación por escolaridad.",
    categoria: "Escolaridad",
    icono: "backpack",
    normativa: NORMATIVA_ESCOLARIDAD,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    requisitos: [req(clave, certificado, "Formulario de concurrencia escolar del Portal del Empleado, con sello y firma del establecimiento")],
    // La nota de pedido del papel pasa a ser el campo Motivo, como en la baja por motivos particulares. El relevamiento
    // pide elegir uno por uno los hijos/as por los que percibe asignación (con API de Civitas, de una lista), con su
    // curso o grado y la institución. Va un expediente por presentación, con todos los hijos/as (respuesta del 01/12/2026).
    formulario: [
      campo("ciclo_lectivo", "Ciclo lectivo", "numero"),
      campo("hijos", "Hijos/as que incluye el certificado", "texto_largo", {
        ayuda: "Solo los que te generan asignación por hijo/a. Para cada uno: apellido y nombre, DNI, curso o grado, e institución a la que asiste",
      }),
      campo("motivo", "Motivo de la presentación fuera de término", "texto_largo"),
      OBSERVACIONES,
    ],
    documentacion_final: [],
    pasos: circuitoEstandar({
      control: control(
        "Control de documentación",
        [
          "Controlar la documentación adjunta",
          "Controlar que el certificado corresponda al ciclo lectivo y tenga sello y firma del establecimiento",
          CIVITAS_HIJO_PERCIBE,
          "Controlar que se presente dentro de los 2 años del vencimiento (inicio: 30 de abril; fin: 31 de diciembre del ciclo lectivo)",
          "Controlar que cada hijo/a tenga entre 3 y 21 años y curse nivel inicial, primario, secundario o superior",
        ],
        aportados,
      ),
      aportados,
      focoDictamen: "Dictaminar sobre la admisión del certificado presentado fuera de término",
      cierre: cierreEscolaridad,
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: `Resolución de certificado de ${op.momento} de clases fuera de término`,
        cuerpo: resolucionEscolaridad(op.momento),
        instrucciones: `${INSTRUCCIONES_COMUNES} En {{hijos}} poné, para cada hijo/a, "[apellido y nombre], DNI [dni], nacido/a el [fecha], con asistencia a [grado o año] [nivel]", unidos con "y". {{nivel_escolaridad}} es el nivel: "inicial", "primaria", "media" o "superior" (si hay varios, unidos con comas y "y"). ${op.momento === "inicio" ? 'Al final del Artículo 1º agregá "a partir de [mes y año]": marzo del ciclo lectivo si el hijo/a ya estaba declarado/a con la asignación por hijo/a vigente, o el mes en que se declaró si fue después (según el dictamen o Civitas; si no surge, [REVISAR: desde qué mes se liquida]).' : 'Desde qué mes se liquida el fin de clases fuera de término está pendiente de Liquidación de Haberes: si el dictamen no lo indica, marcá [REVISAR: desde qué mes se liquida].'}`,
      },
    ],
  }
}

// 018 y 019 — Prenatal. La pide la agente embarazada (018) o el agente cuya cónyuge o conviviente está embarazada
// (019, nuevo en el relevamiento del 16/11). Mismo circuito: Bonificaciones → Medicina Laboral (documentación y
// entrevista) → Asesoría → Bonificaciones → Dirección → Bonificaciones. Al legajo: certificado, ecografía y resolución.
// Respuesta del área (02/12/2026): no hay mínimo de semanas; se presentan ecografía y certificado con FUM y FPP, y en los
// dos el médico cita a la persona gestante para el examen físico. Se liquida por mensualidades completas durante un
// máximo de nueve meses (Ord. N.º 546/75, art. 5º, y Dto. N.º 584/75, art. 4º; respuesta de Liquidación del 03/12/2026).
// El 018 "no debe aparecer a los hombres": se ofrece según el sexo
// que Civitas tiene cargado (perfiles.sexo, migración 002100); el 019 no, porque la cónyuge o conviviente puede ser mujer.
const FPP = "Certificado médico con fecha de última menstruación (FUM) y fecha probable de parto (FPP)"
const PRENATAL_MESES =
  'Al final del Artículo 1º, después de la fecha, agregá ", por mensualidades completas y durante un máximo de nueve (9) meses" (Ordenanza N.º 546/75, art. 5º, y Decreto Reglamentario N.º 584/75, art. 4º).'
const prenatal = (varon: boolean): TramiteSemilla => {
  const aportados = [FORMULARIO, FPP, "Ecografía", ...(varon ? ["Acta de matrimonio o de unión convivencial", "Negativa de ANSES de la madre"] : [])]
  const quien = varon ? "la madre, su cónyuge o conviviente {{familiar}}," : "la agente"
  return {
    codigo: varon ? "ASIG-PRENATAL-VARON" : "ASIG-PRENATAL",
    ...(varon ? {} : { solo_sexo: "F" as const }),
    relevamiento: varon ? "019" : "018",
    nombre: varon ? "Asignación familiar prenatal (cónyuge o conviviente embarazada)" : "Asignación familiar prenatal (agente embarazada)",
    descripcion: varon
      ? "Pago de la asignación prenatal durante el embarazo de tu cónyuge o conviviente."
      : "Pago de la asignación prenatal durante el embarazo. La pide la agente embarazada.",
    categoria: "Asignaciones familiares",
    icono: "heart-pulse",
    normativa: `${NORMATIVA_ALTAS} Prenatal: no se exige un mínimo de semanas de gestación; se presentan la ecografía y el certificado médico con FUM y FPP, y Medicina Laboral cita a la persona gestante para el examen físico. Se liquida por mensualidades completas durante un máximo de nueve (9) meses (Ordenanza N.º 546/75, art. 5º, y Decreto Reglamentario N.º 584/75, art. 4º).`,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: true,
    pasos_actuales: 10,
    oficina: "Área Bonificaciones",
    requisitos: [
      req("certificado_medico_fpp", FPP),
      req("ecografia", "Ecografía"),
      ...(varon
        ? [
            req("acta_vinculo", "Acta de matrimonio o de unión convivencial"),
            req("negativa_anses", "Negativa de ANSES de la madre", "Certifica que la madre no percibe la asignación"),
            req("certificado_empleador", "Certificado del empleador de la madre", "Solo si trabaja: acredita que no percibe asignaciones familiares", false),
          ]
        : []),
    ],
    formulario: [
      ...(varon
        ? [
            campo("familiar", "Apellido y nombre de tu cónyuge o conviviente", "texto"),
            campo("dni_familiar", "DNI de tu cónyuge o conviviente", "texto"),
            campo("cuil_familiar", "CUIL de tu cónyuge o conviviente", "texto", { obligatorio: false, ayuda: "El de la negativa de ANSES" }),
            campo("vinculo", "Vínculo", "seleccion", { opciones: ["Matrimonio", "Unión convivencial"] }),
          ]
        : []),
      campo("fecha_probable_parto", "Fecha probable de parto", "fecha"),
    ],
    documentacion_final: ["certificado_medico_fpp", "ecografia"],
    pasos: [
      control(
        "Control de documentación",
        [
          "Controlar la documentación adjunta",
          ...(varon ? ["Controlar el vínculo con la madre y su negativa de ANSES"] : []),
          CIVITAS_ALTA,
        ],
        aportados,
      ),
      {
        nombre: "Entrevista e informe médico",
        area: "MEDLAB",
        accion: "analisis",
        plazo_horas: 72,
        controles: [
          "Controlar la documentación médica y su veracidad",
          "Citar a la persona gestante para el examen físico",
          "Constatar el embarazo y la fecha probable de parto",
        ],
        revisa: [FPP, "Ecografía"],
        genera: [INFORME_MEDLAB],
      },
      dictamen([...aportados, INFORME_MEDLAB], "Dictaminar sobre la procedencia de la asignación prenatal"),
      proyecto([DICTAMEN, INFORME_MEDLAB]),
      firma([RESOLUCION, DICTAMEN, INFORME_MEDLAB]),
      novedad(),
    ],
    plantillas: [
      {
        tipo: "dictamen",
        nombre: `Dictamen sobre asignación prenatal${varon ? " (cónyuge o conviviente)" : ""}`,
        cuerpo: dictamenAsignacion({
          asignacion: "prenatal",
          documentacion: [
            "certificado médico con fecha probable de parto el {{fecha_probable_parto}}",
            ...(varon
              ? [
                  "copia del acta de {{vinculo_acta}} con {{familiar}}, DNI {{dni_familiar}}",
                  "impresión de consulta de certificación negativa, correspondiente a {{familiar}}, C.U.I.L. N.º {{cuil_familiar}}",
                ]
              : []),
            "informe del Departamento de Medicina Laboral",
          ],
          analisis: varon
            ? "respecto de la asignación prenatal, el agente acredita el vínculo con {{familiar}} a través del acta (fs. {{fs}}), y el embarazo y la fecha probable de parto mediante el certificado médico (fs. {{fs}}) y el informe del Departamento de Medicina Laboral (fs. {{fs}}). De la constancia de certificación negativa correspondiente a {{familiar}} (fs. {{fs}}), surge que no registra liquidación de asignaciones familiares."
            : "respecto de la asignación prenatal, la agente acredita el embarazo y la fecha probable de parto mediante el certificado médico (fs. {{fs}}) y el informe del Departamento de Medicina Laboral (fs. {{fs}}).",
        }),
        instrucciones: `${INSTRUCCIONES_DICTAMEN} Expediente RESERVADO: no transcribas datos de salud; referí a "la documentación médica obrante". ${varon ? '{{vinculo_acta}} es "matrimonio" o "unión convivencial" según el formulario. {{en_relacion_a}}: ", respecto del embarazo de su cónyuge o conviviente [apellido y nombre], DNI [dni]".' : "{{en_relacion_a}} queda vacío."} ${ARTICULOS_A_CONFIRMAR}`,
      },
      {
        tipo: "resolucion",
        nombre: `Resolución de asignación prenatal${varon ? " (cónyuge o conviviente)" : ""}`,
        cuerpo: resolucionAlta({
          asignacion: "prenatal",
          acredita: [
            `certificado médico con fecha probable de parto el {{fecha_probable_parto}} de ${quien} e informe del Departamento de Medicina Laboral`,
            ...(varon ? ["acta de {{vinculo_acta}} con {{familiar}}, DNI {{dni_familiar}}, y su certificación negativa de ANSES"] : []),
          ],
        }),
        instrucciones: `${INSTRUCCIONES_ALTA} ${PRENATAL_MESES} Expediente RESERVADO: no transcribas datos de salud; referí a "la documentación médica obrante". ${varon ? '{{vinculo_acta}} es "matrimonio" o "unión convivencial". {{en_relacion_a}}: ", en relación al embarazo de [cónyuge o conviviente], DNI [dni]".' : "{{en_relacion_a}} queda vacío."}`,
      },
    ],
  }
}

// Ordenanza N.º 3537/04, art. 1º: los títulos universitarios y terciarios tienen un mínimo sobre la categoría 13.
const INSTRUCCIONES_MINIMO =
  "{{minimo_categoria}} es «, con un mínimo equivalente al [porcentaje] de la categoría 13» si la categoría de revista del/de la agente es menor que la 13 (Ordenanza N.º 3537/04, art. 1º); si es la 13 o mayor, queda vacío; si la categoría no surge del expediente, [REVISAR: mínimo sobre la categoría 13]."

export const TRAMITES_BONIFICACIONES: TramiteSemilla[] = [
  titulo({
    codigo: "BONIF-TIT-SEC",
    relevamiento: "001",
    nivel: "Secundario",
    icono: "school",
    // El secundario se acredita con el analítico, sin diploma (relevamiento y modelo de resolución).
    conAnalitico: true,
    conDiploma: false,
    porcentaje: "17,5 %",
    normativa: "Porcentaje: 17,5 % de la asignación de la categoría de revista (Ordenanza N.º 3537/04, art. 1º, inc. d).",
    instruccionesPorcentaje: "El porcentaje es 17,5 % de la categoría de revista.",
  }),
  titulo({
    codigo: "BONIF-TIT-TER",
    relevamiento: "002",
    nivel: "Terciario",
    icono: "book-open",
    conAnalitico: true,
    conDiploma: true,
    // Respuesta del área (30/11/2026): 30 % con una carrera de al menos 3 años; el modelo de resolución que mandó
    // Bonificaciones es el mismo de los demás títulos.
    porcentaje: "30 %",
    controlDuracion: "Controlar que la carrera dure al menos 3 años (si dura menos, no corresponde el 30 %)",
    normativa:
      "Porcentaje: 30 % de la asignación de la categoría de revista, con un mínimo equivalente al 30 % de la categoría 13 (Ordenanza N.º 3537/04, art. 1º, inc. c: estudios superiores de nivel terciario). Según el Área Bonificaciones, la carrera tiene que durar al menos 3 años.",
    instruccionesPorcentaje:
      "El porcentaje es 30 % de la categoría de revista. Corresponde si la carrera dura al menos 3 años: si dura menos, no aconsejes hacer lugar y marcá [REVISAR: duración mínima de 3 años].",
  }),
  titulo({
    codigo: "BONIF-TIT-UNI",
    relevamiento: "003",
    nivel: "Universitario",
    icono: "graduation-cap",
    conAnalitico: false,
    conDiploma: true,
    porcentaje: "{{porcentaje}}",
    // Respuesta del área (01/12/2026): el porcentaje sale del tipo de título y de la duración (Ordenanza N.º 3537/04).
    camposExtra: [campo("tipo_titulo", "Grado o pregrado", "seleccion", { opciones: ["De grado", "De pregrado"], ayuda: "Las licenciaturas son de grado. Figura en el diploma o en el plan de estudios" })],
    controlDuracion: "Controlar la duración de la carrera y si el título es de grado o de pregrado: definen el porcentaje",
    normativa:
      "Porcentajes de la Ordenanza N.º 3537/04, art. 1º, sobre la asignación de la categoría de revista: títulos de grado de 4, 5 o más años, 50 % (mínimo: 50 % de la categoría 13); de pregrado de 4 años, 40 % (mínimo: 40 % de la categoría 13); universitarios de 3 años, 30 % (mínimo: 30 % de la categoría 13). Los títulos anteriores a 2012 (el registro SIU-CIN empieza ese año) se verifican por correo electrónico o en forma presencial ante la institución.",
    instruccionesPorcentaje:
      "{{porcentaje}} sale de la Ordenanza N.º 3537/04, art. 1º, con «Grado o pregrado» y la duración del formulario: de grado de 4 años o más, «50 %»; de pregrado de 4 años, «40 %»; universitario de 3 años, «30 %». Si no encaja en ninguno (por ejemplo, de menos de 3 años), no aconsejes hacer lugar y marcá [REVISAR: porcentaje según la Ordenanza N.º 3537/04].",
  }),

  // Bajas por hijo/a (004, 006 y 007): cortan todo lo de ese hijo/a y la familia numerosa se analiza en cada caso
  // (respuesta del área del 01/12/2026).
  // 004 — Alcanza la declaración jurada del/de la agente: sin certificado de estudios ni firma del encargado de personal,
  // porque el trámite lo inicia desde su cuenta. La baja comprende siempre la escolaridad. A validar con el área: si hay
  // un tratamiento distinto para los menores de 15 años. Al legajo va solo la resolución firmada. No admite recurso de
  // reconsideración.
  {
    codigo: "BAJA-ESTUDIOS",
    relevamiento: "004",
    nombre: "Baja de asignación por hijo/a por interrupción de estudios",
    descripcion: "Cese del pago de la asignación familiar por hijo/a cuando deja de estudiar.",
    categoria: "Bajas de asignaciones",
    icono: "user-minus",
    normativa: `${NORMATIVA_ASIGNACIONES} Declaración jurada de interrupción de estudios: art. 19 del Decreto N.º 584/SEH/75 (falsedad de lo declarado). No se pide certificado de estudios ni la firma del encargado de personal. La baja comprende la escolaridad y las demás asignaciones por ese hijo/a.`,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    // La declaración jurada (antes, el Formulario 9.1 firmado con el encargado de personal) es un campo del formulario.
    requisitos: [],
    formulario: [
      ...CAMPOS_HIJO,
      campo("fecha_interrupcion", "Fecha de interrupción de los estudios", "fecha"),
      campo("declaracion_jurada", "Declaración jurada", "seleccion", {
        opciones: ["Declaro bajo juramento que mi hijo/a dejó de estudiar en la fecha indicada"],
        ayuda: "Reemplaza al Formulario 9.1: no hace falta el certificado de estudios ni la firma del encargado de personal",
      }),
      OBSERVACIONES,
    ],
    documentacion_final: [],
    pasos: circuitoEstandar({
      control: control(
        "Control de la declaración jurada",
        ["Controlar la declaración jurada y la fecha de interrupción", CIVITAS_HIJO_PERCIBE, CIVITAS_BAJA, CONTROL_BAJA_HIJO],
        [FORMULARIO],
      ),
      aportados: [FORMULARIO],
      focoDictamen: "Dictaminar sobre la baja y la fecha de cese (comprende la escolaridad y lo demás que perciba por ese hijo/a)",
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de baja de asignación por hijo/a (interrupción de estudios)",
        cuerpo: resolucionBaja(
          "la asignación familiar por {{asignaciones}}",
          "la declaración jurada del/de la agente sobre la interrupción de los estudios de {{familiar}}, DNI {{dni_familiar}}, desde el {{fecha_interrupcion}}",
          true,
        ),
        instrucciones: `${INSTRUCCIONES_COMUNES} ${INSTRUCCIONES_BAJA_HIJO}`,
      },
    ],
  },
  // 005 — Desde el relevamiento del 16/11 pasa por la Asesoría, como las demás bajas (antes eran 3 pasos sin dictamen).
  // Modelo de resolución propio del área (01/12/2026).
  {
    codigo: "BAJA-DIVORCIO",
    relevamiento: "005",
    nombre: "Baja de asignación por cónyuge por divorcio",
    descripcion: "Cese del pago de la asignación familiar por cónyuge a raíz del divorcio.",
    categoria: "Bajas de asignaciones",
    icono: "user-minus",
    normativa: NORMATIVA_ASIGNACIONES,
    plazo_dias: 5,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    requisitos: [req("sentencia_divorcio", "Sentencia judicial de divorcio", "O acta de matrimonio con la anotación del divorcio")],
    formulario: [
      ...CAMPOS_FAMILIAR.map((c) => ({ ...c, etiqueta: c.etiqueta.replace("del familiar", "del/de la ex cónyuge") })),
      campo("fecha_divorcio", "Fecha de la sentencia de divorcio", "fecha"),
      OBSERVACIONES,
    ],
    documentacion_final: ["sentencia_divorcio"],
    pasos: circuitoEstandar({
      control: control(
        "Control de documentación",
        ["Controlar la documentación adjunta", civitasDeclarado("el/la cónyuge"), "Verificar en Civitas que no haya una solicitud duplicada", CIVITAS_BAJA],
        [FORMULARIO, "Sentencia judicial de divorcio"],
      ),
      aportados: [FORMULARIO, "Sentencia judicial de divorcio"],
      focoDictamen: "Dictaminar sobre la baja y desde cuándo cesa la asignación",
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de baja de asignación por cónyuge (divorcio)",
        cuerpo: resolucionBaja(
          "la asignación familiar por cónyuge",
          "Acta de Matrimonio con sentencia de divorcio de fecha {{fecha_divorcio}}, en relación a {{familiar}}, DNI {{dni_familiar}}",
          true,
          "",
        ),
        instrucciones: `${INSTRUCCIONES_COMUNES} El cese rige desde el mes que indique el dictamen (en general, el de la sentencia de divorcio); si es anterior al pedido, señalá con [REVISAR: períodos liquidados después del divorcio] para que el área defina el tratamiento.`,
      },
    ],
  },
  // 006 — Modelo de resolución del área para el fallecimiento de un hijo/a (01/12/2026): cesan la asignación por hijo/a,
  // con discapacidad y escolaridad, y todo lo que se perciba por ese hijo/a.
  {
    codigo: "BAJA-FALLECIMIENTO",
    relevamiento: "006",
    nombre: "Baja de asignación por fallecimiento",
    descripcion: "Cese del pago de la asignación familiar por fallecimiento del hijo/a o del cónyuge.",
    categoria: "Bajas de asignaciones",
    icono: "user-minus",
    normativa: NORMATIVA_ASIGNACIONES,
    plazo_dias: 5,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    requisitos: [req("acta_defuncion", "Acta de defunción")],
    formulario: [
      campo("vinculo", "Vínculo con la persona fallecida", "seleccion", { opciones: ["Cónyuge", "Hijo/a"] }),
      ...CAMPOS_FAMILIAR,
      campo("fecha_fallecimiento", "Fecha de fallecimiento", "fecha"),
      OBSERVACIONES,
    ],
    documentacion_final: ["acta_defuncion"],
    pasos: circuitoEstandar({
      control: control(
        "Control de documentación",
        ["Controlar la documentación adjunta", civitasDeclarado("el familiar"), CIVITAS_BAJA, `Si es un hijo/a: ${CONTROL_BAJA_HIJO.replace("Verificar", "verificar")}`],
        [FORMULARIO, "Acta de defunción"],
      ),
      aportados: [FORMULARIO, "Acta de defunción"],
      focoDictamen: "Dictaminar sobre la baja y la fecha de cese",
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de baja de asignación por fallecimiento",
        cuerpo: resolucionBaja(
          "la asignación familiar por {{asignaciones}}",
          "copia certificada del acta de defunción correspondiente a {{familiar}}, DNI {{dni_familiar}}, fallecido/a el {{fecha_fallecimiento}}",
          true,
        ),
        instrucciones: `${INSTRUCCIONES_COMUNES} El vínculo sale del formulario: si es el/la cónyuge, {{asignaciones}} es «cónyuge»; si es un hijo/a, ${INSTRUCCIONES_BAJA_HIJO} El cese rige desde el mes del fallecimiento. No transcribas la causa de muerte aunque figure en el acta.`,
      },
    ],
  },
  // 007 — La "nota solicitando la baja" ya no se adjunta (lo confirma el área): pasa a ser el campo Motivo. Respuesta del
  // área (01/12/2026): sirve para cualquier asignación o adicional (hijo/a, cónyuge, escolaridad, título u otro); la
  // escolaridad se puede dar de baja sola, pero la baja de la asignación por hijo/a corta todo lo de ese hijo/a. Modelo de
  // resolución propio del área.
  {
    codigo: "BAJA-PARTICULAR",
    relevamiento: "007",
    nombre: "Baja de asignación o adicional por motivos particulares",
    descripcion:
      "Pedido del/de la agente para dejar de percibir una asignación familiar o un adicional (por hijo/a, cónyuge, escolaridad, título u otro). La baja de la asignación por hijo/a corta también la escolaridad y lo demás de ese hijo/a.",
    categoria: "Bajas de asignaciones",
    icono: "user-minus",
    normativa: NORMATIVA_ASIGNACIONES,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 5,
    oficina: "Área Bonificaciones",
    requisitos: [],
    formulario: [
      campo("concepto", "Qué querés dar de baja", "seleccion", {
        opciones: ["Asignación por hijo/a", "Solo la escolaridad de un hijo/a", "Asignación por cónyuge", "Adicional por título", "Otra asignación o adicional"],
      }),
      campo("familiar", "Apellido y nombre del familiar", "texto", { obligatorio: false, ayuda: "Si es por un hijo/a o por tu cónyuge" }),
      campo("dni_familiar", "DNI del familiar", "texto", { obligatorio: false }),
      campo("detalle", "Cuál", "texto", { obligatorio: false, ayuda: "Si elegiste un adicional u otra asignación" }),
      campo("desde", "A partir de", "fecha"),
      campo("motivo", "Motivo", "texto_largo"),
      OBSERVACIONES,
    ],
    documentacion_final: [],
    pasos: circuitoEstandar({
      control: control(
        "Control de la solicitud",
        [
          "Controlar la solicitud y el motivo",
          "Verificar en Civitas que el/la agente perciba lo que pide dar de baja y, si es por un familiar, que esté declarado/a en el grupo familiar",
          CIVITAS_BAJA,
          `Si es la asignación por hijo/a: ${CONTROL_BAJA_HIJO.replace("Verificar", "verificar")}`,
        ],
        [FORMULARIO],
      ),
      aportados: [FORMULARIO],
      focoDictamen: "Dictaminar sobre la baja solicitada",
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de baja de asignación o adicional por motivos particulares",
        cuerpo: resolucionBaja(
          "{{concepto_baja}}",
          "la manifestación del/de la agente sobre los motivos particulares de la baja",
          true,
          "{{en_relacion_a}}",
          "la solicitud de baja del/de la agente",
        ),
        instrucciones: `${INSTRUCCIONES_COMUNES} {{concepto_baja}} sale de lo que eligió en el formulario: «la asignación familiar por [asignaciones]» si es la asignación por hijo/a (${INSTRUCCIONES_BAJA_HIJO.replace("{{asignaciones}}", "[asignaciones]")}); «la asignación familiar por escolaridad» si es solo la escolaridad (la asignación por hijo/a sigue); «la asignación familiar por cónyuge»; «el adicional por título [nivel]», o lo que diga el campo «Cuál». {{en_relacion_a}} es « en relación a [familiar], DNI [dni]» si es por un familiar; si no, queda vacío. El motivo sale del formulario.`,
      },
    ],
  },

  // 009 y 011 — Cierran con la carga en el sistema de escolaridad y en la foja de servicios (ya no es novedad a
  // Liquidación). Plazos, niveles, edades y retroactividad: respuestas del área del 01/12/2026 (ver NORMATIVA_ESCOLARIDAD).
  // Ninguno va al legajo. El 011 admite reconsideración (el relevamiento decía que no por un error).
  certificadoEnTermino({ codigo: "ESC-FIN", relevamiento: "008", momento: "fin" }),
  certificadoFueraDeTermino({ codigo: "ESC-FIN-EXT", relevamiento: "009", momento: "fin" }),
  certificadoEnTermino({ codigo: "ESC-INICIO", relevamiento: "010", momento: "inicio" }),
  certificadoFueraDeTermino({ codigo: "ESC-INICIO-EXT", relevamiento: "011", momento: "inicio" }),

  // 012 — El área quiere que la familia numerosa se ofrezca dentro de la asignación por hijo/a (013) al declarar el
  // tercer hijo/a, y eliminó "Hijo/a y familia numerosa" (015) por eso: ya se puede pedir ahí (`altas_adicionales`).
  // Este trámite queda para quien ya tiene declarados sus hijos/as y no la pidió. El importe no se publica (lo fija
  // Liquidación) y se liquida en un único concepto sobre el hijo/a menor (respuesta del 02/12/2026). El modelo real de
  // resolución acredita con la consulta del grupo familiar en Civitas.
  {
    codigo: "ASIG-FAM-NUM",
    relevamiento: "012",
    nombre: "Asignación familiar por familia numerosa",
    descripcion:
      "Pago de la asignación por familia numerosa, desde el tercer hijo/a, si tus hijos/as ya están declarados. Si estás declarando al tercero, pedila en la asignación por hijo/a.",
    categoria: "Asignaciones familiares",
    icono: "users-round",
    normativa: `${NORMATIVA_ALTAS} Familia numerosa (según el área): corresponde al declarar el tercer hijo/a, siempre que ninguno de los tres sea mayor de 21 años y que los mayores de 15 perciban la asignación por escolaridad. Al declarar el tercero, se pide en el mismo trámite de la asignación por hijo/a. Se liquida mensualmente sobre el hijo/a menor declarado/a, en un único concepto, hasta que el/la mayor de los tres cumpla 21 años o alguno/a se dé de baja.`,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    requisitos: [
      actaNacimiento(ACTAS_EN_UN_ARCHIVO),
      negativaAnses("Certifica que el otro progenitor no percibe la asignación"),
      req("certificado_escolaridad", "Certificado de escolaridad", "Cuando el hijo/a está escolarizado (uno por cada hijo/a)", false),
    ],
    formulario: [
      campoHijos("Los hijos/as por los que pedís la familia numerosa (desde el tercero)."),
      campo("cantidad_hijos", "Cantidad de hijos/as a tu cargo", "numero"),
      ...CAMPOS_PROGENITOR,
      OBSERVACIONES,
    ],
    documentacion_final: ["acta_nacimiento", "certificado_escolaridad"],
    pasos: circuitoEstandar({
      control: control(
        "Control de documentación y grupo familiar",
        [
          "Controlar la documentación adjunta",
          "Consultar en Civitas el grupo familiar: que sea el tercer hijo/a o más, que ninguno de los tres pase los 21 años y que los mayores de 15 perciban escolaridad",
          CIVITAS_ALTA,
          "Actualizar el grupo familiar en Civitas",
          CONTROL_ACTA_EN_PERSONA,
          CONTROL_NEGATIVA,
        ],
        [FORMULARIO, "Acta de nacimiento del hijo/a", "Negativa de ANSES de la madre o del padre"],
      ),
      aportados: [FORMULARIO, "Acta de nacimiento del hijo/a", "Negativa de ANSES de la madre o del padre"],
      focoDictamen: "Dictaminar sobre la procedencia de la asignación por familia numerosa",
    }),
    plantillas: [
      {
        tipo: "dictamen",
        nombre: "Dictamen sobre asignación por familia numerosa",
        cuerpo: dictamenAsignacion({
          asignacion: "por familia numerosa",
          documentacion: [
            "consulta del grupo familiar en el sistema Civitas respecto de los hijos/as del/de la agente",
            "copia del acta de nacimiento expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}}",
          ],
          analisis:
            "respecto de la asignación por familia numerosa, de la consulta del grupo familiar en Civitas (fs. {{fs}}) surge que el/la agente tiene a su cargo {{cantidad_hijos}} hijos/as, entre ellos/as {{hijos}}, cuyo vínculo acredita con el acta de nacimiento (fs. {{fs}}). La asignación por familia numerosa corresponde desde el tercer hijo/a, siempre que ninguno de los tres sea mayor de 21 años y que los mayores de 15 perciban la asignación por escolaridad.",
        }),
        instrucciones: `${INSTRUCCIONES_DICTAMEN} ${INSTRUCCIONES_DOCUMENTACION_AGENTE} ${INSTRUCCIONES_HIJOS} {{en_relacion_a}}: ", respecto de su hijo/a {{hijos}}" (con varios, ", respecto de sus hijos/as {{hijos}}"). ${ARTICULOS_A_CONFIRMAR} Sin modelo propio de dictamen.`,
      },
      {
        tipo: "resolucion",
        nombre: "Resolución de asignación por familia numerosa",
        cuerpo: resolucionAlta({
          asignacion: "por familia numerosa",
          acredita: ["la consulta del grupo familiar en el sistema Civitas respecto de los hijos/as del/de la agente"],
        }),
        instrucciones: `${INSTRUCCIONES_ALTA} ${INSTRUCCIONES_DOCUMENTACION_AGENTE} ${INSTRUCCIONES_HIJOS} {{en_relacion_a}}: ", en relación a {{hijos}}, en un único concepto liquidado sobre su hijo/a menor declarado/a, hasta que el/la mayor de los/as tres cumpla 21 años o alguno/a sea dado/a de baja". Modelo real del área.`,
      },
    ],
  },
  // 013 — Según el área: hasta los 15 años no hace falta certificado de escolaridad; desde los 15, para seguir
  // cobrando hay que presentar los certificados de inicio y fin de clases. Si se pide por más de un hijo/a, va todo en
  // la misma resolución y el mismo expediente (campo "hijos": la novedad lleva una línea por hijo/a). La familia
  // numerosa se pide acá mismo al declarar el tercero (`altas_adicionales`), como quiere el área al eliminar el 015.
  // El nacimiento también ofrece esta asignación en su mismo expediente. La familia numerosa se liquida una vez, en un
  // único concepto sobre el hijo/a menor (respuesta del 02/12/2026): la novedad lleva una sola línea.
  {
    codigo: "ASIG-HIJO",
    relevamiento: "013",
    altas_adicionales: ["ASIG-FAM-NUM"],
    nombre: "Asignación familiar por hijo/a",
    descripcion: "Pago de la asignación familiar por hijo/a, por uno o más hijos/as en el mismo trámite. Al declarar el tercero, también la de familia numerosa.",
    categoria: "Asignaciones familiares",
    icono: "users",
    normativa: `${NORMATIVA_ALTAS} Según el área: hasta los 15 años se paga sin certificado de escolaridad; cumplidos los 15, para seguir percibiéndola hay que presentar los certificados de inicio y fin de clases.`,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    requisitos: [
      actaNacimiento(ACTAS_EN_UN_ARCHIVO),
      negativaAnses("Certifica que el otro progenitor no percibe la asignación"),
      req("certificado_escolaridad", "Certificado de escolaridad", "Solo por los hijos/as de 15 años o más (uno por cada hijo/a)", false),
    ],
    formulario: [
      campoHijos("Cargá todos los hijos/as por los que pedís la asignación: van en el mismo trámite y en la misma resolución."),
      campo("familia_numerosa", "¿Pedís también la asignación por familia numerosa?", "seleccion", {
        opciones: ["No", "Sí"],
        obligatorio: false,
        ayuda: "Corresponde desde el tercer hijo/a, si ninguno de los tres pasa los 21 años y los mayores de 15 cobran escolaridad.",
      }),
      ...CAMPOS_PROGENITOR,
      OBSERVACIONES,
    ],
    documentacion_final: ["acta_nacimiento", "certificado_escolaridad"],
    pasos: circuitoEstandar({
      control: control(
        "Control de documentación y grupo familiar",
        [
          "Controlar la documentación adjunta: un acta de nacimiento por cada hijo/a del pedido",
          CONTROL_NEGATIVA,
          "Por cada hijo/a de 15 años o más, controlar el certificado de escolaridad",
          civitasNoPercibe("cada hijo/a"),
          "Actualizar el grupo familiar en Civitas",
          "Si pide familia numerosa, consultar en Civitas el grupo familiar: que sea el tercer hijo/a o más, que ninguno de los tres pase los 21 años y que los mayores de 15 perciban escolaridad",
          "Si con este pedido el/la agente llega a tres hijos/as y no pidió la familia numerosa, indicarle que puede pedirla",
          CONTROL_ACTA_EN_PERSONA,
        ],
        [FORMULARIO, "Acta de nacimiento del hijo/a", "Negativa de ANSES de la madre o del padre", "Certificado de escolaridad"],
      ),
      aportados: [FORMULARIO, "Acta de nacimiento del hijo/a", "Negativa de ANSES de la madre o del padre", "Certificado de escolaridad"],
      focoDictamen: "Dictaminar sobre la procedencia de la asignación por cada hijo/a y, si se pidió, de la familia numerosa",
    }),
    plantillas: [
      {
        tipo: "dictamen",
        nombre: "Dictamen sobre asignación por hijo/a",
        cuerpo: dictamenAsignacion({
          asignacion: "por hijo/a",
          documentacion: [
            "copia del acta de nacimiento expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}}",
            "impresión de consulta de certificación negativa, correspondiente a {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}}",
          ],
          analisis: `respecto de la asignación por hijo/a, el/la agente acredita el hecho y el vínculo familiar con {{hijos}} a través del acta de nacimiento (fs. {{fs}}). ${ANALISIS_NEGATIVA}`,
          familiaNumerosa: true,
        }),
        instrucciones: `${INSTRUCCIONES_DICTAMEN} ${INSTRUCCIONES_DOCUMENTACION_AGENTE} ${INSTRUCCIONES_HIJOS} {{en_relacion_a}}: ", respecto de su hijo/a {{hijos}}" (con varios, ", respecto de sus hijos/as {{hijos}}"). ${INSTRUCCIONES_FAMILIA_NUMEROSA_DICTAMEN} El pago rige desde el mes de la solicitud (fecha del expediente).`,
      },
      {
        tipo: "resolucion",
        nombre: "Resolución de asignación por hijo/a",
        cuerpo: resolucionAlta({
          asignacion: "por hijo/a",
          acredita: ["acta de nacimiento expedida por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}}", NEGATIVA_ANSES],
          familiaNumerosa: true,
        }),
        instrucciones: `${INSTRUCCIONES_ALTA} ${INSTRUCCIONES_DOCUMENTACION_AGENTE} ${INSTRUCCIONES_HIJOS} {{en_relacion_a}}: ", en relación a {{hijos}}". ${INSTRUCCIONES_FAMILIA_NUMEROSA_RESOLUCION}`,
      },
    ],
  },
  // 014 — Reservado (datos de salud) y con prioridad alta. Medicina Laboral controla la documentación y el CUD (lo
  // otorga la Junta Evaluadora). Se paga sin limite de edad mientras el CUD esté vigente; si vence, se corta. Al legajo
  // va solo la resolución firmada. Respuesta del área (02/12/2026): quien ya cobra la actualiza con un trámite aparte
  // (ASIG-HIJO-DISC-CUD, porque Civitas no deja duplicar el beneficio); el dictamen sigue el modelo de Asesoría Legal.
  // A validar con el área: el modelo de resolución (no lo mandaron).
  {
    codigo: "ASIG-HIJO-DISC",
    relevamiento: "014",
    nombre: "Asignación familiar por hijo/a con discapacidad",
    descripcion: "Alta de la asignación familiar por hijo/a con discapacidad. Si ya la cobrás y te renovaron el CUD, iniciá «Actualización del Certificado Único de Discapacidad».",
    categoria: "Asignaciones familiares",
    icono: "heart-handshake",
    normativa: `${NORMATIVA_ALTAS} Según el área: se paga sin límite de edad, aun después de los 21 años, mientras el Certificado Único de Discapacidad esté vigente; si vence, se corta la asignación. Se pide por cada hijo/a. Ley 26.378 (Convención sobre los Derechos de las Personas con Discapacidad).`,
    plazo_dias: 5,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "alta",
    reservado: true,
    pasos_actuales: 9,
    oficina: "Área Bonificaciones",
    requisitos: [
      req("cud", "Certificado Único de Discapacidad (CUD)", "Vigente, con la consulta de autenticidad"),
      actaNacimiento(),
      negativaAnses(),
    ],
    formulario: [
      ...CAMPOS_HIJO,
      campo("vencimiento_cud", "Vencimiento del CUD", "fecha", { ayuda: "La fecha de actualización que figura en el certificado" }),
      ...CAMPOS_PROGENITOR,
      campo("observaciones", "Observaciones", "texto_largo", { obligatorio: false, ayuda: "No incluyas diagnósticos: el CUD ya los contiene" }),
    ],
    documentacion_final: [],
    pasos: [
      {
        nombre: "Control del CUD y de la documentación",
        area: "MEDLAB",
        accion: "analisis",
        plazo_horas: 48,
        controles: ["Controlar el Certificado Único de Discapacidad y su vigencia", "Controlar la veracidad de la documentación adjunta"],
        revisa: [FORMULARIO, "Certificado Único de Discapacidad (CUD)"],
        genera: [],
      },
      control(
        "Control de documentación y grupo familiar",
        [
          "Controlar la documentación adjunta",
          "Verificar en Civitas la fecha de vencimiento del CUD, en caso de corresponder",
          "Verificar en Civitas que el hijo/a no genere ya asignación (código A o N en el ítem Asignación) y que no se haya hecho lugar antes a la misma solicitud: si ya la cobra, corresponde la actualización del CUD",
          "Actualizar el grupo familiar en Civitas",
          CONTROL_ACTA_EN_PERSONA,
          CONTROL_NEGATIVA,
        ],
        [FORMULARIO, "Acta de nacimiento del hijo/a", "Certificado Único de Discapacidad (CUD)", "Negativa de ANSES de la madre o del padre"],
      ),
      dictamen([FORMULARIO, "Acta de nacimiento del hijo/a", "Certificado Único de Discapacidad (CUD)"], "Dictaminar sobre la procedencia de la asignación"),
      proyecto([DICTAMEN, "Certificado Único de Discapacidad (CUD)"]),
      firma([RESOLUCION, DICTAMEN, "Certificado Único de Discapacidad (CUD)"]),
      novedad(["Registrar el vencimiento del CUD para el aviso de renovación"]),
    ],
    plantillas: [
      {
        tipo: "dictamen",
        nombre: "Dictamen sobre asignación por hijo/a con discapacidad",
        cuerpo: dictamenAsignacion({
          asignacion: "por hijo/a con discapacidad",
          documentacion: [
            "Acta de Nacimiento certificada por el Registro del Estado Civil y Capacidad de las Personas, correspondiente a {{familiar}}, D.N.I. {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}",
            "impresión de consulta negativa de A.N.S.E.S. correspondiente a {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}}",
            "copia de Certificado Único de Discapacidad, expedido por la Agencia Nacional de Discapacidad, correspondiente a {{familiar}}, D.N.I. {{dni_familiar}}, con fecha de actualización {{vencimiento_cud}}, e impresión de consulta de autenticidad",
            "informe de competencia del Departamento de Medicina Laboral",
          ],
          analisis: `el/la agente acredita el vínculo invocado con su hijo/a (fs. {{fs}}), así como su discapacidad (fs. {{fs}}), cuyo certificado se encuentra en vigencia (con actualización en {{vencimiento_cud}}). ${ANALISIS_NEGATIVA}`,
          articulos: "la Ordenanza N.º 546/75, artículos N.º 2, 8 y 9, y el Decreto Reglamentario N.º 584/75, artículos N.º 7, 8 y 15",
          conclusion: ", con fecha de actualización del certificado único de discapacidad en {{vencimiento_cud}}",
        }),
        instrucciones: `${INSTRUCCIONES_DICTAMEN} ${INSTRUCCIONES_DOCUMENTACION_AGENTE} Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "hijo/a con discapacidad", nunca "discapacitado". {{en_relacion_a}}: ", con respecto a su hijo/a [apellido y nombre], D.N.I. [dni], nacido/a el [fecha]". {{vencimiento_cud}} va como mes y año (por ejemplo, "12/2030"). Modelo de Asesoría Legal (02/12/2026).`,
      },
      {
        tipo: "resolucion",
        nombre: "Resolución de asignación por hijo/a con discapacidad",
        // Modelo del Área Bonificaciones (03/12/2026).
        cuerpo: `${ENCABEZADO}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual ${VISTO_AGENTE}, solicita el pago de la asignación familiar por hijo/a con discapacidad; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación por hijo/a con discapacidad;
Que a fs. {{fs}}, obra el Certificado Único de Discapacidad emitido por la Junta Evaluadora en relación a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}};
Que a fs. {{fs}}, obra acta de nacimiento expedida por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}};
${CONSULTA_CIVITAS}
Que a fs. {{fs}}, obra informe de competencia del Departamento de Medicina Laboral;
Que a fs. {{fs}}, obra certificación negativa de ANSES de {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}}, donde consta que no percibe asignación universal por hijo y/o embarazo;
Que a fs. {{fs}}, obra dictamen de ${ASESORIA}, indicando que aconseja hacer lugar al pago de la asignación por hijo/a con discapacidad, solicitada por el/la agente, con respecto a su hijo/a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}. Dicho pago deberá efectuarse a partir de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el pago de la asignación familiar por hijo/a con discapacidad al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, en relación a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`,
        instrucciones: `${INSTRUCCIONES_ALTA} ${INSTRUCCIONES_DOCUMENTACION_AGENTE} Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "hijo/a con discapacidad", nunca "discapacitado". {{progenitor}} y {{cuil_progenitor}} salen del formulario (el otro progenitor). Modelo del Área Bonificaciones (03/12/2026).`
      },
    ],
  },
  // 014 (actualización) — Respuestas del área (02 y 03/12/2026): para quien ya cobra la asignación por hijo/a con
  // discapacidad hace falta un trámite digital aparte, porque Civitas no deja duplicar el beneficio. Se presenta solo el
  // CUD nuevo, que va al legajo. Según el modelo de resolución del Área Bonificaciones, pasa por la Asesoría (que
  // aconseja admitir la recepción del CUD) y lo resuelve la Dirección; sin Medicina Laboral. El cierre registra en
  // Civitas la nueva validez para que siga el pago. A validar con el área: el dictamen (no hay modelo propio).
  {
    codigo: "ASIG-HIJO-DISC-CUD",
    relevamiento: "014",
    nombre: "Actualización del Certificado Único de Discapacidad",
    descripcion:
      "Si ya cobrás la asignación por hijo/a con discapacidad y te renovaron el CUD, presentá el certificado nuevo para que siga el pago.",
    categoria: "Asignaciones familiares",
    icono: "heart-handshake",
    normativa: `${NORMATIVA_ASIGNACIONES} Hijo/a con discapacidad: Ordenanza N.º 546/75, art. 9º. El Certificado Único de Discapacidad lo otorga la Junta Evaluadora; la asignación se paga sin límite de edad mientras esté vigente. Se presenta solo el certificado nuevo y va al legajo.`,
    plazo_dias: 5,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "alta",
    reservado: true,
    pasos_actuales: null,
    oficina: "Área Bonificaciones",
    requisitos: [req("cud", "Certificado Único de Discapacidad (CUD) nuevo", "Vigente, con la consulta de autenticidad")],
    formulario: [
      ...CAMPOS_HIJO,
      campo("vencimiento_cud", "Nueva fecha de validez del CUD", "fecha", { ayuda: "La que figura en el certificado nuevo" }),
      campo("observaciones", "Observaciones", "texto_largo", { obligatorio: false, ayuda: "No incluyas diagnósticos: el CUD ya los contiene" }),
    ],
    documentacion_final: ["cud"],
    pasos: circuitoEstandar({
      control: control(
        "Control del CUD",
        [
          "Controlar el Certificado Único de Discapacidad nuevo: vigencia, autenticidad (imprimir la consulta) y que corresponda al hijo/a",
          "Verificar en Civitas que el/la agente ya cobre la asignación por hijo/a con discapacidad por ese hijo/a",
        ],
        [FORMULARIO, "Certificado Único de Discapacidad (CUD) nuevo"],
      ),
      aportados: [FORMULARIO, "Certificado Único de Discapacidad (CUD) nuevo"],
      focoDictamen: "Dictaminar sobre la recepción del CUD actualizado y la continuidad del pago",
      extraNovedad: ["Registrar en Civitas la nueva validez del CUD"],
    }),
    plantillas: [
      {
        tipo: "dictamen",
        nombre: "Dictamen sobre la actualización del CUD",
        cuerpo: `${encabezadoDictamen("RECEPCIÓN DEL CERTIFICADO ÚNICO DE DISCAPACIDAD ACTUALIZADO")}

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, solicita la recepción del Certificado Único de Discapacidad actualizado de su hijo/a, para la continuidad del pago de la asignación familiar por hijo/a con discapacidad.

I. Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de continuidad del pago de la asignación familiar por hijo/a con discapacidad.
A fs. {{fs}}, obra el Certificado Único de Discapacidad en relación a {{familiar}}, D.N.I. {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}}, y la impresión de la consulta sobre su autenticidad.
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, percibe la asignación familiar por hijo/a con discapacidad en relación a {{familiar}}.

La normativa aplicable es: la Ordenanza N.º 546/75, artículos N.º 2, 8 y 9, y el Decreto Reglamentario N.º 584/75, artículos N.º 7, 8 y 15.

II. Análisis.-
Entrando a analizar los presentes autos, surge que el/la agente acredita la vigencia del Certificado Único de Discapacidad de su hijo/a (fs. {{fs}}), cuya autenticidad consta en la consulta agregada, con validez hasta el {{vencimiento_cud}}.

Por ello y según lo considerado, se aconseja ADMITIR LA RECEPCIÓN del CERTIFICADO ÚNICO DE DISCAPACIDAD presentado por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, con respecto a su hijo/a {{familiar}}, D.N.I. {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}}, y la continuidad del pago de la asignación a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.`,
        instrucciones: `${INSTRUCCIONES_DICTAMEN} Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "hijo/a con discapacidad", nunca "discapacitado". Sigue la estructura de los dictámenes de Asesoría Legal: no hay modelo propio.`,
      },
      {
        tipo: "resolucion",
        nombre: "Resolución de recepción del CUD actualizado",
        // Modelo del Área Bonificaciones (03/12/2026).
        cuerpo: `${ENCABEZADO}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual ${VISTO_AGENTE}, solicita la recepción del Certificado Único de Discapacidad actualizado de su hijo/a; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra la solicitud de continuidad del pago de la asignación familiar por hijo/a con discapacidad;
Que a fs. {{fs}}, obra el Certificado Único de Discapacidad emitido por la Junta Evaluadora en relación a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}};
${CONSULTA_CIVITAS}
Que a fs. {{fs}}, obra impresión de la consulta sobre la autenticidad del Certificado Único de Discapacidad;
Que a fs. {{fs}}, obra dictamen de ${ASESORIA}, indicando que aconseja admitir la recepción del Certificado Único de Discapacidad, solicitada por el/la agente, con respecto a su hijo/a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y admitir la recepción del Certificado Único de Discapacidad al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, perteneciente a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`,
        instrucciones: `${INSTRUCCIONES_ALTA} Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "hijo/a con discapacidad", nunca "discapacitado". Modelo del Área Bonificaciones (03/12/2026).`,
      },
    ],
  },
  // 016 — Pago único, dentro del año de la celebración. Al legajo: acta de matrimonio y resolución firmada.
  {
    codigo: "ASIG-MATRIMONIO",
    relevamiento: "016",
    nombre: "Asignación familiar por matrimonio (pago único)",
    descripcion: "Pago único de la asignación familiar por matrimonio del/de la agente. Se pide dentro del año de la celebración.",
    categoria: "Asignaciones familiares",
    icono: "heart",
    normativa: `${NORMATIVA_ALTAS} Según el área: se dispone de un (1) año desde la fecha de celebración del matrimonio para solicitarla.`,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    requisitos: [req("acta_matrimonio", "Acta de matrimonio")],
    formulario: [...CAMPOS_CONYUGE, campo("fecha_matrimonio", "Fecha de matrimonio", "fecha", { ayuda: "Tenés un año desde la celebración para pedirla" }), OBSERVACIONES],
    documentacion_final: ["acta_matrimonio"],
    pasos: circuitoEstandar({
      control: control(
        "Control de documentación",
        ["Controlar la documentación adjunta", "Controlar que se pida dentro del año de la celebración del matrimonio", civitasNoPercibe("el/la cónyuge"), CIVITAS_ALTA],
        [FORMULARIO, "Acta de matrimonio"],
      ),
      aportados: [FORMULARIO, "Acta de matrimonio"],
      focoDictamen: "Dictaminar sobre la procedencia de la asignación",
      extraNovedad: [PAGO_UNICO],
    }),
    plantillas: [
      {
        tipo: "dictamen",
        nombre: "Dictamen sobre asignación por matrimonio",
        cuerpo: dictamenAsignacion({
          asignacion: "por matrimonio",
          documentacion: ["copia del acta de matrimonio expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, de fecha {{fecha_matrimonio}}, con {{familiar}}, DNI {{dni_familiar}}"],
          analisis:
            "respecto de la asignación por matrimonio, el/la agente acredita el hecho y el vínculo con {{familiar}} a través del acta de matrimonio (fs. {{fs}}), y la solicita dentro del año de la celebración.",
          pagoUnico: true,
        }),
        instrucciones: `${INSTRUCCIONES_DICTAMEN} {{en_relacion_a}}: ", respecto de su matrimonio con [cónyuge], DNI [dni]". Si entre la fecha del matrimonio y la del expediente pasó más de un año, no lo aconsejes: señalá [REVISAR: pedido fuera del plazo de un año]. ${ARTICULOS_A_CONFIRMAR}`,
      },
      {
        tipo: "resolucion",
        nombre: "Resolución de asignación por matrimonio",
        cuerpo: resolucionAlta({
          asignacion: "por matrimonio",
          acredita: ["acta de matrimonio expedida por el Registro de Estado Civil y Capacidad de las Personas, de fecha {{fecha_matrimonio}}, con {{familiar}}, DNI {{dni_familiar}}"],
          pagoUnico: true,
        }),
        instrucciones: `${INSTRUCCIONES_ALTA} Es pago único. {{en_relacion_a}}: ", en relación a [cónyuge], DNI [dni]".`,
      },
    ],
  },
  // 017 — Pago único. Si se presenta CUD, el área lo junta con la asignación por hijo/a con discapacidad (014): acá se le
  // indica al/a la agente que la inicie. Respuesta del área (02/12/2026): el hijo/a puede estar declarado/a o declararse
  // en este trámite, y no hace falta que el/la cónyuge esté declarado/a.
  // Como en el caso real del relevamiento (Formulario 14 con "D F"), en el mismo expediente y la misma resolución se
  // pide también la asignación mensual por hijo/a (campo "asignacion_hijo") y, si con este hijo/a llega a tres, la
  // familia numerosa (`altas_adicionales`).
  {
    codigo: "ASIG-NACIMIENTO",
    relevamiento: "017",
    altas_adicionales: ["ASIG-HIJO", "ASIG-FAM-NUM"],
    nombre: "Asignación familiar por nacimiento (pago único)",
    descripcion:
      "Pago único por el nacimiento de un hijo/a y, en el mismo trámite, la asignación mensual por hijo/a. En un parto múltiple, todos juntos.",
    categoria: "Asignaciones familiares",
    icono: "baby",
    normativa: NORMATIVA_ALTAS,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    requisitos: [
      actaNacimiento(ACTAS_EN_UN_ARCHIVO),
      negativaAnses("Certifica que el otro progenitor no percibe la asignación"),
      req(
        "no_percepcion_empleador",
        "Certificado de no percepción de salario familiar del empleador",
        "Solo si la negativa de ANSES muestra al otro progenitor como trabajador registrado",
        false,
      ),
      req(
        "certificado_discapacidad",
        "Certificado Único de Discapacidad (CUD)",
        "Solo si el hijo/a tiene discapacidad: se tramita junto con la asignación por hijo/a con discapacidad",
        false,
      ),
    ],
    formulario: [
      campoHijos("Si nacieron mellizos o más, cargalos a todos: van en el mismo trámite."),
      campo("asignacion_hijo", "¿Pedís también la asignación mensual por hijo/a?", "seleccion", {
        opciones: ["Sí", "No"],
        ayuda: "Con un hijo/a recién nacido/a se piden las dos: el pago único por nacimiento y la asignación mensual. Van en el mismo trámite y en la misma resolución.",
      }),
      campo("familia_numerosa", "¿Pedís también la asignación por familia numerosa?", "seleccion", {
        opciones: ["No", "Sí"],
        obligatorio: false,
        ayuda: "Si con este nacimiento llegás a tres hijos/as o más, ninguno de los tres pasa los 21 años y los mayores de 15 cobran escolaridad.",
      }),
      ...CAMPOS_PROGENITOR,
      OBSERVACIONES,
    ],
    documentacion_final: ["acta_nacimiento", "certificado_discapacidad"],
    pasos: circuitoEstandar({
      control: control(
        "Control de documentación y grupo familiar",
        [
          "Controlar la documentación adjunta: un acta de nacimiento por cada hijo/a del pedido",
          CONTROL_NEGATIVA,
          CIVITAS_ALTA,
          `Si pide también la asignación por hijo/a: ${civitasNoPercibe("cada hijo/a").replace(/^Verificar/, "verificar")}`,
          "Actualizar el grupo familiar en Civitas (si el hijo/a no estaba declarado/a, se declara en este trámite; no hace falta que el/la cónyuge esté declarado/a)",
          "Si pide familia numerosa, consultar en Civitas el grupo familiar: que sea el tercer hijo/a o más, que ninguno de los tres pase los 21 años y que los mayores de 15 perciban escolaridad",
          "Si con este nacimiento el/la agente llega a tres hijos/as y no pidió la familia numerosa, indicarle que puede pedirla",
          "Si se acompaña CUD, indicar al/a la agente que inicie también la asignación por hijo/a con discapacidad",
          CONTROL_ACTA_EN_PERSONA,
        ],
        [FORMULARIO, "Acta de nacimiento del hijo/a", "Negativa de ANSES de la madre o del padre"],
      ),
      aportados: [FORMULARIO, "Acta de nacimiento del hijo/a", "Negativa de ANSES de la madre o del padre"],
      focoDictamen: "Dictaminar sobre el pago único por nacimiento y, si se pidieron, la asignación por hijo/a y la familia numerosa",
      extraNovedad: [
        PAGO_UNICO,
        "Si pidió también la asignación por hijo/a, la novedad lleva por cada hijo/a una línea de pago único por nacimiento y otra mensual por hijo/a",
      ],
    }),
    plantillas: [
      {
        tipo: "dictamen",
        nombre: "Dictamen sobre asignación por nacimiento",
        cuerpo: dictamenAsignacion({
          asignacion: "por nacimiento",
          documentacion: [
            "copia del acta de nacimiento expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}}",
            "impresión de consulta de certificación negativa, correspondiente a {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}}",
          ],
          analisis: `respecto de la asignación por nacimiento, el/la agente acredita el hecho y el vínculo familiar con {{hijos}} a través del acta de nacimiento (fs. {{fs}}). Además, cumple con la antigüedad requerida para el pago de la asignación por nacimiento y se encuentra dentro del plazo legal para solicitarla (art. 6º Ord. N.º 546/75). ${ANALISIS_NEGATIVA}`,
          pagoUnico: true,
          porHijo: true,
          familiaNumerosa: true,
        }),
        instrucciones: `${INSTRUCCIONES_DICTAMEN} ${INSTRUCCIONES_DOCUMENTACION_AGENTE} ${INSTRUCCIONES_HIJOS} {{en_relacion_a}}: ", respecto de su hijo/a {{hijos}}" (con varios, ", respecto de sus hijos/as {{hijos}}"); en un parto múltiple corresponde un pago único por cada hijo/a. Si la antigüedad o el plazo no surgen del expediente, no los afirmes: marcá [REVISAR: antigüedad y plazo del art. 6º Ord. N.º 546/75]. Si se acompaña CUD, mencionalo sin transcribir diagnóstico. ${INSTRUCCIONES_POR_HIJO_DICTAMEN} ${INSTRUCCIONES_FAMILIA_NUMEROSA_DICTAMEN}`,
      },
      {
        tipo: "resolucion",
        nombre: "Resolución de asignación por nacimiento",
        cuerpo: resolucionAlta({
          asignacion: "por nacimiento",
          acredita: ["acta de nacimiento expedida por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}}", NEGATIVA_ANSES],
          pagoUnico: true,
          porHijo: true,
          familiaNumerosa: true,
        }),
        instrucciones: `${INSTRUCCIONES_ALTA} ${INSTRUCCIONES_DOCUMENTACION_AGENTE} ${INSTRUCCIONES_HIJOS} Es pago único (uno por cada hijo/a). {{en_relacion_a}}: ", en relación a {{hijos}}". Si se acompaña CUD, mencionalo sin transcribir diagnóstico. ${INSTRUCCIONES_POR_HIJO_RESOLUCION}`,
      },
    ],
  },
  prenatal(false),
  prenatal(true),
  // 020 — Al legajo: acta de matrimonio y resolución firmada. Respuesta del área (02/12/2026): siempre la negativa de
  // ANSES del/de la cónyuge y, si trabaja, el certificado de su empleador de que no percibe asignaciones familiares. El
  // Formulario 14 pide indicar si el/la cónyuge tiene discapacidad.
  {
    codigo: "ASIG-CONYUGE",
    relevamiento: "020",
    nombre: "Asignación familiar por cónyuge",
    descripcion: "Pago de la asignación familiar por cónyuge.",
    categoria: "Asignaciones familiares",
    icono: "heart",
    normativa: NORMATIVA_ALTAS,
    plazo_dias: 10,
    linea_base_dias: LINEA_BASE.bonificaciones,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 8,
    oficina: "Área Bonificaciones",
    requisitos: [
      req("acta_matrimonio", "Acta de matrimonio"),
      req("negativa_anses", "Certificación negativa de ANSES de tu cónyuge"),
      req("certificado_empleador", "Certificado del empleador de tu cónyuge", "Solo si trabaja: acredita que no percibe asignaciones familiares", false),
      req("certificado_discapacidad", "Certificado Único de Discapacidad (CUD) del/de la cónyuge", "Solo si tu cónyuge tiene discapacidad", false),
    ],
    formulario: [
      ...CAMPOS_CONYUGE,
      campo("fecha_matrimonio", "Fecha de matrimonio", "fecha"),
      campo("conyuge_trabaja", "¿Tu cónyuge trabaja?", "seleccion", { opciones: ["No", "Sí"], ayuda: "Si trabaja, sumá el certificado de su empleador" }),
      campo("conyuge_discapacidad", "¿Tu cónyuge tiene discapacidad?", "seleccion", { opciones: ["No", "Sí"] }),
      OBSERVACIONES,
    ],
    documentacion_final: ["acta_matrimonio"],
    pasos: circuitoEstandar({
      control: control(
        "Control de documentación",
        [
          "Controlar la documentación adjunta",
          civitasNoPercibe("el/la cónyuge"),
          "Controlar la negativa de ANSES del/de la cónyuge y, si trabaja, el certificado de su empleador",
        ],
        [FORMULARIO, "Acta de matrimonio", "Certificación negativa de ANSES de tu cónyuge"],
      ),
      aportados: [FORMULARIO, "Acta de matrimonio", "Certificación negativa de ANSES de tu cónyuge"],
      focoDictamen: "Dictaminar sobre la procedencia de la asignación",
    }),
    plantillas: [
      {
        tipo: "dictamen",
        nombre: "Dictamen sobre asignación por cónyuge",
        cuerpo: dictamenAsignacion({
          asignacion: "por cónyuge",
          documentacion: [
            "copia del acta de matrimonio expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, con {{familiar}}, DNI {{dni_familiar}}",
            "impresión de consulta de certificación negativa de A.N.S.E.S. correspondiente a {{familiar}}",
          ],
          analisis:
            "respecto de la asignación por cónyuge, el/la agente acredita el vínculo con {{familiar}} a través del acta de matrimonio (fs. {{fs}}). De la certificación negativa de A.N.S.E.S. (fs. {{fs}}) surge que no registra liquidación de asignaciones familiares.",
        }),
        instrucciones: `${INSTRUCCIONES_DICTAMEN} {{en_relacion_a}}: ", respecto de su cónyuge [apellido y nombre], DNI [dni]". Si el/la cónyuge tiene discapacidad, mencioná el CUD sin transcribir diagnóstico. Si el/la cónyuge trabaja ("Sí" en el formulario), sumá el certificado de su empleador de que no percibe asignaciones familiares; si trabaja y no está, no aconsejes hacer lugar: [REVISAR: certificado del empleador]. ${ARTICULOS_A_CONFIRMAR}`,
      },
      {
        tipo: "resolucion",
        nombre: "Resolución de asignación por cónyuge",
        cuerpo: resolucionAlta({
          asignacion: "por cónyuge",
          acredita: ["acta de matrimonio expedida por el Registro de Estado Civil y Capacidad de las Personas, con {{familiar}}, DNI {{dni_familiar}}"],
        }),
        instrucciones: `${INSTRUCCIONES_ALTA} {{en_relacion_a}}: ", en relación a [cónyuge], DNI [dni]". Si el/la cónyuge tiene discapacidad, mencioná el CUD sin transcribir diagnóstico.`,
      },
    ],
  },
]

// ---------------------------------------------------------------------
// Licencias (relevamiento 16/11/2026: notas médicas y maternidad).
// Las lleva el Departamento de Medicina Laboral: entrevista o constatación,
// Formulario 16 (licencia médica, se emite en el sistema de licencias médicas)
// y proyecto de resolución; firma la Dirección; Medicina carga en Civitas.
// Familiar enfermo y familiar con discapacidad pasan además por la Asesoría.
// La situación de revista ya no se agrega: se consulta en Civitas.
// Respuestas del área (02/12/2026): el médico firma primero la aprobación
// y la resolución, y después la Dirección (acá el médico firma la licencia
// médica y visa el proyecto en su paso, y la Dirección firma la resolución);
// el certificado médico queda en el archivo médico y no va al legajo; la
// licencia se registra en Civitas en «Ficha Legajo»; cada prórroga es un
// expediente nuevo del mismo tipo, de hasta 30 días corridos; el 50 % de los
// haberes y las licencias agotadas se informan a Liquidación de Haberes para
// los descuentos. El área admite el pedido por teléfono o por una persona
// autorizada: el sistema todavía no deja iniciar un trámite a nombre de otro.
// La licencia por examen sigue provisoria: no vino en el relevamiento.
// ---------------------------------------------------------------------
const pasoSimple = (nombre: string, area: string, accion: Enum<"accion_paso">, plazo_horas: number): PasoSemilla => ({ nombre, area, accion, plazo_horas })

const FORM16 = "Licencia médica (Formulario 16)"
const CERTIFICADO = "Certificado médico"
const PREOCUPACIONAL =
  "Verificar en Civitas que el/la agente tenga realizado el examen preocupacional: sin él no se emite la nota médica (Decreto N.º 374/79, art. 1º, inc. b)"

const ENCABEZADO_MEDLAB = encabezadoResolucion("Departamento de Medicina Laboral")
// El médico firma primero la aprobación y la resolución; después, la Dirección (respuesta del área del 02/12/2026).
const VISADO_MEDICO = "El médico firma la aprobación (la licencia médica) y visa el proyecto de resolución antes de pasarlo a la Dirección"
const COMPETENCIA_LICENCIAS = "Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 337/77, art. 64;"
const RECAUDO_AGENTE = "a. Condición de agente municipal (según la situación de revista consultada en el sistema Civitas)."
const RECAUDO_TERMINO =
  "Solicitud temporánea por parte del/de la agente (véase la fecha y hora de inicio del expediente electrónico)."
const AGENTE_RESUELVE =
  "{{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, agrupamiento {{agrupamiento}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}"
const INSTRUCCIONES_LICENCIA = [
  INSTRUCCIONES_COMUNES,
  'Expediente RESERVADO: no transcribas diagnósticos ni datos de salud; referí a "la documentación médica obrante".',
  "Las fechas desde y hasta y la cantidad de días salen de la licencia médica (Formulario 16) que emitió el médico auditor; si no están, [COMPLETAR].",
  "La categoría y el agrupamiento salen de la situación de revista de Civitas; si no están en el expediente, [COMPLETAR].",
].join(" ")

const NORMATIVA_LICENCIAS =
  "Decreto N.º 337/EH/77 (régimen de licencias), Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/G/88, y Ordenanza N.º 223/84 (según el Formulario 15). Competencia: Decreto N.º 337/77, art. 64."

/** Paso de Medicina Laboral. */
const pasoMedicina = (nombre: string, accion: Enum<"accion_paso">, controles: string[], revisa: string[], genera: string[], plazo_horas = 24): PasoSemilla => ({
  nombre,
  area: "MEDLAB",
  accion,
  plazo_horas,
  controles,
  revisa,
  genera,
})

/** Cierre de Medicina Laboral: carga en Civitas y en la foja de servicios. No es novedad de haberes. */
const cierreMedicina = (extra: string[] = []): PasoSemilla => ({
  nombre: "Carga en Civitas y cierre",
  area: "MEDLAB",
  accion: "notificacion",
  plazo_horas: 24,
  controles: [
    "Cargar la licencia en Civitas (Ficha Legajo) y en la foja de servicios",
    ...extra,
    "Si corresponde el 50 % de los haberes o se agotaron las licencias, informar a Liquidación de Haberes para los descuentos",
  ],
  revisa: [FIRMADA],
  genera: [],
  permite_subsanacion: false,
  destino_final: CIERRE,
})

/** Circuito digital de las notas médicas: Medicina Laboral → Dirección → Medicina Laboral. */
function circuitoMedico(op: { controles: string[]; aportados: string[]; genera?: string[]; extraCierre?: string[] }): PasoSemilla[] {
  const genera = op.genera ?? [FORM16, RESOLUCION]
  return [
    pasoMedicina(
      "Control médico, licencia y proyecto de resolución",
      "resolucion",
      [...op.controles, CIVITAS_ACTIVO, "Preparar el proyecto de resolución", VISADO_MEDICO],
      op.aportados,
      genera,
    ),
    firma([RESOLUCION, ...genera.filter((g) => g !== RESOLUCION), ...op.aportados.filter((a) => a !== FORMULARIO)]),
    cierreMedicina(op.extraCierre),
  ]
}

/** Resolución de nota médica, sobre el modelo real de familiar enfermo. */
function resolucionNotaMedica(op: { licencia: string; norma: string; recaudos: string[]; otorga: string }) {
  return `${ENCABEZADO_MEDLAB}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, solicita ${op.licencia} respecto de los días {{fecha_desde}} al {{fecha_hasta}}; y

**CONSIDERANDO:**
Que la petición del/de la agente está reglada por ${op.norma};
Que de las constancias de las presentes actuaciones surge que se han cumplido todos los recaudos legales exigidos para la procedencia de la licencia solicitada. A saber:
${[RECAUDO_AGENTE, ...op.recaudos.map((r, i) => `${String.fromCharCode(98 + i)}. ${r}`)].join("\n")}

${COMPETENCIA_LICENCIAS}

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a ${op.otorga} respecto de los días {{fecha_desde}} al {{fecha_hasta}} a ${AGENTE_RESUELVE}, conforme a los considerandos.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`
}

// Cada prórroga es un expediente nuevo del mismo tipo, de hasta 30 días corridos (respuesta del área del 02/12/2026).
const CAMPOS_PRORROGA = [
  campo("prorroga", "¿Es prórroga de una licencia anterior?", "seleccion", { opciones: ["No", "Sí"], obligatorio: false }),
  campo("expediente_anterior", "Expediente de la licencia anterior", "texto", { obligatorio: false, ayuda: "Si es prórroga" }),
]
const CONTROL_PRORROGA = "Si es prórroga, controlar la licencia anterior: cada expediente cubre hasta 30 días corridos"
const CAMPOS_NOTA_MEDICA = [
  ...CAMPOS_PRORROGA,
  campo("fecha_desde", "Desde qué día", "fecha"),
  campo("domicilio_reposo", "Domicilio donde hacés reposo", "texto", { ayuda: "Para la visita domiciliaria de Medicina Laboral" }),
  campo("turno", "Tu turno de trabajo", "seleccion", { opciones: ["Mañana", "Tarde", "Noche", "Rotativo"] }),
  campo("dias_certificado", "Días que indica el certificado", "numero", { obligatorio: false }),
]
const OBSERVACIONES_SALUD = campo("observaciones", "Observaciones", "texto_largo", { obligatorio: false, ayuda: "No incluyas diagnósticos: el certificado ya los contiene" })

// Hora de lactancia pedida en el postparto (campo "solicita_lactancia"): va en la misma resolución, con el texto del
// modelo real del permiso de lactancia (Decreto N.º 337/77, art. 39).
const INSTRUCCIONES_LACTANCIA_POSTPARTO = `Si en el formulario pide también la hora de lactancia ("Sí"): {{y_lactancia}} es ", y permiso de lactancia de una (1) hora diaria"; {{considerando_lactancia}} es "Que la agente hizo uso de la opción legal de gozar del permiso de lactancia previsto en el Decreto N.º 337/77, art. 39 (véase su manifestación a fs. {{fs}});"; {{articulo_lactancia}} es "**Artículo 2º:** CONCEDER a la agente permiso de lactancia de una (1) hora diaria, al inicio o al final de la jornada laboral, durante un (1) año a partir de la finalización de la licencia postparto, por los considerandos que anteceden.", y los artículos siguientes pasan a ser 3º y 4º. Si no la pide ("No"), {{y_lactancia}} queda vacío y se borran las líneas de {{considerando_lactancia}} y de {{articulo_lactancia}}.`

export const TRAMITES_LICENCIAS: TramiteSemilla[] = [
  {
    codigo: "LIC-EXAMEN",
    relevamiento: null,
    nombre: "Licencia por examen",
    descripcion: "Licencia para rendir exámenes en carreras de nivel medio, terciario o universitario.",
    categoria: "Licencias",
    icono: "graduation-cap",
    normativa: "[COMPLETAR por Capital Humano: artículo del Estatuto / régimen de licencias aplicable]",
    plazo_dias: 2,
    linea_base_dias: 35,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: null,
    oficina: null,
    requisitos: [
      req("constancia_inscripcion", "Constancia de inscripción al examen", "Emitida por la institución educativa"),
      req("certificado_rendido", "Certificado de examen rendido", "Podés adjuntarlo después de rendir", false),
    ],
    formulario: [
      campo("institucion", "Institución educativa", "texto"),
      campo("carrera", "Carrera", "texto"),
      campo("materia", "Materia / espacio curricular", "texto"),
      campo("fecha_examen", "Fecha del examen", "fecha"),
      campo("dias_solicitados", "Días de licencia solicitados", "numero", { ayuda: "Incluye el día del examen" }),
    ],
    documentacion_final: ["certificado_rendido"],
    pasos: [
      pasoSimple("Recepción y control de requisitos", "MESA", "recepcion", 8),
      pasoSimple("Control de días disponibles", "LIC", "analisis", 8),
      pasoSimple("Proyecto de resolución", "DESP", "resolucion", 8),
      pasoSimple("Firma de la resolución", "DIR", "firma", 8),
      pasoSimple("Notificación y archivo", "MESA", "notificacion", 8),
    ],
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de licencia por examen",
        cuerpo: `RESOLUCIÓN N.º {{numero_resolucion}}
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, Legajo N.º {{legajo}}, solicita licencia por examen; y

**CONSIDERANDO:**
Que el/la agente acredita su inscripción para rendir la materia {{materia}} de la carrera {{carrera}}, en {{institucion}}, con fecha {{fecha_examen}};
Que la Sección Licencias informa que el/la agente cuenta con días disponibles en el período en curso;
Que corresponde hacer lugar a lo solicitado conforme {{normativa}};

Por ello,

**LA DIRECCIÓN DE CAPITAL HUMANO**
**RESUELVE:**

**ARTÍCULO 1º.-** CONCEDER al/la agente {{agente}}, Legajo N.º {{legajo}}, licencia por examen por el término de {{dias}} día(s) a partir del {{fecha_inicio}}.

**ARTÍCULO 2º.-** El/la agente deberá presentar el certificado de examen rendido dentro de los cinco (5) días hábiles posteriores.

**ARTÍCULO 3º.-** Comuníquese, notifíquese y archívese.`,
        instrucciones:
          "Verificá que la fecha del examen y los días solicitados sean coherentes. Si en el expediente ya consta el certificado de examen rendido, eliminá el artículo 2º. No inventes normativa: dejá el marcador [COMPLETAR].",
      },
    ],
  },

  // 027 — El circuito digital empieza en el encargado de personal de la repartición (recibe el aviso, controla que sea
  // en término y deriva a Medicina Laboral): ese actor no existe todavía en el sistema, así que queda como control de
  // Medicina Laboral. Modelo de resolución del área (art. 18 del Decreto N.º 337/77, 02/12/2026), con la misma
  // estructura para los demás encuadres; sin examen preocupacional no se emite la nota médica (Decreto N.º 374/79).
  {
    codigo: "LIC-ENFERMEDAD",
    relevamiento: "027",
    nombre: "Licencia por enfermedad",
    descripcion: "Justificación de inasistencias por enfermedad, con entrevista en Medicina Laboral.",
    categoria: "Licencias médicas",
    icono: "stethoscope",
    normativa: `${NORMATIVA_LICENCIAS} Enfermedad: arts. 18 a 31 del Decreto N.º 337/EH/77 (art. 18: 30 días por año; art. 19: afecciones de largo tratamiento, 6 meses con goce íntegro y 6 meses al 50 %; art. 30: cada certificación por hasta 30 días, con nueva revisación). El aviso se da hasta 2 horas después del horario de ingreso y la entrevista con el certificado original es hasta las 11 h del día hábil siguiente. Cada prórroga es un expediente nuevo, de hasta 30 días corridos. Sin examen preocupacional no se emite la nota médica (Decreto N.º 374/79, art. 1º, inc. b). [COMPLETAR por Capital Humano: confirmar plazos].`,
    plazo_dias: 2,
    linea_base_dias: LINEA_BASE.notasMedicas,
    prioridad_base: "normal",
    reservado: true,
    pasos_actuales: 6,
    oficina: "Departamento de Medicina Laboral",
    requisitos: [req("certificado_medico", CERTIFICADO, "Llevá el original a la entrevista en Medicina Laboral, hasta las 11 h del día hábil siguiente")],
    formulario: [...CAMPOS_NOTA_MEDICA, OBSERVACIONES_SALUD],
    // El certificado médico queda en el archivo médico: no va al legajo (respuesta del área del 02/12/2026).
    documentacion_final: [],
    pasos: circuitoMedico({
      controles: [
        "Controlar que el aviso haya sido en término (hasta 2 horas después del horario de ingreso; hoy lo controla el encargado de personal de la repartición)",
        "Entrevistar al/a la agente con el certificado original",
        PREOCUPACIONAL,
        "Encuadrar la licencia (arts. 18, 19 o 23) y controlar los días usados en el año",
        "Emitir la licencia médica (Formulario 16) en el sistema de licencias médicas",
        CONTROL_PRORROGA,
      ],
      aportados: [FORMULARIO, CERTIFICADO],
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de licencia por enfermedad",
        cuerpo: `${ENCABEZADO_MEDLAB}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, solicita licencia por enfermedad a partir del {{fecha_desde}}; y

**CONSIDERANDO:**
Que la petición del/de la agente está regida por el Decreto N.º 337/77, arts. {{articulos_licencia}};
Que de las constancias de las actuaciones surge que se han cumplido todos los recaudos legales exigidos para la procedencia de la licencia por enfermedad solicitada. A saber:
a. Condición de agente municipal designado/a en {{planta}} (según la situación de revista consultada en el sistema Civitas).
b. {{derecho_licencia}}
c. Enfermedad del/de la agente constatada por la Dirección de Capital Humano (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).
d. Comunicación temporánea de la enfermedad por parte del/de la agente (véase la fecha y hora de inicio del expediente electrónico).

${COMPETENCIA_LICENCIAS}

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia por enfermedad conforme al Decreto N.º 337/77, art. {{articulo_encuadre}}, con percepción del {{porcentaje_haberes}} de su remuneración desde el {{fecha_desde}} hasta el {{fecha_hasta}}, a ${AGENTE_RESUELVE}, según los considerandos.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`,
        instrucciones: `${INSTRUCCIONES_LICENCIA} Modelo del área para el art. 18 (afecciones o lesiones comunes): {{articulos_licencia}} es "18, 61 y 66"; {{articulo_encuadre}}, "18"; {{porcentaje_haberes}}, "100 %"; y {{derecho_licencia}}, "Derecho del/de la agente de treinta (30) días del año calendario para gozar de licencia por afecciones o lesiones comunes y/u operaciones quirúrgicas menores con percepción íntegra de haberes, de los cuales usó [días usados] días a la fecha de esta Resolución, con lo cual le restan [días restantes] días (véase informe del Departamento de Medicina Laboral a fs. [fs])." {{planta}} es "Planta Permanente", "Planta Interina" o lo que diga la situación de revista. Con otro encuadre (por ejemplo, el art. 19 de largo tratamiento, con el 50 % pasados los primeros 6 meses), mantené la estructura y adecuá los artículos, el derecho, el período y el porcentaje; si el goce no surge del expediente, [REVISAR: goce de haberes]. Cada expediente cubre hasta 30 días corridos: si es prórroga, citá la licencia anterior en el VISTO.`
      },
    ],
  },
  // 023 — Prioridad alta. El certificado médico se presenta en Medicina Laboral (en persona o por alguien autorizado) y
  // queda en la ficha médica. Puede terminar en rechazo. Respuesta del área (02/12/2026): la denuncia ante la ART va solo
  // en el expediente inicial (los primeros 10 días); en los siguientes, el certificado sellado y auditado por la ART; con
  // el alta, su documentación. Rige la Ley N.º 24.557 (no la Ley N.º 9.688). El área pidió nuestra propuesta para las
  // presentaciones posteriores al expediente inicial: hoy cada una es un expediente nuevo que cita al inicial.
  {
    codigo: "LIC-ACCIDENTE",
    relevamiento: "023",
    nombre: "Licencia por accidente de trabajo",
    descripcion: "Licencia por accidente en el trabajo, en el trayecto o por enfermedad profesional.",
    categoria: "Licencias médicas",
    icono: "hard-hat",
    normativa: `${NORMATIVA_LICENCIAS} Accidente de trabajo o enfermedad profesional: art. 28 del Decreto N.º 337/EH/77 (salario íntegro); in itinere, art. 29 (denuncia policial dentro de las 24 horas); art. 30 (certificaciones por hasta 30 días). Régimen de riesgos del trabajo: Ley Nacional N.º 24.557 (reemplaza a la Ley N.º 9.688). La denuncia ante la ART se presenta solo en el expediente inicial, que cubre los primeros 10 días de licencia; en los siguientes, solo el certificado médico sellado y auditado por la ART; con el alta médica, la documentación del alta.`,
    plazo_dias: 3,
    linea_base_dias: LINEA_BASE.accidente,
    prioridad_base: "alta",
    reservado: true,
    pasos_actuales: 6,
    oficina: "Departamento de Medicina Laboral",
    requisitos: [
      req("certificado_medico", CERTIFICADO, "Después del primer trámite, sellado y auditado por la ART. Llevá el original a Medicina Laboral; queda en tu ficha médica"),
      req("denuncia_art", "Denuncia del accidente ante la ART", "Solo en el primer trámite del accidente (cubre los primeros 10 días)", false),
      req("alta_medica", "Documentación del alta médica", "Solo cuando te dieron el alta", false),
      req("constancia_policial", "Denuncia policial", "Solo si el accidente fue en el trayecto: dentro de las 24 horas", false),
    ],
    formulario: [
      campo("tipo_accidente", "Dónde ocurrió", "seleccion", { opciones: ["En el lugar de trabajo", "En el trayecto (in itinere)", "En ocasión del trabajo", "Enfermedad profesional"] }),
      campo("fecha_accidente", "Fecha del accidente", "fecha"),
      campo("expediente_inicial", "Expediente inicial del accidente", "texto", { obligatorio: false, ayuda: "Si ya hiciste el primer trámite por este accidente" }),
      campo("circunstancias", "Cómo ocurrió", "texto_largo", { ayuda: "Lo que pasó, sin datos médicos" }),
      ...CAMPOS_NOTA_MEDICA,
      OBSERVACIONES_SALUD,
    ],
    documentacion_final: [],
    pasos: circuitoMedico({
      controles: [
        "Recibir el certificado original para la ficha médica",
        "Controlar la denuncia a la ART (solo en el expediente inicial) o, en los siguientes, que el certificado esté sellado y auditado por la ART; si fue en el trayecto, la denuncia policial",
        "Encuadrar la licencia (arts. 28 y 29) y emitir la licencia médica (Formulario 16)",
      ],
      aportados: [FORMULARIO, CERTIFICADO],
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de licencia por accidente de trabajo",
        cuerpo: resolucionNotaMedica({
          licencia: "licencia por accidente de trabajo",
          norma: "el Decreto N.º EH-337/77, arts. 28 y 29, la Ley Nacional N.º 24.557 de Riesgos del Trabajo, la Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/88",
          recaudos: [
            "Accidente de trabajo denunciado por el/la agente, ocurrido el {{fecha_accidente}} ({{tipo_accidente}}) (véase la presentación a fs. {{fs}} y la denuncia a fs. {{fs}}).",
            "Incapacidad laboral constatada por el médico auditor del Departamento de Medicina Laboral (véase licencia médica a fs. {{fs}}).",
          ],
          otorga: "la licencia con goce íntegro de sueldo por accidente de trabajo",
        }),
        instrucciones: `${INSTRUCCIONES_LICENCIA} Si es in itinere y no consta la denuncia policial, señalalo con [REVISAR: denuncia policial dentro de las 24 h (art. 29)]. Si no es el expediente inicial, citá el expediente inicial en el VISTO. Sigue la estructura de las notas médicas: validar.`,
      },
    ],
  },
  // 028 — Circuito del relevamiento del 16/11: Medicina Laboral (control e informe) → Asesoría (dictamen; puede
  // observar) → Medicina Laboral (proyecto de resolución) → Dirección (firma) → Medicina Laboral (toma conocimiento del
  // número y la fecha, y carga). Respuesta del área (02/12/2026): se pide declaración jurada del vínculo y alcanza a
  // cualquier persona conviviente; la declaración se hace en el formulario y la presentación va al legajo.
  {
    codigo: "LIC-FAMILIAR-ENFERMO",
    relevamiento: "028",
    nombre: "Licencia por atención de familiar enfermo",
    descripcion: "Licencia con goce de sueldo para atender a un familiar enfermo: hasta 10 días hábiles por año.",
    categoria: "Licencias médicas",
    icono: "hand-heart",
    normativa: `${NORMATIVA_LICENCIAS} Atención de familiar enfermo: art. 50 del Decreto N.º EH-337/77, Ordenanza N.º 936/87 y Decreto Reglamentario N.º 10/88: diez días hábiles por año calendario con percepción íntegra de haberes.`,
    plazo_dias: 2,
    linea_base_dias: LINEA_BASE.notasMedicas,
    prioridad_base: "normal",
    reservado: true,
    pasos_actuales: 6,
    oficina: "Departamento de Medicina Laboral",
    requisitos: [
      req("certificado_medico", "Certificado médico del familiar", "Que indique que requiere tu atención personal"),
    ],
    formulario: [
      ...CAMPOS_FAMILIAR,
      campo("parentesco", "Parentesco", "seleccion", { opciones: ["Cónyuge o conviviente", "Hijo/a", "Padre o madre", "Otra persona conviviente"] }),
      campo("declaracion_jurada", "Declaración jurada del vínculo", "seleccion", {
        opciones: ["Declaro bajo juramento el vínculo y que convivimos"],
        ayuda: "Alcanza a cualquier persona que conviva con vos",
      }),
      campo("fecha_desde", "Desde", "fecha"),
      campo("fecha_hasta", "Hasta", "fecha"),
      OBSERVACIONES_SALUD,
    ],
    documentacion_final: ["presentacion"],
    pasos: [
      pasoMedicina(
        "Control médico e informe",
        "analisis",
        [
          civitasDeclarado("el familiar"),
          CIVITAS_ACTIVO,
          "Controlar el certificado médico del familiar y la necesidad de atención personal",
          "Informar los días usados en el año (hasta 10 días hábiles)",
          "Emitir la licencia médica (Formulario 16)",
        ],
        [FORMULARIO, "Certificado médico del familiar"],
        [FORM16, INFORME_MEDLAB],
      ),
      dictamen([FORMULARIO, "Certificado médico del familiar", INFORME_MEDLAB], "Dictaminar sobre la procedencia de la licencia y el cupo de días"),
      pasoMedicina("Proyecto de resolución", "resolucion", ["Revisar el dictamen", "Preparar el proyecto de resolución en el sentido del dictamen"], [DICTAMEN, INFORME_MEDLAB, FORM16], [RESOLUCION]),
      firma([RESOLUCION, DICTAMEN, INFORME_MEDLAB]),
      cierreMedicina(["Tomar conocimiento del número y la fecha de la resolución"]),
    ],
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de licencia por familiar enfermo",
        cuerpo: resolucionNotaMedica({
          licencia: "licencia con goce de sueldo por atención de familiar enfermo",
          norma: "el Decreto N.º EH-337/77, art. 50, la Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/88",
          recaudos: [
            "Derecho del/de la agente a diez días hábiles por año calendario para gozar de licencia por atención de familiar enfermo con percepción íntegra de haberes, de los cuales usó {{dias_usados}} días a la fecha del pedido que se tramita por el presente expediente, por lo que le restan {{dias_restantes}} días (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).",
            "Enfermedad del familiar del/de la agente que requiere su atención personal (véase la declaración jurada del vínculo y la convivencia en la presentación a fs. {{fs}}, y el informe del Departamento de Medicina Laboral que acredita la enfermedad y la necesidad de asistencia a fs. {{fs}}).",
            `Dictamen de ${ASESORIA} que aconseja hacer lugar a la licencia (véase fs. {{fs}}).`,
            RECAUDO_TERMINO,
          ],
          otorga: "la licencia con goce de sueldo por atención de familiar enfermo",
        }),
        instrucciones: `${INSTRUCCIONES_LICENCIA} Si los días pedidos superan los que le restan en el año, señalalo con [REVISAR: cupo de 10 días hábiles]. Modelo real del área; el recaudo del dictamen se agrega porque el circuito digital pasa por la Asesoría, y los artículos de digitalizar, remitir y archivar se reemplazan por el registro y la notificación electrónica.`,
      },
    ],
  },
  // 024 — Reemplaza a la licencia por hijo/a con discapacidad provisoria. Prioridad alta. Rangos del Formulario 3 (Ord.
  // 5363/24). Al terminar, Medicina Laboral incorpora la documentación del tratamiento que presenta el/la agente. A
  // validar con el área: quién resuelve (hoy redacta la resolución la Secretaría de dependencia; el circuito digital no
  // se la asigna a nadie: acá la prepara la Dirección en el paso de firma), los vínculos alcanzados y el monto del pago
  // especial. Dictámenes en estandarización (Dra. Orellana).
  {
    codigo: "LIC-FAMILIAR-DISC",
    relevamiento: "024",
    nombre: "Licencia especial por familiar con discapacidad",
    descripcion: "Licencia o pago especial para acompañar el tratamiento de un hijo/a o cónyuge con discapacidad.",
    categoria: "Licencias médicas",
    icono: "heart-handshake",
    normativa:
      "Ordenanza N.º 5363/24 (licencia y asignación especial por hijo/a o cónyuge con discapacidad), art. 4º, de aplicación al personal de todas las reparticiones excepto la Dirección de Educación. Según el Formulario 3: licencia especial de 30 a 90 días por tratamiento dentro de la provincia o de 30 a 180 días fuera de la provincia, o pago especial; agotada la licencia con goce de haberes, se otorga sin goce hasta 60 días por tratamiento dentro de la provincia o 120 días fuera. Al terminar, el/la agente presenta en Medicina Laboral los certificados de los tratamientos realizados. [COMPLETAR por Capital Humano: monto del pago especial y vínculos alcanzados]. Ley 26.378 (Convención sobre los Derechos de las Personas con Discapacidad).",
    plazo_dias: 5,
    linea_base_dias: LINEA_BASE.notasMedicas,
    prioridad_base: "alta",
    reservado: true,
    pasos_actuales: 9,
    oficina: "Departamento de Medicina Laboral",
    requisitos: [
      req("cud", "Certificado Único de Discapacidad (CUD)", "Vigente"),
      req(
        "certificado_medico",
        CERTIFICADO,
        "Que indique si el tratamiento es dentro o fuera de la provincia, que requiere tu atención personal y permanente, y el tipo de tratamiento",
      ),
      req(
        "plan_terapeutico",
        "Historia clínica y plan de tratamiento",
        "Emitidos por los profesionales que atienden a tu familiar; si la discapacidad es neurológica, también la historia clínica del pediatra o neurólogo",
      ),
      req("acta_vinculo", "Acta de nacimiento o de matrimonio o unión convivencial", "La que acredita el parentesco"),
      req("copia_dni_familiar", "DNI del familiar", "Copia"),
      req("ddjj_grupo_familiar", "Declaración jurada de grupo familiar conviviente (Formulario 22)", undefined, false),
    ],
    // Formularios 22 y 3: los datos del agente salen del perfil; el motivo (días y/o pago) pasa a ser un campo.
    formulario: [
      campo("vinculo", "Vínculo", "seleccion", { opciones: ["Hijo/a", "Cónyuge o conviviente"] }),
      ...CAMPOS_FAMILIAR,
      campo("fecha_nacimiento", "Fecha de nacimiento del familiar", "fecha"),
      campo("convive", "¿Convive con vos?", "seleccion", { opciones: ["Sí", "No"] }),
      campo("solicita", "Qué pedís", "seleccion", { opciones: ["Días de licencia", "Pago especial", "Días de licencia y pago especial"] }),
      campo("lugar_tratamiento", "Dónde es el tratamiento", "seleccion", {
        opciones: ["Dentro de la provincia", "Fuera de la provincia"],
        ayuda: "Dentro de la provincia, de 30 a 90 días; fuera, de 30 a 180 días",
      }),
      campo("goce", "Goce de haberes", "seleccion", {
        opciones: ["Con goce de haberes", "Sin goce de haberes"],
        ayuda: "Sin goce, solo si ya agotaste la licencia con goce: hasta 60 días dentro de la provincia o 120 fuera",
      }),
      campo("fecha_desde", "Desde", "fecha"),
      campo("fecha_hasta", "Hasta", "fecha"),
      campo("vencimiento_cud", "Vencimiento del CUD", "fecha"),
      OBSERVACIONES_SALUD,
    ],
    documentacion_final: ["cud"],
    pasos: [
      pasoMedicina(
        "Evaluación e informe médico",
        "analisis",
        [
          civitasDeclarado("el familiar"),
          PREOCUPACIONAL,
          CIVITAS_ACTIVO,
          "Controlar la documentación que acredita el parentesco",
          "Controlar si el/la agente ya usó este beneficio",
          "Evaluar al familiar y encuadrar el pedido (art. 4º; dentro o fuera de la provincia, con o sin goce) e informar con recomendación",
          "Controlar el CUD y su vencimiento",
        ],
        [FORMULARIO, "Certificado Único de Discapacidad (CUD)", CERTIFICADO, "Historia clínica y plan de tratamiento"],
        [INFORME_MEDLAB],
        48,
      ),
      dictamen([FORMULARIO, "Certificado Único de Discapacidad (CUD)", CERTIFICADO, INFORME_MEDLAB], "Dictaminar sobre la procedencia de la licencia especial"),
      {
        nombre: "Proyecto, control y firma de la resolución",
        area: "DIR",
        accion: "firma",
        plazo_horas: 24,
        controles: ["Preparar el proyecto de resolución en el sentido del dictamen", "Controlar y firmar (el número y la fecha se asignan al firmar)"],
        revisa: [DICTAMEN, INFORME_MEDLAB, "Certificado Único de Discapacidad (CUD)"],
        genera: [RESOLUCION, FIRMADA],
        permite_subsanacion: false,
      },
      cierreMedicina([
        "Registrar en Civitas el código de la licencia (D14 con goce, D16 sin goce)",
        "Incorporar al expediente la documentación respaldatoria del tratamiento que presente el/la agente",
        "Indicar al/a la agente que, al terminar la licencia, acredite los tratamientos para la constancia de conclusión",
      ]),
    ],
    plantillas: [
      {
        tipo: "informe",
        nombre: "Informe de Medicina Laboral (familiar con discapacidad)",
        cuerpo: `Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha}}

A: Asesoría Legal
De: Departamento de Medicina Laboral

REF.: Expte. N.º {{numero_expediente}}.-

Atento al pedido solicitado y evaluado/a {{familiar}}, D.N.I. N.º {{dni_familiar}}, {{vinculo}} del/de la agente {{agente}}, N.º {{legajo}}, dependiente de {{dependencia}}, este Departamento de Medicina Laboral determina que existen las discapacidades descriptas en el certificado médico adjunto a las presentes actuaciones, las cuales son {{caracter_discapacidad}}.
A fs. {{fs}} consta informe (historia clínica, estudios y plan de tratamiento) emitido por los profesionales intervinientes.
Cabe destacar que el presente pedido debe encuadrarse, según nuestro criterio, en las disposiciones del artículo 4º inc. {{inciso}}; el tratamiento se realizará {{lugar_tratamiento}}, y a fs. {{fs}} consta CUD con fecha de actualización {{vencimiento_cud}}.
El/la agente hará uso de los días de licencia según necesidad; serán auditados y autorizados por el Departamento de Medicina Laboral a través del sistema de licencias médicas.
Al finalizar el período de licencia otorgado, el/la agente deberá acreditar ante este Departamento la documentación de las medidas de rehabilitación y prestaciones realizadas que justifiquen su uso para los fines invocados, a fin de emitir la constancia de conclusión del presente expediente.
Atentamente.-`,
        instrucciones:
          'Expediente RESERVADO: no transcribas diagnósticos; el carácter de la discapacidad es "parcial" o "total" y "transitoria" o "permanente", según el certificado. Usá "con discapacidad", nunca "discapacitado". Si el inciso del art. 4º no surge de la evaluación, [COMPLETAR: inciso]. Modelo real del área.',
      },
      {
        tipo: "dictamen",
        nombre: "Dictamen sobre licencia especial por familiar con discapacidad",
        cuerpo: `${encabezadoDictamen("LICENCIA ESPECIAL POR FAMILIAR CON DISCAPACIDAD")}

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, solicita licencia especial por {{vinculo}} con discapacidad, {{familiar}}, DNI {{dni_familiar}}.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud del/de la agente;
A fs. {{fs}}, obran el Certificado Único de Discapacidad, el certificado médico y el plan de tratamiento;
A fs. {{fs}}, obra el informe del Departamento de Medicina Laboral;
Se consultó en el sistema Civitas la situación de revista del/de la agente.

La normativa aplicable es la Ordenanza N.º 5363/24, art. 4º.

Análisis.-
{{analisis}}

Por ello, y conforme a lo considerado, se aconseja {{conclusion}}.

Tal es mi dictamen.`,
        instrucciones: `${INSTRUCCIONES_DICTAMEN} Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "con discapacidad", nunca "discapacitado". Priorizá la continuidad del tratamiento. Sin modelo del área: los dictámenes de discapacidad están en estandarización; validar.`,
      },
      {
        tipo: "resolucion",
        nombre: "Resolución de licencia especial por familiar con discapacidad",
        cuerpo: `${ENCABEZADO_MEDLAB}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, solicita licencia especial por {{vinculo}} con discapacidad, {{familiar}}, DNI {{dni_familiar}}; y

**CONSIDERANDO:**
Que la petición del/de la agente está reglada por la Ordenanza N.º 5363/24, art. 4º;
Que a fs. {{fs}}, obra el informe del Departamento de Medicina Laboral, que encuadra el pedido en el art. 4º inc. {{inciso}}, con tratamiento {{lugar_tratamiento}};
Que a fs. {{fs}}, obra dictamen de ${ASESORIA}, aconsejando {{sentido_dictamen}};
Que se consultó en el sistema Civitas la situación de revista del/de la agente;

${COMPETENCIA_LICENCIAS}

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia especial {{con_sin_goce}} por {{vinculo}} con discapacidad desde el {{fecha_desde}} hasta el {{fecha_hasta}} a ${AGENTE_RESUELVE}, conforme a los considerandos.

**Artículo 2º:** Hacer saber al/a la agente que, al finalizar la licencia, deberá acreditar ante el Departamento de Medicina Laboral las prestaciones realizadas.

**Artículo 3º:** ${ART_REGISTRO}

**Artículo 4º:** ${ART_NOTIFICACION}`,
        instrucciones: `${INSTRUCCIONES_LICENCIA} Usá "con discapacidad", nunca "discapacitado". {{con_sin_goce}} sale del campo "Goce de haberes" ("con goce de haberes" o "sin goce de haberes"). Controlá que los días estén dentro del rango del lugar del tratamiento (con goce: de 30 a 90 días dentro de la provincia o de 30 a 180 fuera; sin goce: hasta 60 o 120); si no, [REVISAR: rango de días]. Si el pedido es el pago especial, [COMPLETAR: alcance del pago especial]. Sin modelo del área: hoy la resolución la redacta la Secretaría de dependencia; validar competencia.`,
      },
    ],
  },
  // 026 (preparto) y 025 (postparto) — El relevamiento del 16/11 los separa en dos trámites. La hora de lactancia es un
  // campo del postparto ("solicita o no hora de lactancia"): si la pide, la resolución del postparto la concede en un
  // artículo propio (como el nacimiento con la asignación por hijo/a: una resolución, sin migración). El permiso de
  // lactancia aparte queda para quien no la pidió en el postparto. Solo para agentes mujeres ("no debe aparecer a los
  // hombres"): se ofrecen según el sexo cargado de Civitas (`solo_sexo`, migración 002100). Respuesta del área
  // (02/12/2026): 30 días de preparto y 150 de postparto (180 corridos); parto antes del preparto, solo los 150; durante
  // el preparto, los días que faltan pasan al postparto; parto múltiple, 10 días más; planta y contratados por igual. La
  // lactancia es una hora al inicio o al final de la jornada durante un año desde que termina la licencia. No están en el
  // catálogo la paternidad, que tramita directamente Registro (03/12/2026). La adopción va en su propio trámite (LIC-ADOPCION).
  {
    codigo: "MAT-PREPARTO",
    solo_sexo: "F",
    relevamiento: "026",
    nombre: "Licencia por maternidad (preparto)",
    descripcion: "Licencia por maternidad antes del parto. Después del parto se pide la licencia postparto.",
    categoria: "Licencias médicas",
    icono: "heart-pulse",
    normativa: `${NORMATIVA_LICENCIAS} Maternidad: Decreto N.º 337/77, arts. 32 a 38, y su modificatoria, Ordenanza N.º 223/84, art. 1º. Requisitos: antigüedad mínima en el municipio superior a un mes y más de seis meses en cualquier actividad en relación de dependencia en los doce meses anteriores a la iniciación del último empleo. Duración (respuesta del área): 30 días de preparto y 150 de postparto, 180 días corridos en total; si el parto es antes del preparto, solo los 150 días de postparto; si es durante el preparto, los días que faltan se suman al postparto; en el parto múltiple, 10 días más de postparto. Rige para el personal de planta y el contratado.`,
    plazo_dias: 3,
    linea_base_dias: LINEA_BASE.notasMedicas,
    prioridad_base: "alta",
    reservado: true,
    pasos_actuales: 6,
    oficina: "Departamento de Medicina Laboral",
    requisitos: [req("certificado_medico", "Certificado médico con fecha probable de parto")],
    formulario: [
      campo("fecha_desde", "Desde qué día", "fecha"),
      campo("fecha_probable_parto", "Fecha probable de parto", "fecha"),
      campo("dias_reduccion", "Días de preparto que pasás al postparto", "numero", { obligatorio: false, ayuda: "Si optás por reducir el preparto" }),
      OBSERVACIONES_SALUD,
    ],
    // El certificado médico queda en el archivo médico: no va al legajo (respuesta del área del 02/12/2026).
    documentacion_final: [],
    pasos: circuitoMedico({
      controles: [
        "Constatar el embarazo y la fecha probable de parto",
        "Controlar la antigüedad (más de un mes en el municipio y más de seis meses en los doce anteriores al último empleo)",
        "Emitir la licencia médica (Formulario 16)",
      ],
      aportados: [FORMULARIO, "Certificado médico con fecha probable de parto"],
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de licencia por maternidad (preparto)",
        cuerpo: `${ENCABEZADO_MEDLAB}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual la agente {{agente}}, afiliada N.º {{legajo}}, solicita licencia por maternidad a partir del {{fecha_desde}}{{opcion_reduccion}}; y

**CONSIDERANDO:**
Que la petición de la agente está reglada por el Decreto N.º 337/77, arts. 32 a 38, y su modificatoria, la Ordenanza N.º 223/84, art. 1º;
Que de las constancias de las presentes actuaciones surge que se han cumplido todos los recaudos legales exigidos para la procedencia de la licencia solicitada. A saber:
${RECAUDO_AGENTE}
b. Antigüedad mínima en el municipio superior a un mes (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).
c. Antigüedad mínima en cualquier actividad en relación de dependencia superior a seis meses en el transcurso de los doce meses anteriores a la fecha de iniciación del último empleo (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).
d. Embarazo constatado por la Dirección de Capital Humano (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).

${COMPETENCIA_LICENCIAS}

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia por maternidad (preparto) con goce de sueldo a ${AGENTE_RESUELVE}, a partir del {{fecha_desde}} hasta el {{fecha_hasta}}, conforme a los considerandos.

**Artículo 2º:** Hacer saber a la agente que, producido el parto, deberá iniciar la licencia por maternidad (postparto) con el acta de nacimiento.

**Artículo 3º:** ${ART_REGISTRO}

**Artículo 4º:** ${ART_NOTIFICACION}`,
        instrucciones: `${INSTRUCCIONES_LICENCIA} {{opcion_reduccion}}: si la agente opta por reducir el preparto, ", manifestando que opta por la reducción del período preparto en [N] días a fin de que sean adicionados al período postparto en la misma extensión"; si no, nada. Modelo real del área (lo firmaron la Coordinación de Medicina Laboral y la Directora).`,
      },
    ],
  },
  {
    codigo: "MAT-POSTPARTO",
    solo_sexo: "F",
    relevamiento: "025",
    nombre: "Licencia por maternidad (postparto)",
    descripcion: "Licencia por maternidad después del parto, con el acta de nacimiento. En el mismo trámite se pide la hora de lactancia.",
    categoria: "Licencias médicas",
    icono: "baby",
    normativa: `${NORMATIVA_LICENCIAS} Maternidad: Decreto N.º E-H 337/77, art. 32 y siguientes, y su modificatoria, Ordenanza N.º 223/84. Permiso de lactancia: Decreto N.º 337/77, art. 39: una hora al inicio o al final de la jornada, durante un año desde que termina la licencia. Duración (respuesta del área): 30 días de preparto y 150 de postparto, 180 días corridos en total; si el parto es antes del preparto, solo los 150 días de postparto; si es durante el preparto, los días que faltan se suman al postparto; en el parto múltiple, 10 días más de postparto. Rige para el personal de planta y el contratado. Se presentan el certificado de nacido vivo y el acta de nacimiento.`,
    plazo_dias: 3,
    linea_base_dias: LINEA_BASE.notasMedicas,
    prioridad_base: "alta",
    reservado: true,
    pasos_actuales: 6,
    oficina: "Departamento de Medicina Laboral",
    // Respuesta del área (02/12/2026): certificado de nacido vivo y acta de nacimiento. El certificado queda en el archivo
    // médico; al legajo va el acta.
    requisitos: [req("certificado_nacido_vivo", "Certificado de nacido vivo"), req("acta_nacimiento", "Acta de nacimiento del hijo/a")],
    formulario: [
      ...CAMPOS_HIJO,
      campo("fecha_desde", "Desde qué día", "fecha"),
      campo("resolucion_preparto", "Resolución de la licencia preparto", "texto", { obligatorio: false, ayuda: "Si la tuviste: número de resolución o de expediente" }),
      campo("solicita_lactancia", "¿Pedís también la hora de lactancia?", "seleccion", {
        opciones: ["Sí", "No"],
        ayuda: "Una hora al inicio o al final de tu jornada, durante un año desde que termina la licencia postparto. Va en la misma resolución.",
      }),
      OBSERVACIONES_SALUD,
    ],
    documentacion_final: ["acta_nacimiento"],
    pasos: circuitoMedico({
      controles: [
        "Controlar el certificado de nacido vivo, el acta de nacimiento y la resolución de preparto, si la hubo",
        "Emitir la licencia médica (Formulario 16): 150 días de postparto, más los de preparto que no se gozaron y 10 días más si el parto fue múltiple",
        "Revisar si la agente pidió la hora de lactancia: si la pidió, va en la misma resolución, en un artículo propio",
      ],
      aportados: [FORMULARIO, "Certificado de nacido vivo", "Acta de nacimiento del hijo/a"],
      extraCierre: ["Si se concedió la hora de lactancia, registrar en Civitas la reducción horaria por lactancia"],
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de licencia por maternidad (postparto)",
        cuerpo: `${ENCABEZADO_MEDLAB}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual la agente {{agente}}, afiliada N.º {{legajo}}, solicita licencia postparto a partir del {{fecha_desde}} al {{fecha_hasta}}, con goce de sueldo{{y_lactancia}}; y

**CONSIDERANDO:**
Que la petición de la agente está reglada por el Decreto N.º E-H 337/77, artículo 32 y subsiguientes, y su modificatoria, la Ordenanza N.º 223/84;
Que la Dirección de Capital Humano emitió la Resolución N.º {{resolucion_preparto}} otorgando licencia por maternidad (preparto) a partir del {{desde_preparto}};
Que la agente adjuntó el acta de nacimiento de {{familiar}}, por lo cual corresponde conceder la licencia por maternidad (postparto) por el tiempo restante;
{{considerando_lactancia}}
Que se ha dado cumplimiento a los requisitos de tiempo y forma establecidos por la norma vigente;

Por ello, y de conformidad con las facultades conferidas por el artículo 64 del Decreto N.º E-H 337/77;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia por maternidad (postparto) con goce de sueldo a ${AGENTE_RESUELVE}, a partir del {{fecha_desde}} al {{fecha_hasta}}, por los considerandos que anteceden.

{{articulo_lactancia}}

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`,
        instrucciones: `${INSTRUCCIONES_LICENCIA} Si no hubo licencia preparto (parto anticipado), eliminá el considerando de la resolución de preparto. ${INSTRUCCIONES_LACTANCIA_POSTPARTO} Modelo real del área.`,
      },
    ],
  },
  {
    codigo: "MAT-LACTANCIA",
    solo_sexo: "F",
    // En el relevamiento del 16/11 la hora de lactancia se pide en el formulario del postparto (025), y va en esa
    // resolución. Este trámite queda para quien no la pidió en el postparto.
    relevamiento: "025",
    nombre: "Permiso de lactancia",
    descripcion:
      "Una hora al inicio o al final de tu jornada, durante un año desde que termina la licencia postparto. Si ya la pediste en la licencia postparto, no hace falta: va en esa resolución.",
    categoria: "Licencias médicas",
    icono: "milk",
    normativa: `${NORMATIVA_LICENCIAS} Permiso de lactancia: Decreto N.º 337/77, art. 39: una hora al inicio o al final de la jornada laboral, durante un año desde que termina la licencia postparto.`,
    plazo_dias: 3,
    linea_base_dias: LINEA_BASE.notasMedicas,
    prioridad_base: "normal",
    reservado: true,
    // El relevamiento cuenta los pasos de toda la maternidad en preparto y postparto.
    pasos_actuales: null,
    oficina: "Departamento de Medicina Laboral",
    // La manifestación de la agente es la presentación del formulario.
    requisitos: [],
    formulario: [
      ...CAMPOS_HIJO,
      campo("fecha_desde", "Desde qué día", "fecha", { ayuda: "En general, al terminar la licencia postparto" }),
      campo("resoluciones_previas", "Resoluciones de preparto y postparto", "texto", { obligatorio: false, ayuda: "Número de resolución o de expediente" }),
      OBSERVACIONES,
    ],
    documentacion_final: [],
    pasos: circuitoMedico({
      controles: ["Controlar las resoluciones de preparto y postparto, y que la de postparto no haya concedido ya la hora de lactancia"],
      aportados: [FORMULARIO],
      genera: [RESOLUCION],
      extraCierre: ["Registrar la reducción horaria por lactancia en Civitas"],
    }),
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de permiso de lactancia",
        cuerpo: `${ENCABEZADO_MEDLAB}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual la agente {{agente}}, afiliada N.º {{legajo}}, solicita permiso por lactancia de una (1) hora diaria a partir del {{fecha_desde}}; y

**CONSIDERANDO:**
Que la petición de la agente está reglada por el Decreto N.º 337/77, art. 39;
Que la Dirección de Capital Humano otorgó licencia por maternidad preparto por Resolución N.º {{resolucion_preparto}} y postparto por Resolución N.º {{resolucion_postparto}};
Que la agente hizo uso de la opción legal de gozar del permiso de lactancia (véase su manifestación a fs. {{fs}});
Que se ha dado cumplimiento en tiempo y forma a los requisitos determinados por la normativa vigente;

Por ello, y en ejercicio de las facultades conferidas por el Decreto N.º E-H 337/77, art. 64;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** CONCEDER permiso de lactancia de una (1) hora diaria, al inicio o al final de la jornada laboral, a partir del {{fecha_desde}} y durante un (1) año desde la finalización de la licencia postparto, a la agente ${AGENTE_RESUELVE}, por los considerandos que anteceden.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`,
        instrucciones: `${INSTRUCCIONES_COMUNES} Si no constan las resoluciones de preparto o postparto, eliminá lo que falte o marcá [COMPLETAR]. Modelo real del área.`,
      },
    ],
  },
  // Adopción — El área pidió sumarla (03/12/2026) con las etapas, la documentación y los plazos que informó el 02/12:
  // 30 días de vinculación y 150 días corridos de guarda desde la notificación de la resolución judicial, con 10 días
  // más si son dos o más niños/as. Planta y contratados por igual. Como la paternidad, que tramita directamente
  // Registro, la licencia la lleva el Departamento de Registro: control y proyecto → Dirección (firma) → carga en
  // Civitas. A validar con el área: la oficina, la documentación de cada etapa y el artículo aplicable.
  {
    codigo: "LIC-ADOPCION",
    relevamiento: null,
    nombre: "Licencia por adopción",
    descripcion:
      "Licencia para la vinculación (30 días) y para la guarda con fines de adopción (150 días corridos desde que te notifican la resolución judicial; 10 días más si son dos o más niños/as).",
    categoria: "Licencias",
    icono: "baby",
    normativa:
      "Decreto N.º 337/EH/77 (régimen de licencias). Adopción (respuesta del área del 02/12/2026): 30 días de vinculación y 150 días corridos de guarda desde la notificación de la resolución judicial, con 10 días adicionales si son dos o más niños/as. Rige para el personal de planta y el contratado. Competencia: Decreto N.º 337/77, art. 64. [COMPLETAR por Capital Humano: artículo aplicable y documentación de cada etapa].",
    plazo_dias: 3,
    linea_base_dias: null,
    prioridad_base: "alta",
    reservado: true,
    pasos_actuales: null,
    oficina: "Departamento de Registro",
    requisitos: [req("resolucion_judicial", "Resolución judicial", "La de vinculación o la de guarda con fines de adopción, con la constancia de notificación")],
    formulario: [
      campo("etapa", "Etapa", "seleccion", { opciones: ["Vinculación (30 días)", "Guarda con fines de adopción (150 días)"] }),
      campo("fecha_notificacion", "Fecha en que te notificaron la resolución judicial", "fecha"),
      campo("cantidad_ninos", "Cantidad de niños/as", "numero", { ayuda: "Si son dos o más, corresponden 10 días más" }),
      campo("fecha_desde", "Desde qué día", "fecha"),
      OBSERVACIONES,
    ],
    documentacion_final: [],
    pasos: [
      {
        nombre: "Control y proyecto de resolución",
        area: "REG",
        accion: "resolucion",
        plazo_horas: 24,
        controles: [
          "Controlar la resolución judicial y la fecha de notificación",
          "Calcular los días: 30 de vinculación, o 150 corridos de guarda desde la notificación; 10 más si son dos o más niños/as",
          CIVITAS_ACTIVO,
          "Preparar el proyecto de resolución",
        ],
        revisa: [FORMULARIO, "Resolución judicial"],
        genera: [RESOLUCION],
      },
      firma([RESOLUCION, "Resolución judicial"]),
      {
        nombre: "Carga en Civitas y cierre",
        area: "REG",
        accion: "notificacion",
        plazo_horas: 24,
        controles: ["Tomar conocimiento del número y la fecha de la resolución", "Cargar la licencia en Civitas (Ficha Legajo)"],
        revisa: [FIRMADA],
        genera: [],
        permite_subsanacion: false,
        destino_final: CIERRE,
      },
    ],
    plantillas: [
      {
        tipo: "resolucion",
        nombre: "Resolución de licencia por adopción",
        cuerpo: `${encabezadoResolucion("Departamento de Registro")}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, solicita licencia por adopción, en la etapa de {{etapa}}, a partir del {{fecha_desde}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra la resolución judicial de {{etapa}}, notificada al/a la agente el {{fecha_notificacion}};
Que corresponden {{dias}} días corridos de licencia{{dias_adicionales}};
Que se consultó en el sistema Civitas la situación de revista del/de la agente;

${COMPETENCIA_LICENCIAS}

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia por adopción, en la etapa de {{etapa}}, por {{dias}} días corridos desde el {{fecha_desde}} hasta el {{fecha_hasta}}, a ${AGENTE_RESUELVE}, conforme a los considerandos.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`,
        instrucciones: `${INSTRUCCIONES_LICENCIA} {{etapa}} es "vinculación" o "guarda con fines de adopción" según el formulario. {{dias}}: 30 en la vinculación; 150 en la guarda, corridos desde la notificación de la resolución judicial; {{dias_adicionales}} es ", más diez (10) días por tratarse de dos o más niños/as" si la cantidad es 2 o más (y {{dias}} suma esos 10); si no, queda vacío. {{fecha_hasta}} sale de sumar los días a {{fecha_desde}}. No transcribas datos de los niños/as más allá de lo necesario. Sin modelo del área: validar.`,
      },
    ],
  },
]

// ---------------------------------------------------------------------
// Datos del agente (relevamiento 16/11/2026)
// ---------------------------------------------------------------------
// 021 — Cambio de domicilio: lo controla el Departamento de Higiene y Seguridad, que revisa el recorrido que el agente
// marca en el mapa (cobertura de accidentes in itinere). No lleva resolución: cierra sin resolución (migración 001600)
// y el formulario completado va al legajo. Con API de Civitas, el registro sería automático. Respuesta del área
// (02/12/2026): Ordenanza N.º 731/82, arts. 51 a 55; no hay plazo para informar el cambio; si el recorrido no es
// razonable, Higiene y Seguridad lo devuelve al agente (en el sistema, lo observa) o le consulta.
export const TRAMITES_DATOS: TramiteSemilla[] = [
  {
    codigo: "CAMBIO-DOMICILIO",
    relevamiento: "021",
    nombre: "Cambio de domicilio",
    descripcion: "Actualizá tu domicilio y marcá en el mapa el recorrido hasta tu lugar de trabajo: es el que cubre un accidente en el trayecto.",
    categoria: "Datos personales",
    icono: "map-pin",
    normativa:
      "Ordenanza N.º 731/82 de Procedimiento Administrativo (Libro XI del Digesto Municipal), Título VIII, Sección II, «Constitución y denuncia de domicilio», arts. 51 a 55. No hay un plazo fijado para informar el cambio, pero el domicilio real tiene que estar al día para recibir notificaciones, las auditorías médicas domiciliarias y demás actuaciones. El recorrido declarado entre el domicilio y el lugar de trabajo es el que se tiene en cuenta ante un accidente en el trayecto (in itinere); si no es razonable, Higiene y Seguridad lo devuelve para que lo corrijas o te consulta.",
    plazo_dias: 5,
    linea_base_dias: LINEA_BASE.cambioDomicilio,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 4,
    oficina: "Departamento de Higiene y Seguridad",
    requisitos: [],
    formulario: [
      campo("domicilio_nuevo", "Nuevo domicilio", "texto", { ayuda: "Calle, número, piso y departamento" }),
      campo("barrio_localidad", "Barrio y localidad", "texto"),
      campo("desde", "Desde cuándo vivís ahí", "fecha"),
      campo("lugar_trabajo", "Dirección de tu lugar de trabajo", "texto", { ayuda: "Donde prestás servicios" }),
      campo("recorrido", "Recorrido de tu casa al trabajo", "recorrido", {
        ayuda: "Tocá el mapa para marcar tu casa, las esquinas por donde pasás y tu lugar de trabajo, en ese orden",
      }),
      OBSERVACIONES,
    ],
    documentacion_final: ["presentacion"],
    pasos: [
      {
        nombre: "Control del recorrido y registro",
        area: "HYS",
        accion: "notificacion",
        plazo_horas: 48,
        controles: [
          "Controlar el recorrido marcado en el mapa: que una el domicilio con el lugar de trabajo por un camino razonable (si no lo es, observarlo para que el/la agente lo corrija o le consulte)",
          "Registrar el nuevo domicilio y el recorrido en Civitas",
          CIVITAS_ACTIVO,
        ],
        revisa: [FORMULARIO],
        genera: [],
        destino_final: "Notificación electrónica al agente; el formulario con el recorrido va a su legajo digital",
      },
    ],
    plantillas: [],
  },
  // 022 — Certificado de trabajo e ingresos (Departamento de Registro). Respuestas del área: el 02/12/2026 rectificó que
  // Registro ya emite «certificados de ingresos» con su programa «Emisión de Certificados de Ingresos» (legajo,
  // período, ante quién y observaciones; trae remuneraciones, descuentos y neto, con numeración propia), y la
  // integración se consulta a la DITEC; el 03/12 aceptó como solución provisoria que el/la agente lo pida acá y Registro
  // adjunte el PDF de su programa, con la firma del funcionario autorizado antes de entregarlo. Se usa la emisión con
  // firma autorizada (migración 001900): la Dirección autoriza una vez con su clave en "Mi firma"; Registro adjunta el
  // PDF y usa «Emitir certificado» (migración 002300: sin el PDF no sale); el certificado firmado identifica el PDF por
  // su huella SHA-256, cierra el trámite y el/la agente lo descarga con el PDF. Lo redacta el sistema, sin IA. A validar
  // con el área: si va al legajo.
  {
    codigo: "CERT-TRABAJO",
    relevamiento: "022",
    emision_automatica: true,
    emision_adjunto: "certificado_ingresos",
    nombre: "Certificado de trabajo e ingresos",
    descripcion:
      "Constancia de que trabajás en la Municipalidad, con el detalle de tus haberes del mes que elijas. La genera el Departamento de Registro, sale firmada por la Dirección y la descargás desde tu trámite.",
    categoria: "Certificados",
    icono: "briefcase-business",
    normativa:
      "Certificado de ingresos que emite el Departamento de Registro con el programa «Emisión de Certificados de Ingresos»: datos laborales, remuneraciones y descuentos del período pedido e importe neto, con numeración propia. Sale con la firma electrónica de la autoridad de la Dirección de Capital Humano, autorizada para estos certificados, y un código y QR de verificación. Pendiente con el área: si va al legajo y cómo se integra el programa (consulta a la DITEC).",
    plazo_dias: 2,
    linea_base_dias: null,
    prioridad_base: "normal",
    reservado: false,
    pasos_actuales: 3,
    oficina: "Departamento de Registro",
    requisitos: [],
    formulario: [
      campo("periodo", "Período de los haberes", "texto", { ayuda: "Mes y año, por ejemplo 10/2026" }),
      campo("presentar_ante", "¿Ante quién lo vas a presentar?", "texto", {
        obligatorio: false,
        ayuda: "Por ejemplo, un banco o una institución",
      }),
      OBSERVACIONES,
    ],
    documentacion_final: [],
    pasos: [
      {
        nombre: "Emisión del certificado",
        area: "REG",
        accion: "analisis",
        plazo_horas: 24,
        instrucciones:
          "Generá el certificado en «Emisión de Certificados de Ingresos» con el legajo, el período, ante quién se presenta y las observaciones del pedido, adjuntá el PDF con «Adjuntar» y tocá «Emitir certificado»: sale con la firma autorizada de la Dirección y el QR, se cierra el trámite y se avisa al agente. Si no figura activo/a en Civitas, lo archiva un responsable del área con el motivo (en «⋯»).",
        controles: [
          CIVITAS_ACTIVO,
          "Generar el certificado en «Emisión de Certificados de Ingresos» con el legajo, el período, ante quién se presenta y las observaciones del pedido",
        ],
        revisa: [FORMULARIO],
        genera: [CERTIFICADO_INGRESOS, "Certificado de trabajo firmado"],
        permite_subsanacion: true,
        destino_final: "El/la agente descarga el certificado firmado (con QR) y el PDF de ingresos desde su trámite",
      },
    ],
    plantillas: [
      {
        tipo: "certificado",
        nombre: "Certificado de trabajo e ingresos",
        cuerpo: `CERTIFICADO DE TRABAJO E INGRESOS N.º {{numero_certificado}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Registro
San Miguel de Tucumán, {{fecha_certificado}}

La Dirección de Capital Humano de la Municipalidad de San Miguel de Tucumán **CERTIFICA** que {{agente}}, C.U.I.L. N.º {{cuil}}, afiliado/a N.º {{legajo}}, presta servicios en esta Municipalidad{{desde_ingreso}}{{situacion_revista}}{{categoria}}{{dependencia}}{{reparticion}}, y que se acompaña su certificado de ingresos del período {{periodo}}, generado por el Departamento de Registro con el programa «Emisión de Certificados de Ingresos» (archivo {{archivo_certificado}}, huella SHA-256 {{huella_certificado}}).

Se extiende el presente a pedido del/de la interesado/a, para ser presentado ante {{presentar_ante}}.

Certificado emitido por el sistema Tramita Capital con la firma electrónica de la autoridad de la Dirección de Capital Humano, autorizada para estos certificados. Su autenticidad y la del archivo adjunto se verifican con el código y el QR de este documento.`,
        instrucciones:
          'No se redacta con IA: lo completa el sistema al emitirlo (emitir_certificado), con los datos del perfil cargados desde Civitas y el PDF que adjuntó Registro. {{numero_certificado}} y {{fecha_certificado}} se asignan al emitir; {{agente}}, {{cuil}} y {{legajo}} salen del perfil; {{periodo}}, del pedido; {{archivo_certificado}} y {{huella_certificado}}, del PDF adjunto (nombre y SHA-256). Los opcionales traen su puntuación y desaparecen si falta el dato: {{desde_ingreso}} (", desde el dd/mm/aaaa"), {{situacion_revista}} (", en planta permanente"), {{categoria}}, {{dependencia}} y {{reparticion}}. {{presentar_ante}} sale del pedido ("quien corresponda" si no lo indica). A validar con el área: el texto.',
      },
    ],
  },
]

// ---------------------------------------------------------------------
// Recursos de reconsideración (relevamiento 16/11/2026, migración 001700)
// ---------------------------------------------------------------------
// El circuito digital es el mismo en todos los trámites que la admiten: Asesoría Legal (plazo y fondo, nuevo dictamen)
// → el área del trámite (proyecto de resolución) → Dirección (firma) → el área del trámite (novedad o carga en Civitas).
// Se pide desde el trámite resuelto (interponer_reconsideracion) y tramita en un expediente vinculado. Respuestas del
// área (30/11/2026): la OPA es la Ordenanza N.º 731/82 (competencia, Título III, arts. 7º a 20); la atención es de 8 a 13,
// así que el plazo extraordinario vence a las 10 (migración 002200). El dictamen sigue el modelo de Asesoría Legal para
// la nota médica. El área no tiene modelo de resolución del recurso (03/12/2026): se usa la estructura de los demás
// modelos, con la competencia de los de cada área.
const NORMATIVA_RECONSIDERACION =
  "Recurso de reconsideración: Ordenanza N.º 731/82 de Procedimiento Administrativo (OPA); la competencia general de la Administración Pública Municipal está en su Título III (arts. 7º a 20). Se interpone dentro de los ocho (8) días hábiles de la notificación de la resolución. Por el plazo extraordinario del art. 25 de la OPA, se admite incluso en las dos (2) primeras horas del día hábil siguiente: con la atención de 8 a 13, hasta las 10. Si se rechaza, procede el recurso jerárquico, que se presenta en papel."

// Modelo de Asesoría Legal (dictamen de reconsideración de una nota médica, 30/11/2026).
function dictamenReconsideracion() {
  return `${encabezadoDictamen("RECURSO DE RECONSIDERACIÓN")}

Vienen los presentes autos, por los cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, interpone Recurso de Reconsideración en fecha {{fecha_expediente}} en contra de la Resolución N.º {{resolucion_recurrida}}, dictada en el Expediente N.º {{expediente_origen}} ({{tramite_origen}}).

I. Documentación obrante en el expediente y normativa aplicable.-
{{documentacion}}

La normativa aplicable en el caso traído a estudio es: Ordenanza N.º 731/82{{normativa_aplicable}} y demás normativa concordante.

II. Análisis.-
Entrando a analizar la cuestión planteada, resulta que el/la agente interpone Recurso de Reconsideración (fs. {{fs}}) en contra del art. 1º de la Resolución N.º {{resolucion_recurrida}}, mediante el cual se dispone "{{dispositivo_recurrido}}". Dicha interposición se realiza {{en_termino}}, por lo que corresponde el tratamiento de la cuestión de fondo.

{{fundamentos}}

{{analisis}}

Por todo lo anteriormente expuesto y de conformidad a lo considerado, aconsejo {{conclusion}} al pedido de Reconsideración interpuesto por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}{{en_consecuencia}}.

Tal es mi dictamen.`
}

function resolucionReconsideracion(oficina: string, competencia: string) {
  return `${encabezadoResolucion(oficina)}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual ${VISTO_AGENTE}, interpone recurso de reconsideración contra la Resolución N.º {{resolucion_recurrida}}, dictada en el Expediente N.º {{expediente_origen}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra el recurso de reconsideración interpuesto por el/la agente, con sus fundamentos;
Que el recurso fue interpuesto dentro del plazo de ocho (8) días hábiles desde la notificación de la resolución recurrida;
Que a fs. {{fs}}, obra dictamen de ${ASESORIA}, aconsejando {{sentido_dictamen}};

${competencia.replace(/;$/, "")}, y conforme a la Ordenanza N.º 731/82 de Procedimiento Administrativo;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** {{hacer_lugar}} al recurso de reconsideración interpuesto por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, contra la Resolución N.º {{resolucion_recurrida}}{{en_consecuencia}}, conforme a los considerandos que anteceden.

**Artículo 2º:** ${ART_REGISTRO}

**Artículo 3º:** ${ART_NOTIFICACION}`
}

const INSTRUCCIONES_RECONSIDERACION = [
  "Lo recurrido (los datos, el dictamen y la resolución del expediente de origen) está en <expediente_recurrido>; la resolución recurrida, el expediente de origen y el trámite salen de los datos del recurso.",
  "{{documentacion}}: una línea por cada foja que importa, del expediente de origen y del recurso, como \"A fs. [n], obra [documento].\" (formulario, informes, la resolución recurrida con su fecha, el recurso con su fecha y la documentación nueva).",
  "{{normativa_aplicable}}: las normas del trámite recurrido, precedidas de coma (por ejemplo, \", el Decreto N.º 337/77, en especial el artículo 18\"); si no surgen, \", [COMPLETAR: normativa del trámite recurrido]\".",
  "{{dispositivo_recurrido}}: lo que dispone el art. 1º de la resolución recurrida, citado textual y abreviado con \"(…)\". {{en_termino}} es \"en término legal\"; si se presentó en las dos primeras horas del día hábil siguiente al último, \"dentro del plazo extraordinario del art. 25 de la Ordenanza N.º 731/82\".",
  "{{fundamentos}}: un párrafo que empieza \"En su descargo, el/la recurrente sostiene que\" y resume los fundamentos sin agregar nada; si sumó documentación nueva, decí qué aporta. {{analisis}}: uno o más párrafos con los informes del área y la norma aplicada.",
  "{{conclusion}} es \"HACER LUGAR\" o \"NO HACER LUGAR\"; {{hacer_lugar}}, \"Hacer lugar\" o \"No hacer lugar\". Si se hace lugar, {{en_consecuencia}} es \" y [lo que se otorga o se corrige, en mayúsculas el verbo, con la fecha y la norma]\" (por ejemplo, \" y JUSTIFICAR la inasistencia del día [fecha] por razones de enfermedad, conforme lo establecido en el artículo 18 del Decreto N.º 337/77\"); si no, queda vacío.",
  "Si no se hace lugar, agregá antes del registro un artículo que haga saber al/a la agente que puede interponer el recurso jerárquico: [COMPLETAR: plazo y ante quién].",
  "No inventes normas: lo que no esté en el expediente va como [COMPLETAR]. La resolución sigue la estructura de los demás modelos del área (no hay uno propio): adecuala al recurso y al dictamen.",
].join(" ")

const recurso = (op: { codigo: string; area: "BONIF" | "MEDLAB"; oficina: string; pasos_actuales: number | null }): TramiteSemilla => ({
  codigo: op.codigo,
  relevamiento: null,
  nombre: `Recurso de reconsideración (${op.oficina})`,
  descripcion:
    "Pedido de reconsideración de una resolución de Capital Humano. Se pide desde el trámite resuelto, dentro de los 8 días hábiles de la notificación.",
  categoria: "Recursos",
  icono: "scale",
  normativa: NORMATIVA_RECONSIDERACION,
  plazo_dias: 10,
  linea_base_dias: null,
  prioridad_base: "normal",
  reservado: false,
  pasos_actuales: op.pasos_actuales,
  oficina: op.oficina,
  es_recurso: true,
  requisitos: [req("documentacion_nueva", "Documentación nueva", "Solo si tenés algo que no presentaste antes", false)],
  formulario: [campo("fundamentos", "Fundamentos", "texto_largo")],
  documentacion_final: [],
  pasos: [
    {
      nombre: "Dictamen sobre el recurso",
      area: "DICT",
      accion: "dictamen",
      plazo_horas: 48,
      controles: [
        "Controlar que el recurso esté en término: 8 días hábiles desde la notificación (art. 25 de la OPA, Ordenanza N.º 731/82: hasta las 2 primeras horas del día hábil siguiente, es decir, hasta las 10)",
        "Revisar el dictamen y la resolución recurridos (expediente de origen) y la documentación nueva",
        "Analizar el fondo y dictaminar si se hace lugar o no, con el motivo",
      ],
      revisa: [FORMULARIO],
      genera: [DICTAMEN],
    },
    {
      nombre: "Proyecto de resolución del recurso",
      area: op.area,
      accion: "resolucion",
      plazo_horas: 24,
      controles: ["Revisar el dictamen", "Preparar el proyecto de resolución del recurso en el sentido del dictamen"],
      revisa: [DICTAMEN],
      genera: [RESOLUCION],
    },
    firma([RESOLUCION, DICTAMEN]),
    op.area === "BONIF"
      ? {
          ...novedad(),
          nombre: "Novedad a Liquidación (si se hace lugar) y cierre",
          controles: [
            "Tomar conocimiento del número y la fecha de la resolución",
            "Si se hace lugar, informar la novedad a Liquidación y registrarla en Civitas",
            "Si no se hace lugar, no hay novedad: archivar",
          ],
        }
      : cierreMedicina(["Tomar conocimiento del número y la fecha de la resolución", "Si se hace lugar, cargar lo resuelto en Civitas"]),
  ],
  plantillas: [
    {
      tipo: "dictamen",
      nombre: "Dictamen sobre el recurso de reconsideración",
      cuerpo: dictamenReconsideracion(),
      instrucciones: `${INSTRUCCIONES_DICTAMEN} ${INSTRUCCIONES_RECONSIDERACION}`,
    },
    {
      tipo: "resolucion",
      nombre: "Resolución del recurso de reconsideración",
      cuerpo: resolucionReconsideracion(
        op.oficina,
        op.area === "BONIF" ? "Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;" : COMPETENCIA_LICENCIAS,
      ),
      instrucciones: `${INSTRUCCIONES_COMUNES} ${INSTRUCCIONES_RECONSIDERACION}`,
    },
  ],
})

export const TRAMITES_RECURSOS: TramiteSemilla[] = [
  // El relevamiento cuenta 7 pasos en papel para la primera reconsideración de Bonificaciones.
  recurso({ codigo: "RECON-BONIF", area: "BONIF", oficina: "Área Bonificaciones", pasos_actuales: 7 }),
  recurso({ codigo: "RECON-MEDLAB", area: "MEDLAB", oficina: "Departamento de Medicina Laboral", pasos_actuales: null }),
]

/**
 * Trámites que no admiten reconsideración según el relevamiento del 16/11 (004, 007, 008, 010, 021) y la licencia
 * por examen, que no vino en el relevamiento. A validar con el área: el inicio de clases fuera de término dice que no
 * la admite, pero su circuito la incluye (acá la admite).
 */
const SIN_RECONSIDERACION = new Set(["BAJA-ESTUDIOS", "BAJA-PARTICULAR", "ESC-FIN", "ESC-INICIO", "CAMBIO-DOMICILIO", "LIC-EXAMEN", "CERT-TRABAJO"])
const conReconsideracion = (recursoCodigo: string) => (t: TramiteSemilla): TramiteSemilla => ({
  ...t,
  reconsideracion: SIN_RECONSIDERACION.has(t.codigo) ? null : recursoCodigo,
})

/** Trámites que ya no existen: se borran de la base si no tienen expedientes. */
export const CODIGOS_RETIRADOS = ["BONIF-TITULO", "ASIG-FAMILIAR", "LIC-HIJO-DISC"]

export const CATALOGO_SEMILLA: TramiteSemilla[] = [
  ...[...TRAMITES_BONIFICACIONES, ...TRAMITES_DATOS].map(conReconsideracion("RECON-BONIF")),
  ...TRAMITES_LICENCIAS.map(conReconsideracion("RECON-MEDLAB")),
  ...TRAMITES_RECURSOS,
]
