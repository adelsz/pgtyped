/*
-- @name GetAllUsers
-- @param userNames -> (...)
-- @param user -> (name,age)
-- @param users -> ((name,age)...)
select * from $userNames;
select * from $books $filterById;
*/

lexer grammar SQLLexer;

@lexer::members {
    private commentDepth: number = 0;

    // Reads one character and keeps the lexer's line and column counters in step.
    private consumeChar(): number {
        const c = this.inputStream.LA(1);
        if (c === -1) {
            return c;
        }
        this.inputStream.consume();
        if (c === 10 /* '\n' */) {
            this.line++;
            this.charPositionInLine = 0;
        }
        else {
            this.charPositionInLine++;
        }
        return c;
    }

    private isTagStart(c: number): boolean {
        return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c >= 128;
    }

    private isTagChar(c: number): boolean {
        return this.isTagStart(c) || (c >= 48 && c <= 57);
    }

    // True when the input at the current position starts a dollar-quoted string
    // that is closed later in the input.
    private startsDollarQuotedString(): boolean {
        const input = this.inputStream;
        if (input.LA(1) !== 36 /* '$' */) {
            return false;
        }
        let i = 2;
        if (input.LA(i) !== 36) {
            if (!this.isTagStart(input.LA(i))) {
                return false;
            }
            do {
                i++;
            } while (this.isTagChar(input.LA(i)));
            if (input.LA(i) !== 36) {
                return false;
            }
        }
        let delimiter = '';
        for (let k = 1; k <= i; k++) {
            delimiter += String.fromCharCode(input.LA(k));
        }
        // Look for the same delimiter after the opening one.
        for (let j = i + 1; input.LA(j) !== -1; j++) {
            if (input.LA(j) !== 36) {
                continue;
            }
            let matches = true;
            for (let k = 1; k < delimiter.length; k++) {
                if (input.LA(j + k) !== delimiter.charCodeAt(k)) {
                    matches = false;
                    break;
                }
            }
            if (matches) {
                return true;
            }
        }
        return false;
    }

    // Called after the opening delimiter was consumed. Consumes the body and the closing delimiter.
    private consumeDollarQuotedBody(): void {
        const delimiter = this.text;
        while (true) {
            const c = this.consumeChar();
            if (c === -1) {
                return;
            }
            if (c !== 36 /* '$' */) {
                continue;
            }
            let matches = true;
            for (let k = 1; k < delimiter.length; k++) {
                if (this.inputStream.LA(k) !== delimiter.charCodeAt(k)) {
                    matches = false;
                    break;
                }
            }
            if (matches) {
                for (let k = 1; k < delimiter.length; k++) {
                    this.consumeChar();
                }
                return;
            }
        }
    }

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
        // The E must not be the tail of an identifier, a dollar-quoted delimiter or a parameter.
        return !(this.isTagChar(before) || before === 36);
    }
}

tokens { ID }

fragment QUOT: '\'';
fragment ID: [a-zA-Z_][a-zA-Z_0-9]*;
fragment DOLLAR_TAG: [a-zA-Z_-￿] [a-zA-Z_0-9-￿]*;

LINE_COMMENT: '--' ~[\r\n]* '\r'? '\n';
OPEN_COMMENT: '/*' {this.commentDepth = 1;} -> mode(COMMENT);
SID: ID -> type(ID);
S_REQUIRED_MARK: '!';
WORD: [a-zA-Z_0-9]+;
SPECIAL: [\-+*/<>=~@#%^&|`?(){},.[\]"]+ -> type(WORD);
DOLLAR: '$' -> type(WORD);
EOF_STATEMENT: ';';
WSL     : [ \t\r\n]+ -> skip;
// ordinary string constants: a quote is escaped by doubling it, a backslash is an ordinary character
STRING: QUOT (QUOT QUOT | ~['])* QUOT;
// escape string constants: a backslash escapes the next character
ESCAPE_STRING: {this.startsEscapeString()}? [Ee] QUOT ('\\' . | QUOT QUOT | ~[\\'])* QUOT -> type(STRING);
// The opening delimiter is part of the rule, so a dollar-quoted string is longer than a lone '$'.
// Lexer actions run only after the token has been chosen, so they cannot make the token longer.
DOLLAR_STRING
    : {this.startsDollarQuotedString()}? DOLLAR DOLLAR {this.consumeDollarQuotedBody();}
    | {this.startsDollarQuotedString()}? DOLLAR DOLLAR_TAG DOLLAR {this.consumeDollarQuotedBody();}
    ;
PARAM_MARK: ':';
CAST: '::' -> type(WORD);

mode COMMENT;
CID: ID -> type(ID);
WS     : [ \t\r\n]+ -> skip;
TRANSFORM_ARROW: '->';
SPREAD: '...';
NAME_TAG  :  '@name';
TYPE_TAG  :  '@param';
OB: '(';
CB: ')';
COMMA: ',';
C_REQUIRED_MARK: '!';
ANY: .+?;
NESTED_OPEN_COMMENT: '/*' {this.commentDepth++;};
CLOSE_COMMENT: {this.commentDepth === 1}? '*/' {this.commentDepth = 0;} -> mode(DEFAULT_MODE);
NESTED_CLOSE_COMMENT: {this.commentDepth > 1}? '*/' {this.commentDepth--;};
