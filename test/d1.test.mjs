import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { Effect, perform } from "@plylang/effect"
import { fork } from "@plylang/task/Core"
import { strAt } from "@plylang/kit/Http/Json"
import { jField, jStr } from "@plylang/kit/Http/Json/Decode"

function wait(task) {
  return new Promise((resolve) => {
    perform(fork(task, (value) => Effect(() => { resolve(value) })))
  })
}

import {
  hasDb,
  hasDefaultDb,
  PStr,
  PNum,
  PBool,
  PNull,
  p0,
  p1,
  p2,
  stmt,
  queryOne,
  queryMaybeAs,
  queryMaybeDecode,
  queryRowsAs,
  queryRowsDecode,
  queryCount,
  execParams,
  execBatchParams,
  isUniqueViolation,
  dbErrorMessage,
} from "../dist/D1.js"

function mockD1() {
  const calls = []
  let firstResult = null
  let allResults = []
  let runChanges = 1
  let nextError = null

  const db = {
    prepare(sql) {
      return {
        bind(...params) {
          const entry = { sql, params }
          return {
            async first() {
              calls.push({ kind: "first", ...entry })
              if (nextError) { const e = nextError; nextError = null; throw e }
              return firstResult
            },
            async all() {
              calls.push({ kind: "all", ...entry })
              if (nextError) { const e = nextError; nextError = null; throw e }
              return { results: allResults }
            },
            async run() {
              calls.push({ kind: "run", ...entry })
              if (nextError) { const e = nextError; nextError = null; throw e }
              return { meta: { changes: runChanges } }
            },
            _entry: entry,
          }
        },
      }
    },
    async batch(stmts) {
      calls.push({ kind: "batch", stmts: stmts.map((s) => s._entry) })
      if (nextError) { const e = nextError; nextError = null; throw e }
      return stmts.map(() => ({ success: true }))
    },
  }

  return {
    env: { DB: db },
    calls,
    setFirst(row) { firstResult = row },
    setAll(rows) { allResults = rows },
    setChanges(n) { runChanges = n },
    failNext(err) { nextError = err },
  }
}

describe("@plylang/d1", () => {
  it("detects configured and missing DB bindings", () => {
    const mock = mockD1()
    assert.equal(hasDefaultDb(mock.env), true)
    assert.equal(hasDb(mock.env, "DB"), true)
    assert.equal(hasDb(mock.env, "OTHER"), false)
    assert.equal(hasDefaultDb({}), false)
  })

  it("returns Nothing for missing rows and Just for found rows in queryOne and queryMaybeAs", async () => {
    const mock = mockD1()
    mock.setFirst(null)
    const missing = await wait(queryOne(mock.env, "SELECT * FROM users WHERE id = ?", p1(PStr("u1"))))
    assert.equal(missing.$$tag, "Right")
    assert.equal(missing.value.$$tag, "Nothing")

    mock.setFirst({ id: "u1", name: "Ada" })
    const found = await wait(
      queryMaybeAs(mock.env, "SELECT * FROM users WHERE id = ?", p1(PStr("u1")), (row) => strAt(row, "name")),
    )
    assert.equal(found.$$tag, "Right")
    assert.equal(found.value.$$tag, "Just")
    assert.equal(found.value.value, "Ada")
    assert.deepEqual(mock.calls.at(-1).params, ["u1"])
  })

  it("decodes rows with JsonDecoder and surfaces DbDecodeError on bad schema", async () => {
    const mock = mockD1()
    const nameDec = jField("name", jStr())

    mock.setFirst({ name: "Ada" })
    const ok = await wait(queryMaybeDecode(mock.env, "SELECT name FROM u", p0(), nameDec))
    assert.deepEqual(ok, { $$tag: "Right", value: { $$tag: "Just", value: "Ada" } })

    mock.setFirst({ name: 123 })
    const bad = await wait(queryMaybeDecode(mock.env, "SELECT name FROM u", p0(), nameDec))
    assert.equal(bad.$$tag, "Left")
    assert.equal(bad.value.$$tag, "DbDecodeError")

    mock.setAll([{ name: "a" }, { name: "b" }])
    const rows = await wait(queryRowsDecode(mock.env, "SELECT name FROM u", p0(), nameDec))
    assert.deepEqual(rows, { $$tag: "Right", value: ["a", "b"] })
  })

  it("decodes rows, counts, writes, and batches", async () => {
    const mock = mockD1()
    mock.setAll([{ name: "a" }, { name: "b" }])
    const rows = await wait(queryRowsAs(mock.env, "SELECT name FROM t", p0(), (row) => strAt(row, "name")))
    assert.equal(rows.$$tag, "Right")
    assert.deepEqual(rows.value, ["a", "b"])

    mock.setFirst({ count: 7 })
    const cnt = await wait(queryCount(mock.env, "SELECT COUNT(*) AS count FROM t", p0()))
    assert.equal(cnt.$$tag, "Right")
    assert.equal(cnt.value, 7)

    mock.setChanges(3)
    const changed = await wait(execParams(mock.env, "UPDATE t SET active = ? WHERE id = ?", p2(PBool(true), PNum(42))))
    assert.equal(changed.$$tag, "Right")
    assert.equal(changed.value, 3)
    assert.deepEqual(mock.calls.at(-1).params, [1, 42])

    const batched = await wait(
      execBatchParams(mock.env, [
        stmt("INSERT INTO a VALUES (?)", p1(PStr("x"))),
        stmt("INSERT INTO b VALUES (?)", p1(PNull)),
      ]),
    )
    assert.equal(batched.$$tag, "Right")
    assert.equal(mock.calls.at(-1).kind, "batch")
    assert.deepEqual(mock.calls.at(-1).stmts, [
      { sql: "INSERT INTO a VALUES (?)", params: ["x"] },
      { sql: "INSERT INTO b VALUES (?)", params: [null] },
    ])
  })

  it("classifies missing DB binding as DbUnavailable and UNIQUE failure as UniqueViolation", async () => {
    const missing = await wait(queryOne({}, "SELECT 1", p0()))
    assert.equal(missing.$$tag, "Left")
    assert.equal(missing.value.$$tag, "DbUnavailable")
    assert.match(dbErrorMessage(missing.value), /not configured/)

    const mock = mockD1()
    mock.failNext(new Error("D1_ERROR: UNIQUE constraint failed: users.name"))
    const dup = await wait(execParams(mock.env, "INSERT INTO users(name) VALUES (?)", p1(PStr("ada"))))
    assert.equal(dup.$$tag, "Left")
    assert.equal(dup.value.$$tag, "UniqueViolation")
    assert.equal(isUniqueViolation(dup.value), true)
  })
})
