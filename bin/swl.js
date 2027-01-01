#!/usr/bin/env node
const fs = require('fs');
const { runSWL } = require('../src/interpreter.js');
const files = process.argv.slice(2);
const { version } = require('../package.json');
if (files[0] === '--version' || files[0] === '-v') { console.log(version); process.exit(0); }
if (files[0] === '--help' || files[0] === '-h') { console.log('Usage: swl [file.swl ...]\nWithout a file, an interactive prompt starts.'); process.exit(0); }
const read = file => {
  try { return fs.readFileSync(file, 'utf8'); }
  catch (e) { console.error(`Cannot read "${file}": ${e.code === 'ENOENT' ? 'file not found' : e.message}`); process.exit(1); }
};
if (!files.length) require('../src/repl.js').startRepl(version);
else {
  const sources = files.map(read);
  if (sources.length === 1) console.log(runSWL(sources[0]).text);
  else require('../src/parallel.js').runParallel(sources)
    .then(results => results.forEach((text, i) => console.log(`== ${files[i]} ==\n${text}`)));
}
