import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database, Enum } from "@/lib/database.types"
import { formaDocumentacion, recibidoEnPersona } from "@/lib/documentacion"
import { fechaCorta, leerDatos, leerFormulario, leerRequisitos, nombreCompleto, rectificaA, reemplazados, TIPOS_ACTUACION, valoresDelTramite } from "@/lib/dominio"
import { escaparDatos } from "@/lib/ia/cliente"
import { esSexo, SEXO_ETIQUETA } from "@/lib/sexo"

type Cliente = SupabaseClient<Database>

/**
 * Reúne todo lo que la IA necesita saber de un expediente.
 * Usa el cliente del usuario: si no puede ver el expediente, la IA tampoco.
 */
export async function contextoExpediente(supabase: Cliente, expedienteId: string, tipoDocumento: Enum<"tipo_actuacion">) {
  const { data: exp } = await supabase
    .from("expedientes")
    .select("*, tipo:tipos_tramite!expedientes_tipo_tramite_id_fkey(*)")
    .eq("id", expedienteId)
    .single()
  if (!exp || !exp.tipo) return null

  const [{ data: actuaciones }, { data: documentos }, { data: plantillas }, { data: personas }, { data: pasos }] = await Promise.all([
    supabase
      .from("actuaciones")
      .select("id, foja, tipo, titulo, contenido, firmada_at, estado, datos")
      .eq("expediente_id", expedienteId)
      .eq("estado", "firmada")
      .order("foja"),
    supabase.from("documentos").select("id, nombre_archivo, requisito_clave, created_at, reemplaza_id").eq("expediente_id", expedienteId),
    supabase
      .from("plantillas")
      .select("nombre, cuerpo, instrucciones_ia")
      .eq("tipo_tramite_id", exp.tipo_tramite_id)
      .eq("tipo_documento", tipoDocumento)
      .eq("activa", true)
      .order("version", { ascending: false })
      .limit(1),
    supabase.rpc("perfiles_basicos", { p_ids: [exp.iniciador_id] }),
    supabase.from("pasos_circuito").select("orden, controles").eq("tipo_tramite_id", exp.tipo_tramite_id),
  ])

  // El personal interno puede leer legajo y repartición; si no, quedan como [COMPLETAR]. El sexo (de Civitas) es para
  // concordar el género; sin el dato, el texto queda con "el/la agente". La fecha de ingreso y la situación de revista
  // salen de la ficha («Datos de Civitas»): los dictámenes citan la fecha de alta (prueba funcional N.º 1, 14/12/2026).
  const { data: iniciador } = await supabase
    .from("perfiles")
    .select("nombre, apellido, legajo, reparticion, categoria, dependencia, sexo, fecha_ingreso, situacion_revista")
    .eq("id", exp.iniciador_id)
    .maybeSingle()

  const campos = leerFormulario(exp.tipo.formulario)
  // El tipo de título sale del trámite: los expedientes anteriores al desplegable (17/12/2026) no lo traen en los datos.
  const datos = { ...valoresDelTramite(campos, exp.tipo.codigo), ...leerDatos(exp.datos) }
  const plantilla = plantillas?.[0] ?? null

  const lineasDatos = campos.map((c) => `- ${escaparDatos(c.etiqueta)}: ${escaparDatos(datos[c.clave]) || "(sin dato)"}`)
  // Lo reemplazado (el documento observado que el agente volvió a subir) se marca: vale el nuevo (migración 002400).
  const viejos = reemplazados(documentos ?? [])
  const lineasDocs = (documentos ?? []).map(
    (d) =>
      `- ${escaparDatos(d.requisito_clave ?? "adjunto")}: ${escaparDatos(d.nombre_archivo)} (${fechaCorta(d.created_at)})${viejos.has(d.id) ? " [REEMPLAZADO: no vale, usá el que lo reemplaza]" : ""}`,
  )
  // Lo que el agente lleva en persona o reemplazó por otros documentos (sugerencias 4.2 y 4.3): el modelo cita lo que hay.
  const forma = formaDocumentacion(leerRequisitos(exp.tipo.requisitos), exp.datos)
  const recibido = recibidoEnPersona(pasos ?? [], exp.controles_hechos)
  const lineasForma = forma
    ? [
        ...forma.presencial.map(
          (n) =>
            `- ${escaparDatos(n)}: el/la agente la presenta en persona (copia autenticada por el Registro Civil); ${recibido ? `la oficina la recibió el ${fechaCorta(recibido)} y dejó constancia en el pase` : "la oficina todavía no la recibió [REVISAR]"}`,
        ),
        ...forma.alternativa.map((a) => `- ${escaparDatos(a.nombre)}: no la presentó; en su lugar adjuntó ${escaparDatos(a.enSuLugar.join(" y "))}`),
      ]
    : []
  // Lo rectificado después de una devolución (sugerencia 2 del 29/12): vale la foja nueva; la anterior queda marcada.
  const rectificadas = new Map<string, number | null>()
  for (const a of actuaciones ?? []) {
    const anterior = rectificaA(a.datos)
    if (anterior) rectificadas.set(anterior, a.foja)
  }
  const fojas = (actuaciones ?? []).map(
    (a) =>
      `<foja n="${a.foja}" tipo="${TIPOS_ACTUACION[a.tipo]}" fecha="${a.firmada_at ? fechaCorta(a.firmada_at) : ""}"${rectificadas.has(a.id) ? ` rectificada_por="${rectificadas.get(a.id) ?? ""}"` : ""}>\n${rectificadas.has(a.id) ? "[RECTIFICADA: no vale, usá la foja que la rectifica]\n" : ""}${escaparDatos(a.titulo)}\n${escaparDatos(a.contenido)}\n</foja>`,
  )

  // Recurso de reconsideración: la IA necesita lo que se recurre (los datos, el dictamen y la resolución del original).
  const recurrido = exp.origen_id ? await expedienteRecurrido(supabase, exp.origen_id) : null

  const persona = iniciador ?? personas?.[0] ?? null
  const textoExpediente = [
    `<expediente numero="${exp.numero}" tipo="${escaparDatos(exp.tipo.nombre)}" reservado="${exp.reservado ? "sí" : "no"}" iniciado="${fechaCorta(exp.created_at)}">`,
    `<agente>${escaparDatos(nombreCompleto(persona))}; legajo: ${iniciador?.legajo ?? "[COMPLETAR]"}; categoría: ${escaparDatos(iniciador?.categoria) || "[COMPLETAR]"}; dependiente de: ${escaparDatos(iniciador?.dependencia) || "[COMPLETAR]"}; con prestación de servicios en: ${escaparDatos(iniciador?.reparticion) || "[COMPLETAR]"}; sexo según Civitas: ${esSexo(iniciador?.sexo) ? SEXO_ETIQUETA[iniciador.sexo].toLowerCase() : "sin dato"}; fecha de ingreso (alta) según Civitas: ${iniciador?.fecha_ingreso ? fechaCorta(`${iniciador.fecha_ingreso}T12:00:00`) : "[COMPLETAR]"}; situación de revista según Civitas: ${escaparDatos(iniciador?.situacion_revista) || "[COMPLETAR]"}</agente>`,
    `<asunto>${escaparDatos(exp.asunto)}</asunto>`,
    `<datos_formulario>\n${lineasDatos.join("\n")}\n</datos_formulario>`,
    `<documentacion>\n${[...lineasDocs, ...lineasForma].join("\n") || "(sin documentos adjuntos)"}\n</documentacion>`,
    `<actuaciones>\n${fojas.join("\n")}\n</actuaciones>`,
    ...(recurrido ? [recurrido] : []),
    `</expediente>`,
  ].join("\n")

  return { expediente: exp, tipo: exp.tipo, plantilla, textoExpediente }
}

/** El expediente cuya resolución se recurre: sus datos, su dictamen y su resolución firmados. */
async function expedienteRecurrido(supabase: Cliente, origenId: string) {
  const { data: origen } = await supabase
    .from("expedientes")
    .select("numero, asunto, datos, created_at, tipo:tipos_tramite!expedientes_tipo_tramite_id_fkey(nombre, formulario)")
    .eq("id", origenId)
    .maybeSingle()
  if (!origen || !origen.tipo) return null
  const { data: fojas } = await supabase
    .from("actuaciones")
    .select("foja, tipo, titulo, contenido, firmada_at")
    .eq("expediente_id", origenId)
    .eq("estado", "firmada")
    .in("tipo", ["dictamen", "resolucion", "informe"])
    .order("foja")
  const datos = leerDatos(origen.datos)
  const lineas = leerFormulario(origen.tipo.formulario).map((c) => `- ${escaparDatos(c.etiqueta)}: ${escaparDatos(datos[c.clave]) || "(sin dato)"}`)
  return [
    `<expediente_recurrido numero="${origen.numero}" tipo="${escaparDatos(origen.tipo.nombre)}" iniciado="${fechaCorta(origen.created_at)}">`,
    `<asunto>${escaparDatos(origen.asunto)}</asunto>`,
    `<datos_formulario>\n${lineas.join("\n")}\n</datos_formulario>`,
    ...(fojas ?? []).map(
      (a) =>
        `<foja n="${a.foja}" tipo="${TIPOS_ACTUACION[a.tipo]}" fecha="${a.firmada_at ? fechaCorta(a.firmada_at) : ""}">\n${escaparDatos(a.titulo)}\n${escaparDatos(a.contenido)}\n</foja>`,
    ),
    `</expediente_recurrido>`,
  ].join("\n")
}
