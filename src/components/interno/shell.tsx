import Link from "next/link"
import { HiloMarca, Isotipo, Marca } from "@/components/marca"
import { Campana } from "@/components/campana"
import { AvisoFirma } from "@/components/interno/aviso-firma"
import { MenuUsuario } from "@/components/menu-usuario"
import { Buscador } from "@/components/interno/buscador"
import { MenuMovil } from "@/components/interno/menu-movil"
import { Navegacion } from "@/components/interno/navegacion"
import { esResponsable } from "@/lib/dominio"
import type { UsuarioVista } from "@/lib/vistas"

/** Estructura del espacio de trabajo interno: barra lateral, buscador, avisos y menú. */
export function ShellInterno({
  usuario,
  pendientes,
  paraFirmar = null,
  novedades = null,
  firmaPendiente = false,
  civitas = false,
  seguimiento = false,
  base = "",
  children,
}: {
  usuario: UsuarioVista
  pendientes?: number
  /** Resoluciones que esperan la firma de esta persona; null si no firma resoluciones. */
  paraFirmar?: number | null
  /** Novedades de haberes pendientes; null si la persona no trabaja con ellas. */
  novedades?: number | null
  /** Firma resoluciones y todavía no registró su firma: se le pide antes de empezar. */
  firmaPendiente?: boolean
  /** Importa los datos de Civitas (Registro, Liquidación o Administración). */
  civitas?: boolean
  /** Dirección y rol revisor: seguimiento de todos los expedientes (sugerencias 3.1 y 3.2). */
  seguimiento?: boolean
  base?: string
  children: React.ReactNode
}) {
  const menu = { pendientes, paraFirmar, novedades, responsable: esResponsable(usuario), firmaPendiente, civitas, seguimiento, base }
  // Quien tiene muchas áreas (administración) ve las primeras y cuántas más.
  const areas = usuario.areas.slice(0, 3)
  return (
    <div className="flex min-h-svh">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
        Ir al contenido
      </a>
      <aside className="sticky top-0 hidden h-svh w-56 shrink-0 flex-col overflow-hidden bg-sidebar p-4 text-sidebar-foreground print:hidden lg:flex xl:w-64">
        {/* Marca de agua del logo y brillo celeste: identidad sin ruido. */}
        <Isotipo claro className="pointer-events-none absolute -right-16 -bottom-10 h-72 w-auto opacity-[0.05]" />
        <span aria-hidden className="pointer-events-none absolute -top-24 -left-24 size-64 rounded-full bg-marca-2/20 blur-3xl" />
        <Link href={`${base}/bandeja`} className="relative mb-6 px-1">
          <Marca claro />
        </Link>
        <div className="relative -mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-4">
          <Navegacion {...menu} />
        </div>
        <div className="relative mt-2 rounded-2xl border border-sidebar-border bg-white/5 p-3 text-xs text-sidebar-foreground/70">
          <p className="font-medium text-sidebar-foreground">Tus áreas</p>
          <ul className="mt-1.5 space-y-1">
            {areas.map((a) => (
              <li key={a.id} className="flex items-center gap-1.5">
                <span className="size-1.5 shrink-0 rounded-full bg-marca-3" />
                <span className="truncate">{a.nombre}</span>
              </li>
            ))}
            {usuario.areas.length > areas.length && <li className="pl-3">y {usuario.areas.length - areas.length} más</li>}
            {usuario.areas.length === 0 && <li>Administración</li>}
          </ul>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <HiloMarca className="print:hidden" />
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur print:hidden sm:px-6">
          <MenuMovil {...menu} />
          <Buscador base={base} paraFirmar={paraFirmar !== null} responsable={menu.responsable} civitas={civitas} seguimiento={seguimiento} />
          <div className="ml-auto flex items-center gap-1">
            <Campana perfilId={usuario.id} rutaBase={`${base}/expedientes`} demo={!!base} />
            <MenuUsuario datos={usuario.menu} base={base} />
          </div>
        </header>
        <main id="contenido" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 print:p-0">
          {firmaPendiente && <AvisoFirma base={base} />}
          {children}
        </main>
      </div>
    </div>
  )
}
