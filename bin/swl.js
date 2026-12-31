#!/usr/bin/env node
const fs = require('fs');
const { runSWL } = require('../src/interpreter.js');
const file = process.argv[2];
if (!file) { console.error('Usage: node bin/swl.js <file.swl>'); process.exit(1); }
console.log(runSWL(fs.readFileSync(file, 'utf8')).text);
