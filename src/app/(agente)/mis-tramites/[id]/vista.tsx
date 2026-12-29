import Link from "next/link"
import { FormaPresentacion } from "@/components/expediente/forma-presentacion"
import { formaDocumentacion, recibidoEnPersona } from "@/lib/documentacion"
import { AlertTriangle, ArrowLeft, ArrowRight, BadgeCheck, CheckCircle2, Download, FileStack, FileWarning, FolderLock, Footprints, Hourglass, Inbox, PartyPopper, Route, Stamp } from "lucide-react"
import { AvatarMigue } from "@/components/agente/migue/avatar"
import { Button } from "@/components/ui/button"
import { Copiar } from "@/components/copiar"
import { IconoTramite } from "@/components/icono-tramite"
import { InsigniaEstado, InsigniaReservado } from "@/components/insignias"
import { TiempoReal } from "@/components/tiempo-real"
import { Circuito } from "@/components/expediente/circuito"
import { LineaFojas } from "@/components/expediente/linea-fojas"
import { ListaDocumentos } from "@/components/expediente/lista-documentos"
import { NovedadHaberes } from "@/components/expediente/novedad-haberes"
import { VerRecorrido } from "@/components/recorrido"
import { VinculoRecurso } from "@/components/expediente/reconsideracion"
import { CLAVE_CERTIFICADO_INGRESOS } from "@/lib/certificado"
import { ESTADOS_ACTIVOS, estadoVisible, fechaCorta, leerDatos, leerFormulario, leerObservados, leerRequisitos, motivoGeneral, motivoParaAgente, todosLosRequisitos, valoresDelTramite } from "@/lib/dominio"
import type { ExpedienteCompleto } from "@/lib/expedientes"
import { cn } from "@/lib/utils"
import { AdjuntarDocumentacion } from "./adjuntar"
import { Subsanar } from "./subsanar"
import { PedirReconsideracion } from "./pedir-reconsideracion"

function duracion(desde: string, hasta?: string | null) {
  const dias = ((hasta ? new Date(hasta) : new Date()).getTime() - new Date(desde).getTime()) / 86_400_000
  if (dias < 1) return `${Math.max(1, Math.round(dias * 24))} h`
  const texto = dias.toLocaleString("es-AR", { maximumFractionDigits: 1 })
  return `${texto} ${texto === "1" ? "día" : "días"}`
}

export function VistaSeguimiento({
  datos,
  nuevo,
  base = "",
  demo = false,
}: {
  datos: ExpedienteCompleto
  nuevo?: boolean
  base?: string
  demo?: boolean
}) {
  const { expediente: e, tipo, area, pasos, fojas, documentos, nombres } = datos
  const campos = leerFormulario(tipo.formulario)
  // El tipo de título sale del trámite: los expedientes anteriores al desplegable (17/12/2026) no lo traen en los datos.
  const valores = { ...valoresDelTramite(campos, tipo.codigo), ...leerDatos(e.datos) }
  const requisitos = leerRequisitos(tipo.requisitos)
  const etiquetas = { ...Object.fromEntries(todosLosRequisitos(requisitos).map((r) => [r.clave, r.nombre])), [CLAVE_CERTIFICADO_INGRESOS]: "Certificado de ingresos" }
  const ultimaObservacion = [...fojas].reverse().find((f) => f.tipo === "observacion")
  // Lo que lleva en persona o reemplazó por otros documentos (sugerencias 4.2 y 4.3).
  const forma = formaDocumentacion(requisitos, e.datos)
  const enPersonaRecibida = recibidoEnPersona(pasos, e.controles_hechos)
  const debeLlevar = !!forma?.presencial.length && !enPersonaRecibida && !["archivado", "rechazado"].includes(e.estado)
  // Documentos que la oficina marcó, cada uno con su motivo (sugerencia 2.2, migración 002400).
  const observados = e.estado === "observado" && ultimaObservacion ? leerObservados(ultimaObservacion.datos) : []
  const resolucion = [...fojas].reverse().find((f) => f.tipo === "resolucion" && f.estado === "firmada")
  // Si no se hizo lugar, el motivo en pocas palabras que escribió el área en el proyecto (sugerencia 2.1).
  const motivoRechazo = e.resultado === "rechazado" && resolucion ? motivoParaAgente(resolucion.datos) : null
  // Certificado de trabajo (migración 001900): lo emite el sistema y cierra el trámite.
  const certificado = [...fojas].reverse().find((f) => f.tipo === "certificado")
  const numeroCertificado = certificado?.titulo.match(/N\.º\s*(\S+)/)?.[1] ?? null
  // Certificado de ingresos que genera Registro con su programa y adjunta en PDF (02/12/2026).
  const certificadoAdjunto = [...documentos].reverse().find((d) => d.requisito_clave === CLAVE_CERTIFICADO_INGRESOS)
  const pideCertificado = tipo.codigo === "CERT-TRABAJO"
  const activo = ESTADOS_ACTIVOS.includes(e.estado)
  const pasoActual = pasos.find((p) => p.orden === e.paso_actual)
  const siguiente = pasos.find((p) => p.orden > e.paso_actual)

  const estadoCertificado = certificado
    ? {
        icono: BadgeCheck,
        titulo: "Tu certificado está listo",
        detalle: certificadoAdjunto
          ? "Lo generó el Departamento de Registro y salió con la firma autorizada de la Dirección de Capital Humano. Descargá el certificado firmado (con su QR) y el de ingresos."
          : "Lo emitió el sistema con la firma autorizada de la Dirección de Capital Humano. Descargalo o compartí su código de verificación.",
        tono: "exito",
      }
    : certificadoAdjunto
      ? {
          icono: BadgeCheck,
          titulo: "Tu certificado está listo",
          detalle: "Lo generó el Departamento de Registro. Descargalo desde acá.",
          tono: "exito",
        }
      : null
  const estado = estadoCertificado ?? {
    iniciado: {
      icono: Inbox,
      titulo: "Recibimos tu trámite",
      detalle: tipo.emision_automatica && !pideCertificado
        ? "El Departamento de Registro confirma en Civitas que estás activo/a y emite tu certificado. Te avisamos cuando esté."
        : pideCertificado
          ? "El Departamento de Registro genera tu certificado de ingresos y sale firmado por la Dirección. Te avisamos cuando esté."
          : `${area?.nombre ?? "Capital Humano"} está revisando la documentación.`,
      tono: "primario",
    },
    en_tramite: {
      icono: Route,
      titulo: "Tu trámite avanza",
      detalle: `Ahora está en ${area?.nombre ?? "Capital Humano"}${pasoActual ? `: ${pasoActual.nombre.toLowerCase()}` : ""}.`,
      tono: "primario",
    },
    observado: { icono: AlertTriangle, titulo: "Necesitamos que corrijas algo", detalle: "Respondé abajo y el trámite sigue su curso.", tono: "alerta" },
    resuelto:
      e.resultado === "rechazado"
        ? { icono: AlertTriangle, titulo: "No se hizo lugar a tu pedido", detalle: "La resolución explica los motivos. Falta la notificación final.", tono: "alerta" }
        : { icono: Stamp, titulo: "¡Tu trámite fue aprobado!", detalle: "Ya está firmada la resolución. Falta la notificación final.", tono: "exito" },
    archivado:
      e.resultado === "rechazado"
        ? { icono: CheckCircle2, titulo: "Trámite finalizado", detalle: "No se hizo lugar. La resolución y el recorrido quedan disponibles.", tono: "alerta" }
        : { icono: CheckCircle2, titulo: "Trámite finalizado", detalle: "La resolución ya está en tu legajo. Podés consultar el recorrido cuando quieras.", tono: "exito" },
    rechazado: { icono: AlertTriangle, titulo: "No se hizo lugar", detalle: "Revisá la resolución para conocer los motivos.", tono: "alerta" },
  }[e.estado]

  return (
    <div className="space-y-6">
      {!demo && (
        <TiempoReal
          canal={`tramite-${e.id}`}
          suscripciones={[
            { tabla: "expedientes", filtro: `id=eq.${e.id}` },
            { tabla: "actuaciones", filtro: `expediente_id=eq.${e.id}` },
          ]}
        />
      )}

      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
        <Link href={`${base}/mis-tramites`}>
          <ArrowLeft /> Mis trámites
        </Link>
      </Button>

      {nuevo && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 animate-in fade-in slide-in-from-top-2">
          <PartyPopper className="size-5 shrink-0 text-emerald-600" />
          {certificado ? (
            <p className="text-sm">
              <strong>¡Listo, tu certificado ya está emitido!</strong>
              {numeroCertificado && (
                <>
                  {" "}
                  Es el N.º <span className="font-mono tabular">{numeroCertificado}</span>.
                </>
              )}{" "}
              Descargalo abajo.
            </p>
          ) : (
            <p className="text-sm">
              <strong>¡Listo, tu trámite fue iniciado!</strong> Guardá el número <span className="font-mono tabular">{e.numero}</span>. Te avisamos por email cada
              vez que avance.
            </p>
          )}
        </div>
      )}

      <header className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <IconoTramite icono={tipo.icono} className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{tipo.nombre}</h1>
            <InsigniaEstado
              estado={e.estado}
              visible={estadoVisible({ estado: e.estado, resultado: e.resultado, instancia: e.instancia, areaCodigo: area?.codigo, accionPaso: pasoActual?.accion })}
            />
            {e.reservado && <InsigniaReservado />}
          </div>
          {e.asunto !== tipo.nombre && <p className="mt-1 text-muted-foreground">{e.asunto}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <Copiar texto={e.numero} />
            <span>Iniciado el {fechaCorta(e.created_at)}</span>
            <Link href={`${base}/mis-tramites/${e.id}/completo`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              <FileStack className="size-3.5" /> Expediente completo (PDF)
            </Link>
          </p>
        </div>
      </header>

      {/* Estado en lenguaje claro */}
      <section
        className={cn(
          "relative overflow-hidden rounded-3xl border p-5 sm:p-6",
          estado.tono === "primario" && "bg-card",
          estado.tono === "alerta" && "border-amber-500/40 bg-amber-500/5",
          estado.tono === "exito" && "border-emerald-500/30 bg-emerald-500/5",
        )}
      >
        {estado.tono === "primario" && <div className="fondo-marca pointer-events-none absolute inset-0 opacity-70" aria-hidden />}
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <span
            className={cn(
              "grid size-14 shrink-0 place-items-center rounded-2xl",
              estado.tono === "primario" && "bg-gradient-to-br from-marca-2 to-marca-1 text-white shadow-lg shadow-primary/25",
              estado.tono === "alerta" && "bg-amber-500/15 text-amber-700 dark:text-amber-300",
              estado.tono === "exito" && "bg-emerald-500/15 text-emerald-600",
            )}
          >
            <estado.icono className="size-7" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold tracking-tight">{estado.titulo}</h2>
            <p className="text-muted-foreground">{estado.detalle}</p>
            {debeLlevar && (
              <div className="mt-3 flex gap-3 rounded-xl border-l-4 border-amber-500 bg-background/70 p-3 text-sm">
                <Footprints className="mt-0.5 size-4 shrink-0 text-amber-600" />
                <span>
                  <span className="block font-medium">Pendiente de entregar en persona: {forma?.presencial.join(" y ").toLowerCase()}</span>
                  <span className="block text-muted-foreground">La copia autenticada por el Registro Civil, a Capital Humano, de lunes a viernes de 8 a 13. Hasta que la reciban, el trámite no sigue.</span>
                </span>
              </div>
            )}
            {motivoRechazo && (
              <div className="mt-3 rounded-xl border-l-4 border-amber-500 bg-background/70 p-3 text-sm">
                <p className="text-xs font-medium text-muted-foreground">Por qué no se hizo lugar</p>
                <p className="mt-0.5">{motivoRechazo}</p>
              </div>
            )}
            {e.estado === "observado" && observados.length > 0 ? (
              <div className="mt-3 space-y-2">
                {motivoGeneral(ultimaObservacion?.contenido) && (
                  <blockquote className="rounded-xl border-l-4 border-amber-500 bg-background/70 p-3 text-sm">{motivoGeneral(ultimaObservacion?.contenido)}</blockquote>
                )}
                <p className="text-sm font-medium">{observados.length === 1 ? "Documento a corregir" : `Documentos a corregir (${observados.length})`}</p>
                <ul className="space-y-2">
                  {observados.map((o) => (
                    <li key={o.documento_id} className="flex gap-3 rounded-xl border border-amber-500/30 bg-background/70 p-3 text-sm">
                      <FileWarning className="mt-0.5 size-4 shrink-0 text-amber-600" />
                      <span className="min-w-0">
                        <span className="block font-medium">{o.etiqueta}</span>
                        {o.nombre_archivo && o.nombre_archivo !== o.etiqueta && <span className="block truncate text-xs text-muted-foreground">{o.nombre_archivo}</span>}
                        <span className="mt-1 block">{o.motivo}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              e.estado === "observado" &&
              ultimaObservacion?.contenido && (
                <blockquote className="mt-3 rounded-xl border-l-4 border-amber-500 bg-background/70 p-3 text-sm whitespace-pre-line">{ultimaObservacion.contenido}</blockquote>
              )
            )}
          </div>
          <dl className="grid shrink-0 grid-cols-3 gap-4 text-center sm:grid-cols-1 sm:text-right">
            <div>
              <dt className="text-xs text-muted-foreground">Paso</dt>
              <dd className="font-semibold tabular">
                {Math.min(e.paso_actual, pasos.length)} de {pasos.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{e.resuelto_at ? "Resuelto en" : "Llevamos"}</dt>
              <dd className="font-semibold tabular">{duracion(e.created_at, e.resuelto_at)}</dd>
            </div>
            {tipo.plazo_dias && (
              <div>
                <dt className="text-xs text-muted-foreground">Objetivo</dt>
                <dd className="font-semibold tabular">
                  {tipo.plazo_dias} {tipo.plazo_dias === 1 ? "día" : "días"}
                </dd>
              </div>
            )}
          </dl>
        </div>
        {activo && siguiente && e.estado !== "observado" && (
          <p className="relative mt-4 flex items-center gap-2 border-t pt-4 text-sm text-muted-foreground">
            <Hourglass className="size-4" /> Después sigue: <span className="font-medium text-foreground">{siguiente.nombre}</span> ({siguiente.area})
          </p>
        )}
        {certificado && (
          <div className="relative mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-medium">
            <Button asChild>
              <Link href={`${base}/documento/${certificado.id}`}>
                <Download /> Ver y descargar el certificado
              </Link>
            </Button>
            {certificadoAdjunto && (
              <Button asChild variant="outline">
                <a href={demo ? "#" : `/api/documentos/${certificadoAdjunto.id}`}>
                  <Download /> Certificado de ingresos (PDF)
                </a>
              </Button>
            )}
            <a href={`#foja-${certificado.foja}`} className="inline-flex items-center gap-2 text-primary hover:underline">
              <BadgeCheck className="size-4" /> Verlo en el expediente (foja {certificado.foja})
            </a>
          </div>
        )}
        {certificadoAdjunto && !certificado && (
          <div className="relative mt-4 text-sm font-medium">
            <Button asChild>
              <a href={demo ? "#" : `/api/documentos/${certificadoAdjunto.id}`}>
                <Download /> Descargar el certificado
              </a>
            </Button>
          </div>
        )}
        {resolucion && (
          <div className="relative mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
            <a href={`#foja-${resolucion.foja}`} className="inline-flex items-center gap-2 text-primary hover:underline">
              <Stamp className="size-4" /> Ver la resolución (foja {resolucion.foja})
            </a>
            <Link href={`${base}/mi-legajo`} className="inline-flex items-center gap-2 text-primary hover:underline">
              <FolderLock className="size-4" /> Ya está en tu legajo
            </Link>
          </div>
        )}
        {e.estado === "observado" && (
          <div className="relative">
            <Subsanar expedienteId={e.id} observados={observados} demo={demo} />
          </div>
        )}
      </section>

      <VinculoRecurso
        origen={datos.reconsideracion.origen}
        plazo={datos.reconsideracion.plazo}
        rutaExpediente="mis-tramites"
        base={base}
        resultadoRecurso={e.origen_id && ["resuelto", "archivado"].includes(e.estado) ? e.resultado : null}
      />
      {datos.reconsideracion.plazo && <PedirReconsideracion expedienteId={e.id} plazo={datos.reconsideracion.plazo} base={base} demo={demo} />}

      <NovedadHaberes novedades={datos.novedades} para="agente" />

      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <h2 className="mb-5 text-sm font-medium text-muted-foreground">Recorrido del trámite</h2>
        <Circuito pasos={pasos} pasoActual={e.paso_actual} estado={e.estado} />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="rounded-2xl border bg-card p-5 sm:p-6">
          <h2 className="mb-5 font-medium">Novedades del expediente</h2>
          <LineaFojas fojas={fojas} firmantes={nombres} base={base} demo={demo} />
        </section>

        <div className="space-y-6">
          <Link
            href={`${base}/migue?expediente=${e.id}`}
            className="group flex items-center gap-3 rounded-2xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
          >
            <AvatarMigue tamano="sm" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">¿Dudas sobre este trámite?</span>
              <span className="block text-xs text-muted-foreground">Preguntale a Migue qué sigue o qué te falta</span>
            </span>
            <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="mb-3 text-sm font-medium">Documentación</h2>
            <FormaPresentacion forma={forma} recibido={enPersonaRecibida} para="agente" className="mb-3" />
            <ListaDocumentos documentos={documentos} etiquetas={etiquetas} demo={demo} />
            {activo && e.estado !== "observado" && <AdjuntarDocumentacion expedienteId={e.id} requisitos={requisitos} demo={demo} />}
          </section>
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="mb-3 text-sm font-medium">Lo que cargaste</h2>
            <dl className="space-y-2.5 text-sm">
              {campos.map((c) => (
                <div key={c.clave}>
                  <dt className="text-xs text-muted-foreground">{c.etiqueta}</dt>
                  <dd>{c.tipo === "recorrido" ? <VerRecorrido resumen={valores[c.clave] ?? ""} geo={valores[`${c.clave}_geo`]} /> : valores[c.clave] || "—"}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  )
}
