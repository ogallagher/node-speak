//# sourceDialect=js-spa
// Values that util.inspect shows to js-spa code, for
// test-speak-inspect-reader.js: keys and names in js-spa spellings.

consola.reg({ valor: 1, value: 2 });
consola.reg({ tamaño: 1 });
consola.reg(Arreglo.desde);
consola.reg(nuevo Mapa([[1, 2]]));
consola.reg([nuevo Promesa(() => {})]);
consola.reg(Objeto.crea(nulo));
clase Punto {}
consola.reg(Punto);
consola.reg(requiere('util').inspecciona({ valor: 1 }));
consola.reg(nuevo ErrorTipo('mal'));
consola.reg(consola);
consola.reg(consola.reg);
consola.reg(consola.reg.nombre, nuevo consola.Consola(proceso.salidaEst).advierte.nombre,
            consola.Consola.nombre, requiere('console').Consola === consola.Consola);
