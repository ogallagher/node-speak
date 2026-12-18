'use strict';

// node-speak: cjs-module-lexer finds the exports of CommonJS source by
// matching English words as text (exports, module.exports, require,
// Object.defineProperty, return, ...). For source in another dialect, this
// translates those words to js-eng first, and leaves the rest as written:
// export names are as written in every dialect, except language protocol
// names, which V8 stores by their canonical names.

const {
  ArrayPrototypeIncludes,
  ArrayPrototypeJoin,
  ArrayPrototypePop,
  ArrayPrototypePush,
  ObjectPrototypeHasOwnProperty,
  RegExpPrototypeExec,
  StringFromCharCode,
  StringPrototypeCharCodeAt,
  StringPrototypeIndexOf,
  StringPrototypeSlice,
  StringPrototypeStartsWith,
} = primordials;

const cjsWords = require('internal/speak/cjs_words');

// Identifier characters, as code points. A backslash starts a Unicode
// escape, which is kept as written.
const kIdentifierStart = /[\p{ID_Start}$_\\]/uy;
const kIdentifierPart = /[\p{ID_Continue}$\u200C\u200D\\]|\\u/uy;
const kDialectComment = /^\/\/[#@][ \t]+sourceDialect[ \t]*=[ \t]*(\S+)[ \t]*$/;

let defaultDialect;

// The dialect of source without a magic comment: what V8's --source-dialect
// flag says, or js-eng.
function getDefaultDialect() {
  if (defaultDialect === undefined) {
    defaultDialect = 'js-eng';
    const argv = process.execArgv;
    for (let i = 0; i < argv.length; i++) {
      const arg = argv[i];
      const flag = StringPrototypeStartsWith(arg, '--source_dialect') ?
        '--source_dialect' : '--source-dialect';
      if (arg === flag && i + 1 < argv.length) {
        defaultDialect = argv[i + 1];
      } else if (StringPrototypeStartsWith(arg, `${flag}=`)) {
        defaultDialect = StringPrototypeSlice(arg, flag.length + 1);
      }
    }
  }
  return defaultDialect;
}

function isLineTerminator(code) {
  return code === 0x0A || code === 0x0D || code === 0x2028 || code === 0x2029;
}

function isWhiteSpace(code) {
  return code === 0x20 || code === 0x09 || code === 0x0B || code === 0x0C ||
         code === 0xA0 || code === 0xFEFF ||
         (code > 0x7F && RegExpPrototypeExec(/\s/, StringFromCharCode(code)) !== null);
}

/**
 * Returns the source dialect of |source|: its first valid sourceDialect magic
 * comment before any code, as V8's scanner reads it, or the default.
 * @param {string} source
 * @returns {string}
 */
function getSourceDialect(source) {
  let pos = 0;
  const end = source.length;
  // A hashbang line is not a token.
  if (StringPrototypeStartsWith(source, '#!')) {
    while (pos < end && !isLineTerminator(StringPrototypeCharCodeAt(source, pos))) pos++;
  }
  while (pos < end) {
    const code = StringPrototypeCharCodeAt(source, pos);
    if (isWhiteSpace(code) || isLineTerminator(code)) {
      pos++;
    } else if (StringPrototypeStartsWith(source, '//', pos)) {
      let lineEnd = pos;
      while (lineEnd < end && !isLineTerminator(StringPrototypeCharCodeAt(source, lineEnd))) lineEnd++;
      const match = RegExpPrototypeExec(kDialectComment, StringPrototypeSlice(source, pos, lineEnd));
      if (match !== null && (match[1] === 'js-eng' ||
                             ObjectPrototypeHasOwnProperty(cjsWords, match[1]))) {
        return match[1];
      }
      pos = lineEnd;
    } else if (StringPrototypeStartsWith(source, '/*', pos)) {
      const close = StringPrototypeIndexOf(source, '*/', pos + 2);
      if (close === -1) break;
      pos = close + 2;
    } else {
      break;
    }
  }
  return getDefaultDialect();
}

// Keywords after which a slash is a division, since they are values.
const kValueKeywords = ['this', 'super', 'null', 'true', 'false'];

/**
 * Returns |source| with the words that cjs-module-lexer matches in js-eng.
 * Comments, strings, templates and regular expressions are copied as written.
 * @param {string} source
 * @param {{keywords: object, protocol: object, words: object}} table
 * @returns {string}
 */
function translate(source, table) {
  const out = [];
  const end = source.length;
  let pos = 0;
  let copied = 0;
  // The previous significant token: its kind ('identifier', 'keyword',
  // 'value' or 'punctuator') and its text, and the identifier before a dot.
  let previousKind = 'punctuator';
  let previous = '';
  let beforeDot = '';
  // Open brackets: '{', '(', '[', or '${' for a template substitution.
  const brackets = [];

  function isAt(regexp, at) {
    regexp.lastIndex = at;
    return RegExpPrototypeExec(regexp, source) !== null;
  }

  function skipTemplate() {
    // pos is after a backtick, or after a substitution's closing brace.
    while (pos < end) {
      const c = source[pos];
      if (c === '\\') {
        pos += 2;
      } else if (c === '`') {
        pos++;
        return;
      } else if (c === '$' && source[pos + 1] === '{') {
        pos += 2;
        ArrayPrototypePush(brackets, '${');
        return;
      } else {
        pos++;
      }
    }
  }

  function skipLine() {
    while (pos < end && !isLineTerminator(StringPrototypeCharCodeAt(source, pos))) pos++;
  }

  function translateWord(word, next) {
    if (previous === '.') {
      // A member. Protocol names are stored in js-eng. Other members are as
      // written, except the words the lexer looks for on Object and its
      // prototype, and on module (module.exports); never an export name.
      if (ObjectPrototypeHasOwnProperty(table.protocol, word)) return table.protocol[word];
      if (beforeDot !== 'exports' && ObjectPrototypeHasOwnProperty(table.words, word)) {
        return table.words[word];
      }
      return undefined;
    }
    const top = brackets.length > 0 ? brackets[brackets.length - 1] : '';
    const isKey = (next === ':' && source[pos + 1] !== ':') ||
      (top === '{' && (previous === '{' || previous === ',') &&
       (next === ',' || next === '}'));
    if (isKey) {
      // An object literal key, which is as written unless it is a protocol
      // name (or a label, which the lexer ignores).
      return ObjectPrototypeHasOwnProperty(table.protocol, word) ? table.protocol[word] : undefined;
    }
    if (ObjectPrototypeHasOwnProperty(table.keywords, word)) return table.keywords[word];
    if (ObjectPrototypeHasOwnProperty(table.words, word)) return table.words[word];
    return undefined;
  }

  while (pos < end) {
    const c = source[pos];
    const code = StringPrototypeCharCodeAt(source, pos);
    if (isWhiteSpace(code) || isLineTerminator(code)) {
      pos++;
    } else if (c === '/' && source[pos + 1] === '/') {
      skipLine();
    } else if (c === '/' && source[pos + 1] === '*') {
      const close = StringPrototypeIndexOf(source, '*/', pos + 2);
      pos = close === -1 ? end : close + 2;
    } else if (c === '\'' || c === '"') {
      pos++;
      while (pos < end && source[pos] !== c &&
             !isLineTerminator(StringPrototypeCharCodeAt(source, pos))) {
        pos += source[pos] === '\\' ? 2 : 1;
      }
      pos++;
      previousKind = 'value';
      previous = '';
    } else if (c === '`') {
      pos++;
      skipTemplate();
      previousKind = 'value';
      previous = '';
    } else if (c === '/' && !(previousKind === 'identifier' || previousKind === 'value' ||
                              previous === ')' || previous === ']' || previous === '}')) {
      // A regular expression.
      pos++;
      let inClass = false;
      while (pos < end && !isLineTerminator(StringPrototypeCharCodeAt(source, pos))) {
        const r = source[pos];
        pos += r === '\\' ? 2 : 1;
        if (r === '[') inClass = true;
        else if (r === ']') inClass = false;
        else if (r === '/' && !inClass) break;
      }
      while (pos < end && isAt(kIdentifierPart, pos)) pos = kIdentifierPart.lastIndex;
      previousKind = 'value';
      previous = '';
    } else if (isAt(kIdentifierStart, pos)) {
      const start = pos;
      pos = kIdentifierStart.lastIndex;
      while (pos < end && isAt(kIdentifierPart, pos)) pos = kIdentifierPart.lastIndex;
      const word = StringPrototypeSlice(source, start, pos);
      let next = pos;
      while (next < end && isWhiteSpace(StringPrototypeCharCodeAt(source, next))) next++;
      const english = translateWord(word, source[next]);
      if (english !== undefined) {
        ArrayPrototypePush(out, StringPrototypeSlice(source, copied, start), english);
        copied = pos;
      }
      const name = english ?? word;
      const isKeyword = previous !== '.' && ObjectPrototypeHasOwnProperty(table.keywords, word);
      previousKind = isKeyword && !ArrayPrototypeIncludes(kValueKeywords, name) ?
        'keyword' : 'identifier';
      previous = name;
      beforeDot = name;
    } else if (code >= 0x30 && code <= 0x39) {
      pos++;
      while (pos < end && isAt(kIdentifierPart, pos)) pos = kIdentifierPart.lastIndex;
      previousKind = 'value';
      previous = '';
    } else {
      pos++;
      if (c === '{' || c === '(' || c === '[') {
        ArrayPrototypePush(brackets, c);
      } else if (c === '}' || c === ')' || c === ']') {
        if (ArrayPrototypePop(brackets) === '${') {
          skipTemplate();
          previousKind = 'value';
          previous = '';
          continue;
        }
      }
      if (c !== '.') beforeDot = '';
      previousKind = 'punctuator';
      previous = c;
    }
  }
  ArrayPrototypePush(out, StringPrototypeSlice(source, copied));
  return ArrayPrototypeJoin(out, '');
}

/**
 * Returns |source| for cjs-module-lexer: as is in js-eng, and with the words
 * that the lexer matches in js-eng otherwise.
 * @param {string} source
 * @returns {string}
 */
function toLexerSource(source) {
  const dialect = getSourceDialect(source);
  if (!ObjectPrototypeHasOwnProperty(cjsWords, dialect)) return source;
  return translate(source, cjsWords[dialect]);
}

module.exports = {
  getSourceDialect,
  toLexerSource,
};
