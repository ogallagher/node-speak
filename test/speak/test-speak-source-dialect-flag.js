'use strict';

// V8's --source-dialect flag sets the dialect of user JavaScript that has no
// `//# sourceDialect=` magic comment. node-speak's own JavaScript (the
// builtins, and the wrappers and facades it generates) stays js-eng whatever
// the flag says.

require('../common');
const assert = require('assert');
const fixtures = require('../common/fixtures');
const tmpdir = require('../common/tmpdir');
const { spawnSyncAndAssert } = require('../common/child_process');

// Builtins compiled after startup, and the require(esm) facade.
spawnSyncAndAssert(process.execPath, [
  '--no-warnings',
  '--source-dialect=js-spa',
  fixtures.path('speak', 'sin-comentario.js'),
], {
  stdout: 'function 4 true\n',
  stderr: '',
});

// The wrapper around -e and -p code.
spawnSyncAndAssert(process.execPath, [
  '--source-dialect=js-spa',
  '-p', 'tipode función() {}',
], {
  stdout: 'function\n',
  stderr: '',
});

// The facade of a WebAssembly module.
spawnSyncAndAssert(process.execPath, [
  '--no-warnings',
  '--source-dialect=js-spa',
  '--experimental-wasm-modules',
  fixtures.path('speak', 'wasm-sin-comentario.mjs'),
], {
  stdout: '30\n',
  stderr: '',
});

// The REPL's list of globals, and the regular expressions it runs on errors.
spawnSyncAndAssert(process.execPath, ['--source-dialect=js-spa', '-i'], {
  input: 'sea x = 3\nconsola.reg(x + 1)\nnoExiste\n.sal\n',
}, {
  stdout(output) {
    assert.match(output, /^> 4$/m);
    // The REPL shows the error in js-spa: ReferenceError is ErrorReferencia.
    assert.match(output, /ErrorReferencia: \S*noExiste is not defined/);
  },
});

// The stack function behind mock.module().
spawnSyncAndAssert(process.execPath, [
  '--no-warnings',
  '--source-dialect=js-spa',
  '--experimental-test-module-mocks',
  fixtures.path('speak', 'mock-sin-comentario.mjs'),
], {
  stdout: '#\n',
  stderr: '',
});

// The tick processor behind --prof-process.
{
  tmpdir.refresh();
  const log = tmpdir.resolve('prof.log');
  spawnSyncAndAssert(process.execPath, [
    '--prof', '--no-logfile-per-isolate', `--logfile=${log}`,
    '-e', 'for (let i = 0; i < 1e6; i++);',
  ], { stderr: '' });
  spawnSyncAndAssert(process.execPath, [
    '--no-warnings', '--source-dialect=js-spa', '--prof-process', log,
  ], {
    stdout: /Statistical profiling result/,
  });
}
