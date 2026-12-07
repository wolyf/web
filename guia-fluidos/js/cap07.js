G.registrar(7, root => {
  /* ================= 1. Herramienta del teorema Pi ================= */
  {
    const box = root.querySelector('#c07-pi'), el = box.querySelector('.fig');
    const oN = root.querySelector('#c07-n'), oJ = root.querySelector('#c07-j'), oK = root.querySelector('#c07-k'), oAv = root.querySelector('#c07-aviso');
    const DIM = {
      F: [1, 1, -2], dp: [1, -1, -2], tau: [1, -1, -2], P: [1, 2, -3], f: [0, 0, -1],
      V: [0, 1, -1], D: [0, 1, 0], L: [0, 1, 0], e: [0, 1, 0], rho: [1, -3, 0], mu: [1, -1, -1],
      g: [0, 1, -2], sig: [1, 0, -2], c: [0, 1, -1], w: [0, 0, -1]
    };
    const SYM = { F: 'F', dp: 'Δp', tau: 'τ', P: 'Ẇ', f: 'f', V: 'V', D: 'D', L: 'L', e: 'ε', rho: 'ρ', mu: 'μ', g: 'g', sig: 'σ', c: 'c', w: 'ω' };
    const SUB = { tau: 'w' };
    const IND = ['V', 'D', 'L', 'e', 'rho', 'mu', 'g', 'sig', 'c', 'w'];
    const PREF = ['rho', 'V', 'D', 'w', 'L', 'g', 'mu', 'sig', 'c', 'e'];
    const PRE = {
      0: ['F', ['V', 'D', 'rho', 'mu']], 1: ['tau', ['V', 'D', 'e', 'rho', 'mu']], 2: ['dp', ['V', 'D', 'L', 'e', 'rho', 'mu']],
      3: ['F', ['V', 'L', 'rho', 'mu', 'g']], 4: ['F', ['V', 'D', 'rho', 'mu', 'c']], 5: ['f', ['V', 'D', 'rho', 'mu']],
      6: ['P', ['V', 'D', 'rho', 'mu', 'w']], 7: ['dp', ['D', 'sig']]
    };
    const NOM = [
      ['Re', { rho: 1, V: 1, mu: -1, len: 1 }], ['Fr', { V: 1, g: -0.5, len: -0.5 }], ['We', { rho: 1, V: 2, sig: -1, len: 1 }],
      ['Ma', { V: 1, c: -1 }], ['St', { f: 1, V: -1, len: 1 }], ['J (avance)', { V: 1, w: -1, len: -1 }],
      ['≈ C_D', { F: 1, rho: -1, V: -2, len: -2 }], ['Eu', { dp: 1, rho: -1, V: -2 }], ['f/8 (Darcy)', { tau: 1, rho: -1, V: -2 }],
      ['C potencia', { P: 1, rho: -1, V: -3, len: -2 }], ['Re de giro', { rho: 1, w: 1, mu: -1, len: 2 }],
      ['Cap (capilar)', { mu: 1, V: 1, sig: -1 }], ['Δp·D/σ', { dp: 1, sig: -1, len: 1 }]
    ];
    const LEN = { D: 1, L: 1, e: 1 };
    const rango = cols => {
      const M = [0, 1, 2].map(i => cols.map(c => c[i])); let r = 0;
      for (let c = 0; c < cols.length && r < 3; c++) {
        let p = r; for (let i = r + 1; i < 3; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
        if (Math.abs(M[p][c]) < 1e-9) continue;
        [M[r], M[p]] = [M[p], M[r]];
        for (let i = 0; i < 3; i++) if (i !== r) { const k = M[i][c] / M[r][c]; for (let j = c; j < cols.length; j++) M[i][j] -= k * M[r][j]; }
        r++;
      }
      return r;
    };
    const resuelve = (R, d) => {
      const j = R.length, A = [], b = [];
      for (let i = 0; i < j; i++) { A.push([]); for (let k = 0; k < j; k++) A[i].push(R[i][0] * R[k][0] + R[i][1] * R[k][1] + R[i][2] * R[k][2]); b.push(-(R[i][0] * d[0] + R[i][1] * d[1] + R[i][2] * d[2])); }
      for (let c = 0; c < j; c++) {
        let p = c; for (let i = c + 1; i < j; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
        [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
        for (let i = 0; i < j; i++) if (i !== c) { const k = A[i][c] / A[c][c]; for (let q = c; q < j; q++) A[i][q] -= k * A[c][q]; b[i] -= k * b[c]; }
      }
      return b.map((x, i) => x / A[i][i]);
    };
    const nombre = ex => {
      const s = {}; for (const k in ex) { const kk = LEN[k] ? 'len' : k; s[kk] = (s[kk] || 0) + ex[k]; }
      const nz = Object.keys(s).filter(k => Math.abs(s[k]) > 1e-9);
      if (!nz.length) return 'razón de longitudes';
      for (const [n, d] of NOM) {
        const k0 = Object.keys(d)[0]; if (!s[k0]) continue;
        const r = s[k0] / d[k0];
        if (nz.every(k => d[k] !== undefined) && Object.keys(d).every(k => Math.abs((s[k] || 0) - r * d[k]) < 1e-6)) {
          const a = Math.abs(r), pot = Math.abs(a - 1) < 1e-6 ? '' : Math.abs(a - 2) < 1e-6 ? '²' : Math.abs(a - 0.5) < 1e-6 ? '^½' : '^' + G.fmt(a, 2);
          return (r < 0 ? '1/' : '') + n + pot;
        }
      }
      return '';
    };
    let grupos = [], cols = [], rep = [], dep = 'tau', nK = 0;
    const calc = v => {
      dep = v.dep; const ind = IND.filter(k => v[k]);
      cols = [dep, ...ind];
      const j = rango(cols.map(k => DIM[k])), ji = rango(ind.map(k => DIM[k]));
      rep = [];
      for (const k of PREF) { if (!v[k] || rep.length >= ji) continue; if (rango([...rep, k].map(q => DIM[q])) > rep.length) rep.push(k); }
      const R = rep.map(k => DIM[k]);
      const lista = (j > ji ? ind : cols).filter(k => !rep.includes(k));
      grupos = lista.map(q => {
        const a = rep.length ? resuelve(R, DIM[q]) : [];
        let m = 1; for (; m <= 12; m++) if (a.every(x => Math.abs(m * x - Math.round(m * x)) < 1e-6)) break;
        const ex = { [q]: m }; rep.forEach((k, i) => { const e = Math.round(m * a[i]); if (e) ex[k] = e; });
        let n = nombre(ex);
        if (q !== dep && n.startsWith('1/')) { for (const k in ex) ex[k] = -ex[k]; n = n.slice(2); }
        return { q, ex, n };
      });
      nK = cols.length - j;
      oN.textContent = cols.length; oJ.textContent = j; oK.textContent = nK;
      oAv.textContent = j > ji ? 'Falta una variable: la dependiente tiene una dimensión que ninguna independiente aporta.' : (!ind.length ? 'Elige al menos una variable independiente.' : '');
    };
    const sym = (k, e) => `<tspan font-style="italic">${SYM[k]}</tspan>` + (SUB[k] ? `<tspan font-size="0.7em" baseline-shift="sub">${SUB[k]}</tspan>` : '') + (e !== 1 ? `<tspan font-size="0.7em" baseline-shift="super">${e}</tspan>` : '');
    const SUBD = '₀₁₂₃₄₅₆₇₈₉';
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, cw = Math.min(chico ? 30 : 46, (W - 40) / Math.max(cols.length, 1)), x0 = Math.max(4, (W - 30 - cw * cols.length) / 2);
      let s = '';
      cols.forEach((k, i) => {
        const cx = x0 + 30 + cw * (i + 0.5), esR = rep.includes(k);
        if (esR) s += `<rect x="${cx - cw / 2 + 1}" y="8" width="${cw - 2}" height="94" rx="4" fill="var(--mar)" opacity=".14"/>`;
        if (k === dep) s += `<rect x="${cx - cw / 2 + 1}" y="8" width="${cw - 2}" height="94" rx="4" fill="none" stroke="var(--acento)" stroke-width="1.5"/>`;
        s += `<text x="${cx}" y="26" text-anchor="middle" style="fill:var(--ink);font-weight:700">${sym(k, 1)}</text>`;
        DIM[k].forEach((e, r) => { s += `<text x="${cx}" y="${50 + r * 22}" text-anchor="middle" ${e ? 'style="fill:var(--ink)"' : ''}>${e}</text>`; });
      });
      ['m', 'L', 't'].forEach((d, r) => { s += `<text x="${x0 + 22}" y="${50 + r * 22}" text-anchor="end" font-style="italic">${d}</text>`; });
      s += `<line x1="${x0 + 30}" x2="${x0 + 30 + cw * cols.length}" y1="33" y2="33" stroke="var(--linea)"/>`;
      s += `<text x="${W / 2}" y="124" text-anchor="middle">${chico ? '' : 'sombreadas: repetitivas · recuadro: dependiente · '}k = n − j = ${cols.length} − ${cols.length - nK} = ${nK}</text>`;
      const bw = chico ? Math.max(104, (W - 8) / 3) : 170, por = Math.max(1, Math.floor((W - 8) / bw)), bh = 84, fs = chico ? 15 : 17;
      const filas = Math.ceil(grupos.length / por), alto = Math.max(chico ? 240 : 300, 156 + filas * bh) + 'px';
      if (el.style.minHeight !== alto) { el.style.minHeight = alto; return; }
      const y0 = 146 + Math.max(0, Math.min(30, (H - 156 - filas * bh) / 2));
      grupos.forEach((g, i) => {
        const fx = (W - Math.min(por, grupos.length) * bw) / 2 + (i % por) * bw, fy = y0 + Math.floor(i / por) * bh;
        const num = Object.entries(g.ex).filter(([, e]) => e > 0), den = Object.entries(g.ex).filter(([, e]) => e < 0).map(([k, e]) => [k, -e]);
        const ancho = Math.max(num.length, den.length) * (fs - 2) + 10, cx = fx + 36 + (bw - 40) / 2;
        s += `<text x="${fx + 4}" y="${fy + (den.length ? 36 : 26)}" font-size="${fs - 2}">Π${SUBD[i + 1] || i + 1} =</text>`;
        s += `<text x="${cx}" y="${fy + 24}" text-anchor="middle" style="fill:var(--ink);font-size:${fs}px">${num.map(([k, e]) => sym(k, e)).join('')}</text>`;
        if (den.length) s += `<line x1="${cx - ancho / 2}" x2="${cx + ancho / 2}" y1="${fy + 31}" y2="${fy + 31}" stroke="var(--ink)"/><text x="${cx}" y="${fy + 50}" text-anchor="middle" style="fill:var(--ink);font-size:${fs}px">${den.map(([k, e]) => sym(k, e)).join('')}</text>`;
        if (g.n) s += `<text x="${cx}" y="${fy + 72}" text-anchor="middle" style="fill:var(--acento);font-weight:700">${G.esc(g.n)}</text>`;
      });
      svg.innerHTML = s;
    });
    const pre = box.querySelector('[name=pre]');
    const aplica = () => {
      const p = PRE[pre.value]; if (!p) return;
      box.querySelector('[name=dep]').value = p[0];
      IND.forEach(k => { box.querySelector(`[name=${k}]`).checked = p[1].includes(k); });
    };
    const libre = e => { if (e.target !== pre) pre.value = '9'; };
    pre.addEventListener('input', aplica); box.addEventListener('input', libre, true);
    G.onSalir(() => { pre.removeEventListener('input', aplica); box.removeEventListener('input', libre, true); });
    aplica();
    G.on(box, v => { calc(v); draw(); });
  }

  /* ================= 2. Colapso de datos Cd(Re) ================= */
  {
    const box = root.querySelector('#c07-col'), el = box.querySelector('.fig'), oV = root.querySelector('#c07-cv'), oF = root.querySelector('#c07-cf');
    const Cd = Re => 24 / Re + 6 / (1 + Math.sqrt(Re)) + 0.4;
    const CASOS = [
      [1.204, 1.825e-5, 0.01, 0.1, 30, '--mar'], [1.204, 1.825e-5, 0.10, 0.1, 30, '--agua'],
      [998, 1.002e-3, 0.01, 0.01, 3, '--acento'], [998, 1.002e-3, 0.05, 0.01, 3, '--ok'],
      [1260, 1.412, 0.02, 0.01, 2, '--ink2']
    ];
    let sem = 7; const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
    const pts = [];
    CASOS.forEach(([r, mu, D, a, b, col]) => {
      for (let i = 0; i < 11; i++) {
        const V = a * (b / a) ** (i / 10), Re = r * V * D / mu, cd = Cd(Re) * (1 + 0.08 * (rnd() - 0.5));
        pts.push({ V, F: cd * 0.5 * r * V * V * Math.PI * D * D / 4, Re, cd, col });
      }
    });
    const Fmin = Math.min(...pts.map(p => p.F)), Fmax = Math.max(...pts.map(p => p.F));
    oF.textContent = G.fmt(Fmin, 1) + ' a ' + G.fmt(Fmax, 0) + ' N';
    let vista = 0, t = 1, id = 0;
    const draw = G.fig(el, ({ W, H, svg }) => {
      const m = { l: 58, r: 14, t: 26, b: 36 };
      const x0 = G.log(0.005, 50, m.l, W - m.r), y0 = G.log(1e-7, 100, H - m.b, m.t);
      const x1 = G.log(0.1, 3e5, m.l, W - m.r), y1 = G.log(0.1, 500, H - m.b, m.t);
      const sup = e => '10' + String(Math.round(Math.log10(e))).replace('-', '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
      const ax = vista ? { x: x1, y: y1, xl: 'Re = ρVD/μ', yl: 'Cd' } : { x: x0, y: y0, xl: 'V (m/s)', yl: 'F (N)' };
      const s = t * t * (3 - 2 * t), u = vista ? s : 1 - s;
      let h = G.ejes({ W, H, x: ax.x, y: ax.y, m, xl: ax.xl, yl: ax.yl, fx: sup, fy: sup });
      if (vista && t >= 1) { const c = []; for (let i = 0; i <= 80; i++) { const R = 0.1 * 3e6 ** (i / 80); c.push([R, Cd(R)]); } h += `<path d="${G.path(c, x1, y1)}" fill="none" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="5 4"/>`; }
      for (const p of pts) {
        const px = x0(p.V) * (1 - u) + x1(p.Re) * u, py = y0(p.F) * (1 - u) + y1(p.cd) * u;
        h += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${W < 520 ? 3.5 : 4.5}" fill="var(${p.col})" fill-opacity=".85" stroke="var(--bg)" stroke-width="1"/>`;
      }
      svg.innerHTML = h;
    });
    const anim = () => { cancelAnimationFrame(id); if (G.RM.matches) { t = 1; draw(); return; } t = 0; const t0 = performance.now(); const f = now => { t = Math.min(1, (now - t0) / 900); draw(); if (t < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); };
    G.onSalir(() => cancelAnimationFrame(id));
    G.on(box, v => {
      const cambio = v.vista !== vista; vista = v.vista;
      oV.textContent = vista ? '2: Cd, Re' : '5: F, V, D, ρ, μ';
      if (cambio) anim(); else draw();
    });
  }

  /* ================= 3. Semejanza: Re contra Fr ================= */
  {
    const box = root.querySelector('#c07-sem'), el = box.querySelector('.fig');
    const o = id => root.querySelector('#c07-' + id), oVf = o('vf'), oVr = o('vr'), oNu = o('nu'), oRr = o('rr');
    const NU = [1.002e-6, 3.65e-7, 1.13e-7], nup = 1.002e-6;
    let v = { N: 50, Vp: 10, Lp: 100, fl: 0 };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const m = { l: 58, r: 16, t: 26, b: 36 }, num = NU[v.fl], chico = W < 520;
      const fr = N => v.Vp / Math.sqrt(N), re = N => v.Vp * N * num / nup;
      const lo = Math.min(fr(200), re(1)), hi = Math.max(fr(1), re(200));
      const y = G.log(10 ** Math.floor(Math.log10(lo)), 10 ** Math.ceil(Math.log10(hi)), H - m.b, m.t), x = G.log(1, 200, m.l, W - m.r);
      const cF = [], cR = []; for (let i = 0; i <= 60; i++) { const N = 200 ** (i / 60); cF.push([N, fr(N)]); cR.push([N, re(N)]); }
      const sup = e => e >= 1 && e <= 1000 ? G.fmt(e, 3) : '10' + String(Math.round(Math.log10(e))).replace('-', '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
      let h = G.ejes({ W, H, x, y, m, xl: chico ? 'N (escala 1:N)' : 'N (modelo a escala 1:N)', yl: 'Vm (m/s)', fx: sup, fy: sup });
      h += `<path d="${G.path(cF, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/><path d="${G.path(cR, x, y)}" fill="none" stroke="var(--acento)" stroke-width="3"/>`;
      const xi = x.inv(x(200) - 80);
      h += `<text x="${x(200) - 6}" y="${y(fr(xi)) - 8}" text-anchor="end" style="fill:var(--mar);font-weight:700">igualar Fr</text>`;
      h += `<text x="${x(200) - 6}" y="${y(re(xi)) + 18}" text-anchor="end" style="fill:var(--acento);font-weight:700">igualar Re</text>`;
      const Ns = (nup / num) ** (2 / 3);
      if (Ns > 1.01 && Ns <= 200) h += `<circle cx="${x(Ns)}" cy="${y(fr(Ns))}" r="6" fill="var(--ok)"/><text x="${x(Ns) + 22}" y="${y(fr(Ns)) + 4}" style="fill:var(--ok);font-weight:700">${chico ? 'ambos' : 'Re y Fr a la vez'}</text>`;
      h += `<line x1="${x(v.N)}" x2="${x(v.N)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink2)" stroke-dasharray="4 4"/>`;
      h += `<circle cx="${x(v.N)}" cy="${y(fr(v.N))}" r="5" fill="var(--mar)"/><circle cx="${x(v.N)}" cy="${y(re(v.N))}" r="5" fill="var(--acento)"/>`;
      svg.innerHTML = h;
    });
    G.on(box, nv => {
      v = nv; const num = NU[v.fl], N = v.N, Vf = v.Vp / Math.sqrt(N), Vr = v.Vp * N * num / nup;
      oVf.textContent = G.fmt(Vf, 2) + ' m/s'; oVr.textContent = G.fmt(Vr, Vr < 10 ? 2 : 0) + ' m/s';
      oNu.textContent = G.fmt(nup * N ** -1.5, 2) + ' m²/s';
      const Rem = Vf * (v.Lp / N) / num, Rep = v.Vp * v.Lp / nup;
      oRr.textContent = G.fmt(Rem / Rep, 3);
      draw();
    });
  }
});
