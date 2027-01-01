// Generated from src/loader/typescript/grammar/QueryLexer.g4 by ANTLR 4.9.0-SNAPSHOT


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


export class QueryLexer extends Lexer {
	public static readonly ID = 1;
	public static readonly LINE_COMMENT = 2;
	public static readonly OPEN_COMMENT = 3;
	public static readonly SINGULAR_PARAM_MARK = 4;
	public static readonly PLURAL_PARAM_MARK = 5;
	public static readonly COMMA = 6;
	public static readonly OB = 7;
	public static readonly CB = 8;
	public static readonly WORD = 9;
	public static readonly REQUIRED_MARK = 10;
	public static readonly SPECIAL = 11;
	public static readonly EOF_STATEMENT = 12;
	public static readonly WSL = 13;
	public static readonly STRING = 14;
	public static readonly NESTED_OPEN_COMMENT = 15;
	public static readonly COMMENT_CLOSE = 16;
	public static readonly NESTED_CLOSE_COMMENT = 17;
	public static readonly COMMENT_TEXT = 18;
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
		"QUOT", "ID", "SID", "LINE_COMMENT", "OPEN_COMMENT", "SINGULAR_PARAM_MARK", 
		"PLURAL_PARAM_MARK", "COMMA", "OB", "CB", "WORD", "REQUIRED_MARK", "SPECIAL", 
		"EOF_STATEMENT", "WSL", "STRING", "ESCAPE_STRING", "NESTED_OPEN_COMMENT", 
		"COMMENT_CLOSE", "NESTED_CLOSE_COMMENT", "COMMENT_TEXT",
	];

	private static readonly _LITERAL_NAMES: Array<string | undefined> = [
		undefined, undefined, undefined, undefined, "'$'", "'$$'", "','", "'('", 
		"')'", undefined, "'!'", undefined, "';'", undefined, undefined, "'/*'",
	];
	private static readonly _SYMBOLIC_NAMES: Array<string | undefined> = [
		undefined, "ID", "LINE_COMMENT", "OPEN_COMMENT", "SINGULAR_PARAM_MARK", 
		"PLURAL_PARAM_MARK", "COMMA", "OB", "CB", "WORD", "REQUIRED_MARK", "SPECIAL", 
		"EOF_STATEMENT", "WSL", "STRING", "NESTED_OPEN_COMMENT", "COMMENT_CLOSE", 
		"NESTED_CLOSE_COMMENT", "COMMENT_TEXT",
	];
	public static readonly VOCABULARY: Vocabulary = new VocabularyImpl(QueryLexer._LITERAL_NAMES, QueryLexer._SYMBOLIC_NAMES, []);

	// @Override
	// @NotNull
	public get vocabulary(): Vocabulary {
		return QueryLexer.VOCABULARY;
	}
	// tslint:enable:no-trailing-whitespace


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


	constructor(input: CharStream) {
		super(input);
		this._interp = new LexerATNSimulator(QueryLexer._ATN, this);
	}

	// @Override
	public get grammarFileName(): string { return "QueryLexer.g4"; }

	// @Override
	public get ruleNames(): string[] { return QueryLexer.ruleNames; }

	// @Override
	public get serializedATN(): string { return QueryLexer._serializedATN; }

	// @Override
	public get channelNames(): string[] { return QueryLexer.channelNames; }

	// @Override
	public get modeNames(): string[] { return QueryLexer.modeNames; }

	// @Override
	public action(_localctx: RuleContext, ruleIndex: number, actionIndex: number): void {
		switch (ruleIndex) {
		case 4:
			this.OPEN_COMMENT_action(_localctx, actionIndex);
			break;

		case 17:
			this.NESTED_OPEN_COMMENT_action(_localctx, actionIndex);
			break;

		case 18:
			this.COMMENT_CLOSE_action(_localctx, actionIndex);
			break;

		case 19:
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
	private NESTED_OPEN_COMMENT_action(_localctx: RuleContext, actionIndex: number): void {
		switch (actionIndex) {
		case 1:
			this.commentDepth++;
			break;
		}
	}
	private COMMENT_CLOSE_action(_localctx: RuleContext, actionIndex: number): void {
		switch (actionIndex) {
		case 2:
			this.commentDepth = 0;
			break;
		}
	}
	private NESTED_CLOSE_COMMENT_action(_localctx: RuleContext, actionIndex: number): void {
		switch (actionIndex) {
		case 3:
			this.commentDepth--;
			break;
		}
	}
	// @Override
	public sempred(_localctx: RuleContext, ruleIndex: number, predIndex: number): boolean {
		switch (ruleIndex) {
		case 16:
			return this.ESCAPE_STRING_sempred(_localctx, predIndex);

		case 18:
			return this.COMMENT_CLOSE_sempred(_localctx, predIndex);

		case 19:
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
	private COMMENT_CLOSE_sempred(_localctx: RuleContext, predIndex: number): boolean {
		switch (predIndex) {
		case 1:
			return this.commentDepth === 1;
		}
		return true;
	}
	private NESTED_CLOSE_COMMENT_sempred(_localctx: RuleContext, predIndex: number): boolean {
		switch (predIndex) {
		case 2:
			return this.commentDepth > 1;
		}
		return true;
	}

	public static readonly _serializedATN: string =
		"\x03\uC91D\uCABA\u058D\uAFBA\u4F53\u0607\uEA8B\uC241\x02\x14\x9E\b\x01" +
		"\b\x01\x04\x02\t\x02\x04\x03\t\x03\x04\x04\t\x04\x04\x05\t\x05\x04\x06" +
		"\t\x06\x04\x07\t\x07\x04\b\t\b\x04\t\t\t\x04\n\t\n\x04\v\t\v\x04\f\t\f" +
		"\x04\r\t\r\x04\x0E\t\x0E\x04\x0F\t\x0F\x04\x10\t\x10\x04\x11\t\x11\x04" +
		"\x12\t\x12\x04\x13\t\x13\x04\x14\t\x14\x04\x15\t\x15\x04\x16\t\x16\x03" +
		"\x02\x03\x02\x03\x03\x03\x03\x07\x033\n\x03\f\x03\x0E\x036\v\x03\x03\x04" +
		"\x03\x04\x03\x04\x03\x04\x03\x05\x03\x05\x03\x05\x03\x05\x07\x05@\n\x05" +
		"\f\x05\x0E\x05C\v\x05\x03\x06\x03\x06\x03\x06\x03\x06\x03\x06\x03\x06" +
		"\x03\x06\x03\x07\x03\x07\x03\b\x03\b\x03\b\x03\t\x03\t\x03\n\x03\n\x03" +
		"\v\x03\v\x03\f\x06\fX\n\f\r\f\x0E\fY\x03\r\x03\r\x03\x0E\x06\x0E_\n\x0E" +
		"\r\x0E\x0E\x0E`\x03\x0F\x03\x0F\x03\x10\x06\x10f\n\x10\r\x10\x0E\x10g" +
		"\x03\x10\x03\x10\x03\x11\x03\x11\x03\x11\x03\x11\x03\x11\x07\x11q\n\x11" +
		"\f\x11\x0E\x11t\v\x11\x03\x11\x03\x11\x03\x12\x03\x12\x03\x12\x03\x12" +
		"\x03\x12\x03\x12\x03\x12\x03\x12\x03\x12\x07\x12\x81\n\x12\f\x12\x0E\x12" +
		"\x84\v\x12\x03\x12\x03\x12\x03\x12\x03\x12\x03\x13\x03\x13\x03\x13\x03" +
		"\x13\x03\x13\x03\x14\x03\x14\x03\x14\x03\x14\x03\x14\x03\x14\x03\x14\x03" +
		"\x14\x03\x15\x03\x15\x03\x15\x03\x15\x03\x15\x03\x15\x03\x16\x03\x16\x02" +
		"\x02\x02\x17\x04\x02\x02\x06\x02\x03\b\x02\x02\n\x02\x04\f\x02\x05\x0E" +
		"\x02\x06\x10\x02\x07\x12\x02\b\x14\x02\t\x16\x02\n\x18\x02\v\x1A\x02\f" +
		"\x1C\x02\r\x1E\x02\x0E \x02\x0F\"\x02\x10$\x02\x02&\x02\x11(\x02\x12*" +
		"\x02\x13,\x02\x14\x04\x02\x03\n\x05\x02C\\aac|\x06\x022;C\\aac|\x04\x02" +
		"\f\f\x0F\x0F\f\x02$%\'(,-/1<<>B]]_`bb}\x80\x05\x02\v\f\x0F\x0F\"\"\x03" +
		"\x02))\x04\x02GGgg\x04\x02))^^\x02\xA4\x02\b\x03\x02\x02\x02\x02\n\x03" +
		"\x02\x02\x02\x02\f\x03\x02\x02\x02\x02\x0E\x03\x02\x02\x02\x02\x10\x03" +
		"\x02\x02\x02\x02\x12\x03\x02\x02\x02\x02\x14\x03\x02\x02\x02\x02\x16\x03" +
		"\x02\x02\x02\x02\x18\x03\x02\x02\x02\x02\x1A\x03\x02\x02\x02\x02\x1C\x03" +
		"\x02\x02\x02\x02\x1E\x03\x02\x02\x02\x02 \x03\x02\x02\x02\x02\"\x03\x02" +
		"\x02\x02\x02$\x03\x02\x02\x02\x03&\x03\x02\x02\x02\x03(\x03\x02\x02\x02" +
		"\x03*\x03\x02\x02\x02\x03,\x03\x02\x02\x02\x04.\x03\x02\x02\x02\x060\x03" +
		"\x02\x02\x02\b7\x03\x02\x02\x02\n;\x03\x02\x02\x02\fD\x03\x02\x02\x02" +
		"\x0EK\x03\x02\x02\x02\x10M\x03\x02\x02\x02\x12P\x03\x02\x02\x02\x14R\x03" +
		"\x02\x02\x02\x16T\x03\x02\x02\x02\x18W\x03\x02\x02\x02\x1A[\x03\x02\x02" +
		"\x02\x1C^\x03\x02\x02\x02\x1Eb\x03\x02\x02\x02 e\x03\x02\x02\x02\"k\x03" +
		"\x02\x02\x02$w\x03\x02\x02\x02&\x89\x03\x02\x02\x02(\x8E\x03\x02\x02\x02" +
		"*\x96\x03\x02\x02\x02,\x9C\x03\x02\x02\x02./\x07)\x02\x02/\x05\x03\x02" +
		"\x02\x0204\t\x02\x02\x0213\t\x03\x02\x0221\x03\x02\x02\x0236\x03\x02\x02" +
		"\x0242\x03\x02\x02\x0245\x03\x02\x02\x025\x07\x03\x02\x02\x0264\x03\x02" +
		"\x02\x0278\x05\x06\x03\x0289\x03\x02\x02\x029:\b\x04\x02\x02:\t\x03\x02" +
		"\x02\x02;<\x07/\x02\x02<=\x07/\x02\x02=A\x03\x02\x02\x02>@\n\x04\x02\x02" +
		"?>\x03\x02\x02\x02@C\x03\x02\x02\x02A?\x03\x02\x02\x02AB\x03\x02\x02\x02" +
		"B\v\x03\x02\x02\x02CA\x03\x02\x02\x02DE\x071\x02\x02EF\x07,\x02\x02FG" +
		"\x03\x02\x02\x02GH\b\x06\x03\x02HI\x03\x02\x02\x02IJ\b\x06\x04\x02J\r" +
		"\x03\x02\x02\x02KL\x07&\x02\x02L\x0F\x03\x02\x02\x02MN\x07&\x02\x02NO" +
		"\x07&\x02\x02O\x11\x03\x02\x02\x02PQ\x07.\x02\x02Q\x13\x03\x02\x02\x02" +
		"RS\x07*\x02\x02S\x15\x03\x02\x02\x02TU\x07+\x02\x02U\x17\x03\x02\x02\x02" +
		"VX\t\x03\x02\x02WV\x03\x02\x02\x02XY\x03\x02\x02\x02YW\x03\x02\x02\x02" +
		"YZ\x03\x02\x02\x02Z\x19\x03\x02\x02\x02[\\\x07#\x02\x02\\\x1B\x03\x02" +
		"\x02\x02]_\t\x05\x02\x02^]\x03\x02\x02\x02_`\x03\x02\x02\x02`^\x03\x02" +
		"\x02\x02`a\x03\x02\x02\x02a\x1D\x03\x02\x02\x02bc\x07=\x02\x02c\x1F\x03" +
		"\x02\x02\x02df\t\x06\x02\x02ed\x03\x02\x02\x02fg\x03\x02\x02\x02ge\x03" +
		"\x02\x02\x02gh\x03\x02\x02\x02hi\x03\x02\x02\x02ij\b\x10\x05\x02j!\x03" +
		"\x02\x02\x02kr\x05\x04\x02\x02lm\x05\x04\x02\x02mn\x05\x04\x02\x02nq\x03" +
		"\x02\x02\x02oq\n\x07\x02\x02pl\x03\x02\x02\x02po\x03\x02\x02\x02qt\x03" +
		"\x02\x02\x02rp\x03\x02\x02\x02rs\x03\x02\x02\x02su\x03\x02\x02\x02tr\x03" +
		"\x02\x02\x02uv\x05\x04\x02\x02v#\x03\x02\x02\x02wx\x06\x12\x02\x02xy\t" +
		"\b\x02\x02y\x82\x05\x04\x02\x02z{\x07^\x02\x02{\x81\v\x02\x02\x02|}\x05" +
		"\x04\x02\x02}~\x05\x04\x02\x02~\x81\x03\x02\x02\x02\x7F\x81\n\t\x02\x02" +
		"\x80z\x03\x02\x02\x02\x80|\x03\x02\x02\x02\x80\x7F\x03\x02\x02\x02\x81" +
		"\x84\x03\x02\x02\x02\x82\x80\x03\x02\x02\x02\x82\x83\x03\x02\x02\x02\x83" +
		"\x85\x03\x02\x02\x02\x84\x82\x03\x02\x02\x02\x85\x86\x05\x04\x02\x02\x86" +
		"\x87\x03\x02\x02\x02\x87\x88\b\x12\x06\x02\x88%\x03\x02\x02\x02\x89\x8A" +
		"\x071\x02\x02\x8A\x8B\x07,\x02\x02\x8B\x8C\x03\x02\x02\x02\x8C\x8D\b\x13" +
		"\x07\x02\x8D\'\x03\x02\x02\x02\x8E\x8F\x06\x14\x03\x02\x8F\x90\x07,\x02" +
		"\x02\x90\x91\x071\x02\x02\x91\x92\x03\x02\x02\x02\x92\x93\b\x14\b\x02" +
		"\x93\x94\x03\x02\x02\x02\x94\x95\b\x14\t\x02\x95)\x03\x02\x02\x02\x96" +
		"\x97\x06\x15\x04\x02\x97\x98\x07,\x02\x02\x98\x99\x071\x02\x02\x99\x9A" +
		"\x03\x02\x02\x02\x9A\x9B\b\x15\n\x02\x9B+\x03\x02\x02\x02\x9C\x9D\v\x02" +
		"\x02\x02\x9D-\x03\x02\x02\x02\r\x02\x034AY`gpr\x80\x82\v\t\x03\x02\x03" +
		"\x06\x02\x04\x03\x02\b\x02\x02\t\x10\x02\x03\x13\x03\x03\x14\x04\x04\x02" +
		"\x02\x03\x15\x05";
	public static __ATN: ATN;
	public static get _ATN(): ATN {
		if (!QueryLexer.__ATN) {
			QueryLexer.__ATN = new ATNDeserializer().deserialize(Utils.toCharArray(QueryLexer._serializedATN));
		}

		return QueryLexer.__ATN;
	}

}

