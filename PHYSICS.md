# Mechanics and electricity

Every example below is run by `npm test` and compared with a value worked out by hand from the formula.

**Units.** Write `m`, `cm`, `mm` for length and `kg`, `g`, `t` for mass where shown. Everything else is a plain number in SI units.

**Constants.** g = 9.81 m/s². School books often use g = 10 and k = 9×10⁹, so their answers differ slightly. `energy` and `projectile` accept `gravity: 10`; `drop` and the other building functions always use 9.81.

## Mechanics

### drop
- Inputs: building (mass: kg, g, t), height (m, cm, mm)
- Formula: E = mgh, v = √(2gh), t = √(2h/g)

```
let b = building("Box", { mass: 2kg })
let r = drop(b, 20m)
```
Expected: energy 392.4, speed 19.81, time 2.02

### slide
- Inputs: building, push (N), friction (coefficient)
- Formula: f = μmg, a = (F − f)/m

```
let b = building("Box", { mass: 10kg })
let r = slide(b, { push: 50, friction: 0.3 })
```
Expected: friction 29.43, acceleration 2.06, moving true

### momentum
- Inputs: building, speed (m/s)
- Formula: p = mv, E = ½mv²

```
let b = building("Box", { mass: 1000kg })
let r = momentum(b, 20)
```
Expected: momentum 20000, energy 200000

### collide
- Inputs: two buildings, their speeds (m/s, same line), bounce (0 to 1)
- Formula: momentum is conserved; bounce = separation speed / approach speed

```
let b = building("Box", { mass: 2kg })
let c = building("Car", { mass: 4kg })
let r = collide(b, 6, c, 0, { bounce: 0 })
```
Expected: speedA 2, speedB 2, lost 24

### tip
- Inputs: building, width and height (m), push (N), at (m, default: the top)
- Formula: limit = mg(w/2)/at

```
let b = building("Box", { mass: 10kg })
let r = tip(b, { width: 0.5m, height: 2m, push: 20 })
```
Expected: limit 12.26, angle 14.04, center 1, tips true

### lift
- Inputs: building, height (m), ropes (count)
- Formula: F = mg/n, rope = hn, W = mgh

```
let b = building("Box", { mass: 100kg })
let r = lift(b, 2m, { ropes: 4 })
```
Expected: force 245.25, rope 8, work 1962

### lever
- Inputs: building, load and effort arms (m)
- Formula: F = mg × load/effort

```
let b = building("Box", { mass: 50kg })
let r = lever(b, { load: 0.5m, effort: 2.5m })
```
Expected: force 98.1, advantage 5

### ramp
- Inputs: building, angle (degrees), friction (coefficient), length (m)
- Formula: a = g(sin θ − μ cos θ), v = √(2aL)

```
let b = building("Box", { mass: 10kg })
let r = ramp(b, { angle: 30, length: 5m })
```
Expected: acceleration 4.905, push 49.05, speed 7, time 1.43

### wheel
- Inputs: building, radius and axle (m)
- Formula: F = mg × axle/radius

```
let b = building("Box", { mass: 20kg })
let r = wheel(b, { radius: 0.5m, axle: 0.05m })
```
Expected: force 19.62, advantage 10

### force
- Inputs: mass (kg), acceleration (m/s²)
- Formula: F = ma

```
let r = force({ mass: 10kg, acceleration: 2 })
```
Expected: force 20

### accelerate
- Inputs: from and to (m/s), time (s)
- Formula: a = (v − u)/t

```
let r = accelerate({ from: 0, to: 20, time: 5 })
```
Expected: acceleration 4

### velocity
- Inputs: displacement (m), time (s)
- Formula: v = s/t

```
let r = velocity({ displacement: 100m, time: 10 })
```
Expected: velocity 10

### motion
- Inputs: speed (m/s), acceleration (m/s², negative brakes), time (s)
- Formula: s = ut + ½at², v = u + at

```
let r = motion({ speed: 5, acceleration: 2, time: 3 })
```
Expected: distance 24, speed 11

### projectile
- Inputs: speed (m/s), angle (degrees, up to 90), gravity (m/s², default 9.81); flat ground, no air
- Formula: t = 2v sin θ/g, R = v cos θ × t, H = (v sin θ)²/2g

```
let r = projectile({ speed: 20, angle: 45 })
```
Expected: time 2.883, range 40.77, height 10.19

### energy
- Inputs: mass (kg), speed (m/s), height (m), gravity (default 9.81)
- Formula: Ek = ½mv², Ep = mgh

```
let r = energy({ mass: 2kg, speed: 3, height: 5m })
```
Expected: kinetic 9, potential 98.1, total 107.1

### work
- Inputs: force (N, along the motion), distance (m), time (s, default 1)
- Formula: W = Fs, P = W/t

```
let r = work({ force: 100, distance: 5m, time: 2 })
```
Expected: work 500, power 250

### gravity
- Inputs: mass1 and mass2 (kg), distance between centres (m)
- Formula: F = G m1 m2 / r², G = 6.674×10⁻¹¹

```
let r = gravity({ mass1: 5.972 * pow(10, 24), mass2: 70, distance: 6371000 })
```
Expected: force 687.4, field 9.82

### netforce
- Inputs: list of [x, y] forces (N)
- Formula: size = √(x² + y²)

```
let r = netforce([[3, 0], [0, 4]])
```
Expected: size 5, angle 53.13

### pushenergy
- Inputs: mass (kg), speed (m/s), friction (coefficient), distance (m), slope (degrees)
- Formula: E = ½mv² + μmg cos θ d + mg sin θ d

```
let r = pushenergy({ mass: 10kg, speed: 5, friction: 0.2, distance: 10m })
```
Expected: kinetic 125, friction 196.2, total 321.2, force 32.12

## Electricity

### ohm
- Inputs: exactly two of voltage (V), current (A), resistance (Ω), all above zero
- Formula: V = IR, P = VI

```
let r = ohm({ voltage: 5, resistance: 1000 })
```
Expected: current 0.005, power 0.025

### series
- Inputs: list of resistances (Ω)
- Formula: R = R1 + R2 + …

```
let r = series([10, 20, 30])
```
Expected: result 60

### parallel
- Inputs: list of resistances (Ω)
- Formula: 1/R = 1/R1 + 1/R2 + …

```
let r = parallel([6, 3])
```
Expected: result 2

### coulomb
- Inputs: charge1 and charge2 (C), distance (m)
- Formula: F = k q1 q2 / r², k = 8.988×10⁹

```
let r = coulomb({ charge1: 0.000001, charge2: 0.000001, distance: 1m })
```
Expected: force 0.008988

### magnetic
- Inputs: current (A), distance from a long straight wire (m)
- Formula: B = μ0 I / 2πr (tesla)

```
let r = magnetic({ current: 10, distance: 0.1m })
```
Expected: field 0.00002

### lorentz
- Inputs: charge (C), speed (m/s), field (T), angle (degrees, default 90), electric (V/m, default 0)
- Formula: F = q(E + vB sin θ)

```
let r = lorentz({ charge: 0.000002, speed: 1000, field: 0.5 })
```
Expected: force 0.001

### induction
- Inputs: turns, flux (change in flux, Wb), time (s)
- Formula: V = −N ΔΦ/Δt

```
let r = induction({ turns: 100, flux: 0.02, time: 0.1 })
```
Expected: voltage -20

### rccircuit
- Inputs: voltage (V), resistance (Ω), capacitance (F), time (s); charging from empty
- Formula: τ = RC, Vc = V(1 − e^(−t/τ))

```
let r = rccircuit({ voltage: 5, resistance: 1000, capacitance: 0.001, time: 1 })
```
Expected: tau 1, voltage 3.1606

### divider
- Inputs: voltage (V), top and bottom (Ω)
- Formula: Vout = V × bottom/(top + bottom)

```
let r = divider({ voltage: 12, top: 1000, bottom: 2000 })
```
Expected: voltage 8

### resistance
- Inputs: length (m), area (m²), conductivity (S/m)
- Formula: R = L/(σA)

```
let r = resistance({ length: 100m, area: 0.000001, conductivity: 59600000 })
```
Expected: ohm 1.678

### circuit
- Inputs: list of { from, to, ohm } or { from, to, volts }; node "0" is ground; a battery’s + side is "from"
- Formula: node voltage analysis; current is positive from "from" to "to", so a battery that delivers power reads negative

```
let r = circuit([{ from: "a", to: "0", volts: 12 }, { from: "a", to: "b", ohm: 4 }, { from: "b", to: "0", ohm: 2 }])
```
Expected: voltages.b 4
