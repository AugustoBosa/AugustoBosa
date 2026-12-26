// Puts the hero and the ten fields in ONE animated SVG, one below the other. The README shows a piece of it in each
// <img> through a <view> (field-dark.svg#boids). Browsers load the file once, so all pieces share the same clock:
// that is what lets the saucer leave one picture and show up in the next.
// No JS inside, only CSS keyframes. Every picture has the same 7:4 shape, because an <img> takes its shape from the root.
import { readFileSync } from "node:fs";
import { COW, cow, farm } from "./farm.mjs";
import { CROPS, HERO, SAUCER, TILE, TILES } from "./scenes.mjs";

const art = (f) => new URL(`../art/${f}`, import.meta.url);
const uri = (f) => "data:image/webp;base64," + readFileSync(art(f)).toString("base64");
const n1 = (v) => +v.toFixed(1), line = (pts) => "M" + pts.map(([x, y]) => `${x} ${y}`).join("L");
const len = (p) => p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

// ---------- the clock, in seconds ----------
export const LOOP = 50;
const VISIT = 4.4;                    // how long a ship stays over a field
const HERO_LEAVE = [8, 9.8];          // two ships: one writes the first name and takes the left column, the other the rest
const visitStart = (i) => HERO_LEAVE[i % 2] + (i >> 1) * VISIT;
// crews: [first stroke, one past the last, start, end], one line per ship. The last project is done at 31. Then the second ship comes back for the cow, and when it is gone the crop covers the name.
const HERO_T = { crews: [[0, 12, 2.4, 6.7], [12, 18, 3.4, 8.2]], grow: [37, 39.5, 42, 44.5, 47] };
const TILE_T = { crews: [[0, 99, .8, 3.6]], act: 5.3, grow: [27.6, 31, 35, 39, 43] };
const PACE = 2 / 3;                   // the moves in scenes.mjs fill 33 s; here they have 22
const COOL = 1.4;                     // how long the pressed stalks glow
const pc = (t) => +(t / LOOP * 100).toFixed(3) + "%";

export const THEME = {
  dark: { beam: "#78ffd6", core: "#e6fff6", dodge: "#4fc7a6", hot: ".25 .4 .1 0 -.16 .5 .85 .25 0 -.06 .4 .7 .25 0 -.08", gust: .6, shade: "#02100e" },
  light: { beam: "#fff0be", core: "#ffffff", dodge: "#ffd98a", hot: ".6 .6 .2 0 .05 .5 .6 .2 0 .02 .3 .4 .3 0 .02", gust: .5, shade: "#4a2406" },
};

// Every animation lasts LOOP and waits `start` seconds. Before that it shows its first frame: an untouched field.
const anim = (cls, start) => `.${cls}{animation:${cls} ${LOOP}s linear ${n1(start)}s infinite both}`;
// on/off in time, with optional fades: [[t, opacity], ...]
// gone: also leaves the page while off. Hidden layers with masks cost more than all the visible ones together.
// Never use it on a group with animated children: they would start over.
const fade = (cls, start, keys, gone) => `${anim(cls, start)}@keyframes ${cls}{${keys.map(([t, o]) => `${pc(t)}{opacity:${o};visibility:${o ? "visible" : "hidden"}${gone ? `;display:${o ? "inline" : "none"}` : ""}}`).join("")}}`;

// ---------- pressing the crop ----------
// Gives each stroke its writing window and tells where the beam is at each moment.
function schedule(strokes, from, to, hop) {
  const L = strokes.map((s) => Math.max(20, len(s.pts))), jump = hop * (to - from) / Math.max(1, strokes.length - 1), k = ((to - from) - jump * (strokes.length - 1)) / L.reduce((a, b) => a + b, 0);
  let t = from; const track = [];
  const win = strokes.map((s, i) => { const a = t, b = t + L[i] * k, m = Math.max(1, Math.round(L[i] / 22)); for (let j = 0; j <= m; j++) { const q = s.pts[Math.round((s.pts.length - 1) * j / m)]; track.push([a + (b - a) * j / m, q[0], q[1]]); } t = b + jump; return [a, b]; });
  return { win, track };
}
// The stages of a stroke: standing -> falling in the light -> flat and glowing -> cooled down. One mask per stage.
// Strokes of similar width become a single line, hops included: the pictures under the masks are empty between strokes,
// and a few animations per field are much cheaper than three per stroke. The glow is four trails of growing length.
function press(id, start, strokes, win, width, splits) {
  const runs = [];
  strokes.forEach((k, i) => { const W = width(k), r = runs.at(-1); if (r && !splits.includes(i) && Math.max(W, r.W) / Math.min(W, r.min) < 1.6) { r.i.push(i); r.W = Math.max(r.W, W); r.min = Math.min(r.min, W); } else runs.push({ i: [i], W, min: W }); });
  let css = "", mid = "", flat = "", glow = "";
  runs.forEach((run, n) => {
    const pts = run.i.flatMap((i) => strokes[i].pts), total = len(pts) || 1, marks = []; let c = 0;
    for (const i of run.i) { marks.push([win[i][0], c / total]); c += len(strokes[i].pts); marks.push([win[i][1], c / total]); const nx = strokes[i + 1]; if (nx && run.i.includes(i + 1)) c += len([strokes[i].pts.at(-1), nx.pts[0]]); }
    const [t0] = marks[0], t1 = marks.at(-1)[0], cls = `${id}${n}`, d = line(pts), W = n1(run.W);
    // head(t): how much of the line is done
    const reveal = (name, lag) => `${anim(name, start)}@keyframes ${name}{0%,${pc(t0 + lag)}{opacity:0;stroke-dashoffset:1.02}${pc(t0 + lag + .01)}{opacity:1;stroke-dashoffset:1.02}${marks.slice(1).map(([t, h]) => `${pc(t + lag)}{opacity:1;stroke-dashoffset:${+(1 - h).toFixed(4)}}`).join("")}100%{opacity:1;stroke-dashoffset:0}}`;
    css += reveal(`${cls}m`, -.06) + reveal(`${cls}f`, .22);
    const p = (name, extra = "") => `<path class="${name}" d="${d}" pathLength="1" stroke-width="${W}"${extra}/>`;
    mid += p(`${cls}m`); flat += p(`${cls}f`);
    for (const j of [1, 2, 3, 4]) { // a window of light that slides along the line and off its end
      const q = +Math.min(1, (j / 4) * COOL / (t1 - t0)).toFixed(3), name = `${cls}g${j}`, off = (h) => +(q - h).toFixed(4);
      css += `${anim(name, start)}@keyframes ${name}{0%,${pc(t0)}{opacity:0;stroke-dashoffset:${off(0)}}${pc(t0 + .01)}{opacity:.36;stroke-dashoffset:${off(0)}}${marks.slice(1).map(([t, h]) => `${pc(t)}{opacity:.36;stroke-dashoffset:${off(h)}}`).join("")}${pc(t1 + j / 4 * COOL)},100%{opacity:0;stroke-dashoffset:${off(1 + q)}}}`;
      glow += p(name, ` style="stroke-dasharray:${q} 3"`);
    }
  });
  return { css, mid, flat, glow };
}

// ---------- the ship ----------
// It glides with inertia; the beam swings from it to the point being pressed.
// visits: [{ start, at: [x, y] of the picture on the sheet, track, home, enter, leave }]. One ship makes them all.
function flight(id, visits, { scale, beamH }) {
  const fly = [], aim = [], spot = [], on = [[0, 0]], S = ([x, y], r = 0, k = scale) => `translate(${n1(x)}px,${n1(y)}px) rotate(${n1(r)}deg) scale(${k})`;
  for (const { start, at: [ox, oy], track, home, enter, leave } of visits) {
    const at = (t) => { let i = track.findIndex((q) => q[0] >= t); if (i < 0) i = track.length - 1; if (!i) return track[0].slice(1); const [a, b] = [track[i - 1], track[i]], k = b[0] === a[0] ? 1 : Math.min(1, (t - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
    const t0 = track[0][0], t1 = track.at(-1)[0], P = (p, r, k) => S([p[0] + ox, p[1] + oy], r, k);
    const soft = (t) => { let x = 0, y = 0, w = 0; for (let j = -8; j <= 8; j++) { const g = Math.exp(-((j / 4.5) ** 2)), q = at(Math.max(t0, Math.min(t1, t + j / 8 * .8))); x += q[0] * g; y += q[1] * g; w += g; } return home(x / w, y / w); };
    const f = [], a = [], sp = [];
    for (const [t, gx, gy] of track) {
      if (f.length && t - f.at(-1)[0] < .02) continue;
      const s = soft(t), v = soft(t + .12)[0] - soft(t - .12)[0];
      f.push([t, P(s, Math.max(-9, Math.min(9, v * .5)))]);
      a.push([t, `scaleY(${+((gy - s[1]) / scale / beamH).toFixed(3)}) skewX(${n1(Math.atan((gx - s[0]) / scale / beamH) * 57.2958)}deg)`]);
      sp.push([t, `translate(${n1(gx + ox)}px,${n1(gy + oy)}px)`]);
    }
    // step-end: jump to the next picture, do not travel across the sheet
    const jump = "animation-timing-function:step-end", push = (to, list) => to.push(...list.map(([t, tr, extra], i) => [t + start, tr, i === list.length - 1 ? jump : extra]));
    push(fly, [...enter(P), ...f, ...leave(P, soft(t1))]); // the beam is already aimed when it lights up, and stays aimed while it fades out
    push(aim, [[t0 - .45, a[0][1]], ...a]); push(spot, [[t0 - .45, sp[0][1]], ...sp]);
    on.push([start + t0 - .4, 0], [start + t0 - .1, 1], [start + t1 + .25, 1], [start + t1 + .6, 0]);
  }
  const away = "translate(-900px,-900px)", kf = (name, fr, first, hold = .7) => `${anim(id + name, 0)}@keyframes ${id}${name}{${fr[0][0] ? `0%{transform:${first};animation-timing-function:step-end}` : ""}${fr.map(([t, tr, extra], i) => `${pc(t + (i && fr[i - 1][0] >= t ? .001 : 0))}{transform:${tr}${extra ? ";" + extra : ""}}`).join("")}${pc(fr.at(-1)[0] + hold)},100%{transform:${first}}}`;
  return kf("fly", fly, away, .02) + kf("aim", aim, aim[0][1]) + kf("spot", spot, away) + `.${id}fly,.${id}spot{transform:${away}}` + fade(`${id}on`, 0, [...on, [LOOP, 0]]);
}
const shipArt = (kind) => { const { w, h } = SAUCER[kind]; return `<ellipse cy="${n1(h * .12)}" rx="${n1(w * .62)}" ry="${n1(h * .5)}" fill="url(#halo)"/><g class="bob"><svg x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><use class="spin-${kind}" href="#saucer-${kind}"/></svg></g>`; };
// where the beam lands: shadow of the ship, pool of light, whirl of stalks, chaff thrown out
function spotArt(c, r, flat) {
  const arm = "M" + [...Array(9)].map((_, i) => { const a = i * .36, q = r * (.2 + i * .11); return `${n1(Math.cos(a) * q)} ${n1(Math.sin(a) * q)}`; }).join("L");
  return `<ellipse rx="${n1(r * 3.4)}" ry="${n1(r * 3.4 * flat)}" fill="url(#dim)"/><ellipse rx="${n1(r * 2.5)}" ry="${n1(r * 2.5 * flat)}" fill="url(#pool)" style="mix-blend-mode:color-dodge"/>
<g transform="scale(1 ${flat})" fill="none" stroke="${c.core}" stroke-linecap="round"><g class="whirl">${[0, 72, 144, 216, 288].map((a) => `<path d="${arm}" transform="rotate(${a})" stroke-width="1.7" stroke-opacity=".62"/>`).join("")}</g><circle class="ring" r="${r}" stroke-width="1.3"/><circle class="ring" style="animation-delay:-.55s" r="${r}" stroke-width="1.3"/></g>
${[...Array(12)].map((_, i) => { const a = i * 2.4; return `<path class="chaff" style="--x:${n1(Math.cos(a) * r * (1.3 + i % 3 * .5))}px;--y:${n1(Math.sin(a) * r * flat * 1.6 - 5)}px;--h:${-14 - i % 4 * 7}px;animation-delay:-${n1(i * .23 % 1.1)}s" d="M-2.5 1L2.5 -1" stroke="#fff3c4" stroke-width="1.3" stroke-linecap="round"/>`; }).join("")}`;
}
const shipSvg = (id, kind, c, r, flat, y) => `<g class="${id}spot"><g class="${id}on">${spotArt(c, r, flat)}</g></g><g class="${id}fly"><g transform="translate(0 ${y})"><g class="${id}aim"><g class="${id}on"><use class="flick" href="#beam"/></g></g></g>${shipArt(kind)}</g>`;

const shared = (c, theme) => `<radialGradient id="pool"><stop offset="0" stop-color="${c.dodge}"/><stop offset=".32" stop-color="${c.dodge}" stop-opacity=".6"/><stop offset="1" stop-color="${c.dodge}" stop-opacity="0"/></radialGradient>
<radialGradient id="dim"><stop offset="0" stop-color="${c.shade}" stop-opacity=".42"/><stop offset="1" stop-color="${c.shade}" stop-opacity="0"/></radialGradient><radialGradient id="halo"><stop offset="0" stop-color="${c.beam}" stop-opacity=".5"/><stop offset="1" stop-color="${c.beam}" stop-opacity="0"/></radialGradient>
<radialGradient id="wave"><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset=".86" stop-color="${c.beam}" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
${Object.entries(SAUCER).map(([k, s]) => `<image id="saucer-${k}" href="${uri(`saucer-${k}-${theme}.webp`)}" width="${s.w * s.frames}" height="${s.h}"/>`).join("")}
<image id="beam" href="${uri(`hero-beam-${theme}.webp`)}" x="-60" width="120" height="200" preserveAspectRatio="none"/><image id="gust" href="${uri(`hero-gust-${theme}.webp`)}" width="840" height="370" preserveAspectRatio="none"/><image id="gust2" href="${uri(`hero-gust-${theme}.webp`)}" width="560" height="260" preserveAspectRatio="none"/>`;
const sharedCss = Object.entries(SAUCER).map(([k, s]) => `.spin-${k}{animation:spin-${k} .8s steps(${s.frames}) infinite}@keyframes spin-${k}{to{transform:translateX(-${s.w * s.frames}px)}}`).join("") + `
.bob{animation:bob 2.6s ease-in-out infinite}@keyframes bob{50%{transform:translateY(-3px) rotate(1.4deg)}}.flick{animation:flick .37s linear infinite}@keyframes flick{40%{opacity:.86}70%{opacity:.97}}
.whirl{animation:whirl .75s linear infinite}@keyframes whirl{to{transform:rotate(-360deg)}}.ring{animation:ring 1.1s ease-out infinite}@keyframes ring{0%{transform:scale(.25);opacity:.9}100%{transform:scale(1.7);opacity:0}}
.chaff{animation:chaff 1.1s ease-out infinite}@keyframes chaff{0%{transform:translate(0,0);opacity:0}12%{opacity:1}55%{transform:translate(calc(var(--x)*.7),var(--h)) rotate(200deg);opacity:.9}100%{transform:translate(var(--x),var(--y)) rotate(380deg);opacity:0}}
.wind{animation:wind 19s linear infinite}@keyframes wind{to{transform:translateX(840px)}}.wind2{animation:wind2 13s linear infinite}@keyframes wind2{to{transform:translateX(560px)}}
.tw{animation:tw 3.4s ease-in-out infinite}@keyframes tw{50%{opacity:.1}}.ink{fill:none;stroke:#fff;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1.2}`;

// The layers of a field, bottom to top: grown crop, three heights of regrowth, fallen stalks, moving pieces.
// Regrowth is a chain of cross-fades from one height to the next, so the plants get taller until they close the drawing.
function field({ id, name, start, theme, still, w, h, top, T, width, pieces, liveCss, cut }) {
  const c = THEME[theme], geo = JSON.parse(readFileSync(art(`${name}.json`), "utf8")), all = [...geo.strokes, ...geo.ghosts], plans = T.crews.map(([a, b, from, to]) => schedule(all.slice(a, b), from, to, .2)), win = plans.flatMap((q) => q.win), tracks = plans.map((q) => q.track), P = press(id, start, all, win, width, T.crews.map((q) => q[0]));
  const from = T.crews[0][2];
  const pic = (n) => `<image href="${uri(`${name}-${n}-${theme}.webp`)}" y="${top}" width="${w}" height="${h - top}"/>`, box = `maskUnits="userSpaceOnUse" x="0" y="${top}" width="${w}" height="${h - top}"`;
  const done = Math.max(...win.map((q) => q[1])) + COOL + .15, [g0, g1, g2, g3, g4] = T.grow, pressed = geo.strokes.length ? pic("pressed") : "";
  const base = `<image href="${uri(`${name}-base-${theme}.webp`)}" width="${w}" height="${h}"/>`;
  const defs = `<g id="${id}flat">${pressed}${pieces((p) => p.rest)}</g>`;
  if (still) return { tracks, defs, css: "", body: `${base}<use href="#${id}flat"/>` };
  const css = P.css + liveCss
    + fade(`${id}eng`, start, [[0, 0], [from - .2, 0], [from - .19, 1], [done, 1], [done + .01, 0], [LOOP, 0]], true)
    + fade(`${id}flatten`, start, [[0, 0], [done - .02, 0], [done - .01, 1], [g0, 1], [g1, 0], [LOOP, 0]])
    + fade(`${id}g1`, start, [[0, 0], [g0 - .01, 0], [g0, 1], [g1, 1], [g2, 0], [LOOP, 0]], true)
    + fade(`${id}g2`, start, [[0, 0], [g1 - .01, 0], [g1, 1], [g2, 1], [g3, 0], [LOOP, 0]], true)
    + fade(`${id}g3`, start, [[0, 0], [g2 - .01, 0], [g2, 1], [g3, 1], [g4, 0], [LOOP, 0]], true);
  const mask = (n, paths) => `<mask id="${id}${n}" ${box}><g class="ink">${paths}</g></mask>`;
  return {
    tracks, css,
    defs: defs + mask("M", P.mid) + mask("F", P.flat) + mask("G", P.glow) + `<filter id="${id}hot" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix values="${c.hot} 1.2 1.2 .4 0 ${cut ?? -1}"/></filter>`,
    body: `${base}<g class="${id}g3">${pic("g3")}</g><g class="${id}g2">${pic("g2")}</g><g class="${id}g1">${pic("g1")}</g>
<g class="${id}eng"><g mask="url(#${id}M)">${pic("mid")}</g><g mask="url(#${id}F)"><use href="#${id}flat"/></g><g mask="url(#${id}G)"><use href="#${id}flat" filter="url(#${id}hot)"/></g></g>
<g class="${id}flatten">${pressed}${pieces((p) => p.live)}</g>`,
  };
}

const HERO_STARS = [[60, 18], [226, 40], [318, 22], [402, 54], [470, 14], [548, 38], [618, 20], [770, 50], [806, 16]], STAR = [702, 34], FLASH = [418, 44], GONE = 36.7;
function hero(theme, still) {
  const c = THEME[theme], { w, h, horizon } = HERO, geo = JSON.parse(readFileSync(art("hero.json"), "utf8")), BH = 200, k = .84, id = "h";
  const f = field({ id, name: "hero", start: 0, theme, still, w, h, top: geo.top, T: HERO_T, pieces: () => "", liveCss: "", width: (q) => q.w * q.pts.reduce((a, p) => a + p[2], 0) / q.pts.length * 1.72 });
  const stars = theme === "dark" ? HERO_STARS.map(([x, y], i) => `<circle class="tw" style="animation-delay:-${n1(i * .7)}s" cx="${x}" cy="${y}" r="1.3" fill="#eaf4ff"/>`).join("") : "";
  const yard = farm(theme, still, { anim, pc }), beast = cow(still, { anim, pc, LOOP });
  const wind = `<g clip-path="url(#land)" style="mix-blend-mode:overlay" opacity="${c.gust}"><g class="wind"><use href="#gust" y="126"/><use href="#gust" x="-840" y="126"/></g></g>`;
  const defs = f.defs + yard.defs + `<clipPath id="land"><path d="M0 ${horizon + 3}H${w}V${h}H0Z"/></clipPath>`;
  if (still) return { defs, css: "", body: f.body + stars + wind + yard.body + beast.body };
  const e = "animation-timing-function:cubic-bezier(.45,0,.2,1)";
  const go = "animation-timing-function:cubic-bezier(.6,0,.9,.6)";
  const home = (x, y) => [w / 2 + (x - w / 2) * .84, 122 + (y - 340) * .1];
  // the second ship comes back from the last field, takes the cow and is gone in a flash
  const theft = {
    start: 0, at: [0, 0], track: [[COW.from - .3, COW.x, COW.y], [COW.to + .1, COW.x, COW.y]], home,
    enter: (S) => [[31.9, S([625, h + 110], 10, 1.25), "animation-timing-function:cubic-bezier(.1,.6,.3,1)"]],
    leave: (S, p) => [[COW.to + .5, S([p[0] + 10, p[1] + 7], 8), "animation-timing-function:ease-in"], [GONE - .5, S([545, 92], -18, .55)], [GONE, S(FLASH, -24, .03)]],
  };
  const css = f.css + yard.css + beast.css + ["h", "n"].map((ship, i) => flight(ship, [{
    start: 0, at: [0, 0], track: f.tracks[i], home,
    enter: (S) => (i ? [[.6, S(STAR, 0, .02), e], [1.6, S([600, 66], 12, .16), e], [2.5, S([770, 96], -12, .5), e]] : [[0, S(STAR, 0, .02)], [.3, S(STAR, 0, .03), e], [1, S([560, 84], -14, .16), e], [1.65, S([330, 100], 12, .5), e]]),
    // each one leaves towards its column
    leave: (S, p) => [[HERO_LEAVE[i] - 1.1, S([p[0], p[1] - 8], i ? 5 : -5), go], [HERO_LEAVE[i], S([i ? 625 : 215, h + 110], i ? 12 : -12, 1.25)]],
  }, ...(i ? [theft] : [])], { scale: k, beamH: BH })).join("") + `${anim("flash", 0)}@keyframes flash{0%,${pc(GONE - .12)}{opacity:0;transform:scale(0) rotate(0)}${pc(GONE + .06)}{opacity:1;transform:scale(1) rotate(20deg);animation-timing-function:ease-out}${pc(GONE + .3)}{opacity:1;transform:scale(.5) rotate(38deg)}${pc(GONE + 1.3)},100%{opacity:0;transform:scale(0) rotate(80deg)}}${anim("star", 0)}@keyframes star{0%{opacity:.75;transform:scale(1)}${pc(.25)}{opacity:1;transform:scale(3.6)}${pc(.8)},${pc(LOOP - 5)}{opacity:0;transform:scale(1)}${pc(LOOP - 3)},100%{opacity:.75;transform:scale(1)}}
${anim("wave", 0)}@keyframes wave{0%,${pc(8.2)}{transform:scale(0);opacity:1;animation-timing-function:cubic-bezier(.2,.5,.5,1)}${pc(10.2)}{transform:scale(1);opacity:0}100%{transform:scale(1);opacity:0}}`;
  return { defs, css, body: `${f.body}${stars}${wind}${yard.body}${beast.body}<g clip-path="url(#land)" style="mix-blend-mode:overlay"><g transform="translate(420 350)"><ellipse class="wave" rx="640" ry="300" fill="url(#wave)"/></g></g>
<g transform="translate(${FLASH})"><g class="flash"><circle r="46" fill="url(#halo)"/><path d="M0 -44L2.600 -2.600L44 0L2.600 2.600L0 44L-2.600 2.600L-44 0L-2.600 -2.600Z" fill="#fff"/><path d="M0 -20L2 -2L20 0L2 2L0 20L-2 2L-20 0L-2 -2Z" transform="rotate(45)" fill="${c.core}"/><circle r="5" fill="#fff"/></g></g>
<g transform="translate(${STAR})"><path class="star" d="M0 -3.4L.6 -.6L3.4 0L.6 .6L0 3.4L-.6 .6L-3.4 0L-.6 -.6Z" fill="#fff"/></g>${["h", "n"].map((q) => shipSvg(q, "hero", c, 25, .44, 12)).join("")}` };
}

// Moves of a piece. The keys of one move are repeated n times between the engraving and the regrowth.
function moves(id, start, L, geo) {
  let css = ""; const seen = new Map();
  const out = L.put.map((q, i) => {
    const part = L.parts[q.p], [x, y, r = 0, sx = 1, sy = 1] = q.at, use = `<use href="#${id}-${q.p}"/>`, base = `translate(${x} ${y})${r ? ` rotate(${r})` : ""}${sx !== 1 || sy !== 1 ? ` scale(${sx} ${sy})` : ""}`;
    const restT = q.rest ? `translate(${x} ${y}) rotate(${q.rest[0]}) translate(${q.rest[1]} 0)` : base, rest = q.ghost === false ? "" : `<g transform="${restT}">${use}</g>`;
    let m = q.move || q.follow;
    if (q.follow) { // up from the paper, back to the start, then along the line
      const pts = geo.strokes[q.follow.stroke].pts, L0 = len(pts), end = pts.at(-1), key = (p, up = 0, z = 1) => `translate(${n1(p[0] - end[0])}px,${n1(p[1] - end[1] - up)}px) scale(${z})`; let d = 0;
      m = { ...m, k: [[0, key(end), "ease-in-out"], [.08, key(end, 14, 1.12), "ease-in-out"], [.24, key(pts[0], 14, 1.12), "ease-in-out"], [.3, key(pts[0])]] };
      for (let j = 3; j < pts.length; j += 3) { d = len(pts.slice(0, j + 1)); m.k.push([.3 + .6 * d / L0, key(pts[j])]); }
      m.k.push([.905, key(end)], [1, key(end)]);
    }
    if (!m) return { part, rest, live: rest };
    const n = Math.max(1, Math.round(m.n * PACE)); m = { ...m, n, t: m.t * m.n * PACE / n };
    const sig = JSON.stringify(m); let cls = seen.get(sig);
    if (!cls) {
      seen.set(sig, cls = `${id}v${i}`); const fr = [], t0 = TILE_T.act + (m.lag || 0), one = ([, tr, e, o]) => `{transform:${tr}${o === undefined ? "" : `;opacity:${o}`}${e && e !== "linear" ? `;animation-timing-function:${e}` : ""}}`;
      for (let n = 0; n < m.n; n++) for (const k of m.k) { if (n && k[0] === 0 && k[1] === m.k.at(-1)[1]) fr.pop(); fr.push([t0 + (n + k[0]) * m.t + (n && k[0] === 0 ? .005 : 0), one(k)]); }
      css += `${anim(cls, start)}@keyframes ${cls}{0%${one(m.k[0])}${fr.map(([t, s]) => pc(t) + s).join("")}100%${one(m.k.at(-1)).replace(/;animation-timing[^}]*/, "")}}`;
    }
    return { part, rest, live: `<g transform="${q.rest ? `translate(${x} ${y})` : base}"><g class="${cls}">${use}</g></g>` };
  });
  return { css, out };
}

function tile(name, i, theme, still) {
  const c = THEME[theme], { w, h } = TILE, L = TILES[name], id = "abcdefgijk"[i], start = visitStart(i), geo = JSON.parse(readFileSync(art(`${name}.json`), "utf8")), left = i % 2 === 0, last = i > 7;
  const mv = moves(id, start, L, geo);
  const f = field({ id, name, start, theme, still, w, h, top: 0, T: TILE_T, pieces: (get) => mv.out.map(get).join(""), liveCss: mv.css, width: (q) => q.w * 1.25 + 8, cut: CROPS[L.crop].cut });
  const defs = Object.entries(L.parts).map(([n, p]) => `<image id="${id}-${n}" href="${uri(`${name}-p-${n}-${theme}.webp`)}" x="${p.box[0]}" y="${p.box[1]}" width="${p.box[2]}" height="${p.box[3]}"/>`).join("") + f.defs;
  const wind = `<g style="mix-blend-mode:overlay" opacity="${c.gust * .85}"><g class="wind2" style="animation-delay:-${i * 3.7 % 13}s"><use href="#gust2" y="-10"/><use href="#gust2" x="-560" y="-10"/></g></g>`;
  if (still) return { defs, css: "", body: f.body + wind };
  const quick = "animation-timing-function:cubic-bezier(.1,.6,.4,1)", go = "animation-timing-function:cubic-bezier(.6,0,.9,.6)";
  const visit = {
    start, track: f.tracks[0], home: (x, y) => [w / 2 + (x - w / 2) * .78, 36 + (y - 30) * .24],
    // each ship works down its own column
    enter: (S) => [[0, S([w / 2, -70], left ? -10 : 10), quick]],
    leave: (S, p) => [[VISIT - .75, S([p[0], p[1] - 5], 0), go], [VISIT, last ? S(left ? [-90, -80] : [w / 2, -80], left ? 20 : 0) : S([w / 2, h + 60], left ? 10 : -10)]],
  };
  return { defs, css: f.css, visit, body: f.body + wind };
}

const GAP = 200; // room for the ship to leave a picture without showing up in the next
export const NAMES = ["hero", ...Object.keys(TILES)];
export function sheet(theme, { still = false } = {}) {
  const c = THEME[theme], { w, h } = HERO, cells = [hero(theme, still), ...Object.keys(TILES).map((n, i) => tile(n, i, theme, still))];
  const place = (i) => (i ? [0, h + GAP + (i - 1) * (TILE.h + GAP), TILE.w, TILE.h] : [0, 0, w, h]), stop = "*{animation:none!important}";
  const ships = ["t", "r"], visits = (col) => cells.flatMap((q, i) => (q.visit && (i - 1) % 2 === col ? [{ ...q.visit, at: place(i) }] : [])), ship = still ? "" : ships.map((q) => shipSvg(q, "tile", c, 16, .62, 8)).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>Augusto Bosa</title>
<style>${still ? stop : sharedCss + cells.map((q) => q.css).join("\n") + ships.map((q, i) => flight(q, visits(i), { scale: .86, beamH: 200 })).join("")}</style>${NAMES.map((n, i) => `<view id="${n}" viewBox="${place(i).join(" ")}"/>`).join("")}
<defs>${shared(c, theme)}${cells.map((q) => q.defs).join("\n")}</defs>
${cells.map((q, i) => { const [x, y, a, b] = place(i); return `<svg x="${x}" y="${y}" width="${a}" height="${b}" viewBox="0 0 ${a} ${b}">${q.body}</svg>`; }).join("\n")}${ship}</svg>\n`;
}
