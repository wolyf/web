G.registrar(15, root => {
  'use strict';
  const q = s => root.querySelector(s);
  const boton = (lp, b) => { const f = () => { b.textContent = lp.on ? 'Pausa' : 'Animar'; }; f(); b.onclick = () => { lp.toggle(); f(); }; };

  /* ---------- 1. Advección-difusión 1D: upwind contra centrado ---------- */
  {
    const box = q('#c15-adv'), el = box.querySelector('.fig');
    const N = 100, dx = 1 / N, U = 1, s0 = 0.05, x0 = 0.25, LIM = 50;
    const up = new Float64Array(N), ce = new Float64Array(N), tmp = new Float64Array(N);
    const oT = q('#c15-at'), oD = q('#c15-ad'), oN = q('#c15-an'), oU = q('#c15-au'), oC = q('#c15-ac');
    let v = {}, C = 0.3, d = 0.06, nu = 0.002, dt = 0.003, t = 0, n = 0, malU = false, malC = false, acum = 0;
    let pE = null, pU = null, pC = null, sx = null, sy = null;
    const exacta = x => { // gaussiana periódica: centro x0+Ut, varianza s0²+2νt
      const s2 = s0 * s0 + 2 * nu * t, a = s0 / Math.sqrt(s2), xc = (x0 + U * t) % 1;
      let r = 0; for (let k = -1; k <= 1; k++) { const z = x - xc - k; r += Math.exp(-(z * z) / (2 * s2)); }
      return a * r;
    };
    const ini = () => {
      C = v.C; nu = U * dx / v.Pe; dt = C * dx / U; d = nu * dt / (dx * dx); t = 0; n = 0; acum = 0; malU = malC = false;
      for (let i = 0; i < N; i++) { const x = (i + 0.5) * dx; up[i] = ce[i] = exacta(x); }
    };
    const paso = () => {
      if (!malU) {
        let m = 0;
        for (let i = 0; i < N; i++) { const w = up[(i + N - 1) % N], e = up[(i + 1) % N], p = up[i]; tmp[i] = p - C * (p - w) + d * (e - 2 * p + w); }
        for (let i = 0; i < N; i++) { up[i] = tmp[i]; const a = Math.abs(tmp[i]); if (a > m) m = a; }
        if (!(m < LIM)) malU = true;
      }
      if (!malC) {
        let m = 0;
        for (let i = 0; i < N; i++) { const w = ce[(i + N - 1) % N], e = ce[(i + 1) % N], p = ce[i]; tmp[i] = p - 0.5 * C * (e - w) + d * (e - 2 * p + w); }
        for (let i = 0; i < N; i++) { ce[i] = tmp[i]; const a = Math.abs(tmp[i]); if (a > m) m = a; }
        if (!(m < LIM)) malC = true;
      }
      n++; t = n * dt;
    };
    const cl = y => y > 1.35 ? 1.35 : y < -0.55 ? -0.55 : y;
    const linea = a => { let s = ''; for (let i = 0; i < N; i++) s += (i ? 'L' : 'M') + sx((i + 0.5) * dx).toFixed(1) + ',' + sy(cl(a[i])).toFixed(1); return s; };
    const lectura = () => {
      oT.textContent = G.fmt(t, 2);
      const eu = C + 2 * d <= 1 + 1e-12, ec = 2 * d <= 1 + 1e-12 && C * C <= 2 * d + 1e-12;
      oU.textContent = malU ? 'divergió' : eu ? 'estable' : 'inestable';
      oC.textContent = malC ? 'divergió' : ec ? 'estable' : 'inestable';
    };
    const actual = () => {
      if (!pE) return;
      let s = ''; for (let k = 0; k <= 300; k++) { const x = k / 300; s += (k ? 'L' : 'M') + sx(x).toFixed(1) + ',' + sy(exacta(x)).toFixed(1); }
      pE.setAttribute('d', s); pU.setAttribute('d', linea(up)); pC.setAttribute('d', linea(ce));
      lectura();
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: 44, r: 12, t: chico ? 46 : 30, b: 34 };
      sx = G.lin(0, 1, m.l, W - m.r); sy = G.lin(-0.5, 1.3, H - m.b, m.t);
      const ly = chico ? 16 : m.t - 10, lx = chico ? m.l : W - m.r - 330;
      svg.innerHTML = G.ejes({ W, H, x: sx, y: sy, m, xl: 'x/L', yl: chico ? '' : 'φ', ny: 4 }) +
        `<path id="c15-pe" fill="none" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="5 4"/>` +
        `<path id="c15-pu" fill="none" stroke="var(--mar)" stroke-width="2.5"/>` +
        `<path id="c15-pc" fill="none" stroke="var(--acento)" stroke-width="2"/>` +
        `<g font-size="12"><line x1="${lx}" x2="${lx + 18}" y1="${ly - 4}" y2="${ly - 4}" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="5 4"/><text x="${lx + 22}" y="${ly}">exacta</text>` +
        `<line x1="${lx + 90}" x2="${lx + 108}" y1="${ly - 4}" y2="${ly - 4}" stroke="var(--mar)" stroke-width="3"/><text x="${lx + 112}" y="${ly}">upwind</text>` +
        `<line x1="${lx + 186}" x2="${lx + 204}" y1="${ly - 4}" y2="${ly - 4}" stroke="var(--acento)" stroke-width="3"/><text x="${lx + 208}" y="${ly}">centrado</text></g>`;
      pE = svg.querySelector('#c15-pe'); pU = svg.querySelector('#c15-pu'); pC = svg.querySelector('#c15-pc');
      actual();
    });
    const lp = G.loop(el, dtf => {
      acum += 0.25 * dtf; // una vuelta del dominio cada 4 s
      let k = 0; while (acum >= U * dt && k < 400) { paso(); acum -= U * dt; k++; }
      actual();
    });
    boton(lp, box.querySelector('[data-a="play"]'));
    let pre = 0.75; // al abrir, el pulso ya recorrió 3/4 de vuelta
    const reinicia = () => { ini(); const tf = G.RM.matches ? 1 : pre; pre = 0; while (t < tf - 1e-9) paso(); actual(); };
    box.querySelector('[data-a="ini"]').onclick = reinicia;
    G.on(box, nv => {
      v = nv; ini();
      oD.textContent = G.fmt(d, 3);
      oN.textContent = G.fmt(v.Pe * (1 - C) / 2, 2) + (C > 1 ? ' (negativa)' : '');
      reinicia(); draw();
    });
  }

  /* ---------- 2. Independencia de malla: U φ' = Γ φ'' ---------- */
  {
    const box = q('#c15-malla'), el = box.querySelector('.fig');
    const NS = [4, 8, 16, 32, 64, 128, 256, 512], M = 513;
    const fu = new Float64Array(M), fc = new Float64Array(M), cp = new Float64Array(M), dp = new Float64Array(M);
    const eU = new Float64Array(NS.length), eC = new Float64Array(NS.length);
    const oP = q('#c15-mp'), oU = q('#c15-mu'), oC = q('#c15-mc'), oO = q('#c15-mo');
    let v = { Pe: 20, N: 8 };
    const exacta = (x, Pe) => (Math.exp(Pe * (x - 1)) - Math.exp(-Pe)) / (1 - Math.exp(-Pe));
    // a φ(i-1) + b φ(i) + c φ(i+1) = 0, φ0 = 0, φN = 1 (Thomas)
    const resuelve = (N, Pe, cen, f) => {
      const P = Pe / N, a = cen ? 1 + P / 2 : 1 + P, b = cen ? -2 : -(2 + P), c = cen ? 1 - P / 2 : 1;
      f[0] = 0; f[N] = 1;
      for (let i = 1; i < N; i++) {
        const r = i === N - 1 ? -c : 0, den = b - (i > 1 ? a * cp[i - 1] : 0);
        cp[i] = c / den; dp[i] = (r - (i > 1 ? a * dp[i - 1] : 0)) / den;
      }
      f[N - 1] = dp[N - 1];
      for (let i = N - 2; i >= 1; i--) f[i] = dp[i] - cp[i] * f[i + 1];
      let e = 0; for (let i = 1; i < N; i++) { const z = Math.abs(f[i] - exacta(i / N, Pe)); if (z > e) e = z; }
      return e;
    };
    const calc = () => {
      for (let k = 0; k < NS.length; k++) { eU[k] = resuelve(NS[k], v.Pe, false, fu); eC[k] = resuelve(NS[k], v.Pe, true, fc); }
      resuelve(v.N, v.Pe, false, fu); resuelve(v.N, v.Pe, true, fc);
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const N = v.N, Pe = v.Pe, chico = W < 520, gap = 54, h1 = Math.round((H - gap) * 0.47);
      const m1 = { l: 48, r: 12, t: 30, b: 8 }, m2 = { l: 48, r: 12, t: h1 + gap, b: 34 };
      let lo = -0.2, hi = 1.2; for (let i = 0; i <= N; i++) { if (fc[i] < lo) lo = fc[i]; if (fc[i] > hi) hi = fc[i]; }
      lo = Math.max(lo, -1.5); hi = Math.min(hi, 2.5);
      const x1 = G.lin(0, 1, m1.l, W - m1.r), y1 = G.lin(lo, hi, h1 - m1.b, m1.t);
      const cy = v => y1(Math.max(lo, Math.min(hi, v)));
      let s = '';
      const ex = []; for (let k = 0; k <= 400; k++) ex.push([k / 400, exacta(k / 400, Pe)]);
      s += `<line x1="${m1.l}" x2="${W - m1.r}" y1="${y1(0)}" y2="${y1(0)}" stroke="var(--linea)"/><line x1="${m1.l}" x2="${W - m1.r}" y1="${y1(1)}" y2="${y1(1)}" stroke="var(--linea)"/>`;
      s += `<line x1="${m1.l}" x2="${m1.l}" y1="${m1.t}" y2="${h1 - m1.b}" stroke="var(--ink2)"/><text x="${m1.l - 6}" y="${y1(0) + 4}" text-anchor="end">0</text><text x="${m1.l - 6}" y="${y1(1) + 4}" text-anchor="end">1</text>`;
      s += `<path d="${G.path(ex, x1, y1)}" fill="none" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="5 4"/>`;
      let du = '', dc = '', pts = '';
      const rr = N > 64 ? 0 : N > 16 ? 2.2 : 3.4;
      for (let i = 0; i <= N; i++) {
        const X = x1(i / N).toFixed(1), Yu = cy(fu[i]).toFixed(1), Yc = cy(fc[i]).toFixed(1);
        du += (i ? 'L' : 'M') + X + ',' + Yu; dc += (i ? 'L' : 'M') + X + ',' + Yc;
        if (rr) pts += `<circle cx="${X}" cy="${Yu}" r="${rr}" fill="var(--mar)"/><circle cx="${X}" cy="${Yc}" r="${rr}" fill="var(--acento)"/>`;
      }
      s += `<path d="${du}" fill="none" stroke="var(--mar)" stroke-width="2"/><path d="${dc}" fill="none" stroke="var(--acento)" stroke-width="2"/>` + pts;
      const lx = chico ? m1.l + 8 : m1.l + 12;
      s += `<g font-size="12"><text x="${m1.l}" y="${m1.t - 12}">φ(x) con N = ${N}</text>` +
        `<line x1="${lx}" x2="${lx + 18}" y1="${y1(0.85 * hi + 0.15 * lo) - 4}" y2="${y1(0.85 * hi + 0.15 * lo) - 4}" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="5 4"/><text x="${lx + 22}" y="${y1(0.85 * hi + 0.15 * lo)}">exacta</text>` +
        `<line x1="${lx}" x2="${lx + 18}" y1="${y1(0.85 * hi + 0.15 * lo) + 12}" y2="${y1(0.85 * hi + 0.15 * lo) + 12}" stroke="var(--mar)" stroke-width="3"/><text x="${lx + 22}" y="${y1(0.85 * hi + 0.15 * lo) + 16}">upwind</text>` +
        `<line x1="${lx}" x2="${lx + 18}" y1="${y1(0.85 * hi + 0.15 * lo) + 28}" y2="${y1(0.85 * hi + 0.15 * lo) + 28}" stroke="var(--acento)" stroke-width="3"/><text x="${lx + 22}" y="${y1(0.85 * hi + 0.15 * lo) + 32}">centrado</text></g>`;
      // error contra Δx (log-log)
      let emin = 1, emax = 1e-3;
      for (let k = 0; k < NS.length; k++) { emin = Math.min(emin, eU[k], eC[k]); emax = Math.max(emax, eU[k], eC[k]); }
      emin = 10 ** Math.floor(Math.log10(Math.max(emin, 1e-12))); emax = 10 ** Math.ceil(Math.log10(emax));
      const x2 = G.log(1 / 1024, 1 / 2, m2.l, W - m2.r), y2 = G.log(emin, emax, H - m2.b, m2.t);
      const sup = e => '10' + String(e).replace(/-/g, '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
      s += G.ejes({ W, H, x: x2, y: y2, m: m2, xl: 'Δx/L', yl: 'error máximo', fx: v => sup(Math.round(Math.log10(v))), fy: v => sup(Math.round(Math.log10(v))) });
      const sU = [], sC = []; for (let k = 0; k < NS.length; k++) { sU.push([1 / NS[k], eU[k]]); sC.push([1 / NS[k], eC[k]]); }
      s += `<path d="${G.path(sU, x2, y2)}" fill="none" stroke="var(--mar)" stroke-width="2.5"/><path d="${G.path(sC, x2, y2)}" fill="none" stroke="var(--acento)" stroke-width="2.5"/>`;
      for (let k = 0; k < NS.length; k++) {
        const big = NS[k] === N ? 6 : 3.5;
        s += `<circle cx="${x2(1 / NS[k]).toFixed(1)}" cy="${y2(eU[k]).toFixed(1)}" r="${big}" fill="var(--mar)"/><circle cx="${x2(1 / NS[k]).toFixed(1)}" cy="${y2(eC[k]).toFixed(1)}" r="${big}" fill="var(--acento)"/>`;
      }
      // pendientes de referencia desde el punto más fino
      const xa = 1 / 512, xb = 1 / 64, ea = eU[7] * 0.4, eb = eC[7] * 0.4;
      if (ea > emin) s += `<path d="M${x2(xa)},${y2(ea)}L${x2(xb)},${y2(ea * 8)}" stroke="var(--ink2)" stroke-dasharray="3 3" fill="none"/><text x="${x2(xb) + 4}" y="${y2(ea * 8) - 4}" font-size="12">pendiente 1</text>`;
      if (eb > emin && eb * 64 < emax) s += `<path d="M${x2(xa)},${y2(eb)}L${x2(xb)},${y2(eb * 64)}" stroke="var(--ink2)" stroke-dasharray="3 3" fill="none"/><text x="${x2(xb) + 4}" y="${y2(eb * 64) + 14}" font-size="12">pendiente 2</text>`;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; calc();
      const k = NS.indexOf(v.N), P = v.Pe / v.N;
      oP.textContent = G.fmt(P, 3) + (P > 2 ? ' (> 2)' : '');
      oU.textContent = G.fmt(eU[k], 2); oC.textContent = G.fmt(eC[k], 2);
      oO.textContent = k > 0 ? G.fmt(Math.log2(eU[k - 1] / eU[k]), 2) + ' ; ' + G.fmt(Math.log2(eC[k - 1] / eC[k]), 2) : 'usa N ≥ 8';
      draw();
    });
  }

  /* ---------- 3. Cavidad con tapa móvil (ω-ψ) ---------- */
  {
    const box = q('#c15-cav'), el = box.querySelector('.fig'), cv = el.querySelector('canvas');
    const NMAX = 61, HMAX = 250000, TOL = 1e-7;
    const psi = new Float64Array(NMAX * NMAX), w = new Float64Array(NMAX * NMAX), wn = new Float64Array(NMAX * NMAX);
    const hist = new Float32Array(HMAX), seg = new Float64Array(8);
    const oE = q('#c15-ce'), oI = q('#c15-ci'), oR = q('#c15-cr'), oP = q('#c15-cp'), oG = q('#c15-cg');
    const GHIA = { 100: [-0.1034, 0.6172, 0.7344], 400: [-0.1139, 0.5547, 0.6055], 1000: [-0.1179, 0.5313, 0.5625] };
    const off = document.createElement('canvas'); off.width = off.height = NMAX;
    const octx = off.getContext('2d'); let img = octx.createImageData(NMAX, NMAX);
    let n = 41, Re = 100, esq = 0, h = 0.025, dt = 0, it = 0, R0 = 0, Rr = 1, fin = 0, pmin = 0, pmax = 0, kmin = 0;
    let col = null, cuadros = 0, W = 0, H = 0, ctx = null;
    const rgb = s => { const a = (s.match(/[\d.]+/g) || [128, 128, 128]).map(Number); const k = a.slice(0, 3).every(x => x <= 1) && s.indexOf('rgb') < 0 ? 255 : 1; return [a[0] * k, a[1] * k, a[2] * k]; };
    const colores = () => { col = { mar: rgb(G.color('--mar')), ac: rgb(G.color('--acento')), bg: rgb(G.color('--bg')), ink: G.color('--ink'), ink2: G.color('--ink2'), lin: G.color('--linea'), agua: G.color('--agua'), ok: G.color('--ok'), marS: G.color('--mar'), acS: G.color('--acento') }; };
    const ini = () => {
      h = 1 / (n - 1); it = 0; R0 = 0; Rr = 1; fin = 0; pmin = pmax = 0; kmin = 0;
      dt = esq ? 0.9 / (2 / h + 4 / (Re * h * h)) : 0.8 * Math.min(0.25 * h * h * Re, h, 2 / Re);
      psi.fill(0); w.fill(0); wn.fill(0);
      if (img.width !== n) img = octx.createImageData(n, n);
    };
    const paso = () => {
      const ih2 = 1 / (h * h), i2h = 0.5 / h, ih = 1 / h, iRe = 1 / Re, top = (n - 1) * n;
      for (let i = 0; i < n; i++) { w[i] = -2 * psi[i + n] * ih2; w[top + i] = -2 * psi[top + i - n] * ih2 - 2 * ih; }
      for (let j = 1; j < n - 1; j++) { const a = j * n; w[a] = -2 * psi[a + 1] * ih2; w[a + n - 1] = -2 * psi[a + n - 2] * ih2; }
      let s = 0;
      for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
        const k = j * n + i, u = (psi[k + n] - psi[k - n]) * i2h, v = -(psi[k + 1] - psi[k - 1]) * i2h;
        const wE = w[k + 1], wW = w[k - 1], wN = w[k + n], wS = w[k - n], wP = w[k];
        let c;
        if (esq) c = (u > 0 ? u * (wP - wW) : u * (wE - wP)) * ih + (v > 0 ? v * (wP - wS) : v * (wN - wP)) * ih;
        else c = (u * (wE - wW) + v * (wN - wS)) * i2h;
        const dw = dt * (iRe * (wE + wW + wN + wS - 4 * wP) * ih2 - c);
        wn[k] = wP + dw; s += dw * dw;
      }
      for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; w[k] = wn[k]; }
      const hh = h * h;
      for (let sw = 0; sw < 2; sw++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
        const k = j * n + i; psi[k] += 1.7 * ((psi[k + 1] + psi[k - 1] + psi[k + n] + psi[k - n] + hh * w[k]) * 0.25 - psi[k]);
      }
      const R = Math.sqrt(s / ((n - 2) * (n - 2))) / dt;
      if (it === 0) R0 = R || 1;
      Rr = R / R0;
      if (it < HMAX) hist[it] = Math.log10(Math.max(Rr, 1e-12));
      it++;
      if (!(Rr === Rr) || Rr > 1e6) fin = 2; else if (Rr < TOL || it >= HMAX) fin = 1;
    };
    const extremos = () => { pmin = 0; pmax = 0; kmin = 0; for (let k = 0; k < n * n; k++) { const p = psi[k]; if (p < pmin) { pmin = p; kmin = k; } if (p > pmax) pmax = p; } };
    const lectura = () => {
      oI.textContent = G.fmt(it, 0); oE.textContent = fin === 1 ? 'convergido' : fin === 2 ? 'divergió' : 'iterando';
      oR.textContent = G.fmt(Rr, 2);
      oP.textContent = G.fmt(pmin, 4);
      const g = GHIA[Re]; oG.textContent = g ? G.fmt(g[0], 4) : 'sin dato';
    };
    const nivel = (L, X, Y, S) => { // marching squares sobre ψ, segmentos en la ruta actual
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
        const k = j * n + i, a = psi[k] - L, b = psi[k + 1] - L, c = psi[k + n + 1] - L, d = psi[k + n] - L;
        if ((a > 0) === (b > 0) && (b > 0) === (c > 0) && (c > 0) === (d > 0)) continue;
        let m = 0;
        if ((a > 0) !== (b > 0)) { const r = a / (a - b); seg[m++] = i + r; seg[m++] = j; }
        if ((b > 0) !== (c > 0)) { const r = b / (b - c); seg[m++] = i + 1; seg[m++] = j + r; }
        if ((c > 0) !== (d > 0)) { const r = c / (c - d); seg[m++] = i + 1 - r; seg[m++] = j + 1; }
        if ((d > 0) !== (a > 0)) { const r = d / (d - a); seg[m++] = i; seg[m++] = j + 1 - r; }
        for (let p = 0; p + 3 < m; p += 4) { ctx.moveTo(X + seg[p] * S, Y - seg[p + 1] * S); ctx.lineTo(X + seg[p + 2] * S, Y - seg[p + 3] * S); }
      }
    };
    const pinta = () => {
      if (!ctx || W < 2) return;
      if (!col || cuadros++ % 60 === 0) colores();
      extremos();
      ctx.setTransform(Math.min(devicePixelRatio || 1, 2), 0, 0, Math.min(devicePixelRatio || 1, 2), 0, 0);
      ctx.clearRect(0, 0, W, H);
      const lado = W >= H * 1.25, S0 = lado ? Math.min(H - 56, W * 0.55) : Math.min(W - 24, H - 200);
      const cx = lado ? 14 : (W - S0) / 2, cy = 34, S = S0 / (n - 1), base = cy + S0;
      // vorticidad en color (imagen n×n escalada)
      const D = img.data, A = col.mar, B = col.ac, Z = col.bg, wm = 5;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i, p = ((n - 1 - j) * n + i) * 4; let r = w[k] / wm; r = r > 1 ? 1 : r < -1 ? -1 : r;
        const T = r < 0 ? A : B, f = Math.abs(r) * 0.85;
        D[p] = Z[0] + (T[0] - Z[0]) * f; D[p + 1] = Z[1] + (T[1] - Z[1]) * f; D[p + 2] = Z[2] + (T[2] - Z[2]) * f; D[p + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, n, n, cx, cy, S0, S0);
      // líneas de corriente
      ctx.lineWidth = 1.3; ctx.strokeStyle = col.ink; ctx.beginPath();
      if (pmin < -1e-9) for (let l = 1; l <= 7; l++) nivel(pmin * (l === 7 ? 0.97 : l === 1 ? 0.03 : (l - 1) / 6.5), cx, base, S);
      ctx.stroke();
      if (pmax > 1e-9) { ctx.strokeStyle = col.agua; ctx.lineWidth = 1.2; ctx.beginPath(); nivel(pmax * 0.15, cx, base, S); nivel(pmax * 0.6, cx, base, S); ctx.stroke(); }
      // paredes y tapa
      ctx.strokeStyle = col.ink2; ctx.lineWidth = 2; ctx.strokeRect(cx, cy, S0, S0);
      ctx.strokeStyle = col.acS; ctx.fillStyle = col.acS; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy - 2); ctx.lineTo(cx + S0, cy - 2); ctx.stroke();
      const ay = cy - 14; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + S0 * 0.3, ay); ctx.lineTo(cx + S0 * 0.7, ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + S0 * 0.7 + 8, ay); ctx.lineTo(cx + S0 * 0.7, ay - 5); ctx.lineTo(cx + S0 * 0.7, ay + 5); ctx.fill();
      ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = col.ink2; ctx.textAlign = 'left'; ctx.fillText('tapa, U', cx + S0 * 0.7 + 14, ay + 4);
      ctx.fillText('Re = ' + Re + ', ' + n + ' × ' + n, cx, ay + 4);
      // historia del residuo
      const px = lado ? cx + S0 + 62 : 54, pw = lado ? W - px - 14 : W - 54 - 14, py = lado ? cy + 10 : base + 34, ph = lado ? S0 - 40 : H - py - 34;
      const xmax = Math.max(500, Math.ceil(it / 500) * 500), YL = -8;
      const X = k => px + k / xmax * pw, Y = l => py + (l / YL) * ph;
      ctx.lineWidth = 1; ctx.strokeStyle = col.lin; ctx.fillStyle = col.ink2; ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'right';
      for (let l = 0; l >= YL; l -= 2) { ctx.beginPath(); ctx.moveTo(px, Y(l)); ctx.lineTo(px + pw, Y(l)); ctx.stroke(); ctx.fillText(l ? '10' + String(l).replace('-', '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]) : '1', px - 6, Y(l) + 4); }
      ctx.textAlign = 'center';
      const nt = pw < 260 ? 2 : 4;
      for (let t = 0; t <= nt; t++) { const k = xmax * t / nt; ctx.fillText(G.fmt(k, 0), X(k), py + ph + 16); }
      ctx.textAlign = 'left'; ctx.fillText('residuo relativo de ω', px, py - 8);
      ctx.textAlign = 'right'; ctx.fillText('iteración', px + pw, py + ph + 30);
      ctx.strokeStyle = col.ok; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(px, Y(-7)); ctx.lineTo(px + pw, Y(-7)); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = col.ink2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + ph); ctx.lineTo(px + pw, py + ph); ctx.stroke();
      const m = Math.min(it, HMAX);
      if (m > 1) {
        ctx.strokeStyle = col.marS; ctx.lineWidth = 2; ctx.beginPath();
        const st = Math.max(1, Math.floor(m / (pw * 1.5)));
        for (let k = 0; k < m; k += st) { const l = hist[k] < YL ? YL : hist[k] > 0.5 ? 0.5 : hist[k]; if (k) ctx.lineTo(X(k), Y(l)); else ctx.moveTo(X(k), Y(l)); }
        ctx.stroke();
      }
      lectura();
    };
    G.fig(el, o => { W = o.W; H = o.H; ctx = o.ctx; colores(); pinta(); });
    const lp = G.loop(el, () => {
      if (fin) return;
      const lim = Math.max(15, it / 60), t0 = performance.now();
      for (let k = 0; k < lim && !fin; k++) { paso(); if ((k & 7) === 7 && performance.now() - t0 > 8) break; }
      pinta();
    });
    boton(lp, box.querySelector('[data-a="play"]'));
    let pre = true; // al abrir se muestra la solución ya convergida; cambiar algo la resuelve en vivo
    const reinicia = () => {
      ini();
      if (G.RM.matches || pre) { pre = false; const t0 = performance.now(), ms = G.RM.matches ? 1500 : 400; while (!fin && performance.now() - t0 < ms) paso(); }
      pinta();
    };
    box.querySelector('[data-a="ini"]').onclick = reinicia;
    G.on(box, nv => { Re = nv.Re; n = nv.n; esq = nv.esq; reinicia(); });
  }
});
