//# sourceDialect=js-eng
'use strict';

// Prints, as JSON, what the REPL's eval gives for each line given as an
// argument, one line after the other: the value as a string, or the name of
// the error. The REPL evaluates in the dialect that --source-dialect selects;
// this file itself is js-eng whatever the flag says.

const repl = require('repl');
const { PassThrough } = require('stream');

(async () => {
  const server = repl.start({
    input: new PassThrough(),
    output: new PassThrough(),
    terminal: false,
  });
  const result = [];
  for (const line of process.argv.slice(2)) {
    result.push(await new Promise((resolve) => {
      server.eval(`${line}\n`, server.context, 'REPL', (error, value) => {
        if (error) resolve(error instanceof repl.Recoverable ?
          'Recoverable' : error.name);
        else resolve(String(value));
      });
    }));
  }
  server.close();
  console.log(JSON.stringify(result));
})();
