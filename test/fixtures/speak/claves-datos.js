//# sourceDialect=js-spa
// Data objects with keys that js-spa code writes as js-eng names it spells
// differently, for test-speak-keys.js. js-spa spells the protocol name value
// as valor, so value is a custom key here, and valor the key "value".

expos.simple = () => ({ value: 1 });
expos.canonica = () => ({ valor: 1 });
expos.ambas = () => ({ valor: 1, value: 2 });
expos.cadena = () => ({ value: 'x' });
expos.cadenas = () => ({ valor: 'a', value: 'b' });
expos.heredada = () => {
  const o = Objeto.crea({ value: 'p' });
  o.x = 'y';
  devuelve o;
};
expos.lista = () => {
  const lista = [1];
  lista.value = 2;
  devuelve lista;
};
expos.opciones = () => ({ value: { type: 'string' } });
expos.tenEntorno = () => proceso.entorno.value;
expos.ponEntorno = (valor) => {
  proceso.entorno.value = valor;
};
