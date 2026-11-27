// Arma la tanda de SQL con todo lo pendiente en Supabase (decisión del 17/11/2026: la base se aplica por tandas).
// Uso: npm run tanda -- <primera migración pendiente | catalogo> [seeds...]
//   npm run tanda -- 001900 03_usuarios_prueba 03b_clave_prueba
//   npm run tanda -- catalogo        (una tanda sin migraciones: solo el catálogo)
// En este orden: las migraciones desde esa, `commit;` (un valor nuevo de un enum no se puede usar en la misma
// transacción), el catálogo, los seeds pedidos, la limpieza de los retornos de carro que deja el SQL Editor de Windows
// y, al final, la comprobación de la huella (lo único que muestra el Editor).
// Sale en partes de hasta 90 KB cortadas entre sentencias (scripts/lib/tanda.ts): supabase/tanda.sql si entra en una,
// o supabase/tanda-1.sql, tanda-2.sql... (git las ignora), que se corren en orden. Todo es idempotente: si una parte
// falla, se corrige y se vuelve a correr desde esa.
// Nunca incluye 02_demo_local ni 02b_firma_demo: son solo locales.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { CONSULTA_HUELLA, huellaCatalogo } from "./lib/huella"
import { agruparEnPartes, partirPorCortes, TAMANO_PARTE } from "./lib/tanda"

const [desde, ...seeds] = process.argv.slice(2)
const soloCatalogo = desde === "catalogo"
if (!desde || (!soloCatalogo && !/^\d{6}$/.test(desde))) {
  console.error('Indicá la primera migración pendiente (6 dígitos, por ejemplo 001900) o "catalogo" y, si hacen falta, los seeds.')
  process.exit(1)
}

const raiz = process.cwd()
const carpetaMigraciones = join(raiz, "supabase", "migrations")
const migraciones = soloCatalogo
  ? []
  : readdirSync(carpetaMigraciones)
      .filter((f) => f.endsWith(".sql") && f.slice(8, 14) >= desde)
      .sort()
if (!soloCatalogo && migraciones.length === 0) {
  console.error(`No hay migraciones desde la ${desde}.`)
  process.exit(1)
}

const SOLO_LOCALES = ["02_demo_local", "02b_firma_demo"]
const archivosSeed = seeds.map((s) => {
  const nombre = s.replace(/\.sql$/, "")
  if (SOLO_LOCALES.includes(nombre)) {
    console.error(`${nombre} es solo local: no va a la nube.`)
    process.exit(1)
  }
  return `${nombre}.sql`
})

const leer = (...ruta: string[]) => readFileSync(join(raiz, ...ruta), "utf8").replace(/\r\n/g, "\n")
const { md5, modelos } = huellaCatalogo()
const fecha = new Date().toLocaleDateString("es-AR", { timeZone: "America/Argentina/Tucuman" })

const encabezado = (n: number, total: number) => `-- =====================================================================
-- Tanda de cambios para Supabase, armada el ${fecha} con scripts/sql-tanda.ts${total > 1 ? `: PARTE ${n} DE ${total}` : ""}.
-- ${total > 1 ? "Las partes se corren EN ORDEN, cada una completa, en una pestaña nueva del SQL Editor." : "Se corre UNA vez, completa, en el SQL Editor."}
-- Copiala desde VS Code o el Bloc de notas: si el archivo llega cortado, Postgres lo rechaza entero.
-- Migraciones: ${migraciones.length ? migraciones.join(", ") : "ninguna"}
-- Catálogo: 01_catalogo.sql (huella esperada ${md5}, ${modelos} modelos)
-- Seeds: ${archivosSeed.length ? archivosSeed.join(", ") : "ninguno"}
-- ${n === total ? 'Al final, "coincide" tiene que dar true.' : `Al terminar muestra «Parte ${n} de ${total} aplicada»; después va tanda-${n + 1}.sql.`}
-- =====================================================================`

// Bloques de sentencias completas, en orden: la tanda corta solo entre ellos.
const bloques = [
  ...migraciones.map((m) => `-- ---------- Migración ${m}\n${leer("supabase", "migrations", m)}`),
  ...(migraciones.length ? [`-- Las migraciones quedan guardadas antes de seguir (valores nuevos de enum).\ncommit;`] : []),
  ...partirPorCortes(leer("supabase", "seeds", "01_catalogo.sql")).map((b, i) => (i === 0 ? `-- ---------- Catálogo\n${b}` : b)),
  ...archivosSeed.map((s) => `-- ---------- Seed ${s}\n${leer("supabase", "seeds", s)}`),
  `-- ---------- Limpieza de los retornos de carro que deja el SQL Editor al pegar desde Windows
update public.plantillas
   set cuerpo = replace(cuerpo, chr(13), ''), instrucciones_ia = replace(instrucciones_ia, chr(13), '')
 where cuerpo like '%' || chr(13) || '%' or instrucciones_ia like '%' || chr(13) || '%';`,
  `-- ---------- Comprobación (lo que muestra el Editor al terminar)
select (${CONSULTA_HUELLA}) = '${md5}' as coincide,
       (${CONSULTA_HUELLA}) as huella,
       (select count(*) from public.plantillas) as modelos;`,
]

const grupos = agruparEnPartes(bloques)
const total = grupos.length
const carpeta = join(raiz, "supabase")
// Las tandas anteriores se borran para que no se mezclen partes viejas con las nuevas.
for (const f of readdirSync(carpeta)) if (/^tanda(-\d+)?\.sql$/.test(f)) rmSync(join(carpeta, f))
const destinos = grupos.map((grupo, i) => {
  const n = i + 1
  const cierre = n < total ? [`select 'Parte ${n} de ${total} aplicada: seguí con tanda-${n + 1}.sql' as listo;`] : []
  const destino = join(carpeta, total > 1 ? `tanda-${n}.sql` : "tanda.sql")
  writeFileSync(destino, [encabezado(n, total), ...grupo, ...cierre].join("\n\n") + "\n", "utf8")
  return destino
})

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const kb = (f: string) => `${Math.round(readFileSync(f).length / 1024)} KB`
console.log(`Tanda armada: ${plural(migraciones.length, "migración", "migraciones")}, catálogo y ${plural(archivosSeed.length, "seed", "seeds")}, en ${plural(total, "parte", "partes")}:`)
for (const d of destinos) console.log(`  ${d} (${kb(d)})`)
const grandes = bloques.filter((b) => Buffer.byteLength(b, "utf8") > TAMANO_PARTE).length
if (grandes) console.log(`Ojo: ${plural(grandes, "sentencia supera", "sentencias superan")} los ${TAMANO_PARTE / 1000} KB y va sola en su parte.`)
console.log(`Huella esperada: ${md5} (${modelos} modelos)`)
