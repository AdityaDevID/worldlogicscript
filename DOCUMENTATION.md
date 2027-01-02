# WorldLogicScript Documentation

## Rolling, boxes and ramps (2D)
```
let w = world({ grip: 0.5 })          // friction coefficient against ground, ramps and boxes
slope(w, [0, 5], [10, 0])             // a ramp between two points
spawn(w, "ball", { position: [1, 5.1], radius: 0.6 })
spawn(w, "crate", { position: [14, 0.5], shape: "box", size: [1, 1] })
simulate(w, 3)
say(entity(w, "ball").spin)           // radians per second, negative is clockwise
```
- Balls are solid spheres: on a ramp they roll with acceleration 5/7 g sin θ while grip is at least 2/7 tan θ.
- Without `grip` bodies slide. `friction` is the older simple slow-down and is separate.
- Boxes turn, tip over and tumble. `angle` is in degrees, counterclockwise: `spawn(w, "b", { position: [0, 2], shape: "box", angle: 30 })`.
- To start a box flat on a ramp, give it the ramp's angle.

## Loops, text and questions
```
for (x in [1, 2, 3]) { say(x ** 2) }      // also: a text, or the names of a { } value
let i = 0
i++
say(i > 0 ? "more" : 'none')
say(join(split("a b c", " "), "-"), upper("hi"), find("banana", "na"))
/* a comment
   over several lines */
```
`input("Your name?")` returns the answer as text; use `num()` to calculate with it. It works with `swl file.swl` and in the playground, not in the `swl` prompt. `i++` gives the new value.

## Finding a function
`swl help drop` prints what `drop` does and an example. In the prompt use `.help drop`. In the playground, type in "Find a function".

## Basics
```js
// comment
let x = 10
x += 5
say("x is", x)
```
Semicolons are optional.

## Objects
```js
let car = { speed: 10 }
car.speed += 5
car.color = "red"
say(car)
```
`kind` and `__proto__` are reserved property names. `==` compares numbers, text, lists and objects by value; buildings and other engine things are equal only to themselves.

## Units
`m cm mm` (length) and `kg g t` (mass), written right after the number: `5m`, `2t`.
Adding different kinds (`5m + 2kg`) is a Unit Error. Multiplying two units is not supported yet. A plain `0` works with any unit, and `0m` counts as false.

## Logic
```js
if (x > 10) { say("big") } else if (x == 10) { say("ten") } else { say("small") }
while (x > 0) { x -= 1 }
for (let i = 0; i < 3; i += 1) { say(i) }
function double(n) { return n * 2 }
```
Braces `{ }` are always required. Operators: `+ - * / % == != < > <= >= && || !`

## Lists
```js
let a = [10, 20, 30]
a[0] += 5        // the first item is 0
push(a, 40)      // add to the end
say(a, len(a), pop(a))
```

## Math, statistics and chance
| Function | Description |
|---|---|
| `abs round floor ceil` | Keep the unit |
| `sqrt(x)`, `pow(a, b)` | Plain numbers only |
| `sin cos tan` | Angle in degrees |
| `min max sum average median` | A list or several values with the same unit |
| `random(min, max)` | Random whole number, both ends included |
| `pi` | 3.14159... |

## Events and time
| Function | Description |
|---|---|
| `on(name, fn)` | Run `fn` when the event happens |
| `emit(name, value)` | Fire an event; returns the number of listeners |
| `after(seconds, fn)`, `every(seconds, fn)` | Set a timer |
| `advance(seconds)` | Move simulated time forward and run the timers |
| `now()` | Simulated time in seconds |

Time is simulated: nothing waits for real seconds.

## State machines
`machine("red", { red: ["green"], green: ["red"] })` lists where each state may go. Read `m.state`, move with `go(m, "green")`, and check with `can(m, "green")`.

## World
| Function | Description |
|---|---|
| `say(a, b, ...)` | Print to the log |
| `building(name, { mass })` | Create a building |
| `support({ width, material, height })` | Square support. Materials: `steel`, `concrete`, `wood`. Height defaults to 3m |
| `place(building, support)` | Put a building on a support |

Readable properties: `building.name`, `building.mass`, `support.width`, `support.height`, `support.material`, `support.stress` (MPa), `support.broken`.
You can change `mass`, `width` and `height`.

## Free fall and energy
`drop(building, height)` prints and returns a result with `energy` (J), `speed` (m/s) and `time` (s), all plain numbers. A building on a support cannot be dropped. Potential energy `m·g·h` becomes kinetic energy at impact (conservation of energy). Air resistance is ignored.

## Simple machines
`lift(building, height, { ropes: 4 })` is an ideal pulley system: force = weight / ropes, rope pulled = height x ropes. It returns `force`, `rope`, `work`.
`lever(building, { load: 1m, effort: 4m })` takes the distances from the pivot: force = weight x load / effort. It returns `force`, `advantage`.
Results are plain read-only numbers. Friction and the weight of ropes and bars are ignored.

## Friction
`slide(building, { push: 700, friction: 0.5 })` pushes an object on flat ground. `push` is in newtons, `friction` is the coefficient. It returns `friction` (N), `moving` (true or false) and `acceleration` (m/s²). One coefficient is used for both resting and sliding.

## Momentum and collision
`momentum(building, speed)` returns `momentum` (kg·m/s) and `energy` (J).
`collide(a, speedA, b, speedB, { bounce: 0 })` is a straight-line collision. Speeds are plain numbers in m/s; negative means the other direction. `a` starts behind `b`, so `speedA` must be more than `speedB`. `bounce` goes from 0 (stick together, the default) to 1 (perfect bounce). It returns `speedA`, `speedB` and `lost` (J).

## Density
`density(building, { width, depth, height })` treats the object as a box. It returns `density` (kg/m³), `volume` (m³) and `floats` (true if lighter than water, 1000 kg/m³).

An object on a support cannot be used with `slide()` or `collide()`.

## Tipping
`tip(building, { width: 0.5m, height: 2m, push: 150, at: 1m })` pushes a box sideways. `at` is the height of the push (default: the top). The object is assumed to be uniform and not to slide. It returns `tips`, `limit` (N), `center` (m) and `angle` (the largest tilt in degrees).

## Ramp and wheel
`ramp(building, { angle: 40, friction: 0.5, length: 5m })` puts an object on a slope. `angle` is in degrees. It returns `slides`, `acceleration` and `push` (force to push it up at a steady speed). With `length`, a sliding object also has `speed` and `time`.
`wheel(building, { radius: 0.5m, axle: 0.05m })` is an ideal wheel and axle: force = weight x axle / radius. It returns `force` and `advantage`.

## Water pressure
`pressure(3m, { density: 1000 })` returns the pressure from the liquid at that depth: `pascal` and `kpa`. Air pressure is not included.

An object on a support cannot be used with `tip()`, `ramp()` or `wheel()`.

## States of matter and heat
`state("water", 25)` returns `solid`, `melting`, `liquid`, `boiling` or `gas`. Temperatures are in °C at normal air pressure. Substances: `water`, `iron`, `aluminum`, `oxygen`.
`heat(building, { substance: "water", from: 25, to: 100 })` returns `energy` (J), negative when cooling. It works for liquid water and solid iron or aluminum. Melting and boiling energy are not included.

## Fluids
`buoyancy(building, { width, depth, height, liquid: 1000 })` treats the object as a box. `liquid` is its density in kg/m³. It returns `floats`, `force` (N) and `under` (percent below the surface).
`flow(2, { from: 0.1m, to: 0.05m })` gives the new `speed` when a round pipe changes width (ideal, incompressible liquid).

## Material reactions
`react(material, agent)` describes what happens to `steel`, `concrete` or `wood` in `"water"`, `"fire"` or `"acid"`. It returns `reacts` and `effect`. It is a short description only and does not change a support's strength.

## Circuits
`ohm({ voltage: 12, resistance: 24 })` takes any two of `voltage` (V), `current` (A) and `resistance` (ohm). It returns all three and `power` (W).
`series([10, 20])` and `parallel([10, 10])` return the total resistance. Wires are ideal.

## Sound and light
`wave({ frequency: 440, speed: 343 })` returns `wavelength` (m) and `period` (s). `speed` defaults to sound in air.
`echo(2)` returns the distance to a wall from the echo time in seconds.
`refract(30, { from: 1, to: 1.33 })` uses Snell's law with refractive indexes. It returns `angle` and `reflected`. With total internal reflection, `angle` is the reflection angle.

## Space
`planet("mars")` returns `gravity` (m/s²) and `escape` (km/s). Places: `mercury venus earth moon mars jupiter`.
`weigh(building, "moon")` returns the weight in newtons.
`orbit("earth", 400)` is a circular orbit at an altitude in km. It returns `speed` (km/s) and `minutes`.
`dilate(0.8, 10)` returns the time outside when 10 units pass on board at 80% of light speed (special relativity).

## Weather and population
`dewpoint(30, 70)` takes °C and humidity in percent (Magnus formula).
`population({ start, rate, years, capacity })` returns the size after some years. With `capacity` the growth is logistic, without it exponential. `rate` 0.5 means a continuous rate of 0.5 per year.

## Biology
`cross("Aa", "Aa")` is a one-gene Punnett square: `kids`, `dominant` and `recessive` (percent).
`divide(cells, times)` doubles cells. `foodchain(10000, 4)` returns the energy at each level (10% rule).
`ecosystem({ prey, predators, years })` is a predator-prey model with fixed rates. It returns `prey` and `predators`. It is a teaching model, not a forecast.

## Geometry
`circle(2m)` returns `area` and `around`. `sphere(1m)` returns `volume` and `surface`. `distance([0, 0], [3, 4])` works with any number of dimensions.

## New in 0.12.0
Formula functions take one object, for example `force({ mass: 10kg, acceleration: 2 })`. Plain numbers are SI units unless stated. Trigonometry and angles use degrees.

| Topic | Functions |
|---|---|
| Motion and forces | `force accelerate velocity motion projectile netforce energy work gravity` |
| Fields and circuits | `coulomb magnetic lorentz induction rccircuit divider` |
| Heat and fluids | `idealgas carnot conduction convection radiate bernoulli reynolds stokes drag hydraulic` |
| Waves and optics | `decibel doppler interfere lens` |
| Quantum and nuclear | `photon debroglie uncertainty quantumbox qubit halflife binding massenergy radiation` |
| Chemistry | `atom molecule moles balance combustion ph kinetics arrhenius equilibrium solubility phase` |
| Materials | `substance buildingmaterial viscosity corrosion elasticity deform fracture resistance massdensity` |
| Life | `organism live cell metabolism photosynthesis respiration enzyme protein evolve hardyweinberg foodweb` |
| Earth and sky | `atmosphere weather climate ocean watercycle rock erosion plate quake radiodate kepler hohmann star parallax schwarzschild gravitytime` |
| Engineering | `beam blueprint structure damage sensor robot turn drive automate pid pinwrite pinread` |
| Math | `log log10 exp asin acos atan atan2 triangle polygon rotate project3d vadd vscale dot cross3 length matmul det solve derivative integrate root ode stats correlation factorial choose binomial normal chance` |
| Logic | `and or xor nand nor implies truthtable causes infer rules constrain clamp depends decide behavior` |
| AI | `network train think learn optimize predict pathfind` |
| Worlds | `world spawn remove entity entities push_entity law simulate multiverse clone snapshot rewind particles voxels setvoxel getvoxel terrain life realtime` |
| Data | `convert measure precision decimals percenterror assert typeof validate attempt debug resources record history forget chart canvas tojson fromjson tocsv experiment scenario` |
| Modules | `packages use module importing tasks split merge` |

Each example in `examples/` shows how to call them. [SYSTEMS.md](SYSTEMS.md) lists every system and how complete it is.

### JavaScript API
```js
const { runSWL, registerPlugin, registerPackage } = require('./src/interpreter.js');
const { runParallel } = require('./src/parallel.js');   // Node only, CPU threads
registerPlugin('hello', { greet: () => 'hi' });         // then use("hello") in .swl
```
Plugins run real JavaScript with full access: only register code you trust.

`node bin/swl.js a.swl b.swl` runs several files at the same time.

### World engine (0.13.0)
`world({ bounce, friction, drag, attraction, walls })`: `bounce` (0 to 1) applies to ground, walls and collisions. Bodies collide only when both have a `radius`. `fixed: true` bodies never move. `spring(world, a, b, stiffness, length, damping)` links two bodies. `totals(world)` gives momentum and kinetic energy, and `track(world, name, seconds, points)` returns a path for `canvas()`. Fast, small bodies can pass through each other if the time step is too big.

### Deeper models (0.14.0)
See `examples/push.swl`, `circuit-solver.swl` and `lab.swl`. `pushenergy` starts from rest. `flight` steps through time with drag. `circuit` uses node "0" as ground and counts a battery current as negative when it is delivering power. `warming` is a one-layer energy model, not a climate forecast.

### Deeper models (0.15.0)
`genes reactionnetwork weakacid decaychain heatwall cooling beamload pipeflow harmonics reverb heightmap erode showmap forecast`. See `examples/deep-*.swl`. Units are SI (beam `young` in GPa, `strength` in MPa). `forecast` is a random chain for stories and games, not a real weather forecast.

### Deeper models (0.16.0)
One example call for each is in [tests/deep.cases.js](tests/deep.cases.js).

| System | Functions |
|---|---|
| Physics | `newton` |
| Gravity | `fall` |
| Pressure | `pressurecolumn` |
| Force | `torque` |
| Electromagnetic | `chargemotion` |
| Light | `snellstack` |
| Quantum Physics | `tunneling` |
| Atomic | `electrons` |
| Material | `selectmaterial` |
| Substance | `mixture` |
| Viscosity | `waterviscosity` |
| Elasticity | `hooke3d` |
| Conductivity | `resistanceat` |
| Solubility | `ksp` |
| Phase Transition | `heatwater` |
| Chemical Equilibrium | `icetable` |
| Material Deformation | `stretchtest` |
| Fracture Mechanics | `fatigue` |
| Combustion | `burnfuel` |
| Corrosion | `galvanic` |
| Building Material | `requiredheight` |
| Magnetic Field | `wirefield` |
| Magnetism | `solenoid` |
| Radiation | `shielding` |
| Gravitational Field | `gravityfield` |
| Electric Field | `electricfield` |
| Planetary | `planetinfo` |
| Astronomy | `starmagnitude` |
| Space | `rocket` |
| Environment | `pollution` |
| Environment Engine | `daycycle` |
| Biology | `mutate` |
| Organism | `growth` |
| Metabolism | `glucoseyield` |
| Evolution | `diploidselection` |
| Water Cycle | `waterbalance` |
| Geological | `strata` |
| Tectonic | `boundary` |
| Cellular | `cellculture` |
| Biological Reaction | `inhibition` |
| Atmospheric | `standardatmosphere` |
| Oceanography | `shorewave` |
| World Engine | `saveworld, loadworld` |
| Natural Law | `lawcheck` |
| Multi-Universe | `sweep` |
| Historical Simulation | `replay, replayat` |
| Construction Engine | `brickwork` |
| Architecture | `floorplan` |
| Destruction | `shatter` |
| Particle | `emitter` |
| Procedural Generation | `maze` |
| 2D Simulation | `raycast` |
| 3D Simulation | `mesh` |
| Simulation Engine | `lawcheck, sweep` |
| Causal Logic | `causalmodel` |
| Geometry | `convexhull` |
| Constraint | `satisfy` |
| Rule Engine | `runrules` |
| Decision | `expectedvalue` |
| Behavior | `utilityai` |
| Neural Network | `savenet, loadnet` |
| Learning | `qlearn` |
| Optimization | `minimize` |
| Prediction | `polyfit` |
| Error Detection | `checkcode` |
| Validation | `checkschema` |
| Debugging | `profile` |
| Visualization | `histogram` |
| Data Analysis | `analyze` |
| Experiment | `repeatexperiment` |
| Laboratory | `titration` |
| Package Manager | `installplan` |
| Library | `use("statistics"), use("mechanics")` |
| Import/Export | `fromcsv` |
| Memory Management | `memoize` |
| Resource Management | `knapsack` |
| Automation | `schedulejobs` |

Values are SI unless noted. These are teaching models with simplified constants; do not use them for real design, safety or medical decisions.

### GPU computing (0.17.0)
`gpumap(formula, count)` or `gpumap(formula, listA, listB)`, `gpusum(formula, count)`, `gpumatmul(a, b)`, `gpuinfo()`. A formula is text using `i a b pi + - * /` and `sin cos tan sqrt abs exp log floor min max pow`; angles are in degrees.

It uses the GPU through WebGL2 in browsers that support it. Node has no WebGL, so it runs on the CPU there. The GPU works with about 7 digits of precision, so results can differ slightly, and invalid math such as `sqrt(-1)` is an error on both GPU and CPU. Small jobs are usually faster on the CPU.

## Physics model
g = 9.81 m/s². Stress = weight / width². Buckling uses Euler's formula with a free top (K = 2).

| Material | Strength (MPa) | Stiffness (GPa) |
|---|---|---|
| steel | 250 | 200 |
| concrete | 30 | 30 |
| wood | 40 | 11 |

Values are simplified. The support is centered and its own weight is ignored.

## Errors
| Error | Meaning |
|---|---|
| Syntax Error | The code is written incorrectly |
| Name Error | Something has not been created |
| Unit Error | Units do not match |
| Function Failure | A function cannot do its job |
| Logic Error | Impossible value, or a program that never stops |

A collapse is not an error. It is a simulation result.

## Loops, null and text (0.18.0)

```
for (let i = 0; i < 10; i += 1) {
  if (i == 2) { continue }   // skip to the next turn
  if (i == 5) { break }      // leave the loop
  say(i)
}
let winner = null            // "no value yet"; counts as false
say("She said \"hi\"")        // also \\ \n \t
```

`break` and `continue` only work inside `for` and `while`, in the same function.

### Accuracy in `world`

- A body whose only force is gravity (no drag, attraction or spring) follows `x + v*t + g*t*t/2`.
- Collisions need a `radius` on both bodies. At most 50 impacts are resolved per step.

## Repeatable randomness (0.19.0)

`seed(n)`: `n` is a whole number from 0 to 1000000000 (no unit). Every random function called after it gives the same results on each run.

```
seed(7)
say(chance(0.5), random(1, 10))
particles(100, 5, 2)
```

## Interactive prompt (0.20.0)

Run `swl` with no file. Variables stay until you leave.

```
swl> let h = 10m
swl> h / 2
5 m
swl> .exit
```

Commands: `.help`, `.reset`, `.exit`. A line with an open bracket continues on the next line.
