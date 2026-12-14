'use strict';

// V8's --source-dialect flag sets the dialect of user JavaScript that has no
// `//# sourceDialect=` magic comment. node-speak compiles its own JavaScript,
// the builtins and the require(esm) facade, as js-eng whatever the flag says.

require('../common');
const fixtures = require('../common/fixtures');
const { spawnSyncAndAssert } = require('../common/child_process');

spawnSyncAndAssert(process.execPath, [
  '--no-warnings',
  '--source-dialect=js-spa',
  fixtures.path('speak', 'sin-comentario.js'),
], {
  stdout: 'function 4 true\n',
  stderr: '',
});
