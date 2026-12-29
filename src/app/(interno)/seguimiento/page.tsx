import type { Metadata } from "next"
import { nombreCompleto } from "@/lib/dominio"
import type { FilaSeguimiento } from "@/lib/seguimiento"
import { crearClienteServidor } from "@/lib/supabase/servidor"
import { requerirInterno, veSeguimiento } from "@/lib/usuario"
import { VistaSeguimientoExpedientes } from "./vista"

export const metadata: Metadata = { title: "Seguimiento" }

/** Hasta cuántos expedientes trae: el informe y los conteos se arman con estos. */
const MAXIMO = 5000

/**
 * Seguimiento de todos los expedientes (sugerencias 3.1 y 3.2 de Capital Humano, 28/12/2026): la Dirección y el rol
 * revisor. Las lecturas pasan por RLS: los reservados aparecen solo para quien tiene `ve_reservados`.
 */
export default async function Seguimiento() {
  const usuario = await requerirInterno()
  const veReservados = usuario.esAdmin || usuario.membresias.some((m) => m.ve_reservados)
  if (!veSeguimiento(usuario)) return <VistaSeguimientoExpedientes filas={[]} areas={[]} veReservados={veReservados} sinAcceso />

  const supabase = await crearClienteServidor()
  const [{ data: expedientes }, { data: areas }] = await Promise.all([
    supabase
      .from("expedientes")
      .select(
        "id, numero, asunto, estado, resultado, reservado, prioridad, created_at, cerrado_at, iniciador_id, tipo:tipos_tramite!expedientes_tipo_tramite_id_fkey(codigo, nombre, plazo_dias), area:areas!expedientes_area_actual_id_fkey(id, nombre)",
      )
      .order("created_at", { ascending: false })
      .limit(MAXIMO),
    supabase.from("areas").select("id, nombre").order("nombre"),
  ])

  // Solo el nombre del agente: el perfil completo lo leen las áreas que tienen o tuvieron su trámite.
  const ids = [...new Set((expedientes ?? []).map((e) => e.iniciador_id))]
  const { data: personas } = ids.length ? await supabase.rpc("perfiles_basicos", { p_ids: ids }) : { data: [] }
  const nombres = new Map((personas ?? []).map((p) => [p.id, nombreCompleto(p)]))

  const filas: FilaSeguimiento[] = (expedientes ?? []).flatMap((e) =>
    e.tipo
      ? [
          {
            id: e.id,
            numero: e.numero,
            asunto: e.asunto,
            estado: e.estado,
            resultado: e.resultado,
            reservado: e.reservado,
            prioridad: e.prioridad,
            created_at: e.created_at,
            cerrado_at: e.cerrado_at,
            tipo: e.tipo,
            area: e.area,
            agente: nombres.get(e.iniciador_id) ?? "—",
          },
        ]
      : [],
  )

  return <VistaSeguimientoExpedientes filas={filas} areas={areas ?? []} veReservados={veReservados} truncado={filas.length >= MAXIMO} />
}
