import { jest } from '@jest/globals';
import chokidar, { FSWatcher } from 'chokidar';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import { parseConfig, TSTypedSQLTagTransformConfig } from './config.js';
import { TypedSqlTagTransformer } from './typedSqlTagTransformer.js';

async function waitFor(condition: () => boolean) {
  for (let i = 0; i < 60 && !condition(); i++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

describe('ts-implicit watch mode', () => {
  let dir: string;
  let watcher: FSWatcher | undefined;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pgtyped-'));
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    const watch = chokidar.watch;
    jest.spyOn(chokidar, 'watch').mockImplementation((...args) => {
      watcher = watch(...args);
      return watcher;
    });
  });

  afterEach(async () => {
    await watcher?.close();
    jest.restoreAllMocks();
    fs.removeSync(dir);
  });

  test('processes existing, added and removed files', async () => {
    const srcDir = path.join(dir, 'src');
    const emitFileName = path.join(srcDir, 'sql', 'index.ts');
    fs.outputFileSync(path.join(srcDir, 'first.ts'), '');
    fs.outputFileSync(path.join(srcDir, 'nested', 'second.ts'), '');
    fs.outputFileSync(path.join(srcDir, 'readme.md'), '');
    fs.outputFileSync(emitFileName, '');

    const transform: TSTypedSQLTagTransformConfig = {
      mode: 'ts-implicit',
      include: '*.ts',
      functionName: 'sql',
      emitFileName,
    };
    const configPath = path.join(dir, 'config.json');
    fs.writeJsonSync(configPath, { srcDir, transforms: [transform] });

    const processed: string[] = [];
    const pool = {
      run: async ({ fileName }: { fileName: string }) => {
        const { name } = path.parse(fileName);
        processed.push(path.relative(srcDir, fileName));
        return {
          fileName,
          typeDefinitions: { imports: {}, enums: [], aliases: [] },
          typedQueries: [
            {
              mode: 'ts',
              fileName,
              query: { name, ast: { text: name }, queryTypeAlias: name },
              typeDeclaration: '',
            },
          ],
        };
      },
    };
    const emitted = () => fs.readFileSync(emitFileName, 'utf-8');

    await new TypedSqlTagTransformer(
      pool as any,
      parseConfig(configPath),
      transform,
    ).start(true);

    await waitFor(() => emitted().includes('sourceSql<first>'));
    expect(emitted()).toContain('sourceSql<first>');
    expect(emitted()).toContain('sourceSql<second>');

    fs.outputFileSync(path.join(srcDir, 'third.ts'), '');
    await waitFor(() => emitted().includes('sourceSql<third>'));
    expect(emitted()).toContain('sourceSql<third>');

    fs.removeSync(path.join(srcDir, 'first.ts'));
    await waitFor(() => !emitted().includes('sourceSql<first>'));
    expect(emitted()).not.toContain('sourceSql<first>');
    expect(emitted()).toContain('sourceSql<second>');

    expect([...new Set(processed)].sort()).toEqual([
      'first.ts',
      path.join('nested', 'second.ts'),
      'third.ts',
    ]);
  });
});
