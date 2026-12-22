import { ParseErrorType, ParseEvent, ParseEventType } from '../sql/logger.js';

export enum ParamType {
  Scalar = 'scalar',
  Object = 'object',
  ScalarArray = 'scalar_array',
  ObjectArray = 'object_array',
}

export interface ParamKey {
  name: string;
  required: boolean;
}

export type ParamSelection =
  | {
      type: ParamType.Scalar;
    }
  | {
      type: ParamType.ScalarArray;
    }
  | {
      type: ParamType.Object | ParamType.ObjectArray;
      keys: ParamKey[];
    };

export interface Param {
  name: string;
  selection: ParamSelection;
  required: boolean;
  location: CodeInterval;
}

interface CodeInterval {
  a: number;
  b: number;
  line: number;
  col: number;
}

export interface Query {
  name: string;
  params: Param[];
  text: string;
}

export function assert(condition: any): asserts condition {
  if (!condition) {
    throw new Error('Assertion Failed');
  }
}

/*
 * Parser for queries written in `sql` tagged templates.
 *
 * A query is SQL text with parameters in it:
 *   $name, $name!            scalar parameter (`!` marks it required)
 *   $$name, $$name!          array parameter, spread as ($1, $2, ...)
 *   $name(a, b!)             object parameter, spread as ($1, $2)
 *   $$name(a, b!)            array of objects, spread as ($1, $2), ($3, $4), ...
 *
 * Everything else is copied as it is. The scanner reads SQL's lexical structure
 * so that parameters are only recognised in code:
 * - `-- ...` and `/* ... *\/` comments (nested, as in Postgres) are kept in the
 *   text, and nothing in them is a parameter, a string or the end of the query.
 * - '...' strings use '' for a quote; a backslash is an ordinary character.
 *   E'...' strings also accept backslash escapes.
 * - "..." identifiers use "" for a quote.
 * - $$...$$ and $tag$...$tag$ strings are dollar-quoted strings. `$$` followed
 *   directly by a name is an array parameter, not a dollar quote.
 * - `!=`, `!~`, `!~*`, `!~~` and `!~~*` right after a parameter are operators,
 *   not a required mark.
 * - One `;` may end the query; any other `;` is an error.
 */

const enum Token {
  Name,
  Dollar,
  DoubleDollar,
  OpenParen,
  CloseParen,
  Comma,
  Bang,
  Semicolon,
  Other,
}

interface ScannedToken {
  kind: Token;
  /** Index of the first character. */
  a: number;
  /** Index of the last character. */
  b: number;
  line: number;
  col: number;
}

const QUOTE = 39; // '
const DOUBLE_QUOTE = 34; // "
const DOLLAR = 36; // $
const BACKSLASH = 92; // \
const NEWLINE = 10; // \n
const DASH = 45; // -
const SLASH = 47; // /
const STAR = 42; // *
const BANG = 33; // !
const EQUALS = 61; // =
const TILDE = 126; // ~

function isNameStart(c: number) {
  return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;
}

function isNamePart(c: number) {
  return isNameStart(c) || (c >= 48 && c <= 57);
}

function isWhitespace(c: number) {
  return c === 32 || c === 9 || c === 10 || c === 13 || c === 12;
}

class Scanner {
  readonly tokens: ScannedToken[] = [];
  readonly events: ParseEvent[] = [];
  /** Index of the last character of the last token or comment. */
  lastTextEnd = -1;

  private pos = 0;
  private line = 1;
  private lineStart = 0;

  constructor(private readonly text: string) {}

  scan() {
    const { text } = this;
    const n = text.length;
    while (this.pos < n) {
      const c = text.charCodeAt(this.pos);
      if (isWhitespace(c)) {
        this.skip(1);
      } else if (c === DASH && text.charCodeAt(this.pos + 1) === DASH) {
        this.lineComment();
      } else if (c === SLASH && text.charCodeAt(this.pos + 1) === STAR) {
        this.blockComment();
      } else if (c === QUOTE) {
        this.quoted(QUOTE, false, 'string');
      } else if (c === DOUBLE_QUOTE) {
        this.quoted(DOUBLE_QUOTE, false, 'quoted identifier');
      } else if (c === DOLLAR) {
        this.dollar();
      } else if (isNameStart(c)) {
        this.name();
      } else if (c === 40) {
        this.token(Token.OpenParen, 1);
      } else if (c === 41) {
        this.token(Token.CloseParen, 1);
      } else if (c === 44) {
        this.token(Token.Comma, 1);
      } else if (c === BANG) {
        this.token(Token.Bang, 1);
      } else if (c === 59) {
        this.token(Token.Semicolon, 1);
      } else {
        this.token(Token.Other, 1);
      }
    }
    return this;
  }

  error(text: string, a: number, b: number, line: number, col: number) {
    this.events.push({
      type: ParseEventType.Error,
      critical: true,
      message: {
        type: ParseErrorType.ParseError,
        text: `Parse error: ${text}`,
      },
      location: { a, b, line, col },
    });
  }

  private token(kind: Token, length: number) {
    const a = this.pos;
    this.tokens.push({
      kind,
      a,
      b: a + length - 1,
      line: this.line,
      col: a - this.lineStart,
    });
    this.skip(length);
    this.lastTextEnd = a + length - 1;
  }

  /** Moves past `length` characters, counting the lines they end. */
  private skip(length: number) {
    const end = Math.min(this.pos + length, this.text.length);
    for (let i = this.pos; i < end; i++) {
      if (this.text.charCodeAt(i) === NEWLINE) {
        this.line++;
        this.lineStart = i + 1;
      }
    }
    this.pos = end;
  }

  /** Copied text that is not a token: a comment or a string. */
  private span(end: number) {
    this.skip(end - this.pos);
    this.lastTextEnd = end - 1;
  }

  private unterminated(what: string, a: number, line: number, col: number) {
    this.error(`unterminated ${what}`, a, this.text.length - 1, line, col);
    this.span(this.text.length);
  }

  private lineComment() {
    const end = this.text.indexOf('\n', this.pos + 2);
    this.span(end === -1 ? this.text.length : end);
  }

  private blockComment() {
    const { text } = this;
    const a = this.pos;
    const line = this.line;
    const col = a - this.lineStart;
    let depth = 1;
    let i = a + 2;
    while (i < text.length) {
      const c = text.charCodeAt(i);
      if (c === SLASH && text.charCodeAt(i + 1) === STAR) {
        depth++;
        i += 2;
      } else if (c === STAR && text.charCodeAt(i + 1) === SLASH) {
        i += 2;
        if (--depth === 0) {
          this.span(i);
          return;
        }
      } else {
        i++;
      }
    }
    this.unterminated('comment', a, line, col);
  }

  /** '...' or "...", where a doubled quote stands for one. */
  private quoted(quote: number, backslashEscapes: boolean, what: string) {
    const { text } = this;
    const a = this.pos;
    const line = this.line;
    const col = a - this.lineStart;
    let i = this.text.charCodeAt(a) === quote ? a + 1 : a + 2; // E'
    while (i < text.length) {
      const c = text.charCodeAt(i);
      if (backslashEscapes && c === BACKSLASH) {
        i += 2;
      } else if (c === quote) {
        if (text.charCodeAt(i + 1) !== quote) {
          this.span(i + 1);
          return;
        }
        i += 2;
      } else {
        i++;
      }
    }
    this.unterminated(what, a, line, col);
  }

  private name() {
    const { text } = this;
    let end = this.pos + 1;
    while (end < text.length && isNamePart(text.charCodeAt(end))) {
      end++;
    }
    const c = text.charCodeAt(this.pos);
    if (
      end === this.pos + 1 &&
      (c === 69 || c === 101) && // E or e
      text.charCodeAt(end) === QUOTE
    ) {
      this.quoted(QUOTE, true, 'string');
      return;
    }
    this.token(Token.Name, end - this.pos);
  }

  private dollar() {
    const { text } = this;
    const a = this.pos;
    const next = text.charCodeAt(a + 1);
    if (next === DOLLAR) {
      // `$$name` is an array parameter. Anything else is a dollar quote.
      if (isNameStart(text.charCodeAt(a + 2))) {
        this.token(Token.DoubleDollar, 2);
      } else {
        this.dollarQuote('$$');
      }
      return;
    }
    if (isNameStart(next)) {
      let end = a + 2;
      while (end < text.length && isNamePart(text.charCodeAt(end))) {
        end++;
      }
      // `$tag$ ... $tag$` is a dollar quote when the closing tag exists.
      if (text.charCodeAt(end) === DOLLAR) {
        const tag = text.slice(a, end + 1);
        if (text.indexOf(tag, end + 1) !== -1) {
          this.dollarQuote(tag);
          return;
        }
      }
    }
    this.token(Token.Dollar, 1);
  }

  private dollarQuote(tag: string) {
    const a = this.pos;
    const line = this.line;
    const col = a - this.lineStart;
    const close = this.text.indexOf(tag, a + tag.length);
    if (close === -1) {
      this.unterminated('dollar-quoted string', a, line, col);
      return;
    }
    this.span(close + tag.length);
  }
}

class Parser {
  readonly params: Param[] = [];
  private i = 0;

  constructor(
    private readonly text: string,
    private readonly tokens: ScannedToken[],
    private readonly scanner: Scanner,
  ) {}

  parse() {
    const { tokens } = this;
    while (this.i < tokens.length) {
      const token = tokens[this.i];
      if (token.kind === Token.Dollar || token.kind === Token.DoubleDollar) {
        this.param(token);
      } else {
        if (token.kind === Token.Semicolon) {
          this.fail(
            token,
            "unexpected ';': a query can only hold one statement",
          );
        }
        this.i++;
      }
    }
  }

  private fail(token: ScannedToken, message: string) {
    this.scanner.error(message, token.a, token.b, token.line, token.col);
  }

  private param(mark: ScannedToken) {
    const { tokens } = this;
    const isArray = mark.kind === Token.DoubleDollar;
    const nameToken = tokens[this.i + 1];
    if (
      nameToken === undefined ||
      nameToken.kind !== Token.Name ||
      nameToken.a !== mark.b + 1
    ) {
      this.fail(
        mark,
        `expected a parameter name after '${isArray ? '$$' : '$'}'`,
      );
      this.i++;
      return;
    }
    const name = this.tokenText(nameToken);
    this.i += 2;

    if (tokens[this.i]?.kind === Token.OpenParen) {
      const keys = this.pickKeys();
      if (keys === null) {
        this.fail(mark, `malformed key list in parameter '${name}'`);
        return;
      }
      this.params.push({
        name,
        selection: {
          type: isArray ? ParamType.ObjectArray : ParamType.Object,
          keys,
        },
        location: this.location(mark, tokens[this.i - 1]),
      } as Param);
      return;
    }

    let last = nameToken;
    let required = false;
    const bang = tokens[this.i];
    if (bang?.kind === Token.Bang && !this.isOperator(bang)) {
      required = true;
      last = bang;
      this.i++;
    }
    this.params.push({
      name,
      required,
      location: this.location(mark, last),
      selection: {
        type: isArray ? ParamType.ScalarArray : ParamType.Scalar,
      },
    });
  }

  /** Reads `(key, key!, ...)`, starting at the open parenthesis. */
  private pickKeys(): ParamKey[] | null {
    const { tokens } = this;
    const keys: ParamKey[] = [];
    this.i++; // (
    for (;;) {
      const token = tokens[this.i];
      if (token === undefined) {
        return null;
      }
      if (token.kind === Token.CloseParen) {
        this.i++;
        return keys.length > 0 ? keys : null;
      }
      if (token.kind !== Token.Name) {
        return null;
      }
      const required = tokens[this.i + 1]?.kind === Token.Bang;
      keys.push({ name: this.tokenText(token), required });
      this.i += required ? 2 : 1;
      const separator = tokens[this.i];
      if (separator?.kind === Token.Comma) {
        this.i++;
      } else if (separator?.kind !== Token.CloseParen) {
        return null;
      }
    }
  }

  /** `!=`, `!~`, `!~*`, `!~~`, `!~~*` */
  private isOperator(bang: ScannedToken) {
    const c = this.text.charCodeAt(bang.a + 1);
    return c === EQUALS || c === TILDE;
  }

  private tokenText(token: ScannedToken) {
    return this.text.slice(token.a, token.b + 1);
  }

  private location(first: ScannedToken, last: ScannedToken): CodeInterval {
    return { a: first.a, b: last.b, line: first.line, col: first.col };
  }
}

function parseText(
  text: string,
  queryName: string = 'query',
): { query: Query; events: ParseEvent[] } {
  const scanner = new Scanner(text).scan();
  const { tokens } = scanner;

  // One `;` may end the query. It is left out of the text, and so is anything
  // after it (only comments can follow it).
  let textEnd = scanner.lastTextEnd;
  const last = tokens[tokens.length - 1];
  if (last !== undefined && last.kind === Token.Semicolon) {
    tokens.pop();
    textEnd = lastNonWhitespaceBefore(text, last.a);
  }

  const parser = new Parser(text, tokens, scanner);
  parser.parse();

  return {
    query: {
      name: queryName,
      params: parser.params,
      text: text.slice(0, textEnd + 1),
    },
    events: scanner.events,
  };
}

/** Index of the last character before `limit` that is not whitespace, or -1. */
function lastNonWhitespaceBefore(text: string, limit: number) {
  let i = limit - 1;
  while (i >= 0 && isWhitespace(text.charCodeAt(i))) {
    i--;
  }
  return i;
}

export default parseText;
