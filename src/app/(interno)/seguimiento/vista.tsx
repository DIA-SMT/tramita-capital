"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { AlertTriangle, CheckCircle2, Clock, Download, Eye, Hourglass, Lock, Printer, ShieldAlert, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ESTADOS, fechaCorta } from "@/lib/dominio"
import {
  conAlerta,
  diasDesdeIngreso,
  enCurso,
  ESTADOS_CERRADOS,
  ESTADOS_SEGUIMIENTO,
  filtrar,
  informeCSV,
  matrizEnCurso,
  type FilaSeguimiento,
  type Filtros,
} from "@/lib/seguimiento"
import { cn } from "@/lib/utils"

const TODOS = "todos"
const POR_PAGINA = 100

function descargar(filas: FilaSeguimiento[]) {
  const url = URL.createObjectURL(new Blob([informeCSV(filas)], { type: "text/csv;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = `seguimiento-expedientes-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Seguimiento de todos los expedientes (sugerencias 3.1 y 3.2, 28/12/2026): conteos por departamento y estado, alertas
 * de plazo objetivo, el listado con enlace a cada expediente y el informe en CSV con los mismos filtros.
 */
export function VistaSeguimientoExpedientes({
  filas,
  areas,
  veReservados,
  sinAcceso = false,
  truncado = false,
  base = "",
}: {
  filas: FilaSeguimiento[]
  areas: { id: string; nombre: string }[]
  veReservados: boolean
  sinAcceso?: boolean
  truncado?: boolean
  base?: string
}) {
  const [filtros, setFiltros] = useState<Filtros>({})
  const [todos, setTodos] = useState(false)

  const tipos = useMemo(
    () => [...new Map(filas.map((f) => [f.tipo.codigo, f.tipo.nombre])).entries()].sort((a, b) => a[1].localeCompare(b[1])),
    [filas],
  )
  // Los conteos y las alertas usan departamento, tipo y período; el estado elegido filtra el listado y el informe.
  const sinEstado = useMemo(() => filtrar(filas, { ...filtros, estado: undefined }), [filas, filtros])
  const lista = useMemo(() => filtrar(filas, filtros), [filas, filtros])
  const matriz = useMemo(() => matrizEnCurso(sinEstado), [sinEstado])
  const alertas = useMemo(() => conAlerta(sinEstado), [sinEstado])

  if (sinAcceso) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border bg-card p-6 text-center">
        <ShieldAlert className="mx-auto size-8 text-muted-foreground" />
        <h1 className="mt-3 text-lg font-semibold">Seguimiento de expedientes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Lo ven la Dirección de Capital Humano y quienes tienen el rol de revisión.</p>
      </div>
    )
  }

  const vencidos = alertas.filter((a) => a.alerta.tipo === "vencido").length
  const porVencer = alertas.length - vencidos
  const cerrados = sinEstado.filter((f) => ESTADOS_CERRADOS.includes(f.estado)).length
  const observados = sinEstado.filter((f) => f.estado === "observado").length
  const hayFiltros = Object.values(filtros).some(Boolean)
  const poner = (cambio: Partial<Filtros>) => {
    setFiltros((f) => ({ ...f, ...cambio }))
    setTodos(false)
  }
  const nombreArea = filtros.area ? areas.find((a) => a.id === filtros.area)?.nombre : null
  const visibles = todos ? lista : lista.slice(0, POR_PAGINA)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Eye className="size-6 text-primary" /> Seguimiento
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Todos los expedientes de Capital Humano: en qué estado está cada uno, en qué departamento y cuáles pasan el plazo objetivo. Es
            de consulta: desde acá no se firma ni se modifica nada.
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer /> Imprimir
          </Button>
          <Button
            onClick={() => {
              if (lista.length === 0) return void toast.info("No hay expedientes para el informe con estos filtros")
              descargar(lista)
            }}
          >
            <Download /> Descargar informe (CSV)
          </Button>
        </div>
      </div>

      {/* Filtros: departamento, tipo, estado y período de ingreso */}
      <section className="grid grid-cols-1 gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-2 sm:items-end lg:grid-cols-3 2xl:grid-cols-[1.2fr_1.2fr_1fr_auto_auto_auto] print:hidden">
        <div className="grid gap-1.5">
          <Label htmlFor="filtro-area">Departamento</Label>
          <Select value={filtros.area ?? TODOS} onValueChange={(v) => poner({ area: v === TODOS ? undefined : v })}>
            <SelectTrigger id="filtro-area" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODOS}>Todos los departamentos</SelectItem>
              {areas.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="filtro-tipo">Trámite</Label>
          <Select value={filtros.tipo ?? TODOS} onValueChange={(v) => poner({ tipo: v === TODOS ? undefined : v })}>
            <SelectTrigger id="filtro-tipo" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODOS}>Todos los trámites</SelectItem>
              {tipos.map(([codigo, nombre]) => (
                <SelectItem key={codigo} value={codigo}>
                  {nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="filtro-estado">Estado</Label>
          <Select value={filtros.estado ?? TODOS} onValueChange={(v) => poner({ estado: v === TODOS ? undefined : (v as Filtros["estado"]) })}>
            <SelectTrigger id="filtro-estado" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODOS}>Todos los estados</SelectItem>
              <SelectItem value="en_curso">En curso</SelectItem>
              {ESTADOS_SEGUIMIENTO.map((e) => (
                <SelectItem key={e} value={e}>
                  {ESTADOS[e].etiqueta}
                </SelectItem>
              ))}
              <SelectItem value="cerrados">Cerrados</SelectItem>
              {ESTADOS_CERRADOS.map((e) => (
                <SelectItem key={e} value={e}>
                  {ESTADOS[e].etiqueta}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="filtro-desde">Ingresó desde</Label>
          <Input id="filtro-desde" type="date" value={filtros.desde ?? ""} max={filtros.hasta} onChange={(e) => poner({ desde: e.target.value || undefined })} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="filtro-hasta">Hasta</Label>
          <Input id="filtro-hasta" type="date" value={filtros.hasta ?? ""} min={filtros.desde} onChange={(e) => poner({ hasta: e.target.value || undefined })} />
        </div>
        <Button variant="ghost" disabled={!hayFiltros} onClick={() => poner({ area: undefined, tipo: undefined, estado: undefined, desde: undefined, hasta: undefined })}>
          <X /> Limpiar
        </Button>
      </section>

      {!veReservados && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" /> No ves los expedientes reservados (datos de salud): para verlos, Administración tiene que habilitarlos en tu área.
        </p>
      )}
      {truncado && <p className="text-xs text-muted-foreground">Se muestran los expedientes más recientes. Para períodos anteriores, filtrá por fecha.</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Indicador icono={Hourglass} etiqueta="En curso" valor={matriz.totales.total} />
        <Indicador icono={Clock} etiqueta="Esperan al agente" detalle="observados" valor={observados} />
        <Indicador icono={AlertTriangle} etiqueta="Plazo vencido" valor={vencidos} tono={vencidos ? "alerta" : undefined} onClick={vencidos ? () => document.getElementById("alertas")?.scrollIntoView({ behavior: "smooth" }) : undefined} />
        <Indicador icono={Clock} etiqueta="Por vencer" valor={porVencer} tono={porVencer ? "aviso" : undefined} />
        <Indicador icono={CheckCircle2} etiqueta="Cerrados" detalle={filtros.desde || filtros.hasta ? "en el período" : "en total"} valor={cerrados} />
      </div>

      {/* Por departamento y estado */}
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
          <h2 className="text-sm font-medium">En curso, por departamento y estado</h2>
          <p className="text-xs text-muted-foreground print:hidden">Tocá un departamento para ver solo lo suyo.</p>
        </div>
        {matriz.filas.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">No hay expedientes en curso con estos filtros.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Departamento</th>
                  {ESTADOS_SEGUIMIENTO.map((e) => (
                    <th key={e} className="px-3 py-2 text-right font-medium">
                      {e === "resuelto" ? "Resuelto, sin cerrar" : ESTADOS[e].etiqueta}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-right font-medium">Total</th>
                  <th className="px-4 py-2 text-right font-medium">Vencidos</th>
                </tr>
              </thead>
              <tbody>
                {matriz.filas.map((f) => {
                  const elegida = filtros.area === f.area.id
                  return (
                    <tr key={f.area.id} className={cn("border-t", elegida && "bg-primary/[0.06]")}>
                      <td className="px-4 py-2">
                        <button
                          type="button"
                          onClick={() => poner({ area: elegida ? undefined : f.area.id })}
                          aria-pressed={elegida}
                          className="text-left font-medium hover:text-primary hover:underline"
                        >
                          {f.area.nombre}
                        </button>
                      </td>
                      {ESTADOS_SEGUIMIENTO.map((e) => (
                        <td key={e} className={cn("tabular px-3 py-2 text-right", !f.porEstado[e] && "text-muted-foreground/50")}>
                          {f.porEstado[e]}
                        </td>
                      ))}
                      <td className="tabular px-3 py-2 text-right font-medium">{f.total}</td>
                      <td className={cn("tabular px-4 py-2 text-right", f.vencidos ? "font-semibold text-rose-700 dark:text-rose-300" : "text-muted-foreground/50")}>
                        {f.vencidos}
                      </td>
                    </tr>
                  )
                })}
                <tr className="border-t bg-muted/40 font-medium">
                  <td className="px-4 py-2">Total</td>
                  {ESTADOS_SEGUIMIENTO.map((e) => (
                    <td key={e} className="tabular px-3 py-2 text-right">
                      {matriz.totales[e]}
                    </td>
                  ))}
                  <td className="tabular px-3 py-2 text-right">{matriz.totales.total}</td>
                  <td className="tabular px-4 py-2 text-right">{matriz.totales.vencidos}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Alertas de plazo objetivo */}
      <section id="alertas" className="rounded-2xl border bg-card">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-medium">Alertas de plazo{nombreArea ? ` · ${nombreArea}` : ""}</h2>
          <p className="text-xs text-muted-foreground">Los que superaron el plazo objetivo del trámite o están en el último tramo, en días corridos desde el ingreso.</p>
        </div>
        {alertas.length === 0 ? (
          <p className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-emerald-600" /> Ningún expediente en curso pasa su plazo.
          </p>
        ) : (
          <ul className="divide-y">
            {alertas.slice(0, 50).map(({ fila: f, alerta }) => (
              <li key={f.id}>
                <Link href={`${base}/expedientes/${f.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm hover:bg-muted/50">
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                      alerta.tipo === "vencido" ? "bg-rose-500/10 text-rose-700 dark:text-rose-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-300",
                    )}
                  >
                    {alerta.tipo === "vencido" ? `Vencido hace ${-alerta.restan} ${-alerta.restan === 1 ? "día" : "días"}` : alerta.restan === 0 ? "Vence hoy" : `Vence en ${alerta.restan} ${alerta.restan === 1 ? "día" : "días"}`}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{f.tipo.nombre}</span>
                    <span className="text-muted-foreground"> · {f.agente}</span>
                    {f.reservado && <Lock className="ml-1 inline size-3 text-muted-foreground" aria-label="Reservado" />}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    <span className="font-mono">{f.numero}</span> · {f.area?.nombre ?? "—"} · {alerta.dias} de {alerta.plazo} días
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Listado */}
      <section className="rounded-2xl border bg-card">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
          <h2 className="text-sm font-medium">
            Expedientes ({lista.length}){nombreArea ? ` · ${nombreArea}` : ""}
          </h2>
          <p className="text-xs text-muted-foreground">El informe en CSV lleva todos los de este listado.</p>
        </div>
        {lista.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">Ningún expediente coincide con los filtros.</p>
        ) : (
          <>
            <ul className="divide-y">
              {visibles.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`${base}/expedientes/${f.id}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 px-4 py-2.5 text-sm hover:bg-muted/50 md:grid-cols-[9rem_minmax(0,1.4fr)_minmax(0,1fr)_8rem_6rem]"
                  >
                    <span className="font-mono text-xs text-muted-foreground md:self-center">{f.numero}</span>
                    <span className={cn("justify-self-end rounded-full px-2 py-0.5 text-xs md:order-4 md:justify-self-start md:self-center", ESTADOS[f.estado].clase)}>
                      {ESTADOS[f.estado].etiqueta}
                    </span>
                    <span className="col-span-2 min-w-0 truncate md:order-2 md:col-span-1 md:self-center">
                      <span className="font-medium">{f.tipo.nombre}</span>
                      <span className="text-muted-foreground"> · {f.agente}</span>
                      {f.reservado && <Lock className="ml-1 inline size-3 text-muted-foreground" aria-label="Reservado" />}
                    </span>
                    <span className="col-span-2 truncate text-xs text-muted-foreground md:order-3 md:col-span-1 md:self-center">
                      {enCurso(f) ? (f.area?.nombre ?? "—") : f.cerrado_at ? `Cerrado el ${fechaCorta(f.cerrado_at)}` : "Cerrado"}
                    </span>
                    <span className="col-span-2 text-xs text-muted-foreground md:order-5 md:col-span-1 md:self-center md:text-right">
                      {fechaCorta(f.created_at)} · {diasDesdeIngreso(f)} d
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {lista.length > visibles.length && (
              <div className="border-t p-3 text-center print:hidden">
                <Button variant="outline" size="sm" onClick={() => setTodos(true)}>
                  Mostrar los {lista.length}
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function Indicador({
  icono: Icono,
  etiqueta,
  valor,
  detalle,
  tono,
  onClick,
}: {
  icono: typeof Clock
  etiqueta: string
  valor: number
  detalle?: string
  tono?: "alerta" | "aviso"
  onClick?: () => void
}) {
  const Elemento = onClick ? "button" : "div"
  return (
    <Elemento
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "rounded-2xl border bg-card p-4 text-left",
        tono === "alerta" && "border-rose-500/30 bg-rose-500/[0.04]",
        tono === "aviso" && "border-amber-500/30 bg-amber-500/[0.04]",
        onClick && "transition-colors hover:border-rose-500/50",
      )}
    >
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icono className={cn("size-3.5", tono === "alerta" && "text-rose-600", tono === "aviso" && "text-amber-600")} /> {etiqueta}
      </span>
      <span className="tabular mt-1 block text-2xl font-semibold">{valor}</span>
      {detalle && <span className="block text-xs text-muted-foreground">{detalle}</span>}
    </Elemento>
  )
}
