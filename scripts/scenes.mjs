// What gets pressed into the wheat. Shared by field.mjs (draws the field) and svg.mjs (animates it).
// Each stroke: { d: SVG path, w: width }. Hero letters are single strokes in a flat box, projected onto the ground later.
const LETTERS = {
  A: [7.6, ["M0 10L3.8 0L7.6 10", "M1.7 6.5H5.9"]],
  B: [6.3, ["M0 10V0H3.2A2.4 2.4 0 0 1 3.2 4.8H0", "M3.2 4.8H3.7A2.6 2.6 0 0 1 3.7 10H0"]],
  a: [5.9, ["M5.9 6.9A3 3 0 1 0 5.9 7", "M5.9 3.7V10"]],
  g: [5.9, ["M5.9 6.8A3 3 0 1 0 5.9 6.9", "M5.9 3.7V10.6A2.9 2.9 0 0 1 .5 12"]],
  o: [6.2, ["M3.1 3.7A3.15 3.15 0 1 0 3.2 3.7"]],
  s: [5.2, ["M4.9 4.7C4 3.3 .5 3.3 .5 5.3C.5 7.3 5.1 6.4 5.1 8.4C5.1 10.6 1.2 10.4 .1 8.9"]],
  t: [4.6, ["M1.8 .9V7.8A2 2 0 0 0 4.7 9.7", "M0 3.8H4.5"]],
  u: [5.6, ["M0 3.7V7.1A2.8 2.8 0 0 0 5.6 7.1", "M5.6 3.7V10"]],
};
const word = [];
let pen = 0;
for (const ch of "Augusto Bosa") {
  if (ch === " ") { pen += 3; continue; }
  const [w, ds] = LETTERS[ch];
  for (const d of ds) word.push({ d, x: pen, w: 2.15 });
  pen += w + 3.3;
}
export const HERO = {
  w: 840, h: 480, horizon: 130, vanish: -98, strokes: word, unitWidth: pen - 3.3, crop: "wheatNight",
  capY: 272, baseY: 402, span: 764, // screen y of letter top/baseline, screen width at the baseline
};

// ---------- crops ----------
// Day colours; field.mjs turns them into moonlight for the dark theme. kind: how a plant is drawn.
// h: height, gap/step: spacing, rows: [distance, half width planted, angle] or none. flat/flatHi: the fallen stalks.
export const CROPS = {
  wheatNight: { kind: "grain", h: 7.5, gap: 1.7, step: 1.5, soil: [44, 62, 22], root: [44, 80, 24], stem: [80, 130, 40], head: [112, 162, 54], tip: [186, 214, 104], flat: [250, 220, 150], flatHi: [255, 250, 216], young: [140, 190, 70],
    night: { soil: [7, 24, 26], root: [8, 32, 34], stem: [20, 70, 66], head: [48, 122, 100], tip: [140, 204, 150], flat: [214, 200, 134], flatHi: [255, 246, 196], young: [70, 160, 96] } },
  wheat: { kind: "grain", h: 9, gap: 1.8, step: 1.6, soil: [96, 60, 24], root: [120, 74, 20], stem: [190, 128, 40], head: [232, 168, 58], tip: [255, 220, 120], flat: [250, 226, 160], flatHi: [255, 250, 220], young: [128, 176, 62] },
  lavender: { kind: "spike", h: 11, gap: 1.7, step: 1.5, rows: [19, 4.6, .32], soil: [112, 84, 72], root: [48, 62, 44], stem: [92, 120, 84], head: [118, 74, 190], tip: [190, 150, 255], flat: [206, 214, 176], flatHi: [246, 248, 220], young: [120, 176, 110] },
  canola: { kind: "cluster", h: 9, gap: 2.1, step: 1.9, soil: [70, 72, 26], root: [58, 84, 24], stem: [104, 138, 40], head: [238, 196, 12], tip: [255, 240, 70], flat: [206, 214, 150], flatHi: [250, 252, 212], young: [116, 178, 60], cut: -1 },
  flax: { kind: "flower", h: 9, gap: 2.7, step: 2.3, soil: [52, 66, 44], root: [40, 70, 50], stem: [84, 128, 88], head: [70, 116, 230], tip: [158, 192, 255], eye: [250, 240, 180], flat: [212, 212, 160], flatHi: [250, 248, 214], young: [120, 184, 104] },
  corn: { kind: "corn", h: 15, gap: 4.4, step: 3.4, rows: [15, 3, -.22], soil: [92, 62, 38], root: [22, 62, 24], stem: [44, 112, 40], head: [84, 160, 52], tip: [170, 220, 90], flat: [214, 208, 132], flatHi: [250, 244, 190], young: [130, 200, 70] },
  amaranth: { kind: "spike", h: 13, gap: 2.2, step: 1.9, rows: [15, 3.7, .9], soil: [70, 42, 34], root: [70, 26, 34], stem: [122, 52, 52], head: [186, 24, 66], tip: [255, 104, 120], flat: [230, 200, 158], flatHi: [255, 240, 210], young: [136, 176, 76] },
  cosmos: { kind: "flower", h: 10, gap: 3, step: 2.5, soil: [46, 68, 40], root: [40, 76, 40], stem: [78, 128, 66], head: [232, 82, 156], tip: [255, 190, 226], alt: [250, 240, 246], eye: [255, 214, 70], flat: [204, 214, 156], flatHi: [246, 250, 212], young: [118, 186, 88] },
  sunflower: { kind: "sun", h: 14, gap: 7.4, step: 4.6, rows: [11.5, 4.6, .12], soil: [62, 56, 28], root: [34, 66, 24], stem: [66, 118, 40], head: [246, 176, 14], tip: [255, 222, 66], eye: [74, 40, 16], flat: [218, 214, 148], flatHi: [252, 248, 204], young: [120, 186, 70] },
  poppy: { kind: "flower", h: 9, gap: 3.1, step: 2.5, soil: [54, 70, 36], root: [44, 78, 34], stem: [96, 138, 62], head: [214, 34, 20], tip: [255, 96, 60], eye: [40, 18, 20], flat: [218, 214, 150], flatHi: [252, 248, 206], young: [124, 186, 82] },
  cotton: { kind: "tuft", h: 10, gap: 3.2, step: 2.6, soil: [70, 56, 40], root: [58, 50, 30], stem: [92, 98, 54], head: [226, 224, 214], tip: [255, 255, 250], flat: [104, 58, 30], flatHi: [176, 112, 60], young: [112, 172, 76], cut: -.35 },
};

// ---------- the ten projects ----------
export const TILE = { w: 420, h: 240 };
const dot = (x, y, r) => ({ d: `M${x - .5} ${y}H${x + .5}`, w: r * 2 });
const ring = (x, y, r, w) => ({ d: `M${x + r} ${y}A${r} ${r} 0 1 1 ${x + r - .01} ${y - .3}`, w });
const l = (d, w) => ({ d, w });
const box = (r) => [-r, -r, r * 2, r * 2];
const rot = (a) => `rotate(${a}deg)`, to = (x, y, s = 1) => `translate(${x}px,${y}px) scale(${s})`;
const swing = "cubic-bezier(.45,0,.55,1)";
const step = (a) => [[0, rot(0), swing], [.25, rot(a), swing], [.75, rot(-a), swing], [1, rot(0)]];

// strokes: pressed for good. parts: pieces that move, drawn around their own origin.
// put: where each piece rests: { p: part, at: [x, y, angle, scaleX, scaleY], move: { t: seconds, n: times, k: [[moment 0..1, transform, easing, opacity]] } }
// follow: the piece runs along a stroke. All moves start and end at rest, so the crop can grow back over it.
export const TILES = {
  trebuchet: {
    crop: "wheat",
    strokes: [l("M112 194H232", 13), l("M139 190L172 116", 13), l("M205 190L172 116", 13), ring(172, 120, 97, 8)],
    parts: { arm: { box: [-92, -42, 146, 108], strokes: [l("M-74 49L28 -19", 10), dot(29, -20, 13)] }, stone: { box: box(20), strokes: [dot(0, 0, 8.5)] } },
    put: [
      { p: "arm", at: [172, 116, 128], move: { t: 11, n: 3, k: [[0, rot(0), swing], [.12, rot(3), swing], [.24, rot(0), "cubic-bezier(.5,0,.3,1)"], [.44, rot(-128)], [.49, rot(-128), "cubic-bezier(.6,0,.75,.7)"], [.55, rot(-6), "ease-out"], [.59, rot(28), swing], [.65, rot(-16), swing], [.71, rot(10), swing], [.77, rot(-4), swing], [.83, rot(0)], [1, rot(0)]] } },
      ...[[275, 38, 1], [312, 60, .95], [341, 92, .88], [362, 132, .8]].map(([x, y, s], i) => ({ p: "stone", at: [x, y, 0, s, s], move: { t: 11, n: 3, k: [[0, "none", "linear", 1], [.24 + i * .02, "none", "linear", 1], [.3 + i * .02, "none", "linear", 0], [.577 + i * .013, "none", "linear", 0], [.585 + i * .013, "none", "linear", 1], [1, "none", "linear", 1]] } })),
      { p: "stone", at: [98, 165], ghost: false, move: { t: 11, n: 3, k: [[0, to(0, 0, 0)], [.36, to(0, 0, 0)], [.44, to(0, 0)], [.49, to(0, 0), "cubic-bezier(.6,0,.75,.7)"], [.515, to(-16, -58)], [.533, to(20, -120)], [.55, to(82, -142)], [.563, to(132, -139)], [.577, to(177, -127)], [.59, to(214, -105, .95)], [.603, to(243, -73, .88)], [.616, to(264, -33, .8)], [.63, to(276, 6, 0)], [1, to(276, 6, 0)]] } },
    ],
  },
  rodante: {
    crop: "lavender",
    strokes: [l("M136 104H236", 27), l("M234 98L268 66", 18), dot(280, 60, 15), l("M286 64L312 70", 11), l("M272 50L258 34", 9), l("M128 98L98 72", 8), l("M150 162L136 108", 7)],
    parts: {
      wheel: { box: box(54), strokes: [ring(0, 0, 40, 8), l("M-37 0H37", 5), l("M-18.500 -32L18.500 32", 5), l("M18.500 -32L-18.500 32", 5), dot(0, 0, 8)] },
      leg: { box: [-14, -12, 40, 98], strokes: [l("M0 0L4 40L0 76L10 78", 9)] }, dash: { box: [-26, -10, 52, 20], strokes: [l("M-14 0H14", 7)] },
    },
    put: [
      { p: "wheel", at: [150, 162], move: { t: 8.25, n: 4, k: [[0, rot(0)], [1, rot(360)]] } },
      { p: "leg", at: [226, 114, 14], move: { t: 1.65, n: 20, k: [[0, rot(0), swing], [.5, rot(-34), swing], [1, rot(0)]] } }, { p: "leg", at: [240, 112, -20], move: { t: 1.65, n: 20, k: [[0, rot(0), swing], [.5, rot(34), swing], [1, rot(0)]] } },
      ...[90, 170, 250, 330].map((x) => ({ p: "dash", at: [x, 215], move: { t: 1.65, n: 20, k: [[0, to(0, 0)], [1, to(-80, 0)]] } })),
    ],
  },
  boids: {
    crop: "canola", strokes: [],
    parts: { bird: { box: box(26), strokes: [l("M-11 -14L12 0L-11 14", 9)] } },
    put: [[352, 118], [304, 82], [306, 150], [256, 48], [252, 114], [258, 182], [204, 80], [206, 148], [154, 46], [150, 112], [156, 186], [100, 82], [104, 150], [54, 116]].map(([x, y], i) => ({
      p: "bird", at: [x, y, 0, 1 - i * .02, 1 - i * .02], move: { lag: (352 - x) * .006, t: 8, n: 4, k: [[0, "translate(0px,0px) rotate(0deg)", swing], [.2, "translate(16px,-15px) rotate(-52deg)", swing], [.42, "translate(24px,-8px) rotate(8deg)", swing], [.64, "translate(14px,13px) rotate(56deg)", swing], [.86, "translate(-4px,5px) rotate(-10deg)", swing], [1, "translate(0px,0px) rotate(0deg)"]] },
    })),
  },
  scriptorium: {
    crop: "flax",
    strokes: [l("M50 168C78 60 128 26 138 66C148 118 78 190 104 204C146 216 176 52 206 44C234 38 196 176 220 184C246 192 254 104 276 100C300 98 272 176 294 182C318 188 330 126 348 98", 10)],
    parts: { pen: { box: [-14, -96, 74, 110], strokes: [l("M2 -4L14 -28", 8), l("M16 -32L42 -80", 15)] } },
    put: [{ p: "pen", at: [348, 98], follow: { stroke: 0, t: 11, n: 3 } }],
  },
  ant_sim: {
    crop: "corn",
    strokes: [l("M118 120H166", 58), l("M192 120H216", 13), l("M226 120H252", 30), dot(290, 120, 20), l("M306 108L326 112", 6), l("M306 132L326 128", 6)],
    parts: {
      front: { box: [-14, -92, 84, 104], strokes: [l("M0 0L22 -34L46 -76", 7.5)] }, middle: { box: [-26, -100, 52, 112], strokes: [l("M0 0L6 -44L-4 -84", 7.5)] }, back: { box: [-76, -94, 90, 106], strokes: [l("M0 0L-24 -36L-54 -78", 7.5)] },
      feeler: { box: [-12, -56, 80, 68], strokes: [l("M0 0L22 -30L54 -40", 6)] },
    },
    put: [["front", 252, 1, 13], ["middle", 238, -1, -13], ["back", 226, 1, 13], ["front", 252, -1, 13], ["middle", 238, 1, -13], ["back", 226, -1, 13]].map(([p, x, s, a]) => ({ p, at: [x, 120 - s * 11, 0, 1, s], move: { t: 1.65, n: 20, k: step(a * (s > 0 ? 1 : -1)) } }))
      .concat([1, -1].map((s) => ({ p: "feeler", at: [300, 120 - s * 12, 0, 1, s], move: { t: 3.3, n: 10, k: step(s * 12) } }))),
  },
  "rpg-block-builder": {
    crop: "amaranth", strokes: [],
    parts: {
      top: { box: [-88, -56, 176, 112], strokes: [l("M0 -38L68 0L0 38L-68 0L0 -38", 8), dot(0, -14, 6), dot(0, 14, 6), dot(-27, 0, 6), dot(27, 0, 6)] },
      left: { box: [-52, -78, 104, 156], strokes: [l("M-34 -57L34 -19L34 57L-34 19L-34 -57", 8), l("M-34 -19L34 19", 5), l("M0 -38V0", 5), l("M-17 -10V28", 5), l("M17 10V48", 5)] },
      right: { box: [-52, -78, 104, 156], strokes: [l("M34 -57L-34 -19L-34 57L34 19L34 -57", 8), l("M-14 45V6C-14 -14 14 -28 14 -8V30", 7)] },
    },
    put: [
      { p: "left", at: [168, 146], move: { t: 11, n: 3, k: [[0, to(0, 0), swing], [.12, to(-62, 12), swing], [.5, to(-62, 12), "cubic-bezier(.5,0,.2,1)"], [.6, to(0, 0)], [1, to(0, 0)]] } },
      { p: "right", at: [252, 146], move: { t: 11, n: 3, k: [[0, to(0, 0)], [.06, to(0, 0), swing], [.18, to(62, 12), swing], [.62, to(62, 12), "cubic-bezier(.5,0,.2,1)"], [.72, to(0, 0)], [1, to(0, 0)]] } },
      { p: "top", at: [210, 62], move: { t: 11, n: 3, k: [[0, to(0, 0)], [.14, to(0, 0), swing], [.28, "translate(0px,-14px) scale(.72)", swing], [.72, "translate(0px,-14px) scale(.72)", "cubic-bezier(.5,0,.2,1)"], [.84, to(0, 0)], [1, to(0, 0)]] } },
    ],
  },
  "particle-life-sim": {
    crop: "cosmos",
    strokes: [ring(210, 120, 101, 8), dot(210, 120, 13)],
    parts: { cell: { box: box(42), strokes: [dot(0, 0, 11), dot(24, 0, 6.5), dot(-12, 21, 6.5), dot(-12, -21, 6.5)] }, free: { box: box(20), strokes: [dot(0, 0, 8)] } },
    put: [0, 120, 240].map((a) => ({ p: "cell", at: [210, 120], rest: [a, 60], move: { t: 16.5, n: 2, k: [[0, `rotate(${a}deg) translate(60px) rotate(0deg)`, swing], [.5, `rotate(${a + 200}deg) translate(48px) rotate(-420deg)`, swing], [1, `rotate(${a + 360}deg) translate(60px) rotate(-720deg)`]] } }))
      .concat([20, 160, 250].map((a, i) => ({ p: "free", at: [210, 120], rest: [a, 134 + i * 14], move: { t: 33, n: 1, k: [[0, `rotate(${a}deg) translate(${134 + i * 14}px)`, swing], [.5, `rotate(${a + (i % 2 ? 180 : -180)}deg) translate(${150 - i * 6}px)`, swing], [1, `rotate(${a + (i % 2 ? 360 : -360)}deg) translate(${134 + i * 14}px)`]] } }))),
  },
  jarmo: {
    crop: "sunflower",
    strokes: [l("M110 40H310", 6), l("M310 93H110", 6), l("M110 147H310", 6), l("M310 200H110", 6), l("M110 200V40", 6), l("M177 40V200", 6), l("M243 200V40", 6), l("M310 40V200", 6)],
    parts: { full: { box: box(32), strokes: [dot(0, 0, 16)] }, hollow: { box: box(34), strokes: [ring(0, 0, 14, 8)] } },
    put: [
      { p: "hollow", at: [243, 93], move: { t: 11, n: 3, k: [[0, to(0, 0)], [.42, to(0, 0), "ease-in"], [.5, to(0, 0, 0)], [.86, to(0, 0, 0), "ease-out"], [.95, to(0, 0)], [1, to(0, 0)]] } },
      { p: "hollow", at: [310, 40] }, { p: "hollow", at: [177, 40] }, { p: "hollow", at: [310, 147] }, { p: "full", at: [243, 200] }, { p: "full", at: [177, 147] },
      { p: "full", at: [110, 200], move: { t: 11, n: 3, k: [[0, to(0, 0)], [.08, to(0, 0), swing], [.2, to(0, -107), swing], [.27, to(0, -107), "cubic-bezier(.6,0,.3,1)"], [.44, to(200, -107), swing], [.62, to(200, -107), swing], [.74, to(200, 0), swing], [.88, to(0, 0)], [1, to(0, 0)]] } },
    ],
  },
  balear: {
    crop: "poppy",
    strokes: [dot(130, 74, 15), l("M130 96V152", 19), l("M128 154L104 214", 12), l("M132 154L160 212", 12), l("M126 104L88 132", 10), l("M134 102L170 72", 10), ring(346, 178, 34, 8)],
    parts: { sling: { box: [-14, -30, 92, 60], strokes: [l("M0 0L50 -9", 4.5), l("M0 0L50 9", 4.5), l("M50 0H58", 17)] }, stone: { box: box(20), strokes: [dot(0, 0, 9)] } },
    put: [
      { p: "sling", at: [172, 70, 60], move: { t: 11, n: 3, k: [[0, rot(0), "cubic-bezier(.6,0,.8,.6)"], [.18, rot(360)], [.38, rot(1440), "ease-out"], [.52, rot(1690), swing], [.62, rot(1790), swing], [.72, rot(1800)], [1, rot(1800)]] } },
      { p: "stone", at: [346, 178], move: { t: 11, n: 3, k: [[0, to(0, 0), "ease-in"], [.06, to(0, 0, 0)], [.381, to(-116, -140, 0)], [.385, to(-114, -140)], [.42, to(-66, -150, 1.12)], [.455, to(-26, -112, 1.06)], [.485, to(-6, -52)], [.51, to(0, 0, 1.25)], [.54, to(0, 0)], [1, to(0, 0)]] } },
    ],
  },
  shorthand: {
    crop: "cotton",
    strokes: [l("M70 176C112 64 186 14 208 62C222 104 152 128 158 84C168 26 306 42 350 172", 13), dot(318, 60, 9), l("M70 212H350", 5)],
    parts: { bead: { box: box(30), strokes: [dot(0, 0, 14)] } },
    put: [{ p: "bead", at: [350, 172], follow: { stroke: 0, t: 5.5, n: 6 } }],
  },
};

// The saucer sprite: size in SVG units, camera height in radians (the hero looks across the field, the tiles look down on it).
export const SAUCER = {
  hero: { w: 184, h: 92, frames: 8, elev: .3, scale: 2, offY: -.1 },
  tile: { w: 112, h: 72, frames: 8, elev: .52, scale: 1.5, offY: -.08 },
};
