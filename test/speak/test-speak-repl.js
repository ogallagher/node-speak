'use strict';

// The REPL reads and shows names in the dialect that --source-dialect selects
// for what it evaluates: its default commands by the dialect's spellings
// (js-spa `.sal` is `.exit`, and `.exit` is not a command there), and the
// names that Tab completes as the dialect spells them.

require('../common');
const assert = require('assert');
const fixtures = require('../common/fixtures');
const { spawnSyncAndAssert } = require('../common/child_process');

// Commands.
spawnSyncAndAssert(process.execPath, ['--source-dialect=js-spa', '-i'], {
  input: '.ayuda\n.exit\nconsola.reg("sigue")\n.sal\n',
}, {
  stdout(output) {
    const help = output.match(/^(?:> )?(\.\S+)/gm)
      .map((line) => line.replace(/^> /, ''));
    assert.deepStrictEqual(help, [
      '.ayuda', '.carga', '.guarda', '.rompe', '.sal', '.vacía',
    ]);
    assert.match(output, /^> Invalid REPL keyword$/m);
    assert.match(output, /^> sigue$/m);
  },
});

// js-eng keeps Node's command names.
spawnSyncAndAssert(process.execPath, ['-i'], {
  input: '.help\n.sal\n.exit\n',
}, {
  stdout(output) {
    assert.match(output, /^> \.break +Sometimes/m);
    assert.match(output, /^\.exit +Exit the REPL$/m);
    assert.match(output, /^> Invalid REPL keyword$/m);
  },
});

// Completions.
const lines = [
  '.',
  '.s',
  'proceso.pla',
  'proceso.versió',
  'consola.r',
  'proc',
  'func',
  "requiere('f",
  'Colch',
];

function completions(dialect) {
  let result;
  spawnSyncAndAssert(process.execPath, [
    `--source-dialect=${dialect}`,
    fixtures.path('speak', 'repl-completa.js'),
    ...lines,
  ], {
    stdout(output) {
      result = JSON.parse(output);
    },
    stderr: '',
  });
  return result;
}

const spa = completions('js-spa');
for (const kind of ['global', 'context']) {
  const c = spa[kind];
  const message = `${kind}: ${JSON.stringify(c)}`;
  assert.deepStrictEqual(c['.'].sort(),
                         ['ayuda', 'carga', 'guarda', 'rompe', 'sal', 'vacía'],
                         message);
  assert.deepStrictEqual(c['.s'], ['sal'], message);
  assert.ok(c['proceso.pla'].includes('proceso.plataforma'), message);
  assert.ok(c['proceso.versió'].includes('proceso.versión'), message);
  assert.ok(c['consola.r'].includes('consola.reg'), message);
  assert.ok(c.proc.includes('proceso'), message);
  assert.ok(!c.proc.includes('process'), message);
  assert.ok(c.func.includes('función'), message);
  assert.ok(!c.func.includes('function'), message);
  assert.ok(c["requiere('f"].includes('fs'), message);
  assert.ok(c.Colch.includes('Colchón'), message);
}

// The same lines in js-eng complete as in Node.
const eng = completions('js-eng');
for (const kind of ['global', 'context']) {
  const c = eng[kind];
  const message = `${kind}: ${JSON.stringify(c)}`;
  assert.deepStrictEqual(c['.s'], ['save'], message);
  assert.deepStrictEqual(c['proceso.pla'], [], message);
  assert.ok(c.proc.includes('process'), message);
  assert.ok(c.func.includes('function'), message);
  assert.ok(!c["requiere('f"].includes('fs'), message);
}
