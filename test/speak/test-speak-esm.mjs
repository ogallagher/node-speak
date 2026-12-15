// Smoke test: the ESM loader compiles each module with the dialect named by
// its `//# sourceDialect=` magic comment.

import '../common/index.mjs';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import * as fixtures from '../common/fixtures.mjs';
import { spawnSyncAndAssert } from '../common/child_process.js';

const modulo = pathToFileURL(fixtures.path('speak', 'modulo.mjs')).href;
const principal = pathToFileURL(fixtures.path('speak', 'principal.mjs')).href;

// Import a js-spa module that imports another js-spa module.
{
  const { resultado } = await import(principal);
  assert.deepStrictEqual(resultado, {
    cuatro: 4,
    seis: 6,
    espacioCuatro: 4,
    total: 5,
    metaUrl: modulo,
    propioUrl: principal,
  });
}

// require() a js-spa ES module.
{
  const require = createRequire(import.meta.url);
  const { cuatro, default: Contador } = require(fixtures.path('speak', 'modulo.mjs'));
  assert.strictEqual(cuatro, 4);
  assert.strictEqual(new Contador().suma(7).total, 7);
}

// Module syntax detection works for a js-spa .js file without a "type" field.
spawnSyncAndAssert(process.execPath, [fixtures.path('speak', 'detecta.js')], {
  stdout: 'cuatro 4\n',
  stderr: '',
});
