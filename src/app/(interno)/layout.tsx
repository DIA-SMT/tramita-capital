import { ShellInterno } from "@/components/interno/shell"
import { ESTADOS_EN_CURSO_AREA } from "@/lib/dominio"
import { colaDeFirmaDe } from "@/lib/firmar"
import { crearClienteServidor } from "@/lib/supabase/servidor"
import { firmaPendiente, gestionaCivitas, gestionaNovedades, requerirInterno, usuarioVista, veSeguimiento } from "@/lib/usuario"

export default async function LayoutInterno({ children }: LayoutProps<"/">) {
  const usuario = await requerirInterno()
  const supabase = await crearClienteServidor()
  const areas = usuario.membresias.map((m) => m.area_id)
  const conNovedades = gestionaNovedades(usuario)
  const [{ count }, { count: novedades }, sinFirma, cola] = await Promise.all([
    areas.length
      ? supabase.from("expedientes").select("id", { count: "exact", head: true }).in("area_actual_id", areas).in("estado", ESTADOS_EN_CURSO_AREA)
      : Promise.resolve({ count: 0 }),
    conNovedades
      ? supabase.from("novedades_haberes").select("id", { count: "exact", head: true }).eq("estado", "pendiente")
      : Promise.resolve({ count: null }),
    firmaPendiente(usuario),
    colaDeFirmaDe(usuario),
  ])

  return (
    <ShellInterno
      usuario={usuarioVista(usuario)}
      pendientes={count ?? 0}
      novedades={conNovedades ? (novedades ?? 0) : null}
      paraFirmar={cola ? cola.length : null}
      firmaPendiente={sinFirma}
      civitas={gestionaCivitas(usuario)}
      seguimiento={veSeguimiento(usuario)}
    >
      {children}
    </ShellInterno>
  )
}
