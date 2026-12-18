# nspeak-identifiers

The dialect spellings of Node.js API names that [node-speak](https://github.com/ogallagher/node-speak) (nspeak) uses, such as `proceso` for `process`, `requiere` for `require` and `leeArchivo` for `fs.readFile` in `js-spa`. [tspeak](https://github.com/ogallagher/tspeak) reads them to type check the same code against `@types/node`.

The package holds only word lists, in [v8-speak](https://github.com/ogallagher/v8-speak)'s embedder format (see "Embedder vocabulary" in its README):

- `identifiers-eng.txt`: the canonical (English) names. The `# global` section lists globals, and the `# declarations @types/node` comment names the package that declares them.
- `identifiers-<dialect>.txt`: one spelling per canonical name, in the same order. A dialect without a list uses the canonical names.
- `categories.txt`: V8's own names that Node also defines as globals (`module`, `exports`, `global`), and the parameters of the CommonJS module wrapper.

Names that V8 already spells, such as `console.log` (`consola.reg`) or `fs.link` (`enlace`), are not repeated here. Names left out of the lists keep their English spelling in every dialect: all-caps constants, names that start with `_`, and aliases such as `buf.readUint8` (listed as `readUInt8`).

## Versions

A version is the nspeak version that the lists match, plus a counter: `20.20.3-speak.0.1.0.0` is the first release for nspeak `20.20.3-speak.0.1.0`, which is Node 20.20.3 with node-speak 0.1.0. The counter goes up for a release of the package alone, such as a fix to this README; a change to the spellings comes with a new nspeak version. Pin the exact version that matches your nspeak.

## Using with tspeak

tspeak's `dialectVocabularies` option ([tspeak#14](https://github.com/ogallagher/tspeak/issues/14), proposed) names vocabulary packages. Install `@types/node` and this package, and name the package in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "dialectVocabularies": ["nspeak-identifiers"]
  }
}
```
