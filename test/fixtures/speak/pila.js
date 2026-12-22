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

expos.etiqueta = () => atrapa_(() => {
  const o = { m() { lanza nuevo Error('etiqueta'); } };
  o[Símbolo.etiquetaACadena] = 'Array';
  o.m();
});
expos.json = () => atrapa_(() => JSON.materializa('[1]', función r() {
  lanza nuevo Error('json');
}));
expos.sinMarcos = () => {
  const límite = Error.límiteTrazaPila;
  Error.límiteTrazaPila = 0;
  const e = atrapa_(falla);
  Error.límiteTrazaPila = límite;
  devuelve e;
};
expos.lanzaCon = (Clase) => atrapa_(() => { lanza nuevo Clase('reino'); });
