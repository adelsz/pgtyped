// Generated from src/loader/sql/grammar/SQLLexer.g4 by ANTLR 4.9.0-SNAPSHOT


import { ATN } from "antlr4ts/atn/ATN.js";
import { ATNDeserializer } from "antlr4ts/atn/ATNDeserializer.js";
import { CharStream } from "antlr4ts/CharStream.js";
import { Lexer } from "antlr4ts/Lexer.js";
import { LexerATNSimulator } from "antlr4ts/atn/LexerATNSimulator.js";
import { NotNull } from "antlr4ts/Decorators.js";
import { Override } from "antlr4ts/Decorators.js";
import { RuleContext } from "antlr4ts/RuleContext.js";
import { Vocabulary } from "antlr4ts/Vocabulary.js";
import { VocabularyImpl } from "antlr4ts/VocabularyImpl.js";

import * as Utils from "antlr4ts/misc/Utils.js";


export class SQLLexer extends Lexer {
	public static readonly ID = 1;
	public static readonly LINE_COMMENT = 2;
	public static readonly OPEN_COMMENT = 3;
	public static readonly S_REQUIRED_MARK = 4;
	public static readonly WORD = 5;
	public static readonly EOF_STATEMENT = 6;
	public static readonly WSL = 7;
	public static readonly STRING = 8;
	public static readonly DOLLAR_STRING = 9;
	public static readonly PARAM_MARK = 10;
	public static readonly WS = 11;
	public static readonly TRANSFORM_ARROW = 12;
	public static readonly SPREAD = 13;
	public static readonly NAME_TAG = 14;
	public static readonly TYPE_TAG = 15;
	public static readonly OB = 16;
	public static readonly CB = 17;
	public static readonly COMMA = 18;
	public static readonly C_REQUIRED_MARK = 19;
	public static readonly ANY = 20;
	public static readonly NESTED_OPEN_COMMENT = 21;
	public static readonly CLOSE_COMMENT = 22;
	public static readonly NESTED_CLOSE_COMMENT = 23;
	public static readonly DOLLAR = 24;
	public static readonly CAST = 25;
	public static readonly COMMENT = 1;

	// tslint:disable:no-trailing-whitespace
	public static readonly channelNames: string[] = [
		"DEFAULT_TOKEN_CHANNEL", "HIDDEN",
	];

	// tslint:disable:no-trailing-whitespace
	public static readonly modeNames: string[] = [
		"DEFAULT_MODE", "COMMENT",
	];

	public static readonly ruleNames: string[] = [
		"QUOT", "ID", "DOLLAR_TAG", "LINE_COMMENT", "OPEN_COMMENT", "SID", "S_REQUIRED_MARK", 
		"WORD", "SPECIAL", "DOLLAR", "EOF_STATEMENT", "WSL", "STRING", "ESCAPE_STRING", 
		"DOLLAR_STRING", "PARAM_MARK", "CAST", "CID", "WS", "TRANSFORM_ARROW", 
		"SPREAD", "NAME_TAG", "TYPE_TAG", "OB", "CB", "COMMA", "C_REQUIRED_MARK", 
		"ANY", "NESTED_OPEN_COMMENT", "CLOSE_COMMENT", "NESTED_CLOSE_COMMENT",
	];

	private static readonly _LITERAL_NAMES: Array<string | undefined> = [
		undefined, undefined, undefined, undefined, undefined, undefined, "';'", 
		undefined, undefined, undefined, "':'", undefined, "'->'", "'...'", "'@name'", 
		"'@param'", "'('", "')'", "','", undefined, undefined, "'/*'", undefined, 
		undefined, "'$'", "'::'",
	];
	private static readonly _SYMBOLIC_NAMES: Array<string | undefined> = [
		undefined, "ID", "LINE_COMMENT", "OPEN_COMMENT", "S_REQUIRED_MARK", "WORD", 
		"EOF_STATEMENT", "WSL", "STRING", "DOLLAR_STRING", "PARAM_MARK", "WS", 
		"TRANSFORM_ARROW", "SPREAD", "NAME_TAG", "TYPE_TAG", "OB", "CB", "COMMA", 
		"C_REQUIRED_MARK", "ANY", "NESTED_OPEN_COMMENT", "CLOSE_COMMENT", "NESTED_CLOSE_COMMENT", 
		"DOLLAR", "CAST",
	];
	public static readonly VOCABULARY: Vocabulary = new VocabularyImpl(SQLLexer._LITERAL_NAMES, SQLLexer._SYMBOLIC_NAMES, []);

	// @Override
	// @NotNull
	public get vocabulary(): Vocabulary {
		return SQLLexer.VOCABULARY;
	}
	// tslint:enable:no-trailing-whitespace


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


	constructor(input: CharStream) {
		super(input);
		this._interp = new LexerATNSimulator(SQLLexer._ATN, this);
	}

	// @Override
	public get grammarFileName(): string { return "SQLLexer.g4"; }

	// @Override
	public get ruleNames(): string[] { return SQLLexer.ruleNames; }

	// @Override
	public get serializedATN(): string { return SQLLexer._serializedATN; }

	// @Override
	public get channelNames(): string[] { return SQLLexer.channelNames; }

	// @Override
	public get modeNames(): string[] { return SQLLexer.modeNames; }

	// @Override
	public action(_localctx: RuleContext, ruleIndex: number, actionIndex: number): void {
		switch (ruleIndex) {
		case 4:
			this.OPEN_COMMENT_action(_localctx, actionIndex);
			break;

		case 14:
			this.DOLLAR_STRING_action(_localctx, actionIndex);
			break;

		case 28:
			this.NESTED_OPEN_COMMENT_action(_localctx, actionIndex);
			break;

		case 29:
			this.CLOSE_COMMENT_action(_localctx, actionIndex);
			break;

		case 30:
			this.NESTED_CLOSE_COMMENT_action(_localctx, actionIndex);
			break;
		}
	}
	private OPEN_COMMENT_action(_localctx: RuleContext, actionIndex: number): void {
		switch (actionIndex) {
		case 0:
			this.commentDepth = 1;
			break;
		}
	}
	private DOLLAR_STRING_action(_localctx: RuleContext, actionIndex: number): void {
		switch (actionIndex) {
		case 1:
			this.consumeDollarQuotedBody();
			break;

		case 2:
			this.consumeDollarQuotedBody();
			break;
		}
	}
	private NESTED_OPEN_COMMENT_action(_localctx: RuleContext, actionIndex: number): void {
		switch (actionIndex) {
		case 3:
			this.commentDepth++;
			break;
		}
	}
	private CLOSE_COMMENT_action(_localctx: RuleContext, actionIndex: number): void {
		switch (actionIndex) {
		case 4:
			this.commentDepth = 0;
			break;
		}
	}
	private NESTED_CLOSE_COMMENT_action(_localctx: RuleContext, actionIndex: number): void {
		switch (actionIndex) {
		case 5:
			this.commentDepth--;
			break;
		}
	}
	// @Override
	public sempred(_localctx: RuleContext, ruleIndex: number, predIndex: number): boolean {
		switch (ruleIndex) {
		case 13:
			return this.ESCAPE_STRING_sempred(_localctx, predIndex);

		case 14:
			return this.DOLLAR_STRING_sempred(_localctx, predIndex);

		case 29:
			return this.CLOSE_COMMENT_sempred(_localctx, predIndex);

		case 30:
			return this.NESTED_CLOSE_COMMENT_sempred(_localctx, predIndex);
		}
		return true;
	}
	private ESCAPE_STRING_sempred(_localctx: RuleContext, predIndex: number): boolean {
		switch (predIndex) {
		case 0:
			return this.startsEscapeString();
		}
		return true;
	}
	private DOLLAR_STRING_sempred(_localctx: RuleContext, predIndex: number): boolean {
		switch (predIndex) {
		case 1:
			return this.startsDollarQuotedString();

		case 2:
			return this.startsDollarQuotedString();
		}
		return true;
	}
	private CLOSE_COMMENT_sempred(_localctx: RuleContext, predIndex: number): boolean {
		switch (predIndex) {
		case 3:
			return this.commentDepth === 1;
		}
		return true;
	}
	private NESTED_CLOSE_COMMENT_sempred(_localctx: RuleContext, predIndex: number): boolean {
		switch (predIndex) {
		case 4:
			return this.commentDepth > 1;
		}
		return true;
	}

	public static readonly _serializedATN: string =
		"\x03\uC91D\uCABA\u058D\uAFBA\u4F53\u0607\uEA8B\uC241\x02\x1B\xF7\b\x01" +
		"\b\x01\x04\x02\t\x02\x04\x03\t\x03\x04\x04\t\x04\x04\x05\t\x05\x04\x06" +
		"\t\x06\x04\x07\t\x07\x04\b\t\b\x04\t\t\t\x04\n\t\n\x04\v\t\v\x04\f\t\f" +
		"\x04\r\t\r\x04\x0E\t\x0E\x04\x0F\t\x0F\x04\x10\t\x10\x04\x11\t\x11\x04" +
		"\x12\t\x12\x04\x13\t\x13\x04\x14\t\x14\x04\x15\t\x15\x04\x16\t\x16\x04" +
		"\x17\t\x17\x04\x18\t\x18\x04\x19\t\x19\x04\x1A\t\x1A\x04\x1B\t\x1B\x04" +
		"\x1C\t\x1C\x04\x1D\t\x1D\x04\x1E\t\x1E\x04\x1F\t\x1F\x04 \t \x03\x02\x03" +
		"\x02\x03\x03\x03\x03\x07\x03G\n\x03\f\x03\x0E\x03J\v\x03\x03\x04\x03\x04" +
		"\x07\x04N\n\x04\f\x04\x0E\x04Q\v\x04\x03\x05\x03\x05\x03\x05\x03\x05\x07" +
		"\x05W\n\x05\f\x05\x0E\x05Z\v\x05\x03\x05\x05\x05]\n\x05\x03\x05\x03\x05" +
		"\x03\x06\x03\x06\x03\x06\x03\x06\x03\x06\x03\x06\x03\x06\x03\x07\x03\x07" +
		"\x03\x07\x03\x07\x03\b\x03\b\x03\t\x06\to\n\t\r\t\x0E\tp\x03\n\x06\nt" +
		"\n\n\r\n\x0E\nu\x03\n\x03\n\x03\v\x03\v\x03\v\x03\v\x03\f\x03\f\x03\r" +
		"\x06\r\x81\n\r\r\r\x0E\r\x82\x03\r\x03\r\x03\x0E\x03\x0E\x03\x0E\x03\x0E" +
		"\x03\x0E\x07\x0E\x8C\n\x0E\f\x0E\x0E\x0E\x8F\v\x0E\x03\x0E\x03\x0E\x03" +
		"\x0F\x03\x0F\x03\x0F\x03\x0F\x03\x0F\x03\x0F\x03\x0F\x03\x0F\x03\x0F\x07" +
		"\x0F\x9C\n\x0F\f\x0F\x0E\x0F\x9F\v\x0F\x03\x0F\x03\x0F\x03\x0F\x03\x0F" +
		"\x03\x10\x03\x10\x03\x10\x03\x10\x03\x10\x03\x10\x03\x10\x03\x10\x03\x10" +
		"\x03\x10\x03\x10\x05\x10\xB0\n\x10\x03\x11\x03\x11\x03\x12\x03\x12\x03" +
		"\x12\x03\x12\x03\x12\x03\x13\x03\x13\x03\x13\x03\x13\x03\x14\x06\x14\xBE" +
		"\n\x14\r\x14\x0E\x14\xBF\x03\x14\x03\x14\x03\x15\x03\x15\x03\x15\x03\x16" +
		"\x03\x16\x03\x16\x03\x16\x03\x17\x03\x17\x03\x17\x03\x17\x03\x17\x03\x17" +
		"\x03\x18\x03\x18\x03\x18\x03\x18\x03\x18\x03\x18\x03\x18\x03\x19\x03\x19" +
		"\x03\x1A\x03\x1A\x03\x1B\x03\x1B\x03\x1C\x03\x1C\x03\x1D\x06\x1D\xE1\n" +
		"\x1D\r\x1D\x0E\x1D\xE2\x03\x1E\x03\x1E\x03\x1E\x03\x1E\x03\x1E\x03\x1F" +
		"\x03\x1F\x03\x1F\x03\x1F\x03\x1F\x03\x1F\x03\x1F\x03\x1F\x03 \x03 \x03" +
		" \x03 \x03 \x03 \x03\xE2\x02\x02!\x04\x02\x02\x06\x02\x03\b\x02\x02\n" +
		"\x02\x04\f\x02\x05\x0E\x02\x02\x10\x02\x06\x12\x02\x07\x14\x02\x02\x16" +
		"\x02\x1A\x18\x02\b\x1A\x02\t\x1C\x02\n\x1E\x02\x02 \x02\v\"\x02\f$\x02" +
		"\x1B&\x02\x02(\x02\r*\x02\x0E,\x02\x0F.\x02\x100\x02\x112\x02\x124\x02" +
		"\x136\x02\x148\x02\x15:\x02\x16<\x02\x17>\x02\x18@\x02\x19\x04\x02\x03" +
		"\f\x05\x02C\\aac|\x06\x022;C\\aac|\x06\x02C\\aac|\x82\x01\x07\x022;C\\" +
		"aac|\x82\x01\x04\x02\f\f\x0F\x0F\n\x02$%\'(*1>B]]_`bb}\x80\x05\x02\v\f" +
		"\x0F\x0F\"\"\x03\x02))\x04\x02GGgg\x04\x02))^^\x02\u0101\x02\n\x03\x02" +
		"\x02\x02\x02\f\x03\x02\x02\x02\x02\x0E\x03\x02\x02\x02\x02\x10\x03\x02" +
		"\x02\x02\x02\x12\x03\x02\x02\x02\x02\x14\x03\x02\x02\x02\x02\x16\x03\x02" +
		"\x02\x02\x02\x18\x03\x02\x02\x02\x02\x1A\x03\x02\x02\x02\x02\x1C\x03\x02" +
		"\x02\x02\x02\x1E\x03\x02\x02\x02\x02 \x03\x02\x02\x02\x02\"\x03\x02\x02" +
		"\x02\x02$\x03\x02\x02\x02\x03&\x03\x02\x02\x02\x03(\x03\x02\x02\x02\x03" +
		"*\x03\x02\x02\x02\x03,\x03\x02\x02\x02\x03.\x03\x02\x02\x02\x030\x03\x02" +
		"\x02\x02\x032\x03\x02\x02\x02\x034\x03\x02\x02\x02\x036\x03\x02\x02\x02" +
		"\x038\x03\x02\x02\x02\x03:\x03\x02\x02\x02\x03<\x03\x02\x02\x02\x03>\x03" +
		"\x02\x02\x02\x03@\x03\x02\x02\x02\x04B\x03\x02\x02\x02\x06D\x03\x02\x02" +
		"\x02\bK\x03\x02\x02\x02\nR\x03\x02\x02\x02\f`\x03\x02\x02\x02\x0Eg\x03" +
		"\x02\x02\x02\x10k\x03\x02\x02\x02\x12n\x03\x02\x02\x02\x14s\x03\x02\x02" +
		"\x02\x16y\x03\x02\x02\x02\x18}\x03\x02\x02\x02\x1A\x80\x03\x02\x02\x02" +
		"\x1C\x86\x03\x02\x02\x02\x1E\x92\x03\x02\x02\x02 \xAF\x03\x02\x02\x02" +
		"\"\xB1\x03\x02\x02\x02$\xB3\x03\x02\x02\x02&\xB8\x03\x02\x02\x02(\xBD" +
		"\x03\x02\x02\x02*\xC3\x03\x02\x02\x02,\xC6\x03\x02\x02\x02.\xCA\x03\x02" +
		"\x02\x020\xD0\x03\x02\x02\x022\xD7\x03\x02\x02\x024\xD9\x03\x02\x02\x02" +
		"6\xDB\x03\x02\x02\x028\xDD\x03\x02\x02\x02:\xE0\x03\x02\x02\x02<\xE4\x03" +
		"\x02\x02\x02>\xE9\x03\x02\x02\x02@\xF1\x03\x02\x02\x02BC\x07)\x02\x02" +
		"C\x05\x03\x02\x02\x02DH\t\x02\x02\x02EG\t\x03\x02\x02FE\x03\x02\x02\x02" +
		"GJ\x03\x02\x02\x02HF\x03\x02\x02\x02HI\x03\x02\x02\x02I\x07\x03\x02\x02" +
		"\x02JH\x03\x02\x02\x02KO\t\x04\x02\x02LN\t\x05\x02\x02ML\x03\x02\x02\x02" +
		"NQ\x03\x02\x02\x02OM\x03\x02\x02\x02OP\x03\x02\x02\x02P\t\x03\x02\x02" +
		"\x02QO\x03\x02\x02\x02RS\x07/\x02\x02ST\x07/\x02\x02TX\x03\x02\x02\x02" +
		"UW\n\x06\x02\x02VU\x03\x02\x02\x02WZ\x03\x02\x02\x02XV\x03\x02\x02\x02" +
		"XY\x03\x02\x02\x02Y\\\x03\x02\x02\x02ZX\x03\x02\x02\x02[]\x07\x0F\x02" +
		"\x02\\[\x03\x02\x02\x02\\]\x03\x02\x02\x02]^\x03\x02\x02\x02^_\x07\f\x02" +
		"\x02_\v\x03\x02\x02\x02`a\x071\x02\x02ab\x07,\x02\x02bc\x03\x02\x02\x02" +
		"cd\b\x06\x02\x02de\x03\x02\x02\x02ef\b\x06\x03\x02f\r\x03\x02\x02\x02" +
		"gh\x05\x06\x03\x02hi\x03\x02\x02\x02ij\b\x07\x04\x02j\x0F\x03\x02\x02" +
		"\x02kl\x07#\x02\x02l\x11\x03\x02\x02\x02mo\t\x03\x02\x02nm\x03\x02\x02" +
		"\x02op\x03\x02\x02\x02pn\x03\x02\x02\x02pq\x03\x02\x02\x02q\x13\x03\x02" +
		"\x02\x02rt\t\x07\x02\x02sr\x03\x02\x02\x02tu\x03\x02\x02\x02us\x03\x02" +
		"\x02\x02uv\x03\x02\x02\x02vw\x03\x02\x02\x02wx\b\n\x05\x02x\x15\x03\x02" +
		"\x02\x02yz\x07&\x02\x02z{\x03\x02\x02\x02{|\b\v\x05\x02|\x17\x03\x02\x02" +
		"\x02}~\x07=\x02\x02~\x19\x03\x02\x02\x02\x7F\x81\t\b\x02\x02\x80\x7F\x03" +
		"\x02\x02\x02\x81\x82\x03\x02\x02\x02\x82\x80\x03\x02\x02\x02\x82\x83\x03" +
		"\x02\x02\x02\x83\x84\x03\x02\x02\x02\x84\x85\b\r\x06\x02\x85\x1B\x03\x02" +
		"\x02\x02\x86\x8D\x05\x04\x02\x02\x87\x88\x05\x04\x02\x02\x88\x89\x05\x04" +
		"\x02\x02\x89\x8C\x03\x02\x02\x02\x8A\x8C\n\t\x02\x02\x8B\x87\x03\x02\x02" +
		"\x02\x8B\x8A\x03\x02\x02\x02\x8C\x8F\x03\x02\x02\x02\x8D\x8B\x03\x02\x02" +
		"\x02\x8D\x8E\x03\x02\x02\x02\x8E\x90\x03\x02\x02\x02\x8F\x8D\x03\x02\x02" +
		"\x02\x90\x91\x05\x04\x02\x02\x91\x1D\x03\x02\x02\x02\x92\x93\x06\x0F\x02" +
		"\x02\x93\x94\t\n\x02\x02\x94\x9D\x05\x04\x02\x02\x95\x96\x07^\x02\x02" +
		"\x96\x9C\v\x02\x02\x02\x97\x98\x05\x04\x02\x02\x98\x99\x05\x04\x02\x02" +
		"\x99\x9C\x03\x02\x02\x02\x9A\x9C\n\v\x02\x02\x9B\x95\x03\x02\x02\x02\x9B" +
		"\x97\x03\x02\x02\x02\x9B\x9A\x03\x02\x02\x02\x9C\x9F\x03\x02\x02\x02\x9D" +
		"\x9B\x03\x02\x02\x02\x9D\x9E\x03\x02\x02\x02\x9E\xA0\x03\x02\x02\x02\x9F" +
		"\x9D\x03\x02\x02\x02\xA0\xA1\x05\x04\x02\x02\xA1\xA2\x03\x02\x02\x02\xA2" +
		"\xA3\b\x0F\x07\x02\xA3\x1F\x03\x02\x02\x02\xA4\xA5\x06\x10\x03\x02\xA5" +
		"\xA6\x05\x16\v\x02\xA6\xA7\x05\x16\v\x02\xA7\xA8\b\x10\b\x02\xA8\xB0\x03" +
		"\x02\x02\x02\xA9\xAA\x06\x10\x04\x02\xAA\xAB\x05\x16\v\x02\xAB\xAC\x05" +
		"\b\x04\x02\xAC\xAD\x05\x16\v\x02\xAD\xAE\b\x10\t\x02\xAE\xB0\x03\x02\x02" +
		"\x02\xAF\xA4\x03\x02\x02\x02\xAF\xA9\x03\x02\x02\x02\xB0!\x03\x02\x02" +
		"\x02\xB1\xB2\x07<\x02\x02\xB2#\x03\x02\x02\x02\xB3\xB4\x07<\x02\x02\xB4" +
		"\xB5\x07<\x02\x02\xB5\xB6\x03\x02\x02\x02\xB6\xB7\b\x12\x05\x02\xB7%\x03" +
		"\x02\x02\x02\xB8\xB9\x05\x06\x03\x02\xB9\xBA\x03\x02\x02\x02\xBA\xBB\b" +
		"\x13\x04\x02\xBB\'\x03\x02\x02\x02\xBC\xBE\t\b\x02\x02\xBD\xBC\x03\x02" +
		"\x02\x02\xBE\xBF\x03\x02\x02\x02\xBF\xBD\x03\x02\x02\x02\xBF\xC0\x03\x02" +
		"\x02\x02\xC0\xC1\x03\x02\x02\x02\xC1\xC2\b\x14\x06\x02\xC2)\x03\x02\x02" +
		"\x02\xC3\xC4\x07/\x02\x02\xC4\xC5\x07@\x02\x02\xC5+\x03\x02\x02\x02\xC6" +
		"\xC7\x070\x02\x02\xC7\xC8\x070\x02\x02\xC8\xC9\x070\x02\x02\xC9-\x03\x02" +
		"\x02\x02\xCA\xCB\x07B\x02\x02\xCB\xCC\x07p\x02\x02\xCC\xCD\x07c\x02\x02" +
		"\xCD\xCE\x07o\x02\x02\xCE\xCF\x07g\x02\x02\xCF/\x03\x02\x02\x02\xD0\xD1" +
		"\x07B\x02\x02\xD1\xD2\x07r\x02\x02\xD2\xD3\x07c\x02\x02\xD3\xD4\x07t\x02" +
		"\x02\xD4\xD5\x07c\x02\x02\xD5\xD6\x07o\x02\x02\xD61\x03\x02\x02\x02\xD7" +
		"\xD8\x07*\x02\x02\xD83\x03\x02\x02\x02\xD9\xDA\x07+\x02\x02\xDA5\x03\x02" +
		"\x02\x02\xDB\xDC\x07.\x02\x02\xDC7\x03\x02\x02\x02\xDD\xDE\x07#\x02\x02" +
		"\xDE9\x03\x02\x02\x02\xDF\xE1\v\x02\x02\x02\xE0\xDF\x03\x02\x02\x02\xE1" +
		"\xE2\x03\x02\x02\x02\xE2\xE3\x03\x02\x02\x02\xE2\xE0\x03\x02\x02\x02\xE3" +
		";\x03\x02\x02\x02\xE4\xE5\x071\x02\x02\xE5\xE6\x07,\x02\x02\xE6\xE7\x03" +
		"\x02\x02\x02\xE7\xE8\b\x1E\n\x02\xE8=\x03\x02\x02\x02\xE9\xEA\x06\x1F" +
		"\x05\x02\xEA\xEB\x07,\x02\x02\xEB\xEC\x071\x02\x02\xEC\xED\x03\x02\x02" +
		"\x02\xED\xEE\b\x1F\v\x02\xEE\xEF\x03\x02\x02\x02\xEF\xF0\b\x1F\f\x02\xF0" +
		"?\x03\x02\x02\x02\xF1\xF2\x06 \x06\x02\xF2\xF3\x07,\x02\x02\xF3\xF4\x07" +
		"1\x02\x02\xF4\xF5\x03\x02\x02\x02\xF5\xF6\b \r\x02\xF6A\x03\x02\x02\x02" +
		"\x12\x02\x03HOX\\pu\x82\x8B\x8D\x9B\x9D\xAF\xBF\xE2\x0E\x03\x06\x02\x04" +
		"\x03\x02\t\x03\x02\t\x07\x02\b\x02\x02\t\n\x02\x03\x10\x03\x03\x10\x04" +
		"\x03\x1E\x05\x03\x1F\x06\x04\x02\x02\x03 \x07";
	public static __ATN: ATN;
	public static get _ATN(): ATN {
		if (!SQLLexer.__ATN) {
			SQLLexer.__ATN = new ATNDeserializer().deserialize(Utils.toCharArray(SQLLexer._serializedATN));
		}

		return SQLLexer.__ATN;
	}

}

