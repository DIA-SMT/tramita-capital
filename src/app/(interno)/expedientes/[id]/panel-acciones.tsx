"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  Clock,
  Flag,
  Hand,
  Lightbulb,
  Loader2,
  MoreHorizontal,
  PenLine,
  ShieldCheck,
  Sparkles,
  Stamp,
  Trash2,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { DialogoFirma, type Firmante, type FirmaRegistradaVista } from "@/components/expediente/dialogo-firma"
import { Markdown } from "@/components/markdown"
import { DialogoNovedad, type DatosNovedad } from "@/components/expediente/dialogo-novedad"
import { DialogoCertificado, type DatosEmision } from "@/components/expediente/dialogo-certificado"
import type { DatosCertificado } from "@/lib/certificado"
import type { PropuestaNovedad } from "@/lib/novedades"
import { compararDemo, registrarUsoDemo } from "@/lib/firma-demo"
import { SelectorArchivo } from "@/components/expediente/selector-archivo"
import { subirDocumentos } from "@/components/expediente/subir-documentos"
import { TareaDelPaso, type ControlesHechos, type PasoConfigurado } from "@/components/expediente/tarea-paso"
import { formaDeGenerar, type FormaDeGenerar, type FormaDocumentacion, type Sentido } from "@/lib/relevamiento"
import type { Enum } from "@/lib/database.types"
import { haceCuanto, PRIORIDADES, TIPOS_ACTUACION } from "@/lib/dominio"
import { cn } from "@/lib/utils"
import {
  archivarExpediente,
  cambiarPrioridad,
  eliminarBorrador,
  emitirCertificado,
  firmarActuacion,
  firmarResolucion,
  marcarControl,
  pasarExpediente,
  registrarNovedad,
  tomarExpediente,
  verificarIntegridad,
} from "./acciones"
import { Redactor, type BorradorInicial, type TipoDocumento } from "./redactor"
import { Devolver } from "@/components/expediente/devolver"
import type { DatosRedaccion } from "@/components/expediente/datos-redaccion"
import type { OpcionDevolucion } from "@/lib/dominio"
import { DialogoObservar, type DocumentoObservable } from "./observar"

export type BorradorVista = {
  id: string
  tipo: TipoDocumento
  titulo: string
  contenido: string
  autor_id: string | null
  autor: string
  updated_at: string
  generada_por_ia: boolean
  sentido?: "hace_lugar" | "rechaza"
  motivoAgente?: string
  /** La foja firmada que rectifica (sugerencia 2 del 29/12). */
  rectificaId?: string
}

type Props = {
  expedienteId: string
  estado: Enum<"estado_expediente">
  prioridad: Enum<"prioridad_expediente">
  asignadoA: string | null
  usuarioId: string
  miRol: Enum<"rol_area"> | null
  esAdmin: boolean
  areaActual: string
  paso: { nombre: string; accion: Enum<"accion_paso"> } | null
  siguientePaso: { nombre: string; area: string } | null
  /** Áreas de destino; `detalle` dice dónde cae el expediente (devolución, paso o consulta). */
  areas: { id: string; nombre: string; detalle?: string }[]
  nombreTramite: string
  iaDisponible: boolean
  borradores: BorradorVista[]
  firmante: Firmante
  /** Firma registrada de quien está usando el sistema. */
  firmaRegistrada?: FirmaRegistradaVista | null
  base?: string
  ultimaNovedad?: string | null
  /** Propuesta de novedad de haberes, solo en el paso de novedad a Liquidación con resolución favorable. */
  novedad?: PropuestaNovedad | null
  tarea?: {
    paso: PasoConfigurado
    total: number
    documentos: { requisito_clave: string | null; nombre_archivo: string }[]
    fojas: { tipo: Enum<"tipo_actuacion">; titulo: string; firmada: boolean }[]
    etiquetas: Record<string, string>
    /** Controles ya tildados en este paso. */
    hechos: ControlesHechos
    /** Después de la firma, cómo resolvió la resolución (si no hizo lugar, no hay novedad que registrar). */
    sentido?: Sentido | null
    /** Lo que el agente presenta en persona o reemplazó por otros documentos (sugerencias 4.2 y 4.3). */
    forma?: FormaDocumentacion | null
  } | null
  /** Fojas que incorporó el área en este paso: se muestran en el pase para revisarlas antes de mandarlo. */
  enEstePaso?: { id: string; foja: number | null; tipo: Enum<"tipo_actuacion">; titulo: string; contenido: string }[]
  /**
   * Trámite sin resolución (su circuito no tiene firma) en su último paso y en el área de ese paso: cualquier persona
   * del área lo cierra con la constancia de lo hecho (migración 001600).
   */
  cierreCumplido?: boolean
  /** Certificado de trabajo (migración 001900): los datos del perfil y si la Dirección autorizó la firma. */
  certificado?: DatosCertificado | null
  /** Documentos vigentes (no reemplazados) que se pueden observar uno por uno (sugerencia 2.2). */
  documentosObservables?: DocumentoObservable[]
  /** Área que firma la resolución en el circuito: el proyecto guardado dice quién lo firma. */
  firmaEn?: string | null
  /** A qué áreas anteriores se puede devolver para corregir, y a qué paso vuelve cada una (sugerencia 2 del 29/12). */
  devolver?: OpcionDevolucion[]
  /** Llegó devuelto para corregir: quién lo devolvió y qué hay que corregir. */
  devuelto?: { desde: string | null; motivo: string } | null
  /** Corregido, puede volver directo a quien lo devolvió (salteando las oficinas del medio). */
  volverA?: { id: string; nombre: string } | null
  /** La última foja firmada de cada tipo: la rectificación parte de su texto. */
  ultimasFirmadas?: Partial<Record<TipoDocumento, { id: string; contenido: string }>>
  /** Lo que se consulta mientras se redacta: agente, personas, pedido, documentación y antecedentes (sugerencia 1.2). */
  datosRedaccion?: DatosRedaccion | null
  demo?: boolean
}

type Dialogo = null | "pasar" | "observar" | "archivar" | "prioridad"
type Sugerencia = { titulo: string; detalle: string; icono: LucideIcon; etiqueta?: string; accion?: () => void; tono?: "espera" }

export function PanelAcciones(p: Props) {
  const router = useRouter()
  const [pendiente, iniciar] = useTransition()
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const [redactor, setRedactor] = useState<{
    abierto: boolean
    tipo: TipoDocumento
    inicial: BorradorInicial | null
    titulo?: string
    texto?: string
    rectificaId?: string
    indicaciones?: string
  }>({
    abierto: false,
    tipo: "providencia",
    inicial: null,
  })
  const [adjuntar, setAdjuntar] = useState<{ clave: string; etiqueta: string } | null>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [aFirmar, setAFirmar] = useState<BorradorVista | null>(null)
  const [viendo, setViendo] = useState<BorradorVista | null>(null)
  const [novedadAbierta, setNovedadAbierta] = useState(false)
  const [certificadoAbierto, setCertificadoAbierto] = useState(false)
  const [texto, setTexto] = useState("")
  const [areaDestino, setAreaDestino] = useState<string>(p.siguientePaso ? "siguiente" : (p.areas[0]?.id ?? ""))
  const [nuevaPrioridad, setNuevaPrioridad] = useState<Enum<"prioridad_expediente">>(p.prioridad)

  const cerrado = ["archivado", "rechazado"].includes(p.estado)
  const puedeActuar = (p.miRol !== null || p.esAdmin) && !cerrado
  // Sin resolución firmada, archivar es cerrar el trámite sin decidirlo: solo un responsable del área y con motivo.
  // Salvo el cierre de un trámite que no lleva resolución, en su último paso: lo hace cualquiera del área.
  const cierreCumplido = Boolean(p.cierreCumplido) && ["iniciado", "en_tramite"].includes(p.estado)
  const archivoSinResolucion = p.estado !== "resuelto" && !cierreCumplido
  const puedeArchivar = puedeActuar && (!archivoSinResolucion || p.esAdmin || p.miRol === "dictaminante" || p.miRol === "firmante" || p.miRol === "jefe")
  const puedeFirmar = (tipo: TipoDocumento) => {
    if (!puedeActuar) return false
    if (p.esAdmin) return true
    if (tipo === "resolucion") return p.miRol === "firmante" || p.miRol === "jefe"
    if (tipo === "dictamen") return p.miRol === "dictaminante" || p.miRol === "firmante" || p.miRol === "jefe"
    return true
  }

  function ejecutar(accion: () => Promise<{ ok: boolean; error?: string }>, exito: string) {
    iniciar(async () => {
      if (p.demo) {
        await new Promise((r) => setTimeout(r, 400))
        toast.success(`Vista previa: ${exito.charAt(0).toLowerCase()}${exito.slice(1)}`)
        setDialogo(null)
        setTexto("")
        return
      }
      const r = await accion()
      if (!r.ok) return void toast.error(r.error ?? "No se pudo completar la acción")
      toast.success(exito)
      setDialogo(null)
      setTexto("")
      router.refresh()
    })
  }

  const abrirRedactor = (tipo: TipoDocumento, inicial: BorradorInicial | null = null, titulo?: string, texto?: string) =>
    setRedactor({ abierto: true, tipo, inicial, titulo, texto })

  /** Novedad a Liquidación: foja firmada + novedad estructurada para la planilla de Civitas. */
  function registrar(d: DatosNovedad) {
    iniciar(async () => {
      if (p.demo) {
        await new Promise((r) => setTimeout(r, 500))
      } else {
        const r = await registrarNovedad({ expedienteId: p.expedienteId, ...d })
        if (!r.ok) return void toast.error(r.error ?? "No se pudo registrar la novedad")
        router.refresh()
      }
      toast.success(`${p.demo ? "Vista previa: n" : "N"}ovedad registrada y enviada a Liquidación`)
      setNovedadAbierta(false)
    })
  }

  /** Certificado de trabajo: lo firma el sistema con la firma autorizada y cierra el trámite. */
  function emitir(d: DatosEmision) {
    iniciar(async () => {
      if (p.demo) {
        await new Promise((r) => setTimeout(r, 500))
      } else {
        const r = await emitirCertificado({ expedienteId: p.expedienteId, ...d })
        if (!r.ok) return void toast.error(r.error ?? "No se pudo emitir el certificado")
        router.refresh()
      }
      toast.success(`${p.demo ? "Vista previa: c" : "C"}ertificado emitido y enviado al agente`)
      setCertificadoAbierto(false)
    })
  }

  /** Producir un documento que el relevamiento asigna a esta oficina. */
  function generar(nombre: string, forma: FormaDeGenerar) {
    if (forma.tipo === "ia") {
      // Si ya hay un borrador de ese documento, se retoma: firmarlo o seguir editándolo.
      const previo = p.borradores.find((b) => b.tipo === forma.documento)
      if (previo && puedeFirmar(previo.tipo) && !previo.contenido.includes("[COMPLETAR")) return setAFirmar(previo)
      if (previo) return abrirRedactor(previo.tipo, previo)
      return abrirRedactor(forma.documento, null, nombre)
    }
    if (forma.tipo === "novedad") {
      if (!p.novedad) return void toast.info("La novedad se registra con la resolución firmada que hace lugar")
      return setNovedadAbierta(true)
    }
    if (forma.tipo === "certificado") {
      if (!p.certificado) return void toast.info("No se pudieron leer los datos del agente para el certificado")
      return setCertificadoAbierto(true)
    }
    if (forma.tipo === "adjunto") return setAdjuntar({ clave: forma.clave, etiqueta: nombre })
    if (forma.tipo === "firma") {
      const proyecto = p.borradores.find((b) => b.tipo === "resolucion")
      if (proyecto) return setAFirmar(proyecto)
      return void toast.info("Todavía no hay proyecto de resolución para firmar")
    }
  }

  async function subirAdjunto() {
    if (!adjuntar || !archivo) return
    setSubiendo(true)
    try {
      if (p.demo) {
        await new Promise((r) => setTimeout(r, 600))
        toast.success(`Vista previa: ${adjuntar.etiqueta.toLowerCase()} incorporada al expediente`)
      } else {
        await subirDocumentos(p.expedienteId, [{ file: archivo, requisito_clave: adjuntar.clave, etiqueta: adjuntar.etiqueta }])
        toast.success(`${adjuntar.etiqueta} incorporada al expediente`)
        router.refresh()
      }
      setAdjuntar(null)
      setArchivo(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo adjuntar")
    } finally {
      setSubiendo(false)
    }
  }
  const tomar = () => ejecutar(() => tomarExpediente(p.expedienteId), "Expediente asignado a vos")
  /** Abre el pase; desde la tarea del paso llega el resumen de lo hecho como providencia sugerida. */
  const pasarSiguiente = (resumen?: unknown) => {
    setAreaDestino(p.siguientePaso ? "siguiente" : (p.areas[0]?.id ?? ""))
    setTexto(typeof resumen === "string" ? resumen : "")
    setDialogo("pasar")
  }
  /** Corregido lo devuelto, vuelve directo a quien lo devolvió: el pase abre con esa área elegida. */
  const volverDirecto = (resumen: string) => {
    if (!p.volverA) return
    setAreaDestino(p.volverA.id)
    setTexto(resumen)
    setDialogo("pasar")
  }
  /** Rectificar una foja firmada: un documento nuevo que parte del texto anterior; la anterior queda y vale la nueva. */
  const rectificar = (nombre: string, tipo: TipoDocumento) => {
    const previa = p.ultimasFirmadas?.[tipo]
    setRedactor({
      abierto: true,
      tipo,
      inicial: null,
      titulo: `${nombre} (rectificación)`,
      texto: previa?.contenido,
      rectificaId: previa?.id,
      indicaciones: p.devuelto?.motivo ? `Corregir según la devolución: ${p.devuelto.motivo}` : undefined,
    })
  }
  /** Pase de excepción, fuera del circuito: abre sin destino para que se elija el área a propósito. */
  const pasarFuera = () => {
    setAreaDestino("")
    setTexto("")
    setDialogo("pasar")
  }

  /** Guarda un control de la tarea del paso. */
  async function marcar(indice: number, hecho: boolean) {
    if (p.demo) return true
    const r = await marcarControl(p.expedienteId, indice, hecho)
    if (!r.ok) toast.error(r.error ?? "No se pudo guardar el control")
    return r.ok
  }

  // Próximo paso sugerido según el momento del circuito, el rol y los borradores.
  const firmablePendiente = p.borradores.find((b) => puedeFirmar(b.tipo) && !b.contenido.includes("[COMPLETAR"))
  const tieneBorrador = (t: TipoDocumento) => p.borradores.some((b) => b.tipo === t)
  const destino = p.siguientePaso?.area ?? "la siguiente área"

  function sugerencia(): Sugerencia | null {
    if (!puedeActuar) return null
    if (p.estado === "observado")
      return {
        titulo: "Esperando la respuesta del agente",
        detalle: `Le avisamos por email y WhatsApp${p.ultimaNovedad ? ` ${p.ultimaNovedad}` : ""}. Cuando responda, vuelve a tu bandeja.`,
        icono: Clock,
        tono: "espera",
      }
    // Con el paso configurado según el relevamiento, la tarjeta «Tarea del paso» guía todo el trabajo.
    if (p.tarea) return null
    if (!p.asignadoA) return { titulo: "Tomalo para empezar", detalle: "Así el equipo sabe que lo estás trabajando vos.", icono: Hand, etiqueta: "Tomar el expediente", accion: tomar }
    if (firmablePendiente)
      return {
        titulo: ["resolucion", "providencia", "nota"].includes(firmablePendiente.tipo)
          ? `Hay una ${TIPOS_ACTUACION[firmablePendiente.tipo].toLowerCase()} lista para firmar`
          : `Hay un ${TIPOS_ACTUACION[firmablePendiente.tipo].toLowerCase()} listo para firmar`,
        detalle: firmablePendiente.titulo,
        icono: Stamp,
        etiqueta: "Revisar y firmar",
        accion: () => setAFirmar(firmablePendiente),
      }
    // Con el paso configurado según el relevamiento, la tarjeta “Tarea de este paso” guía el trabajo.
    if (p.tarea) return null
    switch (p.paso?.accion) {
      case "recepcion":
        return {
          titulo: "Controlá la documentación",
          detalle: `Si está completa, pasalo a ${destino}. Si falta algo, observá al agente.`,
          icono: ArrowRight,
          etiqueta: `Pasar a ${destino}`,
          accion: pasarSiguiente,
        }
      case "analisis":
        return {
          titulo: "Dejá constancia del análisis",
          detalle: `Redactá el informe del área y después pasalo a ${destino}.`,
          icono: PenLine,
          etiqueta: tieneBorrador("informe") ? `Pasar a ${destino}` : "Redactar informe con IA",
          accion: tieneBorrador("informe") ? pasarSiguiente : () => abrirRedactor("informe"),
        }
      case "dictamen":
        return tieneBorrador("dictamen")
          ? { titulo: "El dictamen está en preparación", detalle: "Revisalo y firmalo desde Borradores.", icono: PenLine }
          : { titulo: "Redactá el dictamen", detalle: "La IA arma el borrador con el modelo del área.", icono: Sparkles, etiqueta: "Redactar dictamen con IA", accion: () => abrirRedactor("dictamen") }
      case "resolucion":
        return tieneBorrador("resolucion")
          ? { titulo: "Elevá el proyecto a la firma", detalle: `El proyecto está listo. Pasalo a ${destino}.`, icono: ArrowRight, etiqueta: `Pasar a ${destino}`, accion: pasarSiguiente }
          : { titulo: "Prepará el proyecto de resolución", detalle: "La IA lo redacta con el modelo y los datos del expediente.", icono: Sparkles, etiqueta: "Redactar resolución con IA", accion: () => abrirRedactor("resolucion") }
      case "firma":
        return p.estado === "resuelto"
          ? { titulo: "Resolución firmada", detalle: `Pasalo a ${destino} para notificar.`, icono: ArrowRight, etiqueta: `Pasar a ${destino}`, accion: pasarSiguiente }
          : { titulo: "Esperando el proyecto de resolución", detalle: "Cuando Despacho lo cargue, aparece acá para tu firma.", icono: Clock, tono: "espera" }
      case "notificacion":
      case "liquidacion":
      case "archivo":
        return p.siguientePaso
          ? { titulo: "Cumplí y remití", detalle: `Cuando termines, pasalo a ${destino}.`, icono: ArrowRight, etiqueta: `Pasar a ${destino}`, accion: pasarSiguiente }
          : cierreCumplido
            ? { titulo: "Último paso: cerrá el trámite", detalle: "No lleva resolución: se cierra con la constancia de lo hecho.", icono: Archive, etiqueta: "Cerrar el trámite", accion: () => setDialogo("archivar") }
            : { titulo: "Último paso del circuito", detalle: "Notificá al agente y archivá el expediente.", icono: Archive, etiqueta: "Archivar", accion: () => setDialogo("archivar") }
      default:
        return p.siguientePaso
          ? { titulo: "Continuá el circuito", detalle: `Siguiente paso: ${p.siguientePaso.nombre}.`, icono: ArrowRight, etiqueta: `Pasar a ${destino}`, accion: pasarSiguiente }
          : null
    }
  }
  const s = sugerencia()

  const mostrarTarea = p.tarea && !cerrado && p.estado !== "observado"
  // Los borradores de lo que produce el paso se trabajan desde la tarea; abajo quedan los demás.
  const tiposDeLaTarea = mostrarTarea
    ? (p.tarea?.paso.genera ?? []).flatMap((g) => {
        const f = formaDeGenerar(g)
        return f.tipo === "ia" ? [f.documento as string] : f.tipo === "firma" ? ["resolucion"] : []
      })
    : []
  const otrosBorradores = p.borradores.filter((b) => !tiposDeLaTarea.includes(b.tipo))

  return (
    <div className="contents">
      {s && (
        <section
          className={cn(
            "relative overflow-hidden rounded-2xl border p-4",
            s.tono === "espera" ? "bg-muted/40" : "border-primary/25 bg-gradient-to-br from-primary/[0.07] to-transparent",
          )}
        >
          <p className="flex items-center gap-1.5 text-[0.7rem] font-semibold tracking-wide text-primary uppercase">
            <Lightbulb className="size-3.5" /> Próximo paso
          </p>
          <div className="mt-2 flex gap-3">
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", s.tono === "espera" ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary")}>
              <s.icono className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm leading-snug font-medium">{s.titulo}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{s.detalle}</p>
            </div>
          </div>
          {s.accion && s.etiqueta && (
            <Button className="mt-3 w-full" onClick={s.accion} disabled={pendiente}>
              {pendiente ? <Loader2 className="animate-spin" /> : null} {s.etiqueta}
            </Button>
          )}
        </section>
      )}

      {mostrarTarea && p.tarea && (
        <TareaDelPaso
          paso={p.tarea.paso}
          total={p.tarea.total}
          siguiente={p.siguientePaso}
          documentos={p.tarea.documentos}
          fojas={p.tarea.fojas}
          etiquetasRequisitos={p.tarea.etiquetas}
          key={`${p.expedienteId}-${p.tarea.paso.orden}`}
          hechos={p.tarea.hechos}
          borradores={p.borradores
            // El propio primero: es el que se retoma desde la tarea.
            .slice()
            .sort((a, b) => Number(b.autor_id === p.usuarioId) - Number(a.autor_id === p.usuarioId))
            .map((b) => ({ tipo: b.tipo, incompleto: b.contenido.includes("[COMPLETAR"), propio: b.autor_id === p.usuarioId, autor: b.autor }))}
          puedeActuar={puedeActuar}
          tomado={p.asignadoA === p.usuarioId}
          pendiente={pendiente}
          rutaRegistrarFirma={p.firmaRegistrada ? undefined : `${p.base ?? ""}/mi-firma`}
          alTomar={tomar}
          alMarcar={marcar}
          alGenerar={generar}
          alPasar={(resumen) => {
            if (p.siguientePaso) return pasarSiguiente(resumen)
            // En el cierre de un trámite sin resolución, lo hecho es la constancia que queda en la foja.
            setTexto(cierreCumplido ? resumen : "")
            setDialogo("archivar")
          }}
          alObservar={() => setDialogo("observar")}
          alEditar={(tipo) => {
            const b = p.borradores.find((x) => x.tipo === tipo && x.autor_id === p.usuarioId)
            if (b) abrirRedactor(b.tipo, b)
          }}
          alVer={(tipo) => setViendo(p.borradores.find((x) => x.tipo === tipo) ?? null)}
          alRectificar={(nombre, tipo) => rectificar(nombre, tipo as TipoDocumento)}
          alDescartar={(tipo) => {
            const b = p.borradores.find((x) => x.tipo === tipo && x.autor_id === p.usuarioId)
            if (b) ejecutar(() => eliminarBorrador(b.id), "Borrador descartado")
          }}
          firmaEn={p.firmaEn}
          devuelto={p.devuelto}
          volverA={p.volverA}
          alVolver={volverDirecto}
          devolver={
            p.devolver?.length ? (
              <Devolver expedienteId={p.expedienteId} opciones={p.devolver} variante="ghost" tamano="sm" className="-ml-2 text-muted-foreground" deshabilitado={pendiente} demo={p.demo} />
            ) : null
          }
          cierreSinResolucion={cierreCumplido}
          sentido={p.tarea.sentido}
          forma={p.tarea.forma}
        />
      )}
      <section className="rounded-2xl border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium">{mostrarTarea ? "Otras acciones" : "Acciones"}</h2>
          {puedeActuar && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Más acciones">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                {mostrarTarea && (
                  <>
                    <DropdownMenuItem onSelect={() => abrirRedactor("providencia")}>
                      <Sparkles /> Redactar otra actuación con IA
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={pasarFuera}>
                      <ArrowRight /> Pasar a un área fuera del circuito
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem onSelect={() => setDialogo("prioridad")}>
                  <Flag /> Cambiar prioridad
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => abrirRedactor("nota")}>
                  <PenLine /> Agregar nota interna
                </DropdownMenuItem>
                {puedeArchivar && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => setDialogo("archivar")}>
                      <Archive /> Archivar expediente
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        {!puedeActuar ? (
          <p className="rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
            {cerrado ? "El expediente está cerrado." : `El expediente está en ${p.areaActual}. Solo esa área puede actuar; vos podés consultarlo.`}
          </p>
        ) : mostrarTarea ? (
          // Con la tarea guiada hay un solo camino: redactar y pasar se hacen desde la tarea; lo excepcional, en «⋯».
          <p className="text-xs text-muted-foreground">Todo lo del paso se hace desde la tarea. En «⋯» están las excepciones: otra actuación, un pase fuera del circuito, una nota interna.</p>
        ) : (
          <div className="grid gap-2">
            {p.asignadoA !== p.usuarioId && s?.etiqueta !== "Tomar el expediente" && (
              <Button variant="outline" className="justify-start" disabled={pendiente} onClick={tomar}>
                <Hand /> Tomar el expediente
              </Button>
            )}
            <Button variant="outline" className="justify-start" onClick={() => abrirRedactor(p.paso?.accion === "dictamen" ? "dictamen" : p.paso?.accion === "resolucion" || p.paso?.accion === "firma" ? "resolucion" : "providencia")}>
              <Sparkles className="text-primary" /> Redactar actuación con IA
            </Button>
            <Button variant="outline" className="justify-start" onClick={() => pasarSiguiente()}>
              <ArrowRight /> {p.siguientePaso ? `Pasar a ${p.siguientePaso.area}` : "Pasar a otra área"}
            </Button>
            <Button variant="outline" className="justify-start" onClick={() => setDialogo("observar")} disabled={p.estado === "observado" || p.estado === "resuelto"}>
              <AlertTriangle /> Observar al agente
            </Button>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full justify-start text-muted-foreground"
          disabled={pendiente}
          onClick={() =>
            iniciar(async () => {
              if (p.demo) return void toast.success("Integridad verificada: cadena de fojas intacta")
              const r = await verificarIntegridad(p.expedienteId)
              if (!r.ok) return void toast.error(r.error)
              if (r.fallas.length === 0) toast.success(`Integridad verificada: ${r.fojas} fojas, cadena intacta`)
              else toast.error(`Atención: fallan las fojas ${r.fallas.join(", ")}`)
            })
          }
        >
          <ShieldCheck /> Verificar integridad de fojas
        </Button>
      </section>

      {otrosBorradores.length > 0 && (
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="mb-3 text-sm font-medium">Borradores en preparación</h2>
          <ul className="space-y-2">
            {otrosBorradores.map((b) => {
              const incompleto = b.contenido.includes("[COMPLETAR")
              return (
                <li key={b.id} className="rounded-xl border bg-background p-3">
                  <p className="truncate text-sm font-medium">{b.titulo}</p>
                  <p className="text-xs text-muted-foreground">
                    {TIPOS_ACTUACION[b.tipo]} · {b.autor} · {haceCuanto(b.updated_at)}
                    {b.generada_por_ia && " · con IA"}
                  </p>
                  {incompleto && <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-300">Tiene datos [COMPLETAR] pendientes.</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {b.autor_id === p.usuarioId && (
                      <Button size="xs" variant="outline" onClick={() => abrirRedactor(b.tipo, b)}>
                        <PenLine /> Editar
                      </Button>
                    )}
                    {puedeFirmar(b.tipo) && (
                      <Button size="xs" disabled={pendiente || incompleto} onClick={() => setAFirmar(b)}>
                        <Stamp /> Revisar y firmar
                      </Button>
                    )}
                    {b.autor_id === p.usuarioId && (
                      <Button size="xs" variant="ghost" disabled={pendiente} onClick={() => ejecutar(() => eliminarBorrador(b.id), "Borrador eliminado")} aria-label="Eliminar borrador">
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {redactor.abierto && (
        <Redactor
          abierto
          alCerrar={() => setRedactor((r) => ({ ...r, abierto: false, inicial: null }))}
          expedienteId={p.expedienteId}
          tipoInicial={redactor.tipo}
          nombreTramite={p.nombreTramite}
          puedeFirmar={puedeFirmar}
          iaDisponible={p.iaDisponible}
          inicial={redactor.inicial}
          tituloSugerido={redactor.titulo}
          alFirmarConDialogo={(b) =>
            setAFirmar({ ...b, autor_id: p.usuarioId, autor: p.firmante.nombre, updated_at: new Date().toISOString() })
          }
          textoSugerido={redactor.texto}
          firmante={p.firmante}
          firmaEn={p.firmaEn}
          enLaTarea={(t) => tiposDeLaTarea.includes(t)}
          rectificaId={redactor.rectificaId}
          indicacionesIniciales={redactor.indicaciones}
          datos={p.datosRedaccion}
          demo={p.demo}
        />
      )}

      {/* El borrador que preparó otra persona del área: se lee, lo edita quien lo hizo. */}
      <Dialog open={!!viendo} onOpenChange={(o) => !o && setViendo(null)}>
        <DialogContent className="flex max-h-[90svh] flex-col sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{viendo?.titulo}</DialogTitle>
            <DialogDescription>
              Borrador de {viendo?.autor}
              {viendo && ` · ${haceCuanto(viendo.updated_at)}`}. Lo edita quien lo preparó.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border bg-card p-5">
            <Markdown oficial={viendo?.tipo === "dictamen" || viendo?.tipo === "resolucion"}>{viendo?.contenido ?? ""}</Markdown>
          </div>
        </DialogContent>
      </Dialog>

      {p.certificado && certificadoAbierto && (
        <DialogoCertificado abierto alCerrar={() => setCertificadoAbierto(false)} datos={p.certificado} pendiente={pendiente} alConfirmar={emitir} />
      )}
      {p.novedad && novedadAbierta && (
        <DialogoNovedad abierto alCerrar={() => setNovedadAbierta(false)} propuesta={p.novedad} pendiente={pendiente} alConfirmar={registrar} />
      )}

      {/* Documentos que produce la oficina fuera del sistema (p. ej. exportados de Civitas) */}
      <Dialog
        open={!!adjuntar}
        onOpenChange={(o) => {
          if (!o && !subiendo) {
            setAdjuntar(null)
            setArchivo(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Incorporar {adjuntar?.etiqueta.toLowerCase()}</DialogTitle>
            <DialogDescription>Se agrega como foja con su huella SHA-256. Si viene de Civitas, exportala en PDF y subila acá.</DialogDescription>
          </DialogHeader>
          <SelectorArchivo titulo={adjuntar?.etiqueta ?? "Documento"} obligatorio archivo={archivo} alCambiar={(f) => setArchivo(f)} />
          <DialogFooter>
            <Button onClick={subirAdjunto} disabled={!archivo || subiendo}>
              {subiendo && <Loader2 className="animate-spin" />} Incorporar al expediente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DialogoFirma
        abierto={!!aFirmar}
        alCerrar={() => setAFirmar(null)}
        documento={
          aFirmar
            ? {
                tipo: TIPOS_ACTUACION[aFirmar.tipo],
                titulo: aFirmar.titulo,
                contenido: aFirmar.contenido,
                conIA: aFirmar.generada_por_ia,
                esResolucion: aFirmar.tipo === "resolucion",
              }
            : null
        }
        firmante={p.firmante}
        firmaRegistrada={p.firmaRegistrada}
        rutaMiFirma={`${p.base ?? ""}/mi-firma`}
        alFirmar={async (olografa) => {
          if (!aFirmar) return false
          if (p.demo) {
            await new Promise((r) => setTimeout(r, 900))
            // En la vista previa también se compara de verdad, contra la firma registrada en este navegador.
            if (aFirmar.tipo === "resolucion" && olografa) {
              const ev = compararDemo(olografa.firma.patron)
              if ("error" in ev) {
                toast.info(ev.error)
                return false
              }
              const n = (x: number) => x.toLocaleString("es-AR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })
              const cifras = `forma ${n(ev.forma.puntaje)} (máx. ${n(ev.forma.umbral)}), ritmo ${n(ev.ritmo.puntaje)} (máx. ${n(ev.ritmo.umbral)})`
              if (!ev.coincide) {
                toast.error(ev.copia ? "Es idéntica a una firma anterior: se rechaza como copia" : "La firma no coincide con la registrada", {
                  description: `Vista previa: ${cifras}. No se firmó.`,
                })
                return false
              }
              registrarUsoDemo(olografa.firma.patron)
              toast.success("Vista previa: la firma coincide y la resolución quedó firmada", { description: `${cifras}. Número y fecha se asignan al firmar.` })
              return true
            }
            toast.success(`Vista previa: ${TIPOS_ACTUACION[aFirmar.tipo].toLowerCase()} firmada y foliada`, {
              description: aFirmar.tipo === "resolucion" ? "Con número y fecha asignados al firmar." : undefined,
            })
            return true
          }
          let r: Awaited<ReturnType<typeof firmarActuacion>>
          if (aFirmar.tipo === "resolucion") {
            if (!olografa) return false
            r = await firmarResolucion({
              actuacionId: aFirmar.id,
              clave: olografa.clave,
              trazo: olografa.firma.crudo,
              dispositivo: olografa.firma.dispositivo,
              tinta: olografa.firma.tinta,
              // Contexto para la evidencia pericial (el servidor agrega navegador e IP).
              entorno: {
                pantalla: `${screen.width}x${screen.height}@${window.devicePixelRatio}`,
                zona: Intl.DateTimeFormat().resolvedOptions().timeZone,
                idioma: navigator.language,
              },
            })
          } else {
            r = await firmarActuacion(aFirmar.id)
          }
          if (!r.ok) {
            toast.error(r.error)
            return false
          }
          toast.success(`${TIPOS_ACTUACION[aFirmar.tipo]} firmada e incorporada al expediente`)
          router.refresh()
          return true
        }}
      />

      {/* Pase */}
      <Dialog open={dialogo === "pasar"} onOpenChange={(o) => !o && setDialogo(null)}>
        <DialogContent className="flex max-h-[92svh] flex-col sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Revisá y pasá el expediente</DialogTitle>
            <DialogDescription>Antes de mandarlo, mirá lo que va con el pase. El pase queda como foja firmada y avisa a quien lo recibe.</DialogDescription>
          </DialogHeader>
          <div className="-mx-1 grid min-h-0 grid-cols-[minmax(0,1fr)] gap-4 overflow-x-hidden overflow-y-auto px-1">
            {p.enEstePaso && (
              <div className="grid gap-2">
                <Label>Lo que va con el pase</Label>
                {p.enEstePaso.length === 0 ? (
                  <p className="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">En este paso no se incorporaron fojas.</p>
                ) : (
                  <ul className="grid gap-2">
                    {p.enEstePaso.map((f, i) => (
                      <li key={f.id}>
                        <details className="group rounded-xl border bg-card" open={i === p.enEstePaso!.length - 1 && ["dictamen", "resolucion", "informe"].includes(f.tipo)}>
                          <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm [&::-webkit-details-marker]:hidden">
                            <span className="font-mono text-xs text-muted-foreground tabular">Foja {f.foja ?? "—"}</span>
                            <span className="min-w-0 flex-1 truncate font-medium">{f.titulo}</span>
                            <span className="shrink-0 text-xs text-primary group-open:hidden">Ver</span>
                            <span className="hidden shrink-0 text-xs text-muted-foreground group-open:inline">Ocultar</span>
                          </summary>
                          <div className="max-h-80 overflow-y-auto border-t bg-muted/20 p-4">
                            <Markdown oficial={f.tipo === "dictamen" || f.tipo === "resolucion"} className="text-sm">
                              {f.contenido || "Sin texto."}
                            </Markdown>
                          </div>
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <div className="grid gap-2">
              <Label>Destino</Label>
              <Select value={areaDestino} onValueChange={setAreaDestino}>
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue placeholder="Elegí el área" />
                </SelectTrigger>
                <SelectContent>
                  {p.siguientePaso && (
                    <SelectItem value="siguiente">
                      Siguiente paso: {p.siguientePaso.nombre} ({p.siguientePaso.area})
                    </SelectItem>
                  )}
                  {p.areas.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.nombre}
                      {a.detalle && <span className="text-muted-foreground"> · {a.detalle}</span>}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="motivo-pase">Providencia del pase</Label>
              <Textarea
                id="motivo-pase"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Ej.: Requisitos completos. Pase a Licencias para su intervención."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              disabled={pendiente || !areaDestino}
              onClick={() =>
                ejecutar(
                  () => pasarExpediente({ expedienteId: p.expedienteId, haciaArea: areaDestino === "siguiente" ? null : areaDestino, motivo: texto }),
                  "Expediente remitido",
                )
              }
            >
              {pendiente && <Loader2 className="animate-spin" />} Confirmar pase
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Observación: general y por documento (sugerencia 2.2) */}
      <DialogoObservar
        abierto={dialogo === "observar"}
        alCerrar={() => setDialogo(null)}
        expedienteId={p.expedienteId}
        documentos={p.documentosObservables ?? []}
        demo={p.demo}
      />

      {/* Archivo */}
      <Dialog open={dialogo === "archivar"} onOpenChange={(o) => !o && setDialogo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{cierreCumplido ? "Cerrar el trámite" : "Archivar el expediente"}</DialogTitle>
            <DialogDescription>
              {cierreCumplido
                ? "Este trámite no lleva resolución. La constancia de lo que hiciste queda firmada en el expediente, el trámite termina como cumplido, se avisa al agente y se archiva. No se puede deshacer."
                : archivoSinResolucion
                  ? "El trámite no tiene resolución firmada: indicá por qué se archiva (por ejemplo, desistimiento). Se avisa al agente y el expediente se cierra. No se puede deshacer."
                  : "Se agrega la foja de archivo, se avisa al agente y el expediente se cierra. No se puede deshacer."}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={cierreCumplido ? "Qué se hizo (por ejemplo, cargado en el sistema de escolaridad)" : archivoSinResolucion ? "Motivo del archivo sin resolución" : "Cumplido, archívese."}
            rows={cierreCumplido ? 4 : 2}
          />
          <DialogFooter>
            <Button
              variant={cierreCumplido ? "default" : "destructive"}
              disabled={pendiente || (archivoSinResolucion && !texto.trim())}
              onClick={() => ejecutar(() => archivarExpediente(p.expedienteId, texto), cierreCumplido ? "Trámite cerrado" : "Expediente archivado")}
            >
              {pendiente && <Loader2 className="animate-spin" />} {cierreCumplido ? "Cerrar el trámite" : "Archivar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Prioridad */}
      <Dialog open={dialogo === "prioridad"} onOpenChange={(o) => !o && setDialogo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambiar prioridad</DialogTitle>
            <DialogDescription>Ordena la bandeja de todas las áreas. Indicá el motivo para que quede registrado.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PRIORIDADES) as Enum<"prioridad_expediente">[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setNuevaPrioridad(k)}
                aria-pressed={nuevaPrioridad === k}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                  nuevaPrioridad === k ? "border-primary bg-primary/10 font-medium text-primary" : "hover:bg-muted",
                )}
              >
                {PRIORIDADES[k].etiqueta}
              </button>
            ))}
          </div>
          <Textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Motivo del cambio" rows={2} />
          <DialogFooter>
            <Button disabled={pendiente} onClick={() => ejecutar(() => cambiarPrioridad(p.expedienteId, nuevaPrioridad, texto), "Prioridad actualizada")}>
              {pendiente && <Loader2 className="animate-spin" />} Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
