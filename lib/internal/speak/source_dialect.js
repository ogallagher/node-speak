'use strict';

// node-speak's own JavaScript is written in js-eng. V8's --source-dialect flag
// sets the dialect of user JavaScript that has no sourceDialect magic comment,
// so node-speak compiles its own sources with js-eng as their default source
// dialect, which takes the place of the flag for that compile.

const {
  Symbol,
} = primordials;

// The internal option of vm.Script, the vm.runIn*() functions and
// vm.SourceTextModule that sets the default source dialect of the compile:
// a dialect name as the magic comment spells it. Not validated, so only
// node-speak's own callers pass it, with kInternalSourceDialect.
const kSourceDialect = Symbol('kSourceDialect');

// The dialect of node-speak's own JavaScript.
const kInternalSourceDialect = 'js-eng';

module.exports = {
  kSourceDialect,
  kInternalSourceDialect,
};
