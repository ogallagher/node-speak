'use strict';

// The REPL in the dialect of what it evaluates: the dialect that V8's
// --source-dialect flag selects for code without a sourceDialect magic comment
// (getDefaultSourceDialect). lib/repl.js asks this module for the names that
// it shows and reads. In js-eng each function returns what lib/repl.js passes
// in, or undefined where lib/repl.js has its own default.
//
// Commands. The default commands have the dialect's spellings
// (lib/internal/speak/repl_words.js): js-spa `.sal` is `.exit`, and `.exit`
// is not a command there. Commands that user code defines keep their names.
//
// Completion. V8 lists keys in the dialect of the code that calls the builtin
// that lists them, so keys listed through a function compiled in the dialect
// show as that dialect sees them (`plataforma` on process in js-spa). The
// words that completion offers or writes into code, and the patterns it
// matches the line against, follow the dialect too.

const {
  ArrayPrototypeFilter,
  ArrayPrototypeIncludes,
  ArrayPrototypeMap,
  ArrayPrototypePush,
  ObjectDefineProperty,
  ObjectGetOwnPropertyNames,
  ObjectKeys,
  ObjectPrototypeHasOwnProperty,
  ReflectDeleteProperty,
  RegExp,
  SafeMap,
} = primordials;

const { getDefaultSourceDialect } = internalBinding('util');
const {
  kSourceDialect,
  kInternalSourceDialect,
} = require('internal/speak/source_dialect');
const replWords = require('internal/speak/repl_words');
const cjsWords = require('internal/speak/cjs_words');

let vm;

// Per dialect other than js-eng: what is derived from its word lists.
const dialectStates = new SafeMap();

// Returns the state of the REPL's dialect, or undefined in js-eng.
function dialectState() {
  const dialect = getDefaultSourceDialect();
  if (dialect === kInternalSourceDialect) return undefined;
  let state = dialectStates.get(dialect);
  if (state === undefined) {
    const words = replWords[dialect] || { commands: {}, words: {} };
    const commandSpellings = { __proto__: null, ...words.commands };
    const commandNames = { __proto__: null };
    const names = ObjectKeys(commandSpellings);
    for (let i = 0; i < names.length; i++) {
      commandNames[commandSpellings[names[i]]] = names[i];
    }
    state = {
      dialect,
      commandSpellings,
      commandNames,
      words: { __proto__: null, ...words.words },
      keywords: (cjsWords[dialect] || { keywords: {} }).keywords,
      callInDialect: undefined,
      regExps: undefined,
    };
    dialectStates.set(dialect, state);
  }
  return state;
}

function word(state, name) {
  return state.words[name] || name;
}

// Returns how the REPL shows the command |name|: the dialect's spelling of a
// default command, or the name.
function commandSpelling(name) {
  const state = dialectState();
  return (state && state.commandSpellings[name]) || name;
}

// Returns the name in this.commands of the command typed as |typed|, or
// undefined for the js-eng name of a default command that the dialect spells
// another way.
function commandFromSpelling(typed) {
  const state = dialectState();
  if (state === undefined) return typed;
  if (state.commandNames[typed] !== undefined) return state.commandNames[typed];
  if (state.commandSpellings[typed] !== undefined) return undefined;
  return typed;
}

// Returns a function, compiled in the dialect, that calls f(a). It has no
// words, so it reads the same in every dialect.
function callInDialect(state) {
  if (state.callInDialect === undefined) {
    vm ??= require('vm');
    state.callInDialect = vm.runInThisContext('(f, a) => f(a)', {
      filename: 'node:internal/speak/repl',
      [kSourceDialect]: state.dialect,
    });
  }
  return state.callInDialect;
}

// Returns |names|, own property names of |object| as js-eng lists them, as
// the dialect lists them. If listing them in the dialect throws, as for a key
// that collides with a core name there, returns |names| as they are.
function dialectNames(object, names) {
  const state = dialectState();
  if (state === undefined || names.length === 0) return names;
  let english;
  let spelled;
  try {
    english = ObjectGetOwnPropertyNames(object);
    spelled = callInDialect(state)(ObjectGetOwnPropertyNames, object);
  } catch {
    return names;
  }
  if (english.length !== spelled.length) return names;
  const spellings = new SafeMap();
  for (let i = 0; i < english.length; i++) {
    spellings.set(english[i], spelled[i]);
  }
  return ArrayPrototypeMap(names, (name) => spellings.get(name) ?? name);
}

let scratchGlobal;

// Returns |names|, the names of globals, as the dialect spells them as globals
// (js-spa `proceso` for `process`). For a REPL context that is not the global
// one: V8 spells the names of a global object, while the REPL's context object
// is a plain object, so this spells them as properties of a scratch global.
function globalNames(names) {
  const state = dialectState();
  if (state === undefined || names.length === 0) return names;
  if (scratchGlobal === undefined) {
    vm ??= require('vm');
    scratchGlobal = vm.runInNewContext('globalThis', undefined, {
      [kSourceDialect]: kInternalSourceDialect,
    });
  }
  const added = [];
  for (let i = 0; i < names.length; i++) {
    if (!ObjectPrototypeHasOwnProperty(scratchGlobal, names[i])) {
      ObjectDefineProperty(scratchGlobal, names[i], {
        __proto__: null,
        value: undefined,
        configurable: true,
      });
      ArrayPrototypePush(added, names[i]);
    }
  }
  try {
    return dialectNames(scratchGlobal, names);
  } finally {
    for (let i = 0; i < added.length; i++) {
      ReflectDeleteProperty(scratchGlobal, added[i]);
    }
  }
}

// Returns the dialect's spellings of the keywords |words|.
function keywordSpellings(words) {
  const state = dialectState();
  if (state === undefined) return words;
  return ArrayPrototypeFilter(ObjectKeys(state.keywords), (spelling) =>
    ArrayPrototypeIncludes(words, state.keywords[spelling]));
}

// Returns code that evaluates |expr| and ignores what it throws.
function tryExpression(expr) {
  const state = dialectState();
  if (state === undefined) return `try { ${expr} } catch {}`;
  return `${word(state, 'try')} { ${expr} } ${word(state, 'catch')} {}`;
}

// Returns the patterns that completion matches the line against, for names in
// the dialect, or undefined for lib/repl.js's own.
function completionRegExps() {
  const state = dialectState();
  if (state === undefined) return undefined;
  if (state.regExps === undefined) {
    // Identifier characters, and those of paths in require('...').
    const id = '[\\p{ID_Continue}$\\p{Join_Control}]';
    const path = '[\\p{ID_Continue}@./:-]';
    const call = (name) =>
      `(?<!${id})${word(state, name)}\\s*\\(\\s*['"\`]` +
      `((${path}+\\/)?(?:${path}*))(?![^'"\`])$`;
    state.regExps = {
      command: /^\s*\.([\p{ID_Continue}$\p{Join_Control}]*)$/u,
      require: new RegExp(call('require'), 'u'),
      import: new RegExp(call('import'), 'u'),
      fs: new RegExp(
        `fs(?:\\.(?:promises|${word(state, 'promises')}))?\\.\\s*` +
        `\\p{Ll}${id}+\\(\\s*["'](.*)`, 'u'),
      lastChar: /[\p{ID_Continue}$\p{Join_Control}.]/u,
      // simpleExpressionRE in lib/repl.js, with identifier characters for \w.
      simpleExpression: new RegExp(
        `(?:[\\p{ID_Continue}$'"\`[{(](?:(${id}| |\\t)*?['"\`]|\\$|['"\`\\]})])*` +
        `\\??(?:\\.|\\])?)*?(?:[\\p{ID_Start}_$])?${id}*\\??\\.?$`, 'u'),
    };
  }
  return state.regExps;
}

module.exports = {
  commandFromSpelling,
  commandSpelling,
  completionRegExps,
  dialectNames,
  globalNames,
  keywordSpellings,
  tryExpression,
};
