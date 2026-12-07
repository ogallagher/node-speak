//# sourceDialect=js-spa
// CommonJS module in js-spa, required from a js-eng test.

clase Persona {
  constructor(nombre) {
    este.nombre = nombre;
  }

  saluda() {
    devuelve `hola, ${este.nombre}`;
  }
}

funcion esPersona(valor) {
  devuelve valor instanciade Persona;
}

module.exports = { Persona, esPersona };
