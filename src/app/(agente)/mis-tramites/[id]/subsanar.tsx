"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2, Reply } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { SelectorArchivos } from "@/components/expediente/selector-archivo"
import { subirDocumentos, type ArchivoPendiente } from "@/components/expediente/subir-documentos"
import type { DocumentoObservado } from "@/lib/dominio"
import { subsanarTramite } from "../acciones"

/**
 * Respuesta del agente a una observación. Si la oficina marcó documentos (sugerencia 2.2), cada uno tiene su lugar para
 * subir el archivo nuevo, que queda como reemplazo del observado. Siempre se puede escribir una aclaración y sumar otros.
 */
export function Subsanar({ expedienteId, observados = [], demo = false }: { expedienteId: string; observados?: DocumentoObservado[]; demo?: boolean }) {
  const router = useRouter()
  const [texto, setTexto] = useState("")
  const [nuevos, setNuevos] = useState<Record<string, File[]>>({})
  const [otros, setOtros] = useState<File[]>([])
  const [enviando, setEnviando] = useState(false)

  const sinReemplazo = observados.filter((o) => !nuevos[o.documento_id]?.length)
  const hayArchivos = otros.length > 0 || observados.some((o) => nuevos[o.documento_id]?.length)
  // Sin archivo nuevo para algún documento observado, hace falta explicar por qué.
  const listo = observados.length > 0 ? sinReemplazo.length === 0 || texto.trim() !== "" : texto.trim() !== "" || hayArchivos

  async function enviar() {
    if (!listo) {
      toast.error(observados.length ? "Subí el archivo nuevo de cada documento o explicá por qué no" : "Escribí una respuesta o adjuntá el documento solicitado")
      return
    }
    setEnviando(true)
    if (demo) {
      await new Promise((r) => setTimeout(r, 600))
      toast.success("Vista previa: respuesta enviada a Capital Humano")
      setEnviando(false)
      return
    }
    try {
      const archivos: ArchivoPendiente[] = [
        ...observados.flatMap((o) =>
          (nuevos[o.documento_id] ?? []).map((file) => ({ file, requisito_clave: o.requisito_clave ?? undefined, etiqueta: o.etiqueta, reemplaza: o.documento_id })),
        ),
        ...otros.map((file) => ({ file, etiqueta: "Subsanación" })),
      ]
      if (archivos.length) await subirDocumentos(expedienteId, archivos)
      const r = await subsanarTramite(expedienteId, texto)
      if (!r.ok) throw new Error(r.error)
      toast.success("Respuesta enviada", { description: "El expediente volvió a Capital Humano." })
      setTexto("")
      setNuevos({})
      setOtros([])
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo enviar la respuesta")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mt-4 space-y-3">
      {observados.map((o) => (
        <SelectorArchivos
          key={o.documento_id}
          titulo={`Nuevo: ${o.etiqueta}`}
          descripcion="Reemplaza al que observaron. PDF o foto, hasta 20 MB; podés subir más de un archivo."
          obligatorio
          archivos={nuevos[o.documento_id] ?? []}
          alCambiar={(lista, error) => {
            if (error) toast.error(error)
            setNuevos((x) => ({ ...x, [o.documento_id]: lista }))
          }}
        />
      ))}
      <Textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={observados.length ? "Si querés, agregá una aclaración…" : "Contanos qué corregiste o agregá una aclaración…"}
        rows={3}
        className="bg-background"
        disabled={enviando}
      />
      <SelectorArchivos
        titulo={observados.length ? "Otro documento" : "Documento corregido"}
        descripcion="PDF o foto, hasta 20 MB"
        archivos={otros}
        alCambiar={(lista, error) => {
          if (error) toast.error(error)
          setOtros(lista)
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={enviar} disabled={enviando}>
          {enviando ? <Loader2 className="animate-spin" /> : <Reply />} Enviar respuesta
        </Button>
        {observados.length > 0 && sinReemplazo.length > 0 && !texto.trim() && (
          <p className="text-xs text-muted-foreground">
            Falta el archivo nuevo de: {sinReemplazo.map((o) => o.etiqueta).join(", ")}.
          </p>
        )}
      </div>
    </div>
  )
}
