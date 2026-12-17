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
