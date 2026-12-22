'use strict';

// util.inspect in the reader's source dialect.
//
// util.inspect shows values to the code that called it, or to the REPL, in the
// source dialect of that code, the reader: js-spa code sees js-spa {valor: 1}
// as { valor: 1 }, Array.from as [Function: desde] and a Map as
// Mapa(1) { 1 => 2 }. Where V8 lists keys or reads the name of a function for
// JavaScript code, it shows them in the spellings of that code's dialect, so a
// function compiled in the reader's dialect gets them from those builtins in
// the reader's spellings. internal/util/inspect calls the functions here only
// for readers other than js-eng, whose output does not change.
//
// Stacks are text that V8 formats once, in the spellings of the code that
// captured them, so util.inspect shows them as they are. internal/errors
// writes their first line with showStackErrorName().

const {
  ArrayPrototypePush,
  ObjectGetOwnPropertyDescriptor,
  ObjectGetOwnPropertyNames,
  ObjectGetPrototypeOf,
  ObjectKeys,
  ReflectGet,
  RegExpPrototypeExec,
  SafeMap,
  SafeWeakMap,
  StringPrototypeSlice,
  StringPrototypeStartsWith,
  globalThis,
} = primordials;

const {
  constants: {
    ALL_PROPERTIES,
    ONLY_ENUMERABLE,
  },
  getOwnKeysAsStored,
  hasCanonicalName,
  markSourceDialectCore,
} = internalBinding('util');
const cjsWords = require('internal/speak/cjs_words');
const { plainKey } = require('internal/speak/keys');

// A name that a reader can write as a property key without quotes.
const identifierRegExp = /^[\p{ID_Start}$_][\p{ID_Continue}$\u200C\u200D]*$/u;

// For each dialect, a function compiled in it that returns f(a, b): V8 then
// applies the view of the dialect when f is a builtin that lists keys or reads
// a function's name.
const callers = new SafeMap();
// For each dialect, its spelling of the name property of functions.
const nameKeys = new SafeMap();
// For each dialect, a map from the canonical names of global bindings to their
// spellings, where they differ.
const globalNames = new SafeMap();
// For each dialect, a map from names to how the dialect spells them as the
// names of builtins.
const spellings = new SafeMap();

// The spellings of class in dialects other than js-eng.
let classKeywords;

// The reader of the inspect call that is running, and what it found for it.
let reader;
// For each object, a map from its keys as stored to the names they show as.
let keyNames;
// A map from the canonical names of constructors to their names.
let constructorNames;

// Starts showing values to code in |dialect|, not js-eng.
function begin(dialect) {
  reader = dialect;
  keyNames = new SafeWeakMap();
  constructorNames = new SafeMap();
}

function callerIn(dialect) {
  let caller = callers.get(dialect);
  if (caller === undefined) {
    const { Script } = require('vm');
    caller = new Script(`//# sourceDialect=${dialect}\n(f, a, b) => f(a, b)`, {
      filename: 'node:internal/speak/inspect',
    }).runInThisContext();
    callers.set(dialect, caller);
  }
  return caller;
}

// Returns the names of the own string keys of |object|, as stored, as code in
// |dialect| lists them: a map from each key that shows otherwise to its name.
// Returns undefined if listing them in |dialect| throws, as it does for a key
// that collides there.
function namesOfKeys(object, dialect) {
  const stored = getOwnKeysAsStored(object, ALL_PROPERTIES);
  let shown;
  try {
    shown = callerIn(dialect)(ObjectGetOwnPropertyNames, object);
  } catch {
    return undefined;
  }
  // Both list keys in the same order.
  if (shown.length !== stored.length) return undefined;
  const names = new SafeMap();
  for (let i = 0; i < stored.length; i++) {
    if (stored[i] !== shown[i]) names.set(stored[i], shown[i]);
  }
  return names;
}

function nameKeyIn(dialect) {
  let key = nameKeys.get(dialect);
  if (key === undefined) {
    const names = namesOfKeys(ReflectGet, dialect);
    key = names?.get('name') ?? 'name';
    nameKeys.set(dialect, key);
  }
  return key;
}

// Returns |name| as |dialect| spells it where it is the name of a builtin or of
// node-speak's own functions: console.log's name 'log' is 'reg' in js-spa.
function spellingIn(dialect, name) {
  let names = spellings.get(dialect);
  if (names === undefined) {
    names = new SafeMap();
    spellings.set(dialect, names);
  }
  let spelling = names.get(name);
  if (spelling === undefined) {
    // A marked object shows a canonical name that it has as a key in the
    // spelling of the code that lists its keys.
    const probe = { __proto__: null, [name]: 0 };
    markSourceDialectCore(probe);
    spelling = namesOfKeys(probe, dialect)?.get(name) ?? name;
    names.set(name, spelling);
  }
  return spelling;
}

function globalNamesIn(dialect) {
  let names = globalNames.get(dialect);
  if (names === undefined) {
    names = namesOfKeys(globalThis, dialect);
    // Try again next time if a global collides now.
    if (names === undefined) return new SafeMap();
    globalNames.set(dialect, names);
  }
  return names;
}

// Returns the own string keys of |object|, as stored, that Object.keys(), or
// with |showHidden| Object.getOwnPropertyNames(), list. Keys as js-eng lists
// them would not tell a custom key from the core name it collides with.
function ownKeys(object, showHidden) {
  return getOwnKeysAsStored(object, showHidden ? ALL_PROPERTIES : ONLY_ENUMERABLE);
}

// Returns the name that own key |key| of |object|, as stored, shows as.
function keyName(object, key) {
  let names = keyNames.get(object);
  if (names === undefined) {
    names = namesOfKeys(object, reader) ?? new SafeMap();
    keyNames.set(object, names);
  }
  return names.get(key) ?? plainKey(key);
}

// Returns whether the reader can write |name| as a key without quotes.
function isIdentifierName(name) {
  return RegExpPrototypeExec(identifierRegExp, name) !== null;
}

// Returns the name of function |fn|.
function functionName(fn) {
  let name;
  let shown;
  try {
    name = fn.name;
    shown = callerIn(reader)(ReflectGet, fn, nameKeyIn(reader));
  } catch {
    return name;
  }
  // V8 shows the native name of a builtin or of node-speak's functions in the
  // reader's spelling, but one that node-speak sets as a string as it is, as
  // util.promisify does on the functions it returns.
  if (shown === name && typeof name === 'string' && hasCanonicalName(fn)) {
    shown = spellingIn(reader, name);
  }
  return shown;
}

// Returns the length of the spelling of class in a dialect other than js-eng
// that |source|, the source text of a function, starts with, or 0.
function classKeywordLength(source) {
  if (classKeywords === undefined) {
    classKeywords = [];
    const dialects = ObjectKeys(cjsWords);
    for (let i = 0; i < dialects.length; i++) {
      const { keywords } = cjsWords[dialects[i]];
      const spellings = ObjectKeys(keywords);
      for (let j = 0; j < spellings.length; j++) {
        if (keywords[spellings[j]] === 'class') {
          ArrayPrototypePush(classKeywords, spellings[j]);
        }
      }
    }
  }
  for (let i = 0; i < classKeywords.length; i++) {
    if (StringPrototypeStartsWith(source, classKeywords[i])) {
      return classKeywords[i].length;
    }
  }
  return 0;
}

// Notes |constructor|, a function whose name is |name|, so that showName()
// shows |name| as the function's name.
function noteConstructor(name, constructor) {
  if (constructorNames.has(name)) return;
  const shown = functionName(constructor);
  if (typeof shown === 'string' && shown !== name) {
    constructorNames.set(name, shown);
  }
}

// Returns how to show |name|, the canonical name of a constructor or a
// Symbol.toStringTag: as the name of the constructor that noteConstructor()
// noted, or of the global binding it names, and otherwise as it is.
function showName(name) {
  return constructorNames.get(name) ?? globalNamesIn(reader).get(name) ?? name;
}

// Returns |errorString|, the first line of the stack of |error| as
// internal/errors writes it, with the name of a builtin error at its start as
// |dialect|, that of the code that captured the stack, spells it. The names in
// the stack's call sites are already in |dialect|.
function showStackErrorName(dialect, error, errorString) {
  // The error's name, and the object that holds it.
  let holder = error;
  let name;
  try {
    while (holder !== null) {
      const descriptor = ObjectGetOwnPropertyDescriptor(holder, 'name');
      if (descriptor !== undefined) {
        name = descriptor.value;
        break;
      }
      holder = ObjectGetPrototypeOf(holder);
    }
    // Only the prototype of a builtin error class, of any realm, holds a
    // builtin's name.
    const constructor =
      ObjectGetOwnPropertyDescriptor(holder, 'constructor')?.value;
    if (typeof name !== 'string' || !hasCanonicalName(constructor) ||
        ObjectGetOwnPropertyDescriptor(constructor, 'prototype')?.value !==
          holder) {
      return errorString;
    }
  } catch {
    return errorString;
  }
  const shown = globalNamesIn(dialect).get(name);
  const next = errorString[name.length];
  if (shown === undefined || !StringPrototypeStartsWith(errorString, name) ||
      (next !== undefined && next !== ':' && next !== ' ')) {
    return errorString;
  }
  return `${shown}${StringPrototypeSlice(errorString, name.length)}`;
}

module.exports = {
  begin,
  classKeywordLength,
  functionName,
  isIdentifierName,
  keyName,
  noteConstructor,
  ownKeys,
  showName,
  showStackErrorName,
};
