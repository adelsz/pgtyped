import { parseSQLFile, TSQueryAST } from '@pgtyped/parser';
import { IQueryTypes } from '@pgtyped/query/lib/actions.js';
import { ParameterTransform } from '@pgtyped/runtime';
import { pascalCase } from 'change-case';
import { ParsedConfig } from './config.js';
import {
  escapeComment,
  generateInterface,
  genTypedSQLOverloadFunctions,
  TSTypedQuery,
  ProcessingMode,
  queryToTypeDeclarations,
} from './generator.js';
import {
  loadDefaultTypeScriptParser,
  parseCode as parseTypeScriptFile,
} from './parseTypescript.js';
import { TypeAllocator, TypeMapping, TypeScope } from './types.js';

// Note: You are required to add any default values to this config to make it
//       compatible with the default behavior. See cli/src/config.ts for values.
const partialConfig = {
  hungarianNotation: true,
  optionalNullParams: true,
} as ParsedConfig;

beforeAll(loadDefaultTypeScriptParser);

function parsedQuery(
  mode: ProcessingMode,
  queryString: string,
): Parameters<typeof queryToTypeDeclarations>[0] {
  return mode === ProcessingMode.SQL
    ? { mode, ast: parseSQLFile(queryString).queries[0] }
    : { mode, ast: parseTypeScriptFile(queryString).queries[0] };
}

describe('query-to-interface translation', () => {
  [ProcessingMode.SQL, ProcessingMode.TS].forEach((mode) => {
    test.each([
      ['get_HTTP_status', 'HTTP_status', 'GetHttpStatus', 'httpStatus'],
      ['get_user_2FA', 'user_2FA', 'GetUser_2Fa', 'user_2Fa'],
      ['get_version_42', 'version_42', 'GetVersion_42', 'version_42'],
    ])(
      `preserves generated identifiers for %s (${mode})`,
      async (queryName, columnName, interfaceName, fieldName) => {
        const queryString =
          mode === ProcessingMode.SQL
            ? `/* @name ${queryName} */ SELECT "${columnName}" FROM records;`
            : `const ${queryName} = sql\`SELECT "${columnName}" FROM records\`;`;
        const mockTypes: IQueryTypes = {
          returnTypes: [
            {
              returnName: columnName,
              columnName,
              type: 'text',
              nullable: false,
            },
          ],
          paramMetadata: { params: [], mapping: [] },
        };
        const result = await queryToTypeDeclarations(
          parsedQuery(mode, queryString),
          async () => mockTypes,
          new TypeAllocator(TypeMapping()),
          { ...partialConfig, camelCaseColumnNames: true },
        );
        expect(result).toContain(
          `export interface I${interfaceName}Result {\n  ${fieldName}: string;\n}`,
        );
        expect(result).toContain(`result: I${interfaceName}Result;`);
      },
    );

    test(`TypeMapping and declarations (${mode})`, async () => {
      const queryStringSQL = `
    /* @name GetNotifications */
    SELECT payload, type FROM notifications WHERE id = :userId;
    `;
      const queryStringTS = `
      const getNotifications = sql\`SELECT payload, type FROM notifications WHERE id = $userId\`;
      `;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [
          {
            returnName: 'payload',
            columnName: 'payload',
            type: 'json',
            nullable: false,
            comment: 'Notification contents @type {Notification}',
          },
          {
            returnName: 'type',
            columnName: 'type',
            type: { name: 'PayloadType', enumValues: ['message', 'dynamite'] },
            nullable: false,
          },
        ],
        paramMetadata: {
          params: ['uuid'],
          mapping: [
            {
              name: 'userId',
              type: ParameterTransform.Scalar,
              assignedIndex: 1,
              required: false,
            },
          ],
        },
      };
      const typeSource = async (_: any) => mockTypes;
      const types = new TypeAllocator(TypeMapping());
      // Test out imports
      types.use(
        { name: 'PreparedQuery', from: '@pgtyped/runtime' },
        TypeScope.Return,
      );
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        partialConfig,
      );
      const expectedTypes = `import { PreparedQuery } from '@pgtyped/runtime';

export type PayloadType = 'dynamite' | 'message';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };\n`;

      expect(types.declaration('file.ts')).toEqual(expectedTypes);
      const expected = `/** 'GetNotifications' parameters type */
export interface IGetNotificationsParams {
  userId?: string | null | void;
}

/** 'GetNotifications' return type */
export interface IGetNotificationsResult {
  /** Notification contents @type {Notification} */
  payload: Json;
  type: PayloadType;
}

/** 'GetNotifications' query type */
export interface IGetNotificationsQuery {
  params: IGetNotificationsParams;
  result: IGetNotificationsResult;
}\n\n`;
      expect(result).toEqual(expected);
    });

    test(`Insert notification query (${mode})`, async () => {
      const queryStringSQL = `
    /*
      @name InsertNotifications
      @param notification -> (payload, user_id, type)
    */
    INSERT INTO notifications (payload, user_id, type) VALUES :notification
    `;
      const queryStringTS = `const insertNotifications = sql\`INSERT INTO notifications (payload, user_id, type) VALUES $notification(payload, user_id, type)\`;`;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [],
        paramMetadata: {
          params: ['json', 'uuid', 'text'],
          mapping: [
            {
              name: 'notification',
              type: ParameterTransform.Pick,
              dict: {
                payload: {
                  name: 'payload',
                  assignedIndex: 1,
                  required: false,
                  type: ParameterTransform.Scalar,
                },
                user_id: {
                  name: 'user_id',
                  assignedIndex: 2,
                  required: false,
                  type: ParameterTransform.Scalar,
                },
                type: {
                  name: 'type',
                  assignedIndex: 3,
                  required: false,
                  type: ParameterTransform.Scalar,
                },
              },
            },
          ],
        },
      };
      const types = new TypeAllocator(TypeMapping());
      const typeSource = async (_: any) => mockTypes;
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        partialConfig,
      );
      const expected = `/** 'InsertNotifications' parameters type */
export interface IInsertNotificationsParams {
  notification: {
    payload: Json | null | void,
    user_id: string | null | void,
    type: string | null | void
  };
}

/** 'InsertNotifications' return type */
export type IInsertNotificationsResult = void;

/** 'InsertNotifications' query type */
export interface IInsertNotificationsQuery {
  params: IInsertNotificationsParams;
  result: IInsertNotificationsResult;
}

`;
      expect(result).toEqual(expected);
    });

    test(`DeleteUsers by UUID (${mode})`, async () => {
      const queryStringSQL = `
    /* @name DeleteUsers */
      delete from users * where name = :userName and id = :userId and note = :userNote returning id, id, name, note as bote;
    `;
      const queryStringTS = `const deleteUsers = sql\`delete from users * where name = $userName and id = $userId and note = $userNote returning id, id, name, note as bote\``;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [
          {
            returnName: 'id',
            columnName: 'id',
            type: 'uuid',
            nullable: false,
          },
          {
            returnName: 'name',
            columnName: 'name',
            type: 'text',
            nullable: false,
          },
          {
            returnName: 'bote',
            columnName: 'note',
            type: 'text',
            nullable: true,
          },
        ],
        paramMetadata: {
          params: ['text', 'uuid', 'text'],
          mapping: [
            {
              name: 'userName',
              type: ParameterTransform.Scalar,
              required: false,
              assignedIndex: 1,
            },
            {
              name: 'userId',
              type: ParameterTransform.Scalar,
              required: false,
              assignedIndex: 2,
            },
            {
              name: 'userNote',
              type: ParameterTransform.Scalar,
              required: false,
              assignedIndex: 3,
            },
          ],
        },
      };
      const types = new TypeAllocator(TypeMapping());
      const typeSource = async (_: any) => mockTypes;
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        partialConfig,
      );
      const expected = `/** 'DeleteUsers' parameters type */
export interface IDeleteUsersParams {
  userId?: string | null | void;
  userName?: string | null | void;
  userNote?: string | null | void;
}

/** 'DeleteUsers' return type */
export interface IDeleteUsersResult {
  bote: string | null;
  id: string;
  name: string;
}

/** 'DeleteUsers' query type */
export interface IDeleteUsersQuery {
  params: IDeleteUsersParams;
  result: IDeleteUsersResult;
}

`;
      expect(result).toEqual(expected);
    });

    test(`TypeMapping and declarations camelCase (${mode})`, async () => {
      const queryStringSQL = `
    /* @name GetNotifications */
    SELECT payload, type FROM notifications WHERE id = :userId;
    `;
      const queryStringTS = `
      const getNotifications = sql\`SELECT payload, type FROM notifications WHERE id = $userId\`;
      `;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [
          {
            returnName: 'payload_camel_case',
            columnName: 'payload',
            type: 'json',
            nullable: false,
          },
          {
            returnName: 'type_camel_case',
            columnName: 'type',
            type: { name: 'PayloadType', enumValues: ['message', 'dynamite'] },
            nullable: false,
          },
        ],
        paramMetadata: {
          params: ['uuid'],
          mapping: [
            {
              name: 'userId',
              type: ParameterTransform.Scalar,
              required: false,
              assignedIndex: 1,
            },
          ],
        },
      };
      const typeSource = async (_: any) => mockTypes;
      const types = new TypeAllocator(TypeMapping());
      // Test out imports
      types.use(
        { name: 'PreparedQuery', from: '@pgtyped/runtime' },
        TypeScope.Return,
      );
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        { ...partialConfig, camelCaseColumnNames: true } as ParsedConfig,
      );
      const expectedTypes = `import { PreparedQuery } from '@pgtyped/runtime';

export type PayloadType = 'dynamite' | 'message';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };\n`;

      expect(types.declaration('file.ts')).toEqual(expectedTypes);
      const expected = `/** 'GetNotifications' parameters type */
export interface IGetNotificationsParams {
  userId?: string | null | void;
}

/** 'GetNotifications' return type */
export interface IGetNotificationsResult {
  payloadCamelCase: Json;
  typeCamelCase: PayloadType;
}

/** 'GetNotifications' query type */
export interface IGetNotificationsQuery {
  params: IGetNotificationsParams;
  result: IGetNotificationsResult;
}\n\n`;
      expect(result).toEqual(expected);
    });

    test(`Null parameters generation as required (${mode})`, async () => {
      const queryStringSQL = `
    /* @name GetNotifications */
    SELECT payload, type FROM notifications WHERE id = :userId;
    `;
      const queryStringTS = `
      const getNotifications = sql\`SELECT payload, type FROM notifications WHERE id = $userId\`;
      `;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [
          {
            returnName: 'payload',
            columnName: 'payload',
            type: 'json',
            nullable: false,
          },
          {
            returnName: 'type',
            columnName: 'type',
            type: { name: 'PayloadType', enumValues: ['message', 'dynamite'] },
            nullable: false,
          },
        ],
        paramMetadata: {
          params: ['uuid'],
          mapping: [
            {
              name: 'userId',
              type: ParameterTransform.Scalar,
              required: false,
              assignedIndex: 1,
            },
          ],
        },
      };
      const typeSource = async (_: any) => mockTypes;
      const types = new TypeAllocator(TypeMapping());
      // Test out imports
      types.use(
        { name: 'PreparedQuery', from: '@pgtyped/runtime' },
        TypeScope.Return,
      );
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        { ...partialConfig, optionalNullParams: false } as ParsedConfig,
      );
      const expectedTypes = `import { PreparedQuery } from '@pgtyped/runtime';

export type PayloadType = 'dynamite' | 'message';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };\n`;

      expect(types.declaration('file.ts')).toEqual(expectedTypes);
      const expected = `/** 'GetNotifications' parameters type */
export interface IGetNotificationsParams {
  userId: string | null | void;
}

/** 'GetNotifications' return type */
export interface IGetNotificationsResult {
  payload: Json;
  type: PayloadType;
}

/** 'GetNotifications' query type */
export interface IGetNotificationsQuery {
  params: IGetNotificationsParams;
  result: IGetNotificationsResult;
}\n\n`;
      expect(result).toEqual(expected);
    });

    test(`readonly array params (${mode})`, async () => {
      const queryStringSQL = `
    /*
      @name GetNotifications
      @param userIds -> (...)
    */
    SELECT payload, type FROM notifications WHERE id in :userIds
    `;
      const queryStringTS = `
      const getNotifications = sql\`SELECT payload, type FROM notifications WHERE id in $userIds\`;
      `;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [
          {
            returnName: 'payload_camel_case',
            columnName: 'payload',
            type: 'json',
            nullable: false,
          },
          {
            returnName: 'type_camel_case',
            columnName: 'type',
            type: { name: 'PayloadType', enumValues: ['message', 'dynamite'] },
            nullable: false,
          },
        ],
        paramMetadata: {
          params: ['uuid'],
          mapping: [
            {
              name: 'userIds',
              type: ParameterTransform.Spread,
              assignedIndex: 1,
              required: false,
            },
          ],
        },
      };
      const typeSource = async (_: any) => mockTypes;
      const types = new TypeAllocator(TypeMapping());
      // Test out imports
      types.use(
        { name: 'PreparedQuery', from: '@pgtyped/runtime' },
        TypeScope.Return,
      );
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        { ...partialConfig, camelCaseColumnNames: true } as ParsedConfig,
      );
      const expectedTypes = `import { PreparedQuery } from '@pgtyped/runtime';

export type PayloadType = 'dynamite' | 'message';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };\n`;

      expect(types.declaration('file.ts')).toEqual(expectedTypes);
      const expected = `/** 'GetNotifications' parameters type */
export interface IGetNotificationsParams {
  userIds: readonly (string | null | void)[];
}

/** 'GetNotifications' return type */
export interface IGetNotificationsResult {
  payloadCamelCase: Json;
  typeCamelCase: PayloadType;
}

/** 'GetNotifications' query type */
export interface IGetNotificationsQuery {
  params: IGetNotificationsParams;
  result: IGetNotificationsResult;
}\n\n`;
      expect(result).toEqual(expected);
    });

    test(`Non-empty array parameters (${mode})`, async () => {
      const queryStringSQL = `
    /*
      @name GetNotifications
      @param userIds -> (...)
    */
    SELECT payload, type FROM notifications WHERE id in :userIds;
    `;
      const queryStringTS = `
      const getNotifications = sql\`SELECT payload, type FROM notifications WHERE id in $userIds\`;
      `;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [
          {
            returnName: 'payload',
            columnName: 'payload',
            type: 'json',
            nullable: false,
          },
          {
            returnName: 'type',
            columnName: 'type',
            type: { name: 'PayloadType', enumValues: ['message', 'dynamite'] },
            nullable: false,
          },
        ],
        paramMetadata: {
          params: ['uuid'],
          mapping: [
            {
              name: 'userIds',
              type: ParameterTransform.Spread,
              assignedIndex: 1,
              required: false,
            },
          ],
        },
      };
      const typeSource = async (_: any) => mockTypes;
      const types = new TypeAllocator(TypeMapping());
      // Test out imports
      types.use(
        { name: 'PreparedQuery', from: '@pgtyped/runtime' },
        TypeScope.Return,
      );
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        { nonEmptyArrayParams: true, hungarianNotation: true } as ParsedConfig,
      );
      const expectedTypes = `import { PreparedQuery } from '@pgtyped/runtime';

export type PayloadType = 'dynamite' | 'message';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };\n`;

      expect(types.declaration('file.ts')).toEqual(expectedTypes);
      const expected = `/** 'GetNotifications' parameters type */
export interface IGetNotificationsParams {
  userIds: readonly [string | null | void, ...(string | null | void)[]];
}

/** 'GetNotifications' return type */
export interface IGetNotificationsResult {
  payload: Json;
  type: PayloadType;
}

/** 'GetNotifications' query type */
export interface IGetNotificationsQuery {
  params: IGetNotificationsParams;
  result: IGetNotificationsResult;
}\n\n`;
      expect(result).toEqual(expected);
    });

    test(`Required non-empty array parameters (${mode})`, async () => {
      const queryStringSQL = `
    /*
      @name GetNotifications
      @param userIds -> (...)
    */
    SELECT payload, type FROM notifications WHERE id in :userIds!;
    `;
      const queryStringTS = `
      const getNotifications = sql\`SELECT payload, type FROM notifications WHERE id in $userIds!\`;
      `;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [
          {
            returnName: 'payload',
            columnName: 'payload',
            type: 'json',
            nullable: false,
          },
          {
            returnName: 'type',
            columnName: 'type',
            type: { name: 'PayloadType', enumValues: ['message', 'dynamite'] },
            nullable: false,
          },
        ],
        paramMetadata: {
          params: ['uuid'],
          mapping: [
            {
              name: 'userIds',
              type: ParameterTransform.Spread,
              assignedIndex: 1,
              required: true,
            },
          ],
        },
      };
      const typeSource = async (_: any) => mockTypes;
      const types = new TypeAllocator(TypeMapping());
      // Test out imports
      types.use(
        { name: 'PreparedQuery', from: '@pgtyped/runtime' },
        TypeScope.Return,
      );
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        { nonEmptyArrayParams: true, hungarianNotation: true } as ParsedConfig,
      );
      const expectedTypes = `import { PreparedQuery } from '@pgtyped/runtime';

export type PayloadType = 'dynamite' | 'message';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };\n`;

      expect(types.declaration('file.ts')).toEqual(expectedTypes);
      const expected = `/** 'GetNotifications' parameters type */
export interface IGetNotificationsParams {
  userIds: readonly [string, ...(string)[]];
}

/** 'GetNotifications' return type */
export interface IGetNotificationsResult {
  payload: Json;
  type: PayloadType;
}

/** 'GetNotifications' query type */
export interface IGetNotificationsQuery {
  params: IGetNotificationsParams;
  result: IGetNotificationsResult;
}\n\n`;
      expect(result).toEqual(expected);
    });

    test(`Non-empty object spread insert (${mode})`, async () => {
      const queryStringSQL = `
    /*
      @name InsertNotifications
      @param notification -> ((payload, user_id, type)...)
    */
    INSERT INTO notifications (payload, user_id, type) VALUES :notification
    `;
      const queryStringTS = `const insertNotifications = sql\`INSERT INTO notifications (payload, user_id, type) VALUES $notification(payload, user_id, type)\`;`;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [],
        paramMetadata: {
          params: ['json', 'uuid', 'text'],
          mapping: [
            {
              name: 'notification',
              type: ParameterTransform.PickSpread,
              dict: {
                payload: {
                  name: 'payload',
                  assignedIndex: 1,
                  required: false,
                  type: ParameterTransform.Scalar,
                },
                user_id: {
                  name: 'user_id',
                  assignedIndex: 2,
                  required: false,
                  type: ParameterTransform.Scalar,
                },
                type: {
                  name: 'type',
                  assignedIndex: 3,
                  required: false,
                  type: ParameterTransform.Scalar,
                },
              },
            },
          ],
        },
      };
      const types = new TypeAllocator(TypeMapping());
      const typeSource = async (_: any) => mockTypes;
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        { nonEmptyArrayParams: true, hungarianNotation: true } as ParsedConfig,
      );
      const expected = `/** 'InsertNotifications' parameters type */
export interface IInsertNotificationsParams {
  notification: readonly [{
    payload: Json | null | void,
    user_id: string | null | void,
    type: string | null | void
  }, ...({
    payload: Json | null | void,
    user_id: string | null | void,
    type: string | null | void
  })[]];
}

/** 'InsertNotifications' return type */
export type IInsertNotificationsResult = void;

/** 'InsertNotifications' query type */
export interface IInsertNotificationsQuery {
  params: IInsertNotificationsParams;
  result: IInsertNotificationsResult;
}

`;
      expect(result).toEqual(expected);
    });

    test(`Columns without nullable info should be nullable (${mode})`, async () => {
      const queryStringSQL = `
    /* @name GetNotifications */
    SELECT payload, type FROM notifications WHERE id = :userId;
    `;
      const queryStringTS = `
      const getNotifications = sql\`SELECT payload, type FROM notifications WHERE id = $userId\`;
      `;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [
          {
            returnName: 'payload',
            columnName: 'payload',
            type: 'json',
          },
          {
            returnName: 'type',
            columnName: 'type',
            type: { name: 'PayloadType', enumValues: ['message', 'dynamite'] },
            nullable: false,
          },
        ],
        paramMetadata: {
          params: ['uuid'],
          mapping: [
            {
              name: 'userId',
              type: ParameterTransform.Scalar,
              required: false,
              assignedIndex: 1,
            },
          ],
        },
      };
      const typeSource = async (_: any) => mockTypes;
      const types = new TypeAllocator(TypeMapping());
      // Test out imports
      types.use(
        { name: 'PreparedQuery', from: '@pgtyped/runtime' },
        TypeScope.Return,
      );
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        partialConfig,
      );
      const expectedTypes = `import { PreparedQuery } from '@pgtyped/runtime';

export type PayloadType = 'dynamite' | 'message';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };\n`;

      expect(types.declaration('file.ts')).toEqual(expectedTypes);
      const expected = `/** 'GetNotifications' parameters type */
export interface IGetNotificationsParams {
  userId?: string | null | void;
}

/** 'GetNotifications' return type */
export interface IGetNotificationsResult {
  payload: Json | null;
  type: PayloadType;
}

/** 'GetNotifications' query type */
export interface IGetNotificationsQuery {
  params: IGetNotificationsParams;
  result: IGetNotificationsResult;
}\n\n`;
      expect(result).toEqual(expected);
    });

    test(`Columns with nullability hints (${mode})`, async () => {
      const queryStringSQL = `
    /* @name GetNotifications */
    SELECT payload as "payload!", type as "type?" FROM notifications WHERE id = :userId;
    `;
      const queryStringTS = `
      const getNotifications = sql\`SELECT payload as "payload!", type FROM notifications WHERE id = $userId\`;
      `;
      const queryString =
        mode === ProcessingMode.SQL ? queryStringSQL : queryStringTS;
      const mockTypes: IQueryTypes = {
        returnTypes: [
          {
            returnName: 'payload!',
            columnName: 'payload!',
            type: 'json',
          },
          {
            returnName: 'type?',
            columnName: 'type?',
            type: { name: 'PayloadType', enumValues: ['message', 'dynamite'] },
            nullable: false,
          },
        ],
        paramMetadata: {
          params: ['uuid'],
          mapping: [
            {
              name: 'userId',
              type: ParameterTransform.Scalar,
              required: false,
              assignedIndex: 1,
            },
          ],
        },
      };
      const typeSource = async (_: any) => mockTypes;
      const types = new TypeAllocator(TypeMapping());
      // Test out imports
      types.use(
        { name: 'PreparedQuery', from: '@pgtyped/runtime' },
        TypeScope.Return,
      );
      const result = await queryToTypeDeclarations(
        parsedQuery(mode, queryString),
        typeSource,
        types,
        partialConfig,
      );
      const expectedTypes = `import { PreparedQuery } from '@pgtyped/runtime';

export type PayloadType = 'dynamite' | 'message';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };\n`;

      expect(types.declaration('file.ts')).toEqual(expectedTypes);
      const expected = `/** 'GetNotifications' parameters type */
export interface IGetNotificationsParams {
  userId?: string | null | void;
}

/** 'GetNotifications' return type */
export interface IGetNotificationsResult {
  payload: Json;
  type: PayloadType | null;
}

/** 'GetNotifications' query type */
export interface IGetNotificationsQuery {
  params: IGetNotificationsParams;
  result: IGetNotificationsResult;
}\n\n`;
      expect(result).toEqual(expected);
    });
  });
});

test('comment escaping', () => {
  expect(escapeComment('simple comment')).toEqual('simple comment');
  expect(escapeComment('nested /* comment */')).toEqual(
    'nested /* comment *\\/',
  );
  expect(escapeComment('nested /* nested /* comment */ */')).toEqual(
    'nested /* nested /* comment *\\/ *\\/',
  );
});

test('interface generation with escaped keys', () => {
  const expected = `export interface ExplainResult {
  "QUERY PLAN": string;
}

`;
  const fields = [
    {
      fieldName: 'QUERY PLAN',
      fieldType: 'string',
    },
  ];
  const result = generateInterface('ExplainResult', fields);
  expect(result).toEqual(expected);
});

test('interface generation', () => {
  const expected = `export interface User {
  age: number;
  name: string;
}

`;
  const fields = [
    {
      fieldName: 'name',
      fieldType: 'string',
    },
    {
      fieldName: 'age',
      fieldType: 'number',
    },
  ];
  const result = generateInterface('User', fields);
  expect(result).toEqual(expected);
});

test(`Fail on anonymous column return type`, async () => {
  const queryString = `
    /* @name GetNotifications */
    SELECT COUNT(*) FROM notifications;
    `;
  const mockTypes: IQueryTypes = {
    returnTypes: [
      {
        returnName: '?column?',
        columnName: '?column?',
        type: 'integer',
      },
    ],
    paramMetadata: {
      params: [],
      mapping: [],
    },
  };
  const typeSource = async (_: any) => mockTypes;
  const types = new TypeAllocator(TypeMapping());
  // Test out imports
  types.use(
    { name: 'PreparedQuery', from: '@pgtyped/runtime' },
    TypeScope.Return,
  );
  const result = await queryToTypeDeclarations(
    parsedQuery(ProcessingMode.SQL, queryString),
    typeSource,
    types,
    partialConfig,
  );
  const expected = `/** Query 'GetNotifications' is invalid, so its result is assigned type 'never'.
 * Query contains an anonymous column. Consider giving the column an explicit name. */
export type IGetNotificationsResult = never;

/** Query 'GetNotifications' is invalid, so its parameters are assigned type 'never'.
 * Query contains an anonymous column. Consider giving the column an explicit name. */
export type IGetNotificationsParams = never;

`;
  expect(result).toEqual(expected);
});

test('should generate the correct SQL overload functions', async () => {
  const queryStringTS = `
      const getUsers = sql\`SELECT id from users\`;
      `;
  const query = parsedQuery(ProcessingMode.TS, queryStringTS);
  const typedQuery: TSTypedQuery = {
    mode: 'ts' as const,
    fileName: 'test.ts',
    query: {
      name: query.ast.name,
      ast: query.ast as TSQueryAST,
      queryTypeAlias: `I${pascalCase(query.ast.name)}Query`,
    },
    typeDeclaration: '',
  };
  const result = genTypedSQLOverloadFunctions('sqlFunc', [typedQuery]);
  const expected = `export function sqlFunc(s: \`SELECT id from users\`): ReturnType<typeof sourceSql<IGetUsersQuery>>;`;
  expect(result).toEqual(expected);
});

describe('enum value escaping', () => {
  test('escapes apostrophes in enum values', async () => {
    const queryString = `
    /* @name GetModels */
    SELECT model FROM cars;
    `;
    const mockTypes: IQueryTypes = {
      returnTypes: [
        {
          returnName: 'model',
          columnName: 'model',
          type: { name: 'ModelType', enumValues: ["car's", 'truck'] },
          nullable: false,
        },
      ],
      paramMetadata: {
        params: [],
        mapping: [],
      },
    };
    const typeSource = async (_: any) => mockTypes;
    const types = new TypeAllocator(TypeMapping());
    await queryToTypeDeclarations(
      parsedQuery(ProcessingMode.SQL, queryString),
      typeSource,
      types,
      partialConfig,
    );
    const expectedTypes = `export type ModelType = 'car\\'s' | 'truck';\n`;
    expect(types.declaration('file.ts')).toEqual(expectedTypes);
  });

  test('escapes backslashes in enum values', async () => {
    const queryString = `
    /* @name GetPaths */
    SELECT path FROM files;
    `;
    const mockTypes: IQueryTypes = {
      returnTypes: [
        {
          returnName: 'path',
          columnName: 'path',
          type: { name: 'PathType', enumValues: ['path\\dir', 'normal'] },
          nullable: false,
        },
      ],
      paramMetadata: {
        params: [],
        mapping: [],
      },
    };
    const typeSource = async (_: any) => mockTypes;
    const types = new TypeAllocator(TypeMapping());
    await queryToTypeDeclarations(
      parsedQuery(ProcessingMode.SQL, queryString),
      typeSource,
      types,
      partialConfig,
    );
    const expectedTypes = `export type PathType = 'normal' | 'path\\\\dir';\n`;
    expect(types.declaration('file.ts')).toEqual(expectedTypes);
  });

  test('escapes both apostrophes and backslashes in enum values', async () => {
    const queryString = `
    /* @name GetComplex */
    SELECT value FROM complex;
    `;
    const mockTypes: IQueryTypes = {
      returnTypes: [
        {
          returnName: 'value',
          columnName: 'value',
          type: { name: 'ComplexType', enumValues: ["it's\\here", 'simple'] },
          nullable: false,
        },
      ],
      paramMetadata: {
        params: [],
        mapping: [],
      },
    };
    const typeSource = async (_: any) => mockTypes;
    const types = new TypeAllocator(TypeMapping());
    await queryToTypeDeclarations(
      parsedQuery(ProcessingMode.SQL, queryString),
      typeSource,
      types,
      partialConfig,
    );
    const expectedTypes = `export type ComplexType = 'it\\'s\\\\here' | 'simple';\n`;
    expect(types.declaration('file.ts')).toEqual(expectedTypes);
  });
});
