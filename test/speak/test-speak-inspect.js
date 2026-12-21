'use strict';

// js-spa code that writes the js-eng name of a protocol property, such as
// {value: 1}, defines a custom key, distinct from js-spa {valor: 1}. Listing
// it in js-eng throws, since it would read as the core name there, but
// util.inspect, which is js-eng, shows it by its name, as JSON text does.

require('../common');
const assert = require('assert');
const util = require('util');
const fixtures = require('../common/fixtures');
const { spawnSyncAndAssert } = require('../common/child_process');

const main = fixtures.path('speak', 'claves-eng.js');
spawnSyncAndAssert(process.execPath, [main], {
  stdout: [
    '{ value: 1 }',
    '{ value: 1, value: 2, done: 3 }',
    '[ 1, value: 2 ]',
    '{ value: { done: 1 } }',
    '',
  ].join('\n'),
  stderr: '',
});

const { simple, ambos, lista } = require(main);
assert.throws(() => Object.keys(simple), {
  name: 'TypeError',
  message: /'value' is ambiguous/,
});
assert.strictEqual(util.inspect(simple), '{ value: 1 }');
assert.strictEqual(util.inspect(simple, { showHidden: true }), '{ value: 1 }');
assert.strictEqual(util.inspect(ambos), '{ value: 1, value: 2, done: 3 }');
assert.strictEqual(util.inspect(lista), '[ 1, value: 2 ]');
assert.strictEqual(util.inspect(lista, { showHidden: true }),
                   '[ 1, [length]: 1, value: 2 ]');

// The REPL shows results in the same way.
spawnSyncAndAssert(process.execPath, ['--source-dialect=js-spa', '-i'], {
  input: '({ value: 1 })\n.exit\n',
}, {
  stdout: /^> \{ value: 1 \}$/m,
});
