'use strict';

// Node replaces V8's console with its own, which is marked as core: each
// source dialect calls the console methods by its own names, as it does the
// methods of V8's builtins (js-spa `consola.reg` is `console.log`).

const common = require('../common');
const assert = require('assert');
const { Console } = require('console');
const { Writable } = require('stream');
const fixtures = require('../common/fixtures');
const { spawnSyncAndAssert } = require('../common/child_process');

const main = fixtures.path('speak', 'consola.js');
const {
  Grito,
  mismaConsola,
  claves,
  copia,
  escribe,
  leeReg,
  leeLog,
  cambiaReg,
} = require(fixtures.path('speak', 'consola-modulo.js'));

const expected = {
  stdout: [
    'reg 1',
    'info',
    'grupo',
    '  dentro',
    '┌─────────┬───┐',
    '│ (index) │ 0 │',
    '├─────────┼───┤',
    '│ 0       │ 1 │',
    '└─────────┴───┘',
    'veces: 1',
    'undefined function false true',
    '',
  ].join('\n'),
  stderr: 'advierte\n',
};

// The global console, from the startup snapshot and without it, and in a
// worker, which creates its own.
spawnSyncAndAssert(process.execPath, [main], expected);
spawnSyncAndAssert(process.execPath, ['--no-node-snapshot', main], expected);
spawnSyncAndAssert(process.execPath, [
  '-e', `new (require('worker_threads').Worker)(${JSON.stringify(main)})`,
], expected);

// The REPL creates a console for its context.
spawnSyncAndAssert(process.execPath, ['--source-dialect=js-spa', '-i'], {
  input: 'consola.reg("uno", tipode consola.log)\n.exit\n',
}, {
  stdout: /^> uno undefined$/m,
});

// require('console') is the global console. Its keys show as js-spa names.
assert.strictEqual(mismaConsola, true);
assert(claves.includes('reg'));
assert(!claves.includes('log'));
assert(Object.keys(console).includes('log'));

// A copy is plain data, with the keys as they are stored.
assert.strictEqual(copia.log, console.log);
assert.strictEqual(leeLog(copia), console.log);
assert.strictEqual(leeReg(copia), undefined);

// Console instances and subclasses inherit the mark.
{
  let output = '';
  const stream = new Writable({
    decodeStrings: false,
    write(chunk, encoding, callback) {
      output += chunk;
      callback();
    },
  });

  const instance = new Console(stream);
  escribe(instance, 'hola');
  assert.strictEqual(leeReg(instance), instance.log);
  assert.strictEqual(leeLog(instance), undefined);

  const grito = new Grito(stream);
  escribe(grito, 'hola');
  grito.log('hello');

  assert.strictEqual(output, 'hola\n¡hola!\n¡hello!\n');
}

// Assigning the js-spa name replaces the method for every dialect.
{
  const { log } = console;
  const replacement = common.mustCall((text) => assert.strictEqual(text, 'x'));
  cambiaReg(console, replacement);
  assert.strictEqual(console.log, replacement);
  console.log('x');
  console.log = log;
  assert.strictEqual(leeReg(console), log);
}
