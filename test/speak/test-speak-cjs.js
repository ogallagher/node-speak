'use strict';

// Smoke test: the CommonJS loader compiles each file with the dialect named
// by its `//# sourceDialect=` magic comment, including lazily compiled
// inner functions.

require('../common');
const assert = require('assert');
const fixtures = require('../common/fixtures');
const { spawnSyncAndAssert } = require('../common/child_process');

// Run the js-spa example as the main module.
{
  const lines = [];
  for (let i = 0; i < 10; i++) lines.push(`i igual a\t${i}`);
  lines.push('ana', 'tipode yo = object', '');
  spawnSyncAndAssert(process.execPath, [fixtures.path('speak', 'ejemplo1.js')], {
    stdout: lines.join('\n'),
    stderr: '',
  });
}

// A hashbang line may come before the dialect comment.
spawnSyncAndAssert(process.execPath, [fixtures.path('speak', 'hashbang.js')], {
  stdout: 'object\n',
  stderr: '',
});

// require() a js-spa module from this js-eng module; each file keeps its own
// dialect.
{
  const { Persona, esPersona } = require(fixtures.path('speak', 'persona.js'));
  const yo = new Persona('ana');
  assert.strictEqual(yo.saluda(), 'hola, ana');
  assert.strictEqual(esPersona(yo), true);
  assert.strictEqual(esPersona({}), false);
}

// The dialect comment is rejected after the first token, for an unknown
// dialect, and English keyword spellings are not keywords in js-spa.
for (const name of [
  'late-dialect.js',
  'unknown-dialect.js',
  'eng-keyword-in-spa.js',
]) {
  assert.throws(() => require(fixtures.path('speak', name)), SyntaxError, name);
}
