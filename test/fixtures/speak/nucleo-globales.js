//# sourceDialect=js-spa
// Node's globals under their js-spa names. The English names are not bound.

const salida = [];

const b = Colchón.desde('hola');
salida.pega(`colchón ${b.aCadena('hex')} ${Colchón.esColchón(b)} ${b.leeEntP8(0)}`);

const u = nuevo URL('https://ejemplo.com/ruta?q=1');
salida.pega(`url ${u.nombreRuta} ${u.parámetrosBúsqueda.ten('q')} ${u.anfitrión}`);

// process.env is keyed by data: its keys are as written in every dialect.
salida.pega(`proceso ${tipode proceso.pid} ${proceso.argumentosLínea.longitud > 1} ` +
            `${proceso.entorno.nombre} ${proceso.entorno.name}`);

salida.pega(`ingles ${tipode process} ${tipode Buffer} ${tipode setTimeout} ` +
            `${tipode require}`);

// Timers run in no fixed order, so the results are sorted at exit.
const eventos = [];
ponTemporizador(() => eventos.pega('temporizador'), 1);
const intervalo = ponIntervalo(() => {
  borraIntervalo(intervalo);
  eventos.pega('intervalo');
}, 1);
ponInmediato(() => eventos.pega('inmediato'));
encolaMicrotarea(() => eventos.pega('microtarea'));
borraTemporizador(ponTemporizador(() => eventos.pega('borrado'), 1));

proceso.cuando('exit', () => {
  salida.pega(`eventos ${eventos.ordena().une(' ')}`);
  consola.reg(salida.une('\n'));
});
