// Nuevas sugerencias de Capital Humano del 29/12/2026: devolución para rectificar (2) y datos a la vista en el editor (1.2).
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { conArticulo, devolucionVigente, esDevolucion, opcionesDevolucion, rectificaA, type CampoFormulario } from "@/lib/dominio"
import { armarDatosRedaccion, fechaLegible } from "@/lib/datos-redaccion"
import { guardarHijos } from "@/lib/hijos"

const PASOS = [
  { orden: 1, area_id: "BONIF", area: "Área Bonificaciones", nombre: "Control de documentación" },
  { orden: 2, area_id: "DICT", area: "Asesoría Legal", nombre: "Dictamen" },
  { orden: 3, area_id: "BONIF", area: "Área Bonificaciones", nombre: "Proyecto de resolución" },
  { orden: 4, area_id: "DIR", area: "Dirección de Capital Humano", nombre: "Control y firma de la resolución" },
  { orden: 5, area_id: "BONIF", area: "Área Bonificaciones", nombre: "Novedad a Liquidación" },
]

describe("Devolución para rectificar (2)", () => {
  it("un pase a un paso anterior es una devolución", () => {
    assert.equal(esDevolucion({ paso_desde: 4, paso_hacia: 2 }), true)
    assert.equal(esDevolucion({ paso_desde: 2, paso_hacia: 3 }), false)
    // Una consulta a un área fuera del circuito no cambia el paso: no es devolución.
    assert.equal(esDevolucion({ paso_desde: 3, paso_hacia: 3 }), false)
    assert.equal(esDevolucion({ paso_desde: null, paso_hacia: 2 }), false)
  })

  it("la devolución vigente es la del último pase", () => {
    const devuelto = { id: "d", created_at: "2026-12-29T10:00:00Z", paso_desde: 4, paso_hacia: 2 }
    const avance = { id: "a", created_at: "2026-12-29T12:00:00Z", paso_desde: 2, paso_hacia: 4 }
    const elevado = { id: "e", created_at: "2026-12-28T10:00:00Z", paso_desde: 3, paso_hacia: 4 }
    assert.equal(devolucionVigente([elevado, devuelto])?.id, "d")
    // Corregido y vuelto a la firma: ya no está devuelto.
    assert.equal(devolucionVigente([elevado, devuelto, avance]), null)
    assert.equal(devolucionVigente([]), null)
  })

  it("ofrece cada área anterior, a su último paso, empezando por la del proyecto", () => {
    const opciones = opcionesDevolucion(PASOS, { paso_actual: 4, area_actual_id: "DIR", estado: "en_tramite" })
    assert.deepEqual(
      opciones.map((o) => [o.id, o.detalle]),
      [
        ["BONIF", "vuelve al paso 3: Proyecto de resolución"],
        ["DICT", "vuelve al paso 2: Dictamen"],
      ],
    )
  })

  it("no ofrece la propia área ni nada con la resolución firmada", () => {
    assert.deepEqual(
      opcionesDevolucion(PASOS, { paso_actual: 3, area_actual_id: "BONIF", estado: "en_tramite" }).map((o) => o.id),
      ["DICT"],
    )
    assert.deepEqual(opcionesDevolucion(PASOS, { paso_actual: 5, area_actual_id: "BONIF", estado: "resuelto" }), [])
    assert.deepEqual(opcionesDevolucion(PASOS, { paso_actual: 1, area_actual_id: "BONIF", estado: "iniciado" }), [])
  })

  it("la rectificación apunta a la foja que corrige", () => {
    assert.equal(rectificaA({ rectifica_id: "f-12" }), "f-12")
    assert.equal(rectificaA({ rectifica_id: "" }), null)
    assert.equal(rectificaA(null), null)
    assert.equal(rectificaA({ sentido: "hace_lugar" }), null)
  })

  it("el área va con su artículo", () => {
    assert.equal(conArticulo("Dirección de Capital Humano"), "la Dirección de Capital Humano")
    assert.equal(conArticulo("Departamento de Registro"), "el Departamento de Registro")
    assert.equal(conArticulo("Área Bonificaciones"), "el Área Bonificaciones")
  })
})

describe("Datos a la vista en el editor (1.2)", () => {
  const campos: CampoFormulario[] = [
    { clave: "hijos", etiqueta: "Hijos/as", tipo: "hijos" },
    { clave: "familiar", etiqueta: "Apellido y nombre de tu cónyuge o conviviente", tipo: "texto" },
    { clave: "dni_familiar", etiqueta: "DNI de tu cónyuge o conviviente", tipo: "texto" },
    { clave: "conyuge_trabaja", etiqueta: "¿Tu cónyuge trabaja?", tipo: "seleccion" },
    { clave: "fecha_desde", etiqueta: "Desde", tipo: "fecha" },
    { clave: "observaciones", etiqueta: "Observaciones", tipo: "texto_largo" },
  ]
  const valores = {
    hijos: "2 hijos/as",
    hijos_lista: guardarHijos([
      { nombre: "Pérez, Juan", dni: "50111222", nacimiento: "2018-03-04" },
      { nombre: "Pérez, Sol", dni: "52333444", nacimiento: "2021-09-30" },
    ]),
    familiar: "Gómez, Laura",
    dni_familiar: "30111222",
    conyuge_trabaja: "No",
    fecha_desde: "2026-08-01",
    observaciones: "",
  }
  const base = {
    nombreAgente: "Ana Paz",
    fichaHref: "/agentes/1",
    campos,
    valores,
    documentos: [],
    etiquetas: {},
    fojas: [],
    antecedentes: [],
  }

  it("separa las personas del pedido: una por hijo/a y el/la cónyuge", () => {
    const d = armarDatosRedaccion({ ...base, perfil: { legajo: "10234", fecha_ingreso: "2014-03-03", liquida: true, liquida_al: "2026-12-24" } })
    assert.deepEqual(
      d.personas.map((p) => p.titulo),
      ["Hijo/a", "Hijo/a", "Cónyuge o conviviente"],
    )
    assert.deepEqual(d.personas[1].filas[2], ["Fecha de nacimiento", "30/09/2021"])
    assert.equal(d.personas[2].filas.length, 3)
    // Lo que queda del pedido, sin los campos vacíos y con las fechas legibles.
    assert.deepEqual(d.pedido, [["Desde", "01/08/2026"]])
  })

  it("muestra el perfil completo solo si el área lo ve", () => {
    const con = armarDatosRedaccion({ ...base, perfil: { legajo: "10234", fecha_ingreso: "2014-03-03", liquida: true, liquida_al: "2026-12-24" } })
    assert.equal(con.agente.perfilCompleto, true)
    assert.ok(con.agente.filas.some(([e, v]) => e === "Fecha de ingreso" && v === "03/03/2014"))
    assert.ok(con.agente.filas.some(([e, v]) => e === "Liquida (Civitas)" && v === "SÍ, dato al 24/12/2026"))
    const sin = armarDatosRedaccion({ ...base, perfil: null })
    assert.equal(sin.agente.perfilCompleto, false)
    assert.deepEqual(sin.agente.filas, [])
    assert.equal(sin.agente.nombre, "Ana Paz")
  })

  it("fechas legibles", () => {
    assert.equal(fechaLegible("2026-12-30"), "30/12/2026")
    assert.equal(fechaLegible("2026-12-30T10:00:00Z"), "30/12/2026")
    assert.equal(fechaLegible("diciembre"), "diciembre")
    assert.equal(fechaLegible(null), "")
  })
})
