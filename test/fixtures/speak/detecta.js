//# sourceDialect=js-spa
// A .js file with no package.json "type": module syntax makes Node load it as ESM.

importa { valor } desde './modulo.mjs';
console.log(`valor ${valor}`);
