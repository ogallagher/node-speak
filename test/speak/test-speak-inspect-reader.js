'use strict';

// util.inspect, and so console.log and the REPL, shows values to the code that
// asked in that code's source dialect: keys, function and constructor names,
// and the names of builtin error classes in js-spa spellings for js-spa code.
// Output for js-eng code does not change.

require('../common');
const assert = require('assert');
const util = require('util');
const fixtures = require('../common/fixtures');
const { spawnSyncAndAssert } = require('../common/child_process');

spawnSyncAndAssert(process.execPath, [fixtures.path('speak', 'lector.js')], {
  stdout(output) {
    const lines = output.split('\n');
    assert.deepStrictEqual(lines.slice(0, 8), [
      '{ valor: 1, value: 2 }',
      '{ tamaño: 1 }',
      '[Function: desde]',
      'Mapa(1) { 1 => 2 }',
      '[ Promesa { <pending> } ]',
      '[Objeto: null prototype] {}',
      '[class Punto]',
      '{ valor: 1 }',
    ]);
    assert.match(lines[8], /^ErrorTipo: mal$/);
    assert.match(lines[9], /^ {4}at /);
    // The methods of the console, which are bound functions, have names in
    // the reader's spelling too.
    assert.match(output, /^Objeto \[consola\] \{$/m);
    assert.match(output, /^ {2}reg: \[Function: reg\],$/m);
    // The Console class of the console is a core identifier.
    assert.match(output, /^ {2}Consola: \[Function: Consola\],?$/m);
    assert.strictEqual(lines.at(-3), '[Function: reg]');
    assert.strictEqual(lines.at(-2), 'reg advierte Consola true');
  },
  stderr: '',
});

// js-eng code sees canonical names.
assert.strictEqual(util.inspect(new Map([[1, 2]])), 'Map(1) { 1 => 2 }');
assert.strictEqual(util.inspect(Array.from), '[Function: from]');
assert.strictEqual(util.inspect({ 'tamaño': 1 }), "{ 'tamaño': 1 }");
assert.strictEqual(util.inspect(console.log), '[Function: log]');
assert.strictEqual(console.log.name, 'log');
assert.strictEqual(new console.Console(process.stdout).warn.name, 'warn');
assert.strictEqual(console.Console.name, 'Console');
assert.strictEqual(require('console').Console, console.Console);
assert.deepStrictEqual(Object.getOwnPropertyDescriptor(console.log, 'name'), {
  value: 'log',
  writable: false,
  enumerable: false,
  configurable: true,
});
// A class in js-spa is a class to every reader.
assert.strictEqual(
  util.inspect(require(fixtures.path('speak', 'clase.js'))),
  '[class Punto]');

// The REPL shows results in the dialect that lines are parsed in.
spawnSyncAndAssert(process.execPath, ['--source-dialect=js-spa', '-i'], {
  input: 'nuevo Mapa([[1, 2]])\n({ valor: 1 })\nArreglo.desde\n.exit\n',
}, {
  stdout(output) {
    assert.match(output, /^> Mapa\(1\) \{ 1 => 2 \}$/m);
    assert.match(output, /^> \{ valor: 1 \}$/m);
    assert.match(output, /^> \[Function: desde\]$/m);
  },
});
