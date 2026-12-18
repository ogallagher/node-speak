'use strict';

// Node's globals and process have js-spa spellings (node-speak#7): Colchón,
// URL, proceso and the timers. process.env stays keyed by data.

require('../common');
const fixtures = require('../common/fixtures');
const { spawnSyncAndAssert } = require('../common/child_process');

const main = fixtures.path('speak', 'nucleo-globales.js');
const env = { ...process.env, nombre: 'ana', name: 'bo' };
const expected = {
  stdout: [
    'colchón 686f6c61 true 104',
    'url /ruta 1 ejemplo.com',
    'proceso number true ana bo',
    'ingles undefined undefined undefined undefined',
    'eventos inmediato intervalo microtarea temporizador',
    '',
  ].join('\n'),
  stderr: '',
};

// From the startup snapshot and without it, and in a worker.
spawnSyncAndAssert(process.execPath, [main, 'x'], { env }, expected);
spawnSyncAndAssert(process.execPath, ['--no-node-snapshot', main, 'x'], { env }, expected);
spawnSyncAndAssert(process.execPath, [
  '-e', `new (require('worker_threads').Worker)(${JSON.stringify(main)}, { argv: ['x'] })`,
], { env }, expected);

// -e and -p define the CommonJS names as globals.
spawnSyncAndAssert(process.execPath, [
  '--source-dialect=js-spa', '-p',
  '[tipode requiere, tipode módulo, tipode expos, __nombreArchivo, ' +
  'tipode __nombreDir, tipode require, tipode proceso.dirActual].une(" ")',
], {
  stdout: 'function object object [eval] string undefined function\n',
  stderr: '',
});

// The REPL.
spawnSyncAndAssert(process.execPath, ['--source-dialect=js-spa', '-i'], {
  input: 'consola.reg(tipode proceso.dirActual, tipode requiere, tipode Colchón.reserva)\n.exit\n',
}, {
  stdout: /^> function function function$/m,
});
