function need(bindings, name) {
  const db = bindings && bindings[name]
  if (db == null || typeof db.prepare !== "function") {
    throw new Error(`D1 binding "${name}" is not configured.`)
  }
  return db
}

function list(params) {
  return Array.isArray(params) ? params : []
}

export function hasDb(bindings, name) {
  const db = bindings && bindings[name]
  return db != null && typeof db.prepare === "function"
}

export function oneOn(bindings, name, sql, params) {
  return need(bindings, name).prepare(sql).bind(...list(params)).first().then((row) => row ?? null)
}

export function rowsOn(bindings, name, sql, params) {
  return need(bindings, name).prepare(sql).bind(...list(params)).all().then((got) => got?.results ?? [])
}

export function runOn(bindings, name, sql, params) {
  return need(bindings, name).prepare(sql).bind(...list(params)).run().then((result) => ({
    changes: result?.meta?.changes ?? 0,
  }))
}

export function batchOn(bindings, name, groups) {
  const db = need(bindings, name)
  const statements = (Array.isArray(groups) ? groups : []).map((group) => {
    const sql = group && group.sql ? String(group.sql) : ""
    const params = group && Array.isArray(group.params) ? group.params : []
    return db.prepare(sql).bind(...params)
  })
  if (statements.length === 0) return Promise.resolve([])
  return db.batch(statements)
}
