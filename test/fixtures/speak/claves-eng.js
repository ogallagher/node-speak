//# sourceDialect=js-spa
// Keys that js-spa code writes as js-eng names it spells differently, for
// test-speak-inspect.js. js-spa spells the protocol names value and done as
// valor and hecho, so value and done are custom keys here.

const lista = [1];
lista.value = 2;
expos.simple = { value: 1 };
expos.ambos = { valor: 1, value: 2, done: 3 };
expos.lista = lista;

si (requiere.principal === módulo) {
  consola.reg({ value: 1 });
  consola.reg(expos.ambos);
  consola.reg(lista);
  consola.reg(requiere('util').inspecciona({ value: { done: 1 } }));
}
