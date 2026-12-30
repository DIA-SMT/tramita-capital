import type { DatosRedaccion } from "@/components/expediente/datos-redaccion"
import type { CampoFormulario } from "@/lib/dominio"
import { leerHijos } from "@/lib/hijos"

/**
 * Arma lo que se consulta mientras se redacta (sugerencia 1.2 de Capital Humano, 29/12/2026) con lo que la persona ya
 * puede ver del expediente: el perfil (si su área lo ve: RLS), lo que completó el agente, la documentación, las fojas
 * firmadas y sus otros trámites. Las personas del pedido (hijos/as, cónyuge, otro progenitor) van aparte.
 */

/** Campos del formulario que describen a otra persona, por grupo. */
const FAMILIAR = ["familiar", "dni_familiar", "cuil_familiar", "fecha_nacimiento", "parentesco", "convive", "conyuge_trabaja", "conyuge_discapacidad"]
const PROGENITOR = ["progenitor", "cuil_progenitor"]

export type PerfilRedaccion = {
  legajo?: string | null
  cuil?: string | null
  categoria?: string | null
  dependencia?: string | null
  reparticion?: string | null
  fecha_ingreso?: string | null
  situacion_revista?: string | null
  liquida?: boolean | null
  liquida_al?: string | null
  email?: string | null
}

/** 2026-07-15 → 15/07/2026; lo demás queda como está. */
export function fechaLegible(valor: string | null | undefined) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor ?? "")
  return m ? `${m[3]}/${m[2]}/${m[1]}` : (valor ?? "")
}

export function armarDatosRedaccion(e: {
  nombreAgente: string
  fichaHref: string
  /** El perfil completo, si el área lo puede ver; si no, null. */
  perfil: PerfilRedaccion | null
  campos: CampoFormulario[]
  valores: Record<string, string>
  documentos: DatosRedaccion["documentos"]
  etiquetas: Record<string, string>
  fojas: DatosRedaccion["fojas"]
  antecedentes: DatosRedaccion["antecedentes"]
}): DatosRedaccion {
  const p = e.perfil
  const valor = (c: CampoFormulario) => {
    const v = e.valores[c.clave] ?? ""
    return c.tipo === "fecha" ? fechaLegible(v) : v
  }

  const personas: DatosRedaccion["personas"] = []
  for (const c of e.campos.filter((x) => x.tipo === "hijos")) {
    for (const h of leerHijos(e.valores[`${c.clave}_lista`])) {
      personas.push({
        titulo: "Hijo/a",
        filas: [
          ["Apellido y nombre", h.nombre],
          ["DNI", h.dni],
          ["Fecha de nacimiento", fechaLegible(h.nacimiento)],
        ],
      })
    }
  }
  const grupo = (claves: string[], titulo: string) => {
    const filas = e.campos.filter((c) => claves.includes(c.clave) && e.valores[c.clave]).map((c) => [c.etiqueta, valor(c)] as [string, string])
    if (filas.length) personas.push({ titulo, filas })
  }
  const etiquetaFamiliar = e.campos.find((c) => c.clave === "familiar")?.etiqueta ?? ""
  grupo(FAMILIAR, /c[oó]nyuge/i.test(etiquetaFamiliar) ? "Cónyuge o conviviente" : /hijo/i.test(etiquetaFamiliar) ? "Hijo/a" : "Familiar")
  grupo(PROGENITOR, "Otro progenitor")

  const enPersonas = new Set([...FAMILIAR, ...PROGENITOR])
  const pedido = e.campos
    .filter((c) => c.tipo !== "hijos" && !enPersonas.has(c.clave) && e.valores[c.clave])
    .map((c) => [c.etiqueta, valor(c)] as [string, string])

  return {
    agente: {
      nombre: e.nombreAgente,
      fichaHref: e.fichaHref,
      perfilCompleto: Boolean(p),
      filas: p
        ? [
            ["Legajo", p.legajo ?? ""],
            ["CUIL", p.cuil ?? ""],
            ["Categoría", p.categoria ?? ""],
            ["Dependencia", p.dependencia ?? ""],
            ["Lugar de trabajo", p.reparticion ?? ""],
            ["Fecha de ingreso", fechaLegible(p.fecha_ingreso)],
            ["Situación de revista", p.situacion_revista ?? ""],
            ["Liquida (Civitas)", p.liquida == null ? "" : `${p.liquida ? "SÍ" : "NO"}${p.liquida_al ? `, dato al ${fechaLegible(p.liquida_al)}` : ""}`],
            ["Email", p.email ?? ""],
          ]
        : [],
    },
    personas,
    pedido,
    documentos: e.documentos,
    etiquetas: e.etiquetas,
    fojas: e.fojas,
    antecedentes: e.antecedentes,
  }
}
