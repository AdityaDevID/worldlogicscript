# Contributing
1. Fork the repository and create a branch.
2. Make your change and add a test in `tests/`.
3. Run `npm test`.
4. Open a pull request explaining what changed and why.

Bug reports are welcome: include your `.swl` code, what you expected and what happened.

## Code layout
| File | Contents |
|---|---|
| `src/core.js` | shared state and helpers |
| `src/lexer.js`, `src/parser.js`, `src/runtime.js` | the language |
| `src/lib/math.js` | math, lists, statistics and chance |
| `src/lib/events.js` | events, time and state machines |
| `src/lib/geometry.js` | shapes and distance |
| `src/lib/kit.js` | shared helpers for new built-ins |
| `src/lib/logic.js`, `ai.js`, `data.js`, `calculus.js`, `modules.js` | logic, AI, data tools, math, packages |
| `src/parallel.js` | threads (Node only) |
| `src/world/*.js` | built-in world functions, grouped by topic |
| `src/interpreter.js` | loads the modules and provides `runSWL()` |

A new module must be added to the list in `src/interpreter.js` and to the script tags in `index.html`.
