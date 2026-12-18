//# sourceDialect=js-spa
// Serves this file's first line over http, and fetches it.

const http = requiere('http');
const fs = requiere('fs');
const ruta = requiere('path');

const primeraLínea = fs.leeArchivoSinc(__nombreArchivo, 'utf8').divide('\n')[0];

const servidor = http.creaServidor((solicitud, respuesta) => {
  respuesta.ponEncabezado('Content-Type', 'text/plain');
  respuesta.escribeCabecera(200);
  respuesta.termina(primeraLínea);
});

servidor.escucha(0, () => {
  // Fields of results, such as port, are English until node-speak#9.
  const { port } = servidor.dirección();
  http.ten(`http://localhost:${port}/`, (respuesta) => {
    sea cuerpo = '';
    respuesta.ponCodificación('utf8');
    respuesta.cuando('data', (trozo) => { cuerpo += trozo; });
    respuesta.cuando('end', () => {
      consola.reg(ruta.nombrebase(__nombreArchivo), cuerpo);
      servidor.cierra();
    });
  });
});
