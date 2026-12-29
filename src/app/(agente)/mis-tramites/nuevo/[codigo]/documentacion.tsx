"use client"

import { FileCheck2, Footprints, Replace } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { SelectorArchivos } from "@/components/expediente/selector-archivo"
import type { OpcionRequisito, Requisito } from "@/lib/dominio"
import type { ArchivosPorRequisito, OpcionesDocumentacion } from "@/lib/documentacion"
import { cn } from "@/lib/utils"

/**
 * Paso «Documentación» del formulario: varios archivos por requisito (4.1), la opción de presentar en persona (4.2) y
 * la documentación alternativa (4.3), como pidió Capital Humano el 28/12/2026.
 */
export function PasoDocumentacion({
  requisitos,
  archivos,
  opciones,
  errores,
  alCambiarArchivos,
  alCambiarOpcion,
}: {
  requisitos: Requisito[]
  archivos: ArchivosPorRequisito
  opciones: OpcionesDocumentacion
  errores: Record<string, string>
  alCambiarArchivos: (clave: string, archivos: File[], error?: string) => void
  alCambiarOpcion: (clave: string, opcion: OpcionRequisito | null) => void
}) {
  return (
    <div className="grid gap-3">
      <p className="-mt-2 mb-1 text-sm text-muted-foreground">
        Podés sacarle una foto al documento con el celular. PDF o imagen, hasta 20 MB por archivo. Si un documento viene en varios archivos, adjuntalos
        todos en el mismo lugar.
      </p>
      {requisitos.map((r) => {
        const opcion = opciones[r.clave]
        const selector = (x: Requisito) => (
          <SelectorArchivos
            key={x.clave}
            titulo={x.nombre}
            descripcion={x.descripcion}
            obligatorio={x.obligatorio}
            archivos={archivos[x.clave] ?? []}
            error={errores[`archivo:${x.clave}`]}
            alCambiar={(lista, error) => alCambiarArchivos(x.clave, lista, error)}
          />
        )
        if (!r.presencial && !r.alternativa) return selector(r)
        return (
          <div key={r.clave} className={cn("grid gap-2 rounded-2xl border p-2", opcion && "border-primary/30 bg-primary/[0.03]")}>
            {opcion === "presencial" ? (
              <div className="flex items-start gap-3 rounded-xl bg-background p-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Footprints className="size-5" />
                </span>
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{r.nombre}: lo presentás en persona</p>
                  <p className="text-xs text-muted-foreground">
                    El trámite se inicia igual, pero sigue recién cuando lo entregues en Capital Humano (de 8 a 13). Te lo recordamos en tu trámite.
                  </p>
                </div>
              </div>
            ) : opcion === "alternativa" && r.alternativa ? (
              <>
                <p className="px-1.5 pt-1 text-xs text-muted-foreground">
                  En lugar de «{r.nombre}», adjuntá {r.alternativa.requisitos.length === 2 ? "estos dos documentos" : "estos documentos"}, juntos:
                </p>
                {r.alternativa.requisitos.map(selector)}
              </>
            ) : (
              selector(r)
            )}
            {r.presencial && (
              <Opcion
                id={`presencial-${r.clave}`}
                icono={Footprints}
                texto={r.presencial}
                activa={opcion === "presencial"}
                alCambiar={(v) => alCambiarOpcion(r.clave, v ? "presencial" : null)}
              />
            )}
            {r.alternativa && (
              <Opcion
                id={`alternativa-${r.clave}`}
                icono={Replace}
                texto={r.alternativa.opcion}
                activa={opcion === "alternativa"}
                alCambiar={(v) => alCambiarOpcion(r.clave, v ? "alternativa" : null)}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

function Opcion({
  id,
  icono: Icono,
  texto,
  activa,
  alCambiar,
}: {
  id: string
  icono: typeof Footprints
  texto: string
  activa: boolean
  alCambiar: (v: boolean) => void
}) {
  return (
    <div className="flex items-start gap-2.5 px-1.5 pb-1">
      <Checkbox id={id} checked={activa} onCheckedChange={(v) => alCambiar(v === true)} className="mt-0.5" />
      <Label htmlFor={id} className="text-sm leading-snug font-normal">
        <Icono className="mr-1 inline size-3.5 text-muted-foreground" />
        {texto}
      </Label>
    </div>
  )
}

/** En «Revisá y enviá»: qué se adjunta, qué va en persona y qué alternativa se eligió. */
export function ResumenDocumentacion({
  requisitos,
  archivos,
  opciones,
}: {
  requisitos: Requisito[]
  archivos: ArchivosPorRequisito
  opciones: OpcionesDocumentacion
}) {
  const fila = (r: Requisito) => {
    const lista = archivos[r.clave] ?? []
    return (
      <li key={r.clave} className="flex items-center gap-2 text-sm">
        {lista.length ? <FileCheck2 className="size-4 shrink-0 text-emerald-600" /> : <span className="size-4 shrink-0 rounded-full border border-dashed" />}
        <span className="min-w-0 flex-1 truncate">
          {r.nombre}
          {lista.length > 0 && <span className="text-muted-foreground"> · {lista.map((f) => f.name).join(", ")}</span>}
        </span>
        {!lista.length && <span className="text-xs text-muted-foreground">{r.obligatorio ? "Falta" : "Después"}</span>}
      </li>
    )
  }
  return (
    <ul className="space-y-1.5">
      {requisitos.flatMap((r) => {
        const opcion = opciones[r.clave]
        if (opcion === "presencial" && r.presencial) {
          return [
            <li key={r.clave} className="flex items-center gap-2 text-sm">
              <Footprints className="size-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate">{r.nombre}</span>
              <span className="text-xs text-muted-foreground">En persona</span>
            </li>,
          ]
        }
        if (opcion === "alternativa" && r.alternativa) return r.alternativa.requisitos.map(fila)
        return [fila(r)]
      })}
    </ul>
  )
}
