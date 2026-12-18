// js-spa ES modules import builtins by their js-spa names: named, namespace
// and default imports. Named imports of a js-spa CommonJS module work, since
// its exports are found in its js-spa source.

import '../common/index.mjs';
import * as fixtures from '../common/fixtures.mjs';
import { spawnSyncAndAssert, spawnSyncAndExit } from '../common/child_process.js';

{
  const main = fixtures.path('speak', 'nucleo-esm.mjs');
  const expected = {
    stdout: [
      'nombrado //# sourceDialect=js-spa',
      'espacio nucleo-esm.mjs undefined',
      'defecto true undefined',
      'cjs true',
      '',
    ].join('\n'),
    stderr: '',
  };
  spawnSyncAndAssert(process.execPath, [main], expected);
  spawnSyncAndAssert(process.execPath, ['--no-node-snapshot', main], expected);
}

// A .js file without a "type" field that declares `módulo`, which the
// CommonJS wrapper binds, runs as an ES module.
spawnSyncAndAssert(process.execPath, [fixtures.path('speak', 'nucleo-detecta.js')], {
  stdout: 'esm undefined\n',
  stderr: '',
});

// Calling `requiere` in an ES module gives Node's hint, which names it in
// English, as V8 names an undefined global.
spawnSyncAndExit(process.execPath, [fixtures.path('speak', 'nucleo-ambito.mjs')], {
  status: 1,
  signal: null,
  stderr: /require is not defined in ES module scope, you can use import instead/,
});
