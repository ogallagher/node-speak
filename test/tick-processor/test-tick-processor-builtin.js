'use strict';
const common = require('../common');
const { isCPPSymbolsNotMapped } = require('./util');

if (isCPPSymbolsNotMapped) {
  common.skip('C++ symbols are not mapped for this os.');
}

const base = require('./tick-processor-base.js');

// Optimized code calls the runtime instead of the Date.now builtin, so without
// --no-opt the builtin only gets ticks in the first moments of the loop.
base.runTest({
  pattern: /Builtin_DateNow/,
  code: `require('v8').setFlagsFromString('--no-opt');
         function f() {
           this.ts = Date.now();
           setImmediate(function() { new f(); });
         };
         f();`,
});
