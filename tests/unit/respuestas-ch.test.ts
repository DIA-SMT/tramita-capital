// Respuestas de Capital Humano del 26/11/2026 (preguntas 1 a 10): líneas de base del tablero en días hábiles, la
// Asesoría se llama «Asesoría Legal» y los trámites de la agente embarazada y la maternidad no se ofrecen a los hombres.
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { CATALOGO_SEMILLA } from "@/lib/semilla/catalogo"
import { esSexo, SEXO_ETIQUETA, tramiteDisponible } from "@/lib/sexo"

const tramite = (codigo: string) => {
  const t = CATALOGO_SEMILLA.find((x) => x.codigo === codigo)
  assert.ok(t, `falta ${codigo} en el catálogo`)
  return t
}

describe("trámites según el sexo de Civitas", () => {
  it("ofrece todo a quien no tiene el dato y oculta lo que es solo para el otro sexo", () => {
    assert.equal(tramiteDisponible(null, null), true)
    assert.equal(tramiteDisponible(null, "M"), true)
    assert.equal(tramiteDisponible("F", null), true)
    assert.equal(tramiteDisponible("F", "F"), true)
    assert.equal(tramiteDisponible("F", "M"), false)
  })

  it("reconoce solo los valores de Civitas", () => {
    assert.equal(esSexo("F"), true)
    assert.equal(esSexo("M"), true)
    assert.equal(esSexo("X"), false)
    assert.equal(esSexo(null), false)
    assert.deepEqual(SEXO_ETIQUETA, { F: "Femenino", M: "Masculino" })
  })

  it("el prenatal de la agente y la maternidad son solo para mujeres; el de la cónyuge o conviviente, no", () => {
    for (const codigo of ["ASIG-PRENATAL", "MAT-PREPARTO", "MAT-POSTPARTO", "MAT-LACTANCIA"]) assert.equal(tramite(codigo).solo_sexo, "F", codigo)
    assert.equal(tramite("ASIG-PRENATAL-VARON").solo_sexo, undefined)
    const conSexo = CATALOGO_SEMILLA.filter((t) => t.solo_sexo).map((t) => t.codigo)
    assert.deepEqual(conSexo.sort(), ["ASIG-PRENATAL", "MAT-LACTANCIA", "MAT-POSTPARTO", "MAT-PREPARTO"])
  })
})

describe("líneas de base del informe DCH 2024", () => {
  it("cada trámite toma la de su categoría, en días hábiles", () => {
    for (const t of CATALOGO_SEMILLA) {
      if (t.es_recurso || t.codigo === "CERT-TRABAJO") assert.equal(t.linea_base_dias, null, `${t.codigo}: sin dato`)
      else if (t.oficina === "Área Bonificaciones") assert.equal(t.linea_base_dias, 68, t.codigo)
    }
    assert.equal(tramite("CAMBIO-DOMICILIO").linea_base_dias, 87)
    assert.equal(tramite("LIC-ACCIDENTE").linea_base_dias, 29)
    for (const codigo of ["LIC-ENFERMEDAD", "LIC-FAMILIAR-ENFERMO", "LIC-FAMILIAR-DISC", "MAT-PREPARTO", "MAT-POSTPARTO", "MAT-LACTANCIA"])
      assert.equal(tramite(codigo).linea_base_dias, 53, codigo)
    assert.equal(tramite("LIC-EXAMEN").linea_base_dias, 35)
  })

  it("los 19 trámites de Bonificaciones tienen línea de base", () => {
    const bonificaciones = CATALOGO_SEMILLA.filter((t) => t.oficina === "Área Bonificaciones" && !t.es_recurso)
    assert.equal(bonificaciones.length, 19)
  })
})

describe("Asesoría Legal", () => {
  it("ningún modelo dice «Asesoría Letrada»", () => {
    for (const t of CATALOGO_SEMILLA)
      for (const p of t.plantillas) {
        assert.doesNotMatch(p.cuerpo, /Asesor[íi]a Letrada/i, `${t.codigo}: ${p.nombre}`)
        assert.doesNotMatch(p.instrucciones, /Asesor[íi]a Letrada/i, `${t.codigo}: ${p.nombre}`)
      }
  })
})
