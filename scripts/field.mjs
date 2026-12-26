// Draws the fields plant by plant and saves the layers in art/. Local only: needs Playwright + Chrome.
// Run: node scripts/field.mjs [hero|tile name ...] [--theme=dark|light]
// ponytail: borrows the Playwright already installed in ../../scriptorium; install it here if that project moves.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { CROPS, HERO, TILE, TILES } from "./scenes.mjs";

const { chromium } = createRequire(new URL("../../../scriptorium/package.json", import.meta.url))("@playwright/test");
const args = process.argv.slice(2), only = args.filter((a) => !a.startsWith("--"));
const themes = args.find((a) => a.startsWith("--theme="))?.slice(8).split(",") ?? ["dark", "light"];
const out = new URL("../art/", import.meta.url);
mkdirSync(out, { recursive: true });

// Runs in the page. Layers: base (full grown), pressed (fallen stalks), mid (falling, in the light of the beam),
// g1..g3 (the crop growing back) and one picture per moving part.
function draw({ hero, scene, crops, theme, scale, quality }) {
  const N = theme === "dark", { w: W, h: H } = scene;
  let seed = 20261225;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), fr = (v) => v - Math.floor(v);
  const make = (w = W, h = H, s = scale) => { const c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s); const g = c.getContext("2d", { willReadFrequently: true }); g.scale(s, s); g.lineCap = g.lineJoin = "round"; return [c, g]; };
  const grid = Array.from({ length: 4096 }, rnd); // smooth value noise
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (a, b) => grid[((a & 63) + (b & 63) * 64)], s = (t) => t * t * (3 - 2 * t); const p = s(u), q = s(v); return (f(i, j) * (1 - p) + f(i + 1, j) * p) * (1 - q) + (f(i, j + 1) * (1 - p) + f(i + 1, j + 1) * p) * q; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, a = 1) => `rgba(${c.map((v) => clamp(v, 0, 255) | 0).join()},${a})`;

  // ---------- light ----------
  const BEAM = N ? [120, 255, 214] : [255, 240, 190], SHADE = N ? "3,8,14" : "74,38,8", HAZE = N ? [30, 52, 66] : [246, 196, 140];
  const moon = (c, k) => { const y = c[0] * .3 + c[1] * .55 + c[2] * .15; return [((c[0] * .82 + y * .18) * .66 + 2) * k, ((c[1] * .82 + y * .18) * .74 + 6) * k, ((c[2] * .82 + y * .18) * .84 + 16) * k]; };
  const tint = (c) => {
    if (N && c.night) return { ...c, ...c.night };
    const vivid = (v) => { if (!hero) return v; const y = v[0] * .3 + v[1] * .55 + v[2] * .15; return v.map((q) => y + (q - y) * 1.35 + 4); };
    const o = { ...c }; for (const k of ["soil", "root", "stem", "head", "tip", "alt", "eye", "flat", "flatHi", "young"]) if (c[k]) o[k] = N ? (k.startsWith("flat") ? mix(moon(c[k], 1.1), c[k].map((v, i) => v * [.9, .87, .8][i]), .65) : vivid(moon(c[k], k === "soil" ? .5 : k === "root" ? .7 : 1))) : c[k].map((v, i) => v * [1.02, .98, .88][i]);
    return o;
  };
  const PAL = Object.fromEntries(Object.entries(crops).map(([k, v]) => [k, tint(v)])), MAIN = PAL[scene.crop];

  // ---------- ground projection ----------
  const near = hero ? H + 26 : 0, K = hero ? near - scene.vanish : 1, depth = (y) => (hero ? (y - scene.vanish) / K : 1);
  const zc = 1 / depth(scene.capY), zb = 1 / depth(scene.baseY), sx = hero ? scene.span / scene.unitWidth / depth(scene.baseY) : 1;
  const toScreen = (u, v) => { if (!hero) return [u, v]; const k = 1 / (zc + (zb - zc) * (v / 10)); return [W / 2 + (u - scene.unitWidth / 2) * sx * k, scene.vanish + K * k]; };

  // ---------- strokes -> polylines, pressed ground and the way the stalks fell ----------
  const NS = "http://www.w3.org/2000/svg", probe = document.body.appendChild(document.createElementNS(NS, "svg"));
  const sample = (s, f = (x, y) => [x, y]) => { const p = probe.appendChild(document.createElementNS(NS, "path")); p.setAttribute("d", s.d); const L = p.getTotalLength(), n = Math.max(2, Math.ceil(L / (hero ? .35 : 3))), flat = []; for (let i = 0; i <= n; i++) { const q = p.getPointAtLength((L * i) / n); flat.push(f(q.x + (s.x || 0), q.y)); } return { w: s.w, flat, pts: flat.map(([x, y]) => toScreen(x, y)) }; };
  const strokes = scene.strokes.map((s) => sample(s));
  const ghosts = (scene.put || []).flatMap((q, i) => {
    if (q.ghost === false) return [];
    let [x, y, r = 0, kx = 1, ky = 1] = q.at; if (q.rest) { const a = q.rest[0] * Math.PI / 180; x += Math.cos(a) * q.rest[1]; y += Math.sin(a) * q.rest[1]; r = q.rest[0]; }
    const c = Math.cos(r * Math.PI / 180), s = Math.sin(r * Math.PI / 180);
    return scene.parts[q.p].strokes.map((t) => ({ ...sample(t, (a, b) => [x + c * a * kx - s * b * ky, y + s * a * kx + c * b * ky]), w: t.w * Math.abs(kx), put: i }));
  });
  function ground(list) {
    const [, mg] = make(W, H, 2), lay = new Float32Array(W * H).fill(9); mg.fillStyle = "#fff";
    for (const s of list) s.flat.forEach(([x, y], i) => {
      const ring = []; for (let a = 0; a < 6.283; a += .4) ring.push(toScreen(x + Math.cos(a) * s.w / 2, y + Math.sin(a) * s.w / 2));
      mg.beginPath(); ring.forEach(([a, b], j) => (j ? mg.lineTo(a, b) : mg.moveTo(a, b))); mg.fill();
      const [ax, ay] = s.pts[Math.max(0, i - 1)], [bx, by] = s.pts[Math.min(s.pts.length - 1, i + 1)], t = Math.atan2(by - ay, bx - ax), r = Math.ceil(s.w * (hero ? sx * depth(s.pts[i][1]) : 1) * .62), [cx, cy] = s.pts[i];
      for (let yy = Math.max(0, cy - r | 0); yy < Math.min(H, cy + r); yy++) for (let xx = Math.max(0, cx - r | 0); xx < Math.min(W, cx + r); xx++) {
        const dx = xx - cx, dy = yy - cy; if (dx * dx + dy * dy > r * r) continue;
        lay[yy * W + xx] = s.flat.length <= 3 ? Math.atan2(dy, dx) + 1.9 : t + (dx * -Math.sin(t) + dy * Math.cos(t)) / r * .55; // dots swirl, lines are combed along the way
      }
    });
    const md = mg.getImageData(0, 0, W * 2, H * 2).data;
    return { lay, on: (x, y) => x >= 0 && y >= 0 && x < W && y < H && md[((y * 2 | 0) * W * 2 + (x * 2 | 0)) * 4 + 3] > 120 };
  }

  // ---------- sky ----------
  function sky(g) {
    const hz = scene.horizon, s = g.createLinearGradient(0, 0, 0, hz + 6);
    (N ? [[0, "#050818"], [.45, "#0c1a38"], [.8, "#1d3f5a"], [1, "#3a6a74"]] : [[0, "#4f74ad"], [.45, "#b79aa8"], [.78, "#f0b083"], [1, "#ffe0a6"]]).forEach(([o, c]) => s.addColorStop(o, c));
    g.fillStyle = s; g.fillRect(0, 0, W, hz + 8);
    const im = document.createElement("canvas"); im.width = W; im.height = hz + 8; const ig = im.getContext("2d"), d = ig.createImageData(W, hz + 8);
    for (let y = 0; y < hz + 8; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (N) { // milky way: a soft band with dark lanes
        const b = Math.exp(-(((y - 96 + x * .1) / 26) ** 2)), n = vn(x * .02, y * .05) * .6 + vn(x * .06 + 9, y * .11) * .4; d.data.set([150 + n * 60, 170 + n * 30, 230, b * clamp(n * 1.5 - .35) * 92], i);
      }
      const c = clamp((vn(x * .008 + 40, y * .07) * .62 + vn(x * .026, y * .19 + 7) * .38 - .56) * 3.4) * clamp((y - 26) / 50) * clamp((hz - y) / 26);
      if (c > .02 && y > 30) { const o = d.data[i + 3] / 255 * (1 - c); d.data.set(N ? [58 + 60 * c, 86 + 60 * c, 110 + 56 * c, (o + c * .5) * 255] : [255, 214 + 30 * c, 180 + 40 * c, c * 190], i); }
    }
    ig.putImageData(d, 0, 0); g.drawImage(im, 0, 0);
    const mx = 142, my = N ? 48 : 92;
    if (N) {
      for (let i = 0; i < 900; i++) { const x = rnd() * W, y = rnd() ** 1.15 * hz, band = Math.exp(-(((y - 96 + x * .1) / 24) ** 2)); if (rnd() > .34 + band) continue; const v = rnd(); g.fillStyle = css(v > .8 ? [255, 226, 190] : [222, 234, 255], .12 + rnd() * .6); g.beginPath(); g.arc(x, y, .22 + rnd() ** 6 * 1.1, 0, 7); g.fill(); }
      const m = g.createRadialGradient(mx, my, 0, mx, my, 190); [[0, .55], [.12, .3], [.35, .1], [.7, .025], [1, 0]].forEach(([o, a]) => m.addColorStop(o, `rgba(190,214,232,${a})`)); g.fillStyle = m; g.fillRect(0, 0, W, hz + 8);
      const b = g.createRadialGradient(mx - 5, my - 5, 2, mx, my, 17); b.addColorStop(0, "#fffef4"); b.addColorStop(1, "#d6dfd8"); g.fillStyle = b; g.beginPath(); g.arc(mx, my, 16, 0, 7); g.fill();
      g.fillStyle = "rgba(150,168,176,.4)"; for (const [x, y, r] of [[-6, -4, 4.4], [4, 5, 3.4], [5, -7, 2.2], [-4, 7, 2], [-10, 3, 1.6], [0, -1, 1.7], [9, 1, 1.5]]) { g.beginPath(); g.arc(mx + x, my + y, r, 0, 7); g.fill(); }
    } else { const m = g.createRadialGradient(mx, my, 0, mx, my, 300); [[0, 1], [.05, 1], [.09, .7], [.3, .3], [1, 0]].forEach(([o, a]) => m.addColorStop(o, `rgba(255,240,196,${a})`)); g.fillStyle = m; g.fillRect(0, 0, W, hz + 8); }
    const hill = (base, amp, f, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, hz + 8); for (let x = 0; x <= W; x += 3) g.lineTo(x, base - (vn(x * f, base) * .75 + vn(x * f * 3, base) * .25) * amp); g.lineTo(W, hz + 8); g.fill(); };
    hill(hz - 4, 50, .0055, N ? "#22465a" : "#c99a9c"); hill(hz - 1, 34, .009, N ? "#183444" : "#ad7f84"); hill(hz + 2, 19, .015, N ? "#0f2632" : "#8a5c5c");
    g.fillStyle = N ? "#08161a" : "#5a4034";
    for (let x = -4; x < W; x += 1.5) { const t = vn(x * .035, 9); if (t < .42) continue; const h = (t - .42) * 26 * (.6 + rnd() * .6); g.beginPath(); g.ellipse(x, hz + 1 - h * .4, 2.2 + rnd() * 2, h * .62 + 1, 0, 0, 7); g.fill(); }
  }

  // ---------- one plant ----------
  // grow: 0..1. Young plants are short and green; the flower opens in the last third.
  function plant(g, C, x, y, h, r1, r2, r3, tone, grow, fog) {
    const ripe = clamp((grow - .55) / .45), H1 = h * (.78 + r1 * .42) * grow, lean = (r2 - .32) * H1 * .55, tx = x + lean, ty = y - H1, lit = tone * .75 + r3 * .42, u = fr(r1 * 91.7 + r2 * 37.3), v = fr(r3 * 53.9 + r1 * 17.1);
    let stem = mix(C.root, C.stem, lit), head = mix(C.head, C.tip, clamp(lit * 1.35 - .42)); head = mix(head, C.stem, clamp(.5 - tone) * .8);
    if (grow < 1) { const y2 = mix(C.young, C.root, .55 - lit * .5); stem = mix(y2, stem, ripe); head = mix(mix(C.young, C.tip, .18), head, ripe); }
    if (fog) { stem = mix(stem, HAZE, fog * .6); head = mix(head, HAZE, fog * .48); }
    const line = (c, w, ...p) => { g.strokeStyle = css(c); g.lineWidth = Math.max(.35, w); g.beginPath(); g.moveTo(p[0], p[1]); p.length > 4 ? g.quadraticCurveTo(p[2], p[3], p[4], p[5]) : g.lineTo(p[2], p[3]); g.stroke(); };
    const blob = (c, a, b, r) => { g.fillStyle = css(c); g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
    if (C.kind === "corn") {
      line(stem, h * .07, x, y, tx, ty);
      for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, b = .2 + i * .22, l = H1 * (.5 + fr(u * (i + 3)) * .25), bx = x + lean * b, by = y - H1 * b; line(mix(stem, head, .25 + i * .2 + (s < 0 ? .15 : -.1)), h * .1, bx, by, bx + s * l * .6, by - l * .55, bx + s * l, by - l * (.1 - .3 * v)); }
      if (ripe > .5) line(mix(C.tip, [240, 220, 150], .4), h * .06, tx, ty, tx + lean * .2, ty - H1 * .16);
      return;
    }
    line(stem, h * .085, x, y, tx, ty);
    if (ripe < .12 && C.kind !== "grain") { line(head, h * .13, x + lean * .5, y - H1 * .5, tx, ty); return; } // just a green shoot
    const s = .45 + .55 * ripe;
    if (C.kind === "grain") line(head, h * .17, x + lean * .62, y - H1 * .62, tx + lean * .12, ty);
    if (C.kind === "spike") for (let i = 0; i < 6; i++) { const b = .42 + i * .116; blob(mix(head, i % 2 ? C.tip : C.root, .12 + fr(u * (i + 2)) * .3), x + lean * b + (i % 2 ? .06 : -.06) * h, y - H1 * b, h * .075 * s * (1.25 - i * .09)); }
    if (C.kind === "cluster") for (let i = 0; i < 6; i++) blob(mix(head, i > 2 ? C.tip : C.stem, i > 2 ? .4 : .22), tx + (fr(u * (i + 1.7)) - .5) * h * .42, ty + (fr(v * (i + 2.3)) - .4) * h * .32, h * .095 * s);
    if (C.kind === "flower") { const c = C.alt && u > .78 ? C.alt : head, R = h * .135 * s; blob(mix(c, C.root, .45), tx + R * .25, ty + R * .8, R * 1.7); for (let i = 0; i < 5; i++) { const a = i * 1.257 + u * 6; blob(mix(c, C.tip, i % 2 ? .3 : 0), tx + Math.cos(a) * R, ty + Math.sin(a) * R * .75, R * .82); } blob(C.eye, tx, ty, R * .5); }
    if (C.kind === "tuft") { const R = h * .13 * s; blob(mix(head, C.root, .5), tx, ty + R, R * 1.5); for (let i = 0; i < 4; i++) blob(mix(head, C.tip, fr(u * (i + 2))), tx + Math.cos(i * 1.6 + u * 6) * R * .8, ty + Math.sin(i * 1.6 + u * 6) * R * .55, R); }
    if (C.kind === "sun") {
      line(mix(stem, C.tip, .12), h * .16, x + lean * .4, y - H1 * .4, x - H1 * .3, y - H1 * .5); line(stem, h * .16, x + lean * .5, y - H1 * .45, x + H1 * .32, y - H1 * .62);
      const R = h * .25 * s; blob(mix(head, C.root, .55), tx + .4, ty + R * .35, R * 1.02);
      for (let i = 0; i < 13; i++) { const a = i * .4833 + u; line(mix(head, C.tip, fr(v * (i + 2)) * .8), R * .32, tx + Math.cos(a) * R * .5, ty + Math.sin(a) * R * .42, tx + Math.cos(a) * R * 1.08, ty + Math.sin(a) * R * .92); }
      blob(C.eye, tx, ty, R * .5); blob(mix(C.eye, C.head, .35), tx - R * .1, ty - R * .1, R * .22);
    }
  }

  // ---------- the field ----------
  const PATCH = ["canola", "lavender", "poppy", "corn", "cotton", "flax", "amaranth", "sunflower", "cosmos", "wheat"];
  // The hero is a hill: the name is on the near slope, and past the crest there is a valley with its own, deeper perspective.
  const crest = (x) => 214 + Math.sin(x * .008 + 1) * 6 + Math.sin(x * .021) * 2, hash = (i, j) => fr(Math.sin(i * 127.1 + j * 311.7) * 43758.5453), kv = (y) => clamp((y - scene.horizon + 7) / 92, .07, 1.2);
  // Irregular parcels (Voronoi cells on the ground): crop, distance to the border and direction of the rows
  function parcel(px, py) {
    const k = kv(py), x = (px - W / 2) / k / 215 + 40, z = 1.7 / k, a = x * .94 + z * .34, b = z * .94 - x * .34, i0 = Math.floor(a), j0 = Math.floor(b); let d1 = 9, d2 = 9, id = 0;
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const h = hash(i, j), d = Math.hypot(a - i - .5 - (h - .5) * .6, b - j - .5 - (hash(j, i) - .5) * .6); if (d < d1) { d2 = d1; d1 = d; id = h; } else if (d < d2) d2 = d; }
    const t = fr(id * 7) * 3.1; return { crop: PATCH[Math.floor(id * 9.99)], id, edge: d2 - d1, row: fr((a * Math.cos(t) + b * Math.sin(t)) * 11) };
  }
  function tree(g, x, y, h, r, fog) {
    const dark = mix(N ? [5, 20, 22] : [52, 58, 26], HAZE, fog * .6), lit = mix(N ? [58, 98, 92] : [214, 176, 84], HAZE, fog * .6);
    g.fillStyle = `rgba(${SHADE},.45)`; g.beginPath(); g.ellipse(x + h * .45, y + h * .04, h * .62, h * .13, 0, 0, 7); g.fill();
    for (let i = 0; i < 46; i++) { const a = hash(i, r * 50) * 6.283, q = Math.sqrt(hash(r * 90, i)), bx = Math.cos(a) * q * h * .42, by = -h * .55 + Math.sin(a) * q * h * .4, l = clamp(.42 - (bx + by + h * .55) / h * .95) * (i / 46); g.fillStyle = css(mix(dark, lit, l)); g.beginPath(); g.arc(x + bx, y + by, h * (.13 - i * .0014), 0, 7); g.fill(); }
  }
  // state: 0 full grown, 1 pressed, 2 falling, or { grow } while the crop comes back
  function field(state, land) {
    seed = 777;
    const [c, g] = make(); g.fillStyle = css(MAIN.soil); g.fillRect(0, 0, W, H);
    if (hero && !state) sky(g);
    for (let i = 0; i < (hero ? 0 : 2600); i++) { g.fillStyle = css(mix(MAIN.soil, i % 2 ? [0, 0, 0] : [255, 240, 210], .06 + rnd() * .14)); g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, .8 + rnd()); }
    const y0 = hero ? scene.horizon + 1 : -2, y1 = H + (hero ? 26 : 18), ca = Math.cos(MAIN.rows?.[2] ?? 0), sa = Math.sin(MAIN.rows?.[2] ?? 0);
    // only the base shows the sky and the valley; the seed goes back so that the slope is the same in every layer
    for (const valley of hero && !state ? [true, false] : [false]) for (let y = (seed = 777, hero && !valley ? 203 : y0); y < (valley ? 226 : y1);) {
      const k = valley ? kv(y) * .52 : depth(y), st = hero ? Math.max(.34, k * 1.75) : MAIN.step, gap = hero ? Math.max(.5, k * 1.9) : MAIN.gap, fog = valley ? clamp(1 - (y - scene.horizon) / 62) ** 1.4 : 0, row = [];
      for (let x = -8; x < W + 8; x += gap) row.push([x + (rnd() - .5) * gap * 1.6, y + (rnd() - .5) * st * 1.8, rnd(), rnd(), rnd()]);
      for (const [px, py, r1, r2, r3] of row) {
        const gx = hero ? (px - W / 2) / k / 60 : px / 60, gy = hero ? 14 / k : py / 60;
        let tone = vn(gx * .9 + 11, gy * .9) * .62 + vn(gx * 3.1, gy * 3.1 + 5) * .38, C = MAIN, h = hero ? k * 10.5 : MAIN.h;
        if (hero && !valley) { // the near slope: drilled rows, light on the crest and drifts of wild flowers
          const over = py - crest(px); if (over < 0) continue;
          tone += Math.cos(gx * 14) * .13 + clamp(1 - over / 26) * .22;
          const off = clamp(Math.max(256 - py, Math.min(py - 424, Math.abs(px - 195) - 62)) / 26); // away from the name
          if (r3 * .5 < off * (vn(gx * .55 + 30, gy * .8 + 4) * .6 + vn(gx * 2.3, gy * 2.3) * .4 - .47) * 1.5) C = PAL[["poppy", "cosmos", "flax"][Math.floor(vn(gx * .3 + 8, gy * .3) * 2.99)]];
        }
        if (valley) {
          const q = kv(py), yard = ((px - 748) / 108) ** 2 + ((py - 200) / 11) ** 2, road = Math.abs(px - (690 - 330 * (1 - q) + 70 * Math.sin(q * 8 + 1.2))) / q;
          const dot = (c, w, up = 0) => { g.fillStyle = css(mix(c, HAZE, fog * .6)); g.beginPath(); g.ellipse(px, py - up, w, w * .6, 0, 0, 7); g.fill(); };
          if (yard < 1 || (road < 8 && py < 200)) { dot(mix(N ? [30, 58, 50] : [104, 134, 52], N ? [78, 100, 78] : [170, 182, 92], r3 * .7 + tone * .3), .5 + k * 1.5); continue; }
          const p = parcel(px, py), near = road < 13 || yard < 1.25;
          if (p.edge < .035 || near) { // hedges, with a tree here and there
            if (r1 > (q > .4 ? .994 : .985) && !(yard < 1.9) && road > 16) { tree(g, px, py, q * (15 + r2 * 11) + 1, r3 + .1, fog); continue; }
            dot(mix(N ? [8, 28, 28] : [66, 74, 34], N ? [48, 84, 76] : [160, 146, 66], r3 * r2), .4 + h * (.2 + r2 * .25), h * .3 * r1); continue;
          }
          C = PAL[p.crop]; tone = clamp(tone + (fr(p.id * 31) - .5) * .34); if (q > .2 && p.row < .3) { if (C.rows && q > .5) continue; tone -= .3; }
        }
        const down = land && land.on(px, py);
        // tractor lines and planted rows
        if (!down) {
          const tl = hero ? Math.abs((((gx + gy * .22) % 3.4) + 3.4) % 3.4 - 1.7) : 9; if (hero && !valley && Math.abs(tl - .16) < .05 && r3 < .86) continue;
          if (!hero && !MAIN.rows && Math.abs(Math.abs((((px * .95 + py * .3) % 150) + 150) % 150 - 52) / 60 - .1) < .032 && r3 < .86) continue;
        }
        if (!hero && MAIN.rows && (!down || state.grow)) { const q = -px * sa + py * ca, m = ((q % MAIN.rows[0]) + MAIN.rows[0]) % MAIN.rows[0]; if (Math.abs(m - MAIN.rows[0] / 2) > MAIN.rows[1] * (.75 + r2 * .5)) { if (!down || state.grow > .3) continue; } }
        if (!down) { plant(g, C, px, py, h, r1, r2, r3, tone, 1, fog); continue; }
        const a = land.lay[(py | 0) * W + (px | 0)], base = a === undefined || a === 9 ? 0 : a, fh = hero ? h : 7.5;
        const fallen = (dark) => {
          const ang = base + (r1 - .5) * .5, l = fh * (1.5 + r2), dx = Math.cos(ang), dy = Math.sin(ang) * (hero ? .55 : .9), sheen = .5 + .5 * Math.cos(ang * 2 - 1.1);
          let col = mix(C.flat, C.flatHi, sheen * .55 + r3 * .4); if (!land.on(px - fh * .3, py - fh * .32)) col = mix(col, C.root, .68); if (dark) col = mix(col, mix(C.soil, C.root, .5), dark);
          g.strokeStyle = css(col, .95); g.lineWidth = Math.max(.4, fh * .115); g.beginPath(); g.moveTo(px, py); g.lineTo(px + dx * l, py + dy * l); g.stroke();
          if (!dark && C.kind !== "grain" && r2 > .93) { g.fillStyle = css(C.head, .8); g.beginPath(); g.arc(px + dx * l, py + dy * l, fh * .13, 0, 7); g.fill(); } // crushed petals
        };
        if (state === 1) { fallen(0); continue; }
        if (state === 2) {
          const ang = base + (r1 - .5) * 1.1, l = fh * (.75 + r2 * .5), ex = px + Math.cos(ang) * l, ey = py + Math.sin(ang) * l * (hero ? .5 : .8) - fh * (.18 + r3 * .4), bx = px + Math.cos(ang) * l * .25, by = py - fh * .62;
          g.strokeStyle = css(mix(C.root, BEAM, .3)); g.lineWidth = Math.max(.4, fh * .1); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(bx, by, ex, ey); g.stroke();
          g.strokeStyle = css(mix(mix(C.head, BEAM, .45), C.flatHi, r3 * .6)); g.lineWidth = Math.max(.5, fh * .16); g.beginPath(); g.moveTo((bx + ex) / 2, (by + ey) / 2); g.lineTo(ex, ey); g.stroke();
          continue;
        }
        // growing back: in patches, over the rotting straw
        const gr = clamp(state.grow * 1.45 - vn(gx * 2.6 + 3, gy * 2.6) * .32 - r2 * .13);
        if (gr < .5) fallen(clamp(gr * 1.9 + .12));
        if (gr > .06) plant(g, C, px, py, h, r1, r2, r3, tone, gr, fog);
      }
      y += st;
    }
    if (hero) for (const [y, a] of [[scene.horizon + 3, .5], [scene.horizon + 22, .2]]) { const m = g.createLinearGradient(0, y - 12, 0, y + 14); m.addColorStop(0, css(HAZE.map((q) => q * 1.7), 0)); m.addColorStop(.5, css(HAZE.map((q) => q * 1.7), a)); m.addColorStop(1, css(HAZE.map((q) => q * 1.7), 0)); g.fillStyle = m; g.fillRect(0, y - 12, W, 26); }
    const v = g.createLinearGradient(0, 0, W * .4, H); v.addColorStop(0, N ? "rgba(170,205,235,.09)" : "rgba(255,226,150,.16)"); v.addColorStop(1, `rgba(${SHADE},${N ? .4 : .2})`); g.fillStyle = v; g.fillRect(0, hero ? scene.horizon + 2 : 0, W, H);
    return c;
  }

  // a moving piece: fallen stalks on a transparent background. The dark rim is even, because the piece rotates
  function part({ box: [bx, by, bw, bh], strokes: ss }) {
    seed = 99; const [c, g] = make(bw, bh); g.translate(-bx, -by); const C = MAIN;
    for (const pass of [0, 1]) for (const s of ss) {
      const p = probe.appendChild(document.createElementNS(NS, "path")); p.setAttribute("d", s.d); const L = p.getTotalLength(), round = L < 2;
      for (let i = 0; i < (L + s.w) * s.w * (pass ? .75 : .4); i++) {
        const t = rnd() * L, q = p.getPointAtLength(t), q2 = p.getPointAtLength(Math.min(L, t + 1)), q1 = p.getPointAtLength(Math.max(0, t - 1));
        const r = Math.sqrt(rnd()) * (s.w / 2 + (pass ? 0 : 2.2)), th = rnd() * 6.283, x = q.x + Math.cos(th) * r, y = q.y + Math.sin(th) * r;
        const ang = round ? th + 1.9 : Math.atan2(q2.y - q1.y, q2.x - q1.x) + Math.sin(th) * .5 + (rnd() - .5) * .35, l = Math.min(round ? 5 + rnd() * 6 : 6 + rnd() * 8, s.w * 1.1 + 1), sheen = .5 + .5 * Math.cos(ang * 2 - 1.1);
        g.strokeStyle = css(pass ? mix(mix(C.root, C.flat, .55 + rnd() * .45), C.flatHi, sheen * .5 + rnd() * .3) : mix(C.root, [0, 0, 0], .35), pass ? .95 : .7); g.lineWidth = pass ? 1 : 2.2; g.beginPath(); g.moveTo(x - Math.cos(ang) * l / 2, y - Math.sin(ang) * l / 2); g.lineTo(x + Math.cos(ang) * l / 2, y + Math.sin(ang) * l / 2); g.stroke();
      }
    }
    return c;
  }
  // wind: streaks of noise that repeat sideways, saved as light on transparent
  function gust() {
    const w = 256, h = 128, [c, g] = make(w, h, 1), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = (fx, fy, o) => { const p = (x / w) * fx, a = vn(p + y * .024, y / h * fy + o), b = vn(p - fx + y * .024, y / h * fy + o), t = x / w; return a * (1 - t) + b * t; };
      im.data.set([255, 255, 255, clamp((n(5, 6, 3) * .65 + n(14, 15, 20) * .35 - .5) * 4.2) * Math.sin(Math.PI * y / h) ** .5 * 255], (y * w + x) * 4);
    }
    g.putImageData(im, 0, 0); return c;
  }
  // the light beam: soft cone with streaks, 120 x 200, apex at the top
  function beam() {
    const w = 120, h = 200, [c, g] = make(w, h, 1.5), im = g.createImageData(w * 1.5, h * 1.5), [r, gg, b] = BEAM;
    for (let y = 0; y < h * 1.5; y++) for (let x = 0; x < w * 1.5; x++) {
      const v = y / h / 1.5, half = 11 + v * 21, u = (x / 1.5 - w / 2) / half, a = Math.abs(u), edge = Math.max(0, 1 - a ** 3.2), core = Math.exp(-u * u * 7), st = .62 + .75 * vn(u * 5 + 20, v * 1.4);
      const al = (edge * .3 * st + core * .42) * (1 - v * .52) * Math.min(1, v * 14) + Math.exp(-u * u * 2.2) * .06 * (1 - v), hot = core * (1 - v) * .8;
      im.data.set([r + (255 - r) * hot, gg + (255 - gg) * hot, b + (255 - b) * hot, Math.min(1, al) * 255], (y * w * 1.5 + x) * 4);
    }
    g.putImageData(im, 0, 0); return c;
  }

  // in the small fields the crop is tall and sparse, so the fallen stalks are drawn as densely as the moving pieces
  const save = (c, q = quality) => c.toDataURL("image/webp", q), res = { base: save(field(0)) };
  if (hero) { res.gust = save(gust(), .35); res.beam = save(beam(), .8); }
  const top = hero ? scene.capY - 24 : 0, all = [...strokes, ...ghosts], still = ground(strokes), full = ghosts.length ? ground(all) : still;
  for (const [name, state, list, land, q] of [["pressed", 1, strokes, still, quality], ["mid", 2, all, full, .32], ["g1", { grow: .34 }, all, full, .42], ["g2", { grow: .54 }, all, full, .42], ["g3", { grow: .76 }, all, full, .42]]) {
    if (!list.length) continue;
    if (state === 1 && !hero) { res.pressed = save(part({ box: [0, 0, W, H], strokes: scene.strokes }), .6); continue; }
    // keep only the ground near the strokes: the rest is the same as the base
    const [cr, cg] = make(W, H - top), [kc, kg] = make(W, H - top); cg.drawImage(field(state, land), 0, top * scale, W * scale, (H - top) * scale, 0, 0, W, H - top); kg.translate(0, -top);
    for (const s of list) { const d = hero ? s.pts.reduce((a, p) => a + depth(p[1]), 0) / s.pts.length * sx : 1; kg.lineWidth = s.w * d * (hero ? 1.7 : 1.2) + (state === 1 ? 9 : MAIN.h * 1.4 + 6); kg.beginPath(); s.pts.forEach(([x, y], i) => (i ? kg.lineTo(x, y) : kg.moveTo(x, y))); kg.stroke(); }
    cg.setTransform(1, 0, 0, 1, 0, 0); cg.globalCompositeOperation = "destination-in"; cg.drawImage(kc, 0, 0);
    res[name] = save(cr, q);
  }
  for (const [k, p] of Object.entries(scene.parts || {})) res["p-" + k] = save(part(p), .7);
  const r1 = (v) => +v.toFixed(1), geo = (s) => ({ w: r1(s.w * sx), put: s.put, pts: s.pts.map(([x, y]) => [r1(x), r1(y), +(hero ? depth(y) : 1).toFixed(3)]) });
  return { layers: res, geo: { top, strokes: strokes.map(geo), ghosts: ghosts.map(geo) } };
}

const jobs = [["hero", HERO], ...Object.entries(TILES).map(([k, t]) => [k, { ...TILE, ...t }])].filter(([k]) => !only.length || only.includes(k)).flatMap(([name, scene]) => themes.map((theme) => [name, scene, theme]));
let total = 0;
// one browser per worker: pages of the same browser would share a single thread
await Promise.all(Array.from({ length: Math.min(8, jobs.length) }, async () => {
  const browser = await chromium.launch({ channel: "chrome" }), page = await browser.newPage();
  for (let j; (j = jobs.shift());) {
    const [name, scene, theme] = j, r = await page.evaluate(draw, { hero: name === "hero", scene, crops: CROPS, theme, scale: 1.75, quality: (name === "hero" ? .72 : .55) - (theme === "light" ? .1 : 0) }), size = [];
    for (const [k, url] of Object.entries(r.layers)) { const b = Buffer.from(url.split(",")[1], "base64"); total += b.length; writeFileSync(new URL(`${name}-${k}-${theme}.webp`, out), b); size.push(`${k} ${Math.round(b.length / 1024)}`); }
    writeFileSync(new URL(`${name}.json`, out), JSON.stringify(r.geo)); console.log(name, theme, "KB:", size.join(", "));
  }
  await browser.close();
}));
console.log("total", Math.round(total / 1024), "KB");
