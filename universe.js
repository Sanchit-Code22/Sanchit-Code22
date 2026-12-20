"use strict";
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const canvas = $("#space"), panel = $("#panel"), labels = $("#labels");
const SHOT = new URLSearchParams(location.search).get("shot");   // yaw,pitch,dist,place,offsetX,offsetY,time: still images for the README
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, preserveDrawingBuffer: !!SHOT });

/* ---------- the things in space ---------- */
const THEMES = [["#2a0f1c", "#d9432f", "#ffb45e"], ["#0b2a5c", "#2f86d6", "#d8f3ff"], ["#1d3320", "#6d9b46", "#e6e7a1"], ["#5a2a6e", "#f07fae", "#ffe6c9"]];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const bodies = {
  about: { r: 5.2, orbit: 0, a: 0, speed: 0, type: 0, c: ["#ff8a2b", "#ffc860", "#fff6d8"].map(hex), glow: hex("#ffb04d") },
  timetable: { r: 2.1, orbit: 16, a: 2.5, speed: .085, type: 3, c: ["#0f4a52", "#3fae9f", "#d7f5dc"].map(hex), glow: hex("#6fe0cd") },
  buildrush: { r: 2.5, orbit: 26, a: .15, speed: .055, type: 2, c: THEMES[0].map(hex), glow: hex("#ff7a52") },
  bis: { r: 4.1, orbit: 39, a: 4.35, speed: .034, type: 1, c: ["#a4562a", "#e9a552", "#fbe7c0"].map(hex), glow: hex("#ffc98a"), ring: true },
};
const spheres = [];
for (const [id, b] of Object.entries(bodies)) {
  b.id = id; b.pos = [0, 0, 0]; b.spin = .1; b.alert = 0; spheres.push(b);
  (PLACES[id].moons || []).forEach((name, i) => spheres.push({ moonOf: b, name, r: .34 + .1 * (i % 2), orbit: b.r * (b.ring ? 2.75 : 1.75) + i * 1.1,
    a: i * 2.3 + 1, speed: .28 - i * .05, type: 4, c: ["#4b4a5c", "#8e8a98", "#d9d3cc"].map(hex), glow: [0, 0, 0], pos: [0, 0, 0], spin: .1 }));
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 1.2;
const sector = { about: 1.2, bis: 4.1, buildrush: .1, timetable: 2.6 };
const notes = NOTES.map(([place, title, text], i) => {
  const a = sector[place] + gauss() * .62 + (place === "bis" ? gauss() * .5 : 0), d = 50 + rnd() * 16;
  return { i, place, title, text, pos: [Math.cos(a) * d, 5 + rnd() * 21, Math.sin(a) * d], lit: 0, want: 0 };
});

/* ---------- search: the same idea as my BIS project, small enough for a browser ---------- */
const STOP = new Set("a an and are as at be but by can did do does for from give has have how i in is it its me my of on or show so tell than that the their them then there they this to use used using was we what when where which who why will with you your about build built made make things thing work works project projects stop".split(" "));
const ALSO = { hallucinate: "hallucination", lie: "hallucination wrong", lies: "hallucination wrong", invent: "hallucination guessing", wrong: "hallucination", contact: "touch github hire", email: "contact github", job: "hire contact", skills: "languages programming python", stack: "languages backend frontend", rag: "retrieval hybrid", llm: "language model", ai: "assistant", database: "postgresql supabase", db: "database", schedule: "timetable", conflict: "clashes", conflicts: "clashes", sources: "citations", trust: "citations sources", test: "testing evaluation", website: "websites builder", timer: "countdown clock", yourself: "sanchit", sanchit: "who", hiring: "hire contact", available: "hire contact", open: "hire contact", freelance: "hire contact", internship: "hire contact" };
const words = s => s.toLowerCase().replace(/c\+\+/g, "cpp").match(/[a-z0-9]+/g) || [];
const stem = w => w.length > 4 ? w.replace(/(ations?|ings?|ers?|ed|es|s|e)$/, "") : w;
const vec = ws => {      // hashed letter-trigram embedding, 256 numbers long
  const v = new Float32Array(256);
  for (const w of ws) { const p = `^${w}$`; for (let i = 0; i < p.length - 2; i++) { let h = 2166136261; for (let j = 0; j < 3; j++) h = Math.imul(h ^ p.charCodeAt(i + j), 16777619); v[(h >>> 0) % 256] += 1; } }
  const n = Math.hypot(...v) || 1; return v.map(x => x / n);
};
for (const n of notes) { const t = words(n.title), b = words(n.text); n.tw = t.map(stem); n.bw = b.map(stem); n.v = vec([...t, ...b].filter(w => !STOP.has(w))); }
const df = {}; for (const n of notes) for (const w of new Set([...n.tw, ...n.bw])) df[w] = (df[w] || 0) + 1;
function search(q) {
  const raw = words(q), own = raw.filter(w => !STOP.has(w));
  const more = raw.flatMap(w => words(ALSO[w] || "")); const terms = [...new Set([...own, ...more].map(stem))];
  if (!terms.length) return [];
  const qv = vec([...own, ...more]);
  const scored = notes.map(n => {
    let k = 0; for (const t of terms) { const idf = Math.log(1 + notes.length / (df[t] || 99)); const f = n.bw.filter(w => w === t).length; if (f) k += idf * (1 + Math.log(f)); if (n.tw.includes(t)) k += idf * 1.5; }
    return { n, k, s: n.v.reduce((a, x, i) => a + x * qv[i], 0) };
  });
  const byK = scored.filter(x => x.k > 0).sort((a, b) => b.k - a.k), byS = [...scored].sort((a, b) => b.s - a.s);
  byK.forEach((x, i) => x.kr = i + 1); byS.forEach((x, i) => x.sr = i + 1);
  // No note contains the subject: say so, rather than show the nearest wrong thing.
  return byK.map(x => ({ ...x, f: 1 / (60 + x.kr) + 1 / (60 + x.sr) })).sort((a, b) => b.f - a.f).slice(0, 4);
}

/* ---------- state ---------- */
let focus = null, time = 40, last = 0, pulse = { p: [0, 0, 0], t: 99, s: 1 }, nova = 99, born = calm.matches || SHOT ? 9 : 0, opener = null;
const cam = { yaw: .62, pitch: .43, dist: 80, tx: 0, ty: 0, tz: 0, ox: 0, oy: 0 }, aim = { yaw: .62, pitch: .43, dist: 80, ox: 0, oy: 0 };
const fixed = new Set(); try { (JSON.parse(localStorage.getItem("signals")) || []).forEach(x => PLACES[x]?.quest && fixed.add(x)); } catch { }
const homeDist = () => innerWidth < innerHeight ? 138 : 80;
aim.dist = cam.dist = homeDist();

/* ---------- interface ---------- */
const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
function showBeacons() { $("#beacons").textContent = fixed.size ? `${fixed.size} of 3 signals fixed.` : "Three planets need repairs."; }
function openPanel(html) {
  if (panel.hidden) opener = document.activeElement;
  panel.innerHTML = `<button class="close" aria-label="Close">×</button>` + html;
  panel.hidden = false; panel.scrollTop = 0; document.body.classList.add("open"); $(".close", panel).onclick = home; panel.focus({ preventScroll: true });
  layout();
}
function layout() { const open = !panel.hidden, wide = innerWidth > 900; aim.ox = open && wide ? Math.min(.36, 250 / innerWidth * 1.3) : 0; aim.oy = open && !wide ? -.5 : 0; }
function home() {
  const was = opener; opener = null; focus = null; panel.hidden = true; document.body.classList.remove("open"); notes.forEach(n => n.want = 0); clearFound();
  Object.assign(aim, { dist: homeDist(), pitch: .43 }); layout(); setHash("");
  if (was && was.isConnected) was.focus({ preventScroll: true });
}
function go(id) {
  const p = PLACES[id]; if (!p) return; focus = id; clearFound(); notes.forEach(n => n.want = n.place === id ? .5 : 0);
  const b = bodies[id]; aim.dist = b.r * (b.ring ? 7.4 : 6) * (innerWidth < 901 ? 1.5 : 1); aim.pitch = .3;
  // Arrive on the sunlit side.
  if (b.orbit) { const want = Math.atan2(-b.pos[0], -b.pos[2]) + .95; aim.yaw = cam.yaw + Math.atan2(Math.sin(want - cam.yaw), Math.cos(want - cam.yaw)); }
  let h = `<h2>${p.title}</h2>${p.tools ? `<p class="tools">${p.tools}</p>` : ""}${p.html}`;
  if (p.quest) h += `<section class="quest"><h3>Fix its signal</h3><p>${p.quest.q}</p>${p.quest.code ? `<pre>${esc(p.quest.code)}</pre>` : ""}<div class="choices">${p.quest.a.map((a, i) => `<button data-a="${i}">${esc(a[0])}</button>`).join("")}</div><p class="say" role="status">${fixed.has(id) ? `<span class="good">Signal fixed.</span>` : ""}</p></section>`;
  openPanel(h); setHash("#" + id); wire(id);
}
function wire(id) {
  $$("[data-go]", panel).forEach(b => b.onclick = () => go(b.dataset.go));
  $$("[data-a]", panel).forEach(b => b.onclick = () => {
    const a = PLACES[id].quest.a[b.dataset.a], say = $(".quest .say", panel); say.className = "say " + (a[2] ? "good" : "bad"); say.textContent = a[1];
    if (!a[2]) { bodies[id].alert = 1; return; }
    const fresh = !fixed.has(id); fixed.add(id); try { localStorage.setItem("signals", JSON.stringify([...fixed])); } catch { }
    showBeacons(); shock(bodies[id].pos, 1.4);
    if (fixed.size === 3 && fresh) { say.textContent += " That was the last one. Look up."; setTimeout(() => { home(); aim.dist = homeDist() * 1.25; nova = 0; shock([0, 0, 0], 5); $("#beacons").textContent = "All three signals fixed. Thank you."; }, calm.matches ? 600 : 1900); }
  });
  const rag = $("[data-demo=rag]", panel); if (rag) $$("button", rag).forEach(b => b.onclick = () => {
    const yes = b.dataset.v === "geyser", s = yes
      ? [["Understand", "A product question. “Geyser” also means “water heater” and IS 2082."], ["Search twice", "Once by keyword, once by meaning."], ["Merge", "Both lists become one ranking."], ["Check the evidence", "The documents found really are about water heaters."], ["Answer", "IS 2082, with a link to the source."]]
      : [["Understand", "Cricket has nothing to do with product standards."], ["Refuse", "It says this is outside what it covers, and makes nothing up."]];
    $(".out", panel).innerHTML = `<ol class="steps ${yes ? "" : "no"}">${s.map((x, i) => `<li style="animation-delay:${i * .45}s"><b>${x[0]}</b>${x[1]}</li>`).join("")}</ol>`;
    bodies.bis.alert = yes ? 0 : 1; if (yes) shock(bodies.bis.pos, .8);
  });
  const th = $("[data-demo=theme]", panel); if (th) $$("button", th).forEach(b => {
    b.setAttribute("aria-pressed", +b.dataset.v === (bodies.buildrush.theme || 0));
    b.onclick = () => { $$("button", th).forEach(x => x.setAttribute("aria-pressed", x === b)); const t = THEMES[b.dataset.v]; Object.assign(bodies.buildrush, { theme: +b.dataset.v, want: t.map(hex), glow: hex(t[1]) }); };
  });
  const cl = $("[data-demo=clash]", panel); if (cl) {
    const f = () => {
      const s = 8 + cl.value / 2, hit = s < 10 && s + 1 > 9, tt = $(".tt", panel), t = `${Math.floor(s)}:${s % 1 ? "30" : "00"}`;
      $(".m", tt).style.cssText = "left:25%;width:25%"; $(".p", tt).style.cssText = `left:${(s - 8) * 25}%;width:25%`; tt.classList.toggle("hit", hit);
      const o = $(".out", panel); o.className = "say out " + (hit ? "bad" : "good"); o.textContent = hit ? `Clash: Physics at ${t} needs the room while Maths is still in it.` : `No clash. Physics can start at ${t}.`; cl.setAttribute("aria-valuetext", t); bodies.timetable.hold = hit;
    }; cl.oninput = f; f();
  }
}
function setHash(h) { try { history.replaceState(null, "", h || location.pathname + location.search); } catch { } }
function route() { const h = location.hash.slice(1); if (h.startsWith("ask=")) { let q = h.slice(4); try { q = decodeURIComponent(q); } catch { } $("#q").value = q = q.slice(0, 120); ask(q); } else if (h) go(h); }
function clearFound() { $$(".found", labels).forEach(x => x.remove()); notes.forEach(n => n.el = null); bodies.timetable.hold = false; }
function ask(q) {
  const res = search(q); focus = null; clearFound(); notes.forEach(n => n.want = 0);
  Object.assign(aim, { dist: homeDist() * 1.15, pitch: .3 });
  if (!res.length) {
    openPanel(`<h2>No note covers that</h2><p>You asked: “${esc(q)}”</p><p>None of my ${notes.length} notes mention it, so I won't guess. Try one of these:</p><div class="choices">${["How does hybrid search work?", "How do you stop AI making things up?", "How are timetable clashes fixed?", "Which languages do you use?"].map(x => `<button data-q>${x}</button>`).join("")}</div>`);
    $$("[data-q]", panel).forEach(b => b.onclick = () => { $("#q").value = b.textContent; ask(b.textContent); }); return;
  }
  res.forEach(({ n }) => { n.want = 1; n.el = document.createElement("span"); n.el.className = "found"; n.el.textContent = n.title; labels.append(n.el); });
  const a = Math.atan2(res[0].n.pos[0], res[0].n.pos[2]) + Math.PI - .15; aim.yaw = cam.yaw + Math.atan2(Math.sin(a - cam.yaw), Math.cos(a - cam.yaw));
  shock([0, 0, 0], 1.2);
  openPanel(`<h2>${res.length === 1 ? "One star answers" : res.length + " stars answer"}</h2><p>You asked: “${esc(q)}”</p><ol class="results">${res.map(x => `<li><button data-go="${x.n.place}">${esc(x.n.title)}</button><p>${esc(x.n.text)}</p><small>From ${PLACES[x.n.place].name}. Ranked ${x.kr} by keyword, ${x.sr} by similarity.</small></li>`).join("")}</ol><p class="tools">This runs in your browser with no language model: keyword and vector search over ${notes.length} notes, merged with rank fusion. My BIS project uses the same idea on real documents.</p>`);
  wire(null);
}
function shock(p, s) { if (!calm.matches) pulse = { p: [...p], t: 0, s }; }
$$("nav [data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
$("#ask").onsubmit = e => { e.preventDefault(); const i = $("#q"); if (!i.value.trim()) i.value = i.placeholder; ask(i.value.trim()); };
addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) home(); });
for (const b of spheres) {
  b.el = document.createElement(b.moonOf ? "span" : "button"); b.el.textContent = b.moonOf ? b.name : PLACES[b.id].short;
  if (!b.moonOf) { b.el.onclick = () => go(b.id); b.el.tabIndex = -1; b.el.setAttribute("aria-hidden", "true"); } labels.append(b.el);
}
const tip = document.createElement("span"); labels.append(tip);
showBeacons();

/* pointer: drag, pinch, click */
const touches = new Map(); let moved = 0, pinch = 0, hover = null;
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 1) moved = 0; pinch = 0; canvas.classList.add("drag"); };
canvas.onpointermove = e => {
  const t = touches.get(e.pointerId); if (!t) { hover = pick(e.clientX, e.clientY); canvas.classList.toggle("hit", !!hover); return; }
  if (touches.size === 1) { const dx = e.clientX - t[0], dy = e.clientY - t[1]; moved += Math.abs(dx) + Math.abs(dy); aim.yaw -= dx * .0052; aim.pitch = clamp(aim.pitch + dy * .0042, -.35, 1.45); }
  touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; moved = 99; }
};
canvas.onpointerup = canvas.onpointercancel = e => {
  touches.delete(e.pointerId); pinch = 0; if (!touches.size) canvas.classList.remove("drag");
  if (e.type !== "pointerup" || moved > 7) return; const h = pick(e.clientX, e.clientY);
  if (h) go(h.place || h.id); else { const w = floorPoint(e.clientX, e.clientY); if (w) shock(w, 1.6); }
};
canvas.onpointerleave = () => hover = null;
canvas.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -80, 80) * .0022)); }, { passive: false });
canvas.onkeydown = e => {
  const k = { ArrowLeft: () => aim.yaw -= .18, ArrowRight: () => aim.yaw += .18, ArrowUp: () => aim.pitch = clamp(aim.pitch + .1, -.35, 1.45), ArrowDown: () => aim.pitch = clamp(aim.pitch - .1, -.35, 1.45), "+": () => zoom(.85), "=": () => zoom(.85), "-": () => zoom(1.18) }[e.key];
  if (k) { e.preventDefault(); k(); }
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function zoom(f) { aim.dist = clamp(aim.dist * f, focus ? bodies[focus].r * 2.6 : 22, 230); }

/* ---------- maths ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
let eye = [0, 0, 0], R = [1, 0, 0], U = [0, 1, 0], F = [0, 0, 1], W = 1, H = 1, fl = 1.9, VP = new Float32Array(16);
function camera() {
  W = innerWidth; H = innerHeight; fl = W < H ? 1.9 : 2.05;
  const t = [cam.tx, cam.ty, cam.tz], cp = Math.cos(cam.pitch);
  eye = [t[0] + cam.dist * cp * Math.sin(cam.yaw), t[1] + cam.dist * Math.sin(cam.pitch), t[2] + cam.dist * cp * Math.cos(cam.yaw)];
  F = norm(sub(eye, t)); R = norm(cross([0, 1, 0], F)); U = cross(F, R);
  const n = .5, f = 900, px = fl * H / W, A = (f + n) / (n - f), B = 2 * f * n / (n - f);
  const e = [-dot(R, eye), -dot(U, eye), -dot(F, eye)];
  for (let i = 0; i < 4; i++) { const r = i < 3 ? R[i] : e[0], u = i < 3 ? U[i] : e[1], z = i < 3 ? F[i] : e[2]; VP[i * 4] = px * r + cam.ox * z; VP[i * 4 + 1] = fl * u + cam.oy * z; VP[i * 4 + 2] = A * z + (i === 3 ? B : 0); VP[i * 4 + 3] = -z; }
}
function project(p) { const c = i => VP[i] * p[0] + VP[4 + i] * p[1] + VP[8 + i] * p[2] + VP[12 + i], w = c(3); return { x: (c(0) / w * .5 + .5) * W, y: (.5 - c(1) / w * .5) * H, w, s: fl * H / 2 / w }; }
function pick(x, y) {
  let best = null, bd = 1e9;
  for (const b of spheres) if (!b.moonOf) { const q = project(b.pos), d = Math.hypot(q.x - x, q.y - y) - Math.max(14, b.r * q.s); if (q.w > 0 && d < 0 && q.w < bd) { bd = q.w; best = b; } }
  if (best) return best;
  for (const n of notes) { const q = project(n.pos), d = Math.hypot(q.x - x, q.y - y); if (q.w > 0 && d < 18 && d < bd) { bd = d; best = n; } }
  return best;
}
function floorPoint(x, y) {
  const a = ((x / W * 2 - 1) + cam.ox) * W / H / fl, b = ((1 - y / H * 2) + cam.oy) / fl, d = norm([0, 1, 2].map(i => R[i] * a + U[i] * b - F[i]));
  const t = -eye[1] / d[1]; return t > 0 && t < 400 ? eye.map((e, i) => e + d[i] * t) : eye.map((e, i) => e + d[i] * 120);
}

/* ---------- drawing ---------- */
const NOISE = `float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+.5);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const HEAD = `#version 300 es\nprecision highp float;\n`;
function program(v, f) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace("[0]", "")] = gl.getUniformLocation(p, n); } return { p, u };
}
function vao(data, sizes, usage) {
  const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW);
  const st = sizes.reduce((x, y) => x + y) * 4; let o = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, st, o); o += s * 4; }); return { a, b, n: data.length * 4 / st };
}
let sky, ball, star, line, quad, dust, ringDust, orbits, noteV, beamV;
function build() {
  sky = program(`layout(location=0) in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,1,1);}`,
    `in vec2 v;out vec4 o;uniform mat3 uB;uniform vec3 uK;uniform vec2 uO;uniform float uT;${NOISE}
    void main(){vec3 d=normalize(uB*vec3((v.x+uO.x)*uK.x/uK.y,(v.y+uO.y)/uK.y,-1.));
    float w=fbm(d*2.1+3.,3);float a=fbm(d*2.6+w*1.5+11.,4),b=fbm(d*1.7-w+23.,3),fil=fbm(d*7.+a*3.,3);
    float band=exp(-pow(d.y*1.5+.15+(b-.45)*.9,2.)*1.7);
    vec3 c=vec3(.022,.038,.105);
    c+=vec3(.03,.13,.27)*smoothstep(.30,.72,b)*(.6+.8*fil);
    c+=vec3(.52,.16,.07)*pow(smoothstep(.36,.74,a),1.4)*band*(.4+1.3*fil);
    c+=vec3(.58,.32,.15)*pow(smoothstep(.46,.78,a*.75+fil*.35),2.6)*band;
    c*=.55+.6*smoothstep(.2,.7,fil);c=c/(1.+c*.9);o=vec4(c,1);}`);
  ball = program(`layout(location=0) in vec2 a;uniform mat4 uM;uniform vec3 uP,uR,uU;uniform float uS,uE;out vec2 v;void main(){v=a*uE;gl_Position=uM*vec4(uP+(uR*a.x+uU*a.y)*uS*uE,1);}`,
    `in vec2 v;out vec4 o;uniform vec3 uR,uU,uF,uL,uA,uB,uC,uG;uniform float uT,uSpin,uAlert,uNova,uDim;uniform int uType,uGlow;${NOISE}
    vec3 pal(float t){return t<.5?mix(uA,uB,t*2.):mix(uB,uC,t*2.-1.);}
    void main(){float d=length(v);
    if(uGlow==1){ if(uType==0){float g=.30/(d*d)+.10/d;g*=smoothstep(5.,1.2,d);float ray=.8+.4*fbm(vec3(atan(v.y,v.x)*2.5,d*.3,uT*.08),3);o=vec4(uG*g*ray*(1.+uNova*9.)*smoothstep(.75,1.05,d),1);return;}
      float l=dot(normalize(uR*v.x+uU*v.y),uL)*.5+.5;float g=d>1.?exp(-(d-1.)*9.):smoothstep(.96,1.,d);o=vec4(mix(uG,vec3(1.,.2,.1),uAlert)*g*(.10+.75*l*l)*uDim,1);return;}
    float aa=fwidth(d)*1.3;float al=1.-smoothstep(1.-aa,1.,d);if(al<=0.)discard;
    float z=sqrt(max(0.,1.-d*d));vec3 n=normalize(uR*v.x+uU*v.y+uF*z);float cs=cos(uSpin),sn=sin(uSpin);vec3 q=vec3(cs*n.x-sn*n.z,n.y,sn*n.x+cs*n.z);vec3 c;
    if(uType==0){float g=fbm(q*5.+vec3(0,uT*.12,0),4),k=fbm(q*13.-uT*.15,3);float s=smoothstep(.28,.72,g*.7+k*.4);c=pal(s)*1.25;c=mix(c,vec3(1.,.97,.86),pow(z,2.)*.45);c*=.72+.5*z;c+=uNova*2.;o=vec4(c,al);return;}
    float lit=dot(n,uL);
    if(uType==1){float w=fbm(q*vec3(3.,7.,3.),4);float y=q.y*8.5+w*2.4;float b=.5+.32*sin(y)+.2*sin(y*2.7+w*5.);float st=length((q-normalize(vec3(.75,-.35,.55)))*vec3(1.,2.,1.));b=mix(b,.05+.5*fbm(q*20.,2),smoothstep(.34,.2,st));c=pal(clamp(b,0.,1.));}
    else if(uType==2){float h=fbm(q*2.7+2.,5);float cr=1.-abs(2.*fbm(q*4.5+h,4)-1.);float m=smoothstep(.43,.60,h);c=mix(uA,uB,m*.85);c=mix(c,uC,smoothstep(.62,.8,h)*.8);float e=pow(smoothstep(.86,1.,cr),2.)*(1.-m*.7);c+=mix(uB,uC,.6)*e*1.2;lit=max(lit,-1.+e*1.5);}
    else if(uType==3){float lon=atan(q.z,q.x),lat=asin(clamp(q.y,-1.,1.));vec2 g=vec2(lon*12./6.28318,lat*9./3.14159);vec2 id=floor(g),f=fract(g);float edge=min(min(f.x,1.-f.x)*max(.25,cos(lat)),min(f.y,1.-f.y));float r=h3(vec3(id,3.));float cell=smoothstep(.02,.07,edge);c=pal(.12+.62*r+.22*fbm(q*7.,3));c*=mix(.45,1.,cell);}
    else{c=pal(fbm(q*4.+uA*9.,4)*1.3-.1);}
    c=mix(c,vec3(1.,.16,.08)*(.5+c),uAlert*.75);
    float day=smoothstep(-.18,.85,lit);vec3 hv=normalize(uL+uF);float sp=uType==3||uType==2?pow(max(dot(n,hv),0.),40.)*.25:0.;
    c=c*(.045+1.15*day)+sp*day+uG*pow(1.-z,3.)*(.05+.65*day);o=vec4(c*uDim,al);}`);
  star = program(`layout(location=0) in vec3 p;layout(location=1) in vec3 c;layout(location=2) in vec2 s;uniform mat4 uM;uniform vec3 uPP,uO;uniform float uT,uH,uPT,uPS,uBorn,uSwirl,uNova;out vec3 vc;
    void main(){vec3 q=p;float r=length(q.xz);float a=uSwirl*uT*.35/sqrt(r+1.);float cs=cos(a),sn=sin(a);q=vec3(cs*q.x-sn*q.z,q.y,sn*q.x+cs*q.z)+uO;
    float k=1.-pow(1.-clamp(uBorn/2.6,0.,1.),4.);q=mix(q*.04+normalize(q+.01)*(s.y*3.),q,k);
    vec3 d=q-uPP;float l=length(d)+.01;float w=exp(-pow((l-uPT*46.)/7.,2.))*exp(-uPT*.75)*uPS;q+=d/l*w*3.5+vec3(0,w*2.5,0);
    gl_Position=uM*vec4(q,1);float tw=.75+.25*sin(uT*1.7*(.4+fract(s.y*7.))+s.y*40.);float px=s.x*uH/gl_Position.w;gl_PointSize=clamp(px,1.5,uH*.12);
    vc=c*tw*min(1.,px/1.5)*(1.+w*2.5+uNova*2.)*k;}`,
    `in vec3 vc;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float g=exp(-d*d*5.)+.6*exp(-d*d*40.);o=vec4(vc*g*smoothstep(1.,.8,d),1);}`);
  line = program(`layout(location=0) in vec4 p;uniform mat4 uM;out float f;void main(){f=p.w;gl_Position=uM*vec4(p.xyz,1);}`, `in float f;out vec4 o;uniform vec3 uC;void main(){o=vec4(uC*f,1);}`);
  quad = vao(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [2]);
  // The galaxy: two main arms, a dusty disc, and a far shell of stars.
  const d = [], push = (x, y, z, c, s) => d.push(x, y, z, ...c, s, rnd());
  const amber = [1, .62, .34], blue = [.55, .72, 1], pale = [1, .93, .84], rose = [1, .5, .42], mixc = (a, b, t, k) => a.map((x, i) => (x + (b[i] - x) * t) * k);
  const many = innerWidth < 901 ? 15000 : 30000;
  for (let i = 0; i < many; i++) {
    const r = 54 + Math.pow(rnd(), .72) * 200, arm = Math.floor(rnd() * 2) * Math.PI + (rnd() < .22 ? Math.PI / 2 : 0), sp = Math.log(r / 40) * 2.7, off = gauss() * (rnd() < .7 ? .23 : .8), a = arm + sp + off, t = (r - 54) / 200;
    push(Math.cos(a) * r, gauss() * (4 + 5 * (1 - t)), Math.sin(a) * r, rnd() < .05 ? mixc(rose, pale, .2, .9) : mixc(amber, blue, clamp(t * 1.5 + gauss() * .25, 0, 1), .34 + rnd() * .6), .24 + Math.pow(rnd(), 7) * 1.1);
  }
  for (let i = 0; i < 260; i++) { const r = 60 + rnd() * 160, a = Math.floor(rnd() * 2) * Math.PI + Math.log(r / 40) * 2.7 + gauss() * .2; push(Math.cos(a) * r, gauss() * 5, Math.sin(a) * r, mixc(amber, [.25, .42, 1], clamp(r / 170, 0, 1), .035), 13 + rnd() * 16); }
  for (let i = 0; i < 2600; i++) { const v = norm([gauss(), gauss(), gauss()]), r = 300 + rnd() * 150; push(v[0] * r, v[1] * r, v[2] * r, mixc(pale, blue, rnd(), .35 + rnd() * .5), .7 + Math.pow(rnd(), 9) * 4); }
  dust = vao(new Float32Array(d), [3, 3, 2]);
  const g = [], br = bodies.bis.r; for (let i = 0; i < 22000; i++) { const u = rnd(), r = br * (1.38 + u * 1.02); if (u > .56 && u < .63) continue; const a = rnd() * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r, k = .2 + .34 * (.5 + .5 * Math.sin(u * 46)); g.push(x, z * .36 + gauss() * .015, z * .93, ...mixc([1, .74, .45], [1, .95, .86], rnd(), k), .06 + rnd() * .07, rnd()); }
  ringDust = vao(new Float32Array(g), [3, 3, 2]);
  orbits = Object.values(bodies).filter(b => b.orbit).map(b => { const v = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * 6.28319; v.push(Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit, 1); } return { b, v: vao(new Float32Array(v), [4]) }; });
  noteV = vao(new Float32Array(notes.length * 8), [3, 3, 2], gl.DYNAMIC_DRAW); beamV = vao(new Float32Array(notes.length * 24 * 8), [4], gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
}
function drawBall(b, glow) {
  const u = ball.u, sun = b.id === "about"; gl.uniform1i(u.uType, b.type); gl.uniform1i(u.uGlow, glow ? 1 : 0); gl.uniform3fv(u.uP, b.pos); gl.uniform1f(u.uS, b.r * (sun ? 1 + Math.max(0, .8 - Math.abs(nova - .8)) * .8 : 1)); gl.uniform1f(u.uE, glow ? (sun ? 5 : 1.6) : 1.02);
  gl.uniform3fv(u.uL, sun ? [0, 1, 0] : norm(sub([0, 0, 0], b.pos))); gl.uniform3fv(u.uA, b.c[0]); gl.uniform3fv(u.uB, b.c[1]); gl.uniform3fv(u.uC, b.c[2]); gl.uniform3fv(u.uG, b.glow);
  gl.uniform1f(u.uSpin, time * b.spin); gl.uniform1f(u.uAlert, b.alert || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function draw() {
  const dpr = SHOT ? devicePixelRatio : Math.min(devicePixelRatio || 1, 1.75), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const flash = nova < 5 ? Math.exp(-Math.pow((nova - .9) * 1.5, 2)) + .25 * Math.exp(-nova * .6) : 0;
  gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ZERO); gl.useProgram(sky.p); gl.uniformMatrix3fv(sky.u.uB, false, [...R, ...U, ...F]); gl.uniform3f(sky.u.uK, W / H, fl, 0); gl.uniform2f(sky.u.uO, cam.ox, cam.oy); gl.bindVertexArray(quad.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(ball.p); const u = ball.u; gl.uniformMatrix4fv(u.uM, false, VP); gl.uniform3fv(u.uR, R); gl.uniform3fv(u.uU, U); gl.uniform3fv(u.uF, F); gl.uniform1f(u.uT, time); gl.uniform1f(u.uNova, flash); gl.uniform1f(u.uDim, Math.min(1, born / 2));
  const order = [...spheres].sort((a, b) => dot(sub(a.pos, b.pos), F)); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 8); for (const b of order) drawBall(b, false); gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE); for (const b of order) if (!b.moonOf) drawBall(b, true);
  gl.useProgram(line.p); gl.uniformMatrix4fv(line.u.uM, false, VP); const fade = Math.min(1, born / 3);
  for (const o of orbits) { const k = (focus ? .05 : .2) * fade; gl.uniform3fv(line.u.uC, o.b.glow.map(x => x * k)); gl.bindVertexArray(o.v.a); gl.drawArrays(gl.LINE_STRIP, 0, o.v.n); }
  // Beams from the sun to every star that answers.
  const bm = []; for (const n of notes) if (n.lit > .55) { const N = 24, at = j => { const t = j / (N - 1), f = .25 + .75 * Math.pow(Math.max(0, Math.sin(t * 9 - time * 5)), 6); return [n.pos[0] * t, n.pos[1] * t + Math.sin(t * Math.PI) * 9, n.pos[2] * t, f * (n.lit - .5) * 2 * Math.min(1, t * 6)]; }; for (let j = 0; j < N - 1; j++) bm.push(...at(j), ...at(j + 1)); }
  if (bm.length) { gl.bindVertexArray(beamV.a); gl.bindBuffer(gl.ARRAY_BUFFER, beamV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(bm)); gl.uniform3f(line.u.uC, 1, .78, .45); gl.drawArrays(gl.LINES, 0, bm.length / 4); }
  gl.useProgram(star.p); const s = star.u; gl.uniformMatrix4fv(s.uM, false, VP); gl.uniform1f(s.uT, time); gl.uniform1f(s.uH, h * fl / 2); gl.uniform3fv(s.uPP, pulse.p); gl.uniform1f(s.uPT, pulse.t); gl.uniform1f(s.uPS, pulse.s); gl.uniform1f(s.uBorn, born); gl.uniform1f(s.uNova, flash);
  gl.uniform3f(s.uO, 0, 0, 0); gl.uniform1f(s.uSwirl, .5); gl.bindVertexArray(dust.a); gl.drawArrays(gl.POINTS, 0, dust.n);
  gl.uniform3fv(s.uO, bodies.bis.pos); gl.uniform1f(s.uSwirl, 0); gl.uniform1f(s.uBorn, 9); gl.bindVertexArray(ringDust.a); gl.drawArrays(gl.POINTS, 0, ringDust.n);
  const nd = []; for (const n of notes) { const k = .55 + n.lit * 1.5 + (hover === n ? .9 : 0); nd.push(...n.pos, 1 * k * fade, .82 * k * fade, .55 * k * fade, 1.5 + n.lit * 2.6 + (hover === n ? 1 : 0), n.i / notes.length); }
  gl.uniform3f(s.uO, 0, 0, 0); gl.bindVertexArray(noteV.a); gl.bindBuffer(gl.ARRAY_BUFFER, noteV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(nd)); gl.drawArrays(gl.POINTS, 0, notes.length);
}
function place(el, x, y, show, ax = -.5) { el.style.visibility = show ? "visible" : "hidden"; if (show) el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(${ax * 100}%,0)`; }
function hidden(m, q) { const c = project(m.moonOf.pos); return q.w > c.w && Math.hypot(q.x - c.x, q.y - c.y) < m.moonOf.r * c.s; }
function drawLabels() {
  const ready = born > 1.8, taken = [];
  const free = (x, y, w) => { for (let i = 0; i < 5; i++) { const hit = taken.find(t => Math.abs(t.x - x) < (t.w + w) / 2 + 4 && Math.abs(t.y - y) < 26); if (!hit) break; y = hit.y + 26; } taken.push({ x, y, w }); return y; };
  for (const b of [...spheres].sort((a, b) => project(a.pos).w - project(b.pos).w)) {
    const q = project(b.pos), y = q.y + b.r * q.s * (b.ring ? 1.25 : 1) + 6, behind = b !== bodies.about && Math.hypot(q.x - project([0, 0, 0]).x, q.y - project([0, 0, 0]).y) < bodies.about.r * q.s && q.w > cam.dist;
    const show = ready && q.w > 0 && q.x > 0 && q.x < W && (b.moonOf ? focus === b.moonOf.id && !hidden(b, q) : !focus && !behind && !notes.some(n => n.el));
    if (show) { const w = b.lw ||= b.el.offsetWidth, x = clamp(q.x, w / 2 + 4, W - w / 2 - 4); place(b.el, x, free(x, y, w), true); } else place(b.el, 0, 0, false);
  }
  for (const n of notes) if (n.el) { const q = project(n.pos); const w = n.lw ||= n.el.offsetWidth, x = clamp(q.x, w / 2 + 8, W - w / 2 - 8); place(n.el, x, q.w > 0 ? free(x, q.y + 14, w) : 0, q.w > 0); }
  if (hover && hover.title && !hover.el) { const q = project(hover.pos); tip.textContent = hover.title; place(tip, q.x, q.y + 12, true); } else place(tip, 0, 0, false);
}
function step(dt) {
  const still = calm.matches; time += still ? 0 : dt * (focus ? .35 : 1); born += dt; pulse.t += dt; nova += dt;
  for (const b of spheres) if (!b.moonOf) { const a = b.a + time * b.speed; b.pos = [Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit]; b.alert = b.hold ? Math.min(1, b.alert + dt * 5) : Math.max(0, b.alert - dt * .8); if (b.want) b.c = b.c.map((c, i) => c.map((x, j) => x + (b.want[i][j] - x) * Math.min(1, dt * 4))); }
  for (const b of spheres) if (b.moonOf) { const a = b.a + time * b.speed; b.pos = [b.moonOf.pos[0] + Math.cos(a) * b.orbit, Math.sin(a * 1.0 + b.a) * b.orbit * .22, b.moonOf.pos[2] + Math.sin(a) * b.orbit]; }
  if (!still && !focus && !touches.size && panel.hidden) aim.yaw += dt * .018;
  const k = still ? 1 : 1 - Math.exp(-dt * 3.6); for (const p of ["yaw", "pitch", "dist", "ox", "oy"]) cam[p] += (aim[p] - cam[p]) * k;
  const t = focus ? bodies[focus].pos : [0, 0, 0]; cam.tx += (t[0] - cam.tx) * k; cam.ty += (t[1] - cam.ty) * k; cam.tz += (t[2] - cam.tz) * k;
  for (const n of notes) n.lit += (n.want - n.lit) * Math.min(1, dt * 3);
}
function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; step(dt); camera(); draw(); drawLabels(); requestAnimationFrame(frame); }

addEventListener("resize", layout);
addEventListener("hashchange", route);
if (!gl) { openPanel(`<h2>Sanchit Gupta, AI engineer</h2><p>Your browser can't draw the 3D universe, but everything in it is here.</p><div class="choices">${Object.entries(PLACES).map(([id, p]) => `<button data-go="${id}">${p.name}</button>`).join("")}</div>`); wire(null); }
else {
  build();
  canvas.addEventListener("webglcontextlost", () => location.reload());
  if (SHOT) {
    document.body.classList.add("shot"); const [yaw, pitch, dist, id, ox, oy, t] = SHOT.split(","); time = +t; focus = bodies[id] ? id : null; step(0);
    const p = focus ? bodies[focus].pos : [0, 0, 0]; Object.assign(cam, { yaw: +yaw + (focus ? Math.atan2(-p[0], -p[2]) : 0), pitch: +pitch, dist: +dist, ox: +ox, oy: +oy, tx: p[0], ty: 0, tz: p[2] }); camera(); draw();
  } else { step(0); requestAnimationFrame(t => { last = t; frame(t); }); route(); }
}
