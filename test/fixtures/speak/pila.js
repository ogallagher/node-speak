//# sourceDialect=js-spa
// Errors whose stacks js-spa code captures, for test-speak-stack.js: the names
// of builtins in them are in js-spa spellings.

función falla() {
  [1].mapea(función interna() { lanza nuevo ErrorTipo('mal'); });
}

función atrapa_(f) {
  prueba {
    f();
  } atrapa (e) {
    devuelve e;
  }
}

expos.mapea = () => atrapa_(falla);
expos.metodo = () => atrapa_(() => ({ m() { lanza nuevo Error('m'); } }).m());
expos.nodo = () => atrapa_(() => Colchón.reserva(-1));
expos.nombrePropio = () => atrapa_(() => {
  const e = nuevo Error('propio');
  e.nombre = 'TypeError';
  lanza e;
});
clase MiError extiende ErrorTipo {}
expos.heredado = () => atrapa_(() => { lanza nuevo MiError('heredado'); });

