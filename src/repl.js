// WorldLogicScript: the interactive prompt for "swl" without files (MIT)
const readline = require('readline');
const { createSession } = require('./interpreter.js');
const HELP = `Type code and press Enter. A value on its own is shown.
  .help   show this help
  .help name   explain a function, with an example
  .reset  forget all variables
  .exit   leave (or Ctrl+D)`;

function startRepl(version, input = process.stdin, output = process.stdout) {
  const tty = !!input.isTTY;
  let session = createSession(), buffer = '';
  const rl = readline.createInterface({ input, output, terminal: tty });
  const print = text => output.write(text + '\n');
  const prompt = () => { if (tty) { rl.setPrompt(buffer ? '... ' : 'swl> '); rl.prompt(); } };
  if (tty) print(`WorldLogicScript ${version}. Type .help for help.`);
  rl.on('line', line => {
    const command = line.trim();
    if (command === '.exit') return rl.close();
    if (command === '.reset') { session = createSession(); buffer = ''; print('All variables are forgotten.'); }
    else if (command === '.help') print(HELP);
    else if (command.startsWith('.help ')) print(require('./help.js').text(command.slice(6).trim()));
    else {
      buffer += (buffer ? '\n' : '') + line;
      if (!session.incomplete(buffer)) {
        const text = session.eval(buffer);
        buffer = '';
        if (text) print(text);
      }
    }
    prompt();
  });
  // Ctrl+C cancels the lines typed so far, or leaves when there are none
  rl.on('SIGINT', () => {
    if (!buffer) return rl.close();
    buffer = ''; print(''); prompt();
  });
  rl.on('close', () => {
    if (buffer) print(session.eval(buffer));
    else if (tty) print('');
  });
  prompt();
}
module.exports = { startRepl };
