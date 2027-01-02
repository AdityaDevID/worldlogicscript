# Changelog

## 0.28.1
- Fixed: `swl --animate` drew turning boxes upright.

## 0.28.0
- New: `for (x in list)`, `i++`, `i--`, `**` and `a ? b : c`.
- New: text tools: `str`, `num`, `split`, `join`, `replace`, `upper`, `lower`, `trim`, `find`, `slice`, and `text[0]`.
- New: `/* block comments */` and 'single quoted' text.
- New: `input(question)` in the command line and the playground.
- New: boxes turn, tip over and tumble. `spawn` takes `angle` in degrees.
- Changed: `entity(w, name).angle` is in degrees. A box placed on a ramp needs the ramp's `angle`, or it starts level and settles.

## 0.27.0
- Fixed: fast bodies jumped through thin boxes.
- Fixed: a point resting on a ramp fell through it, and a ball from below was moved to the top. Ramps are now solid on both sides.
- Fixed: numbers below 0.001 were shown as 0.
- Fixed: misspelled option names were silently ignored. They are errors now, so old code with extra keys must remove them.
- Fixed: `swl file.swl` exits with code 1 when the program has an error.
- Fixed: `rewind` keeps ramps in step with the snapshot.
- Fixed: very large `say` output is stopped.

## 0.26.0
- New: neural networks with several hidden layers: `network(2, [4, 4], 1)`.
- New: `gpuparticles` works out particle positions on the GPU.
- New: VS Code syntax colouring in `editors/vscode`.

## 0.25.0
- New: `world({ grip })` adds real friction, so balls roll.
- New: boxes (`shape: "box", size: [width, height]`) and ramps (`slope(world, from, to)`).
- New: gallery animations "Rolling ramp" and "Boxes".
- Worlds without grip, boxes or slopes behave as before.

## 0.24.0
- Fixed: `ohm`, `series`, `parallel` and the mechanics functions rounded small answers to 2 decimals (0.005 A became 0.01 A). Answers below 1 now keep 4 significant digits.
- New: PHYSICS.md lists inputs, units, formula and a checked example for every mechanics and electricity function.
- New: tests compare those examples with hand-worked textbook values.

## 0.23.0
- New: `swl help <function>` (and `.help name` in the prompt) explains a function with a runnable example.
- New: function search in the playground, with a "Try it" button.
- New: Share button that turns the code into a link.
- New: animation gallery: bouncing ball, spring, collision, orbit.

## 0.22.0
- New: `swl --animate file.swl` draws `world` movement in the terminal.
- New: the playground draws springs and paths, and has a Pause button.
- Changed: a program that only moves things now says where to see the movement.

## 0.21.0
- New: the playground animates `world` simulations, with a Replay button.
- Changed: the interactive prompt no longer shows the numbers returned by `spawn` and `simulate`.

## 0.20.0
- New: `swl` without a file opens an interactive prompt. Also `swl --version` and `swl --help`.
- New: misspelled names and properties get a "Did you mean" suggestion.

## 0.19.0
- New: `seed(n)` makes `chance`, `evolve`, `particles` and other random functions repeatable.
- Fixed: stacked bodies in `world` sank into each other and never came fully to rest.
- Fixed: `typeof()`, `debug()` and missing entity names showed `undefined`.
- Changed: `law` functions now run after all contacts are resolved.
- Changed: very slow ground rebounds (below `4 * gravity * step`) now stop instead of jittering.

## 0.18.1
- Fixed: `null` could not be saved with `tojson`, loaded with `fromjson`, or named by `typeof`.
- Fixed: passing `null` to some functions showed a raw JavaScript message.
- Fixed: resting bodies were counted as collisions.
- Fixed: an extremely thin support showed `Infinity`.

## 0.18.0
- New: `break`, `continue`, `null`, and `\"` `\\` `\n` `\t` inside text.
- Fixed: very small masses and sizes (below `1e-9`) were rejected.
- Fixed: free fall in `world` drifted from `x + v*t + g*t*t/2`.
- Fixed: small fast bodies could pass through each other.
- Changed: `break`, `continue` and `null` are now reserved words. Text ending in a single backslash must use `\\`.
- New: tests run on every push; tags `v*` create a release.

## 0.17.3
- Fixed: `chargemotion`, `flight` and `fall` were slightly off because they moved with the speed from the end of each step.
- Fixed: very long output made the playground scroll sideways on phones.

## 0.17.2
- Fixed: `simulate` could run longer or shorter than asked.
- Fixed: `rewind` kept laws added after the snapshot.
- Fixed: some syntax errors showed the wrong line.
- Fixed: `tocsv` changed double quotes into apostrophes.
- Fixed: `loadworld` lost the collision count.
- `gpu-test.html` now fails when the CPU fallback answered or the difference is over a limit.

## 0.17.1
- Fixed: on the GPU, `pow` of a negative number with a fractional power and `log` of a negative number gave a number instead of an error.
- `gpu-test.html` now checks answers on your device, not only speed.

## 0.17.0
- New: GPU computing with WebGL2 (`gpumap`, `gpusum`, `gpumatmul`, `gpuinfo`) with a CPU fallback.
- New: `gpu-test.html` to check results and speed on your device.

## 0.16.0
- Deeper models for 77 more systems (see SYSTEMS.md), each with a test.
- New packages: statistics, mechanics.
- Fixed: `track` could drift in time or not move at all when frames were very short.

## 0.15.0
- Deeper models: multi-gene crosses, reaction networks, weak acids, decay chains, layered walls and cooling, cantilever and simple beams, pipe flow, harmonics and room echo, 2D terrain erosion, seeded weather chains.

## 0.14.0
- Deeper models: `pushenergy`, `flight` (air drag and wind), `circuit` (any small resistor and battery network), `limiting`, `gasprocess`, `predatorprey`, `orbitfrom`, `warming`, `lenssystem`, `route` (weighted paths).

## 0.13.0
- New: collisions between round bodies, springs, air drag, mutual gravity, walls, fixed bodies.
- New: `spring`, `totals`, `track`.
- New: all 118 elements.
- Changed: world `bounce` must now be from 0 to 1.

## 0.12.0
- New: physics, fields, heat, fluids, optics, quantum, nuclear and radiation functions.
- New: atoms, reaction balancing, kinetics, materials, life, earth, ocean and astronomy models.
- New: calculus, matrices, probability, logic, rules, small neural networks and pathfinding.
- New: worlds with entities and custom laws, voxels, terrain, snapshots, robots and virtual pins.
- New: unit conversion, records, text charts, JSON/CSV, packages, plugins and parallel runs (Node).
- New: SYSTEMS.md with the status of every system.

## 0.11.1
- Fixed: `return` with no value, object properties (`obj.a`) and `%` with mixed units.
- Fixed: `==` now compares real values (`"5" == 5` is false, no more 3-decimal rounding).
- Fixed: a zero with a unit is false; a plain 0 works with `+` and `-` on units.
- Fixed: crashes and freezes from huge or self-containing values, long text and `ecosystem()` loops.
- Fixed: hidden JavaScript values (`b.constructor`, material `"constructor"`, unit `constructor`) are no longer reachable.
- Fixed: `say()` of functions, objects and empty results; keywords as names; `(` on a new line is not a call.
- Fixed: friendly message for a missing file; the playground can reopen the same file.

## 0.11.0
- New: `cross()`, `divide()`, `foodchain()`, `ecosystem()`, `circle()`, `sphere()` and `distance()`, with examples.

## 0.10.0
- New: events (`on`, `emit`), simulated time (`after`, `every`, `advance`, `now`) and state machines (`machine`, `go`, `can`), with examples.

## 0.9.0
- New: `planet()`, `weigh()`, `orbit()`, `dilate()`, `dewpoint()` and `population()`, with examples.

## 0.8.0
- New: `ohm()`, `series()`, `parallel()`, `wave()`, `echo()` and `refract()`, with examples.

## 0.7.0
- New: lists with `[ ]`, math functions, statistics, `random()` and `pi`, with examples.

## 0.6.1
- Changed: the interpreter is split into modules. No change in behaviour.

## 0.6.0
- New: `state()`, `heat()`, `buoyancy()`, `flow()` and `react()`, with examples.

## 0.5.0
- New: `tip()`, `ramp()`, `wheel()` and `pressure()`, with examples.

## 0.4.0
- New: `slide()` for friction, `momentum()`, `collide()` and `density()`, with examples.

## 0.3.0
- New: `lift()` for pulleys and `lever()`, with an example.

## 0.2.0
- New: `drop(building, height)` for free fall and energy, with an example.

## 0.1.1
- Fixed: changing a building mass after place() now updates the load.
- Editor wraps long lines.
- Results for several supports are one line each.
- Collapsed buildings are drawn above the ground.

## 0.1.0
- First release: core language, structure checks, playground and command line.
