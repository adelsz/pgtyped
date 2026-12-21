import { TransformConfig } from './config.js';
import {
  loadDefaultTypeScriptParser,
  loadTypeScriptParser,
  parseCode,
  TypeScriptParser,
} from './parseTypescript.js';

beforeAll(loadDefaultTypeScriptParser);

test('parser finds string template in correct file', () => {
  const fileContent = `
    const sql : any = null;

    const query = sql\`
      select id, name, age from users;
    \`;
  `;

  const result = parseCode(fileContent);
  expect(result).toMatchSnapshot();
});

test('parser finds string template in incorrect file', () => {
  const fileContent = `
    const sql  ny =/ null;

    const query = sql\`
      select id, name, age from users;
    \`;
  `;

  const result = parseCode(fileContent);
  expect(result).toMatchSnapshot();
});

describe('TypeScript 7', () => {
  // `typescript-7` is TypeScript 7 installed under an alias, next to the TypeScript 5 the repo builds with
  let classic: TypeScriptParser;
  let native: TypeScriptParser;
  beforeAll(async () => {
    classic = await loadTypeScriptParser();
    native = await loadTypeScriptParser(
      (id) => import(id.replace(/^typescript(?=\/|$)/, 'typescript-7')),
    );
  });

  test('the default parser uses the TypeScript compiler API', async () => {
    expect((await import('typescript')).version).toMatch(/^5\./);
  });

  const files: [string, string, TransformConfig | undefined][] = [
    [
      'tagged templates',
      `
        import { sql } from '@pgtyped/runtime';
        export const selectUsers = sql\`SELECT * FROM users WHERE id = $id\`;
        export const insertUsers = sql\`
          INSERT INTO users (name, age)
          VALUES $$users(name, age) RETURNING id\`;
        function nested() {
          const inner = sql\`SELECT name FROM users WHERE id IN $$ids\`;
          return inner;
        }
        const notAQuery = other\`SELECT 1\`;
      `,
      undefined,
    ],
    [
      'implicit mode',
      `
        import { sql } from './sql';
        export const getBooks = sql("SELECT * FROM books WHERE id = $id");
        export const getAuthors = sql(\`SELECT * FROM authors\`);
        const ignored = other("SELECT 1");
      `,
      {
        mode: 'ts-implicit',
        include: '**/*.ts',
        functionName: 'sql',
        emitFileName: 'index.ts',
      } as TransformConfig,
    ],
    [
      'syntax errors',
      `
        const sql  ny =/ null;
        const query = sql\`select id from users where name = $name\`;
      `,
      undefined,
    ],
    ['no queries', 'export const x = 1;', undefined],
  ];

  test.each(files)(
    'finds the same queries as TypeScript 5: %s',
    (_, fileContent, transformConfig) => {
      const expected = parseCode(
        fileContent,
        'file.ts',
        transformConfig,
        classic,
      );
      const actual = parseCode(fileContent, 'file.ts', transformConfig, native);
      expect(actual).toEqual(expected);
      if (fileContent.includes('sql')) {
        expect(actual.queries.length).toBeGreaterThan(0);
      }
    },
  );
});
