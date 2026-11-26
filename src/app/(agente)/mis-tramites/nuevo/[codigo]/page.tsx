import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { leerFormulario, leerRequisitos, nombreCompleto } from "@/lib/dominio"
import { tramiteDisponible } from "@/lib/sexo"
import { crearClienteServidor } from "@/lib/supabase/servidor"
import { requerirUsuario } from "@/lib/usuario"
import { VistaFormularioNuevo } from "./vista"

export async function generateMetadata({ params }: PageProps<"/mis-tramites/nuevo/[codigo]">): Promise<Metadata> {
  const { codigo } = await params
  return { title: `Nuevo trámite ${decodeURIComponent(codigo)}` }
}

export default async function FormularioNuevo({ params }: PageProps<"/mis-tramites/nuevo/[codigo]">) {
  const [{ codigo }, { perfil }] = await Promise.all([params, requerirUsuario()])
  const supabase = await crearClienteServidor()
  const { data: tipo } = await supabase
    .from("tipos_tramite")
    .select("id, codigo, nombre, descripcion, icono, plazo_dias, reservado, requisitos, formulario, solo_sexo")
    .eq("codigo", decodeURIComponent(codigo))
    .eq("activo", true)
    .eq("es_recurso", false)
    .maybeSingle()
  // Como en el catálogo: un trámite que no le corresponde según el sexo de Civitas no se abre (la base tampoco lo inicia).
  if (!tipo || !tramiteDisponible(tipo.solo_sexo, perfil.sexo)) notFound()

  const { data: pasos } = await supabase
    .from("pasos_circuito")
    .select("orden, nombre, area:areas!pasos_circuito_area_id_fkey(nombre)")
    .eq("tipo_tramite_id", tipo.id)
    .order("orden")

  return (
    <VistaFormularioNuevo
      agente={{
        nombre: nombreCompleto(perfil),
        legajo: perfil.legajo,
        cuil: perfil.cuil,
        categoria: perfil.categoria,
        dependencia: perfil.dependencia,
        reparticion: perfil.reparticion,
      }}
      tipo={{
        ...tipo,
        campos: leerFormulario(tipo.formulario),
        requisitos: leerRequisitos(tipo.requisitos),
        pasos: (pasos ?? []).map((p) => ({ orden: p.orden, nombre: p.nombre, area: p.area?.nombre ?? "" })),
      }}
    />
  )
}
