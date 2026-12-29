import parse from './query.js';

// The parser reads SQL's lexical structure, so `$name` is only a parameter in
// code: not in comments, strings, quoted identifiers or dollar-quoted strings.
// See https://github.com/adelsz/pgtyped/issues/648.

const parsed = (query: string) => {
  const { query: ast, events } = parse(query);
  return {
    text: ast.text,
    params: ast.params.map((p) => p.name),
    errors: events.map((e) => e.message.text),
  };
};

describe('comments', () => {
  test('a parameter in a line comment is not a parameter', () => {
    expect(
      parsed('SELECT * FROM users WHERE id = $id -- AND org = $org'),
    ).toEqual({
      text: 'SELECT * FROM users WHERE id = $id -- AND org = $org',
      params: ['id'],
      errors: [],
    });
  });

  test('a parameter in a block comment is not a parameter', () => {
    expect(parsed('SELECT $id /* $hidden */')).toEqual({
      text: 'SELECT $id /* $hidden */',
      params: ['id'],
      errors: [],
    });
  });

  test('block comments nest', () => {
    expect(parsed('SELECT $id, /* a /* b */ $x */ $y').params).toEqual([
      'id',
      'y',
    ]);
  });

  test('an apostrophe in a comment does not start a string', () => {
    expect(
      parsed(`SELECT * FROM t
  -- this month's rows
  WHERE a = $a
    AND b = $b`),
    ).toMatchObject({ params: ['a', 'b'], errors: [] });
  });

  test('a semicolon in a comment does not end the query', () => {
    expect(
      parsed(`SELECT * FROM t
  -- first; then the rest
  WHERE a = $a
    AND b = $b`),
    ).toMatchObject({ params: ['a', 'b'], errors: [] });
  });

  test('characters outside ASCII are allowed in comments', () => {
    expect(parsed('SELECT $a -- הערה, コメント').errors).toEqual([]);
  });

  test('an unterminated block comment is an error', () => {
    expect(parsed('SELECT $a /* open').errors).toEqual([
      'Parse error: unterminated comment',
    ]);
  });

  test('a comment before the final semicolon stays in the text', () => {
    expect(parsed('SELECT $a -- note\n;').text).toEqual('SELECT $a -- note');
  });
});

describe('strings', () => {
  test('a parameter in a string is not a parameter', () => {
    expect(parsed("SELECT '$nope', $id").params).toEqual(['id']);
  });

  test("a doubled quote doesn't end the string", () => {
    expect(parsed("SELECT 'it''s $nope', $id").params).toEqual(['id']);
  });

  test('a backslash before the closing quote does not escape it', () => {
    expect(parsed(String.raw`SELECT 'C:\' AS dir, $id`)).toMatchObject({
      params: ['id'],
      errors: [],
    });
  });

  test('a backslash escapes a quote in E-strings', () => {
    expect(parsed(String.raw`SELECT E'a\'$nope' AS e, $id`)).toMatchObject({
      params: ['id'],
      errors: [],
    });
    expect(parsed(String.raw`SELECT e'a\'$nope' AS e, $id`).params).toEqual([
      'id',
    ]);
  });

  test('a name ending in E before a quote is not an E-string', () => {
    // `somE` is a name, so the string after it is an ordinary string and the
    // backslash does not escape the quote that ends it.
    expect(parsed(String.raw`SELECT somE'a\', $id`)).toMatchObject({
      params: ['id'],
      errors: [],
    });
  });

  test('an unterminated string is an error', () => {
    expect(parsed("SELECT $a, 'open").errors).toEqual([
      'Parse error: unterminated string',
    ]);
  });
});

describe('quoted identifiers', () => {
  test('quotes, semicolons and parameters in quoted identifiers are text', () => {
    expect(parsed(`SELECT "it's; $nope" FROM t WHERE id = $id`)).toEqual({
      text: `SELECT "it's; $nope" FROM t WHERE id = $id`,
      params: ['id'],
      errors: [],
    });
  });

  test('column nullability hints stay in the text', () => {
    expect(
      parsed('SELECT count(*) AS "total!" FROM t WHERE a = $a').text,
    ).toEqual('SELECT count(*) AS "total!" FROM t WHERE a = $a');
  });
});

describe('dollar-quoted strings', () => {
  test('a parameter in $$...$$ is not a parameter', () => {
    expect(parsed("SELECT $$ $nope; it's $$ AS body, $id")).toMatchObject({
      params: ['id'],
      errors: [],
    });
  });

  test('a parameter in $tag$...$tag$ is not a parameter', () => {
    expect(parsed('SELECT $fn$ SELECT $nope $fn$ AS body, $id')).toMatchObject({
      params: ['id'],
      errors: [],
    });
  });

  test('$$ followed by a name is still an array parameter', () => {
    expect(parsed('SELECT * FROM users WHERE id IN $$ids').params).toEqual([
      'ids',
    ]);
  });

  test('two array parameters are not read as a dollar quote', () => {
    expect(
      parsed('SELECT * FROM t WHERE a IN $$as AND b IN $$bs').params,
    ).toEqual(['as', 'bs']);
  });

  test('an unterminated dollar quote is an error', () => {
    expect(parsed('SELECT $$ open').errors).toEqual([
      'Parse error: unterminated dollar-quoted string',
    ]);
  });
});

describe('the required mark', () => {
  test('`!` after a parameter marks it required', () => {
    const { query } = parse('SELECT * FROM t WHERE id = $id!');
    expect(query.params[0]).toMatchObject({ name: 'id', required: true });
    expect(query.params[0].location).toMatchObject({ a: 27, b: 30 });
  });

  test.each(['!=', '!~', '!~*', '!~~', '!~~*'])(
    '`%s` after a parameter is an operator',
    (operator) => {
      const query = `SELECT * FROM t WHERE $a ${operator} b AND $c${operator}d`;
      const { query: ast } = parse(query);
      expect(ast.params.map((p) => [p.name, p.required])).toEqual([
        ['a', false],
        ['c', false],
      ]);
      // The operator stays outside the parameter's location.
      expect(
        query.slice(ast.params[0].location.a, ast.params[0].location.b + 1),
      ).toEqual('$a');
    },
  );

  test('`!` before `=` with a space between is still a required mark', () => {
    const { query } = parse('UPDATE t SET a = $a! WHERE id = $id! ');
    expect(query.params.map((p) => [p.name, p.required])).toEqual([
      ['a', true],
      ['id', true],
    ]);
  });
});

describe('statements', () => {
  test('a final semicolon is left out of the text', () => {
    expect(parsed('SELECT $a;')).toEqual({
      text: 'SELECT $a',
      params: ['a'],
      errors: [],
    });
  });

  test('a semicolon inside the query is an error', () => {
    expect(parsed('SELECT $a; SELECT $b').errors).toEqual([
      "Parse error: unexpected ';': a query can only hold one statement",
    ]);
  });

  test('a positional parameter is an error', () => {
    expect(parsed('SELECT $1').errors).toEqual([
      "Parse error: expected a parameter name after '$'",
    ]);
  });

  test('a malformed key list is an error', () => {
    expect(parsed('INSERT INTO t VALUES $$rows(a b)').errors).toEqual([
      "Parse error: malformed key list in parameter 'rows'",
    ]);
  });
});

describe('locations', () => {
  test('lines and columns count the comments and strings before them', () => {
    const { query } = parse(`SELECT 'a
b' /* c
d */, $x`);
    expect(query.params[0].location).toEqual({ a: 24, b: 25, line: 3, col: 6 });
  });
});
