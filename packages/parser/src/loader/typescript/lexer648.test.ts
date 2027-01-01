import parse from './query.js';

// Regression tests for https://github.com/adelsz/pgtyped/issues/648

const params = (query: string) => {
  const result = parse(query);
  return {
    text: result.query.text,
    params: result.query.params.map((p) => p.name),
    events: result.events,
  };
};

describe('comments and string literals in sql`` queries (#648)', () => {
  test('parameters in line comments are not extracted and the comment is kept', () => {
    const result = params(
      'SELECT * FROM users WHERE id = $id -- AND org = $org',
    );
    expect(result.params).toEqual(['id']);
    expect(result.text).toEqual(
      'SELECT * FROM users WHERE id = $id -- AND org = $org',
    );
  });

  test('parameters in block comments are not extracted', () => {
    const result = params('SELECT $id /* $hidden */');
    expect(result.params).toEqual(['id']);
    expect(result.text).toEqual('SELECT $id /* $hidden */');
  });

  test('parameters in nested block comments are not extracted', () => {
    const result = params(
      String.raw`SELECT 'C:\' AS d, $id, /* c /* d */ $x */ $j`,
    );
    expect(result.params).toEqual(['id', 'j']);
  });

  test('a backslash before the closing quote does not escape it in ordinary strings', () => {
    const result = params(String.raw`SELECT 'C:\' AS dir, $id`);
    expect(result.events).toEqual([]);
    expect(result.params).toEqual(['id']);
  });

  test('a backslash still escapes a quote in E-strings', () => {
    const result = params(String.raw`SELECT E'a\'$nope' AS e, $id`);
    expect(result.events).toEqual([]);
    expect(result.params).toEqual(['id']);
  });

  test('array parameters still use $$', () => {
    const result = params('select * from users where id in $$ids');
    expect(result.params).toEqual(['ids']);
  });
});
