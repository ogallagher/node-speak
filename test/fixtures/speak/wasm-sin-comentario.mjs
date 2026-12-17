// No sourceDialect magic comment: this module is in the dialect that the
// --source-dialect flag selects. The ES module loader wraps the WebAssembly
// module in a facade that node-speak generates.
importa { add } desde '../simple.wasm';

consola.reg(add(10, 20));
