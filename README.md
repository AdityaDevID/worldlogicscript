<div align="center">

# 🌍 WorldLogicScript

**Write a world. Run it. See if it stands.**

![License](https://img.shields.io/badge/license-MIT-green) ![Version](https://img.shields.io/badge/version-0.24.0-blue) ![File](https://img.shields.io/badge/file-.swl-orange)

</div>

WorldLogicScript (`.swl`, *Script World Logic*) is a small, beginner-friendly programming language where physics is built in.

```js
let tower = building("Tower A", { mass: 5000t })
let leg = support({ width: 0.2m, material: steel })
place(tower, leg)   // → COLLAPSED, with a tip to fix it
```

## ✨ Features
- Familiar logic: `let`, `if / else`, `while`, `for`, `function`
- Real units: `m`, `cm`, `mm`, `kg`, `g`, `t`
- Stress and buckling checks for steel, concrete and wood
- Free fall, pulleys, levers, friction, momentum, collisions and density
- Tipping, ramps, wheel and axle, water pressure
- States of matter, heat, buoyancy, pipe flow and material reactions
- Lists, math, statistics and random numbers
- Circuits, waves, sound and light
- Planets, orbits, time dilation, dew point and population growth
- Events, simulated time and state machines
- Genetics, cells, food chains, ecosystems and geometry
- Calculus, logic, small AI, chemistry, earth science, custom worlds and more ([status of every system](SYSTEMS.md))
- Helpful errors with line numbers
- Mechanics and electricity checked against hand-worked values ([PHYSICS.md](PHYSICS.md))
- `swl help` and function search with a runnable example for every function
- Shareable code links and an animation gallery
- Browser playground and command line, no dependencies

## 🚀 Quick start
**Browser:** unzip everything, then open `index.html` (or host the folder with GitHub Pages).

**Clone:**
```bash
git clone https://github.com/adityadevid/worldlogicscript.git
cd worldlogicscript
```

**Install from npm:**
```bash
npm install -g worldlogicscript
swl              # interactive prompt, .exit to leave
swl file.swl     # run a file
swl help drop    # what a function does, with an example
swl --animate file.swl   # watch a world move
```

**Command line** (Node.js 20+, also works in Termux):
```bash
node bin/swl.js examples/tower.swl
npm test
```

## 📚 Documentation
The full language guide is in **[DOCUMENTATION.md](DOCUMENTATION.md)**.

## 🗺️ Roadmap
- [x] Structures: load, stress, buckling
- [x] Tipping and center of mass
- [x] Free fall and energy
- [x] Pulleys and levers
- [x] Friction, momentum, collision and density
- [x] Inclined plane and wheel
- [x] States of matter, fluids, material reactions
- [x] Lists, math and statistics
- [x] Circuits, waves and light
- [x] Space, weather and population basics
- [x] Events, time and state machines
- [x] Biology and geometry basics
- [x] Basic versions of the wider system list ([SYSTEMS.md](SYSTEMS.md))
- [x] GPU acceleration (WebGL2, browser)
- [ ] Real hardware and networked simulation

## 🤝 Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

> ⚠️ Simplified physics for learning. Do not use it to design real structures.

## 📄 License
[MIT](LICENSE) © 2026 AdityaDevID
