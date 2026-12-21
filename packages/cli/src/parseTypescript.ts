import { ParseEvent, parseTSQuery, TSQueryAST } from '@pgtyped/parser';
import { TransformConfig } from './config.js';

/**
 * The parts of a syntax tree node the parser reads. TypeScript 3.1 to 6 (the
 * `typescript` compiler API) and TypeScript 7 (`typescript/sync`) both
 * provide them.
 */
export interface TSNode {
  kind: number;
  parent: TSNode;
  getText(): string;
  getChildren(): readonly TSNode[];
}

interface TSCallExpression extends TSNode {
  expression: TSNode;
  arguments: readonly TSNode[];
}

interface TSTaggedTemplateExpression extends TSNode {
  tag: TSNode;
  template: TSNode;
}

/** Parses TypeScript source text, with whichever TypeScript is installed. */
export interface TypeScriptParser {
  syntaxKind: { CallExpression: number; TaggedTemplateExpression: number };
  forEachChild(node: TSNode, visit: (child: TSNode) => void): void;
  withSourceFile<T>(
    fileName: string,
    fileContent: string,
    use: (sourceFile: TSNode) => T,
  ): T;
}

/**
 * Builds a parser on the installed `typescript` package. TypeScript 3.1 to 6
 * export the compiler API from the package itself. TypeScript 7 exports only
 * its version there: its parser is the native compiler, reached through the
 * synchronous API in `typescript/sync`, whose nodes have the same methods.
 */
export async function loadTypeScriptParser(
  load: (id: string) => Promise<any> = (id) => import(id),
): Promise<TypeScriptParser> {
  const module = await load('typescript');
  // TypeScript 3.1 to 6 are CommonJS: their API is the default export
  const ts = module.default ?? module;
  if (typeof ts.createSourceFile === 'function') {
    return {
      syntaxKind: ts.SyntaxKind,
      forEachChild: (node, visit) => {
        ts.forEachChild(node, visit);
      },
      withSourceFile: (fileName, fileContent, use) =>
        use(
          ts.createSourceFile(
            fileName,
            fileContent,
            ts.ScriptTarget.ES2015,
            true,
          ),
        ),
    };
  }

  const sync: { API: new () => any } = await load('typescript/sync');
  const ast: { SyntaxKind: TypeScriptParser['syntaxKind'] } = await load(
    'typescript/ast',
  );
  // One compiler process per thread, started on first use. It exits with
  // the thread.
  let api: any;
  return {
    syntaxKind: ast.SyntaxKind,
    forEachChild: (node, visit) => {
      (node as any).forEachChild(visit);
    },
    withSourceFile: (fileName, fileContent, use) => {
      api ??= new sync.API();
      const retained = api.createSourceFile(fileName, fileContent);
      try {
        return use(retained.sourceFile);
      } finally {
        retained.dispose();
      }
    },
  };
}

let defaultParser: TypeScriptParser | undefined;

/** Loads the installed TypeScript. Call it once before `parseCode`. */
export async function loadDefaultTypeScriptParser(): Promise<TypeScriptParser> {
  return (defaultParser ??= await loadTypeScriptParser());
}

interface INode {
  queryName: string;
  queryText: string;
}

export type TSParseResult = { queries: TSQueryAST[]; events: ParseEvent[] };

export function parseFile(
  sourceFile: TSNode,
  transformConfig: TransformConfig | undefined,
  parser: TypeScriptParser,
): TSParseResult {
  const { syntaxKind } = parser;
  const foundNodes: INode[] = [];
  parseNode(sourceFile);

  function parseNode(node: TSNode) {
    if (
      transformConfig?.mode === 'ts-implicit' &&
      node.kind === syntaxKind.CallExpression
    ) {
      const callNode = node as TSCallExpression;
      const functionName = callNode.expression.getText();
      if (functionName === transformConfig.functionName) {
        const queryName = callNode.parent.getChildren()[0].getText();
        const queryText = callNode.arguments[0].getText().slice(1, -1).trim();
        foundNodes.push({
          queryName,
          queryText,
        });
      }
    }

    if (node.kind === syntaxKind.TaggedTemplateExpression) {
      const queryName = node.parent.getChildren()[0].getText();
      const taggedTemplateNode = node as TSTaggedTemplateExpression;
      const tagName = taggedTemplateNode.tag.getText();
      const queryText = taggedTemplateNode.template
        .getText()
        .replace('\n', '')
        .slice(1, -1)
        .trim();
      if (tagName === 'sql') {
        foundNodes.push({
          queryName,
          queryText,
        });
      }
    }

    parser.forEachChild(node, parseNode);
  }

  const queries: TSQueryAST[] = [];
  const events: ParseEvent[] = [];
  for (const node of foundNodes) {
    const { query, events: qEvents } = parseTSQuery(
      node.queryText,
      node.queryName,
    );
    queries.push(query);
    events.push(...qEvents);
  }

  return { queries, events };
}

export const parseCode = (
  fileContent: string,
  fileName = 'unnamed.ts',
  transformConfig?: TransformConfig,
  parser: TypeScriptParser | undefined = defaultParser,
): TSParseResult => {
  if (!parser) {
    throw new Error('Call loadDefaultTypeScriptParser() before parseCode()');
  }
  const loaded = parser;
  return loaded.withSourceFile(fileName, fileContent, (sourceFile) =>
    parseFile(sourceFile, transformConfig, loaded),
  );
};
