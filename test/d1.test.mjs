import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { Effect, perform } from "@plylang/effect"
import { fork } from "@plylang/task/Core"
import { strAt, numAt } from "@plylang/kit/Http/Json"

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
  queryAs,
  queryRowsAs,
  queryCount,
  execParams,
  execBatchParams,
} from "../dist/D1.js"

function mockD1() {
  const calls = []
  let firstResult = null
  let allResults = []
  let runChanges = 1

  const db = {
    prepare(sql) {
      return {
        bind(...params) {
          const entry = { sql, params }
          return {
            async first() {
              calls.push({ kind: "first", ...entry })
              return firstResult
            },
            async all() {
              calls.push({ kind: "all", ...entry })
              return { results: allResults }
            },
            async run() {
              calls.push({ kind: "run", ...entry })
              return { meta: { changes: runChanges } }
            },
            _entry: entry,
          }
        },
      }
    },
    async batch(stmts) {
      calls.push({ kind: "batch", stmts: stmts.map((s) => s._entry) })
      return stmts.map(() => ({ success: true }))
    },
  }

  return {
    env: { DB: db },
    calls,
    setFirst(row) { firstResult = row },
    setAll(rows) { allResults = rows },
    setChanges(n) { runChanges = n },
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

    mock.setFirst(null)
    const fallback = await wait(queryAs(mock.env, "SELECT n FROM t", p0(), (row) => numAt(row, "n")))
    assert.equal(fallback.$$tag, "Right")
    assert.equal(fallback.value, 0)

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

  it("returns Left when DB binding is missing", async () => {
    const res = await wait(queryOne({}, "SELECT 1", p0()))
    assert.equal(res.$$tag, "Left")
    assert.match(res.value, /not configured/)
  })
})
