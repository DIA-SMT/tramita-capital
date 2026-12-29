// Sugerencias de mejora de Capital Humano del 28/12/2026: filtros de «Mis trámites», motivo del rechazo para el agente,
// observación por documento, varios archivos por requisito, acta en persona, documentación alternativa y seguimiento.
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { archivosParaSubir, faltantes, formaDocumentacion, opcionesValidas, recibidoEnPersona } from "@/lib/documentacion"
import {
  CLAVE_OPCIONES_DOCUMENTACION,
  leerObservados,
  leerOpcionesDocumentacion,
  leerRequisitos,
  motivoGeneral,
  motivoParaAgente,
  reemplazados,
  todosLosRequisitos,
  type Requisito,
} from "@/lib/dominio"
import { cumpleBusqueda, cumpleEstado } from "@/lib/mis-tramites"
import { controlCorresponde, revisarDocumento } from "@/lib/relevamiento"
import { alertaPlazo, conAlerta, filtrar, informeCSV, matrizEnCurso, type FilaSeguimiento } from "@/lib/seguimiento"
import { CATALOGO_SEMILLA as CATALOGO } from "@/lib/semilla/catalogo"

const archivo = (nombre: string) => new File(["x"], nombre, { type: "application/pdf" })

describe("Mis trámites: filtros (1.1)", () => {
  const t = { numero: "CH-2026-000010", asunto: "Asignación por hijo", tipo: { nombre: "Asignación familiar por hijo/a", icono: null } }
  it("los recuadros filtran por estado", () => {
    assert.equal(cumpleEstado({ estado: "observado" }, "accion"), true)
    assert.equal(cumpleEstado({ estado: "en_tramite" }, "accion"), false)
    assert.equal(cumpleEstado({ estado: "en_tramite" }, "en_curso"), true)
    assert.equal(cumpleEstado({ estado: "archivado" }, "finalizados"), true)
    assert.equal(cumpleEstado({ estado: "resuelto" }, "todos"), true)
  })
  it("busca por nombre sin acentos y por número de expediente", () => {
    assert.equal(cumpleBusqueda(t, "asignacion"), true)
    assert.equal(cumpleBusqueda(t, "10"), true)
    assert.equal(cumpleBusqueda(t, "000010"), true)
    assert.equal(cumpleBusqueda(t, "11"), false)
    assert.equal(cumpleBusqueda(t, "licencia"), false)
    assert.equal(cumpleBusqueda(t, "  "), true)
  })
})

describe("Motivo del rechazo para el agente (2.1)", () => {
  it("lo lee de los datos de la resolución", () => {
    assert.equal(motivoParaAgente({ sentido: "rechaza", motivo_agente: " Ya cobra por otro empleador. " }), "Ya cobra por otro empleador.")
    assert.equal(motivoParaAgente({ sentido: "rechaza" }), null)
    assert.equal(motivoParaAgente(null), null)
  })
})

describe("Observación por documento (2.2)", () => {
  const datos = {
    documentos: [
      { documento_id: "d1", requisito_clave: "titulo", etiqueta: "Título", nombre_archivo: "titulo.pdf", motivo: "No es legible." },
      { documento_id: 3, motivo: "inválido" },
    ],
  }
  it("lee los documentos observados y descarta lo inválido", () => {
    assert.deepEqual(leerObservados(datos), [
      { documento_id: "d1", requisito_clave: "titulo", etiqueta: "Título", nombre_archivo: "titulo.pdf", motivo: "No es legible." },
    ])
    assert.deepEqual(leerObservados({}), [])
  })
  it("separa el motivo general de la lista que agrega la base", () => {
    assert.equal(motivoGeneral("Revisá lo que falta.\n\nDocumentos a corregir:\n1. Título (titulo.pdf): No es legible."), "Revisá lo que falta.")
    assert.equal(motivoGeneral("Documentos a corregir:\n1. Título: No es legible."), "")
    assert.equal(motivoGeneral("Falta la firma."), "Falta la firma.")
  })
  it("reconoce lo reemplazado", () => {
    assert.deepEqual([...reemplazados([{ reemplaza_id: null }, { reemplaza_id: "d1" }])], ["d1"])
  })
})

describe("Documentación: varios archivos, en persona y alternativa (4.1 a 4.3)", () => {
  const requisitos: Requisito[] = [
    { clave: "acta", nombre: "Acta de nacimiento del hijo/a", obligatorio: true, presencial: "Presento en persona la copia autenticada" },
    {
      clave: "negativa",
      nombre: "Negativa de ANSES de la madre o del padre",
      obligatorio: true,
      alternativa: {
        opcion: "Presento el recibo y la constancia",
        requisitos: [
          { clave: "recibo", nombre: "Recibo de sueldo del otro progenitor", obligatorio: true },
          { clave: "constancia", nombre: "Constancia del empleador del otro progenitor", obligatorio: true },
        ],
      },
    },
    { clave: "escolaridad", nombre: "Certificado de escolaridad", obligatorio: false },
  ]

  it("sin opciones, faltan los obligatorios", () => {
    assert.deepEqual(faltantes(requisitos, {}, {}), ["acta", "negativa"])
    assert.deepEqual(faltantes(requisitos, { acta: [archivo("a.pdf"), archivo("b.pdf")], negativa: [archivo("n.pdf")] }, {}), [])
  })
  it("lo presencial no se adjunta y la alternativa va completa", () => {
    const opciones = { acta: "presencial", negativa: "alternativa" } as const
    assert.deepEqual(faltantes(requisitos, {}, opciones), ["recibo", "constancia"])
    assert.deepEqual(faltantes(requisitos, { recibo: [archivo("r.pdf")] }, opciones), ["constancia"])
    const subir = archivosParaSubir(requisitos, { acta: [archivo("a.pdf")], recibo: [archivo("r.pdf")], constancia: [archivo("c.pdf")], negativa: [archivo("n.pdf")] }, opciones)
    assert.deepEqual(
      subir.map((s) => s.requisito_clave),
      ["recibo", "constancia"],
    )
  })
  it("solo guarda opciones que el requisito permite", () => {
    assert.deepEqual(opcionesValidas(requisitos, { acta: "alternativa", negativa: "alternativa", escolaridad: "presencial" }), { negativa: "alternativa" })
  })
  it("se leen del catálogo y de los datos del expediente", () => {
    const leidos = leerRequisitos(JSON.parse(JSON.stringify(requisitos)))
    assert.equal(leidos[0].presencial, "Presento en persona la copia autenticada")
    assert.equal(leidos[1].alternativa?.requisitos.length, 2)
    assert.equal(todosLosRequisitos(leidos).length, 5)
    const datos = { [CLAVE_OPCIONES_DOCUMENTACION]: JSON.stringify({ acta: "presencial", negativa: "alternativa", otra: "cualquiera" }) }
    assert.deepEqual(leerOpcionesDocumentacion(datos), { acta: "presencial", negativa: "alternativa" })
    assert.deepEqual(leerOpcionesDocumentacion({ [CLAVE_OPCIONES_DOCUMENTACION]: "no es json" }), {})
    assert.deepEqual(formaDocumentacion(leidos, datos), {
      presencial: ["Acta de nacimiento del hijo/a"],
      alternativa: [
        { nombre: "Negativa de ANSES de la madre o del padre", enSuLugar: ["Recibo de sueldo del otro progenitor", "Constancia del empleador del otro progenitor"] },
      ],
    })
    assert.equal(formaDocumentacion(leidos, {}), null)
  })

  const control = "Si el agente presenta en persona la copia del acta autenticada por el Registro Civil: recibirla, controlarla y dejar constancia en el expediente"
  const forma = { presencial: ["Acta de nacimiento del hijo/a"], alternativa: [] }
  it("el control «en persona» corresponde solo si eligió presentarla así", () => {
    assert.equal(controlCorresponde(control, null, forma), true)
    assert.equal(controlCorresponde(control, null, null), false)
    assert.equal(controlCorresponde("Controlar la documentación adjunta", null, null), true)
  })
  it("sabe cuándo la recibió la oficina (el control tildado)", () => {
    const pasos = [{ orden: 1, controles: ["Controlar la documentación adjunta", control] }]
    assert.equal(recibidoEnPersona(pasos, {}), null)
    assert.equal(recibidoEnPersona(pasos, { "1": { "1": { at: "2026-12-29T12:00:00Z" } } }), "2026-12-29T12:00:00Z")
    assert.equal(recibidoEnPersona(pasos, { "1": { "0": { at: "2026-12-29T12:00:00Z" } } }), null)
  })
  it("en la tarea, lo presencial y lo reemplazado no figuran como faltantes", () => {
    const presente = {
      documentos: [
        { requisito_clave: "recibo", nombre_archivo: "r.pdf" },
        { requisito_clave: "constancia", nombre_archivo: "c.pdf" },
      ],
      fojas: [],
      etiquetasRequisitos: Object.fromEntries(todosLosRequisitos(requisitos).map((r) => [r.clave, r.nombre])),
    }
    const conAlternativa = { presencial: ["Acta de nacimiento del hijo/a"], alternativa: formaDocumentacion(requisitos, { [CLAVE_OPCIONES_DOCUMENTACION]: '{"negativa":"alternativa"}' })!.alternativa }
    assert.deepEqual(revisarDocumento("Acta de nacimiento del hijo/a", presente, conAlternativa), { ok: true, nota: "Lo presenta en persona" })
    assert.equal(revisarDocumento("Negativa de ANSES de la madre o del padre", presente, conAlternativa).ok, true)
    assert.equal(revisarDocumento("Negativa de ANSES de la madre o del padre", presente, null).ok, false)
  })

  it("el catálogo ofrece las dos opciones en las asignaciones por hijo/a, con su control", () => {
    for (const codigo of ["ASIG-HIJO", "ASIG-NACIMIENTO", "ASIG-HIJO-DISC", "ASIG-FAM-NUM"]) {
      const t = CATALOGO.find((x) => x.codigo === codigo)!
      const acta = t.requisitos.find((r) => r.clave === "acta_nacimiento")
      const negativa = t.requisitos.find((r) => r.clave === "negativa_anses")
      assert.ok(acta?.presencial, `${codigo}: el acta se puede presentar en persona`)
      assert.deepEqual(negativa?.alternativa?.requisitos.map((r) => r.obligatorio), [true, true], `${codigo}: la alternativa pide los dos`)
      const controles = t.pasos.flatMap((p) => p.controles ?? [])
      assert.ok(controles.some((c) => controlCorresponde(c, null, null) === false), `${codigo}: tiene el control de lo presentado en persona`)
    }
  })
})

describe("Seguimiento (3.1 y 3.2)", () => {
  const ahora = new Date("2026-12-29T15:00:00-03:00")
  const fila = (o: Partial<FilaSeguimiento> & { id: string }): FilaSeguimiento => ({
    numero: `CH-2026-${o.id}`,
    asunto: "Pedido",
    estado: "en_tramite",
    resultado: null,
    reservado: false,
    prioridad: "normal",
    created_at: "2026-12-20T10:00:00-03:00",
    cerrado_at: null,
    tipo: { codigo: "ASIG-HIJO", nombre: "Asignación por hijo/a", plazo_dias: 10 },
    area: { id: "a-bonif", nombre: "Área Bonificaciones" },
    agente: "Ana Paz",
    ...o,
  })
  const filas = [
    fila({ id: "1", created_at: "2026-12-10T10:00:00-03:00" }), // 19 días: vencido
    fila({ id: "2", created_at: "2026-12-21T10:00:00-03:00" }), // 8 días de 10: por vencer
    fila({ id: "3", created_at: "2026-12-27T10:00:00-03:00", estado: "observado", area: { id: "a-dict", nombre: "Asesoría Legal" } }),
    fila({ id: "4", estado: "archivado", created_at: "2026-11-01T10:00:00-03:00", cerrado_at: "2026-11-20T10:00:00-03:00" }),
    fila({ id: "5", tipo: { codigo: "CERT", nombre: "Certificado", plazo_dias: null }, created_at: "2026-10-01T10:00:00-03:00" }),
  ]

  it("alerta por plazo objetivo, solo en curso y con plazo", () => {
    assert.equal(alertaPlazo(filas[0], ahora)?.tipo, "vencido")
    assert.equal(alertaPlazo(filas[1], ahora)?.tipo, "por_vencer")
    assert.equal(alertaPlazo(filas[2], ahora), null)
    assert.equal(alertaPlazo(filas[3], ahora), null)
    assert.equal(alertaPlazo(filas[4], ahora), null)
    assert.deepEqual(
      conAlerta(filas, ahora).map((x) => x.fila.id),
      ["1", "2"],
    )
  })
  it("cuenta lo en curso por departamento y estado", () => {
    const m = matrizEnCurso(filas, ahora)
    assert.equal(m.totales.total, 4)
    assert.equal(m.totales.vencidos, 1)
    assert.equal(m.filas[0].area.nombre, "Área Bonificaciones")
    assert.equal(m.filas[0].porEstado.en_tramite, 3)
    assert.equal(m.filas[1].porEstado.observado, 1)
  })
  it("filtra por departamento, tipo, estado y período", () => {
    assert.equal(filtrar(filas, { area: "a-dict" }).length, 1)
    assert.equal(filtrar(filas, { tipo: "CERT" }).length, 1)
    assert.equal(filtrar(filas, { estado: "cerrados" }).length, 1)
    assert.equal(filtrar(filas, { estado: "en_curso" }).length, 4)
    assert.deepEqual(
      filtrar(filas, { desde: "2026-12-21", hasta: "2026-12-27" }).map((f) => f.id),
      ["2", "3"],
    )
  })
  it("el informe es un CSV para Excel", () => {
    const csv = informeCSV(filas.slice(0, 1), ahora)
    assert.ok(csv.startsWith("\uFEFFExpediente;Trámite;"))
    assert.match(csv, /CH-2026-1;Asignación por hijo\/a;Pedido;Ana Paz;En trámite;;Área Bonificaciones;No;normal;/)
    assert.match(csv, /Vencido hace 9 días/)
  })
})
