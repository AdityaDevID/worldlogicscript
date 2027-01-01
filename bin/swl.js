#!/usr/bin/env node
const fs = require('fs');
const { runSWL } = require('../src/interpreter.js');
const args = process.argv.slice(2);
const animate = args.includes('--animate');
const files = args.filter(a => a !== '--animate');
const { version } = require('../package.json');
if (files[0] === 'help' && !animate) {
  const help = require('../src/help.js');
  console.log(files[1] ? help.text(files[1]) : `Usage: swl help <function>   for example: swl help drop\n\nFunctions:\n${help.names().sort().join(' ')}`);
  process.exit(0);
}
if (files[0] === '--version' || files[0] === '-v') { console.log(version); process.exit(0); }
if (files[0] === '--help' || files[0] === '-h') { console.log('Usage: swl [file.swl ...]\nWithout a file, an interactive prompt starts.\n  swl help <function>   what a function does, with an example\\n  --animate   draw the last world simulation of one file in the terminal'); process.exit(0); }
const read = file => {
  try { return fs.readFileSync(file, 'utf8'); }
  catch (e) { console.error(`Cannot read "${file}": ${e.code === 'ENOENT' ? 'file not found' : e.message}`); process.exit(1); }
};
if (animate && files.length !== 1) { console.error('Usage: swl --animate <file.swl>'); process.exit(1); }
if (!files.length) require('../src/repl.js').startRepl(version);
else {
  const sources = files.map(read);
  if (sources.length === 1) {
    const { text, motion, failed } = runSWL(sources[0]);
    if (failed) process.exitCode = 1;
    const quiet = motion && text === 'Done. Nothing to show.';
    if (animate && motion) { if (!quiet) console.log(text); require('../src/animate.js').play(motion); }
    else console.log(quiet ? 'Done. Add --animate to watch the movement.' : animate ? `${text}\nThere is no world movement to draw.` : text);
  }
  else require('../src/parallel.js').runParallel(sources)
    .then(results => results.forEach((text, i) => {
      if (/^\w+ (Error|Failure)\b/m.test(text)) process.exitCode = 1;
      console.log(`== ${files[i]} ==\n${text}`);
    }));
}
