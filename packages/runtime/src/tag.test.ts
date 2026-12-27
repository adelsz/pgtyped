import { parseSQLFile, queryASTToIR } from '@pgtyped/parser';
import { IDatabaseConnection, PreparedQuery } from './tag.js';

test('runWithCounts preserves a null row count from the driver', async () => {
  const { queries } = parseSQLFile('/* @name begin */ BEGIN;');
  const query = new PreparedQuery(queryASTToIR(queries[0]));
  const connection: IDatabaseConnection = {
    query: async () => ({ rows: [], rowCount: null }),
  };

  const result = await query.runWithCounts({}, connection);
  const expected: typeof result = { result: [], rowCount: null };
  expect(result).toEqual(expected);
});
