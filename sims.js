// El fondo de partículas y las figuras interactivas de investigación.
const Sims = (() => {
const C = {};
const readColours = () => { const v = getComputedStyle(document.documentElement); for (const n of ['ink', 'accent', 'cell', 'panel']) C[n] = v.getPropertyValue('--' + n).trim(); };
readColours(); 
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = u => () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());

// Portada: difusiones lentas que van hacia el puntero. Al acercarse al texto o a la foto se
// desvanecen, siguen su camino por detrás y vuelven a verse al salir.
function field(canvas, pause, blocks) {
  const g = canvas.getContext('2d'), mask = document.createElement('canvas'), z = gauss(rng(9)), H = 60, SOFT = 46;
  let W = 0, V = 0, P = [], zones = [], ptr = null, raf = 0, n = 0, on = !calm.matches, seen = true;
  // La máscara borra las zonas de texto con un borde gradual
  const measure = D => {
    const o = canvas.getBoundingClientRect();
    zones = blocks().map(els => { const q = els.filter(Boolean).map(e => { if (e.matches('img,a,button')) return e.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }).filter(b => b.width);
      return q.length && [Math.min(...q.map(b => b.left)) - o.left - 6, Math.min(...q.map(b => b.top)) - o.top - 4, Math.max(...q.map(b => b.right)) - o.left + 6, Math.max(...q.map(b => b.bottom)) - o.top + 4]; }).filter(Boolean);
    mask.width = canvas.width; mask.height = canvas.height; const m = mask.getContext('2d'); m.setTransform(D, 0, 0, D, 0, 0); m.lineJoin = 'round';
    for (const [a, b, c, d] of zones) { for (let k = 15; k >= 0; k--) { const e = SOFT * k / 16, r = e + 6; m.globalAlpha = k ? .17 : 1; m.beginPath(); m.moveTo(a - e + r, b - e); m.arcTo(c + e, b - e, c + e, d + e, r); m.arcTo(c + e, d + e, a - e, d + e, r); m.arcTo(a - e, d + e, a - e, b - e, r); m.arcTo(a - e, b - e, c + e, b - e, r); m.fill(); } }
  };
  const covered = (x, y) => zones.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  const step = () => {
    n++; const goal = ptr && !covered(...ptr) ? ptr : null; // con el puntero sobre el texto siguen paseando
    for (const p of P) { p.fx = p.fy = 0; if (n % 5 === 0) { p.nx = .65 * z(); p.ny = .65 * z(); } }
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], dx = a.x - b.x, dy = a.y - b.y; if (Math.abs(dx) < 60 && Math.abs(dy) < 60) { const r = Math.hypot(dx, dy) + .01; if (r < 60) { const k = .9 * (1 - r / 60) / r; a.fx += k * dx; a.fy += k * dy; b.fx -= k * dx; b.fy -= k * dy; } } }
    for (const p of P) {
      const w = n / 60 * p.w + p.q, [tx, ty, max] = goal ? [goal[0], goal[1], .55] : [p.hx + 190 * Math.cos(w), p.hy + 80 * Math.sin(w), .27], dx = tx - p.x, dy = ty - p.y, r = Math.hypot(dx, dy) + .01, k = Math.min(max, r * .008) / r;
      p.x += p.fx + k * dx + p.nx; p.y += p.fy + k * dy + p.ny;
      if (n % 5 === 0) { p.h.push(p.x, p.y); if (p.h.length > 2 * H) p.h.splice(0, 2); }
    }
  };
  const draw = () => {
    g.clearRect(0, 0, W, V); g.strokeStyle = g.fillStyle = C.accent; g.lineJoin = 'round'; g.lineWidth = 1.1;
    for (const p of P) { g.globalAlpha = .28; g.beginPath(); for (let k = 0; k < p.h.length; k += 2) g.lineTo(p.h[k], p.h[k + 1]); g.lineTo(p.x, p.y); g.stroke(); g.globalAlpha = .85; g.beginPath(); g.arc(p.x, p.y, 3, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.drawImage(mask, 0, 0, W, V); g.globalCompositeOperation = 'source-over';
  };
  const tick = () => { step(); draw(); raf = requestAnimationFrame(tick); };
  const run = () => { cancelAnimationFrame(raf); pause.textContent = on ? 'Pause motion' : 'Play motion'; if (on && seen) raf = requestAnimationFrame(tick); };
  const size = force => { const D = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, v = canvas.clientHeight; if (!w || (force !== true && w === W && v === V)) return; canvas.width = w * D; canvas.height = v * D; g.setTransform(D, 0, 0, D, 0, 0); measure(D);
    if (P.length && n > 500 && Math.abs(w - W) <= 40) { for (const p of P) p.hy *= v / V; } // al abrir "About me" la portada crece sin sobresaltos
    else if (!P.length || Math.abs(w - W) > 40 || Math.abs(v - V) > 40) { const u = rng(5), N = Math.round(Math.max(30, Math.min(180, w * v / 5000))); P = Array.from({ length: N }, () => { const x = u() * w, y = u() * v; return { x, y, hx: x, hy: y, nx: 0, ny: 0, q: 7 * u(), w: (u() < .5 ? -1 : 1) * (.04 + .045 * u()), h: [] }; }); for (let i = 0; i < 3 * H; i++) step(); }
    W = w; V = v; draw(); };
  const ro = new ResizeObserver(() => size()); ro.observe(canvas); document.fonts?.ready.then(() => setTimeout(() => size(true), 60));
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }); io.observe(canvas);
  pause.onclick = () => { on = !on; run(); };
  const at = e => { const q = canvas.getBoundingClientRect(), y = e.clientY - q.top; ptr = y > q.height ? null : [e.clientX - q.left, y]; };
  addEventListener('pointermove', at); addEventListener('pointerdown', at);
  document.documentElement.addEventListener('pointerleave', () => ptr = null);
  return () => size(true);
}

// Ayudas de dibujo
const text = (g, t, x, y, al = 'left') => { g.fillStyle = C.ink; g.font = '15px LM, serif'; g.textAlign = al; g.fillText(t, x, y); };
const line = (g, x1, y1, x2, y2, col = C.grid, w = 1) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
const INT = '<msubsup><mo stretchy="false">∫</mo><mn>0</mn><mi>T</mi></msubsup>';
const mi = t => `<mi>${t}</mi>`, mo = t => `<mo stretchy="false">${t}</mo>`, sub = (a, b) => `<msub>${a}${b}</msub>`, sup = (a, b) => `<msup>${a}${b}</msup>`, row = (...a) => `<mrow>${a.join('')}</mrow>`;
const d = '<mi mathvariant="normal">d</mi>', gap = '<mspace width="0.2em"/>', math = (...a) => `<math>${row(...a)}</math>`;

const figures = {
  /* Ornstein-Uhlenbeck de dimensión 12 con drift disperso. Con C = (1/T) int X X' dt y B = -(1/T) int dX X',
     el MLE es B C^-1 y el Lasso minimiza tr(A C A')/2 - tr(A B') + l |A|_1, fila a fila y por descenso por coordenadas. */
  lasso: {
    eq: () => math(d, sub(mi('X'), mi('t')), mo('='), mo('−'), sub(mi('A'), '<mn>0</mn>'), sub(mi('X'), mi('t')), gap, d, mi('t'), mo('+'), d, sub(mi('W'), mi('t')))
      + math(sub(`<mover>${mi('A')}${mo('^')}</mover>`, '<mtext>Lasso</mtext>'), mo('='), `<munder><mi mathvariant="normal">argmin</mi>${mi('A')}</munder>`, gap, sub(mi('ℒ'), mi('T')), mo('('), mi('A'), mo(')'), mo('+'), mi('λ'), sub(row(mo('‖'), mi('A'), mo('‖')), '<mn>1</mn>')),
    controls: [['Observation time T', 0, 100, 30.5, .5], ['Penalty λ', 0, 100, 45]],
    play: 14, // segundos que tarda T en recorrer todo el eje
    ratio: w => w < 520 ? 1.42 + 150 / w : .335 + 26 / w + .13 + 62 / w,
    make() {
      const D = 12, dt = .02, u = rng(17), z = gauss(u), A = Array.from({ length: D }, (_, i) => Array.from({ length: D }, (_, j) => i === j ? 1.3 : 0));
      for (let n = 0; n < 16;) { const i = Math.floor(u() * D), j = Math.floor(u() * D); if (!A[i][j]) { A[i][j] = (u() < .5 ? -1 : 1) * (.55 + .4 * u()); n++; } }
      const mle = (S, Q) => { const M = S.map((r, i) => [...r, ...Q.map(q => q[i])]);
        for (let k = 0; k < D; k++) { let p = k; for (let i = k; i < D; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i; [M[k], M[p]] = [M[p], M[k]]; for (let i = 0; i < D; i++) if (i !== k) { const f = M[i][k] / M[k][k]; for (let j = k; j < 2 * D; j++) M[i][j] -= f * M[k][j]; } }
        return A.map((_, i) => A.map((_, j) => M[j][D + i] / M[j][j])); };
      const lasso = (G, B, lam) => B.map(b => { const a = new Float64Array(D); for (let it = 0; it < 400; it++) { let ch = 0; for (let j = 0; j < D; j++) { let q = b[j]; for (let k = 0; k < D; k++) if (k !== j) q -= G[j][k] * a[k]; const v = Math.sign(q) * Math.max(0, Math.abs(q) - lam) / G[j][j]; ch = Math.max(ch, Math.abs(v - a[j])); a[j] = v; } if (ch < 1e-7) break; } return a; });
      const TM = 200, Ts = Array.from({ length: 201 }, (_, k) => 5 + (TM - 5) * k / 200), path = [], est = [], X = Array.from({ length: D }, z), S = A.map(() => new Float64Array(D)), Q = A.map(() => new Float64Array(D));
      for (let n = 1, k = 0; k < Ts.length; n++) {
        const dX = A.map(r => { let s = 0; for (let j = 0; j < D; j++) s += r[j] * X[j]; return -s * dt + Math.sqrt(dt) * z(); });
        for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) { S[i][j] += X[i] * X[j] * dt; Q[i][j] -= dX[i] * X[j]; }
        for (let i = 0; i < D; i++) X[i] += dX[i];
        if (n % 4 === 0) path.push(X[0]);
        while (k < Ts.length && n * dt >= Ts[k] - 1e-9) { const T = n * dt; est.push({ mle: mle(S, Q), G: S.map(r => r.map(v => v / T)), B: Q.map(r => r.map(v => v / T)) }); k++; }
      }
      const err = E => Math.sqrt(A.reduce((s, r, i) => s + r.reduce((q, v, j) => q + (v - E[i][j]) ** 2, 0), 0));
      const top = Math.max(...path.map(Math.abs)) * 1.05;
      return (g, w, h, [t0, l]) => {
        const t = Math.round(t0 * 2), T = Ts[t], off = w < 520 ? 150 : w * .13 + 62;
        // El proceso observado hasta T; el eje llega siempre hasta el final
        { const a = 24, b = off - 44, Y = v => (a + b) / 2 - v / top * (b - a) / 2, X = s => 1 + s / TM * (w - 9), n = Math.min(path.length, Math.round(T / dt / 4));
          text(g, w < 520 ? 'Observed process' : 'Observed process, first coordinate', 0, 14); line(g, 0, b, w, b, C.ink, 1.2); g.fillStyle = C.cell; g.fillRect(X(T), a, w - X(T), b - a);
          g.strokeStyle = C.accent; g.lineWidth = 1.3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X(0), Y(0)); for (let i = 0; i < n; i++) g.lineTo(X((i + 1) * 4 * dt), Y(path[i])); g.stroke();
          line(g, X(T), a, X(T), b + 5, C.ink, 1.2); g.fillStyle = C.accent; g.beginPath(); g.arc(X(T), Y(path[n - 1]), 4.5, 0, 7); g.fill();
          const p = X(T); if (p > 34) text(g, '0', 0, b + 20); if (p < w - 60) text(g, String(TM), w, b + 20, 'right'); text(g, 'T', Math.max(5, Math.min(w - 6, p)), b + 20, 'center'); }
        g.translate(0, off); h -= off;
        const e = est[t], lam = 1.36 * (l / 100) * Math.sqrt(Math.log(D) / Ts[t]), // la escala teórica: lambda ~ sqrt(log d / T)
          L = lasso(e.G, e.B, lam), tall = w < 520, pad = w * .035;
        const mat = (name, M, x0, y0, m, mark) => { const c = m / D; text(g, name, x0, y0 - 12); g.fillStyle = C.cell; g.fillRect(x0, y0, m, m);
          M.forEach((q, i) => q.forEach((v, j) => { if (v) { g.globalAlpha = Math.min(1, .1 + Math.abs(v) / 1.2); g.fillStyle = v > 0 ? C.accent : C.ink; g.fillRect(x0 + j * c + .75, y0 + i * c + .75, c - 1.5, c - 1.5); g.globalAlpha = 1; } else if (mark && A[i][j]) { g.strokeStyle = C.ink; g.lineWidth = 1; g.setLineDash([2, 2]); g.strokeRect(x0 + j * c + 2, y0 + i * c + 2, c - 4, c - 4); g.setLineDash([]); } })); };
        if (tall) { const m = (w - pad) / 2, b = Math.min(w, h - m - 64); mat('Lasso', L, (w - b) / 2, 26, b, 1); mat('True drift', A, 0, b + 62, m); mat('MLE', e.mle, m + pad, b + 62, m); }
        else { const m = (w - 2 * pad) / 3; mat('True drift matrix', A, 0, 26, m); mat('Maximum likelihood', e.mle, m + pad, 26, m); mat('Lasso', L, 2 * (m + pad), 26, m, 1); }
        let hit = 0, bad = 0, all = 0; A.forEach((q, i) => q.forEach((v, j) => { if (v) all++; if (L[i][j]) v ? hit++ : bad++; }));
        figures.lasso.stat = { T: Ts[t], lam, hit, bad, all, mle: err(e.mle), lasso: err(L) };
        return [[Ts[t].toFixed(0), lam.toFixed(3)]];
      };
    }
  },
  /* Partículas que interactúan a través de una función phi, con mu^N la medida empírica (en el plano):
       drift:     dX_i = -a X_i dt - (k/N) sum_j (X_i - X_j) dt + s dW_i, es decir, cada una tira de las demás con fuerza k
       difusión:  dX_i = -a X_i dt + (phi * mu^N)(X_i) dW_i,          phi(x) = m + k exp(-|x|^2 / 2 l^2) */
  interaction: {
    eq: m => { const X = `<msubsup>${mi('X')}${mi('t')}${mi('i')}</msubsup>`, W = `<msubsup>${mi('W')}${mi('t')}${mi('i')}</msubsup>`, conv = row(mo('('), sub(mi('φ'), mi('κ')), mo('⋆'), `<msubsup>${mi('μ')}${mi('t')}${mi('N')}</msubsup>`, mo(')'), mo('('), X, mo(')')), b = [mo('−'), mi('a'), X, gap, d, mi('t')];
      const Xj = `<msubsup>${mi('X')}${mi('t')}${mi('j')}</msubsup>`;
      if (!m) return math(d, X, mo('='), ...b, mo('−'), `<mfrac>${mi('κ')}${mi('N')}</mfrac>`, `<munderover>${mo('∑')}${row(mi('j'), mo('='), '<mn>1</mn>')}${mi('N')}</munderover>`, mo('('), X, mo('−'), Xj, mo(')'), gap, d, mi('t'), mo('+'), mi('σ'), gap, d, W);
      return (m ? math(d, X, mo('='), ...b, mo('+'), conv, gap, d, W) : math(d, X, mo('='), ...b, mo('+'), conv, gap, d, mi('t'), mo('+'), mi('σ'), gap, d, W))
        + math(`<msubsup>${mi('μ')}${mi('t')}${mi('N')}</msubsup>`, mo('='), `<mfrac><mn>1</mn>${mi('N')}</mfrac>`, `<munderover>${mo('∑')}${row(mi('j'), mo('='), '<mn>1</mn>')}${mi('N')}</munderover>`, `<msub>${mi('δ')}<msubsup>${mi('X')}${mi('t')}${mi('j')}</msubsup></msub>`); },
    modes: ['Interaction in the drift', 'Interaction in the diffusion'],
    controls: [['Interaction κ', 0, 100, 30], ['Number of particles N', 0, 100, 74]],
    keep: true, live: true,
    ratio: w => w < 520 ? 1.35 : .54,
    make() {
      const M = 300, z = gauss(rng(23)), arr = () => Float64Array.from({ length: 2 * M }, z);
      // Drift: la ley estacionaria es exacta, X_i = media + r(k) (xi_i - media de xi), con r(k) = s / sqrt(2 (a + k)).
      // Las xi_i son OU lentos y r cambia poco a poco. Difusión: Euler con pasos muy cortos.
      // En ambos casos se dibuja una versión suavizada de las trayectorias.
      const A = { a: .22, s: .46 }, B = { a: .5, m: .3, l: .45, dt: .004 }, SM = .02, RATE = .0015;
      const st = [0, 1].map(m => { const x = arr(); if (m) for (let i = 0; i < 2 * M; i++) x[i] *= .42; return { x, d: x.slice(), sig: new Float64Array(M).fill(B.m), sd: new Float64Array(M).fill(B.m), k: null, hist: [], n: 0, N: 0 }; });
      const vis = new Float64Array(M), kap = [v => v / 100 * 3, v => v / 100 * 1.5], cnt = v => Math.round(2 * 150 ** (v / 100)), phi = (r, k) => B.m + k * Math.exp(-r * r / 2 / B.l ** 2), mean = [0, 0];
      const pos = new Float64Array(2 * M);
      const frame = (m, N, k) => {
        const S = st[m], x = S.x; S.k += (k - S.k) * .016; S.n++;
        if (m) {
          for (let i = S.N; i < N; i++) if (S.N) { const q = 2 * (i % S.N); for (let c = 0; c < 2; c++) S.d[2 * i + c] = x[2 * i + c] = x[q + c] + .12 * z(); } S.N = N;
          S.sig.fill(phi(0, S.k) / N, 0, N); const q = 1 / 2 / B.l ** 2;
          for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const dx = x[2 * i] - x[2 * j], dy = x[2 * i + 1] - x[2 * j + 1], v = (B.m + S.k * Math.exp(-(dx * dx + dy * dy) * q)) / N; S.sig[i] += v; S.sig[j] += v; }
          for (let i = 0; i < N; i++) { const w = S.sig[i] * Math.sqrt(B.dt); S.sd[i] += (S.sig[i] - S.sd[i]) * .03; for (let c = 2 * i; c < 2 * i + 2; c++) { x[c] += -B.a * x[c] * B.dt + w * z(); S.d[c] += (x[c] - S.d[c]) * SM; pos[c] = S.d[c]; } }
        } else {
          for (let c = 0; c < 2 * M; c++) { x[c] += -RATE * x[c] + Math.sqrt(2 * RATE) * z(); S.d[c] += (x[c] - S.d[c]) * SM; }
          const r = A.s / Math.sqrt(2 * (A.a + S.k)) * 1.04, b = [0, 0]; for (let c = 0; c < 2 * N; c++) b[c % 2] += S.d[c] / N;
          for (let c = 0; c < 2; c++) mean[c] += (b[c] * .75 - mean[c]) * .02;
          for (let c = 0; c < 2 * M; c++) pos[c] = mean[c % 2] + r * (S.d[c] - mean[c % 2] / .75);
        }
        for (let i = 0; i < M; i++) vis[i] += ((i < N ? 1 : 0) - vis[i]) * .045;
        if (S.n % 7 === 0) { S.hist.push(pos.slice()); if (S.hist.length > 12) S.hist.shift(); }
      };
      return (g, w, h, s, m, moves) => {
        const S = st[m], k = kap[m](s[0]), N = cnt(s[1]), tall = w < 520, col = C.accent;
        if (S.k === null) { S.k = k; const v = vis.slice(); for (let i = 0; i < 500; i++) frame(m, N, k); if (vis.some(q => q > .9) && v.some(q => q > .02)) vis.set(v); else for (let i = 0; i < M; i++) vis[i] = i < N ? 1 : 0; }
        if (moves > 1) S.k = k; for (let i = 0; i < moves; i++) frame(m, N, k);
        const E = !m ? [0, 0, w, h] : tall ? [0, 0, w, h * .66] : [0, 0, w * .63, h], sc = Math.min(E[2], E[3]) / 2 / (m ? 1.75 : 1.45), cx = E[2] / 2, cy = E[3] / 2, X = i => cx + pos[2 * i] * sc, Y = i => cy - pos[2 * i + 1] * sc;
        g.save(); g.beginPath(); g.rect(...E); g.clip(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = g.fillStyle = col; const r = N > 150 ? 3 : N > 40 ? 3.8 : 5, top = B.m + 1.5 * .75;
        // Hilos entre las partículas: se marcan más cuanto mayor es kappa
        if (!m) { const al = .34 * Math.sqrt(S.k / 3) * Math.min(1, 9 / Math.sqrt(N)); g.lineWidth = 1; g.globalAlpha = al; const late = []; g.beginPath(); for (let i = 1; i < M; i++) if (vis[i] > .02) for (let c = 1; c <= 3 && c * c <= i; c++) { const j = i - c * c; if (vis[i] > .97) { g.moveTo(X(i), Y(i)); g.lineTo(X(j), Y(j)); } else late.push([i, j]); } g.stroke(); for (const [i, j] of late) { g.globalAlpha = al * vis[i]; g.beginPath(); g.moveTo(X(i), Y(i)); g.lineTo(X(j), Y(j)); g.stroke(); } }
        g.lineWidth = 1.2; g.globalAlpha = .2; g.beginPath(); for (let i = 0; i < M; i++) if (vis[i] > .97) { S.hist.forEach((p, q) => { const a = cx + p[2 * i] * sc, b = cy - p[2 * i + 1] * sc; q ? g.lineTo(a, b) : g.moveTo(a, b); }); g.lineTo(X(i), Y(i)); } g.stroke();
        for (let i = 0; i < M; i++) if (vis[i] > .02) { if (m) { const q = Math.max(0, Math.min(1, (S.sd[i] - B.m) / (top - B.m))); g.globalAlpha = .16 * vis[i]; g.beginPath(); g.arc(X(i), Y(i), r + 20 * q, 0, 7); g.fill(); } g.globalAlpha = .9 * vis[i]; g.beginPath(); g.arc(X(i), Y(i), r, 0, 7); g.fill(); }
        g.restore();
        // Gráfica de la función de interacción (solo en la pestaña de difusión)
        if (m) {
          const [gx, gy, gw, gh] = tall ? [0, h * .7 + 20, w, h * .3 - 46] : [w * .67, h * .2 + 18, w * .33, h * .56], V = v => gy + gh - v / (B.m + 1.5) * gh;
          text(g, 'φ(x)', gx, gy - 14); line(g, gx, gy, gx, gy + gh, C.ink, 1.2); line(g, gx, V(0), gx + gw, V(0), C.ink, 1.2); text(g, '|x|', gx + gw, V(0) + 22, 'right');
          g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 80; i++) g.lineTo(gx + i / 80 * gw, V(phi(i / 40, S.k))); g.stroke();
        }
        figures.interaction.stat = { m, k, N, now: +S.k.toFixed(2), sig: +S.sd[0].toFixed(2), rad: +Math.sqrt(pos.slice(0, 2 * N).reduce((a, b) => a + b * b, 0) / N).toFixed(3), p0: [X(0), Y(0)] };
        return [[k.toFixed(1), String(N)]];
      };
    }
  },
  /* Ornstein-Uhlenbeck con drift identidad, dX = -X dt + dZ (una coordenada). Z es browniano fraccionario
     (Cholesky exacto de los incrementos) o alfa-estable simétrico (Chambers-Mallows-Stuck). */
  noise: {
    eq: k => math(d, sub(mi('X'), mi('t')), mo('='), mo('−'), sub(mi('X'), mi('t')), gap, d, mi('t'), mo('+'), d, k ? `<msubsup>${mi('L')}${mi('t')}${mi('α')}</msubsup>` : `<msubsup>${mi('B')}${mi('t')}${mi('H')}</msubsup>`),
    modes: ['Fractional noise', 'Lévy noise'],
    controls: k => k ? [['Stability index α', 110, 200, 145]] : [['Hurst index H', 5, 95, 30]],
    ratio: w => w < 520 ? .8 : .48, reveal: true,
    make() {
      const TT = 10, n = 400, m = 1600, z = gauss(rng(38)), Z = Array.from({ length: n }, z), u = rng(3410), U = Array.from({ length: m }, () => [Math.PI * (u() - .5), -Math.log(1 - u())]), cache = {};
      const ou = (dZ, dt) => { const x = [0]; for (const v of dZ) x.push(x[x.length - 1] * (1 - dt) + v); return x; };
      const frac = H => cache[H] ||= (() => { const q = k => .5 * (Math.abs(k + 1) ** (2 * H) - 2 * Math.abs(k) ** (2 * H) + Math.abs(k - 1) ** (2 * H)), G = Array.from({ length: n }, (_, k) => q(k)), L = [], dB = [];
        for (let i = 0; i < n; i++) { const Li = L[i] = new Float64Array(i + 1); let s = 0; for (let j = 0; j <= i; j++) { let v = G[i - j]; const Lj = L[j]; for (let k = 0; k < j; k++) v -= Li[k] * Lj[k]; Li[j] = i === j ? Math.sqrt(Math.max(v, 1e-12)) : v / Lj[j]; s += Li[j] * Z[j]; } dB.push(s * (TT / n) ** H); }
        return ou(dB, TT / n); })();
      return (g, w, h, [q], mode) => {
        const top = 12, bot = h - 28, p = q / 100, col = C.accent; let x, dL = [];
        if (!mode) { x = frac(p); }
        else { dL = U.map(([v, e]) => (TT / m) ** (1 / p) * Math.sin(p * v) / Math.cos(v) ** (1 / p) * (Math.cos((1 - p) * v) / e) ** ((1 - p) / p)); x = ou(dL, TT / m); }
        const hi = Math.max(...x), lo = Math.min(...x), pd = (hi - lo) * .07, Y = v => bot - (v - lo + pd) / (hi - lo + 2 * pd) * (bot - top), len = x.length - 1, W = w - 8, cut = mode && p < 2 ? (hi - lo) * .14 : 1 / 0, J = [];
        line(g, 0, Y(0), w, Y(0), C.ink, .6); line(g, 0, bot, w, bot, C.ink, 1.5); text(g, '0', 0, h - 6); text(g, `t = ${TT}`, w, h - 6, 'right');
        g.strokeStyle = col; g.lineWidth = 2.2; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(0, Y(0));
        for (let i = 1; i <= len; i++) { const X1 = i / len * W; if (Math.abs(dL[i - 1]) > cut) { g.moveTo(X1, Y(x[i])); J.push([X1, Y(x[i - 1]), Y(x[i])]); } else g.lineTo(X1, Y(x[i])); }
        g.stroke();
        for (const [X1, a, b] of J) {
          const s = Math.sign(b - a); g.globalAlpha = .16; g.lineWidth = 12; g.lineCap = 'butt'; g.beginPath(); g.moveTo(X1, a); g.lineTo(X1, b); g.stroke(); g.globalAlpha = 1;
          g.lineWidth = 1.8; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(X1, a + s * 6); g.lineTo(X1, b - s * 7); g.stroke(); g.setLineDash([]);
          g.fillStyle = C.panel; g.beginPath(); g.arc(X1, a, 5, 0, 7); g.fill(); g.lineWidth = 2.2; g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(X1, b, 6, 0, 7); g.fill(); }
        if (!mode) { g.fillStyle = col; g.beginPath(); g.arc(W, Y(x[len]), 5.5, 0, 7); g.fill(); }
        if (J.length) { const [X1, a, b] = J.reduce((p, q) => Math.abs(q[2] - q[1]) > Math.abs(p[2] - p[1]) ? q : p), r = X1 > 60; text(g, 'jump', X1 + (r ? -14 : 14), (a + b) / 2 + 5, r ? 'right' : 'left'); }
        figures.noise.stat = { p, jumps: J.map(j => +(j[0] / w).toFixed(2) + ':' + Math.round(j[2] - j[1])) };
        return [[p.toFixed(2)]];
      };
    }
  }
};

function figure(name, number, caption) {
  const F = figures[name]; if (!F) return null;
  const el = (t, o) => Object.assign(document.createElement(t), o), box = el('figure', { className: 'fig' }), eq = el('div', { className: 'eq' }), c = el('canvas'), sls = el('div', { className: 'sls' }), fc = el('figcaption'), cap = el('span', { textContent: caption || '' }); fc.dataset.n = number; fc.append(cap);
  c.setAttribute('aria-hidden', 'true'); let mode = 0, ins = [], outs = [], q = 0, seen = false, raf = 0, from = 0; const paint = F.make(), g = c.getContext('2d');
  const go = (moves = 0) => {
    const w = c.clientWidth; if (!w) return; const D = Math.min(2, devicePixelRatio || 1), h = Math.round(w * F.ratio(w));
    if (c.width !== Math.round(w * D) || c.height !== Math.round(h * D)) { c.style.height = h + 'px'; c.width = Math.round(w * D); c.height = Math.round(h * D); }
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h);
    const [vals] = paint(g, w, h, ins.map(i => +i.value), mode, moves); vals.forEach((v, i) => { if (outs[i].textContent !== v) outs[i].textContent = v; });
  };
  const live = () => { go(1); raf = requestAnimationFrame(live); };
  const run = () => { cancelAnimationFrame(raf); if (F.live && seen && !calm.matches) raf = requestAnimationFrame(live); };
  const draw = () => { if (calm.matches) return go(F.live ? 500 : 0); if (!F.live) go(); };
  // El trazo se dibuja de izquierda a derecha
  const reveal = () => { if (!F.reveal || calm.matches) return; c.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 3200, easing: 'linear' }); };
  // Reproducir: el primer control avanza solo hasta "to"
  let film = 0; const btn = F.play && el('button', { type: 'button', className: 'play', textContent: 'Watch it evolve' });
  const stop = () => { if (film) { cancelAnimationFrame(film); film = 0; btn.textContent = 'Watch it evolve'; } };
  const play = (to, secs) => { stop(); btn.textContent = 'Stop'; const i = ins[0], t0 = performance.now(); let was = -1; const f = t => { const u = Math.max(0, Math.min(1, (t - t0) / 1000 / secs)); i.value = u * to; if (i.value !== was) { was = i.value; go(); } film = u < 1 ? requestAnimationFrame(f) : 0; if (!film) btn.textContent = 'Watch it evolve'; }; film = requestAnimationFrame(f); };
  if (btn) btn.onclick = () => film ? stop() : play(+ins[0].max, F.play);
  const build = () => {
    eq.innerHTML = F.eq(mode); if (F.keep && ins.length) return; sls.replaceChildren(); ins = []; outs = [];
    (typeof F.controls === 'function' ? F.controls(mode) : F.controls).forEach(([label, min, max, value, step = 1], k) => {
      const id = `${name}-${mode}-${k}`, l = el('label', { className: 'sl', htmlFor: id }), i = el('input', { type: 'range', id, min, max, step }), o = el('output'); i.value = value;
      i.addEventListener('input', () => { stop(); cancelAnimationFrame(q); q = requestAnimationFrame(draw); }); l.append(label, o, i); sls.append(l); ins.push(i); outs.push(o);
    });
  };
  if (F.modes) { const m = el('div', { className: 'tabs' }); m.setAttribute('role', 'group'); m.setAttribute('aria-label', 'View');
    F.modes.forEach((t, k) => { const b = el('button', { type: 'button', textContent: t }); b.setAttribute('aria-pressed', !k); b.onclick = () => { for (const x of m.children) x.setAttribute('aria-pressed', x === b); mode = k; build(); go(); reveal(); }; m.append(b); }); box.append(m); }
  box.append(eq, c, sls, ...(btn ? [btn] : []), fc); build();
  let lastW = 0; const ro = new ResizeObserver(() => { if (c.clientWidth !== lastW) { lastW = c.clientWidth; go(F.live && !from++ ? 400 : 0); } }); ro.observe(box);
  const io = new IntersectionObserver(([e]) => { const first = e.isIntersecting && !seen; seen = e.isIntersecting; run(); if (first && !box.dataset.on) { box.dataset.on = 1; reveal(); if (F.play && !calm.matches) play(+ins[0].value, F.play * ins[0].value / 100 + 1); } if (!seen && F.play) stop(); }, { threshold: .25 }); io.observe(box);
  document.fonts?.load('16px LM').then(() => go()); return box;
}
return { field, figure, figures };
})();
