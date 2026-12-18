//# sourceDialect=js-spa
// Uses consoles that a js-eng test passes in or inspects.

const { Console } = requiere('console');

// The class member `reg` overrides `log`.
clase Grito extiende Console {
  reg(texto) {
    super.reg(`¡${texto}!`);
  }
}

módulo.expos = {
  Grito,
  mismaConsola: requiere('console') === consola,
  claves: Objeto.claves(consola),
  copia: { ...consola },
  escribe(c, texto) { c.reg(texto); },
  leeReg(c) { devuelve c.reg; },
  leeLog(c) { devuelve c.log; },
  cambiaReg(c, f) { c.reg = f; },
};
