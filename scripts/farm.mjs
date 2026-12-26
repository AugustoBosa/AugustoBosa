// The farm in the hero: the lights come on when the ships arrive, and the family runs out to look, frightened.
// Drawn as shapes, not as pictures, so that every window and every arm can move. People are drawn 30 units tall with the feet at 0,0.
const n1 = (v) => +v.toFixed(1);

export function farm(theme, still, { anim, pc }) {
  const N = theme === "dark", c = N
    ? { wall: "#3b5663", wall2: "#22363f", line: "#1a2c35", roof: "#1b2a38", roof2: "#2f4657", barn: "#5a2f36", barn2: "#371f29", trim: "#8fa9ac", metal: "#5b7681", off: "#0c1a22", rim: "#a9d6cf" }
    : { wall: "#f3dcb8", wall2: "#c99a72", line: "#b98d66", roof: "#6d4038", roof2: "#96594a", barn: "#b5432f", barn2: "#7d2c24", trim: "#fff1d6", metal: "#b7a08c", off: "#5b4438", rim: "#fff0c8" };
  const WARM = "#ffd27a", css = [];
  // [[time, css], ...] over the whole loop; a time may carry its own easing in the css
  const kf = (name, keys) => css.push(`${anim(name, 0)}@keyframes ${name}{0%{${keys[0][1]}}${keys.map(([t, s]) => `${pc(t)}{${s}}`).join("")}100%{${keys.at(-1)[1]}}}`);
  // a lamp that stutters before it stays on
  const lamp = (name, on, off) => kf(name, [[on, "opacity:0"], [on + .05, "opacity:.8"], [on + .14, "opacity:.15"], [on + .26, "opacity:1"], [off, "opacity:1"], [off + .12, "opacity:0"]]);
  lamp("fw1", 1.3, 47.2); lamp("fw2", 1.9, 45.6); lamp("fw3", 2.2, 46.4); lamp("fp", 2.5, 48); lamp("fb", 3.1, 46.9);
  kf("fdoor", [[2.6, "transform:scaleX(0)"], [2.85, "transform:scaleX(1)"], [44.7, "transform:scaleX(1)"], [45, "transform:scaleX(0)"]]);

  const lines = (x0, x1, y0, y1, d) => { let s = ""; for (let y = y0; y < y1; y += d) s += `M${x0} ${n1(y)}H${x1}`; return `<path d="${s}" stroke="${c.line}" stroke-width=".5" opacity=".7"/>`; };
  const win = (x, y, w, h, cls, who = "") => `<rect x="${x - 1}" y="${y - 1}" width="${w + 2}" height="${h + 2}" fill="${c.trim}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c.off}"/><g class="${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${WARM}"/><rect x="${x}" y="${y}" width="${w}" height="${h * .45}" fill="#fff0bd" opacity=".7"/><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w * 1.6}" ry="${h * 1.3}" fill="url(#lamp)"/>${who}</g><path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}" stroke="${c.trim}" stroke-width=".7"/>`;
  const watcher = `<g class="shake"><circle cx="726.5" cy="154.500" r="2.300" fill="#3a2320"/><path d="M722.500 160.500Q726.500 154.500 730.500 160.500Z" fill="#3a2320"/></g>`;
  const mill = `<path d="M664 190L668.500 144L673 190M665.200 178H671.800M666.200 166H670.800M667 156H670" stroke="${c.metal}" stroke-width="1" fill="none"/><g transform="translate(668.500 143)"><g class="blades">${[...Array(10)].map((_, i) => `<path d="M0 -2L1.500 -9.500L-1.200 -9.500Z" transform="rotate(${i * 36})" fill="${c.trim}"/>`).join("")}</g><circle r="1.300" fill="${c.metal}"/></g>`;
  const barn = `<rect x="786" y="150" width="11" height="42" fill="${c.metal}"/><path d="M786 150A5.500 6 0 0 1 797 150Z" fill="${c.trim}"/><path d="M786 158H797M786 166H797M786 174H797M786 182H797" stroke="${c.line}" stroke-width=".5"/>
<path d="M794 193V167L800 155L814 148L828 155L834 167V193Z" fill="${c.barn}"/><path d="M828 155L834 167V193H840V165L835 152L820 146L814 148Z" fill="${c.barn2}"/><path d="M791.500 168.500L798.500 154L814 146L829.500 154L836.500 168.500" fill="none" stroke="${c.trim}" stroke-width="1.700"/><path d="M800 193V170H828V193" fill="${c.barn2}" stroke="${c.trim}" stroke-width="1"/>
<g class="fb"><path d="M806 193V171H822V193Z" fill="${WARM}"/><path d="M806 193V180Q814 174 822 180V193Z" fill="#b4702c" opacity=".55"/><ellipse cx="814" cy="188" rx="30" ry="24" fill="url(#lamp)"/></g><rect x="811" y="157" width="6" height="6" fill="${c.off}" stroke="${c.trim}" stroke-width=".8"/>`;
  const house = `<path d="M768 194V160L776 154V190Z" fill="${c.wall2}"/><rect x="694" y="160" width="74" height="35" fill="${c.wall}"/><path d="M710 160L729 138L748 160Z" fill="${c.wall}"/>${lines(694, 768, 163, 195, 2.6)}${lines(718, 741, 150, 160, 2.6)}
<path d="M689 162L700 143H724L712 162Z" fill="${c.roof}"/><path d="M746 162L734 143H762L774 162Z" fill="${c.roof2}"/><path d="M706 163L729 137L752 163" fill="none" stroke="${c.trim}" stroke-width="2"/><rect x="752" y="133" width="6" height="13" fill="${c.barn2}"/><rect x="751" y="132" width="8" height="2" fill="${c.trim}"/>
${win(722, 150, 9, 10, "fw1", watcher)}${win(700, 170, 9, 11, "fw2")}${win(752, 170, 9, 11, "fw3")}
<path d="M718 194V171H732V194Z" fill="${c.off}" stroke="${c.trim}" stroke-width="1.200"/><g transform="translate(718 0)"><g class="fdoor"><rect y="171.500" width="14" height="22.500" fill="#ffe2a0"/></g></g>
<path d="M712 168H738L735 164H715Z" fill="${c.roof2}"/><path d="M713 168V195M737 168V195" stroke="${c.trim}" stroke-width="1.300"/><path d="M711 195H739V197H711Z" fill="${c.trim}"/><g class="fp"><circle cx="725" cy="169.500" r="1.300" fill="#fffbe0"/><ellipse cx="725" cy="180" rx="36" ry="30" fill="url(#lamp)"/></g>`;
  const fence = `<path d="M640 202H690M640 205H690M642 199V208M654 199V208M666 199V208M678 199V208M689 199V208" stroke="${c.trim}" stroke-width="1" opacity=".75"/>`;
  // light from the door and the windows on the grass
  const ground = `<g class="fp"><path d="M716 197L734 197L764 216L690 216Z" fill="url(#spill)"/><ellipse cx="726" cy="201" rx="64" ry="12" fill="url(#lamp)"/></g>`;

  // ---------- people ----------
  const SKIN = N ? "#e0ad8a" : "#f0bd96", DARK = "#1b1a24";
  const face = (y, hair) => `<circle cy="${y}" r="4.300" fill="${SKIN}"/>${hair}<g class="look"><circle cx="-1.600" cy="${y - .9}" r="1.250" fill="#fff"/><circle cx="1.700" cy="${y - .9}" r="1.250" fill="#fff"/><circle cx="-1.400" cy="${y - 1.300}" r=".55" fill="${DARK}"/><circle cx="1.900" cy="${y - 1.300}" r=".55" fill="${DARK}"/></g><ellipse cx=".1" cy="${y + 1.900}" rx=".95" ry="1.350" fill="#4a1a1c"/>`;
  const legs = (col, h = 11) => `<path class="leg1" d="M-1.600 -${h}L-2.200 0" stroke="${col}" stroke-width="2.900"/><path class="leg2" d="M1.600 -${h}L2.200 0" stroke="${col}" stroke-width="2.900"/>`;
  const arm = (d, col) => `<path d="${d}" stroke="${col}" stroke-width="2.300" fill="none"/>`, hand = (x, y) => `<circle cx="${x}" cy="${y}" r="1.300" fill="${SKIN}"/>`;
  const FOLK = {
    // [art, where they stand, scale, leaves the house at, reaches the place at, goes back at]
    farmer: [`${legs("#33507e")}<path d="M-4 -21H4L4.200 -10H-4.200Z" fill="#b4473a"/><path d="M-3.200 -17H3.200V-10H-3.200Z" fill="#33507e"/>${arm("M-3.500 -20L-6.500 -15L-4 -12", "#b4473a")}${face(-25.5, `<path d="M-6.500 -27.500H6.500L4 -29Q3.500 -32.500 0 -32.500T-4 -29Z" fill="#d9b25e"/>`)}<g class="torch"><path d="M0 0L-34 -80L22 -84Z" transform="translate(9 -24)" fill="url(#torch)"/>${arm("M3.500 -20L9 -23", "#b4473a")}<path d="M8.500 -21.500L10.500 -26" stroke="#d8dde0" stroke-width="2"/></g>`, [690, 211], 1, 2.9, 4.3, 43.6],
    mother: [`<path class="leg1" d="M-1.500 -5L-1.800 0" stroke="${SKIN}" stroke-width="1.900"/><path class="leg2" d="M1.500 -5L1.800 0" stroke="${SKIN}" stroke-width="1.900"/><path d="M-3.200 -20.500H3.200L5.800 -4H-5.800Z" fill="#cfe0ea"/><path d="M-4.800 -25Q-5.500 -31 0 -31T4.800 -25L5 -18.500H-5Z" fill="#6b3a28"/>${face(-25, `<path d="M-4.500 -26Q-3 -29.500 0 -28.500Q3 -29.500 4.500 -26Q4.500 -30.500 0 -30.500T-4.500 -26Z" fill="#6b3a28"/>`)}${arm("M-3 -19.500L-7 -17.500L-4.500 -23", "#cfe0ea")}${arm("M3 -19.500L7 -17.500L4.500 -23", "#cfe0ea")}${hand(-4, -23.6)}${hand(4, -23.6)}`, [714, 214], .97, 3.3, 4.9, 42.9],
    child: [`${legs("#e2b84a", 8)}<path d="M-3.600 -16H3.600L3.800 -7H-3.800Z" fill="#e2b84a"/>${face(-19.5, `<path d="M-4.500 -20Q-4.500 -25 0 -24.800T4.500 -20Q2 -23 -4.500 -20Z" fill="#6b3a28"/>`)}${arm("M-3 -15L-9 -16", "#e2b84a")}<g fill="#b98556"><circle cx="5.500" cy="-9.500" r="2"/><circle cx="5.500" cy="-13" r="1.600"/></g>${arm("M3 -15L5 -11.500", "#e2b84a")}`, [725, 214.5], .86, 3.9, 5.6, 42.4],
    teen: [`${legs("#2f3542")}<path d="M-3.800 -20.500H3.800L4 -10H-4Z" fill="#3f9a83"/>${arm("M-3.400 -19.500L-8 -23L-6 -28.500", "#3f9a83")}${hand(-5.8, -29)}${face(-25, `<path d="M-4.700 -24Q-5.500 -30.500 0 -30.300T4.700 -25Q2 -28 -4.700 -24Z" fill="#26201f"/>`)}<g class="point">${arm("M3.400 -19.500L9.500 -28", "#3f9a83")}${hand(10, -29)}</g>`, [752, 212], .96, 3.6, 5.2, 43.2],
  };
  const DOOR = [725, 196];
  const move = (id, [x, y], s, out, there, back, hops = 5) => {
    const at = (px, py, k, up = 0) => `transform:translate(${n1(px)}px,${n1(py - up)}px) scale(${+k.toFixed(3)})`, keys = [[out - .01, at(...DOOR, .72) + ";opacity:0"], [out, at(...DOOR, .72) + ";opacity:1"]];
    const run = (t0, t1, a, b, k0, k1) => { for (let i = 1; i <= hops * 2; i++) { const q = i / hops / 2; keys.push([t0 + (t1 - t0) * q, at(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, k0 + (k1 - k0) * q, i % 2 ? 2.2 : 0) + ";opacity:1"]); } };
    run(out, there, DOOR, [x, y], .72, s);
    // they jump when the ships dive over the house, and once more when the ships are gone
    for (const [t, up] of [[7.1, 5], [9.1, 6], [22, 3], [33.7, 6], [34.5, 5], [36.75, 4]]) if (t > there) keys.push([t, at(x, y, s)], [t + .13, at(x, y, s, up)], [t + .3, at(x, y, s)]);
    keys.push([back, at(x, y, s) + ";opacity:1"]); run(back, back + 1.2, [x, y], DOOR, s, .72); keys.push([back + 1.22, at(...DOOR, .72) + ";opacity:0"]);
    kf(id, keys);
  };
  let people = "";
  for (const [id, [art, at, s, ...t]] of Object.entries(FOLK).sort((a, b) => a[1][1][1] - b[1][1][1])) {
    move("f" + id, at, s, ...t);
    people += `<g class="f${id}"${still ? ` transform="translate(${at}) scale(${s})"` : ""}><ellipse rx="7" ry="1.700" fill="#000" opacity=".35"/><g class="shake" style="animation-delay:-${n1(at[0] % .3)}s" stroke-linecap="round" stroke-linejoin="round">${art}</g></g>`;
  }
  // the dog barks at the sky
  move("fdog", [668, 214], 1, 3.1, 4.1, 43.9, 4);
  people += `<g class="fdog"${still ? ` transform="translate(668 214)"` : ""}><ellipse rx="8" ry="1.500" fill="#000" opacity=".35"/><g stroke="#c98d4e" stroke-linecap="round" fill="none"><path d="M-4.500 -5V0M-2.500 -5V0M4 -5V0M5.500 -5V0" stroke-width="1.500"/><path d="M-4 -6H4.500" stroke-width="4.400"/><path d="M-5.500 -7Q-9 -9 -8 -12" stroke-width="1.400"/></g><g class="bark"><path d="M4 -7L6.500 -12" stroke="#c98d4e" stroke-width="3.400" stroke-linecap="round"/><circle cx="7" cy="-13" r="2.900" fill="#c98d4e"/><path d="M8.500 -15.500L12.500 -15L9 -13ZM8.500 -12.500L11.800 -11.600L8 -10.800Z" fill="#c98d4e"/><path d="M5 -14L3.500 -10.500L6.300 -12Z" fill="#6e4526"/><circle cx="8" cy="-14" r=".6" fill="#111"/></g></g>`;

  css.push(`.blades{animation:blades 7s linear infinite}@keyframes blades{to{transform:rotate(360deg)}}.shake{animation:shake .24s linear infinite}@keyframes shake{25%{transform:translateX(.45px)}75%{transform:translateX(-.45px)}}
.look{animation:look 5s ease-in-out infinite}@keyframes look{0%,40%{transform:translateX(-.5px)}50%,90%{transform:translateX(.6px)}}.torch{transform-origin:3.500px -20px;animation:torch 4.600s ease-in-out infinite}@keyframes torch{0%,100%{transform:rotate(-16deg)}50%{transform:rotate(20deg)}}
.point{transform-origin:3.400px -19.500px;animation:point 1.700s ease-in-out infinite}@keyframes point{50%{transform:rotate(-13deg)}}.bark{transform-origin:4px -7px;animation:bark .9s ease-in-out infinite}@keyframes bark{0%,30%,60%,100%{transform:rotate(0)}15%,45%{transform:rotate(-17deg)}}`);
  const defs = `<radialGradient id="lamp"><stop offset="0" stop-color="#ffc861" stop-opacity="${N ? .5 : .3}"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient><linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient><linearGradient id="torch" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6cf" stop-opacity=".7"/><stop offset="1" stop-color="#fff6cf" stop-opacity="0"/></linearGradient>`;
  return { css: still ? "" : css.join("\n"), defs, body: `${mill}${barn}${house}${fence}${ground}${people}` };
}

// The cow grazes above the name until the second ship comes back for it, when all the projects are done. Near the end of the loop another one walks in.
// Drawn facing left, about 50 units long, feet at 0,0.
export const COW = { x: 622, y: 280, from: 33.5, to: 35.1, ship: [591, 126] }; // when the beam holds it, and the belly of the ship
export function cow(still, { anim, pc, LOOP }) {
  const { x, y, from, to, ship } = COW, W = "#eef0e6", B = "#23262b", PINK = "#e9a3a0", BACK = 39.5, HERE = 49.6;
  const show = (name, spans) => `${anim(name, 0)}@keyframes ${name}{${spans.map(([t, on]) => `${pc(t)}{visibility:${on ? "visible" : "hidden"};animation-timing-function:step-end}`).join("")}}`;
  const at = (dx, dy, r = 0, k = 1) => `transform:translate(${x + dx}px,${y + dy}px) rotate(${r}deg) scale(${k})`;
  const path = [[0, at(0, 0)], [from, at(0, 0) + ";animation-timing-function:ease-in"], [from + .4, at(-4, -22, -13)], [from + .8, at(-12, -66, 15, .86)], [from + 1.2, at(-23, -118, -24, .56)], [to - .02, at(ship[0] - x, ship[1] - y, 50, .16)], [to, at(ship[0] - x, ship[1] - y, 50, 0) + ";animation-timing-function:step-end"], [BACK, at(262, -8)], [HERE, at(0, 0)], [LOOP, at(0, 0)]];
  const css = `${anim("cow", 0)}@keyframes cow{${path.map(([t, s]) => `${pc(t)}{${s}}`).join("")}}` + show("cgraze", [[0, 1], [from - .3, 0], [HERE, 1], [LOOP, 1]]) + show("clift", [[0, 0], [from - .3, 1], [to, 0], [LOOP, 0]]) + show("cwalk", [[0, 0], [BACK, 1], [HERE, 0], [LOOP, 0]])
    + `.tail{transform-origin:18px -25px;animation:tail 1.9s ease-in-out infinite}@keyframes tail{50%{transform:rotate(-24deg)}}.chew{transform-origin:-15px -20px;animation:chew 1.3s ease-in-out infinite}@keyframes chew{50%{transform:rotate(-5deg)}}.kick1,.kick2{transform-box:fill-box;transform-origin:50% 0;animation:kick .56s ease-in-out infinite alternate}.kick2{animation-delay:-.56s}.fast{animation-duration:.13s}@keyframes kick{0%{transform:rotate(-20deg)}100%{transform:rotate(20deg)}}`;
  const leg = (lx, cls = "", far) => `<g class="${cls}"><path d="M${lx - 1.8} -14H${lx + 1.8}L${lx + 1.3} 0H${lx - 1.3}Z" fill="${far ? "#b9beb8" : W}"/><path d="M${lx - 1.4} -2.200H${lx + 1.4}V0H${lx - 1.4}Z" fill="${B}"/></g>`;
  const legs = (a = "", b = "") => leg(-9, b, 1) + leg(12, a, 1) + leg(-13.5, a) + leg(16, b);
  const body = `<g class="tail"><path d="M18 -25Q23 -20 21 -10" stroke="${W}" stroke-width="1.500" fill="none"/><path d="M20 -11L22.200 -11L21.500 -5.500Z" fill="${B}"/></g><path d="M9 -13Q12 -8 15 -13Z" fill="${PINK}"/><path d="M-16 -26Q-8 -28.500 0 -27T17 -27.500Q20.500 -26 19.500 -19T15 -11.500Q0 -9 -13 -12Q-18.500 -15 -16 -26Z" fill="${W}"/><path d="M-9 -27.500Q-1 -28.300 2 -26.800Q3 -20 -3 -18.500T-11 -22ZM8 -27.700Q18 -28.500 19.500 -23Q17 -18 12 -20T8 -27.700ZM-3 -11.200Q0 -16 6 -14.500L8 -10.800Z" fill="${B}"/><path d="M-13 -12Q0 -9 15 -11.500L17 -15Q2 -12 -15.500 -15Z" fill="#0d2a2c" opacity=".22"/>`;
  // the head around its own middle, looking left
  const head = (wide) => `<path d="M2 -4.500L6.500 -6.500L5 -2.500Z" fill="${B}"/><path d="M-1.500 -4.500Q-2.500 -8 .5 -8.500M2.200 -4.700Q3 -8 5 -8" stroke="#d8c79a" stroke-width="1.200" fill="none"/><path d="M4 -4.500Q0 -6 -3 -3.500L-7 1Q-7 4.500 -3.500 4.500Q3 4 5 0Z" fill="${W}"/><path d="M4 -4.500Q1 -5.500 -1 -4.500Q0 0 4.500 1Z" fill="${B}"/><ellipse cx="-5.800" cy="2.200" rx="2.700" ry="2.500" fill="${PINK}"/><circle cx="-6.800" cy="1.500" r=".5" fill="#7a3f42"/>${wide ? `<circle cx="-1.900" cy="-1.600" r="1.900" fill="#fff"/><circle cx="-2.300" cy="-1.600" r=".8" fill="#111"/><ellipse cx="-5" cy="4.600" rx="1.400" ry="1.100" fill="#4a1a1c"/>` : `<circle cx="-2" cy="-1.300" r=".85" fill="#111"/>`}`;
  const neck = (d) => `<path d="${d}" stroke="${W}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
  const up = (wide) => `${neck("M-13 -21L-20 -27")}<g transform="translate(-24 -30)">${head(wide)}</g>`, down = `<g class="chew">${neck("M-13 -20L-21 -11")}<g transform="translate(-24 -6.500) rotate(-38)">${head()}</g></g>`;
  const shadow = `<ellipse cx="4" cy="0" rx="25" ry="3.200" fill="#02100e" opacity=".45"/>`, grass = `<path d="M-33 1L-31 -4L-29.500 1L-27.500 -5L-26 1L-24 -3.500L-22.500 1M-15 1L-14 -3L-12 1M10 1L11.500 -3.500L13 1L15.500 -3L17 1" stroke="#3f8f7a" stroke-width="1.100" fill="none"/>`;
  const graze = `${shadow}${legs()}${body}${down}${grass}`;
  if (still) return { css: "", body: `<g transform="translate(${x} ${y})">${graze}</g>` };
  return { css, body: `<g class="cow"><g class="cgraze">${graze}</g><g class="clift">${legs("kick1 fast", "kick2 fast")}${body}${up(true)}</g><g class="cwalk">${shadow}${legs("kick1", "kick2")}${body}${up()}</g></g>` };
}
