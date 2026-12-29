import "server-only"
import { cache } from "react"
import { redirect } from "next/navigation"
import { crearClienteServidor } from "@/lib/supabase/servidor"
import type { Enum, Fila } from "@/lib/database.types"
import { iniciales, nombreCompleto, ROLES } from "@/lib/dominio"
import type { UsuarioVista } from "@/lib/vistas"

export type Membresia = {
  area_id: string
  rol: Enum<"rol_area">
  ve_reservados: boolean
  area: Pick<Fila<"areas">, "id" | "codigo" | "nombre">
}

export type UsuarioActual = {
  id: string
  perfil: Fila<"perfiles">
  membresias: Membresia[]
  esInterno: boolean
  esAdmin: boolean
}

/** Usuario de la request actual (memoizado por request). */
export const obtenerUsuario = cache(async (): Promise<UsuarioActual | null> => {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.auth.getClaims()
  const id = data?.claims?.sub
  if (!id) return null

  const [{ data: perfil }, { data: membresias }] = await Promise.all([
    supabase.from("perfiles").select("*").eq("id", id).single(),
    supabase
      .from("miembros_area")
      .select("area_id, rol, ve_reservados, area:areas!miembros_area_area_id_fkey(id, codigo, nombre)")
      .eq("perfil_id", id),
  ])
  if (!perfil) return null

  const lista = (membresias ?? []).filter((m) => m.area) as Membresia[]
  return {
    id,
    perfil,
    membresias: lista,
    esInterno: lista.length > 0,
    esAdmin: perfil.es_admin,
  }
})

export function datosMenu(usuario: UsuarioActual) {
  return {
    nombre: nombreCompleto(usuario.perfil) === "—" ? usuario.perfil.email : nombreCompleto(usuario.perfil),
    email: usuario.perfil.email,
    iniciales: iniciales(usuario.perfil),
    areas: usuario.membresias.map((m) => ({ nombre: m.area.nombre, rol: ROLES[m.rol] })),
    esInterno: usuario.esInterno || usuario.esAdmin,
  }
}

/** Datos del usuario que necesitan las estructuras (shells) de la app. */
// Iguales a gestiona_novedades() y carga_novedades() en la base.
/** Bonificaciones, Liquidación y Dirección trabajan con las novedades de haberes. */
export const gestionaNovedades = (u: UsuarioActual) => u.esAdmin || u.membresias.some((m) => ["BONIF", "LIQ", "DIR"].includes(m.area.codigo))
/** Datos de Civitas («Liquida SÍ», ingreso, revista; migraciones 001900 y 002000): Registro, Liquidación o Administración. */
export const gestionaCivitas = (u: UsuarioActual) => u.esAdmin || u.membresias.some((m) => ["REG", "LIQ"].includes(m.area.codigo))
/**
 * Seguimiento de todos los expedientes e informes (sugerencias 3.1 y 3.2, 28/12/2026): la Dirección y el rol revisor
 * (área «Revisión», sin pasos: consulta sin modificar). Qué ve cada uno lo decide RLS (los reservados, con `ve_reservados`).
 */
export const veSeguimiento = (u: UsuarioActual) => u.esAdmin || u.membresias.some((m) => ["DIR", "REV"].includes(m.area.codigo))
/** Bonificaciones y Liquidación las cargan en Civitas. */
export const cargaNovedades = (u: UsuarioActual) => u.esAdmin || u.membresias.some((m) => ["BONIF", "LIQ"].includes(m.area.codigo))

export function usuarioVista(usuario: UsuarioActual): UsuarioVista {
  return {
    id: usuario.id,
    menu: datosMenu(usuario),
    areas: usuario.membresias.map((m) => ({ id: m.area_id, nombre: m.area.nombre, rol: m.rol })),
    esInterno: usuario.esInterno || usuario.esAdmin,
    esAdmin: usuario.esAdmin,
    perfilIncompleto: !usuario.perfil.nombre.trim() || !usuario.perfil.telefono,
  }
}

export async function requerirUsuario() {
  const usuario = await obtenerUsuario()
  if (!usuario) redirect("/ingresar")
  return usuario
}

export async function requerirInterno() {
  const usuario = await requerirUsuario()
  if (!usuario.esInterno && !usuario.esAdmin) redirect("/mis-tramites")
  return usuario
}

/**
 * Áreas donde la persona firma resoluciones: tiene rol firmante o jefe y el área tiene paso de firma
 * en algún circuito (lo mismo que exige firmar_actuacion). Vacío si no firma resoluciones.
 */
export const areasDeFirma = cache(async (usuario: UsuarioActual) => {
  const areas = usuario.membresias.filter((m) => m.rol === "firmante" || m.rol === "jefe").map((m) => m.area_id)
  if (areas.length === 0) return []
  const supabase = await crearClienteServidor()
  const { data } = await supabase.from("pasos_circuito").select("area_id").eq("accion", "firma").in("area_id", areas)
  return [...new Set((data ?? []).map((p) => p.area_id))]
})

/** Firma resoluciones y todavía no registró su firma: se le pide registrarla antes de empezar. */
export async function firmaPendiente(usuario: UsuarioActual) {
  if ((await areasDeFirma(usuario)).length === 0) return false
  const supabase = await crearClienteServidor()
  const { count: firmas } = await supabase
    .from("firmas_registradas")
    .select("id", { count: "exact", head: true })
    .eq("perfil_id", usuario.id)
    .eq("activa", true)
    .gte("version", 2)
  return (firmas ?? 0) === 0
}
