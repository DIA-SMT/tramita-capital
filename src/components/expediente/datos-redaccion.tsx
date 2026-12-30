"use client"

import Link from "next/link"
import { ExternalLink, FileText, FolderClock, Paperclip, UserRound, Users } from "lucide-react"
import { Markdown } from "@/components/markdown"
import { InsigniaEstado } from "@/components/insignias"
import { ListaDocumentos, type DocumentoLista } from "@/components/expediente/lista-documentos"
import type { Enum } from "@/lib/database.types"
import { fechaCorta, TIPOS_ACTUACION } from "@/lib/dominio"

/**
 * Lo que hace falta tener a la vista para redactar (sugerencia 1.2 de Capital Humano, 29/12/2026): los datos del agente,
 * las personas del pedido, lo que completó, la documentación y los antecedentes. Sale de lo que la persona ya puede ver
 * del expediente (RLS): si su área no ve el perfil completo, solo el nombre.
 */
export type DatosRedaccion = {
  agente: { nombre: string; filas: [string, string][]; fichaHref: string; perfilCompleto: boolean }
  /** Hijos/as, cónyuge o conviviente: un grupo por persona. */
  personas: { titulo: string; filas: [string, string][] }[]
  pedido: [string, string][]
  documentos: DocumentoLista[]
  etiquetas: Record<string, string>
  fojas: { id: string; foja: number | null; tipo: Enum<"tipo_actuacion">; titulo: string; contenido: string }[]
  antecedentes: { id: string; numero: string; nombre: string; estado: Enum<"estado_expediente">; at: string; href: string }[]
}

export function PanelDatosRedaccion({ datos: d, demo = false }: { datos: DatosRedaccion; demo?: boolean }) {
  return (
    <div className="space-y-5 text-sm">
      <Seccion icono={UserRound} titulo="Agente">
        <p className="font-medium">{d.agente.nombre}</p>
        {d.agente.perfilCompleto ? (
          <Filas filas={d.agente.filas} />
        ) : (
          <p className="mt-1 text-xs text-muted-foreground">Tu área no ve el perfil completo de este agente.</p>
        )}
        <Link href={d.agente.fichaHref} target="_blank" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          Ficha y legajo del agente <ExternalLink className="size-3" />
        </Link>
      </Seccion>

      {d.personas.length > 0 && (
        <Seccion icono={Users} titulo="Personas vinculadas">
          <div className="space-y-2">
            {d.personas.map((p, i) => (
              <div key={i} className="rounded-lg border bg-background/60 p-2.5">
                <p className="text-xs font-medium">{p.titulo}</p>
                <Filas filas={p.filas} />
              </div>
            ))}
          </div>
        </Seccion>
      )}

      {d.pedido.length > 0 && (
        <Seccion icono={FileText} titulo="Lo que pidió">
          <Filas filas={d.pedido} />
        </Seccion>
      )}

      <Seccion icono={Paperclip} titulo="Documentación">
        <ListaDocumentos documentos={d.documentos} etiquetas={d.etiquetas} demo={demo} />
      </Seccion>

      <Seccion icono={FolderClock} titulo="Antecedentes">
        {d.fojas.length > 0 ? (
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
            {d.fojas.map((f) => (
              <li key={f.id}>
                <details className="group rounded-lg border bg-card">
                  <summary className="flex cursor-pointer list-none items-center gap-2 px-2.5 py-2 text-xs [&::-webkit-details-marker]:hidden">
                    <span className="shrink-0 font-mono text-muted-foreground tabular">Fs. {f.foja ?? "—"}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{f.titulo}</span>
                    {f.titulo !== TIPOS_ACTUACION[f.tipo] && <span className="shrink-0 text-muted-foreground group-open:hidden">{TIPOS_ACTUACION[f.tipo]}</span>}
                  </summary>
                  <div className="max-h-72 overflow-y-auto border-t bg-muted/20 p-3">
                    <Markdown oficial={f.tipo === "dictamen" || f.tipo === "resolucion"} className="text-xs">
                      {f.contenido || "Sin texto."}
                    </Markdown>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Todavía no hay dictámenes, informes ni otras actuaciones firmadas.</p>
        )}
        <p className="mt-3 text-xs font-medium text-muted-foreground">Otros trámites del agente</p>
        {d.antecedentes.length > 0 ? (
          <ul className="mt-1.5 space-y-1">
            {d.antecedentes.map((a) => (
              <li key={a.id}>
                <Link href={a.href} target="_blank" className="flex items-center gap-2 rounded-md px-1.5 py-1 text-xs hover:bg-muted">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{a.nombre}</span>
                    <span className="font-mono text-muted-foreground tabular">
                      {a.numero} · {fechaCorta(a.at)}
                    </span>
                  </span>
                  <InsigniaEstado estado={a.estado} className="shrink-0 py-0" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs text-muted-foreground">No tiene otros trámites que puedas ver.</p>
        )}
      </Seccion>
    </div>
  )
}

function Seccion({ icono: Icono, titulo, children }: { icono: typeof UserRound; titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-1.5 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
        <Icono className="size-3.5" /> {titulo}
      </h3>
      {children}
    </section>
  )
}

/** Etiqueta y valor en dos columnas; el valor se selecciona de un clic para copiarlo en el documento. */
function Filas({ filas }: { filas: [string, string][] }) {
  return (
    <dl className="mt-1 grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] gap-x-3 gap-y-1.5">
      {filas.map(([e, v], i) => (
        <div key={i} className="contents">
          <dt className="pt-px text-xs text-muted-foreground">{e}</dt>
          <dd className="text-sm break-words select-all">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  )
}
