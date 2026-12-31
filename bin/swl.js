#!/usr/bin/env node
const fs = require('fs');
const { runSWL } = require('../src/interpreter.js');
const file = process.argv[2];
if (!file) { console.error('Usage: node bin/swl.js <file.swl>'); process.exit(1); }
let code;
try { code = fs.readFileSync(file, 'utf8'); }
catch (e) { console.error(`Cannot read "${file}": ${e.code === 'ENOENT' ? 'file not found' : e.message}`); process.exit(1); }
console.log(runSWL(code).text);
