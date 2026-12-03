// Genera supabase/seeds/01_catalogo.sql a partir de src/lib/semilla/catalogo.ts.
// Uso: npm run catalogo
// El SQL es idempotente: se puede volver a aplicar en un proyecto que ya tiene el catálogo.
import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { AREAS_RETIRADAS, AREAS_SEMILLA, CATALOGO_SEMILLA, CODIGOS_RETIRADOS } from "../src/lib/semilla/catalogo"
import { CORTE } from "./lib/tanda"

const txt = (s: string | null | undefined) => (s == null ? "null" : `'${s.replace(/'/g, "''")}'`)
const num = (n: number | null | undefined) => (n == null ? "null" : String(n))
const arr = (a: string[] | undefined) => (a && a.length > 0 ? `array[${a.map(txt).join(", ")}]::text[]` : "'{}'::text[]")
const json = (v: unknown) => `${txt(JSON.stringify(v))}::jsonb`
const lista = (a: string[]) => a.map(txt).join(", ")

// Antes de generar: cada paso apunta a un área existente.
const codigosArea = new Set(AREAS_SEMILLA.map((a) => a.codigo))
for (const t of CATALOGO_SEMILLA) {
  for (const p of t.pasos) if (!codigosArea.has(p.area)) throw new Error(`${t.codigo}: área inexistente ${p.area}`)
  // "presentacion" manda al legajo la presentación del agente (migración 001600); lo demás son requisitos.
  const claves = new Set([...t.requisitos.map((r) => r.clave), "presentacion"])
  for (const c of t.documentacion_final) if (!claves.has(c)) throw new Error(`${t.codigo}: documentación final sin requisito ${c}`)
  for (const a of t.altas_adicionales ?? [])
    if (!CATALOGO_SEMILLA.some((r) => r.codigo === a && !r.es_recurso)) throw new Error(`${t.codigo}: el alta adicional ${a} no es un trámite del catálogo`)
  // La emisión automática (migración 001900) completa el modelo de certificado del trámite.
  if (t.emision_automatica && !t.plantillas.some((pl) => pl.tipo === "certificado")) throw new Error(`${t.codigo}: emisión automática sin modelo de certificado`)
  if (t.reconsideracion && !CATALOGO_SEMILLA.some((r) => r.codigo === t.reconsideracion && r.es_recurso))
    throw new Error(`${t.codigo}: el recurso de reconsideración ${t.reconsideracion} no es un trámite de recurso del catálogo`)
}

const codigos = CATALOGO_SEMILLA.map((t) => t.codigo)
const partes: string[] = []

partes.push(`-- =====================================================================
-- Catálogo de Capital Humano: áreas, trámites, circuitos y modelos.
-- GENERADO por scripts/generar-catalogo.ts desde src/lib/semilla/catalogo.ts
-- (npm run catalogo). No editar a mano.
--
-- Relevamiento de Capital Humano del 16/11/2026 (circuito FINAL DIGITAL).
-- La licencia por examen sigue provisoria.
-- Idempotente: se puede aplicar sobre un proyecto que ya tiene catálogo.
-- No crea usuarios.
-- =====================================================================`)

partes.push(`-- Áreas
insert into public.areas (codigo, nombre, descripcion) values
${AREAS_SEMILLA.map((a) => `  (${txt(a.codigo)}, ${txt(a.nombre)}, ${txt(a.descripcion)})`).join(",\n")}
on conflict (codigo) do update set nombre = excluded.nombre, descripcion = excluded.descripcion;

-- Áreas ajenas a Capital Humano: se borran si no tienen circuitos, expedientes ni fojas (las membresías caen en cascada)
delete from public.areas a
 where a.codigo in (${lista(AREAS_RETIRADAS)})
   and not exists (select 1 from public.pasos_circuito p where p.area_id = a.id)
   and not exists (select 1 from public.expedientes e where e.area_actual_id = a.id)
   and not exists (select 1 from public.movimientos m where m.desde_area_id = a.id or m.hacia_area_id = a.id)
   and not exists (select 1 from public.actuaciones x where x.area_id = a.id);`)

partes.push(`-- Trámites retirados: se desactivan y, si no tienen expedientes, se borran (con sus pasos y modelos)
update public.tipos_tramite set activo = false where codigo in (${lista(CODIGOS_RETIRADOS)});
delete from public.tipos_tramite t
 where t.codigo in (${lista(CODIGOS_RETIRADOS)})
   and not exists (select 1 from public.expedientes e where e.tipo_tramite_id = t.id);`)

partes.push(`-- Tipos de trámite
insert into public.tipos_tramite
  (codigo, nombre, descripcion, categoria, icono, normativa, requisitos, formulario, plazo_dias, linea_base_dias,
   prioridad_base, reservado, activo, codigo_relevamiento, oficina, pasos_actuales, documentacion_final, es_recurso, reconsideracion, altas_adicionales, emision_automatica, solo_sexo, emision_adjunto)
values
${CATALOGO_SEMILLA.map(
  (t) =>
    `(\n  ${txt(t.codigo)}, ${txt(t.nombre)},\n  ${txt(t.descripcion)},\n  ${txt(t.categoria)}, ${txt(t.icono)},\n  ${txt(t.normativa)},\n  ${json(t.requisitos)},\n  ${json(t.formulario)},\n  ${num(t.plazo_dias)}, ${num(t.linea_base_dias)}, ${txt(t.prioridad_base)}, ${t.reservado}, true,\n  ${txt(t.relevamiento)}, ${txt(t.oficina)}, ${num(t.pasos_actuales)}, ${arr(t.documentacion_final)},\n  ${t.es_recurso ?? false}, ${txt(t.reconsideracion)}, ${arr(t.altas_adicionales)}, ${t.emision_automatica ?? false}, ${txt(t.solo_sexo)}, ${txt(t.emision_adjunto)}\n)`,
).join(",\n")}
on conflict (codigo) do update set
  nombre = excluded.nombre, descripcion = excluded.descripcion, categoria = excluded.categoria, icono = excluded.icono,
  normativa = excluded.normativa, requisitos = excluded.requisitos, formulario = excluded.formulario,
  plazo_dias = excluded.plazo_dias, linea_base_dias = excluded.linea_base_dias, prioridad_base = excluded.prioridad_base,
  reservado = excluded.reservado, activo = true, codigo_relevamiento = excluded.codigo_relevamiento,
  oficina = excluded.oficina, pasos_actuales = excluded.pasos_actuales, documentacion_final = excluded.documentacion_final,
  es_recurso = excluded.es_recurso, reconsideracion = excluded.reconsideracion,
  altas_adicionales = excluded.altas_adicionales, emision_automatica = excluded.emision_automatica,
  solo_sexo = excluded.solo_sexo, emision_adjunto = excluded.emision_adjunto;`)

partes.push(`-- Circuitos (se reemplazan completos)
delete from public.pasos_circuito where tipo_tramite_id in (select id from public.tipos_tramite where codigo in (${lista(codigos)}));
insert into public.pasos_circuito
  (tipo_tramite_id, orden, nombre, area_id, accion, plazo_horas, instrucciones, controles, revisa, genera, permite_subsanacion, destino_final)
select t.id, p.orden, p.nombre, a.id, p.accion::public.accion_paso, p.plazo_horas, p.instrucciones, p.controles, p.revisa, p.genera, p.permite_subsanacion, p.destino_final
from (values
${CATALOGO_SEMILLA.flatMap((t) =>
  t.pasos.map(
    (p, i) =>
      `  (${txt(t.codigo)}, ${i + 1}, ${txt(p.nombre)}, ${txt(p.area)}, ${txt(p.accion)}, ${p.plazo_horas}, ${txt(p.instrucciones)},\n   ${arr(p.controles)},\n   ${arr(p.revisa)},\n   ${arr(p.genera)}, ${p.permite_subsanacion ?? true}, ${txt(p.destino_final)})`,
  ),
).join(",\n")}
) as p(codigo, orden, nombre, area, accion, plazo_horas, instrucciones, controles, revisa, genera, permite_subsanacion, destino_final)
join public.tipos_tramite t on t.codigo = p.codigo
join public.areas a on a.codigo = p.area;`)

const plantillas = CATALOGO_SEMILLA.flatMap((t) => t.plantillas.map((pl) => ({ codigo: t.codigo, ...pl })))
partes.push(`-- Modelos (se reemplazan completos)
delete from public.plantillas where tipo_tramite_id in (select id from public.tipos_tramite where codigo in (${lista(codigos)}));`)

// Los modelos se insertan en varias sentencias de hasta ~40 KB, para que la tanda pueda cortar entre ellas.
const filasModelos = plantillas.map(
  (pl) => `(\n  ${txt(pl.codigo)}, ${txt(pl.tipo)}, ${txt(pl.nombre)},\n  ${txt(pl.cuerpo)},\n  ${txt(pl.instrucciones)}\n)`,
)
const grupos: string[][] = []
for (const fila of filasModelos) {
  const ultimo = grupos.at(-1)
  if (ultimo && ultimo.reduce((n, f) => n + f.length, 0) + fila.length <= 40_000) ultimo.push(fila)
  else grupos.push([fila])
}
grupos.forEach((grupo, i) =>
  partes.push(`-- Modelos, ${i + 1} de ${grupos.length}
insert into public.plantillas (tipo_tramite_id, tipo_documento, nombre, cuerpo, instrucciones_ia)
select t.id, p.tipo::public.tipo_actuacion, p.nombre, p.cuerpo, p.instrucciones
from (values
${grupo.join(",\n")}
) as p(codigo, tipo, nombre, cuerpo, instrucciones)
join public.tipos_tramite t on t.codigo = p.codigo;`),
)

// Entre sentencias completas va la línea de corte: la tanda (scripts/sql-tanda.ts) arma sus partes cortando ahí.
const destino = join(process.cwd(), "supabase", "seeds", "01_catalogo.sql")
writeFileSync(destino, partes.join(`\n\n${CORTE}\n\n`) + "\n", "utf8")
console.log(`Catálogo generado: ${CATALOGO_SEMILLA.length} trámites, ${AREAS_SEMILLA.length} áreas, ${plantillas.length} modelos → ${destino}`)
