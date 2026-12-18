//# sourceDialect=js-spa
// ES module in js-spa: dialect spellings of export, as, default, async.

exporta const cuatro = 4;
const interno = 6;
exporta { interno como renombrado };

exporta asinc función obtenMeta() {
  devuelve importa.meta;
}

exporta defecto clase Contador {
  #total = 0;

  suma(n) {
    este.#total += n;
    devuelve este;
  }

  ten total() {
    devuelve este.#total;
  }
}
