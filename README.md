# node-speak

**node-speak** (nspeak) is a fork of [Node.js](https://github.com/nodejs/node) that runs jspeak: JavaScript with dialects. It embeds [v8-speak](https://github.com/ogallagher/v8-speak) in place of V8, so `.js` and `.mjs` files written in a dialect such as `js-spa` run directly.

A file selects its dialect with a magic comment before its first token. A hashbang line may come first, since it is not a token. Files without the comment are `js-eng`, which is plain JavaScript, unless V8's `--source-dialect` flag names another default. node-speak's own JavaScript stays `js-eng` either way.

```js
//# sourceDialect=js-spa

clase Persona {
  constructor(nombre) {
    este.nombre = nombre
  }
}

consola.reg(tipode nuevo Persona('ana'))
```

Each file keeps its own dialect, so a `js-spa` module can import or require a `js-eng` module and the other way around. The dialects, their keywords and their names for the engine's builtins are defined in v8-speak; see its README. Node's `console` uses those names too: in `js-spa` it is `consola`, and `console.log` is `consola.reg`. The English `log` is not a console method there.

## Node's names

Node's own names have dialect spellings too, listed in [packages/nspeak-identifiers](packages/nspeak-identifiers). In `js-spa`, `process` is `proceso`, `require` is `requiere`, `module.exports` is `módulo.expos`, `__filename` is `__nombreArchivo` and `fs.readFileSync` is `leeArchivoSinc`. The English names are not bound there.

```js
//# sourceDialect=js-spa

const { leeArchivoSinc } = requiere('fs')

consola.reg(leeArchivoSinc(__nombreArchivo, 'utf8').longitud, proceso.plataforma)
```

ES modules import builtins by the same names: `importa { leeArchivo } desde 'node:fs/promises'`.

The lists cover the globals, `process`, `Buffer`, `URL`, the timers, the CommonJS module wrapper, `require` and `module`, and the modules `fs`, `path`, `os`, `url`, `util`, `events`, `timers`, `child_process` and `http`. Names of other modules keep their English spelling for now (node-speak#8), and so do options and the fields of objects that Node returns, such as `req.method` or `servidor.dirección().port` (node-speak#9). So do names left out of the lists: all-caps constants, names that start with `_`, and aliases such as `buf.readUint8`, whose main name `readUInt8` is listed.

A name has its dialect spelling on Node's objects only: Node marks each builtin module, its classes and their prototypes, `process`, `require` and each `module` as core (v8-speak's `MarkSourceDialectCore`). Keys of your own objects stay as written. Named imports of a CommonJS module written in a dialect work, since Node finds its exports (`módulo.expos = { ... }`) by translating the few words its export lexer looks for, in [lib/internal/speak/cjs\_lexer.js](lib/internal/speak/cjs_lexer.js).

The REPL works in the dialect that `--source-dialect` selects, since that is the dialect of the lines it evaluates. Its commands have that dialect's spellings: in `js-spa`, `.sal` is `.exit`, and `.ayuda`, `.carga`, `.guarda`, `.rompe` and `.vacía` are `.help`, `.load`, `.save`, `.break` and `.clear`. The English names are not commands there, while commands that code adds with `defineCommand` keep their names. Tab completes names as the dialect spells them: `proceso.pla` completes to `proceso.plataforma`, and `fun` to `función`. An input that is incomplete in the dialect, such as `función doble(x) {`, continues on the next line. Top-level `espera` works as `await` does in Node's REPL. The spellings of the commands come from the word lists where they spell the same name (`.sal` as `proceso.sal()`), and otherwise from [tools/speak](tools/speak).

To change a spelling or add a name, edit the lists, keeping each dialect's file in the order of `identifiers-eng.txt`, and follow the conventions at the top of the dialect's file. Then regenerate the files built from them and rebuild nspeak:

```sh
python3 tools/gen-speak-identifiers.py
```

It writes [src/node\_speak\_identifiers.h](src/node_speak_identifiers.h) with v8-speak's generator, [lib/internal/speak/cjs\_words.js](lib/internal/speak/cjs_words.js) and [lib/internal/speak/repl\_words.js](lib/internal/speak/repl_words.js). With `--check` it changes nothing and fails if a file is stale or the package version does not match nspeak's; `test/speak/test-speak-identifiers.js` runs that check.

The same directory is the npm package `nspeak-identifiers`, which tspeak reads to type-check dialect code against `@types/node`. Publish it from there with `npm publish --tag latest`: npm refuses a prerelease version without a tag.

## Related projects

- [v8-speak](https://github.com/ogallagher/v8-speak): the V8 fork with dialect support in the scanner and parser. It is vendored into [deps/v8-speak](deps/v8-speak); see [Updating v8-speak](#updating-v8-speak).
- [tspeak](https://github.com/ogallagher/tspeak): the TypeScript fork with dialects.

## Building

node-speak builds the same way as Node.js; see [BUILDING.md](BUILDING.md) for prerequisites and options. For example:

```sh
./configure --ninja
ninja -C out/Release nspeak
```

The executable is `out/Release/nspeak`, so it can be installed alongside a stock `node`. Builds through `make` also link it at `./nspeak`.

## Testing

The jspeak smoke tests live in [test/speak](test/speak), with fixtures in [test/fixtures/speak](test/fixtures/speak). They run with the default test suites, or alone:

```sh
python3 tools/test.py speak
```

## Versions

nspeak's version is the Node version, then `-speak.` and the version of node-speak itself: `v<node>-speak.<major>.<minor>.<patch>`. `nspeak --version`, `process.version` and `process.versions.node` show it. The node-speak part comes from `NODE_SPEAK_MAJOR_VERSION`, `NODE_SPEAK_MINOR_VERSION` and `NODE_SPEAK_PATCH_VERSION` in [src/node\_version.h](src/node_version.h); the Node part changes only by merging a Node release. As with Node's own prerelease versions, a strict semver range such as `>=20` does not match it, while npm's `engines` check accepts it.

Raise the node-speak part by semver for code written in a dialect: a renamed or removed spelling breaks it, a new spelling adds to it. A change to the lists in [packages/nspeak-identifiers](packages/nspeak-identifiers) changes nspeak too, so it comes with a new node-speak version.

The `nspeak-identifiers` package version is the nspeak version plus a counter: `<node>-speak.<major>.<minor>.<patch>.<counter>`. The counter starts at 0 for each nspeak version, and goes up for a release of the package alone, such as a fix to its README or its `package.json`.

## Updating v8-speak

[deps/v8-speak](deps/v8-speak) holds v8-speak's `speak-main` branch merged onto the V8 that Node vendors, keeping Node's own V8 patches. Node builds V8 with gyp ([tools/v8_gypfiles](tools/v8_gypfiles)), which reads source and header lists from `deps/v8-speak/BUILD.gn`, so a v8-speak file must be listed in v8-speak's `BUILD.gn` to reach the node-speak build.

To pull in new v8-speak commits, run [tools/update-v8-speak.sh](tools/update-v8-speak.sh) with the path to a local v8-speak clone. It three-way merges each file v8-speak changed since the commit recorded in [deps/v8-speak/V8\_SPEAK\_REVISION](deps/v8-speak/V8_SPEAK_REVISION), so Node's patches stay. Then resolve any conflicts it lists.

A newer modification time on `deps/v8-speak/include/v8-version.h` makes Ninja rebuild nearly all of nspeak. The script keeps the old time when only the v8-speak version (`V8_SPEAK_*`) changed, but Git commands that rewrite the header (`checkout`, `stash`, `rebase`) don't. If nothing but `V8_SPEAK_*` values changed in it since the last build, set the time back before building:

```sh
touch -t 202001010000 deps/v8-speak/include/v8-version.h
```

Don't bump `v8_embedder_string` in [common.gypi](common.gypi) for a v8-speak update: every V8 target is compiled with it, so a new value recompiles all of V8. Bump it only when Node's own V8 patches change. `V8_SPEAK_REVISION` records which v8-speak commit is in use.

## Branches

- `nspeak-main`: the default branch, forked from Node's `v20.x` branch.
- `node-main`: a mirror of Node's `main` branch, kept for reference.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Upstream

node-speak is forked from [nodejs/node](https://github.com/nodejs/node) and maintained separately; it follows Node LTS lines rather than every upstream commit. Upstream docs ([doc/](doc), [BUILDING.md](BUILDING.md), the [API docs](https://nodejs.org/docs/latest-v20.x/api/)) describe behavior the two share. Upstream governance, collaborators, release process, security reporting, support channels, and issue numbers don't apply to this repository.

## License

See [LICENSE](LICENSE).
