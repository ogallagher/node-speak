// No sourceDialect magic comment: this module is in the dialect that the
// --source-dialect flag selects. mock.module() finds its caller through a
// stack function that node-speak compiles.
importa { mock } desde 'node:test';

mock.module('node:path', { namedExports: { sep: '#' } });
const { sep } = espera importa('node:path');
consola.reg(sep);
