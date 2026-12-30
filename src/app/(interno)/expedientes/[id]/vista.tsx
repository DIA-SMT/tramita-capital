import { CLAVE_CERTIFICADO_INGRESOS } from "@/lib/certificado"
import { formaDocumentacion, recibidoEnPersona } from "@/lib/documentacion"
import { FormaPresentacion } from "@/components/expediente/forma-presentacion"
import Link from "next/link"
import { ArrowLeft, Building2, CalendarClock, FileStack, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Copiar } from "@/components/copiar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { IconoTramite } from "@/components/icono-tramite"
import { InsigniaEstado, InsigniaPrioridad, InsigniaReservado, PuntoSemaforo } from "@/components/insignias"
import { TiempoReal } from "@/components/tiempo-real"
import { Circuito } from "@/components/expediente/circuito"
import { FojasFiltrables } from "@/components/expediente/fojas-filtrables"
import { ListaDocumentos } from "@/components/expediente/lista-documentos"
import { ResumenIA } from "@/components/expediente/resumen-ia"
import { NovedadHaberes } from "@/components/expediente/novedad-haberes"
import { LoRecibido, type Recibido } from "@/components/expediente/lo-recibido"
import { VerRecorrido } from "@/components/recorrido"
import { VinculoRecurso } from "@/components/expediente/reconsideracion"
import type { ControlesHechos } from "@/components/expediente/tarea-paso"
import type { Sentido } from "@/lib/relevamiento"
import type { Enum, Json } from "@/lib/database.types"
import {
  conArticulo,
  devolucionVigente,
  esDevolucion,
  ESTADOS_ACTIVOS,
  fechaCorta,
  fechaHora,
  haceCuanto,
  leerDatos,
  leerFormulario,
  leerRequisitos,
  motivoParaAgente,
  opcionesDevolucion,
  rectificaA,
  reemplazados,
  ROLES,
  todosLosRequisitos,
  valoresDelTramite,
} from "@/lib/dominio"
import type { ExpedienteCompleto } from "@/lib/expedientes"
import { armarDatosRedaccion, type PerfilRedaccion } from "@/lib/datos-redaccion"
import type { DatosCertificado } from "@/lib/certificado"
import { propuestaNovedad, sinRegistrar } from "@/lib/novedades"
import { cn } from "@/lib/utils"
import { PanelAcciones, type BorradorVista } from "./panel-acciones"
import type { TipoDocumento } from "./redactor"

export type DatosVistaExpediente = {
  datos: ExpedienteCompleto
  iniciador: ({ nombre: string; apellido: string; legajo: string | null; reparticion: string | null; email: string } & PerfilRedaccion) | null
  /** Otros trámites del agente que la persona puede ver: antecedentes para redactar (sugerencia 1.2 del 29/12). */
  antecedentes?: { id: string; numero: string; estado: Enum<"estado_expediente">; created_at: string; tipo: { nombre: string } | null }[]
  /** Certificado de trabajo (migración 001900): datos del perfil para emitirlo y si la Dirección autorizó la firma. */
  certificado?: DatosCertificado | null
  usuario: {
    id: string
    nombre: string
    esAdmin: boolean
    membresias: { area_id: string; rol: Enum<"rol_area"> }[]
    firma?: { aclaracion: string; cargo: string } | null
  }
  iaDisponible: boolean
}

/** Controles tildados en un paso, guardados en el expediente: {"<orden>": {"<índice>": {por, at}}}. */
function controlesDelPaso(valor: Json | undefined, orden: number): ControlesHechos {
  const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
  const paso = esObjeto(valor) ? valor[String(orden)] : null
  if (!esObjeto(paso)) return {}
  return Object.fromEntries(Object.entries(paso).flatMap(([i, x]) => (esObjeto(x) && typeof x.at === "string" ? [[i, { at: x.at }]] : [])))
}

function duracion(desde: string, hasta?: string | null) {
  const dias = ((hasta ? new Date(hasta) : new Date()).getTime() - new Date(desde).getTime()) / 86_400_000
  return dias < 1 ? `${Math.max(1, Math.round(dias * 24))} h` : `${dias.toLocaleString("es-AR", { maximumFractionDigits: 1 })} días`
}

export function VistaExpediente({
  datos: d,
  iniciador,
  antecedentes = [],
  certificado = null,
  usuario,
  iaDisponible,
  base = "",
  demo = false,
}: DatosVistaExpediente & { base?: string; demo?: boolean }) {
  const { expediente: e, tipo, area, pasos, fojas, borradores, documentos, movimientos, areas, nombres } = d
  const miRol = usuario.membresias.find((m) => m.area_id === e.area_actual_id)?.rol ?? null
  const pasoActual = pasos.find((p) => p.orden === e.paso_actual)
  const siguiente = pasos.find((p) => p.orden > e.paso_actual)
  const campos = leerFormulario(tipo.formulario)
  // El tipo de título sale del trámite: los expedientes anteriores al desplegable (17/12/2026) no lo traen en los datos.
  const valores = { ...valoresDelTramite(campos, tipo.codigo), ...leerDatos(e.datos) }
  const etiquetas: Record<string, string> = {
    ...Object.fromEntries(todosLosRequisitos(leerRequisitos(tipo.requisitos)).map((r) => [r.clave, r.nombre])),
    [CLAVE_CERTIFICADO_INGRESOS]: "Certificado de ingresos",
  }
  // Lo que el agente lleva en persona o reemplazó por otros documentos (sugerencias 4.2 y 4.3).
  const forma = formaDocumentacion(leerRequisitos(tipo.requisitos), e.datos)
  // Documentos que otro reemplazó (el agente corrigió el observado): no se vuelven a observar.
  const viejos = reemplazados(documentos)
  const vistaBorradores: BorradorVista[] = borradores.map((b) => ({
    id: b.id,
    tipo: b.tipo as TipoDocumento,
    titulo: b.titulo,
    contenido: b.contenido ?? "",
    autor_id: b.autor_id,
    autor: b.autor_id ? (nombres[b.autor_id] ?? "—") : "—",
    updated_at: b.updated_at,
    generada_por_ia: b.generada_por_ia,
    sentido: leerDatos(b.datos).sentido === "rechaza" ? "rechaza" : leerDatos(b.datos).sentido === "hace_lugar" ? "hace_lugar" : undefined,
    motivoAgente: motivoParaAgente(b.datos) ?? undefined,
    rectificaId: rectificaA(b.datos) ?? undefined,
  }))
  // Devolución para corregir (sugerencia 2 del 29/12): el último pase volvió a un paso anterior.
  const devuelto = devolucionVigente(movimientos)
  // Volver directo a quien lo devolvió, si la regla del pase lo lleva al paso desde el que lo devolvieron (su área no
  // tiene pasos antes del actual) y no es el paso siguiente del circuito, que ya está en el botón principal.
  const volverA = (() => {
    if (!devuelto?.desde_area_id || devuelto.paso_desde == null || e.estado === "resuelto") return null
    const delArea = pasos.filter((p) => p.area_id === devuelto.desde_area_id)
    if (delArea.some((p) => p.orden < e.paso_actual)) return null
    const cae = delArea.find((p) => p.orden > e.paso_actual)
    if (!cae || cae.orden !== devuelto.paso_desde || cae.orden === siguiente?.orden) return null
    return { id: devuelto.desde_area_id, nombre: cae.area }
  })()
  // La última foja firmada de cada tipo: la rectificación parte de su texto y la deja anotada.
  const ultimasFirmadas: Partial<Record<TipoDocumento, { id: string; contenido: string }>> = Object.fromEntries(
    fojas.map((f) => [f.tipo, { id: f.id, contenido: f.contenido ?? "" }]),
  )
  // Después de la firma, la tarea depende de cómo resolvió la resolución: si no hizo lugar, no hay novedad ni carga.
  const ordenFirma = pasos.find((p) => p.accion === "firma")?.orden
  const sentido: Sentido | null =
    e.estado === "resuelto" && pasoActual && ordenFirma != null && pasoActual.orden > ordenFirma
      ? e.resultado === "rechazado"
        ? "rechaza"
        : e.resultado === "aprobado"
          ? "hace_lugar"
          : null
      : null
  const tarea =
    pasoActual && (pasoActual.controles.length > 0 || pasoActual.revisa.length > 0 || pasoActual.genera.length > 0)
      ? {
          paso: {
            orden: pasoActual.orden,
            nombre: pasoActual.nombre,
            area: pasoActual.area,
            controles: pasoActual.controles,
            revisa: pasoActual.revisa,
            genera: pasoActual.genera,
            permite_subsanacion: pasoActual.permite_subsanacion,
            destino_final: pasoActual.destino_final,
            instrucciones: pasoActual.instrucciones,
          },
          total: pasos.length,
          documentos,
          fojas: [...fojas, ...borradores].map((f) => ({ tipo: f.tipo, titulo: f.titulo, firmada: f.estado === "firmada" })),
          etiquetas,
          hechos: controlesDelPaso(e.controles_hechos, pasoActual.orden),
          sentido,
          forma,
        }
      : null
  const novedad =
    pasoActual?.accion === "liquidacion" && e.estado === "resuelto" && e.resultado === "aprobado"
      ? // La novedad de un recurso de reconsideración es la del trámite recurrido (su concepto y sus datos).
        sinRegistrar(
          propuestaNovedad(
            d.reconsideracion.tramiteOrigen
              ? { ...d, expediente: { ...e, datos: d.reconsideracion.tramiteOrigen.datos }, tipo: { ...tipo, ...d.reconsideracion.tramiteOrigen } }
              : d,
            iniciador,
          ),
          d.novedades,
        )
      : null
  const ultimaObservacion = [...fojas].reverse().find((f) => f.tipo === "observacion")
  // Lo que incorporó el área desde que recibió el expediente: es lo que viaja con el pase.
  const ingreso = [...fojas].reverse().find((f) => f.tipo === "pase" && f.area_id !== e.area_actual_id)
  const enEstePaso = fojas
    .filter((f) => f.area_id === e.area_actual_id && f.tipo !== "pase" && (!ingreso || (f.foja ?? 0) > (ingreso.foja ?? 0)))
    .map((f) => ({ id: f.id, foja: f.foja, tipo: f.tipo, titulo: f.titulo, contenido: f.contenido ?? "" }))
  const activo = ESTADOS_ACTIVOS.includes(e.estado)
  // Dónde cae el expediente si se pasa a cada área (la misma regla que pasar_expediente): una devolución
  // va al último paso de esa área antes del actual; si no tuvo, a su próximo paso; si no está en el circuito, es una consulta.
  const destinoEnArea = (areaId: string) => {
    const delArea = pasos.filter((p) => p.area_id === areaId)
    const antes = e.estado !== "resuelto" ? delArea.filter((p) => p.orden < e.paso_actual).at(-1) : undefined
    const despues = delArea.find((p) => p.orden > e.paso_actual)
    if (antes) return `vuelve al paso ${antes.orden}: ${antes.nombre}`
    if (despues) return `paso ${despues.orden}: ${despues.nombre}`
    return "consulta, fuera del circuito"
  }
  // Lo que mandó el área anterior: el pase que lo trajo y lo que esa área incorporó desde que lo había recibido.
  const recibido: Recibido | null = (() => {
    if (!ingreso?.area_id || !(miRol || usuario.esAdmin) || e.estado === "archivado" || e.estado === "rechazado") return null
    const desdeArea = ingreso.area_id
    const hasta = ingreso.foja ?? 0
    const llegada = fojas.filter((f) => f.tipo === "pase" && f.area_id !== desdeArea && (f.foja ?? 0) < hasta).at(-1)
    const llegoAlli = llegada?.foja ?? 0
    // Los borradores no tienen área hasta que se firman: cuentan los que se crearon mientras esa área lo tuvo.
    const tuvoDesde = new Date(llegada?.firmada_at ?? e.created_at).getTime()
    const tuvoHasta = new Date(ingreso.firmada_at ?? ingreso.created_at).getTime()
    return {
      desde: ingreso.area ?? "El área anterior",
      por: ingreso.firmada_por ? (nombres[ingreso.firmada_por] ?? null) : null,
      at: ingreso.firmada_at ?? ingreso.created_at,
      providencia: ingreso.contenido ?? "",
      incorporado: [
        ...fojas
          .filter((f) => f.area_id === desdeArea && f.tipo !== "pase" && f.tipo !== "presentacion" && (f.foja ?? 0) > llegoAlli && (f.foja ?? 0) < hasta)
          .map((f) => ({ id: f.id, foja: f.foja, tipo: f.tipo, titulo: f.titulo, contenido: f.contenido ?? "", borrador: false })),
        ...borradores
          .filter((b) => new Date(b.created_at).getTime() > tuvoDesde && new Date(b.created_at).getTime() <= tuvoHasta)
          .map((b) => ({ id: b.id, foja: null, tipo: b.tipo, titulo: b.titulo, contenido: b.contenido ?? "", borrador: true })),
      ],
      devolucion: Boolean(devuelto),
    }
  })()
  // Lo que se consulta mientras se redacta (sugerencia 1.2 del 29/12): lo mismo que ya se ve del expediente.
  const datosRedaccion = armarDatosRedaccion({
    nombreAgente: iniciador ? `${iniciador.nombre} ${iniciador.apellido}`.trim() : (nombres[e.iniciador_id] ?? "—"),
    fichaHref: `${base}/agentes/${e.iniciador_id}`,
    // Si el área no ve el perfil completo (RLS), no llega el perfil y queda solo el nombre.
    perfil: iniciador,
    campos,
    valores,
    documentos,
    etiquetas,
    fojas: fojas
      .filter((f) => !["pase", "presentacion", "documento"].includes(f.tipo))
      .map((f) => ({ id: f.id, foja: f.foja, tipo: f.tipo, titulo: f.titulo, contenido: f.contenido ?? "" })),
    antecedentes: antecedentes
      .filter((a) => a.id !== e.id)
      .map((a) => ({ id: a.id, numero: a.numero, nombre: a.tipo?.nombre ?? "Trámite", estado: a.estado, at: a.created_at, href: `${base}/expedientes/${a.id}` })),
  })
  const diasLlevados = ((e.resuelto_at ? new Date(e.resuelto_at) : new Date()).getTime() - new Date(e.created_at).getTime()) / 86_400_000
  const proporcion = tipo.linea_base_dias ? Math.min(1, diasLlevados / Number(tipo.linea_base_dias)) : null
  const nombreIniciador = iniciador ? `${iniciador.nombre} ${iniciador.apellido}`.trim() : nombres[e.iniciador_id]

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {!demo && (
        <TiempoReal
          canal={`exp-${e.id}`}
          suscripciones={[
            { tabla: "expedientes", filtro: `id=eq.${e.id}` },
            { tabla: "actuaciones", filtro: `expediente_id=eq.${e.id}` },
          ]}
        />
      )}

      <nav className="flex items-center gap-1 text-sm text-muted-foreground" aria-label="Ubicación">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href={`${base}/bandeja`}>
            <ArrowLeft /> Bandeja
          </Link>
        </Button>
        <span>/</span>
        <span className="font-mono text-xs tabular">{e.numero}</span>
        <Button asChild variant="ghost" size="sm" className="ml-auto text-muted-foreground">
          <Link href={`${base}/expedientes/${e.id}/completo`}>
            <FileStack /> <span className="hidden sm:inline">Expediente completo</span>
            <span className="sm:hidden">Completo</span>
          </Link>
        </Button>
      </nav>

      <header className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-marca-2 to-marca-1 text-white shadow-lg shadow-primary/20">
          <IconoTramite icono={tipo.icono} className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Copiar texto={e.numero} className="text-sm text-muted-foreground" />
            <InsigniaEstado estado={e.estado} />
            <InsigniaPrioridad prioridad={e.prioridad} motivo={e.prioridad_motivo} origen={e.prioridad_origen} />
            {e.reservado && <InsigniaReservado />}
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-balance">{e.asunto}</h1>
          {tipo.nombre !== e.asunto && <p className="text-muted-foreground">{tipo.nombre}</p>}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="size-4" />
              <Link href={`${base}/agentes/${e.iniciador_id}`} className="text-foreground underline-offset-4 hover:text-primary hover:underline" title="Ver la ficha del agente">
                {nombreIniciador}
              </Link>
              {iniciador?.legajo && <span className="text-xs">· Leg. {iniciador.legajo}</span>}
              {iniciador?.reparticion && <span className="text-xs">· {iniciador.reparticion}</span>}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="size-4" /> <span className="text-foreground">{area?.nombre ?? "—"}</span>
              {e.asignado_a && <span className="text-xs">· a cargo de {nombres[e.asignado_a]}</span>}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <PuntoSemaforo venceAt={e.vence_at} estado={e.estado} />
              <CalendarClock className="size-4" />
              {activo && e.vence_at ? `Vence ${haceCuanto(e.vence_at)}` : `Iniciado el ${fechaCorta(e.created_at)}`}
            </span>
          </div>
        </div>
        <div className="w-full shrink-0 rounded-2xl border bg-card p-4 lg:w-60">
          <p className="text-xs text-muted-foreground">{e.resuelto_at ? "Resuelto en" : "Tiempo transcurrido"}</p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight tabular">{duracion(e.created_at, e.resuelto_at)}</p>
          {proporcion !== null && (
            <>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full", proporcion < 0.25 ? "bg-emerald-500" : proporcion < 0.75 ? "bg-amber-500" : "bg-rose-500")}
                  style={{ width: `${Math.max(3, proporcion * 100)}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Antes del sistema: {Number(tipo.linea_base_dias).toLocaleString("es-AR")} días · objetivo {tipo.plazo_dias ?? "—"} d
              </p>
            </>
          )}
        </div>
      </header>

      <VinculoRecurso
        origen={d.reconsideracion.origen}
        plazo={d.reconsideracion.plazo}
        rutaExpediente="expedientes"
        base={base}
        resultadoRecurso={e.origen_id && ["resuelto", "archivado"].includes(e.estado) ? e.resultado : null}
      />

      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <Circuito pasos={pasos} pasoActual={e.paso_actual} estado={e.estado} />
      </section>

      {/* En pantallas anchas, la columna principal tiene lo recibido (si hay), el resumen con IA y las fojas, y el panel
          ocupa todas sus filas a la derecha; la última fila (fr) se lleva el alto que sobre. En el celular, lo recibido
          va primero, después el panel, el resumen y las fojas. */}
      <div className={cn("grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]", recibido ? "xl:grid-rows-[auto_auto_1fr]" : "xl:grid-rows-[auto_1fr]")}>
        {recibido && (
          <div className="order-first min-w-0 xl:order-none xl:col-start-1 xl:row-start-1">
            <LoRecibido recibido={recibido} />
          </div>
        )}
        <div className={cn("min-w-0 xl:col-start-1", recibido ? "xl:row-start-2" : "xl:row-start-1")}>
          <ResumenIA expedienteId={e.id} disponible={iaDisponible} demo={demo} />
        </div>
        <section className={cn("min-w-0 self-start rounded-2xl border bg-card p-5 sm:p-6 xl:col-start-1", recibido ? "xl:row-start-3" : "xl:row-start-2")}>
          <Tabs defaultValue="fojas">
            <TabsList className="mb-5 flex-wrap">
              <TabsTrigger value="fojas">Fojas ({fojas.length})</TabsTrigger>
              <TabsTrigger value="documentos">Documentos ({documentos.length})</TabsTrigger>
              <TabsTrigger value="ruta">Hoja de ruta ({movimientos.length})</TabsTrigger>
              <TabsTrigger value="datos">Datos</TabsTrigger>
            </TabsList>
            <TabsContent value="fojas">
              <FojasFiltrables fojas={fojas} firmantes={nombres} base={base} demo={demo} />
            </TabsContent>
            <TabsContent value="documentos">
              <FormaPresentacion forma={forma} recibido={recibidoEnPersona(pasos, e.controles_hechos)} para="interno" className="mb-3" />
              <ListaDocumentos documentos={documentos} etiquetas={etiquetas} demo={demo} />
            </TabsContent>
            <TabsContent value="ruta">
              <ol className="relative space-y-0">
                {movimientos.map((m, i) => (
                  <li key={m.id} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < movimientos.length - 1 && <span aria-hidden className="absolute top-3 bottom-0 left-[0.3rem] w-px bg-border" />}
                    <span
                      className={cn(
                        "relative z-10 mt-1.5 size-2.5 shrink-0 rounded-full border-2 bg-background",
                        esDevolucion(m) ? "border-amber-500" : "border-primary",
                      )}
                    />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium">
                        {m.desde ?? "Agente"} <span className="text-muted-foreground">→</span> {m.hacia ?? "—"}
                        {m.hacia_perfil_id && <span className="font-normal text-muted-foreground"> · {nombres[m.hacia_perfil_id]}</span>}
                        {esDevolucion(m) && (
                          <span className="ml-1.5 rounded-full bg-amber-500/15 px-1.5 py-px align-middle text-[0.65rem] font-semibold text-amber-800 uppercase ring-1 ring-amber-500/40 dark:text-amber-300">
                            Devolución
                          </span>
                        )}
                      </p>
                      {m.motivo && <p className="text-muted-foreground">{m.motivo}</p>}
                      <p className="mt-0.5 text-xs text-muted-foreground tabular">
                        {fechaHora(m.created_at)}
                        {m.desde_perfil_id && ` · ${nombres[m.desde_perfil_id] ?? ""}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </TabsContent>
            <TabsContent value="datos">
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {campos.map((c) => (
                  <div key={c.clave} className={cn("rounded-xl bg-muted/40 p-3", c.tipo === "recorrido" && "sm:col-span-2")}>
                    <dt className="text-xs text-muted-foreground">{c.etiqueta}</dt>
                    <dd className="mt-0.5 text-sm font-medium">
                      {c.tipo === "recorrido" ? <VerRecorrido resumen={valores[c.clave] ?? ""} geo={valores[`${c.clave}_geo`]} /> : valores[c.clave] || "—"}
                    </dd>
                  </div>
                ))}
                {iniciador?.email && (
                  <div className="rounded-xl bg-muted/40 p-3">
                    <dt className="text-xs text-muted-foreground">Email del agente</dt>
                    <dd className="mt-0.5 truncate text-sm font-medium">{iniciador.email}</dd>
                  </div>
                )}
              </dl>
            </TabsContent>
          </Tabs>
        </section>

        <aside
          className={cn(
            "order-first grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:order-none xl:sticky xl:top-20 xl:col-start-2 xl:row-start-1 xl:grid-cols-1 xl:self-start",
            recibido ? "xl:row-span-3" : "xl:row-span-2",
          )}
        >
          <PanelAcciones
            novedad={novedad}
            expedienteId={e.id}
            estado={e.estado}
            prioridad={e.prioridad}
            asignadoA={e.asignado_a}
            usuarioId={usuario.id}
            miRol={miRol}
            esAdmin={usuario.esAdmin}
            areaActual={area?.nombre ?? "otra área"}
            paso={pasoActual ? { nombre: pasoActual.nombre, accion: pasoActual.accion } : null}
            siguientePaso={siguiente ? { nombre: siguiente.nombre, area: siguiente.area } : null}
            areas={areas.filter((a) => a.id !== e.area_actual_id).map((a) => ({ ...a, detalle: destinoEnArea(a.id) }))}
            nombreTramite={tipo.nombre}
            iaDisponible={iaDisponible}
            borradores={vistaBorradores}
            firmante={{ nombre: usuario.nombre, rol: miRol ? ROLES[miRol] : "Administración", area: area?.nombre ?? "" }}
            ultimaNovedad={ultimaObservacion?.firmada_at ? haceCuanto(ultimaObservacion.firmada_at) : null}
            tarea={tarea}
            enEstePaso={enEstePaso}
            cierreCumplido={
              // Trámite sin resolución (su circuito no tiene firma), en el último paso y en el área de ese paso. El
              // certificado de trabajo no: lo cierra la emisión (migración 001900).
              !tipo.emision_automatica &&
              pasos.length > 0 &&
              !pasos.some((p) => p.accion === "firma") &&
              !siguiente &&
              pasoActual?.area_id === e.area_actual_id
            }
            certificado={certificado}
            documentosObservables={d.documentos
              // Lo que presentó el agente y sigue vigente: lo que agregó la oficina no se le observa.
              .filter((x) => !viejos.has(x.id) && (!x.subido_por || x.subido_por === e.iniciador_id))
              .map((x) => ({ id: x.id, nombre_archivo: x.nombre_archivo, etiqueta: x.requisito_clave ? (etiquetas[x.requisito_clave] ?? x.requisito_clave) : "Documento adjunto" }))}
            firmaRegistrada={usuario.firma ?? null}
            firmaEn={(() => {
              const area = pasos.find((x) => x.accion === "firma")?.area
              return area ? conArticulo(area) : null
            })()}
            devolver={opcionesDevolucion(pasos, e)}
            devuelto={devuelto ? { desde: devuelto.desde ?? null, motivo: devuelto.motivo ?? "" } : null}
            volverA={volverA}
            ultimasFirmadas={ultimasFirmadas}
            datosRedaccion={datosRedaccion}
            base={base}
            demo={demo}
          />
          <NovedadHaberes novedades={d.novedades} para="interno" base={base} />
        </aside>
      </div>
    </div>
  )
}
