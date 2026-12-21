/*
-- @name GetAllUsers
-- @param userNames -> (...)
-- @param user -> (name,age)
-- @param users -> ((name,age)...)
select * from $userNames;
select * from $books $filterById;
*/

lexer grammar QueryLexer;

@lexer::members {
    private commentDepth: number = 0;

    // True when the quote at the current position opens an escape string constant, E'...'.
    // In E'...' strings a backslash escapes the next character; in ordinary '...' strings it does not.
    private startsEscapeString(): boolean {
        const input = this.inputStream;
        // Gated predicates are evaluated before the rule consumes its first character.
        if (input.LA(2) !== 39 /* quote */) {
            return false;
        }
        const e = input.LA(1);
        if (e !== 69 /* 'E' */ && e !== 101 /* 'e' */) {
            return false;
        }
        const before = input.LA(-1);
        const identifierChar = (before >= 65 && before <= 90) || (before >= 97 && before <= 122)
            || (before >= 48 && before <= 57) || before === 95 || before >= 128;
        return !(identifierChar || before === 36);
    }
}

tokens { ID }

fragment QUOT: '\'';
fragment ID: [a-zA-Z_][a-zA-Z_0-9]*;

SID: ID -> type(ID);
LINE_COMMENT: '--' ~[\r\n]*;
OPEN_COMMENT: '/*' {this.commentDepth = 1;} -> mode(COMMENT);
SINGULAR_PARAM_MARK: '$';
PLURAL_PARAM_MARK: '$$';
COMMA: ',';
OB: '(';
CB: ')';
WORD: [a-zA-Z_0-9]+;
REQUIRED_MARK: '!';
SPECIAL: [\-+*/<>=~@#%^&|`?{}.[\]":]+;
EOF_STATEMENT: ';';
WSL     : [ \t\r\n]+ -> skip;
// ordinary string constants: a quote is escaped by doubling it, a backslash is an ordinary character
STRING: QUOT (QUOT QUOT | ~['])* QUOT;
// escape string constants: a backslash escapes the next character
ESCAPE_STRING: {this.startsEscapeString()}? [Ee] QUOT ('\\' . | QUOT QUOT | ~[\\'])* QUOT -> type(STRING);

mode COMMENT;
NESTED_OPEN_COMMENT: '/*' {this.commentDepth++;};
COMMENT_CLOSE: {this.commentDepth === 1}? '*/' {this.commentDepth = 0;} -> mode(DEFAULT_MODE);
NESTED_CLOSE_COMMENT: {this.commentDepth > 1}? '*/' {this.commentDepth--;};
COMMENT_TEXT: .;
