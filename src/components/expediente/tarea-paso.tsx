"use client"

import { useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Check,
  CheckCircle2,
  Circle,
  CircleDashed,
  Eye,
  FileCheck2,
  FileWarning,
  Hand,
  Loader2,
  Minus,
  Paperclip,
  PenLine,
  Sparkles,
  Stamp,
  Trash2,
  Undo2,
  Wand2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  controlCorresponde,
  documentoCorresponde,
  estadoDocumento,
  formaDeGenerar,
  normalizar,
  revisarDocumento,
  type FormaDeGenerar,
  type FormaDocumentacion,
  type Sentido,
} from "@/lib/relevamiento"
import type { Enum } from "@/lib/database.types"
import { haceCuanto } from "@/lib/dominio"
import { cn } from "@/lib/utils"

export type PasoConfigurado = {
  orden: number
  nombre: string
  area: string
  controles: string[]
  revisa: string[]
  genera: string[]
  permite_subsanacion: boolean
  destino_final: string | null
  instrucciones?: string | null
}

/** Controles ya tildados en este paso, por índice (se guardan en el expediente). */
export type ControlesHechos = Record<string, { at: string }>

/**
 * Lo que la oficina tiene que hacer en este paso, tal como lo define el relevamiento (FINAL DIGITAL),
 * como una lista guiada: tomar el expediente, controlar, revisar la documentación, producir lo que
 * corresponde y pasarlo. Cada etapa se marca sola cuando está completa; los controles se guardan.
 */
export function TareaDelPaso({
  paso,
  siguiente,
  total,
  documentos,
  fojas,
  etiquetasRequisitos,
  hechos = {},
  borradores = [],
  puedeActuar,
  tomado,
  pendiente = false,
  rutaRegistrarFirma,
  alTomar,
  alMarcar,
  alGenerar,
  alPasar,
  alObservar,
  alEditar,
  alVer,
  alRectificar,
  alDescartar,
  firmaEn = null,
  devuelto = null,
  volverA = null,
  alVolver,
  devolver = null,
  cierreSinResolucion = false,
  sentido = null,
  forma = null,
}: {
  paso: PasoConfigurado
  siguiente: { nombre: string; area: string } | null
  total: number
  documentos: { requisito_clave: string | null; nombre_archivo: string }[]
  fojas: { tipo: Enum<"tipo_actuacion">; titulo: string; firmada: boolean }[]
  etiquetasRequisitos: Record<string, string>
  hechos?: ControlesHechos
  /** Borradores en preparación de este expediente, para decir si falta completarlos o ya se pueden firmar. */
  borradores?: { tipo: Enum<"tipo_actuacion">; incompleto: boolean; propio?: boolean; autor?: string }[]
  /** El área que tiene el expediente, abierto (puede tomarlo). */
  puedeActuar: boolean
  /** Lo tiene asignado quien está mirando: recién ahí se trabaja. */
  tomado: boolean
  pendiente?: boolean
  /** Quien mira no registró su firma: a dónde ir a registrarla si este paso firma la resolución. */
  rutaRegistrarFirma?: string
  alTomar: () => void
  /** Guarda un control; devuelve false si no se pudo (y se vuelve a como estaba). */
  alMarcar: (indice: number, hecho: boolean) => Promise<boolean>
  alGenerar: (nombre: string, forma: FormaDeGenerar) => void
  /** Pasa al paso siguiente; recibe un resumen de lo hecho para la providencia del pase. */
  alPasar: (resumen: string) => void
  alObservar: () => void
  /** Retoma el borrador propio de ese tipo en el editor (el proyecto de resolución guardado, sugerencia 1.1 del 29/12). */
  alEditar?: (tipo: Enum<"tipo_actuacion">) => void
  /** Muestra el borrador de ese tipo que preparó otra persona. */
  alVer?: (tipo: Enum<"tipo_actuacion">) => void
  /** Área que firma la resolución en el circuito (la Dirección): la nombra el proyecto guardado. */
  firmaEn?: string | null
  /** Rectificar un documento ya firmado: uno nuevo que parte de su texto (sugerencia 2 del 29/12). */
  alRectificar?: (nombre: string, tipo: Enum<"tipo_actuacion">) => void
  /** Descartar el borrador propio de ese tipo (una rectificación que no va). */
  alDescartar?: (tipo: Enum<"tipo_actuacion">) => void
  /** Llegó devuelto para corregir. */
  devuelto?: { desde: string | null; motivo: string } | null
  /** Corregido, puede volver directo a quien lo devolvió. */
  volverA?: { nombre: string } | null
  alVolver?: (resumen: string) => void
  /** «Devolver para corregir» a un área anterior (el diálogo lo arma el panel). */
  devolver?: React.ReactNode
  /** Último paso de un trámite que termina sin resolución: el área lo cierra con la constancia de lo hecho. */
  cierreSinResolucion?: boolean
  /** En los pasos posteriores a la firma, cómo resolvió la resolución: si no hizo lugar, no hay novedad ni carga que hacer. */
  sentido?: Sentido | null
  /** Lo que el agente presenta en persona o reemplazó por otros documentos (sugerencias 4.2 y 4.3). */
  forma?: FormaDocumentacion | null
}) {
  const [marcas, setMarcas] = useState<ControlesHechos>(hechos)
  const [guardando, setGuardando] = useState<number | null>(null)
  const activo = puedeActuar && tomado

  const presente = { documentos, fojas, etiquetasRequisitos }
  const revisar = paso.revisa.map((r) => ({ nombre: r, ...revisarDocumento(r, presente, forma) }))
  // Lo que no corresponde porque la resolución no hizo lugar (o lo previsto para el rechazo, si hizo lugar).
  const corresponde = paso.controles.map((c) => controlCorresponde(c, sentido, forma))
  const noCorresponde = corresponde.some((c) => !c) || paso.genera.some((g) => !documentoCorresponde(g, sentido))
  const generar = paso.genera.filter((g) => documentoCorresponde(g, sentido)).map((g) => {
    const estado = estadoDocumento(g, presente)
    const forma = formaDeGenerar(g)
    const borrador = forma.tipo === "ia" ? borradores.find((b) => b.tipo === forma.documento) : undefined
    // El proyecto de resolución es un borrador por definición: lo firma otra área en el paso de firma. Guardado, ya está
    // hecho, pero se sigue editando hasta pasarlo; con datos [COMPLETAR] no se puede firmar, así que no deja pasar.
    const proyecto = forma.tipo === "ia" && forma.documento === "resolucion" && borrador ? borrador : null
    const incompleto = borrador?.incompleto ?? false
    // Ya firmado: se puede rectificar con un documento nuevo. Si hay un borrador del mismo tipo, es la rectificación:
    // hasta firmarla (o descartarla) no deja pasar.
    const firmado = forma.tipo === "ia" && !proyecto && estado === "listo" && fojas.some((f) => f.tipo === forma.documento && f.firmada)
    const rectificando = firmado && borrador ? borrador : null
    return { nombre: g, estado, ok: estado === "listo" && !(proyecto && incompleto) && !rectificando, forma, incompleto, proyecto, firmado, rectificando }
  })

  const controlesAplicables = corresponde.filter(Boolean).length
  const controlesHechos = paso.controles.filter((_, i) => corresponde[i] && marcas[i]).length
  const faltanControles = controlesAplicables - controlesHechos
  const faltanRevisar = revisar.filter((r) => !r.ok)
  const faltanGenerar = generar.filter((g) => !g.ok && g.forma.tipo !== "automatico")
  const listoParaPasar = activo && faltanControles === 0 && faltanGenerar.length === 0
  // Este paso firma la resolución y quien lo trabaja todavía no registró su firma.
  const registrarFirma = puedeActuar && generar.some((g) => g.forma.tipo === "firma" && !g.ok) ? rutaRegistrarFirma : undefined

  // Progreso: cada control y cada documento a producir cuentan como una tarea.
  const tareas = controlesAplicables + generar.filter((g) => g.forma.tipo !== "automatico").length
  const tareasHechas = controlesHechos + (generar.length - faltanGenerar.length - generar.filter((g) => g.forma.tipo === "automatico").length)

  async function marcar(i: number, hecho: boolean) {
    const antes = marcas
    setMarcas((m) => {
      const n = { ...m }
      if (hecho) n[i] = { at: new Date().toISOString() }
      else delete n[i]
      return n
    })
    setGuardando(i)
    const ok = await alMarcar(i, hecho)
    setGuardando(null)
    if (!ok) setMarcas(antes)
  }

  function pasar() {
    const hechosTexto = paso.controles.filter((_, i) => corresponde[i] && marcas[i])
    const producidos = generar.filter((g) => g.ok && g.forma.tipo !== "automatico").map((g) => g.nombre)
    const resumen = [
      sentido === "rechaza" && noCorresponde ? "La resolución no hizo lugar: no hay novedad ni carga que registrar." : "",
      hechosTexto.length ? `Controles realizados: ${hechosTexto.join("; ")}.` : "",
      producidos.length ? `Se incorporó: ${producidos.join("; ")}.` : "",
    ]
      .filter(Boolean)
      .join(" ")
    alPasar(resumen)
  }

  /** Corregido lo devuelto, vuelve directo a quien lo devolvió, con lo que se corrigió como providencia. */
  function volver() {
    const corregido = generar.filter((g) => g.ok && g.forma.tipo !== "automatico").map((g) => g.nombre)
    alVolver?.(["Corregido según la devolución.", corregido.length ? `Se revisó: ${corregido.join("; ")}.` : ""].filter(Boolean).join(" "))
  }

  const cerrar = !siguiente && cierreSinResolucion
  // El certificado de trabajo cierra el trámite al emitirse (migración 001900): no hay pase ni cierre aparte.
  const emiteYCierra = generar.some((g) => g.forma.tipo === "certificado")
  const destino = emiteYCierra ? "Se cierra al emitir" : siguiente ? `Pasá a ${siguiente.area}` : cerrar ? "Cerrá el trámite" : "Notificá y archivá"
  let n = 0

  return (
    <section className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.06] to-transparent p-4">
      <p className="text-[0.7rem] font-semibold tracking-wide text-primary uppercase">
        Paso {paso.orden} de {total} · {paso.area}
      </p>
      <h2 className="mt-1 text-sm font-medium">{paso.nombre}</h2>
      {tareas > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Avance del paso</span>
            <span className="tabular font-medium text-foreground">
              {tareasHechas} de {tareas}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${Math.round((tareasHechas / tareas) * 100)}%` }}
            />
          </div>
        </div>
      )}
      {paso.instrucciones && <p className="mt-3 rounded-lg bg-background/70 px-2.5 py-1.5 text-xs text-muted-foreground">{paso.instrucciones}</p>}
      {sentido === "rechaza" && noCorresponde && (
        <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs">
          <span className="font-medium text-amber-900 dark:text-amber-200">La resolución no hizo lugar.</span>{" "}
          <span className="text-muted-foreground">No hay novedad de haberes ni carga que registrar: lo que no corresponde queda tachado.</span>
        </p>
      )}
      {registrarFirma && (
        <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
          <p className="font-medium text-amber-900 dark:text-amber-200">Este paso lleva tu firma y todavía no la registraste</p>
          <p className="mt-0.5 text-muted-foreground">Registrala una sola vez y volvé: después firmás la resolución dibujándola y con tu clave.</p>
          <Button asChild size="sm" variant="outline" className="mt-2">
            <Link href={registrarFirma}>
              <PenLine /> Registrar mi firma
            </Link>
          </Button>
        </div>
      )}

      <ol className="mt-4">
        {puedeActuar && (
          <Etapa numero={++n} titulo={tomado ? "Lo tenés vos" : "Tomá el expediente"} hecha={tomado}>
            {!tomado && (
              <>
                <p className="text-xs text-muted-foreground">Así el equipo sabe que lo estás trabajando vos. Después se habilita el resto.</p>
                <Button size="sm" className="mt-2" onClick={alTomar} disabled={pendiente}>
                  {pendiente ? <Loader2 className="animate-spin" /> : <Hand />} Tomar el expediente
                </Button>
              </>
            )}
          </Etapa>
        )}

        {paso.controles.length > 0 && (
          <Etapa numero={++n} titulo="Controlá" hecha={faltanControles === 0} detalle={controlesAplicables ? `${controlesHechos} de ${controlesAplicables}` : "No corresponde"}>
            <ul className="space-y-1.5">
              {paso.controles.map((c, i) =>
                !corresponde[i] ? (
                  <li key={c} className="flex items-start gap-2">
                    <Minus className="mt-0.5 size-4 shrink-0 text-muted-foreground/60" aria-hidden />
                    <span className="block text-sm leading-snug">
                      <span className="text-muted-foreground line-through">{c}</span>
                      <span className="block text-xs text-muted-foreground/80">
                        {normalizar(c).startsWith("SI EL AGENTE PRESENTA EN PERSONA")
                          ? "No corresponde: el agente adjuntó la documentación"
                          : sentido === "rechaza"
                            ? "No corresponde: la resolución no hizo lugar"
                            : "No corresponde: la resolución hizo lugar"}
                      </span>
                    </span>
                  </li>
                ) : (
                  <li key={c} className="flex items-start gap-2">
                    <Checkbox
                      id={`control-${i}`}
                      checked={!!marcas[i]}
                      onCheckedChange={(v) => marcar(i, v === true)}
                      className="mt-0.5"
                      disabled={!activo || guardando === i}
                    />
                    <Label htmlFor={`control-${i}`} className="block text-sm leading-snug font-normal">
                      <span className={cn(marcas[i] && "text-muted-foreground")}>{c}</span>
                      {marcas[i] && <span className="block text-xs text-muted-foreground/80">Hecho {haceCuanto(marcas[i].at)}</span>}
                    </Label>
                  </li>
                ),
              )}
            </ul>
          </Etapa>
        )}

        {revisar.length > 0 && (
          <Etapa
            numero={++n}
            titulo="Revisá la documentación"
            hecha={faltanRevisar.length === 0}
            detalle={faltanRevisar.length ? `${faltanRevisar.length} sin cargar` : "Completa"}
            aviso={faltanRevisar.length > 0}
          >
            <ul className="space-y-1">
              {revisar.map((r) => (
                <li key={r.nombre} className="flex items-center gap-2 text-sm">
                  {r.ok ? <FileCheck2 className="size-4 shrink-0 text-emerald-600" /> : <FileWarning className="size-4 shrink-0 text-amber-600" />}
                  <span className={cn(!r.ok && "text-muted-foreground")}>
                    {r.nombre}
                    {r.nota && <span className="block text-xs text-muted-foreground">{r.nota}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </Etapa>
        )}

        {generar.length > 0 && (
          <Etapa
            numero={++n}
            titulo="Producí"
            hecha={faltanGenerar.length === 0}
            detalle={faltanGenerar.length ? `Faltan ${faltanGenerar.length}` : "Listo"}
          >
            <ul className="space-y-2">
              {generar.map((g) => {
                const accion = !activo
                  ? null
                  : g.proyecto
                    ? g.proyecto.propio
                      ? { etiqueta: g.incompleto ? "Completar" : "Editar", icono: PenLine, principal: false, al: () => alEditar?.(g.proyecto!.tipo) }
                      : { etiqueta: "Ver", icono: Eye, principal: false, al: () => alVer?.(g.proyecto!.tipo) }
                    : g.rectificando
                      ? { ...botonDe({ ...g, estado: "borrador" }), al: () => alGenerar(g.nombre, g.forma) }
                      : !g.ok && g.forma.tipo !== "automatico"
                        ? { ...botonDe(g), al: () => alGenerar(g.nombre, g.forma) }
                        : null
                // Lo ya firmado se rectifica con un documento nuevo; la acción queda discreta.
                const rectificable = activo && g.firmado && !g.rectificando && alRectificar && g.forma.tipo === "ia" ? g.forma.documento : null
                // El certificado se emite después de controlar en Civitas y de adjuntar el PDF que firma (migración 002300).
                const esperaControles = g.forma.tipo === "certificado" && faltanControles > 0
                const esperaAdjunto = g.forma.tipo === "certificado" && generar.some((o) => o.forma.tipo === "adjunto" && !o.ok)
                return (
                  <li key={g.nombre} className="flex items-start gap-2 text-sm">
                    <span className="mt-0.5">
                      {g.ok ? (
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                      ) : g.estado === "borrador" || (g.proyecto && g.incompleto) || g.rectificando ? (
                        <CircleDashed className="size-4 shrink-0 text-amber-600" />
                      ) : (
                        <Circle className="size-4 shrink-0 text-muted-foreground/50" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      {g.nombre}
                      {g.estado === "borrador" && (
                        <span className="block text-xs text-amber-700 dark:text-amber-300">
                          {g.incompleto ? "Borrador con datos para completar" : "Borrador listo para firmar"}
                        </span>
                      )}
                      {g.rectificando && (
                        <span className="block text-xs text-amber-700 dark:text-amber-300">
                          Rectificación en borrador: {g.incompleto ? "completala y firmala" : "firmala"} o descartala. La anterior queda en el expediente.
                        </span>
                      )}
                      {g.proyecto &&
                        (g.incompleto ? (
                          <span className="block text-xs text-amber-700 dark:text-amber-300">Guardado con datos [COMPLETAR]: completalos antes de pasarlo</span>
                        ) : (
                          <span className="block text-xs text-muted-foreground">
                            Guardado: lo firma {firmaEn ?? "la Dirección"}.{" "}
                            {g.proyecto.propio ? "Lo podés editar hasta pasarlo." : `Lo preparó ${g.proyecto.autor ?? "otra persona del área"}.`}
                          </span>
                        ))}
                      {g.forma.tipo === "adjunto" && !g.ok && <span className="block text-xs text-muted-foreground">Se adjunta desde {g.forma.origen}</span>}
                      {g.forma.tipo === "automatico" && <span className="block text-xs text-muted-foreground">{g.forma.etiqueta}</span>}
                      {accion && esperaControles && <span className="block text-xs text-muted-foreground">Primero tildá el control de Civitas</span>}
                      {accion && !esperaControles && esperaAdjunto && (
                        <span className="block text-xs text-muted-foreground">Primero adjuntá el certificado de ingresos</span>
                      )}
                    </span>
                    {accion && (
                      <Button
                        size="xs"
                        variant={accion.principal ? "default" : "outline"}
                        onClick={accion.al}
                        disabled={esperaControles || esperaAdjunto || pendiente}
                        className="shrink-0"
                      >
                        <accion.icono /> {accion.etiqueta}
                      </Button>
                    )}
                    {g.rectificando?.propio && activo && alDescartar && (
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => alDescartar(g.rectificando!.tipo)}
                        disabled={pendiente}
                        aria-label="Descartar la rectificación"
                        title="Descartar la rectificación"
                        className="shrink-0 text-muted-foreground"
                      >
                        <Trash2 />
                      </Button>
                    )}
                    {rectificable && (
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => alRectificar?.(g.nombre, rectificable)}
                        disabled={pendiente}
                        className="shrink-0 text-muted-foreground"
                        title="Agrega un documento nuevo que parte de este texto; el anterior queda en el expediente"
                      >
                        <PenLine /> Rectificar
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
          </Etapa>
        )}

        <Etapa numero={++n} titulo={destino} hecha={false} final listo={listoParaPasar}>
          {emiteYCierra ? (
            <p className="text-xs text-muted-foreground">
              Al emitir el certificado se cierra el trámite: el/la agente lo recibe con su copia oficial y el QR de verificación. Si en Civitas no
              figura activo/a, lo archiva un responsable del área con el motivo (en «⋯»).
            </p>
          ) : activo ? (
            <>
              <Button onClick={pasar} disabled={!listoParaPasar || pendiente} className="w-full">
                <ArrowRight /> {siguiente ? `Pasar a ${siguiente.area}` : cerrar ? "Cerrar el trámite" : "Notificar y archivar"}
              </Button>
              {!listoParaPasar && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Te falta:{" "}
                  {[
                    faltanControles > 0 ? `${faltanControles} ${faltanControles === 1 ? "control" : "controles"}` : null,
                    ...faltanGenerar.map((g) => (g.rectificando ? `firmar o descartar la rectificación (${g.nombre.toLowerCase()})` : g.nombre.toLowerCase())),
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  .
                </p>
              )}
              {listoParaPasar && siguiente && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Sigue en {siguiente.area}: {siguiente.nombre}.
                </p>
              )}
              {!siguiente && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {cerrar ? "Este trámite no lleva resolución: se cierra con la constancia de lo que hiciste. " : ""}Cierre:{" "}
                  {paso.destino_final ?? "notificación al agente y archivo"}.
                </p>
              )}
              {devuelto && volverA && alVolver && (
                <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                  <Button variant="outline" size="sm" onClick={volver} disabled={!listoParaPasar || pendiente} className="h-auto min-h-8 w-full py-1.5 whitespace-normal">
                    <Undo2 className="-scale-x-100" /> Volver directo a {volverA.nombre}
                  </Button>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Si lo que corregiste no cambia lo que hicieron las oficinas siguientes. Si las cambia, pasalo por el circuito.
                  </p>
                </div>
              )}
              {(paso.permite_subsanacion || devolver) && (
                <div className="mt-1 flex flex-col items-start">
                  {paso.permite_subsanacion && (
                    <Button size="sm" variant="ghost" onClick={alObservar} className="-ml-2 text-muted-foreground">
                      <Undo2 /> Falta algo del agente: devolvérselo
                    </Button>
                  )}
                  {devolver}
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-muted-foreground">
              {puedeActuar ? "Tomá el expediente para trabajarlo." : `Lo trabaja ${paso.area}.`}
              {siguiente ? ` Después sigue en ${siguiente.area}.` : ""}
            </p>
          )}
        </Etapa>
      </ol>
    </section>
  )
}

/** El botón de cada documento a producir, según cómo esté. */
function botonDe(g: { estado: string; forma: FormaDeGenerar; incompleto: boolean }) {
  const f = g.forma
  if (f.tipo === "novedad") return { etiqueta: f.etiqueta, icono: Banknote, principal: true }
  if (f.tipo === "certificado") return { etiqueta: f.etiqueta, icono: BadgeCheck, principal: true }
  if (f.tipo === "adjunto") return { etiqueta: "Adjuntar", icono: Paperclip, principal: false }
  if (f.tipo === "firma") return { etiqueta: f.etiqueta, icono: Stamp, principal: true }
  if (f.tipo === "ia") {
    if (g.estado === "borrador") return g.incompleto ? { etiqueta: "Completar", icono: PenLine, principal: false } : { etiqueta: "Firmar", icono: Stamp, principal: true }
    return f.documento === "nota" ? { etiqueta: "Redactar", icono: PenLine, principal: false } : { etiqueta: "Redactar con IA", icono: Sparkles, principal: false }
  }
  return { etiqueta: "Hacer", icono: Wand2, principal: false }
}

/** Una etapa de la lista: el número (o el tilde), el título y lo que hay que hacer. */
function Etapa({
  numero,
  titulo,
  hecha,
  detalle,
  aviso = false,
  final = false,
  listo = false,
  children,
}: {
  numero: number
  titulo: string
  hecha: boolean
  detalle?: string
  aviso?: boolean
  final?: boolean
  listo?: boolean
  children?: React.ReactNode
}) {
  return (
    <li className={cn("relative flex gap-3", !final && "pb-4")}>
      {!final && <span aria-hidden className="absolute top-7 bottom-1 left-[0.6875rem] w-px bg-border" />}
      <span
        className={cn(
          "relative grid size-6 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular",
          hecha ? "border-emerald-600 bg-emerald-600 text-white" : listo ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground",
        )}
      >
        {hecha ? <Check className="size-3.5" /> : numero}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="flex items-baseline justify-between gap-2 text-sm font-medium">
          <span className={cn(hecha && "text-muted-foreground")}>{titulo}</span>
          {detalle && (
            <span className={cn("shrink-0 text-xs font-normal", aviso ? "text-amber-700 dark:text-amber-300" : hecha ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
              {detalle}
            </span>
          )}
        </p>
        {children && <div className="mt-2">{children}</div>}
      </div>
    </li>
  )
}
