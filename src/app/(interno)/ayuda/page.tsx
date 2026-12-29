import type { Metadata } from "next"
import { areasDeFirma, requerirInterno, veSeguimiento } from "@/lib/usuario"
import { VistaAyuda } from "./vista"

export const metadata: Metadata = { title: "Del papel al sistema" }

export default async function Ayuda() {
  const usuario = await requerirInterno()
  const firmante = (await areasDeFirma(usuario)).length > 0
  const roles = new Set(usuario.membresias.map((m) => m.rol))
  // Revisión no trabaja expedientes: su ayuda es la del seguimiento.
  const soloRevision = usuario.membresias.length > 0 && usuario.membresias.every((m) => m.area.codigo === "REV")
  // Administración ve el trabajo de todos los roles.
  const todo = usuario.esAdmin
  return (
    <VistaAyuda
      operador={todo || (!soloRevision && (roles.has("operador") || (roles.has("jefe") && !firmante)))}
      dictaminante={todo || roles.has("dictaminante")}
      firmante={todo || firmante}
      novedades={todo || usuario.membresias.some((m) => ["BONIF", "LIQ"].includes(m.area.codigo))}
      seguimiento={veSeguimiento(usuario)}
    />
  )
}
