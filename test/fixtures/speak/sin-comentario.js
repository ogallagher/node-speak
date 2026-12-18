// No sourceDialect magic comment: this file is in the dialect that the
// --source-dialect flag selects.

// zlib is not in the startup snapshot, so node-speak compiles it now.
sea zlib = requiere('zlib')

// modulo.mjs has a default export, so requiere() wraps it in the facade that
// node-speak generates.
sea modulo = requiere('./modulo.mjs')

consola.reg(tipode zlib.gzipSync, modulo.cuatro, modulo.__esModule)
