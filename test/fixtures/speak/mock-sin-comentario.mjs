// No sourceDialect magic comment: this module is in the dialect that the
// --source-dialect flag selects. mock.module() finds its caller through a
// stack function that node-speak compiles. mock is one of Node's objects, so
// its module method has V8's js-spa spelling of module.
importa { mock } desde 'node:test';

mock.módulo('node:path', { namedExports: { sep: '#' } });
const { sep } = espera importa('node:path');
consola.reg(sep);
