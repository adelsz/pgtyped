import { parseSQLFile, queryASTToIR } from '@pgtyped/parser';
import ts from 'typescript';
import { PreparedQuery, sql } from './index.js';

// Reading a private field is only a type error, and ts-jest does not report it
// in this package's ES module setup (seen on Node 20, 22 and 24). Check this
// file here, so that the tests below fail if the fields are private.
beforeAll(() => {
  const testPath = expect.getState().testPath!;
  const program = ts.createProgram([testPath], {
    target: ts.ScriptTarget.ES2015,
    module: ts.ModuleKind.Node16,
    moduleResolution: ts.ModuleResolutionKind.Node16,
    strict: true,
    esModuleInterop: true,
    skipLibCheck: true,
    noEmit: true,
  });
  const errors = program
    .getSemanticDiagnostics(program.getSourceFile(testPath))
    .map(({ messageText }) =>
      ts.flattenDiagnosticMessageText(messageText, ' '),
    );
  expect(errors).toEqual([]);
}, 30000);

function createConnection() {
  const calls: Array<{ query: string; bindings: any[] }> = [];
  return {
    calls,
    query: async (query: string, bindings: any[]) => {
      calls.push({ query, bindings });
      return { rows: [{ id: 1 }], rowCount: 1 };
    },
  };
}

test('PreparedQuery exposes its source SQL, before parameter expansion', async () => {
  const fileAST = parseSQLFile(`
  /*
    @name selectSomeUsers
    @param ages -> (...)
  */
  SELECT id FROM users WHERE age IN :ages AND name = :name;`);
  const selectSomeUsers = new PreparedQuery<
    { name: string; ages: number[] },
    { id: number }
  >(queryASTToIR(fileAST.queries[0]));
  const connection = createConnection();

  await selectSomeUsers.run({ name: 'Rob', ages: [25, 30] }, connection);

  expect(connection.calls).toEqual([
    {
      query: 'SELECT id FROM users WHERE age IN ($1,$2) AND name = $3',
      bindings: [25, 30, 'Rob'],
    },
  ]);
  expect(selectSomeUsers.queryIR.statement).toBe(
    'SELECT id FROM users WHERE age IN :ages AND name = :name',
  );
});

test('sql tagged query exposes its source SQL, before parameter expansion', async () => {
  const selectSomeUsers = sql<{
    params: { name: string; ages: number[] };
    result: { id: number };
  }>`SELECT id FROM users WHERE name = $name AND age IN $$ages`;
  const connection = createConnection();

  await selectSomeUsers.run({ name: 'Rob', ages: [25, 30] }, connection);

  expect(connection.calls).toEqual([
    {
      query: 'SELECT id FROM users WHERE name = $1 AND age IN ($2, $3)',
      bindings: ['Rob', 25, 30],
    },
  ]);
  expect(selectSomeUsers.query.text).toBe(
    'SELECT id FROM users WHERE name = $name AND age IN $$ages',
  );
});
