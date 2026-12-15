//# sourceDialect=js-spa
// ES module in js-spa: dialect spellings of import, from, as, and top-level await.

importa Contador, { cuatro, renombrado como seis, obtenMeta } desde './modulo.mjs';
importa * como espacio desde './modulo.mjs';

const meta = espera obtenMeta();

exporta const resultado = {
  cuatro,
  seis,
  espacioCuatro: espacio.cuatro,
  total: nuevo Contador().suma(2).suma(3).total,
  metaUrl: meta.url,
  propioUrl: importa.meta.url,
};
