# @plylang/d1

Typed Cloudflare D1 SQL query, parameter binding, and batch execution helpers.
Missing rows decode as Maybe (Nothing), and missing DB bindings fail cleanly inside Task Either.

### Types

#### `.data Param | PStr Str | PNum Num | PBool Bool | PNull ;`

Typed SQL bind parameter for Cloudflare D1 (SQLite). PBool binds as 1 or 0.

#### `.data Stmt .sql Str .params ( Array Param ) ;`

SQL statement paired with bound parameters for atomic D1 batch execution.

### Words

#### `.foreign hasDb ( Bindings Str -- Bool ) ;`

Returns true when the named Cloudflare D1 database binding is present and usable.

```ply
emptyBindings "DB" hasDb  ' => false
```

#### `.def hasDefaultDb ( Bindings -- Bool ) ;`

Returns true when the default "DB" binding is present and usable.

```ply
emptyBindings hasDefaultDb  ' => false
```

#### `.def maybeStrParam ( ( Maybe Str ) -- Param ) ;`

Converts an optional string into a SQL bind parameter (Just -> PStr, Nothing -> PNull).

#### `.def maybeNumParam ( ( Maybe Num ) -- Param ) ;`

Converts an optional number into a SQL bind parameter (Just -> PNum, Nothing -> PNull).

#### `.def paramsJson ( ( Array Param ) -- Json ) ;`

Encodes an array of SQL parameters into a JSON array for D1 binding.

```ply
"ada" PStr true PBool false PBool PNull p4 paramsJson strFromJson  ' => "[\"ada\",1,0,null]"
```

#### `.def p0 ( -- ( Array Param ) ) ;`

Builds an empty SQL parameter list.

#### `.def p1 ( Param -- ( Array Param ) ) ;`

Builds a 1-element SQL parameter list.

#### `.def p2 ( Param Param -- ( Array Param ) ) ;`

Builds a 2-element SQL parameter list.

#### `.def p3 ( Param Param Param -- ( Array Param ) ) ;`

Builds a 3-element SQL parameter list.

#### `.def p4 ( Param Param Param Param -- ( Array Param ) ) ;`

Builds a 4-element SQL parameter list.

#### `.def p5 ( Param Param Param Param Param -- ( Array Param ) ) ;`

Builds a 5-element SQL parameter list.

#### `.def stmt ( Str ( Array Param ) -- Stmt ) ;`

Constructs a Stmt from a SQL string and its parameter array.

#### `.def queryOneOn ( Bindings Str Str ( Array Param ) -- ( Task ( Either Str ( Maybe Json ) ) ) ) ;`

Executes a query on a named D1 binding and returns the first row as Maybe Json.

#### `.def queryRowsOn ( Bindings Str Str ( Array Param ) -- ( Task ( Either Str ( Array Json ) ) ) ) ;`

Executes a query on a named D1 binding and returns all matching rows as an array of Json objects.

#### `.def execOn ( Bindings Str Str ( Array Param ) -- ( Task ( Either Str Num ) ) ) ;`

Executes a write statement on a named D1 binding and returns the number of affected rows.

#### `.def execBatchOn ( Bindings Str ( Array Stmt ) -- ( Task ( Either Str Unit ) ) ) ;`

Executes a batch of statements atomically on a named D1 binding.

#### `.def queryOne ( Bindings Str ( Array Param ) -- ( Task ( Either Str ( Maybe Json ) ) ) ) ;`

Executes a query on the default "DB" binding and returns the first row as Maybe Json.

#### `.def queryRows ( Bindings Str ( Array Param ) -- ( Task ( Either Str ( Array Json ) ) ) ) ;`

Executes a query on the default "DB" binding and returns all matching rows.

#### `.def queryMaybeAs ( Bindings Str ( Array Param ) ( Json -- a ) -- ( Task ( Either Str ( Maybe a ) ) ) ) ;`

Queries the default "DB" binding for at most one row and decodes it if present.

#### `.def queryAs ( Bindings Str ( Array Param ) ( Json -- a ) -- ( Task ( Either Str a ) ) ) ;`

Queries the default "DB" binding for one row and decodes it (passing an empty object if absent).

#### `.def queryRowsAs ( Bindings Str ( Array Param ) ( Json -- a ) -- ( Task ( Either Str ( Array a ) ) ) ) ;`

Queries the default "DB" binding for all matching rows and decodes each row.

#### `.def queryCount ( Bindings Str ( Array Param ) -- ( Task ( Either Str Num ) ) ) ;`

Executes a COUNT query on the default "DB" binding, reading the numeric "count" column.

#### `.def execParams ( Bindings Str ( Array Param ) -- ( Task ( Either Str Num ) ) ) ;`

Executes a write statement on the default "DB" binding and returns the number of affected rows.

#### `.def execBatchParams ( Bindings ( Array Stmt ) -- ( Task ( Either Str Unit ) ) ) ;`

Executes a batch of statements atomically on the default "DB" binding.

