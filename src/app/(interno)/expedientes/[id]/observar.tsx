"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { FileWarning, FileText, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { observarExpediente } from "./acciones"

export type DocumentoObservable = { id: string; nombre_archivo: string; etiqueta: string }

const SUGERENCIAS_GENERALES = ["Falta la firma y el sello del profesional.", "El documento adjunto no es legible.", "Falta adjuntar la constancia original."]
const SUGERENCIAS_DOCUMENTO = ["No es legible.", "Está incompleto.", "No corresponde a lo pedido.", "Falta la firma o el sello."]

/**
 * Observar al agente (sugerencia 2.2 de Capital Humano, 28/12/2026): un motivo general y, si hace falta, cada documento
 * mal cargado con su propio motivo. El agente ve la lista en el aviso y en su trámite, y reemplaza cada documento.
 */
export function DialogoObservar({
  abierto,
  alCerrar,
  expedienteId,
  documentos,
  demo = false,
}: {
  abierto: boolean
  alCerrar: () => void
  expedienteId: string
  documentos: DocumentoObservable[]
  demo?: boolean
}) {
  const router = useRouter()
  const [texto, setTexto] = useState("")
  const [motivos, setMotivos] = useState<Record<string, string>>({})
  const [pendiente, iniciar] = useTransition()

  const marcados = Object.keys(motivos)
  const sinMotivo = marcados.filter((id) => !motivos[id].trim())
  const listo = (texto.trim() !== "" || marcados.length > 0) && sinMotivo.length === 0

  const alternar = (id: string, marcar: boolean) =>
    setMotivos((m) => (marcar ? { ...m, [id]: m[id] ?? "" } : Object.fromEntries(Object.entries(m).filter(([k]) => k !== id))))

  function cerrar() {
    if (pendiente) return
    setTexto("")
    setMotivos({})
    alCerrar()
  }

  function enviar() {
    if (!listo) return
    const lista = documentos
      .filter((d) => motivos[d.id] !== undefined)
      .map((d) => ({ documento_id: d.id, etiqueta: d.etiqueta, motivo: motivos[d.id].trim() }))
    iniciar(async () => {
      if (demo) {
        await new Promise((r) => setTimeout(r, 400))
        toast.success("Vista previa: observación enviada al agente")
      } else {
        const r = await observarExpediente(expedienteId, texto, lista)
        if (!r.ok) return void toast.error(r.error)
        toast.success("Observación enviada al agente")
        router.refresh()
      }
      setTexto("")
      setMotivos({})
      alCerrar()
    })
  }

  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Observar al agente</DialogTitle>
          <DialogDescription>Le avisamos al instante por email y por Migue. El expediente queda en espera de su respuesta.</DialogDescription>
        </DialogHeader>

        {documentos.length > 0 && (
          <div className="grid gap-2">
            <Label>Documentos a corregir</Label>
            <p className="-mt-1 text-xs text-muted-foreground">Tildá cada documento mal cargado y decí qué tiene que corregir: el agente lo reemplaza desde su trámite.</p>
            <ul className="grid gap-2">
              {documentos.map((d) => {
                const marcado = motivos[d.id] !== undefined
                const falta = marcado && !motivos[d.id].trim()
                return (
                  <li key={d.id} className={cn("rounded-xl border p-3 transition-colors", marcado && "border-amber-500/40 bg-amber-500/[0.04]")}>
                    <div className="flex items-start gap-2.5">
                      <Checkbox id={`obs-${d.id}`} checked={marcado} onCheckedChange={(v) => alternar(d.id, v === true)} className="mt-0.5" />
                      <Label htmlFor={`obs-${d.id}`} className="min-w-0 flex-1 flex-col items-start gap-0 font-normal">
                        <span className="text-sm font-medium">{d.etiqueta}</span>
                        <span className="flex max-w-full items-center gap-1 truncate text-xs text-muted-foreground">
                          <FileText className="size-3 shrink-0" /> {d.nombre_archivo}
                        </span>
                      </Label>
                      {marcado && <FileWarning className="size-4 shrink-0 text-amber-600" />}
                    </div>
                    {marcado && (
                      <div className="mt-2.5 grid gap-1.5 pl-6.5">
                        <Textarea
                          value={motivos[d.id]}
                          onChange={(e) => setMotivos((m) => ({ ...m, [d.id]: e.target.value.slice(0, 1000) }))}
                          placeholder="Qué tiene que corregir en este documento"
                          rows={2}
                          aria-label={`Qué corregir en ${d.etiqueta}`}
                          aria-invalid={falta}
                          autoFocus
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {SUGERENCIAS_DOCUMENTO.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setMotivos((x) => ({ ...x, [d.id]: m }))}
                              className="rounded-full border bg-background px-2.5 py-0.5 text-xs text-muted-foreground hover:bg-muted"
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        <div className="grid gap-2">
          <Label htmlFor="observacion-general">{documentos.length > 0 ? "Algo más (opcional si marcaste documentos)" : "Qué falta o qué tiene que corregir"}</Label>
          <Textarea
            id="observacion-general"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Explicá con claridad qué falta o qué tiene que corregir."
            rows={3}
          />
          <div className="flex flex-wrap gap-1.5">
            {SUGERENCIAS_GENERALES.map((m) => (
              <button key={m} type="button" onClick={() => setTexto(m)} className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted">
                {m}
              </button>
            ))}
          </div>
        </div>

        <DialogFooter className="items-center">
          {sinMotivo.length > 0 && <p className="text-xs text-destructive sm:mr-auto">Falta decir qué corregir en {sinMotivo.length === 1 ? "un documento" : `${sinMotivo.length} documentos`}.</p>}
          <Button disabled={pendiente || !listo} onClick={enviar}>
            {pendiente && <Loader2 className="animate-spin" />} Enviar observación
            {marcados.length > 0 && ` (${marcados.length} ${marcados.length === 1 ? "documento" : "documentos"})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
