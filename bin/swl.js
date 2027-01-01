#!/usr/bin/env node
const fs = require('fs');
const { runSWL } = require('../src/interpreter.js');
const files = process.argv.slice(2);
if (!files.length) { console.error('Usage: node bin/swl.js <file.swl> [more.swl]'); process.exit(1); }
const read = file => {
  try { return fs.readFileSync(file, 'utf8'); }
  catch (e) { console.error(`Cannot read "${file}": ${e.code === 'ENOENT' ? 'file not found' : e.message}`); process.exit(1); }
};
const sources = files.map(read);
if (sources.length === 1) console.log(runSWL(sources[0]).text);
else require('../src/parallel.js').runParallel(sources)
  .then(results => results.forEach((text, i) => console.log(`== ${files[i]} ==\n${text}`)));
