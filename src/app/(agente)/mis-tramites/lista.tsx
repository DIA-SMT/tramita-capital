"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Search, SearchX, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { IconoTramite } from "@/components/icono-tramite"
import { InsigniaEstado } from "@/components/insignias"
import { ESTADOS_ACTIVOS, estadoVisible, haceCuanto } from "@/lib/dominio"
import { cumpleBusqueda, cumpleEstado, type FiltroEstado } from "@/lib/mis-tramites"
import type { TramiteAgente } from "@/lib/vistas"
import { cn } from "@/lib/utils"

const ORDEN_ESTADO = { observado: 0, iniciado: 1, en_tramite: 2, resuelto: 3, archivado: 4, rechazado: 5 } as const

const TODOS_LOS_TIPOS = "todos"

function frase(t: TramiteAgente) {
  const paso = t.pasos.find((p) => p.orden === t.paso_actual)
  switch (t.estado) {
    case "observado":
      return "Capital Humano te pidió una corrección"
    case "iniciado":
      return `Recibido: ${t.area?.nombre ?? "Capital Humano"} lo está revisando`
    case "en_tramite":
      return paso ? `En curso: ${paso.nombre.toLowerCase()}` : "En curso"
    case "resuelto":
      return t.resultado === "rechazado" ? "No se hizo lugar: mirá la resolución" : "¡Aprobado! Falta la notificación final"
    case "archivado":
      return t.resultado === "rechazado" ? "Finalizado: no se hizo lugar" : "Finalizado"
    case "rechazado":
      return "No se hizo lugar"
  }
}

/** Recuadros que filtran, filtro por tipo, buscador y la lista de trámites del agente. */
export function ListaMisTramites({ tramites, base = "" }: { tramites: TramiteAgente[]; base?: string }) {
  const [estado, setEstado] = useState<FiltroEstado>("todos")
  const [tipo, setTipo] = useState(TODOS_LOS_TIPOS)
  const [q, setQ] = useState("")

  const lista = useMemo(
    () => [...tramites].sort((a, b) => ORDEN_ESTADO[a.estado] - ORDEN_ESTADO[b.estado] || b.updated_at.localeCompare(a.updated_at)),
    [tramites],
  )
  // Los tipos que el agente inició, por nombre, para el filtro.
  const tipos = useMemo(() => [...new Set(lista.map((t) => t.tipo?.nombre).filter((n): n is string => !!n))].sort((a, b) => a.localeCompare(b, "es")), [lista])
  const cuenta = (f: FiltroEstado) => lista.filter((t) => cumpleEstado(t, f)).length
  const filtrados = lista.filter((t) => cumpleEstado(t, estado) && (tipo === TODOS_LOS_TIPOS || t.tipo?.nombre === tipo) && cumpleBusqueda(t, q))
  const hayFiltro = estado !== "todos" || tipo !== TODOS_LOS_TIPOS || q.trim() !== ""
  const accion = cuenta("accion")

  // Tocar el recuadro activo lo apaga y vuelve a mostrar todos.
  const alternar = (f: FiltroEstado) => setEstado((e) => (e === f ? "todos" : f))
  const limpiar = () => {
    setEstado("todos")
    setTipo(TODOS_LOS_TIPOS)
    setQ("")
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Indicador icono={Clock} etiqueta="En curso" valor={cuenta("en_curso")} activo={estado === "en_curso"} alTocar={() => alternar("en_curso")} />
        <Indicador
          icono={AlertTriangle}
          etiqueta="Requieren tu acción"
          valor={accion}
          resaltar={accion > 0}
          activo={estado === "accion"}
          alTocar={() => alternar("accion")}
        />
        <Indicador icono={CheckCircle2} etiqueta="Finalizados" valor={cuenta("finalizados")} activo={estado === "finalizados"} alTocar={() => alternar("finalizados")} />
      </div>

      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscá por trámite o número de expediente"
              className="h-10 bg-card pl-9 text-base sm:text-sm"
              aria-label="Buscar en mis trámites"
            />
          </div>
          {tipos.length > 1 && (
            <Select value={tipo} onValueChange={setTipo}>
              <SelectTrigger className="h-10 w-full bg-card sm:w-64" aria-label="Filtrar por tipo de trámite">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS_LOS_TIPOS}>Todos los tipos de trámite</SelectItem>
                {tipos.map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        {hayFiltro && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <p>
              {filtrados.length === 1 ? "1 trámite" : `${filtrados.length} trámites`} de {lista.length}
              {estado !== "todos" && <> · {estado === "en_curso" ? "en curso" : estado === "accion" ? "que requieren tu acción" : "finalizados"}</>}
            </p>
            <Button variant="ghost" size="sm" onClick={limpiar}>
              <X /> Ver todos
            </Button>
          </div>
        )}
      </div>

      {filtrados.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed px-6 py-12 text-center">
          <SearchX className="size-8 text-muted-foreground/60" />
          <p className="mt-3 font-medium">Ningún trámite coincide</p>
          <p className="text-sm text-muted-foreground">Probá con otra búsqueda o tocá «Ver todos».</p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {filtrados.map((e) => (
            <Fila key={e.id} e={e} base={base} />
          ))}
        </ul>
      )}
    </>
  )
}

function Fila({ e, base }: { e: TramiteAgente; base: string }) {
  const pasos = [...e.pasos].sort((a, b) => a.orden - b.orden)
  const cerrado = !ESTADOS_ACTIVOS.includes(e.estado)
  return (
    <li>
      <Link
        href={`${base}/mis-tramites/${e.id}`}
        className={cn(
          "group flex items-start gap-3.5 rounded-2xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 sm:items-center sm:gap-4 sm:p-5",
          e.estado === "observado" && "border-amber-500/50 bg-amber-500/[0.04] ring-1 ring-amber-500/20",
        )}
      >
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl",
            e.estado === "observado" ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : cerrado ? "bg-emerald-500/10 text-emerald-600" : "bg-primary/10 text-primary",
          )}
        >
          {e.estado === "observado" ? <AlertTriangle className="size-5" /> : <IconoTramite icono={e.tipo?.icono ?? null} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{e.tipo?.nombre}</p>
            <InsigniaEstado
              estado={e.estado}
              visible={estadoVisible({
                estado: e.estado,
                resultado: e.resultado,
                instancia: e.instancia,
                areaCodigo: e.area?.codigo,
                accionPaso: pasos.find((p) => p.orden === e.paso_actual)?.accion,
              })}
            />
          </div>
          <p className="truncate text-sm text-muted-foreground">
            <span className="font-mono text-xs tabular">{e.numero}</span> · {e.asunto}
          </p>
          <p className={cn("mt-2 text-sm", e.estado === "observado" ? "font-medium text-amber-800 dark:text-amber-300" : "text-foreground/80")}>{frase(e)}</p>
          {pasos.length > 0 && e.estado !== "observado" && (
            <div className="mt-2 flex max-w-sm gap-1" aria-label={`Paso ${Math.min(e.paso_actual, pasos.length)} de ${pasos.length}`}>
              {pasos.map((p) => (
                <span
                  key={p.orden}
                  className={cn("h-1.5 flex-1 rounded-full", cerrado || p.orden < e.paso_actual ? "bg-primary" : p.orden === e.paso_actual ? "bg-primary/45" : "bg-muted")}
                />
              ))}
            </div>
          )}
          <p className="mt-2.5 flex items-center justify-between text-xs text-muted-foreground sm:hidden">
            <span>Actualizado {haceCuanto(e.updated_at)}</span>
            {e.estado === "observado" && <span className="rounded-full bg-amber-500 px-2.5 py-0.5 font-medium text-white">Responder</span>}
          </p>
        </div>
        <div className="hidden items-end gap-3 text-xs text-muted-foreground sm:flex sm:flex-col">
          <span>Actualizado {haceCuanto(e.updated_at)}</span>
          {e.estado === "observado" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-xs font-medium text-white">
              Responder <ArrowRight className="size-3" />
            </span>
          ) : (
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          )}
        </div>
      </Link>
    </li>
  )
}

function Indicador({
  icono: Icono,
  etiqueta,
  valor,
  resaltar,
  activo,
  alTocar,
}: {
  icono: typeof Clock
  etiqueta: string
  valor: number
  resaltar?: boolean
  activo: boolean
  alTocar: () => void
}) {
  return (
    <button
      type="button"
      onClick={alTocar}
      aria-pressed={activo}
      title={activo ? "Ver todos" : `Ver solo: ${etiqueta.toLowerCase()}`}
      className={cn(
        "rounded-2xl border bg-card p-4 text-left transition-all hover:border-primary/40 hover:shadow-md hover:shadow-primary/5 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        resaltar && "border-amber-500/40 bg-amber-500/5",
        activo && "border-primary bg-primary/[0.06] ring-1 ring-primary/40",
      )}
    >
      <Icono className={cn("size-4 text-muted-foreground", resaltar && "text-amber-600", activo && "text-primary")} />
      <p className="mt-2 text-2xl font-semibold tabular">{valor}</p>
      <p className="text-xs leading-tight text-muted-foreground">{etiqueta}</p>
    </button>
  )
}
