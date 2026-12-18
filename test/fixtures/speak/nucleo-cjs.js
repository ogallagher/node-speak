//# sourceDialect=js-spa
// CommonJS names in js-spa, for test-speak-core-cjs.js. Requires a js-eng
// module.

const ruta = requiere('path');
const ingles = requiere('./nucleo-cjs-eng.js');

expos.zeta = 1;

si (requiere.principal === módulo) {
  consola.reg('requiere', tipode requiere, tipode requiere.resuelve,
              requiere.resuelve('./persona.js') === ruta.une(__nombreDir, 'persona.js'),
              tipode requiere.caché);
  consola.reg('módulo', módulo.expos === expos, módulo.id, módulo.cargado,
              módulo.nombreArchivo === __nombreArchivo);
  consola.reg('nombres', ruta.nombrebase(__nombreArchivo), ruta.nombrebase(__nombreDir));
  consola.reg('ingles', tipode require, tipode module, tipode exports,
              tipode __filename, tipode __dirname);
  consola.reg('eng', ingles.zeta, tipode ingles.leeSinc, ingles.persona.esPersona(1));
}
