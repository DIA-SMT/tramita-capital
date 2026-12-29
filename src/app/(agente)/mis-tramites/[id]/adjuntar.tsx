"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2, Paperclip } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SelectorArchivos } from "@/components/expediente/selector-archivo"
import { subirDocumentos } from "@/components/expediente/subir-documentos"
import { todosLosRequisitos, type Requisito } from "@/lib/dominio"

/**
 * Permite sumar documentación mientras el trámite está en curso (p. ej. el certificado de examen rendido). Ofrece
 * también los documentos de las alternativas y admite varios archivos para el mismo documento (sugerencia 4.1).
 */
export function AdjuntarDocumentacion({ expedienteId, requisitos: propios, demo = false }: { expedienteId: string; requisitos: Requisito[]; demo?: boolean }) {
  const router = useRouter()
  const requisitos = todosLosRequisitos(propios)
  const [abierto, setAbierto] = useState(false)
  const [requisito, setRequisito] = useState(requisitos[0]?.clave ?? "otro")
  const [archivos, setArchivos] = useState<File[]>([])
  const [enviando, setEnviando] = useState(false)

  if (!abierto) {
    return (
      <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setAbierto(true)}>
        <Paperclip /> Agregar documentación
      </Button>
    )
  }

  async function enviar() {
    if (archivos.length === 0) return
    setEnviando(true)
    if (demo) {
      await new Promise((r) => setTimeout(r, 600))
      toast.success("Vista previa: documento agregado")
      setEnviando(false)
      setAbierto(false)
      return
    }
    try {
      const r = requisitos.find((x) => x.clave === requisito)
      await subirDocumentos(
        expedienteId,
        archivos.map((file) => ({ file, requisito_clave: r?.clave, etiqueta: r?.nombre ?? "Documentación adicional" })),
      )
      toast.success(archivos.length === 1 ? "Documento agregado al expediente" : "Documentos agregados al expediente")
      setArchivos([])
      setAbierto(false)
      router.refresh()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo adjuntar")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-muted/50 p-3">
      <Select value={requisito} onValueChange={setRequisito}>
        <SelectTrigger className="w-full bg-background">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {requisitos.map((r) => (
            <SelectItem key={r.clave} value={r.clave}>
              {r.nombre}
            </SelectItem>
          ))}
          <SelectItem value="otro">Otro documento</SelectItem>
        </SelectContent>
      </Select>
      <SelectorArchivos titulo="Archivos" archivos={archivos} alCambiar={(lista) => setArchivos(lista)} />
      <div className="flex gap-2">
        <Button size="sm" onClick={enviar} disabled={archivos.length === 0 || enviando}>
          {enviando && <Loader2 className="animate-spin" />} Adjuntar
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setAbierto(false)} disabled={enviando}>
          Cancelar
        </Button>
      </div>
    </div>
  )
}
