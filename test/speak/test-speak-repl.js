'use strict';

// The REPL reads and shows names in the dialect that --source-dialect selects
// for what it evaluates: its default commands by the dialect's spellings
// (js-spa `.sal` is `.exit`, and `.exit` is not a command there), and the
// names that Tab completes as the dialect spells them. It reads input that is
// incomplete in the dialect over more lines, and awaits at the top level.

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

// Multi-line input: an input that is incomplete in the dialect waits for the
// next line, and one that more lines cannot fix is an error at once.
spawnSyncAndAssert(process.execPath, ['--source-dialect=js-spa', '-i'], {
  input: [
    'función doble(x) {',
    '  devuelve x * 2;',
    '}',
    'consola.reg(doble(21))',
    'si (cierto) {',
    '  consola.reg("si")',
    '} sino {',
    '}',
    // `function` is a name in js-spa.
    'sea function = 7',
    'consola.reg([function,',
    '  8])',
    // An object literal, not a block.
    '{ a: función () {} }',
    'función 1 {',
    'consola.reg("después")',
    '.sal',
    '',
  ].join('\n'),
}, {
  stdout(output) {
    assert.match(output, /^> \.\.\. \.\.\. undefined\n> 42$/m);
    assert.match(output, /^> \.\.\. \.\.\. \.\.\. si$/m);
    assert.match(output, /^> \.\.\. \[ 7, 8 \]$/m);
    assert.match(output, /^> \{ a: \[Function: a\] \}$/m);
    assert.match(output, /^Uncaught SyntaxError: Unexpected number$/m);
    assert.match(output, /^> después$/m);
  },
});

// Top-level await in the dialect: declarations stay in the REPL's scope. The
// lines are evaluated one after the other: with piped input, the REPL reads
// the next line while an await is pending, in js-eng too.
const awaited = [
  ['espera 5', '5'],
  ['sea a = espera 1, b = 2', 'undefined'],
  ['a + b', '3'],
  ['const c = espera 4; c', '4'],
  ['función f() { devuelve 6 }; espera 0', '0'],
  ['f()', '6'],
  ['clase K {}; espera 0', '0'],
  ['nuevo K() instanciade K', 'true'],
  // `function` is a name in js-spa.
  ['sea function = espera 7', 'undefined'],
  ['function', '7'],
  ['sea z; espera 0', '0'],
  ['z', 'undefined'],
  ['espera (asinc () => 8)()', '8'],
  ['espera 1 +', 'Recoverable'],
  ['espera 1 1', 'SyntaxError'],
];
spawnSyncAndAssert(process.execPath, [
  '--source-dialect=js-spa',
  fixtures.path('speak', 'repl-evalua.js'),
  ...awaited.map(([line]) => line),
], {
  stdout(output) {
    assert.deepStrictEqual(
      JSON.parse(output).map((value, i) => [awaited[i][0], value]), awaited);
  },
  stderr: '',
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
