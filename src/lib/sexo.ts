/**
 * Sexo del agente según Civitas (Datos Personales), en `perfiles.sexo` (migración 002100). Lo cargan Registro,
 * Liquidación o Administración. Sirve para no ofrecer a los hombres el prenatal de la agente ni la maternidad
 * (`tipos_tramite.solo_sexo`), como pidió Capital Humano.
 */
export type Sexo = "F" | "M"

export const SEXO_ETIQUETA: Record<Sexo, string> = { F: "Femenino", M: "Masculino" }

export const esSexo = (v: unknown): v is Sexo => v === "F" || v === "M"

/**
 * Si el trámite se le ofrece al agente. Uno que es solo para un sexo no aparece a quien tiene cargado otro; sin el
 * dato, aparece igual. La base aplica la misma regla al iniciarlo (trigger `expedientes_tramite_segun_sexo`).
 */
export function tramiteDisponible(soloSexo: string | null | undefined, sexo: string | null | undefined): boolean {
  return !soloSexo || !sexo || soloSexo === sexo
}
