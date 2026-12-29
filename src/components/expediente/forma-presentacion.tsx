import { Footprints, Replace } from "lucide-react"
import { fechaCorta } from "@/lib/dominio"
import type { FormaDocumentacion } from "@/lib/relevamiento"
import { cn } from "@/lib/utils"

/**
 * Lo que el agente lleva en persona y lo que reemplazó por otros documentos (sugerencias 4.2 y 4.3 de Capital Humano,
 * 28/12/2026), con el estado de la entrega: pendiente hasta que la oficina tilda el control de su paso.
 */
export function FormaPresentacion({
  forma,
  recibido,
  para,
  className,
}: {
  forma: FormaDocumentacion | null
  /** Cuándo la recibió la oficina (null: pendiente). */
  recibido: string | null
  para: "agente" | "interno"
  className?: string
}) {
  if (!forma) return null
  return (
    <ul className={cn("space-y-2", className)}>
      {forma.presencial.map((nombre) => (
        <li
          key={nombre}
          className={cn(
            "flex gap-3 rounded-xl border p-3 text-sm",
            recibido ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5",
          )}
        >
          <Footprints className={cn("mt-0.5 size-4 shrink-0", recibido ? "text-emerald-600" : "text-amber-600")} />
          <span className="min-w-0">
            <span className="block font-medium">
              {nombre}: {para === "agente" ? "la presentás en persona" : "la presenta en persona"}
            </span>
            <span className="block text-xs text-muted-foreground">
              {recibido
                ? `Capital Humano recibió la copia autenticada el ${fechaCorta(recibido)}.`
                : para === "agente"
                  ? "Llevá la copia autenticada por el Registro Civil a Capital Humano, de lunes a viernes de 8 a 13. Hasta que la reciban, el trámite no sigue."
                  : "Pendiente: la copia autenticada por el Registro Civil. El paso no se puede pasar hasta recibirla y tildar su control."}
            </span>
          </span>
        </li>
      ))}
      {forma.alternativa.map((a) => (
        <li key={a.nombre} className="flex gap-3 rounded-xl border bg-muted/30 p-3 text-sm">
          <Replace className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0">
            <span className="block font-medium">En lugar de «{a.nombre}»</span>
            <span className="block text-xs text-muted-foreground">{para === "agente" ? "Adjuntaste" : "Adjuntó"}: {a.enSuLugar.join(" y ")}.</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
