// Respuestas de Capital Humano del 26/11/2026 (preguntas 1 a 10): líneas de base del tablero en días hábiles, la
// Asesoría se llama «Asesoría Legal» y los trámites de la agente embarazada y la maternidad no se ofrecen a los hombres.
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { asuntoAutomatico, datosDelFormulario, leerFormulario, valoresDelTramite } from "@/lib/dominio"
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

  it("los 20 trámites de Bonificaciones tienen línea de base (con la actualización del CUD)", () => {
    const bonificaciones = CATALOGO_SEMILLA.filter((t) => t.oficina === "Área Bonificaciones" && !t.es_recurso)
    assert.equal(bonificaciones.length, 20)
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

// Actualización de la primera parte (30/11/2026) y segunda parte (01/12/2026).
describe("respuestas del 30/11 y del 01/12", () => {
  const modelo = (codigo: string, tipo: "dictamen" | "resolucion") => {
    const p = tramite(codigo).plantillas.find((x) => x.tipo === tipo)
    assert.ok(p, `${codigo} sin ${tipo}`)
    return p
  }

  it("títulos: el terciario paga 30 % y el universitario pide si es de grado o de pregrado (Ordenanza N.º 3537/04)", () => {
    assert.match(modelo("BONIF-TIT-TER", "resolucion").cuerpo, /con porcentaje del 30 % de la categoría de revista\{\{minimo_categoria\}\}/)
    assert.doesNotMatch(tramite("BONIF-TIT-TER").normativa, /COMPLETAR/)
    assert.doesNotMatch(tramite("BONIF-TIT-UNI").normativa, /COMPLETAR/)
    assert.ok(tramite("BONIF-TIT-UNI").formulario.some((c) => c.clave === "tipo_titulo"))
    assert.ok(tramite("BONIF-TIT-TER").pasos[0].controles?.some((c) => c.includes("al menos 3 años")))
    assert.doesNotMatch(modelo("BONIF-TIT-SEC", "resolucion").cuerpo, /minimo_categoria/)
  })

  it("bajas: la de interrupción de estudios se pide con declaración jurada, sin certificado", () => {
    const t = tramite("BAJA-ESTUDIOS")
    assert.deepEqual(t.requisitos, [])
    assert.ok(t.formulario.some((c) => c.clave === "declaracion_jurada" && c.obligatorio))
    for (const codigo of ["BAJA-ESTUDIOS", "BAJA-DIVORCIO", "BAJA-FALLECIMIENTO", "BAJA-PARTICULAR"])
      assert.match(modelo(codigo, "resolucion").cuerpo, /dependiente de \{\{dependencia\}\}, con prestación de servicios en \{\{reparticion\}\}, conforme/, codigo)
  })

  it("bajas: la de motivos particulares sirve para cualquier asignación o adicional", () => {
    const t = tramite("BAJA-PARTICULAR")
    const concepto = t.formulario.find((c) => c.clave === "concepto")
    assert.ok(concepto?.opciones?.includes("Adicional por título"))
    assert.ok(concepto?.opciones?.includes("Solo la escolaridad de un hijo/a"))
    assert.equal(t.formulario.find((c) => c.clave === "familiar")?.obligatorio, false)
  })

  it("escolaridad: plazos del 30/4 y del 31/12, y nada va al legajo", () => {
    for (const codigo of ["ESC-INICIO", "ESC-FIN", "ESC-INICIO-EXT", "ESC-FIN-EXT"]) assert.deepEqual(tramite(codigo).documentacion_final, [], codigo)
    assert.match(tramite("ESC-INICIO").descripcion, /30 de abril/)
    assert.match(tramite("ESC-FIN").descripcion, /31 de diciembre/)
    assert.match(tramite("ESC-INICIO-EXT").normativa, /de los 3 a los 21 años/)
    assert.equal(tramite("ESC-INICIO-EXT").reconsideracion, "RECON-BONIF")
  })

  it("reconsideración: OPA 731/82, plazo extraordinario hasta las 10 y dictamen con el modelo de Asesoría Legal", () => {
    for (const codigo of ["RECON-BONIF", "RECON-MEDLAB"]) {
      assert.match(tramite(codigo).normativa, /Ordenanza N\.º 731\/82/)
      assert.match(tramite(codigo).normativa, /hasta las 10/)
      assert.match(modelo(codigo, "dictamen").cuerpo, /I\. Documentación obrante en el expediente y normativa aplicable/)
      assert.doesNotMatch(modelo(codigo, "resolucion").cuerpo, /COMPLETAR: norma de competencia/)
    }
    assert.match(modelo("RECON-MEDLAB", "resolucion").cuerpo, /Decreto N\.º 337\/77, art\. 64, y conforme a la Ordenanza N\.º 731\/82/)
    assert.match(modelo("RECON-BONIF", "resolucion").cuerpo, /Decreto N\.º 143\/G\/79, artículo 2º, y conforme a la Ordenanza N\.º 731\/82/)
  })

  it("asignaciones: suma las normas del Formulario 14", () => {
    assert.match(tramite("ASIG-HIJO").normativa, /Ordenanza N\.º 646\/86/)
    assert.match(tramite("ASIG-HIJO").normativa, /Dictamen de Fiscalía Municipal N\.º 19963/)
  })
})

// Tercera parte (preguntas 21 a 34, 02/12/2026).
describe("respuestas del 02/12", () => {
  const modelo = (codigo: string, tipo: "dictamen" | "resolucion") => {
    const p = tramite(codigo).plantillas.find((x) => x.tipo === tipo)
    assert.ok(p, `${codigo} sin ${tipo}`)
    return p
  }

  it("asignaciones: sin importes publicados y familia numerosa en un único concepto sobre el hijo/a menor", () => {
    assert.doesNotMatch(tramite("ASIG-HIJO").normativa, /montos vigentes/)
    assert.match(tramite("ASIG-HIJO").normativa, /no se publican/)
    assert.match(modelo("ASIG-FAM-NUM", "resolucion").instrucciones, /único concepto/)
    assert.match(tramite("ASIG-FAM-NUM").normativa, /hijo\/a menor declarado\/a/)
  })

  it("hijo/a con discapacidad: dictamen con los artículos del modelo y un trámite aparte para actualizar el CUD", () => {
    assert.match(modelo("ASIG-HIJO-DISC", "dictamen").cuerpo, /artículos N\.º 2, 8 y 9/)
    assert.ok(!tramite("ASIG-HIJO-DISC").formulario.some((c) => c.clave === "tipo_solicitud"))
    const cud = tramite("ASIG-HIJO-DISC-CUD")
    assert.deepEqual(cud.documentacion_final, ["cud"])
    // Desde el 03/12/2026, con dictamen de la Asesoría y resolución de la Dirección (modelo del área).
    assert.deepEqual(
      cud.pasos.map((p) => p.area),
      ["BONIF", "DICT", "BONIF", "DIR", "BONIF"],
    )
    assert.match(modelo("ASIG-HIJO-DISC-CUD", "resolucion").cuerpo, /admitir la recepción del Certificado Único de Discapacidad/)
    assert.equal(cud.reservado, true)
  })

  it("cónyuge y prenatal: negativa de ANSES y certificado del empleador si trabaja; sin mínimo de semanas", () => {
    const conyuge = tramite("ASIG-CONYUGE")
    assert.equal(conyuge.requisitos.find((r) => r.clave === "negativa_anses")?.obligatorio, true)
    assert.equal(conyuge.requisitos.find((r) => r.clave === "certificado_empleador")?.obligatorio, false)
    assert.ok(conyuge.formulario.some((c) => c.clave === "conyuge_trabaja"))
    assert.doesNotMatch(tramite("ASIG-PRENATAL").normativa, /semanas mínimas/)
    assert.match(tramite("ASIG-PRENATAL").requisitos[0].nombre, /FUM/)
  })

  it("licencias: modelo de enfermedad, prórrogas, Ley 24.557 y el certificado médico fuera del legajo", () => {
    assert.match(modelo("LIC-ENFERMEDAD", "resolucion").cuerpo, /con percepción del \{\{porcentaje_haberes\}\} de su remuneración/)
    assert.ok(tramite("LIC-ENFERMEDAD").formulario.some((c) => c.clave === "prorroga"))
    assert.match(tramite("LIC-ACCIDENTE").normativa, /Ley Nacional N\.º 24\.557/)
    assert.ok(tramite("LIC-ACCIDENTE").requisitos.some((r) => r.clave === "alta_medica"))
    for (const codigo of ["MAT-PREPARTO", "MAT-POSTPARTO", "LIC-ENFERMEDAD"])
      assert.ok(!tramite(codigo).documentacion_final.includes("certificado_medico"), codigo)
    assert.ok(tramite("MAT-POSTPARTO").requisitos.some((r) => r.clave === "certificado_nacido_vivo"))
    assert.match(tramite("MAT-PREPARTO").normativa, /150 de postparto/)
    assert.match(modelo("MAT-LACTANCIA", "resolucion").cuerpo, /al inicio o al final de la jornada laboral/)
    assert.ok(tramite("LIC-FAMILIAR-ENFERMO").formulario.find((c) => c.clave === "parentesco")?.opciones?.includes("Otra persona conviviente"))
  })

  it("cambio de domicilio: arts. 51 a 55 de la Ordenanza N.º 731/82", () => {
    assert.match(tramite("CAMBIO-DOMICILIO").normativa, /arts\. 51 a 55/)
    assert.doesNotMatch(tramite("CAMBIO-DOMICILIO").normativa, /COMPLETAR/)
  })
})

// Respuestas complementarias (03/12/2026).
describe("respuestas del 03/12", () => {
  const modelo = (codigo: string, tipo: "dictamen" | "resolucion") => {
    const p = tramite(codigo).plantillas.find((x) => x.tipo === tipo)
    assert.ok(p, `${codigo} sin ${tipo}`)
    return p
  }

  it("prenatal: se liquida hasta nueve mensualidades", () => {
    for (const codigo of ["ASIG-PRENATAL", "ASIG-PRENATAL-VARON"]) {
      assert.match(tramite(codigo).normativa, /máximo de nueve \(9\) meses/, codigo)
      assert.match(modelo(codigo, "resolucion").instrucciones, /nueve \(9\) meses/, codigo)
      assert.doesNotMatch(tramite(codigo).normativa, /período de liquidación]/, codigo)
    }
  })

  it("hijo/a con discapacidad: resolución con el modelo del área", () => {
    const cuerpo = modelo("ASIG-HIJO-DISC", "resolucion").cuerpo
    assert.match(cuerpo, /con validez hasta el \{\{vencimiento_cud\}\}/)
    assert.match(cuerpo, /asignación universal por hijo y\/o embarazo/)
    assert.doesNotMatch(cuerpo, /discapacitado/)
  })

  it("adopción: licencia en Registro, con resolución firmada por la Dirección", () => {
    const t = tramite("LIC-ADOPCION")
    assert.deepEqual(
      t.pasos.map((p) => p.area),
      ["REG", "DIR", "REG"],
    )
    assert.ok(t.formulario.find((c) => c.clave === "etapa")?.opciones?.some((o) => o.startsWith("Guarda")))
    assert.equal(t.solo_sexo, undefined)
    assert.match(t.descripcion, /150 días corridos/)
  })
})

// Respuesta a las consultas de la prueba funcional N.º 1 (17/12/2026).
describe("respuestas del 17/12: tipo de título y datos del agente en el dictamen", () => {
  const TITULOS = { "BONIF-TIT-SEC": "Secundario", "BONIF-TIT-TER": "Terciario", "BONIF-TIT-UNI": "Universitario (incluye licenciaturas)" }

  it("«Tipo de título» reemplaza a «Título obtenido» y cada opción lleva a su trámite", () => {
    for (const [codigo, opcion] of Object.entries(TITULOS)) {
      // Como lo lee la app desde la base (JSON): el destino de cada opción no se puede perder en el camino.
      const campos = leerFormulario(JSON.parse(JSON.stringify(tramite(codigo).formulario)))
      assert.equal(campos[0].etiqueta, "Tipo de título", codigo)
      assert.deepEqual(campos[0].opciones, Object.values(TITULOS), codigo)
      assert.ok(!campos.some((c) => c.clave === "titulo_obtenido"), codigo)
      assert.deepEqual(valoresDelTramite(campos, codigo), { nivel_titulo: opcion }, codigo)
      assert.equal(asuntoAutomatico(tramite(codigo).nombre, campos, { nivel_titulo: opcion }), tramite(codigo).nombre, codigo)
      for (const destino of Object.values(campos[0].tramites ?? {})) assert.ok(tramite(destino), destino)
    }
  })

  it("el universitario sigue preguntando si es de grado o de pregrado, sin repetir la etiqueta", () => {
    const formulario = tramite("BONIF-TIT-UNI").formulario
    assert.equal(formulario.find((c) => c.clave === "tipo_titulo")?.etiqueta, "Grado o pregrado")
    for (const codigo of Object.keys(TITULOS)) assert.equal(tramite(codigo).formulario.filter((c) => c.etiqueta === "Tipo de título").length, 1, codigo)
  })

  it("el nombre del título se completa una sola vez en el dictamen y la resolución lo cita", () => {
    for (const codigo of Object.keys(TITULOS)) {
      const de = (tipo: string) => tramite(codigo).plantillas.find((p) => p.tipo === tipo)!
      assert.equal(de("dictamen").cuerpo.split("{{titulo_obtenido}}").length - 1, 1, codigo)
      assert.match(de("resolucion").cuerpo, /adicional por Título \S+ de \{\{titulo_obtenido\}\}/, codigo)
      for (const tipo of ["dictamen", "resolucion"]) assert.match(de(tipo).instrucciones, /\[COMPLETAR: nombre del título según el diploma\]/, codigo)
    }
  })

  it("todos los dictámenes llevan la repartición de dependencia y el lugar de trabajo", () => {
    const dictamenes = CATALOGO_SEMILLA.flatMap((t) => t.plantillas.filter((p) => p.tipo === "dictamen").map((p) => ({ codigo: t.codigo, cuerpo: p.cuerpo })))
    assert.ok(dictamenes.length > 10)
    for (const d of dictamenes) assert.match(d.cuerpo, /dependiente de \{\{dependencia\}\}, con prestación de servicios en \{\{reparticion\}\}/, d.codigo)
  })

  it("al cambiar de tipo no viaja lo que pedía el formulario anterior", () => {
    const campos = tramite("BONIF-TIT-SEC").formulario
    assert.deepEqual(datosDelFormulario(campos, { nivel_titulo: "Secundario", institucion: "Escuela", duracion: "5", tipo_titulo: "De grado" }), {
      nivel_titulo: "Secundario",
      institucion: "Escuela",
    })
    // Los anexos de un campo (la lista de hijos/as) sí van.
    assert.deepEqual(datosDelFormulario([{ clave: "hijos" }], { hijos: "Juan", hijos_lista: "[]", otro: "x" }), { hijos: "Juan", hijos_lista: "[]" })
  })
})
