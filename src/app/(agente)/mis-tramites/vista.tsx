import Link from "next/link"
import { ArrowRight, Plus, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TiempoReal } from "@/components/tiempo-real"
import type { TramiteAgente } from "@/lib/vistas"
import { ListaMisTramites } from "./lista"

export function VistaMisTramites({
  usuarioId,
  nombre,
  tramites,
  base = "",
  demo = false,
}: {
  usuarioId: string
  nombre: string
  tramites: TramiteAgente[]
  base?: string
  demo?: boolean
}) {
  return (
    <div className="space-y-8">
      {!demo && <TiempoReal canal={`mis-${usuarioId}`} suscripciones={[{ tabla: "expedientes", filtro: `iniciador_id=eq.${usuarioId}` }]} />}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Hola{nombre ? `, ${nombre}` : ""} 👋</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Mis trámites</h1>
        </div>
        <Button asChild size="lg" className="hidden h-10 sm:inline-flex">
          <Link href={`${base}/mis-tramites/nuevo`}>
            <Plus /> Iniciar un trámite
          </Link>
        </Button>
      </div>

      {tramites.length === 0 ? (
        <div className="relative overflow-hidden rounded-3xl border bg-card px-6 py-14 text-center">
          <div className="fondo-marca pointer-events-none absolute inset-0 opacity-70" aria-hidden />
          <div className="relative">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-marca-2 to-marca-1 text-white shadow-lg shadow-primary/30">
              <Sparkles className="size-6" />
            </span>
            <h2 className="mt-5 text-lg font-semibold">Tus trámites, sin papel y sin filas</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Licencias, bonificaciones y asignaciones desde el celular. Te avisamos por email y WhatsApp cada vez que avanzan.
            </p>
            <Button asChild className="mt-6">
              <Link href={`${base}/mis-tramites/nuevo`}>
                Ver trámites disponibles <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <ListaMisTramites tramites={tramites} base={base} />
      )}
    </div>
  )
}

