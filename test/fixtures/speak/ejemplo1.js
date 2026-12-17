//# sourceDialect=js-spa

sea di = consola.reg

sea i = 0
haz {
  di(`i igual a\t${i++}`)
} mientras (i < 10)

función Ente(nombre) {
  este._nombre = nombre

  este.leeNombre = función() {
    devuelve este._nombre
  }

  este.ponNombre = función(nombre) {
    este._nombre = nombre
  }
}

clase Persona extiende Ente {
  constructor(nombre) {
    super(nombre)
    este._fechaNacimiento = nuevo Fecha(1998, 2, 21)
  }
}

sea yo = nuevo Persona('ana')
di(yo.leeNombre())

di(`tipode yo = ${tipode yo}`)
