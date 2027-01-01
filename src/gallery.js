// WorldLogicScript: animation gallery for the playground (MIT)
(S => {
S.gallery = [
  { id: 'bounce', title: 'Bouncing ball', code: `// a ball that loses a little height at every bounce
let w = world({ bounce: 0.8 })
spawn(w, "ball", { position: [0, 10], velocity: [2, 0], radius: 0.5 })
simulate(w, 6)` },
  { id: 'spring', title: 'Spring', code: `// a weight swinging on a spring
let w = world({ ground: false })
spawn(w, "hook", { position: [0, 10], fixed: true, radius: 0.3 })
spawn(w, "weight", { position: [3, 7], mass: 1, radius: 0.5 })
spring(w, "hook", "weight", 20, 3, 0.4)
simulate(w, 10)` },
  { id: 'collision', title: 'Collision', code: `// a moving ball hits two that stand still
let w = world({ gravity: [0, 0], ground: false, bounce: 1 })
spawn(w, "a", { position: [0, 0], velocity: [3, 0], radius: 0.5 })
spawn(w, "b", { position: [4, 0], radius: 0.5 })
spawn(w, "c", { position: [7, 0], radius: 0.5 })
simulate(w, 5)` },
  { id: 'orbit', title: 'Orbit', code: `// a moon circling a heavy sun
let w = world({ gravity: [0, 0], ground: false, attraction: 1 })
spawn(w, "sun", { mass: 1000, fixed: true, radius: 1 })
spawn(w, "moon", { position: [10, 0], velocity: [0, 10], radius: 0.4 })
simulate(w, 12)` },
  { id: 'rolling', title: 'Rolling ramp', code: `// with grip, a ball rolls down the ramp instead of sliding
let w = world({ grip: 0.5, bounce: 0.2 })
slope(w, [0, 5], [10, 0])
spawn(w, "ball", { position: [1, 5.1], radius: 0.6 })
simulate(w, 3)` },
  { id: 'boxes', title: 'Boxes', code: `// a sliding box pushes another one, friction stops them
let w = world({ grip: 0.3 })
spawn(w, "a", { position: [0, 0.5], shape: "box", size: [1, 1], velocity: [6, 0] })
spawn(w, "b", { position: [4, 0.5], shape: "box", size: [1, 1] })
simulate(w, 4)` }
];
if (typeof module !== 'undefined') module.exports = S.gallery;
})(globalThis.SWL ||= {});
