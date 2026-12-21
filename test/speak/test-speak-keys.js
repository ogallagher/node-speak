'use strict';

// js-spa code that writes the js-eng name of a protocol property, such as
// {value: 1}, defines a custom key, distinct from js-spa {valor: 1}, whose key
// is "value". Node's internals are js-eng, where listing the custom key, or
// reading "value" beside it, throws. Internals that take objects as data
// handle such keys: deep equality compares keys as stored, and APIs that take
// keys as strings take a custom key by its name, as JSON text does.

const common = require('../common');
const assert = require('assert');
const http = require('http');
const querystring = require('querystring');
const url = require('url');
const util = require('util');
const { execFileSync } = require('child_process');
const { Console } = require('console');
const { Writable } = require('stream');
const { Worker } = require('worker_threads');
const fixtures = require('../common/fixtures');

const {
  simple, canonica, ambas, cadena, cadenas, heredada, lista, opciones,
  tenEntorno, ponEntorno,
} = require(fixtures.path('speak', 'claves-datos.js'));

assert.throws(() => Object.keys(simple()), {
  name: 'TypeError',
  message: /'value' is ambiguous/,
});

// Deep equality compares keys as stored: a custom key equals only itself.
assert.deepStrictEqual(simple(), simple());
assert.deepStrictEqual(ambas(), ambas());
assert.deepStrictEqual(lista(), lista());
assert.deepStrictEqual({ a: simple() }, { a: simple() });
// Loose deep equality takes the same path.
// eslint-disable-next-line no-restricted-properties
assert.deepEqual(simple(), simple());
assert.deepStrictEqual(canonica(), { value: 1 });
assert.notDeepStrictEqual(simple(), canonica());
assert.notDeepStrictEqual(canonica(), simple());
assert.notDeepStrictEqual(simple(), { value: 1 });
assert.notDeepStrictEqual(ambas(), { value: 1 });
assert.notDeepStrictEqual(lista(), [1]);
assert.strictEqual(util.isDeepStrictEqual(simple(), simple()), true);
assert.strictEqual(util.isDeepStrictEqual(simple(), canonica()), false);
assert.throws(() => assert.deepStrictEqual(simple(), canonica()),
              { name: 'AssertionError' });

// Validation objects of assert.throws.
assert.throws(() => { throw simple(); }, simple());
assert.throws(() => { throw ambas(); }, ambas());
assert.throws(() => { throw ambas(); }, { value: 1 });
assert.throws(() => assert.throws(() => { throw canonica(); }, simple()),
              { name: 'AssertionError' });

// APIs that take keys as strings.
assert.strictEqual(querystring.stringify(cadena()), 'value=x');
assert.strictEqual(querystring.stringify(cadenas()), 'value=b');
assert.strictEqual(
  url.format({ protocol: 'http', host: 'a', query: cadena() }),
  'http://a?value=x');
assert.strictEqual(new URLSearchParams(cadena()).toString(), 'value=x');
assert.strictEqual(new URLSearchParams(cadenas()).toString(), 'value=b');
assert.strictEqual(new Headers(cadena()).get('value'), 'x');

assert.deepStrictEqual(
  util.parseArgs({ args: ['--value', 'v'], options: opciones() }).values,
  { __proto__: null, value: 'v' });

// The environment of child processes, inherited keys included, and of
// workers.
const printValue = ['-p', 'process.env.value + process.env.x'];
assert.strictEqual(
  execFileSync(process.execPath, printValue, { env: cadena() }).toString(),
  'xundefined\n');
assert.strictEqual(
  execFileSync(process.execPath, printValue, { env: heredada() }).toString(),
  'py\n');
// process.env is keyed by strings: js-spa process.env.value is the variable
// value.
ponEntorno('z');
assert.strictEqual(process.env.value, 'z');
assert.strictEqual(tenEntorno(), 'z');
Object.assign(process.env, cadena());
assert.strictEqual(tenEntorno(), 'x');
delete process.env.value;
assert.strictEqual(tenEntorno(), undefined);

new Worker(
  'require("worker_threads").parentPort.postMessage(process.env.value)',
  { eval: true, env: cadena() },
).on('message', common.mustCall((value) => assert.strictEqual(value, 'x')));

// console.table shows a custom key by its name.
let table = '';
const out = new Writable({
  write(chunk, encoding, callback) {
    table += chunk;
    callback();
  },
});
new Console(out).table([simple()]);
assert.match(table, /│ \(index\) │ value │/);
assert.match(table, /│ +0 +│ +1 +│/);

// HTTP headers, from the client and from the server, with and without headers
// set before writeHead().
const server = http.createServer(common.mustCall((req, res) => {
  assert.strictEqual(req.headers.value, 'x');
  if (req.url === '/set') res.setHeader('a', 'b');
  res.writeHead(200, cadena());
  res.end();
}, 2));
server.listen(0, common.mustCall(() => {
  let pending = 2;
  for (const path of ['/', '/set']) {
    http.get({ port: server.address().port, path, headers: cadena() },
             common.mustCall((res) => {
               assert.strictEqual(res.headers.value, 'x');
               res.resume();
               if (--pending === 0) server.close();
             }));
  }
}));
