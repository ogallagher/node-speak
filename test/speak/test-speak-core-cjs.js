'use strict';

// js-spa CommonJS modules use the js-spa names of the module wrapper
// (requiere, módulo, expos, __nombreArchivo, __nombreDir), of require and of
// Module instances. The English names are not bound there. js-eng and js-spa
// modules require each other.

require('../common');
const assert = require('assert');
const fixtures = require('../common/fixtures');
const { spawnSyncAndAssert } = require('../common/child_process');

const main = fixtures.path('speak', 'nucleo-cjs.js');
const expected = {
  stdout: [
    'requiere function function true object',
    'módulo true . false true',
    'nombres nucleo-cjs.js speak',
    'ingles undefined undefined undefined undefined undefined',
    'eng 2 function false',
    '',
  ].join('\n'),
  stderr: '',
};
spawnSyncAndAssert(process.execPath, [main], expected);
spawnSyncAndAssert(process.execPath, ['--no-node-snapshot', main], expected);

// Required from js-eng, its exports keep the names it gave them.
const spa = require(main);
assert.deepStrictEqual({ ...spa }, { zeta: 1 });
assert.strictEqual(require.cache[main].exports, spa);

