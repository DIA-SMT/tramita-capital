"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { devolverExpediente } from "@/app/(interno)/expedientes/[id]/acciones"
import type { OpcionDevolucion } from "@/lib/dominio"

const MOTIVOS = [
  "Corregir el período desde el que rige.",
  "Completar los datos marcados [COMPLETAR].",
  "Revisar el sentido: el dictamen aconseja lo contrario.",
  "Corregir los datos del agente.",
]

/**
 * Devolver para corregir: el expediente vuelve al último paso del área elegida (migración 001500), asignado a quien lo
 * trabajó ahí, con lo que hay que corregir como providencia del pase. Se usa en «Para firmar» (el proyecto sin firmar) y
 * en la tarea de cualquier paso (sugerencia 2 de Capital Humano, 29/12/2026). Desde ahí sigue el circuito: vuelve a
 * pasar por las oficinas siguientes, o directo a quien lo devolvió si la corrección no las cambia.
 */
export function Devolver({
  expedienteId,
  opciones,
  titulo = "Devolver para corregir",
  descripcion = "El expediente vuelve a la oficina que elijas, a quien lo trabajó ahí. Lo que escribas queda como providencia del pase y le llega en el aviso.",
  etiqueta = "Devolver para corregir",
  prefijo = "Se devuelve para corregir.",
  variante = "outline",
  tamano = "default",
  className,
  rutaTras,
  deshabilitado = false,
  demo = false,
}: {
  expedienteId: string
  /** La primera es la sugerida: el área del paso anterior. */
  opciones: OpcionDevolucion[]
  titulo?: string
  descripcion?: string
  etiqueta?: string
  /** Encabeza la providencia del pase. */
  prefijo?: string
  variante?: "outline" | "ghost"
  tamano?: "default" | "sm" | "lg"
  className?: string
  /** Adónde ir después (la cola de «Para firmar»); sin ruta, se queda en el expediente. */
  rutaTras?: string
  deshabilitado?: boolean
  demo?: boolean
}) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [area, setArea] = useState(opciones[0]?.id ?? "")
  const [texto, setTexto] = useState("")
  const [pendiente, setPendiente] = useState(false)
  if (opciones.length === 0) return null
  const elegida = opciones.find((o) => o.id === area) ?? opciones[0]

  function terminar() {
    setPendiente(false)
    setAbierto(false)
    setTexto("")
    if (rutaTras) router.push(rutaTras)
    router.refresh()
  }

  async function devolver() {
    setPendiente(true)
    if (demo) {
      await new Promise((r) => setTimeout(r, 500))
      toast.success(`Vista previa: devuelto a ${elegida.nombre}`, { description: "Le avisamos a quien lo trabajó en ese paso." })
      return terminar()
    }
    const r = await devolverExpediente({ expedienteId, haciaArea: elegida.id, motivo: `${prefijo} ${texto.trim()}`.trim() })
    if (!r.ok) {
      toast.error(r.error ?? "No se pudo devolver el expediente")
      setPendiente(false)
      return
    }
    toast.success(`Devuelto a ${elegida.nombre}`, { description: "Le avisamos a quien lo trabajó en ese paso. Corregido, sigue el circuito." })
    terminar()
  }

  return (
    <>
      <Button variant={variante} size={tamano} className={className} onClick={() => setAbierto(true)} disabled={deshabilitado}>
        <Undo2 /> {etiqueta}
      </Button>
      <Dialog open={abierto} onOpenChange={(o) => !pendiente && setAbierto(o)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            <DialogDescription>{descripcion}</DialogDescription>
          </DialogHeader>

          {opciones.length > 1 && (
            <RadioGroup value={elegida.id} onValueChange={setArea} className="gap-2" aria-label="Oficina a la que vuelve">
              {opciones.map((o) => (
                <Label
                  key={o.id}
                  htmlFor={`devolver-${o.id}`}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 font-normal has-[[data-state=checked]]:border-primary/40 has-[[data-state=checked]]:bg-primary/[0.04]"
                >
                  <RadioGroupItem id={`devolver-${o.id}`} value={o.id} className="mt-0.5" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{o.nombre}</span>
                    <span className="block text-xs text-muted-foreground first-letter:uppercase">{o.detalle}</span>
                  </span>
                </Label>
              ))}
            </RadioGroup>
          )}
          {opciones.length === 1 && (
            <p className="rounded-xl border bg-muted/40 p-3 text-sm">
              Vuelve a <span className="font-medium">{elegida.nombre}</span>: {elegida.detalle}.
            </p>
          )}

          <div className="grid gap-2">
            <Label htmlFor="devolver-texto">Qué hay que corregir</Label>
            <Textarea
              id="devolver-texto"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={3}
              maxLength={1800}
              placeholder="Explicá qué hay que cambiar y en qué documento."
            />
            <div className="flex flex-wrap gap-1.5">
              {MOTIVOS.map((m) => (
                <button key={m} type="button" onClick={() => setTexto(m)} className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted">
                  {m}
                </button>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAbierto(false)} disabled={pendiente}>
              Cancelar
            </Button>
            <Button onClick={devolver} disabled={pendiente || texto.trim().length < 10}>
              {pendiente ? <Loader2 className="animate-spin" /> : <Undo2 />} Devolver a {elegida.nombre}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
