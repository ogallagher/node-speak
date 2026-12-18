//# sourceDialect=js-spa
// Imports builtins and a js-spa CommonJS module by js-spa names, for
// test-speak-core-esm.mjs.

importa { leeArchivoSinc } desde 'fs';
importa * como ruta desde 'node:path';
importa fs desde 'fs';
importa { reg } desde 'node:console';
importa { URLArchivoARuta } desde 'url';
importa { Persona, esPersona } desde './persona.js';

const archivo = URLArchivoARuta(importa.meta.url);
reg('nombrado', leeArchivoSinc(archivo, 'utf8').divide('\n')[0]);
reg('espacio', ruta.nombrebase(archivo), tipode ruta.basename);
reg('defecto', fs.leeArchivoSinc === leeArchivoSinc, tipode fs.readFileSync);
reg('cjs', esPersona(nuevo Persona('ana')));
