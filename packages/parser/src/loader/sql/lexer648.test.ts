import parse from './index.js';

// Regression tests for https://github.com/adelsz/pgtyped/issues/648

const parseOne = (body: string) => {
  const { queries, events } = parse('/* @name Q */\n' + body + ';');
  const query = queries[0];
  return {
    body: query?.statement.body,
    params: query?.params.map((p) => p.name),
    errors: events.map((e) => (e.message as any).text ?? e.message),
  };
};

describe('lexer agrees with PostgreSQL (#648)', () => {
  test('two dollar-quoted strings do not swallow the parameter between them', () => {
    const result = parseOne('SELECT $$a$$ AS p, :id AS id, $$b$$ AS q');
    expect(result.errors).toEqual([]);
    expect(result.params).toEqual(['id']);
  });

  test('tagged dollar-quoted strings end at the matching tag', () => {
    const result = parseOne(
      'SELECT $tag$x$$y$tag$ AS t, :id, $a1$ z :nope $a1$',
    );
    expect(result.errors).toEqual([]);
    expect(result.params).toEqual(['id']);
  });

  test('parameters inside a dollar-quoted function body are not extracted', () => {
    const result = parseOne('SELECT $$ :notAParam $$ AS s, :id');
    expect(result.params).toEqual(['id']);
  });

  test('an unterminated dollar quote is not treated as a string', () => {
    const result = parseOne('SELECT $$ unterminated :id');
    expect(result.params).toEqual(['id']);
  });

  test('a backslash before the closing quote does not escape it in ordinary strings', () => {
    const result = parseOne(String.raw`SELECT 'C:\' AS dir, :id AS id`);
    expect(result.errors).toEqual([]);
    expect(result.params).toEqual(['id']);
    expect(result.body).toEqual(String.raw`SELECT 'C:\' AS dir, :id AS id`);
  });

  test('doubled quotes still escape a quote', () => {
    const result = parseOne("SELECT 'it''s :nope' AS s, :id");
    expect(result.params).toEqual(['id']);
  });

  test('a backslash still escapes a quote in E-strings', () => {
    const result = parseOne(
      String.raw`SELECT E'a\'b :nope' AS e, :id, e'c\\' AS f, :other`,
    );
    expect(result.errors).toEqual([]);
    expect(result.params).toEqual(['id', 'other']);
  });

  test('nested block comments end at the matching close', () => {
    const result = parseOne('SELECT 1 /* outer /* inner */ :old */, :id');
    expect(result.errors).toEqual([]);
    expect(result.params).toEqual(['id']);
    expect(result.body).toEqual('SELECT 1                             , :id');
  });

  test('nested block comments spanning lines keep line breaks', () => {
    const result = parseOne('SELECT 1 /* outer\n/* inner */ :old */\n, :id');
    expect(result.errors).toEqual([]);
    expect(result.params).toEqual(['id']);
  });
});
