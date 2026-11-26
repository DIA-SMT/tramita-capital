import type { Metadata } from "next"
import { tramiteDisponible } from "@/lib/sexo"
import { crearClienteServidor } from "@/lib/supabase/servidor"
import { requerirUsuario } from "@/lib/usuario"
import { Catalogo } from "./catalogo"
import { EncabezadoCatalogo } from "./encabezado"

export const metadata: Metadata = { title: "Iniciar un trámite" }

export default async function NuevoTramite() {
  const [supabase, { perfil }] = await Promise.all([crearClienteServidor(), requerirUsuario()])
  const { data: tipos } = await supabase
    .from("tipos_tramite")
    .select("codigo, nombre, descripcion, categoria, icono, plazo_dias, requisitos, reservado, solo_sexo")
    .eq("activo", true)
    // Los recursos de reconsideración se piden desde el trámite resuelto, no desde el catálogo.
    .eq("es_recurso", false)
    .order("categoria")
    .order("nombre")

  return (
    <div className="space-y-6">
      <EncabezadoCatalogo />
      {/* El prenatal de la agente y la maternidad no se ofrecen a quien Civitas registra como hombre (migración 002100). */}
      <Catalogo tipos={(tipos ?? []).filter((t) => tramiteDisponible(t.solo_sexo, perfil.sexo))} />
    </div>
  )
}
