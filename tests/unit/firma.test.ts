// Resultado de firmar_actuacion. Al rechazar una firma (clave, trazo o copia) la función devuelve null, pero PostgREST
// entrega una fila de `actuaciones` con todas las columnas en null: no se puede tomar como firmada (caso del 04/12/2026).
import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { seFirmo } from "@/lib/firma"

describe("seFirmo", () => {
  it("la fila con el id es una firma hecha", () => {
    assert.equal(seFirmo({ id: "dd420c95-6953-4ad1-b34f-e0e0050039ea", foja: 10 }), true)
  })

  it("la fila con todo en null, como entrega PostgREST un rechazo, no es una firma", () => {
    assert.equal(seFirmo({ id: null, foja: null, hash: null, tipo: null, estado: null }), false)
  })

  it("null o nada tampoco", () => {
    assert.equal(seFirmo(null), false)
    assert.equal(seFirmo(undefined), false)
  })

  it("las acciones que firman miran el id y no el objeto", () => {
    const acciones = readFileSync(join(process.cwd(), "src/app/(interno)/expedientes/[id]/acciones.ts"), "utf8")
    const llamadas = acciones.match(/rpc\("firmar_actuacion"/g) ?? []
    const controles = acciones.match(/seFirmo\(act\)/g) ?? []
    assert.ok(llamadas.length > 0)
    assert.equal(controles.length, llamadas.length)
    assert.doesNotMatch(acciones, /!act\)/)
  })
})
