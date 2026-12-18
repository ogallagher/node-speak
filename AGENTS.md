This repository contains node-speak (nspeak), a Node.js runtime that runs jspeak (JavaScript with dialects).

node-speak is a fork of Node.js; see the "Upstream" section of README.md for how upstream relates to this repo. The executable is `nspeak` (set by `product_name` in `node.gyp`). Inherited identifiers such as the `node` gyp target, `process.versions.node`, and `nodejs/node` URLs in code are code, not documentation; leave them unless asked to rename them.

The source directories of interest are:

- `deps/v8-speak` - v8-speak, vendored. Dialect scanning and parsing live here. Change dialects in v8-speak itself and bring them in with `tools/update-v8-speak.sh`; edit `deps/v8-speak` directly only to resolve that script's conflicts.
- `tools/v8_gypfiles` - The gyp build of V8. It reads source lists from `deps/v8-speak/BUILD.gn`.
- `lib/internal/modules` and `src/node_contextify.cc` - The CommonJS and ESM loaders, which pass each file's source to V8 unchanged so its `//# sourceDialect=` magic comment stays before the first token.
- `packages/nspeak-identifiers` - The dialect spellings of Node's own names, also published as the npm package `nspeak-identifiers`. After editing its lists, or the REPL command lists in `tools/speak`, run `tools/gen-speak-identifiers.py`, which regenerates `src/node_speak_identifiers.h`, `lib/internal/speak/cjs_words.js` and `lib/internal/speak/repl_words.js`; don't edit those by hand. `src/node_speak.cc` registers the names with v8-speak and marks Node's objects as core.
- `test/speak` and `test/fixtures/speak` - Tests for running dialect files.

Build and test commands are in README.md ("Building", "Testing"). Building takes a long time; reuse an existing `out/` directory when one is present.

Keep changes to inherited Node.js files small, since node-speak moves to each new Node LTS line by merging upstream. Put node-speak behavior in new files where possible, and add tests for it under `test/speak` rather than editing upstream tests.
