# @plylang/d1

Typed Cloudflare D1 SQL query, parameter binding, JsonDecoder integration, and batch helpers.
Missing rows always decode as Maybe (Nothing), and errors are typed as DbError inside Task Either.

### Types

#### `.data DbError | UniqueViolation Str | ForeignKeyViolation Str | NotNullViolation Str | DbDecodeError ( Array Str ) | DbUnavailable Str | DbFailure Str ;`

Typed D1 / SQLite database error.

#### `.data Param | PStr Str | PNum Num | PBool Bool | PNull ;`

Typed SQL bind parameter for Cloudflare D1 (SQLite). PBool binds as 1 or 0.

#### `.data Stmt .sql Str .params ( Array Param ) ;`

SQL statement paired with bound parameters for atomic D1 batch execution.

### Instances

- `Show DbError`
- `Setoid DbError`

### Words

#### `.def dbErrorMessage ( DbError -- Str ) ;`

Extracts a human-readable diagnostic message from a DbError.

#### `.def isUniqueViolation ( DbError -- Bool ) ;`

Returns true when the DbError is a UNIQUE constraint violation.

#### `.def classifyDbError ( Str -- DbError ) ;`

Classifies a raw SQLite/D1 error string into a typed DbError.

```ply
"UNIQUE constraint failed: users.name" classifyDbError isUniqueViolation  ' => true
```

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

#### `.def inPlaceholders ( Num -- Str ) ;`

Builds N comma-separated SQL `?` placeholders (e.g. `3 inPlaceholders` -> `"?, ?, ?"`).

```ply
3 inPlaceholders  ' => "?, ?, ?"
0 inPlaceholders  ' => ""
```

#### `.def stmt ( Str ( Array Param ) -- Stmt ) ;`

Constructs a Stmt from a SQL string and its parameter array.

#### `.def queryOneOn ( Bindings Str Str ( Array Param ) -- ( Task ( Either DbError ( Maybe Json ) ) ) ) ;`

Executes a query on a named D1 binding and returns the first row as Maybe Json.

#### `.def queryRowsOn ( Bindings Str Str ( Array Param ) -- ( Task ( Either DbError ( Array Json ) ) ) ) ;`

Executes a query on a named D1 binding and returns all matching rows as an array of Json objects.

#### `.def execOn ( Bindings Str Str ( Array Param ) -- ( Task ( Either DbError Num ) ) ) ;`

Executes a write statement on a named D1 binding and returns the number of affected rows.

#### `.def execBatchOn ( Bindings Str ( Array Stmt ) -- ( Task ( Either DbError Unit ) ) ) ;`

Executes a batch of statements atomically on a named D1 binding.

#### `.def queryOne ( Bindings Str ( Array Param ) -- ( Task ( Either DbError ( Maybe Json ) ) ) ) ;`

Executes a query on the default "DB" binding and returns the first row as Maybe Json.

#### `.def queryRows ( Bindings Str ( Array Param ) -- ( Task ( Either DbError ( Array Json ) ) ) ) ;`

Executes a query on the default "DB" binding and returns all matching rows.

#### `.def queryMaybeAs ( Bindings Str ( Array Param ) ( Json -- a ) -- ( Task ( Either DbError ( Maybe a ) ) ) ) ;`

Queries the default "DB" binding for at most one row and maps it with a pure function if present.

#### `.def queryMaybeDecode ( Bindings Str ( Array Param ) ( JsonDecoder a ) -- ( Task ( Either DbError ( Maybe a ) ) ) ) ;`

Queries the default "DB" binding for at most one row and decodes it with a fallible JsonDecoder.
Schema mismatches fail cleanly as Left (DbDecodeError ...).

#### `.def queryRowsAs ( Bindings Str ( Array Param ) ( Json -- a ) -- ( Task ( Either DbError ( Array a ) ) ) ) ;`

Queries the default "DB" binding for all matching rows and maps each row with a pure function.

#### `.def queryRowsDecode ( Bindings Str ( Array Param ) ( JsonDecoder a ) -- ( Task ( Either DbError ( Array a ) ) ) ) ;`

Queries the default "DB" binding for all rows and decodes each with a fallible JsonDecoder.

#### `.def queryCount ( Bindings Str ( Array Param ) -- ( Task ( Either DbError Num ) ) ) ;`

Executes a COUNT query on the default "DB" binding, reading the numeric "count" column (0 if absent).

#### `.def execParams ( Bindings Str ( Array Param ) -- ( Task ( Either DbError Num ) ) ) ;`

Executes a write statement on the default "DB" binding and returns the number of affected rows.

#### `.def execBatchParams ( Bindings ( Array Stmt ) -- ( Task ( Either DbError Unit ) ) ) ;`

Executes a batch of statements atomically on the default "DB" binding.

