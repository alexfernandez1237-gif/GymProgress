// Figura humana articulada y animada (SVG) que demuestra cada ejercicio.
// Motor propio: cinemática directa + IK de 2 huesos para manos/pies fijos.
// Convención de ángulos: grados, 0 = hacia abajo, 90 = hacia adelante (+x),
// 180 = hacia arriba, -90 = hacia atrás. La figura mira hacia la derecha.
import { exerciseRegions } from './anatomy.js';

const L = { torso: 50, neck: 9, head: 9, ua: 30, la: 28, th: 40, sh: 38, ft: 11 };
const FLOOR = 180;
const rad = d => (d * Math.PI) / 180;
const dirv = a => [Math.sin(rad(a)), Math.cos(rad(a))];
const add = (p, a, len) => { const [dx, dy] = dirv(a); return [p[0] + dx * len, p[1] + dy * len]; };
const ang = (from, to) => (Math.atan2(to[0] - from[0], to[1] - from[1]) * 180) / Math.PI;

// IK de dos huesos. bend +1 / -1 elige hacia qué lado se dobla la articulación.
function ik(root, target, a, b, bend) {
  let dx = target[0] - root[0], dy = target[1] - root[1];
  let d = Math.hypot(dx, dy);
  const maxd = a + b - 0.01, mind = Math.abs(a - b) + 0.01;
  const th = ang(root, target);
  d = Math.max(mind, Math.min(maxd, d));
  const al = (Math.acos((a * a + d * d - b * b) / (2 * a * d)) * 180) / Math.PI;
  const u = th + bend * al;
  const mid = add(root, u, a);
  return [u, ang(mid, target)];
}

// ---------- Resolución de una pose ----------
function solve(p) {
  const front = p.view === 'front';
  const hip = p.hip;
  const t = p.t ?? 180;
  const lift = p.lift || 0;
  const shoulder = add(hip, t, L.torso + lift);
  const neck = add(shoulder, t, L.neck);
  const head = add(neck, t + (p.headTilt || 0), L.head);
  const fwd = dirv(t - 90); // normal "hacia adelante" del torso
  const up = dirv(t);
  const local = rel => [shoulder[0] + rel[0] * fwd[0] + rel[1] * up[0], shoulder[1] + rel[0] * fwd[1] + rel[1] * up[1]];

  const sw = front ? 17 : 0, hw = front ? 9 : 0;
  const limbs = {};
  const side = (k, sgn) => {
    // brazo
    const sh = front ? [shoulder[0] + sgn * sw, shoulder[1] + 4] : [shoulder[0] + (k === 'f' ? -1.5 : 0), shoulder[1]];
    const aSpec = p['arm' + k] ?? p.arm;
    const hSpec = p['hand' + k] ?? p.hand;
    let ua, la;
    const ab = (p.armBend ?? -1) * (front ? sgn : 1);
    if (aSpec) [ua, la] = aSpec;
    else if (hSpec) {
      const tgt = hSpec.rel ? local(hSpec.rel) : hSpec;
      [ua, la] = ik(sh, front && hSpec.rel ? [tgt[0] + sgn * sw, tgt[1]] : tgt, L.ua, L.la, ab);
    } else [ua, la] = front ? [sgn * 8, sgn * 6] : [4, 10];
    const el = add(sh, ua, L.ua), hd = add(el, la, L.la);
    // pierna
    const hp = front ? [hip[0] + sgn * hw, hip[1]] : [hip[0] + (k === 'f' ? -1.5 : 0), hip[1]];
    const lSpec = p['leg' + k] ?? p.leg;
    const fSpec = p['foot' + k] ?? p.foot;
    let th, shn;
    const lb = (p.legBend ?? 1) * (front ? sgn : 1);
    if (lSpec) [th, shn] = lSpec;
    else if (fSpec) [th, shn] = ik(hp, fSpec, L.th, L.sh, lb);
    else [th, shn] = [0, 0];
    const kn = add(hp, th, L.th), an = add(kn, shn, L.sh);
    const fa = p['ft' + k] ?? p.ft ?? (front ? 0 : shn + 90);
    const toe = front ? [an[0] + sgn * 4, an[1] + 3] : add(an, fa, L.ft);
    limbs[k] = { sh, el, hd, hp, kn, an, toe };
  };
  if (front) { side('n', 1); side('f', -1); } else { side('f', 1); side('n', 1); }
  return { hip, shoulder, neck, head, limbs, front, local };
}

// ---------- Interpolación ----------
function lerp(a, b, k) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => lerp(v, b[i], k));
  if (a && b && typeof a === 'object') { const o = {}; for (const key of Object.keys(a)) o[key] = key in b ? lerp(a[key], b[key], k) : a[key]; return o; }
  return k < 0.5 ? a : b;
}
const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

function poseAt(tpl, time) {
  const fr = tpl.frames;
  if (fr.length === 1) return fr[0];
  const seq = tpl.loop ? fr : [...fr, ...fr.slice(1, -1).reverse()]; // ida y vuelta por defecto
  const n = tpl.loop ? seq.length : seq.length;
  const dur = tpl.dur || 2.4;
  const pos = ((time % dur) / dur) * n;
  const i = Math.floor(pos), k = pos - i;
  const a = seq[i % seq.length], b = seq[(i + 1) % seq.length];
  // pequeña pausa en cada extremo
  const kk = Math.min(1, Math.max(0, (k - 0.08) / 0.84));
  return lerp(a, b, tpl.linear ? kk : ease(kk));
}

// ---------- Dibujo ----------
const ln = (a, b, cls, w) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="${cls}" stroke-width="${w}"/>`;

function drawEq(eq, S, pose) {
  const out = [];
  const hand = k => S.limbs[k].hd;
  for (const e of eq || []) {
    switch (e.t) {
      case 'bench': out.push(`<rect x="${e.x1}" y="${e.y}" width="${e.x2 - e.x1}" height="7" rx="3" class="eq-s"/><line x1="${e.x1 + 8}" y1="${e.y + 7}" x2="${e.x1 + 8}" y2="${FLOOR}" class="eq-l"/><line x1="${e.x2 - 8}" y1="${e.y + 7}" x2="${e.x2 - 8}" y2="${FLOOR}" class="eq-l"/>`); break;
      case 'incline': out.push(`<line x1="${e.a[0]}" y1="${e.a[1]}" x2="${e.b[0]}" y2="${e.b[1]}" class="eq-l" stroke-width="7"/><line x1="${e.b[0]}" y1="${e.b[1]}" x2="${e.b[0] + 30}" y2="${e.b[1]}" class="eq-l" stroke-width="7"/><line x1="${e.b[0] + 10}" y1="${e.b[1]}" x2="${e.b[0] + 10}" y2="${FLOOR}" class="eq-l"/>`); break;
      case 'seat': out.push(`<line x1="${e.x1}" y1="${e.y}" x2="${e.x2}" y2="${e.y}" class="eq-l" stroke-width="7"/><line x1="${(e.x1 + e.x2) / 2}" y1="${e.y}" x2="${(e.x1 + e.x2) / 2}" y2="${FLOOR}" class="eq-l"/>${e.back ? `<line x1="${e.x1}" y1="${e.y}" x2="${e.back[0]}" y2="${e.back[1]}" class="eq-l" stroke-width="7"/>` : ''}`); break;
      case 'box': out.push(`<rect x="${e.x1}" y="${e.y}" width="${e.x2 - e.x1}" height="${FLOOR - e.y}" rx="3" class="eq-s"/>`); break;
      case 'bar': out.push(`<line x1="${e.x1}" y1="${e.y}" x2="${e.x2}" y2="${e.y}" class="eq-l" stroke-width="4"/><line x1="${e.x1}" y1="${e.y}" x2="${e.x1}" y2="${FLOOR}" class="eq-l" stroke-width="3"/>`); break;
      case 'parallel': out.push(`<line x1="${e.x1}" y1="${e.y}" x2="${e.x2}" y2="${e.y}" class="eq-l" stroke-width="5"/><line x1="${e.x2 - 6}" y1="${e.y}" x2="${e.x2 - 6}" y2="${FLOOR}" class="eq-l" stroke-width="3"/>`); break;
      case 'cable': {
        const ks = e.k || ['n'];
        for (const k of ks) out.push(`<line x1="${e.from[0]}" y1="${e.from[1]}" x2="${hand(k)[0].toFixed(1)}" y2="${hand(k)[1].toFixed(1)}" class="eq-c"/>`);
        out.push(`<circle cx="${e.from[0]}" cy="${e.from[1]}" r="4" class="eq-s"/>`);
        if (e.from2) out.push(`<line x1="${e.from2[0]}" y1="${e.from2[1]}" x2="${hand('f')[0].toFixed(1)}" y2="${hand('f')[1].toFixed(1)}" class="eq-c"/><circle cx="${e.from2[0]}" cy="${e.from2[1]}" r="4" class="eq-s"/>`);
        break;
      }
      case 'pad': { const p = e.at === 'ankle' ? S.limbs.n.an : e.at === 'knee' ? S.limbs.n.kn : S.hip; out.push(`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="6" class="eq-s"/>`); break; }
      case 'platform': { const a = S.limbs.n.an; out.push(`<line x1="${(a[0] - 12).toFixed(1)}" y1="${(a[1] - 14).toFixed(1)}" x2="${(a[0] + 10).toFixed(1)}" y2="${(a[1] + 12).toFixed(1)}" class="eq-l" stroke-width="6"/>`); break; }
      case 'treadmill': out.push(`<rect x="40" y="${FLOOR - 6}" width="130" height="8" rx="4" class="eq-s"/><line x1="160" y1="${FLOOR - 6}" x2="170" y2="70" class="eq-l" stroke-width="4"/>`); break;
      case 'bike': out.push(`<line x1="86" y1="112" x2="115" y2="150" class="eq-l" stroke-width="5"/><line x1="115" y1="150" x2="146" y2="96" class="eq-l" stroke-width="5"/><line x1="78" y1="110" x2="96" y2="110" class="eq-l" stroke-width="6"/><line x1="140" y1="92" x2="152" y2="90" class="eq-l" stroke-width="6"/><circle cx="115" cy="150" r="15" class="eq-c"/><rect x="80" y="${FLOOR - 4}" width="80" height="5" class="eq-s"/>`); break;
      case 'rail': out.push(`<rect x="40" y="${FLOOR - 8}" width="130" height="6" rx="3" class="eq-s"/><circle cx="170" cy="140" r="16" class="eq-c"/>`); break;
      case 'rope': { const a = hand('n'), c = pose.rope || [100, 200]; out.push(`<path d="M${(a[0] - 4).toFixed(1)} ${a[1].toFixed(1)} Q${c[0]} ${c[1]} ${(a[0] + 4).toFixed(1)} ${a[1].toFixed(1)}" class="eq-c" fill="none"/>`); break; }
    }
  }
  return out.join('');
}

function drawHold(hold, S) {
  if (!hold) return '';
  const ks = S.front ? ['n', 'f'] : ['n'];
  const h = k => S.limbs[k].hd;
  const o = [];
  if (hold === 'barbell') {
    if (S.front) { const a = h('f'), b = h('n'); o.push(`<line x1="${a[0] - 30}" y1="${a[1]}" x2="${b[0] + 30}" y2="${b[1]}" class="eq-l" stroke-width="3"/><rect x="${a[0] - 36}" y="${a[1] - 14}" width="7" height="28" rx="2" class="eq-w"/><rect x="${b[0] + 29}" y="${b[1] - 14}" width="7" height="28" rx="2" class="eq-w"/>`); }
    else { const a = h('n'); o.push(`<circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="13" class="eq-w"/><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="3" class="eq-hub"/>`); }
  }
  for (const k of (hold === 'barbell' ? [] : hold === 'single' ? ['n'] : S.front ? ks : ['f', 'n'])) {
    const a = h(k);
    if (hold === 'dumbbell' || hold === 'single') o.push(`<rect x="${(a[0] - 8).toFixed(1)}" y="${(a[1] - 3).toFixed(1)}" width="16" height="6" rx="2" class="eq-w${k === 'f' && !S.front ? ' far' : ''}"/><rect x="${(a[0] - 9).toFixed(1)}" y="${(a[1] - 5).toFixed(1)}" width="5" height="10" rx="2" class="eq-w${k === 'f' && !S.front ? ' far' : ''}"/><rect x="${(a[0] + 4).toFixed(1)}" y="${(a[1] - 5).toFixed(1)}" width="5" height="10" rx="2" class="eq-w${k === 'f' && !S.front ? ' far' : ''}"/>`);
    if (hold === 'kb') o.push(`<circle cx="${a[0].toFixed(1)}" cy="${(a[1] + 9).toFixed(1)}" r="8" class="eq-w"/><circle cx="${a[0].toFixed(1)}" cy="${(a[1] + 2).toFixed(1)}" r="4" fill="none" class="eq-c"/>`);
    if (hold === 'wheel') o.push(`<circle cx="${a[0].toFixed(1)}" cy="${(a[1] + 3).toFixed(1)}" r="8" class="eq-w"/>`);
  }
  return o.join('');
}

// ---------- Dibujo anatómico ----------
const f1 = n => n.toFixed(1);
const pt = p => `${f1(p[0])} ${f1(p[1])}`;
const lerpP = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// Segmento corporal ahusado de a → b. rn / rm: radio a mitad del segmento del lado +n / −n
// (n = normal izquierda de la dirección a→b). tm: posición del "vientre" muscular.
function shape(a, b, ra, rb, rn = (ra + rb) / 2, rm = rn, tm = 0.45, cls = 'bd') {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 0.001;
  const nx = -dy / len, ny = dx / len;
  const off = (p, r) => [p[0] + nx * r, p[1] + ny * r];
  const m = lerpP(a, b, tm);
  const p1 = off(a, ra), p2 = off(b, rb), p3 = off(b, -rb), p4 = off(a, -ra);
  const c1 = off(m, 2 * rn - (ra + rb) / 2), c2 = off(m, -(2 * rm - (ra + rb) / 2));
  return `<path d="M${pt(p1)} Q${pt(c1)} ${pt(p2)} A${f1(rb)} ${f1(rb)} 0 0 0 ${pt(p3)} Q${pt(c2)} ${pt(p4)} A${f1(ra)} ${f1(ra)} 0 0 0 ${pt(p1)}Z" class="${cls}"/>`;
}

// Músculo sobre un segmento: tramo [t0,t1], desplazado `off` hacia la normal (+n), ancho r
function muscle(a, b, t0, t1, off, r0, r1, cls) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 0.001;
  const nx = -dy / len, ny = dx / len;
  const A = lerpP(a, b, t0), B = lerpP(a, b, t1);
  const sh = p => [p[0] + nx * off, p[1] + ny * off];
  return shape(sh(A), sh(B), r0, r1, (r0 + r1) / 2 + 1, (r0 + r1) / 2 + 1, 0.45, cls);
}
const circ = (p, r, cls) => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" class="${cls}"/>`;

function muscleClass(hi) {
  return r => hi.p.has(r) ? 'mu-p' : hi.s.has(r) ? 'mu-s' : '';
}

function render(tpl, pose, hi) {
  const S = solve(pose);
  const mc = muscleClass(hi);
  const front = S.front;
  const o = [];
  // En vista lateral, "−n" de un miembro colgando es el frente; para el torso (hip→hombro) "+n" es el frente.
  const leg = k => {
    const l = S.limbs[k], far = k === 'f' && !front, b = far ? 'bd bd-f' : 'bd';
    const s = [];
    s.push(shape(l.hp, l.kn, 8.6, 5.6, front ? 8.6 : 8.4, front ? 8.6 : 9.6, 0.4, b));
    const q = mc('quads'), h = mc('hamstrings'), ad = mc('adductors');
    if (front) {
      if (q) s.push(muscle(l.hp, l.kn, 0.1, 0.85, 0, 5, 3.4, q));
      if (ad) s.push(muscle(l.hp, l.kn, 0.08, 0.55, k === 'n' ? -4 : 4, 2.6, 1.6, ad));
    } else {
      if (q) s.push(muscle(l.hp, l.kn, 0.12, 0.86, -3, 4.6, 3, q));
      if (h) s.push(muscle(l.hp, l.kn, 0.14, 0.84, 3.2, 4.2, 2.8, h));
      if (ad && !q) s.push(muscle(l.hp, l.kn, 0.1, 0.6, 0, 3, 2, ad));
    }
    s.push(shape(l.kn, l.an, 5.4, 3.2, front ? 5.4 : 6.8, front ? 5.4 : 4.6, 0.32, b));
    const gl = mc('glutes');
    if (gl && !front) s.push(muscle(l.hp, l.kn, -0.14, 0.3, 4.2, 5.6, 4.4, gl));
    const cv = mc('calves');
    if (cv) s.push(front ? muscle(l.kn, l.an, 0.1, 0.55, 0, 3.4, 2.4, cv) : muscle(l.kn, l.an, 0.08, 0.55, 3, 3.6, 2.2, cv));
    s.push(shape(l.an, l.toe, 3.2, 2.4, 3, 3, 0.5, b));
    return s.join('');
  };
  const arm = k => {
    const l = S.limbs[k], far = k === 'f' && !front, b = far ? 'bd bd-f' : 'bd';
    const s = [];
    s.push(shape(l.sh, l.el, 5.6, 3.8, 5.4, 5.4, 0.45, b));
    const bi = mc('biceps'), tr = mc('triceps');
    if (front) { if (bi) s.push(muscle(l.sh, l.el, 0.25, 0.85, 0, 3.2, 2.4, bi)); }
    else {
      if (bi) s.push(muscle(l.sh, l.el, 0.25, 0.86, -1.8, 3, 2.2, bi));
      if (tr) s.push(muscle(l.sh, l.el, 0.15, 0.85, 1.9, 3, 2.2, tr));
    }
    s.push(shape(l.el, l.hd, 4, 2.8, 4.6, 4.4, 0.35, b));
    const fa = mc('forearms');
    if (fa) s.push(muscle(l.el, l.hd, 0.08, 0.65, 0, 3, 2, fa));
    s.push(circ(l.hd, 3.4, b));
    const dl = mc('delts');
    if (dl) s.push(muscle(l.sh, l.el, -0.12, 0.32, 0, 5.2, 3.6, dl));
    return s.join('');
  };
  const torso = () => {
    const s = [];
    const hp = S.hip, sh = S.shoulder;
    if (front) {
      s.push(shape(hp, sh, 12, 16, 13, 13, 0.6, 'bd'));
      const ch = mc('chest'), ab = mc('abs'), ob = mc('obliques'), tp = mc('traps');
      if (tp) s.push(shape(lerpP(hp, sh, 0.98), S.neck, 7, 3, 5, 5, 0.5, tp));
      if (ch) { s.push(muscle(hp, sh, 0.66, 0.9, 6, 5.5, 5, ch), muscle(hp, sh, 0.66, 0.9, -6, 5.5, 5, ch)); }
      if (ab) s.push(muscle(hp, sh, 0.12, 0.6, 0, 4.4, 4, ab));
      if (ob) { s.push(muscle(hp, sh, 0.15, 0.55, 8.5, 2.2, 2.4, ob), muscle(hp, sh, 0.15, 0.55, -8.5, 2.2, 2.4, ob)); }
    } else {
      s.push(shape(hp, sh, 9.2, 10.2, 10.6, 9.8, 0.62, 'bd'));
      const ch = mc('chest'), ab = mc('abs'), ob = mc('obliques'), lt = mc('lats'), lb = mc('lowerback'), tp = mc('traps');
      // +n = frente del torso en vista lateral
      if (ch) s.push(muscle(hp, sh, 0.6, 0.92, 5.2, 4.6, 5, ch));
      if (ab) s.push(muscle(hp, sh, 0.12, 0.56, 5.4, 3.4, 3.6, ab));
      if (ob) s.push(muscle(hp, sh, 0.18, 0.55, 1.5, 3.4, 3.6, ob));
      if (lt) s.push(muscle(hp, sh, 0.42, 0.86, -4.2, 4, 5, lt));
      if (lb) s.push(muscle(hp, sh, 0.08, 0.42, -5.2, 3.2, 3.2, lb));
      if (tp) s.push(muscle(hp, sh, 0.84, 1.08, -3.5, 3.6, 3.6, tp));
    }
    s.push(shape(sh, S.neck, 4.6, 4, 4.4, 4.4, 0.5, 'bd'));
    s.push(circ(S.head, 8.6, 'bd'));
    return s.join('');
  };
  o.push(`<line x1="-100" y1="${FLOOR}" x2="300" y2="${FLOOR}" class="floor"/>`);
  o.push(drawEq(tpl.eqBack, S, pose));
  if (front) o.push(leg('f'), leg('n'), torso(), arm('f'), arm('n'));
  else o.push(leg('f'), arm('f'), drawEq(tpl.eqMid, S, pose), torso(), leg('n'), arm('n'));
  o.push(drawEq(tpl.eq, S, pose), drawHold(tpl.hold, S));
  return o.join('');
}

// ---------- Plantillas de movimiento ----------
const ST = { hip: [100, 98], t: 180, footn: [102, 176], footf: [98, 176] };
const S2 = (o) => ({ ...ST, ...o });
const SEATED_LP = { t: 175, legn: [90, 0], legf: [90, 0] };

const T = {
  squat: { hold: 'barbell', frames: [S2({ hand: { rel: [-7, 3] } }), S2({ hip: [78, 134], t: 140, hand: { rel: [-7, 3] } })] },
  front_squat: { hold: 'barbell', frames: [S2({ hand: { rel: [10, -2] }, armBend: 1 }), S2({ hip: [82, 136], t: 158, hand: { rel: [10, -2] }, armBend: 1 })] },
  goblet: { hold: 'single', frames: [S2({ hand: { rel: [13, -14] } }), S2({ hip: [82, 137], t: 152, hand: { rel: [13, -14] } })] },
  bw_squat: { frames: [S2({ arm: [92, 92] }), S2({ hip: [80, 136], t: 145, arm: [96, 96] })] },
  jump_squat: { loop: true, dur: 1.8, frames: [S2({ arm: [10, 10] }), S2({ hip: [80, 134], t: 145, arm: [-30, -20] }), S2({ hip: [100, 82], footn: [102, 160], footf: [98, 160], arm: [150, 160] }), S2({ arm: [10, 10] })] },
  pistol: { frames: [S2({ arm: [92, 92], legf: [20, 20] }), S2({ hip: [80, 140], t: 140, footn: [100, 176], arm: [95, 95], legf: [85, 88] })] },
  leg_press: { eqBack: [{ t: 'seat', x1: 66, x2: 100, y: 150, back: [38, 104] }], eq: [{ t: 'platform' }], frames: [{ hip: [92, 140], t: -128, arm: [-10, 30], foot: [150, 92] }, { hip: [92, 140], t: -128, arm: [-10, 30], foot: [126, 110], legBend: 1 }] },
  lunge: { hold: 'dumbbell', frames: [{ hip: [100, 103], t: 180, footn: [126, 176], footf: [74, 176], arm: [0, 0] }, { hip: [100, 137], t: 177, footn: [126, 176], footf: [74, 176], arm: [0, 0] }] },
  bulgarian: { hold: 'dumbbell', eqBack: [{ t: 'bench', x1: 30, x2: 72, y: 140 }], frames: [{ hip: [104, 104], t: 180, footn: [120, 176], footf: [60, 138], arm: [0, 0] }, { hip: [100, 138], t: 172, footn: [120, 176], footf: [60, 138], arm: [0, 0] }] },
  step_up: { hold: 'dumbbell', eqBack: [{ t: 'box', x1: 108, x2: 156, y: 144 }], frames: [{ hip: [100, 112], t: 172, footn: [128, 140], footf: [90, 176], arm: [0, 0] }, { hip: [124, 66], t: 180, footn: [128, 140], footf: [118, 128], arm: [0, 0] }] },
  deadlift: { hold: 'barbell', frames: [{ hip: [76, 124], t: 118, footn: [104, 176], footf: [100, 176], hand: [108, 156] }, S2({ footn: [104, 176], footf: [100, 176], hand: [104, 106] })] },
  rdl: { hold: 'barbell', frames: [S2({ footn: [104, 176], footf: [100, 176], hand: [104, 106] }), { hip: [84, 101], t: 102, footn: [104, 176], footf: [100, 176], hand: [112, 152] }] },
  rdl_db: { hold: 'dumbbell', frames: [S2({ footn: [104, 176], footf: [100, 176], hand: [104, 106] }), { hip: [84, 101], t: 102, footn: [104, 176], footf: [100, 176], hand: [112, 152] }] },
  good_morning: { hold: 'barbell', frames: [S2({ hand: { rel: [-7, 3] } }), { hip: [86, 101], t: 100, footn: [104, 176], footf: [100, 176], hand: { rel: [-7, 3] } }] },
  sumo: { hold: 'barbell', frames: [{ hip: [86, 128], t: 140, footn: [108, 176], footf: [96, 176], hand: [106, 156] }, S2({ hand: [104, 106] })] },
  kb_swing: { hold: 'kb', frames: [{ hip: [84, 106], t: 118, footn: [104, 176], footf: [100, 176], hand: [100, 140] }, S2({ footn: [104, 176], footf: [100, 176], hand: [156, 62], armBend: 1 })], dur: 1.6 },
  hip_thrust: { hold: 'barbell', eqBack: [{ t: 'bench', x1: 36, x2: 80, y: 130 }], frames: [{ hip: [112, 160], t: -134, foot: [152, 176], hand: [114, 150] }, { hip: [112, 128], t: -90, foot: [152, 176], hand: [114, 118] }] },
  bridge: { frames: [{ hip: [112, 170], t: -90, foot: [150, 176], hand: [100, 174] }, { hip: [112, 148], t: -113, foot: [150, 176], hand: [100, 174] }] },
  hip_thrust_db: { hold: 'single', eqBack: [{ t: 'bench', x1: 36, x2: 80, y: 130 }], frames: [{ hip: [112, 160], t: -134, foot: [152, 176], hand: [114, 150] }, { hip: [112, 128], t: -90, foot: [152, 176], hand: [114, 118] }] },
  kickback_cable: { eqBack: [{ t: 'cable', from: [40, 174] }], frames: [{ hip: [100, 100], t: 168, footn: [104, 176], legf: [0, 0], hand: [122, 70] }, { hip: [100, 100], t: 160, footn: [104, 176], legf: [-50, -40], hand: [122, 70] }] },
  nordic: { eq: [{ t: 'pad', at: 'knee' }], frames: [{ hip: [100, 130], t: 180, leg: [0, -90], arm: [90, 100] }, { hip: [134.6, 150], t: 120, leg: [-60, -90], arm: [100, 120] }] },
  leg_curl: { eqBack: [{ t: 'bench', x1: 40, x2: 150, y: 138 }], eq: [{ t: 'pad', at: 'ankle' }], frames: [{ hip: [110, 130], t: -90, leg: [90, 90], hand: [52, 144] }, { hip: [110, 130], t: -90, leg: [90, 205], hand: [52, 144] }] },
  leg_ext: { eqBack: [{ t: 'seat', x1: 70, x2: 120, y: 146, back: [66, 92] }], eq: [{ t: 'pad', at: 'ankle' }], frames: [{ hip: [86, 140], t: 175, leg: [90, -8], arm: [10, 20] }, { hip: [86, 140], t: 175, leg: [90, 85], arm: [10, 20] }] },
  calf: { frames: [S2({ ft: 90, arm: [0, 0] }), S2({ hip: [100, 90], footn: [102, 168], footf: [98, 168], ft: 55, arm: [0, 0] })], dur: 1.6 },
  bench: { hold: 'barbell', eqBack: [{ t: 'bench', x1: 56, x2: 148, y: 140 }], frames: [{ hip: [122, 134], t: -90, foot: [146, 176], hand: [80, 80] }, { hip: [122, 134], t: -90, foot: [146, 176], hand: [82, 118], armBend: 1 }] },
  bench_db: { hold: 'dumbbell', eqBack: [{ t: 'bench', x1: 56, x2: 148, y: 140 }], frames: [{ hip: [122, 134], t: -90, foot: [146, 176], hand: [80, 80] }, { hip: [122, 134], t: -90, foot: [146, 176], hand: [82, 120], armBend: 1 }] },
  incline: { hold: 'barbell', eqBack: [{ t: 'incline', a: [54, 92], b: [112, 146] }], frames: [{ hip: [112, 140], t: -130, foot: [152, 176], hand: [92, 54] }, { hip: [112, 140], t: -130, foot: [152, 176], hand: [90, 100], armBend: 1 }] },
  incline_db: { hold: 'dumbbell', eqBack: [{ t: 'incline', a: [54, 92], b: [112, 146] }], frames: [{ hip: [112, 140], t: -130, foot: [152, 176], hand: [92, 54] }, { hip: [112, 140], t: -130, foot: [152, 176], hand: [90, 100], armBend: 1 }] },
  chest_press_m: { eqBack: [{ t: 'seat', x1: 70, x2: 110, y: 146, back: [66, 84] }], frames: [{ hip: [84, 140], t: 178, legn: [90, 0], legf: [90, 0], hand: [140, 94] }, { hip: [84, 140], t: 178, legn: [90, 0], legf: [90, 0], hand: [108, 96] }] },
  skull: { hold: 'barbell', eqBack: [{ t: 'bench', x1: 56, x2: 148, y: 140 }], frames: [{ hip: [122, 134], t: -90, foot: [146, 176], arm: [188, 180] }, { hip: [122, 134], t: -90, foot: [146, 176], arm: [192, 265] }] },
  fly_cable: { eqBack: [{ t: 'cable', from: [192, 28], from2: [8, 28] }], frames: [{ view: 'front', hip: [100, 98], t: 180, footn: [112, 176], footf: [88, 176], handn: [170, 46], handf: [30, 46] }, { view: 'front', hip: [100, 98], t: 180, footn: [112, 176], footf: [88, 176], handn: [104, 86], handf: [96, 86] }] },
  fly: { hold: 'dumbbell', frames: [{ view: 'front', hip: [100, 98], t: 180, footn: [112, 176], footf: [88, 176], handn: [168, 60], handf: [32, 60] }, { view: 'front', hip: [100, 98], t: 180, footn: [112, 176], footf: [88, 176], handn: [104, 64], handf: [96, 64] }] },
  pushup: { frames: [{ hip: [89.5, 140.7], t: 117, foot: [20, 176], hand: [134, 176], armBend: 1 }, { hip: [97.8, 168], t: 95, foot: [20, 176], hand: [134, 176], armBend: 1 }] },
  pushup_incline: { eqBack: [{ t: 'box', x1: 128, x2: 170, y: 136 }], frames: [{ hip: [86, 128], t: 124, foot: [30, 176], hand: [146, 136], armBend: 1 }, { hip: [94, 140], t: 106, foot: [30, 176], hand: [146, 136], armBend: 1 }] },
  pushup_decline: { eqBack: [{ t: 'box', x1: 8, x2: 44, y: 146 }], frames: [{ hip: [92, 128], t: 108, foot: [30, 146], hand: [140, 176], armBend: 1 }, { hip: [98, 150], t: 88, foot: [30, 146], hand: [140, 176], armBend: 1 }] },
  pike: { frames: [{ hip: [88, 102], t: 40, foot: [64, 176], hand: [128, 176], armBend: 1 }, { hip: [92, 104], t: 20, foot: [64, 176], hand: [128, 176], armBend: 1 }] },
  dips: { eqBack: [{ t: 'parallel', x1: 70, x2: 130, y: 110 }], frames: [{ hip: [100, 104], t: 178, leg: [12, -60], hand: [104, 110] }, { hip: [96, 138], t: 162, leg: [12, -60], hand: [104, 110] }] },
  bench_dips: { eqBack: [{ t: 'bench', x1: 30, x2: 80, y: 130 }], frames: [{ hip: [80, 126], t: 175, foot: [140, 176], hand: [72, 130] }, { hip: [82, 152], t: 175, foot: [140, 176], hand: [72, 130] }] },
  ohp: { hold: 'barbell', frames: [S2({ hand: { rel: [9, 0] }, armBend: -1 }), S2({ hand: { rel: [3, 56] } })] },
  ohp_db: { hold: 'dumbbell', frames: [S2({ hand: { rel: [6, 2] } }), S2({ hand: { rel: [3, 56] } })] },
  ohp_seated: { hold: 'dumbbell', eqBack: [{ t: 'seat', x1: 70, x2: 110, y: 146, back: [68, 86] }], frames: [{ hip: [86, 140], t: 178, legn: [90, 0], legf: [90, 0], hand: { rel: [6, 2] } }, { hip: [86, 140], t: 178, legn: [90, 0], legf: [90, 0], hand: { rel: [3, 56] } }] },
  lateral: { hold: 'dumbbell', frames: [{ view: 'front', hip: [100, 98], t: 180, footn: [110, 176], footf: [90, 176], armn: [10, 6], armf: [-10, -6] }, { view: 'front', hip: [100, 98], t: 180, footn: [110, 176], footf: [90, 176], armn: [88, 92], armf: [-88, -92] }] },
  lateral_cable: { eqBack: [{ t: 'cable', from: [60, 174], k: ['n'] }], frames: [{ view: 'front', hip: [100, 98], t: 180, footn: [110, 176], footf: [90, 176], armn: [-10, -14], armf: [-10, -6] }, { view: 'front', hip: [100, 98], t: 180, footn: [110, 176], footf: [90, 176], armn: [88, 92], armf: [-10, -6] }] },
  front_raise: { hold: 'dumbbell', frames: [S2({ arm: [6, 6] }), S2({ arm: [96, 96] })] },
  reverse_fly: { hold: 'dumbbell', frames: [{ view: 'front', hip: [100, 98], t: 180, footn: [110, 176], footf: [90, 176], armn: [20, 14], armf: [-20, -14] }, { view: 'front', hip: [100, 98], t: 180, footn: [110, 176], footf: [90, 176], armn: [100, 96], armf: [-100, -96] }] },
  face_pull: { eqBack: [{ t: 'cable', from: [194, 34] }], frames: [S2({ hand: [152, 42], armBend: 1 }), S2({ hand: [114, 30], armBend: 1 })] },
  shrug: { hold: 'dumbbell', frames: [S2({ arm: [2, 2] }), S2({ arm: [2, 2], lift: 6 })], dur: 1.6 },
  pullup: { eqBack: [{ t: 'bar', x1: 60, x2: 160, y: 22 }], frames: [{ hip: [100, 132], t: 180, leg: [8, -30], hand: [106, 22] }, { hip: [100, 92], t: 172, leg: [12, -40], hand: [106, 22] }] },
  pulldown: { eqBack: [{ t: 'seat', x1: 70, x2: 110, y: 146 }, { t: 'cable', from: [108, 2] }], frames: [{ hip: [88, 140], t: 172, legn: [90, 0], legf: [90, 0], hand: [104, 38] }, { hip: [88, 140], t: 165, legn: [90, 0], legf: [90, 0], hand: [116, 92] }] },
  row_bb: { hold: 'barbell', frames: [{ hip: [84, 102], t: 115, footn: [104, 176], footf: [100, 176], hand: [124, 140] }, { hip: [84, 102], t: 115, footn: [104, 176], footf: [100, 176], hand: [112, 108] }] },
  row_db: { hold: 'single', eqBack: [{ t: 'bench', x1: 130, x2: 192, y: 150 }], frames: [{ hip: [84, 108], t: 95, footn: [104, 176], footf: [96, 176], handn: [134, 166], handf: [156, 150] }, { hip: [84, 108], t: 97, footn: [104, 176], footf: [96, 176], handn: [116, 120], handf: [156, 150] }] },
  row_cable: { eqBack: [{ t: 'cable', from: [196, 150] }], frames: [{ hip: [70, 160], t: 160, foot: [140, 160], hand: [128, 118] }, { hip: [70, 160], t: 186, foot: [140, 160], hand: [92, 122] }] },
  row_machine: { eqBack: [{ t: 'seat', x1: 56, x2: 96, y: 150 }], frames: [{ hip: [78, 144], t: 178, legn: [90, 0], legf: [90, 0], hand: [134, 104] }, { hip: [78, 144], t: 182, legn: [90, 0], legf: [90, 0], hand: [104, 106] }] },
  inv_row: { eqBack: [{ t: 'bar', x1: 120, x2: 180, y: 104 }], frames: [{ hip: [99.8, 166.3], t: 97, foot: [22, 176], hand: [150, 104] }, { hip: [93.9, 144.3], t: 114, foot: [22, 176], hand: [150, 104] }] },
  pullover: { eqBack: [{ t: 'cable', from: [192, 8] }], frames: [{ hip: [96, 100], t: 160, footn: [104, 176], footf: [96, 176], hand: [164, 30] }, { hip: [96, 100], t: 160, footn: [104, 176], footf: [96, 176], hand: [120, 108] }] },
  hyperext: { eqBack: [{ t: 'bench', x1: 84, x2: 112, y: 126 }], frames: [{ hip: [100, 120], t: 20, foot: [62, 168], hand: { rel: [8, -16] } }, { hip: [100, 120], t: 104, foot: [62, 168], hand: { rel: [8, -16] } }] },
  superman: { frames: [{ hip: [112, 170], t: -90, leg: [90, 90], arm: [-90, -90] }, { hip: [112, 170], t: -102, leg: [102, 102], arm: [-104, -104] }], dur: 2 },
  dead_bug: { frames: [{ hip: [112, 170], t: -90, leg: [180, 90], arm: [180, 180] }, { hip: [112, 170], t: -90, legn: [100, 98], legf: [180, 90], armn: [180, 180], armf: [-100, -100] }] },
  plank: { frames: [{ hip: [77.5, 156.5], t: 104.5, foot: [2, 176], arm: [0, 90] }, { hip: [77.5, 153], t: 107, foot: [2, 176], arm: [0, 90] }], dur: 3 },
  side_plank: { frames: [{ hip: [77.5, 150], t: 104.5, foot: [2, 176], arm: [0, 90], armf: [160, 160] }, { hip: [77.5, 146], t: 107, foot: [2, 176], arm: [0, 90], armf: [170, 170] }], dur: 3 },
  climbers: { loop: true, dur: 1, frames: [{ hip: [89.5, 140.7], t: 117, footn: [100, 166], footf: [20, 176], hand: [134, 176], armBend: 1 }, { hip: [89.5, 140.7], t: 117, footn: [20, 176], footf: [100, 166], hand: [134, 176], armBend: 1 }] },
  crunch: { frames: [{ hip: [112, 170], t: -90, foot: [150, 176], hand: { rel: [-2, 16] }, armBend: 1 }, { hip: [112, 170], t: -122, foot: [150, 176], hand: { rel: [-2, 16] }, armBend: 1 }] },
  leg_raise: { eqBack: [{ t: 'bar', x1: 60, x2: 160, y: 22 }], frames: [{ hip: [100, 132], t: 180, leg: [2, 2], hand: [104, 22] }, { hip: [96, 132], t: 176, leg: [95, 95], hand: [104, 22] }] },
  ab_wheel: { hold: 'wheel', frames: [{ hip: [60, 130], t: 150, leg: [0, -90], hand: [110, 162] }, { hip: [90.6, 144.3], t: 104, leg: [-50, -90], hand: [170, 162] }] },
  twist: { hold: 'single', frames: [{ hip: [100, 166], t: 158, legn: [110, 60], legf: [110, 60], hand: { rel: [16, -24] } }, { hip: [100, 166], t: 158, legn: [110, 60], legf: [110, 60], hand: { rel: [10, -30] } }], dur: 1.4 },
  pallof: { eqBack: [{ t: 'cable', from: [196, 82] }], frames: [S2({ hand: { rel: [10, -16] } }), S2({ hand: [154, 82], armBend: 1 })] },
  cable_crunch: { eqBack: [{ t: 'cable', from: [116, 2] }], frames: [{ hip: [100, 132], t: 172, leg: [0, -90], hand: { rel: [2, 14] }, armBend: 1 }, { hip: [100, 132], t: 100, leg: [0, -90], hand: { rel: [2, 14] }, armBend: 1 }] },
  curl: { hold: 'barbell', frames: [S2({ arm: [2, 4] }), S2({ arm: [-6, 158] })], dur: 2 },
  curl_db: { hold: 'dumbbell', frames: [S2({ arm: [2, 4] }), S2({ arm: [-6, 158] })], dur: 2 },
  curl_cable: { eqBack: [{ t: 'cable', from: [150, 176] }], frames: [S2({ arm: [2, 8] }), S2({ arm: [-6, 158] })], dur: 2 },
  preacher: { hold: 'barbell', eqBack: [{ t: 'seat', x1: 70, x2: 104, y: 146 }], eqMid: [{ t: 'incline', a: [104, 92], b: [128, 120] }], frames: [{ hip: [88, 140], t: 175, legn: [90, 0], legf: [90, 0], arm: [45, 40] }, { hip: [88, 140], t: 175, legn: [90, 0], legf: [90, 0], arm: [45, 165] }], dur: 2 },
  curl_incline: { hold: 'dumbbell', eqBack: [{ t: 'incline', a: [64, 76], b: [100, 146] }], frames: [{ hip: [98, 140], t: -158, foot: [146, 176], arm: [-12, -8] }, { hip: [98, 140], t: -158, foot: [146, 176], arm: [-12, 150] }], dur: 2 },
  pushdown: { eqBack: [{ t: 'cable', from: [126, 2] }], frames: [S2({ arm: [6, 128] }), S2({ arm: [4, 6] })], dur: 2 },
  oh_ext: { hold: 'single', frames: [S2({ arm: [176, -20] }), S2({ arm: [176, -182] })], dur: 2 },
  kickback: { hold: 'dumbbell', frames: [{ hip: [86, 104], t: 112, footn: [104, 176], footf: [96, 176], arm: [-60, 0] }, { hip: [86, 104], t: 112, footn: [104, 176], footf: [96, 176], arm: [-62, -66] }], dur: 2 },
  wrist_curl: { hold: 'dumbbell', eqBack: [{ t: 'seat', x1: 70, x2: 110, y: 146 }], frames: [{ hip: [88, 140], t: 160, legn: [90, 0], legf: [90, 0], arm: [20, 100] }, { hip: [88, 140], t: 160, legn: [90, 0], legf: [90, 0], arm: [20, 125] }], dur: 1.4 },
  run: { loop: true, dur: 0.9, eqBack: [{ t: 'treadmill' }], frames: [{ hip: [100, 96], t: 172, legn: [35, -10], legf: [-28, -70], armn: [-35, 60], armf: [35, 110] }, { hip: [100, 99], t: 172, legn: [-28, -70], legf: [35, -10], armn: [35, 110], armf: [-35, 60] }] },
  walk: { loop: true, dur: 1.2, frames: [{ hip: [100, 98], t: 178, legn: [20, 5], legf: [-18, -30], armn: [-18, 0], armf: [18, 40] }, { hip: [100, 99], t: 178, legn: [-18, -30], legf: [20, 5], armn: [18, 40], armf: [-18, 0] }] },
  walk_out: { loop: true, dur: 1.2, frames: [{ hip: [100, 98], t: 178, legn: [20, 5], legf: [-18, -30], armn: [-18, 0], armf: [18, 40] }, { hip: [100, 99], t: 178, legn: [-18, -30], legf: [20, 5], armn: [18, 40], armf: [-18, 0] }] },
  farmer: { hold: 'dumbbell', loop: true, dur: 1.2, frames: [{ hip: [100, 98], t: 180, legn: [18, 5], legf: [-16, -28], arm: [2, 2] }, { hip: [100, 99], t: 180, legn: [-16, -28], legf: [18, 5], arm: [2, 2] }] },
  bike: { loop: true, linear: true, dur: 1.1, eqBack: [{ t: 'bike' }], frames: [
    { hip: [88, 108], t: 150, footn: [129, 150], footf: [101, 150], hand: [146, 94] },
    { hip: [88, 108], t: 150, footn: [115, 164], footf: [115, 136], hand: [146, 94] },
    { hip: [88, 108], t: 150, footn: [101, 150], footf: [129, 150], hand: [146, 94] },
    { hip: [88, 108], t: 150, footn: [115, 136], footf: [115, 164], hand: [146, 94] }] },
  rower: { loop: true, dur: 2.2, eqBack: [{ t: 'rail' }], frames: [{ hip: [96, 162], t: 158, foot: [146, 162], hand: [146, 136] }, { hip: [70, 162], t: 200, foot: [146, 162], hand: [96, 124], armBend: -1 }, { hip: [96, 162], t: 158, foot: [146, 162], hand: [146, 136] }] },
  rope: { eqBack: [{ t: 'rope' }], loop: true, dur: 0.7, frames: [{ hip: [100, 98], t: 180, footn: [102, 176], footf: [98, 176], arm: [10, 60], rope: [100, 205] }, { hip: [100, 90], t: 180, footn: [102, 168], footf: [98, 168], arm: [10, 60], rope: [60, 0] }] },
  burpee: { loop: true, dur: 3.2, frames: [
    S2({ arm: [4, 4] }),
    { hip: [86, 140], t: 120, footn: [100, 176], footf: [96, 176], hand: [130, 176], armBend: 1 },
    { hip: [89.5, 140.7], t: 117, foot: [20, 176], hand: [134, 176], armBend: 1 },
    { hip: [86, 140], t: 120, footn: [100, 176], footf: [96, 176], hand: [130, 176], armBend: 1 },
    S2({ hip: [100, 84], footn: [102, 162], footf: [98, 162], arm: [170, 175] })] },
  thruster: { hold: 'dumbbell', dur: 2, frames: [{ hip: [82, 136], t: 158, footn: [102, 176], footf: [98, 176], hand: { rel: [6, 2] } }, S2({ hand: { rel: [3, 56] } })] },
  jacks: { dur: 0.9, frames: [{ view: 'front', hip: [100, 98], t: 180, footn: [106, 176], footf: [94, 176], armn: [6, 4], armf: [-6, -4] }, { view: 'front', hip: [100, 96], t: 180, footn: [128, 176], footf: [72, 176], armn: [150, 168], armf: [-150, -168] }] },
  abduction: { frames: [{ view: 'front', hip: [100, 98], t: 180, legn: [4, 4], footf: [94, 176], armn: [20, -10], armf: [-20, 10] }, { view: 'front', hip: [100, 98], t: 180, legn: [38, 38], footf: [94, 176], armn: [20, -10], armf: [-20, 10] }], dur: 1.8 },
  band_walk: { frames: [{ view: 'front', hip: [100, 108], t: 180, footn: [116, 176], footf: [84, 176], arm: [30, 60], armf: [-30, -60] }, { view: 'front', hip: [110, 108], t: 180, footn: [134, 176], footf: [88, 176], armn: [30, 60], armf: [-30, -60] }], dur: 1.6 },
};

// Ejercicio → plantilla
const MAP = {
  sentadilla: 'squat', hack_squat: 'squat', sentadilla_frontal: 'front_squat', sentadilla_goblet: 'goblet', sentadilla_corporal: 'bw_squat',
  sentadilla_salto: 'jump_squat', pistol_squat: 'pistol', prensa: 'leg_press', zancadas: 'lunge', sentadilla_bulgara: 'bulgarian', step_up: 'step_up',
  peso_muerto: 'deadlift', peso_muerto_rumano: 'rdl', peso_muerto_rumano_mancuernas: 'rdl_db', buenos_dias: 'good_morning', peso_muerto_sumo: 'sumo',
  kettlebell_swing: 'kb_swing', hip_thrust: 'hip_thrust', hip_thrust_mancuerna: 'hip_thrust_db', puente_gluteo: 'bridge', patada_gluteo_polea: 'kickback_cable',
  abduccion_maquina: 'abduction', caminata_banda: 'band_walk', nordic_curl: 'nordic', curl_femoral: 'leg_curl', curl_femoral_sentado: 'leg_curl',
  extension_cuadriceps: 'leg_ext', gemelos_pie: 'calf', gemelos_sentado: 'calf', gemelos_corporal: 'calf',
  press_banca: 'bench', press_cerrado: 'bench', press_mancuernas: 'bench_db', press_inclinado_barra: 'incline', press_inclinado_mancuernas: 'incline_db',
  press_maquina_pecho: 'chest_press_m', aperturas_mancuernas: 'fly', cruce_poleas: 'fly_cable', pec_deck: 'fly', fondos_pecho: 'dips',
  flexiones: 'pushup', flexiones_diamante: 'pushup', flexiones_inclinadas: 'pushup_incline', flexiones_declinadas: 'pushup_decline', pike_pushup: 'pike',
  fondos_banco: 'bench_dips', press_frances: 'skull',
  press_militar: 'ohp', press_hombro_mancuernas: 'ohp_db', arnold_press: 'ohp_db', press_hombro_maquina: 'ohp_seated',
  elevaciones_laterales: 'lateral', elevaciones_laterales_banda: 'lateral', elevaciones_laterales_polea: 'lateral_cable', elevaciones_frontales: 'front_raise',
  pajaros: 'reverse_fly', face_pull: 'face_pull', encogimientos: 'shrug',
  dominadas: 'pullup', dominadas_supinas: 'pullup', jalon_pecho: 'pulldown', remo_barra: 'row_bb', remo_mancuerna: 'row_db', remo_polea_baja: 'row_cable',
  remo_banda: 'row_cable', remo_maquina: 'row_machine', remo_invertido: 'inv_row', pullover_polea: 'pullover', hiperextensiones: 'hyperext', superman: 'superman',
  curl_barra: 'curl', curl_mancuernas: 'curl_db', curl_martillo: 'curl_db', curl_banda: 'curl_cable', curl_polea: 'curl_cable', curl_predicador: 'preacher',
  curl_inclinado: 'curl_incline', extension_polea: 'pushdown', extension_overhead: 'oh_ext', patada_triceps: 'kickback', curl_muneca: 'wrist_curl',
  plancha: 'plank', plancha_lateral: 'side_plank', crunch: 'crunch', elevacion_piernas: 'leg_raise', rueda_abdominal: 'ab_wheel', russian_twist: 'twist',
  mountain_climbers: 'climbers', crunch_polea: 'cable_crunch', dead_bug: 'dead_bug', pallof_press: 'pallof', farmer_walk: 'farmer',
  cinta: 'run', bici: 'bike', eliptica: 'walk', remo_ergometro: 'rower', saltar_soga: 'rope', burpees: 'burpee', hiit_sprints: 'run',
  thruster: 'thruster', caminata: 'walk_out', jumping_jacks: 'jacks',
};

// Plantilla por defecto según grupo muscular (para ejercicios personalizados)
const BY_GROUP = { pecho: 'bench', espalda: 'row_cable', hombros: 'ohp_db', biceps: 'curl_db', triceps: 'pushdown', cuadriceps: 'squat', femorales: 'rdl', gluteos: 'hip_thrust', gemelos: 'calf', core: 'crunch', antebrazo: 'wrist_curl', cardio: 'run', full: 'burpee' };

export function templateFor(ex) {
  return T[MAP[ex.id]] || T[BY_GROUP[ex.m]] || T.bw_squat;
}

// ---------- API pública ----------
export function figureSVG(ex, { animate = false, cls = '', time = null } = {}) {
  const tpl = templateFor(ex);
  const hi = exerciseRegions(ex.id);
  const t0 = time ?? (tpl.frames.length > 1 ? (tpl.dur || 2.4) * (tpl.loop ? 0 : 0.25) : 0);
  const pose = poseAt(tpl, t0);
  return `<svg class="figure ${cls}" viewBox="${viewBoxFor(tpl)}" ${animate ? `data-anim="${ex.id}"` : ''} role="img" aria-label="${ex.n}">${render(tpl, pose, hi)}</svg>`;
}

// Encuadre automático: caja que contiene todo el movimiento (y el equipamiento)
const vbCache = new WeakMap();
function viewBoxFor(tpl) {
  if (vbCache.has(tpl)) return vbCache.get(tpl);
  const xs = [], ys = [FLOOR];
  const push = p => { xs.push(p[0]); ys.push(p[1]); };
  const dur = tpl.dur || 2.4;
  for (let i = 0; i <= 16; i++) {
    const S = solve(poseAt(tpl, (dur * i) / 16));
    [S.hip, S.shoulder, S.neck].forEach(push);
    push([S.head[0], S.head[1] - L.head]); push([S.head[0] - L.head, S.head[1]]); push([S.head[0] + L.head, S.head[1]]);
    for (const k of ['n', 'f']) { const l = S.limbs[k]; [l.sh, l.el, l.hd, l.hp, l.kn, l.an, l.toe].forEach(push); }
    if (tpl.hold === 'barbell' && !S.front) { push([S.limbs.n.hd[0] - 13, S.limbs.n.hd[1] - 13]); push([S.limbs.n.hd[0] + 13, S.limbs.n.hd[1] + 13]); }
    if (tpl.hold === 'barbell' && S.front) { push([S.limbs.f.hd[0] - 36, S.limbs.f.hd[1]]); push([S.limbs.n.hd[0] + 36, S.limbs.n.hd[1]]); }
  }
  for (const e of [...(tpl.eqBack || []), ...(tpl.eq || []), ...(tpl.eqMid || [])]) {
    if (e.x1 != null) { xs.push(e.x1, e.x2); ys.push(e.y); }
    if (e.from) push(e.from);
    if (e.from2) push(e.from2);
    if (e.a) { push(e.a); push(e.b); }
    if (e.back) push(e.back);
    if (e.t === 'treadmill' || e.t === 'rail') { xs.push(40, 170); ys.push(70); }
    if (e.t === 'bike') { xs.push(78, 152); ys.push(88); }
  }
  const pad = 10;
  let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = FLOOR + 6;
  let w = x1 - x0, h = y1 - y0;
  // proporción entre 1:1 y 4:3 para que todas las miniaturas se vean parejas
  if (w < h) { x0 -= (h - w) / 2; w = h; }
  if (w > h * 1.33) { const nh = w / 1.33; y0 -= nh - h; h = nh; }
  const vb = `${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  vbCache.set(tpl, vb);
  return vb;
}

// Animador global: anima todos los <svg data-anim> visibles
const active = new Map();
let raf = 0;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function loop(ts) {
  for (const [el, st] of active) {
    if (!el.isConnected) { active.delete(el); continue; }
    if (st.paused) continue;
    const t = (ts - st.start) / 1000 * st.speed;
    el.innerHTML = render(st.tpl, poseAt(st.tpl, t), st.hi);
  }
  raf = active.size ? requestAnimationFrame(loop) : 0;
}

export function startAnimations(root = document, getEx) {
  if (reduce) return;
  for (const el of root.querySelectorAll('svg[data-anim]')) {
    if (active.has(el)) continue;
    const ex = getEx(el.dataset.anim);
    active.set(el, { tpl: templateFor(ex), hi: exerciseRegions(ex.id), start: performance.now(), speed: 1, paused: false });
  }
  if (!raf && active.size) raf = requestAnimationFrame(loop);
}

export function setSpeed(el, speed) { const st = active.get(el); if (st) { st.speed = speed; st.start = performance.now(); } }
export function togglePause(el) { const st = active.get(el); if (st) st.paused = !st.paused; return st?.paused; }
