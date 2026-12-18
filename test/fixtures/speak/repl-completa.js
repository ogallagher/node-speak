//# sourceDialect=js-eng
'use strict';

// Prints, as JSON, the REPL's completions of each line given as an argument,
// for a REPL that uses the global context and one that does not. The REPL
// completes in the dialect that --source-dialect selects; this file itself is
// js-eng whatever the flag says.

const repl = require('repl');
const { PassThrough } = require('stream');

function complete(server, line) {
  return new Promise((resolve, reject) => {
    server.complete(line, (error, data) => {
      if (error) reject(error);
      else resolve(data[0].filter(Boolean));
    });
  });
}

(async () => {
  const lines = process.argv.slice(2);
  const result = {};
  for (const useGlobal of [true, false]) {
    const server = repl.start({
      input: new PassThrough(),
      output: new PassThrough(),
      terminal: false,
      useGlobal,
    });
    const completions = {};
    for (const line of lines) {
      completions[line] = await complete(server, line);
    }
    server.close();
    result[useGlobal ? 'global' : 'context'] = completions;
  }
  console.log(JSON.stringify(result));
})();
