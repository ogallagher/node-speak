'use strict';

// A stack shows the names of builtins, and of node-speak's own functions, as
// the code that captured it spells them, whichever code reads it: an error
// from js-spa code reads ErrorTipo and Arreglo.mapea, where one from js-eng
// code reads TypeError and Array.map. The names of user functions are as
// written.

require('../common');
const assert = require('assert');
const util = require('util');
const fixtures = require('../common/fixtures');
const {
  spawnSyncAndAssert,
  spawnSyncAndExit,
} = require('../common/child_process');

const pila = require(fixtures.path('speak', 'pila.js'));

// Read in js-eng code, here, for the first time.
const mapea = pila.mapea();
assert.match(mapea.stack, /^ErrorTipo: mal\n {4}at interna \(/);
assert.match(mapea.stack, /\n {4}at Arreglo\.mapea \(<anonymous>\)\n/);
assert.match(mapea.stack, /\n {4}at Objeto\.<anonymous> \(/);
assert.match(util.inspect(mapea), /^ErrorTipo: mal\n {4}at interna \(/);

// The types of builtin objects.
assert.match(pila.metodo().stack, /\n {4}at Objeto\.m \(/);

// node-speak's own errors and functions, under the names js-spa gives them.
const nodo = pila.nodo().stack;
assert.match(nodo, /^ErrorRango \[ERR_OUT_OF_RANGE\]: /);
assert.match(nodo, /\n {4}at Función\.reserva \(node:buffer:/);

// The name of a builtin error class, inherited too, but not a name that user
// code sets.
assert.match(pila.heredado().stack, /^ErrorTipo: heredado\n/);
assert.match(pila.nombrePropio().stack, /^TypeError: propio\n/);

// js-eng code's errors keep canonical names.
let eng;
try {
  [1].map(() => { throw new TypeError('bad'); });
} catch (err) {
  eng = err;
}
assert.match(eng.stack, /^TypeError: bad\n/);
assert.match(eng.stack, /\n {4}at Array\.map \(<anonymous>\)\n/);

// An uncaught error.
spawnSyncAndExit(process.execPath, [
  fixtures.path('speak', 'pila-sin-atrapar.js'),
], {
  status: 1,
  signal: null,
  stderr(output) {
    assert.match(output, /\nErrorTipo: mal\n {4}at interna \(/);
    assert.match(output, /\n {4}at Arreglo\.mapea \(<anonymous>\)\n/);
  },
});

// The REPL.
spawnSyncAndAssert(process.execPath, ['--source-dialect=js-spa', '-i'], {
  input: '[1].mapea((x) => nulo.y)\n.exit\n',
}, {
  stdout(output) {
    assert.match(output, /Uncaught ErrorTipo: Cannot read properties of null/);
    assert.match(output, /\n {4}at Arreglo\.mapea \(<anonymous>\)\n/);
  },
});
