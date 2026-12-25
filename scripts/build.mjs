// Builds assets/*.svg (dark + light) and README.md / README.pt-BR.md from projects.json + the GitHub API.
// Run: GITHUB_TOKEN=... node scripts/build.mjs   (no dependencies; Node 20+)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const root = new URL("..", import.meta.url);
const cfg = JSON.parse(readFileSync(new URL("projects.json", root), "utf8"));
const font = (f) => readFileSync(new URL(`fonts/${f}.woff2`, root)).toString("base64");
const FONT_CSS = `<style>@font-face{font-family:Anybody;font-weight:850;font-stretch:125%;src:url(data:font/woff2;base64,${font("anybody")}) format("woff2")}@font-face{font-family:"Barlow Condensed";font-weight:600;src:url(data:font/woff2;base64,${font("barlow-condensed")}) format("woff2")}</style>`;
const D = `font-family="Anybody" font-weight="850" style="font-stretch:125%"`;
const L = `font-family="'Barlow Condensed'" font-weight="600"`;

// ---------- data ----------
async function github() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) { console.warn("no GITHUB_TOKEN: activity ruler will be empty, order from projects.json"); return null; }
  const query = `query($login:String!){user(login:$login){
    contributionsCollection{contributionCalendar{weeks{contributionDays{contributionCount}}}}
    repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER){nodes{name homepageUrl pushedAt}}}}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST", headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: cfg.owner } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error("GitHub API: " + JSON.stringify(json.errors || json));
  return json.data.user;
}
const user = await github();
const repoInfo = new Map((user?.repositories.nodes || []).map((r) => [r.name, r]));
const projects = cfg.projects.map((p) => ({
  ...p,
  demo: repoInfo.get(p.repo)?.homepageUrl || `https://${cfg.owner.toLowerCase()}.github.io/${p.repo}/`,
  pushedAt: repoInfo.get(p.repo)?.pushedAt || "",
}));
projects.sort((a, b) => b.pushedAt.localeCompare(a.pushedAt)); // most recent activity first; stable when no API
const weeks = (user?.contributionsCollection.contributionCalendar.weeks || []).slice(-52)
  .map((w) => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0));
const today = new Date().toISOString().slice(0, 10);

// ---------- palette ----------
const THEMES = {
  dark: { mat: "#1E4A38", minor: "#2A5A45", major: "#3E745C", ink: "#EDE6B8", paper: "#F1EBDC", ply: "#D3AF7E", pInk: "#1C2A23", steel: "#C9CCC6", cut: "#E2553A" },
  light: { mat: "#DCE7DB", minor: "#C7D8C7", major: "#9DB9A2", ink: "#1E4A38", paper: "#FFFFFF", ply: "#E2C496", pInk: "#1C2A23", steel: "#E9ECE6", cut: "#C8402A" },
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Geometry glyph per project in a 60x60 box.
function glyph(id, c, a) {
  const s = `fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  return {
    trebuchet: `<path ${s} d="M8 54h44M16 54l14-30 14 30M30 24l-18-14M30 24l16 6"/><rect x="42" y="28" width="8" height="10" ${s}/><circle cx="12" cy="10" r="3" fill="${a}"/>`,
    rodante: `<circle cx="16" cy="44" r="10" ${s}/><circle cx="44" cy="44" r="10" ${s}/><path ${s} d="M16 44l10-20h20l-2 20M26 24l-4-10h14"/>`,
    "rpg-block-builder": `<path ${s} d="M30 8l20 11v22L30 52 10 41V19zM10 19l20 11 20-11M30 30v22M20 25v10M40 25v10"/>`,
    scriptorium: `<path ${s} d="M6 40c8-24 16-26 14-10s-6 18 2 8 10-22 12-6-2 14 6 4 8-18 14-4"/><circle cx="54" cy="32" r="2.5" fill="${a}"/>`,
    "particle-life-sim": [[14,18],[22,12],[20,26],[36,20],[44,14],[42,30],[30,40],[18,44],[40,46],[50,40],[28,28]]
      .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 3 : 4}" ${i % 4 === 0 ? `fill="${a}"` : s}/>`).join(""),
    jarmo: `<path ${s} d="M8 8h44v44H8zM8 30h44M30 8v44M8 8l44 44M52 8L8 52"/><circle cx="30" cy="30" r="4" fill="${a}"/><circle cx="8" cy="30" r="4" fill="${c}"/>`,
    balear: `<path ${s} d="M4 10c10 12 16 20 22 32M56 10c-10 12-16 20-22 32"/><ellipse cx="30" cy="46" rx="9" ry="6" ${s}/><circle cx="30" cy="45" r="2.5" fill="${a}"/>`,
    boids: [[14,16],[28,22],[42,28],[18,32],[32,40],[22,48]].map(([x, y]) => `<path ${s} d="M${x - 6} ${y - 6}l14 6-14 6 4-6z"/>`).join(""),
    ant_sim: `<path ${s} stroke-dasharray="1 6" d="M6 50c10-30 24 8 34-14s8-22 14-26"/><ellipse cx="24" cy="34" rx="4" ry="3" ${s}/><ellipse cx="32" cy="34" rx="3" ry="3" ${s}/><ellipse cx="40" cy="34" rx="5" ry="4" ${s}/><circle cx="54" cy="10" r="4" fill="${a}"/>`,
    shorthand: `<path ${s} d="M8 44c6-18 20-20 20-10s-14 8-8-4M26 40q14-16 28-18M8 54h44"/>`,
  }[id] ?? "";
}

function svg(w, h, body, label, K) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>${FONT_CSS}<defs><filter id="sh" x="-10%" y="-10%" width="130%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#000" flood-opacity=".28"/></filter></defs>
${body}</svg>\n`;
}
function mat(w, h, K, ruler = false) {
  let g = `<rect width="${w}" height="${h}" rx="10" fill="${K.mat}"/>`;
  for (let x = 20; x < w; x += 20) g += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="${x % 100 ? K.minor : K.major}"/>`;
  for (let y = 20; y < h; y += 20) g += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${y % 100 ? K.minor : K.major}"/>`;
  if (ruler) {
    for (let x = 20, n = 1; x < w; x += 20, n++)
      g += `<line x1="${x}" y1="0" x2="${x}" y2="${n % 5 ? 6 : 12}" stroke="${K.ink}" stroke-width="1.2"/>` + (n % 5 ? "" : `<text x="${x + 3}" y="21" fill="${K.ink}" font-size="10" ${L}>${n}</text>`);
    for (let y = 20; y < h; y += 20) g += `<line x1="0" y1="${y}" x2="${y % 100 ? 6 : 12}" y2="${y}" stroke="${K.ink}" stroke-width="1.2"/>`;
  }
  return g;
}
function piece(x, y, w, h, fill, rot, inner, K, dim = "") {
  return `<g transform="translate(${x} ${y}) rotate(${rot} ${w / 2} ${h / 2})"><rect width="${w}" height="${h}" rx="3" fill="${fill}" filter="url(#sh)"/>${inner}` +
    (dim ? `<path d="M0 -10h${w}M0 -14v8M${w} -14v8" stroke="${K.ink}"/><text x="${w / 2}" y="-15" text-anchor="middle" fill="${K.ink}" font-size="11" ${L}>${dim}</text>` : "") + `</g>`;
}

const T = {
  en: { role: "SOFTWARE ENGINEER · WEB TOOLS, SIMULATIONS & FABRICATION", per: "CONTRIBUTIONS PER WEEK · LAST 52 WEEKS", now: "NOW", tools: "PUBLIC TOOLS · OUTPUTS: WEB · STL · SVG · G-CODE · 3D" },
  pt: { role: "ENGENHEIRO DE SOFTWARE · FERRAMENTAS WEB, SIMULAÇÕES E FABRICAÇÃO", per: "CONTRIBUIÇÕES POR SEMANA · ÚLTIMAS 52 SEMANAS", now: "AGORA", tools: "FERRAMENTAS PÚBLICAS · SAÍDAS: WEB · STL · SVG · G-CODE · 3D" },
};

const banner = (K, t) => svg(840, 320, mat(840, 320, K, true) + `
<path d="M520 320L840 0" stroke="${K.ink}" stroke-dasharray="2 6" opacity=".7"/>
<text x="618" y="186" fill="${K.ink}" font-size="11" ${L} transform="rotate(-45 618 186)">45°</text>
<text x="40" y="128" fill="${K.ink}" font-size="72" ${D} letter-spacing="-1.5">Augusto</text>
<text x="40" y="198" fill="${K.ink}" font-size="72" ${D} letter-spacing="-1.5">Bosa</text>
<text x="42" y="240" fill="${K.ink}" font-size="${t === T.en ? 20 : 16.5}" ${L} letter-spacing=".6">${esc(t.role)}</text>
<line x1="42" y1="262" x2="420" y2="262" stroke="${K.cut}" stroke-width="2" stroke-dasharray="10 5"/>
${piece(500, 70, 140, 120, K.ply, -6, `<g transform="translate(40 30)">${glyph("trebuchet", K.pInk, K.cut)}</g>`, K, "140 mm")}
${piece(670, 150, 110, 110, K.paper, 5, `<g transform="translate(25 25)">${glyph("rpg-block-builder", K.pInk, K.cut)}</g>`, K)}
${piece(560, 222, 96, 72, K.paper, -2, `<g transform="translate(18 6)">${glyph("rodante", K.pInk, K.cut)}</g>`, K)}`,
  `Augusto Bosa — ${t === T.en ? "software engineer, web tools, simulations and fabrication" : "engenheiro de software, ferramentas web, simulações e fabricação"}`, K);

// Card = one cut piece with the project's glyph and name. Description and links live as real text in the README.
function card(p, K, wide) {
  const w = wide ? 840 : 420, h = wide ? 150 : 140, pw = w - 40, ph = h - 40;
  const size = wide ? 34 : Math.min(24, 330 / p.repo.length);
  const inner = `<g transform="translate(${wide ? 28 : 18} ${(ph - 60) / 2})">${glyph(p.repo, K.pInk, K.cut)}</g>
<text x="${wide ? 110 : 96}" y="${ph / 2 + size * .36}" fill="${K.pInk}" font-size="${size}" ${D}>${p.repo}</text>`;
  const rot = wide ? -0.6 : (p.repo.length % 2 ? 0.8 : -0.8);
  return svg(w, h, mat(w, h, K) + piece(20, 20, pw, ph, p.kind === "fab" ? K.ply : K.paper, rot, inner, K), p.repo, K);
}

function ruler(K, t) {
  const max = Math.max(1, ...weeks);
  const ticks = weeks.map((n, i) => `<line x1="${34 + i * 15}" y1="96" x2="${34 + i * 15}" y2="${96 - Math.max(2, (n / max) * 56)}" stroke="#1C2A23" stroke-width="${i % 4 ? 1.4 : 2.2}"/>`).join("");
  const total = weeks.reduce((a, b) => a + b, 0);
  return svg(840, 130, `<rect width="840" height="130" rx="10" fill="${K.mat}"/>
<rect x="20" y="34" width="800" height="62" rx="2" fill="${K.steel}"/>${ticks}
<line x1="${34 + (weeks.length - 1) * 15}" y1="28" x2="${34 + (weeks.length - 1) * 15}" y2="102" stroke="${K.cut}" stroke-width="2.5"/>
<text x="820" y="22" text-anchor="end" fill="${K.ink}" font-size="12" ${L}>${t.now} · ${today}</text>
<text x="20" y="22" fill="${K.ink}" font-size="12" ${L}>${t.per}</text>
<text x="20" y="120" fill="${K.ink}" font-size="12" ${L}>${projects.length} ${t.tools}</text>`,
    `${t === T.en ? "Contributions per week, last 52 weeks" : "Contribuições por semana, últimas 52 semanas"}: ${total}`, K);
}

const stack = (K) => svg(840, 56, mat(840, 56, K) + cfg.stack.map((s, i) => `<g transform="translate(${20 + i * 136} 14)"><rect width="124" height="28" rx="3" fill="${K.paper}"/><circle cx="12" cy="14" r="3" fill="${K.mat}"/><text x="66" y="19" text-anchor="middle" fill="${K.pInk}" font-size="14" ${L}>${s.toUpperCase()}</text></g>`).join(""),
  "Stack: " + cfg.stack.join(", "), K);

const linkedin = (K) => svg(240, 70, mat(240, 70, K) + `<g transform="translate(20 16)"><path d="M0 0h170l20 19-20 19H0z" fill="${K.cut}"/><circle cx="172" cy="19" r="4" fill="${K.mat}"/><text x="85" y="25" text-anchor="middle" fill="#fff" font-size="16" ${L}>LINKEDIN</text></g>`, "LinkedIn", K);

// ---------- write ----------
const out = new URL("assets/", root);
mkdirSync(out, { recursive: true });
const put = (name, s) => writeFileSync(new URL(name, out), s);
for (const [theme, K] of Object.entries(THEMES)) {
  for (const lang of ["en", "pt"]) { put(`banner-${lang}-${theme}.svg`, banner(K, T[lang])); put(`activity-${lang}-${theme}.svg`, ruler(K, T[lang])); }
  put(`stack-${theme}.svg`, stack(K));
  put(`linkedin-${theme}.svg`, linkedin(K));
  projects.forEach((p, i) => put(`card-${p.repo}-${theme}.svg`, card(p, K, i === 0)));
}

const pic = (base, alt, width = "100%") =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/${base}-dark.svg"><img src="assets/${base}-light.svg" alt="${esc(alt)}" width="${width}"></picture>`;

const COPY = {
  en: {
    file: "README.md", other: ["Português", "README.pt-BR.md"], self: "English",
    about: "I build browser tools that turn physics and fabrication into something you can open and use: simulators, 3D-printable generators, plotter calligraphy, a board game. Written in TypeScript, tested, and shipped as free web apps.",
    h: ["About", "Projects", "Activity", "Contact"], demo: "Open demo", src: "Source",
    foot: `Updated automatically by GitHub Actions · ${today}`,
  },
  pt: {
    file: "README.pt-BR.md", other: ["English", "README.md"], self: "Português",
    about: "Construo ferramentas de navegador que transformam física e fabricação em algo que você abre e usa: simuladores, geradores para impressão 3D, caligrafia para plotter, um jogo de tabuleiro. Escritas em TypeScript, testadas e publicadas como apps web gratuitos.",
    h: ["Sobre", "Projetos", "Atividade", "Contato"], demo: "Abrir demo", src: "Código",
    foot: `Atualizado automaticamente pelo GitHub Actions · ${today}`,
  },
};
const repoUrl = (p) => `https://github.com/${cfg.owner}/${p.repo}`;
const cell = (p, c, lang, span = "") => `<td${span} valign="top">
<a href="${p.demo}">${pic(`card-${p.repo}`, p.repo)}</a>
<p>${esc(p[lang])}</p>
<p><a href="${p.demo}"><b>${c.demo}</b></a> · <a href="${repoUrl(p)}">${c.src}</a></p>
</td>`;

for (const lang of ["en", "pt"]) {
  const c = COPY[lang], [first, ...rest] = projects;
  const rows = [];
  for (let i = 0; i < rest.length; i += 2) rows.push(`<tr>\n${cell(rest[i], c, lang, ' width="50%"')}\n${rest[i + 1] ? cell(rest[i + 1], c, lang, ' width="50%"') : "<td></td>"}\n</tr>`);
  const md = `<!-- Generated by scripts/build.mjs from projects.json. Edit those, not this file. -->
<a href="https://github.com/${cfg.owner}">${pic(`banner-${lang}`, lang === "en" ? "Augusto Bosa — software engineer" : "Augusto Bosa — engenheiro de software")}</a>

<p align="center"><b>${c.self}</b> · <a href="${c.other[1]}">${c.other[0]}</a></p>

## ${c.h[0]}

${c.about}

${pic("stack", "Stack: " + cfg.stack.join(", "))}

## ${c.h[1]}

<table>
<tr>
${cell(first, c, lang, ' colspan="2"')}
</tr>
${rows.join("\n")}
</table>

## ${c.h[2]}

${pic(`activity-${lang}`, lang === "en" ? "Contributions per week over the last 52 weeks" : "Contribuições por semana nas últimas 52 semanas")}

## ${c.h[3]}

<a href="${cfg.linkedin}">${pic("linkedin", "LinkedIn", "240")}</a>

<p align="center"><sub>${c.foot}</sub></p>
`;
  writeFileSync(new URL(c.file, root), md);
}
console.log(`built ${projects.length} projects, ${weeks.length} weeks of activity, ${today}`);
