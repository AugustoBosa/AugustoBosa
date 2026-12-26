// Ray-marches the flying saucer in WebGL and saves it as a strip of frames in art/. Local only, like field.mjs.
// The hull repeats every 1/16 turn, so FRAMES frames of 1/16 turn make a seamless spin.
// Run: node scripts/saucer.mjs [--theme=dark|light]
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { SAUCER } from "./scenes.mjs";

const { chromium } = createRequire(new URL("../../../scriptorium/package.json", import.meta.url))("@playwright/test");
const themes = process.argv.find((a) => a.startsWith("--theme="))?.slice(8).split(",") ?? ["dark", "light"];

const FRAG = `#version 300 es
precision highp float;
uniform vec2 res; uniform float spin, elev, night; out vec4 o;
const float PI = 3.14159265, N = 16.;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float cap(vec2 q, float h) { float R = (1. + h * h) / (2. * h); return length(q - vec2(0., h - R)) - R; }
float ell(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
vec3 turn(vec3 p) { float c = cos(spin), s = sin(spin); return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }
vec3 fold(vec3 p, float off) { float a = atan(p.z, p.x), w = 2. * PI / N; a = mod(a + off * w, w) - w * .5; return vec3(cos(a) * length(p.xz), p.y, sin(a) * length(p.xz)); }
// x: distance, y: material. 1 hull 2 trim 3 lamp 4 window band 5 pilot 6 eye 7 emitter
vec2 pick(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
vec2 map(vec3 p) {
  float r = length(p.xz); vec2 q = vec2(r, p.y);
  float lens = max(cap(q, .13), cap(vec2(r, -p.y), .17));
  float cabin = ell(p - vec3(0., .06, 0.), vec3(.56, .2, .56));
  float hull = smin(lens, cabin, .13);
  hull = max(hull, -(length(q - vec2(.8, .062)) - .011)); // grooves
  hull = max(hull, -(length(q - vec2(.6, .128)) - .009));
  vec2 m = vec2(hull, 1.);
  m = pick(m, vec2(length((q - vec2(.985, -.004)) * vec2(1., .8)) - .03, 2.));       // bright rim
  m = pick(m, vec2(length((q - vec2(.345, .245)) * vec2(1., 1.)) - .026, 2.));         // collar of the dome
  vec3 f = fold(turn(p), 0.);
  m = pick(m, vec2(length((f - vec3(.895, .04, 0.)) * vec3(1., 1.5, 1.)) - .027, 3.));   // lamps
  vec3 g = fold(turn(p), .5);
  m = pick(m, vec2(length((g - vec3(.985, -.004, 0.)) * vec3(.6, .55, 1.)) - .021, 2.)); // rim cleats
  m = pick(m, vec2(max(length(q - vec2(.0, -.15)) - .4, abs(p.y + .165) - .03), 7.));
  // pilot
  vec3 h = p - vec3(0., .37, .02);
  float body = ell(p - vec3(0., .2, .0), vec3(.1, .13, .08));
  float head = smin(ell(h - vec3(0., .02, 0.), vec3(.098, .088, .088)), ell(h - vec3(0., -.05, .015), vec3(.052, .06, .055)), .05);
  m = pick(m, vec2(smin(head, body, .02), 5.));
  vec3 e = vec3(abs(h.x), h.yz) - vec3(.043, -.008, .072); float ca = cos(.5), sa = sin(.5); e.xy = vec2(ca * e.x + sa * e.y, -sa * e.x + ca * e.y);
  m = pick(m, vec2(ell(e, vec3(.036, .021, .022)), 6.));
  return m;
}
vec3 nrm(vec3 p) { vec2 e = vec2(.0012, 0.); return normalize(vec3(map(p + e.xyy).x - map(p - e.xyy).x, map(p + e.yxy).x - map(p - e.yxy).x, map(p + e.yyx).x - map(p - e.yyx).x)); }
vec3 KEY() { return normalize(mix(vec3(-.75, .55, .35), vec3(-.62, .62, .55), night)); }
vec3 env(vec3 d) {
  float y = d.y;
  vec3 sky = mix(mix(vec3(.98, .74, .52), vec3(.36, .52, .78), smoothstep(0., .7, y)), mix(vec3(.24, .5, .58), vec3(.035, .06, .15), smoothstep(-.02, .55, y)), night);
  vec3 gr = mix(mix(vec3(.72, .46, .17), vec3(.36, .2, .07), smoothstep(0., -.8, y)), mix(vec3(.09, .19, .17), vec3(.03, .2, .17), smoothstep(0., -.9, y)), night);
  vec3 c = mix(gr, sky, smoothstep(-.03, .03, y));
  float k = max(dot(d, KEY()), 0.);
  c += mix(vec3(1., .82, .55), vec3(.8, .92, 1.), night) * (pow(k, 90.) * 5. + pow(k, 9.) * .85);
  c += mix(vec3(.5, .6, .8), vec3(.2, .5, .62), night) * pow(max(dot(d, normalize(vec3(.85, .28, -.3))), 0.), 12.) * 1.3; // rim light from behind
  return c;
}
float march(vec3 ro, vec3 rd, float t, out float m) { for (int i = 0; i < 160; i++) { vec2 d = map(ro + rd * t); m = d.y; if (d.x < .0006) return t; t += d.x * .75; if (t > 9.) break; } return -1.; }
float ao(vec3 p, vec3 n) { float s = 0., k = 1.; for (int i = 1; i < 6; i++) { float h = .025 * float(i); s += (h - map(p + n * h).x) * k; k *= .75; } return clamp(1. - 4.2 * s, 0., 1.); }
vec3 shade(vec3 p, vec3 rd, float m, float inside) {
  vec3 beam = mix(vec3(1., .82, .45), vec3(.3, 1., .8), night);
  if (m == 3.) { return mix(vec3(1.5, .95, .4), vec3(1.6, 1.12, .5), night) * (.75 + .5 * max(dot(nrm(p), -rd), 0.)); }
  if (m == 7.) return beam * 1.6;
  if (m == 6.) { vec3 n = nrm(p); return vec3(.012) + pow(max(dot(reflect(rd, n), normalize(vec3(-.4, .7, .7))), 0.), 24.) * vec3(1.) ; }
  vec3 n = nrm(p); float A = ao(p, n);
  if (m == 5.) { float d = .5 + .5 * dot(n, normalize(vec3(-.4, .7, .6))); return mix(vec3(.12, .3, .2), vec3(.62, .9, .62), d) * (.55 + .45 * A) + beam * .12 * max(-n.y, 0.); }
  float r = length(p.xz); vec3 q = turn(p); float a = atan(q.z, q.x), w = 2. * PI / N;
  // brushed metal: the grain runs around the hull
  float br = (hash(vec2(floor(r * 260.), 3.)) - .5) * .045 * step(m, 1.5); vec3 rad = normalize(vec3(p.x, 0., p.z) + 1e-4);
  n = normalize(n + rad * br);
  vec3 alb = m == 2. ? vec3(.95, .93, .86) : vec3(.82, .88, .94);
  float lineW = 0., win = 0.;
  if (m == 1.) {
    float ring = r < .6 ? 0. : r < .8 ? 1. : 2., off = ring == 1. ? .5 : 0.;
    float seg = mod(a + off * w, w) / w, id = ring; float dist = min(seg, 1. - seg) * w * r;
    lineW = smoothstep(.0085, .003, dist) * step(.5, r);
    alb *= ring == 1. ? .72 : ring == 2. ? .98 : .9;
    // hatches and rivets
    float s2 = abs(seg - .5) * w * r;
    if (ring == 1.) { float bx = max(abs(r - .7) - .052, s2 - .062); lineW = max(lineW, smoothstep(.006, .002, abs(bx)) * .8); if (bx < 0.) alb *= .82; float bar = smoothstep(.008, .004, abs(abs(r - .7) - .018)) * step(s2, .04); lineW = max(lineW, bar * .7); }
    vec2 rv = vec2(abs(r - (ring == 2. ? .835 : .775)), dist - .022); lineW = max(lineW, smoothstep(.0075, .004, length(rv)) * .6);
    // windows around the cabin
    float seg3 = mod(a + .5 * w, w) / w - .5; vec2 wq = vec2(seg3 * w * r, (r - .475) * 1.); float wd = length(max(abs(wq) - vec2(.034, .016), 0.)) - .018;
    win = smoothstep(.003, -.003, wd) * step(0., p.y); lineW = max(lineW, smoothstep(.012, .004, abs(wd - .008)) * .75 * step(0., p.y));
  }
  vec3 R = reflect(rd, n); float F = pow(1. - max(dot(n, -rd), 0.), 5.);
  float dif = max(dot(n, KEY()), 0.);
  vec3 c = alb * (env(R) * (.62 + .38 * F) * 1.15 + dif * mix(vec3(.5, .4, .26), vec3(.24, .3, .36), night) + .03);
  // brushed steel: long highlights that fan out from the middle, like light on a record
  vec3 T = normalize(vec3(-p.z, 0., p.x) + 1e-5), H1 = normalize(KEY() - rd), H2 = normalize(normalize(vec3(.8, .5, -.45)) - rd);
  float s1 = pow(max(0., 1. - pow(dot(T, H1), 2.)), 70.) * max(dot(n, KEY()), 0.), s2 = pow(max(0., 1. - pow(dot(T, H2), 2.)), 46.);
  c += alb * (s1 * mix(vec3(1.5, 1.2, .8), vec3(1.15, 1.35, 1.5), night) + s2 * mix(vec3(.4, .5, .65), vec3(.22, .5, .62), night));
  c *= mix(.35, 1., A);
  c += beam * pow(max(-n.y, 0.), 1.) * .75 + beam * .22 * smoothstep(.1, -.1, p.y) * smoothstep(.85, 1., r);
  c *= 1. - .82 * lineW;
  c = mix(c, mix(vec3(1.25, .8, .34), vec3(1.4, .93, .42), night) * (.8 + .35 * (1. - abs(r - .475) * 12.)), win);
  // light spilled by the lamps
  vec3 f = fold(q, 0.); float L = length(f - vec3(.895, .055, 0.)); c += vec3(1., .6, .2) * .012 / (L * L + .006) * step(m, 2.5) * .2;
  return c;
}
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * res) / res.x * 1.8; uv.y -= ${"OFFY"};
  float c = cos(elev), s = sin(elev);
  vec3 fw = vec3(0., -s, -c), up = vec3(0., c, -s), ro = -fw * 4. + vec3(uv.x, 0., 0.) + up * uv.y, rd = normalize(fw + vec3(uv.x, 0., 0.) * .06 + up * uv.y * .06);
  float m, t = march(ro, rd, 0., m); vec3 col = vec3(0.); float al = 0.;
  if (t > 0.) { col = shade(ro + rd * t, rd, m, 0.); al = 1.; }
  // glass dome, drawn over whatever is inside it
  vec3 dc = vec3(0., .235, 0.), oc = (ro - dc) / vec3(.33, .33, .33); vec3 dd = rd / .33; float A = dot(dd, dd), B = dot(oc, dd), C = dot(oc, oc) - 1., D = B * B - A * C;
  if (D > 0.) {
    float tg = (-B - sqrt(D)) / A, tb = (-B + sqrt(D)) / A; vec3 p = ro + rd * tg;
    if (p.y > .245 && (t < 0. || tg < t)) {
      vec3 n = normalize(p - dc), R = reflect(rd, n); float F = .05 + .95 * pow(1. - max(dot(n, -rd), 0.), 3.2);
      vec3 glow = mix(vec3(1., .86, .6), vec3(.25, .85, .72), night), pb = ro + rd * tb;
      vec3 inner = t > 0. ? col : env(rd) * .35 + glow * .1; float hz = clamp((p.y - .24) / .33, 0., 1.);
      inner = inner * vec3(.86, 1., .97) + glow * (.32 * (1. - hz) + .05);
      col = mix(inner, env(R) * 1.1 + glow * .12, clamp(F, 0., .92));
      col += pow(max(dot(R, KEY()), 0.), 160.) * 3.; float cr = dot(n, normalize(vec3(.1, .1, 1.)));
      col += vec3(.85, 1., .98) * smoothstep(.50, .56, cr) * smoothstep(.70, .64, cr) * smoothstep(.25, .75, dot(normalize(n.xy + 1e-4), normalize(vec2(-.8, .6)))) * .42;
      al = t > 0. ? 1. : mix(.72, 1., F);
    }
  }
  col = col / (1. + col * .32); col = pow(max(col, 0.), vec3(.84));
  col = min(col * 1.12, 1.); o = vec4(col * al, al);
}`;

function render({ frag, w, h, frames, elev, night, scale, offY }) {
  const SS = 3, W = Math.round(w * scale), H = Math.round(h * scale), gl = Object.assign(document.createElement("canvas"), { width: W * SS, height: H * SS }).getContext("webgl2", { preserveDrawingBuffer: true });
  const prog = gl.createProgram(), sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); };
  sh(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}"); sh(gl.FRAGMENT_SHADER, frag.replace("OFFY", offY.toFixed(4)));
  gl.linkProgram(prog); gl.useProgram(prog); gl.viewport(0, 0, W * SS, H * SS);
  const u = (n) => gl.getUniformLocation(prog, n), out = Object.assign(document.createElement("canvas"), { width: W * frames, height: H }), g = out.getContext("2d"); g.imageSmoothingQuality = "high";
  gl.uniform2f(u("res"), W * SS, H * SS); gl.uniform1f(u("elev"), elev); gl.uniform1f(u("night"), night);
  for (let i = 0; i < frames; i++) { gl.uniform1f(u("spin"), (i / frames) * Math.PI * 2 / 16); gl.drawArrays(gl.TRIANGLES, 0, 3); g.drawImage(gl.canvas, i * W, 0, W, H); }
  return out.toDataURL("image/webp", .82);
}
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
await Promise.all(themes.flatMap((theme) => Object.entries(SAUCER).map(async ([name, s]) => {
  const page = await browser.newPage(), url = await page.evaluate(render, { frag: FRAG, ...s, night: theme === "dark" ? 1 : 0 });
  const b = Buffer.from(url.split(",")[1], "base64"); writeFileSync(new URL(`../art/saucer-${name}-${theme}.webp`, import.meta.url), b); console.log("saucer", name, theme, Math.round(b.length / 1024) + " KB");
})));
await browser.close();
