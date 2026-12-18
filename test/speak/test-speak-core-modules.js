'use strict';

// Node marks its builtin modules, process, timers, require and modules as
// core, so js-spa code sees their names as nspeak-identifiers spells them. This
// walks the objects of node-speak#7's core set, and checks from js-spa code
// that each listed name has its js-spa spelling there, and that the English
// name is hidden. A failure names an object that lacks its mark.

const common = require('../common');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const fixtures = require('../common/fixtures');
const { spawnSyncAndAssert } = require('../common/child_process');

const { visible, nombreDe } = require(fixtures.path('speak', 'nucleo-acceso.js'));

const root = path.join(__dirname, '..', '..');
const listDir = path.join(root, 'packages', 'nspeak-identifiers');

// Lines "spelling, name" of a list, by name.
function readList(file) {
  const spellings = new Map();
  const globals = [];
  let section = '';
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (line.startsWith('#')) {
      section = line.slice(1).trim();
      continue;
    }
    const match = /^([^%\s][^,]*),\s*(\S+)/.exec(line);
    if (!match) continue;
    spellings.set(match[2], match[1]);
    if (section === 'global') globals.push(match[2]);
  }
  return { spellings, globals };
}

const node = readList(path.join(listDir, 'identifiers-spa.txt'));
const v8 = readList(
  path.join(root, 'deps', 'v8-speak', 'src', 'parsing', 'identifiers', 'identifiers-spa.txt'));
// An English name that is also a js-spa spelling stays visible.
const spelled = new Set([...node.spellings.values(), ...v8.spellings.values()]);

const stop = new Set([Object.prototype, Function.prototype, null]);
for (const C of [Uint8Array, Object.getPrototypeOf(Uint8Array), Array, Error, Map, Set, Promise])
  stop.add(C.prototype);
const seen = new Set();
const problems = [];
let checked = 0;

// The listed own names of obj and of its prototype chain, up to a V8 builtin
// prototype, checked on the object that holds each.
function chain(obj, place) {
  for (let o = obj; o && !stop.has(o); o = Object.getPrototypeOf(o)) {
    if (seen.has(o)) return;
    seen.add(o);
    for (const name of Object.getOwnPropertyNames(o)) {
      const spelling = node.spellings.get(name);
      if (spelling === undefined) continue;
      checked++;
      if (!visible(o, spelling))
        problems.push(`${place}: ${spelling} (${name}) is not visible`);
      if (spelling !== name && !spelled.has(name) && visible(o, name))
        problems.push(`${place}: ${name} is visible in js-spa`);
    }
    place += '.__proto__';
  }
}

// A module or class, and the classes and functions it holds. Runs no getters.
function unit(obj, place) {
  chain(obj, place);
  for (const name of Object.getOwnPropertyNames(obj)) {
    const { value } = Object.getOwnPropertyDescriptor(obj, name);
    if (typeof value !== 'function') continue;
    chain(value, `${place}.${name}`);
    if (value.prototype && typeof value.prototype === 'object')
      chain(value.prototype, `${place}.${name}.prototype`);
  }
}

(async () => {
  chain(process, 'process');
  for (const name of ['Buffer', 'URL', 'URLSearchParams']) unit(globalThis[name], name);
  const timeout = setTimeout(() => {}, 1);
  clearTimeout(timeout);
  chain(timeout, 'Timeout');
  const immediate = setImmediate(() => {});
  clearImmediate(immediate);
  chain(immediate, 'Immediate');
  chain(require, 'require');
  chain(require.resolve, 'require.resolve');
  chain(module, 'module');

  for (const id of ['fs', 'path', 'os', 'url', 'util', 'events', 'timers', 'child_process', 'http'])
    unit(require(id), id);
  unit(fs.promises, 'fs.promises');
  unit(path.win32, 'path.win32');
  unit(path.posix, 'path.posix');
  unit(require('util').types, 'util.types');
  const handle = await fs.promises.open(__filename);
  chain(handle, 'FileHandle');
  await handle.close();

  assert.deepStrictEqual(problems, []);
  // The walk reaches most of the list.
  assert(checked > 400, `checked ${checked} names`);

  // Functions are named in the dialect that reads the name.
  assert.strictEqual(nombreDe(fs.readFile), 'leeArchivo');
  assert.strictEqual(fs.readFile.name, 'readFile');
  assert.strictEqual(nombreDe(require('http').createServer), 'creaServidor');
})().then(common.mustCall());

// Each listed global that this process has is bound under its js-spa spelling.
{
  const wrapper = new Set(['require', 'module', 'exports', '__filename', '__dirname']);
  const spellings = node.globals
    .filter((name) => !wrapper.has(name) && typeof globalThis[name] !== 'undefined')
    .map((name) => node.spellings.get(name));
  assert(spellings.length > 40);
  const code = 'const faltan = [];\n' + spellings.map(
    (s) => `si (tipode ${s} === 'undefined') faltan.pega('${s}');`,
  ).join('\n') + '\nconsola.reg(JSON.serializa(faltan));';
  spawnSyncAndAssert(process.execPath, ['--source-dialect=js-spa', '-e', code], {
    stdout: '[]\n',
  });
}

// A js-spa http server and client, which serve and fetch a file's first line.
spawnSyncAndAssert(process.execPath, [fixtures.path('speak', 'nucleo-http.js')], {
  stdout: 'nucleo-http.js //# sourceDialect=js-spa\n',
});
