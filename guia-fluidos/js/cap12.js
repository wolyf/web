G.registrar(12, root => {
  const tT = (M, k) => 1 / (1 + (k - 1) / 2 * M * M);
  const tP = (M, k) => tT(M, k) ** (k / (k - 1));
  const tR = (M, k) => tT(M, k) ** (1 / (k - 1));
  const AR = (M, k) => (1 / M) * ((2 / (k + 1)) * (1 + (k - 1) / 2 * M * M)) ** ((k + 1) / (2 * (k - 1)));
  const Msub = (a, k) => a <= 1 ? 1 : G.raiz(M => AR(M, k) - a, 1e-6, 1);
  const Msup = (a, k) => a <= 1 ? 1 : G.raiz(M => AR(M, k) - a, 1, 60);
  const MdeP = (p, k) => Math.sqrt(Math.max(0, 2 / (k - 1) * (p ** (-(k - 1) / k) - 1)));
  const choque = (M1, k) => {
    const m1 = M1 * M1, M2 = Math.sqrt(((k - 1) * m1 + 2) / (2 * k * m1 - k + 1));
    const p21 = (2 * k * m1 - k + 1) / (k + 1), r21 = (k + 1) * m1 / (2 + (k - 1) * m1);
    return { M2, p21, r21, t21: p21 / r21, p0: r21 ** (k / (k - 1)) * (1 / p21) ** (1 / (k - 1)) };
  };
  const leyenda = (W, y0, items) => {
    let s = '', x = W - 10, y = y0;
    const anchos = items.map(i => i[0].length * 7 + 30), filas = [[]];
    let usado = 0; const max = W - 70;
    items.forEach((it, j) => { if (usado + anchos[j] > max && filas[filas.length - 1].length) { filas.push([]); usado = 0; } filas[filas.length - 1].push(j); usado += anchos[j]; });
    filas.forEach(f => {
      x = W - 10;
      for (let q = f.length - 1; q >= 0; q--) {
        const j = f[q], [t, c, d] = items[j];
        x -= anchos[j];
        s += `<line x1="${x}" x2="${x + 20}" y1="${y - 4}" y2="${y - 4}" stroke="${c}" stroke-width="3"${d ? ' stroke-dasharray="5 4"' : ''}/><text class="lg" x="${x + 25}" y="${y}">${t}</text>`;
      }
      y += 17;
    });
    return { s, filas: filas.length };
  };
  const nLeg = (W, items) => leyenda(W, 0, items).filas;

  /* ---------- 1. razones isentrópicas ---------- */
  {
    const box = root.querySelector('#c12-isen'), el = box.querySelector('.fig');
    const o = { t: root.querySelector('#c12-t'), p: root.querySelector('#c12-p'), r: root.querySelector('#c12-r'), a: root.querySelector('#c12-a') };
    let v = { M: 2, k: 1.4 }, kKey = 0, c = { t: [], p: [], r: [], a: [] };
    const items = [['T/T₀', 'var(--mar)'], ['P/P₀', 'var(--acento)'], ['ρ/ρ₀', 'var(--ok)'], ['A/A* (der.)', 'var(--ink2)', 1]];
    const Amax = 6;
    const draw = G.fig(el, ({ W, H, svg }) => {
      const nf = nLeg(W, items), m = { l: 44, r: 40, t: 30 + 17 * nf, b: 44 }, k = v.k;
      const x = G.lin(0, 3, m.l, W - m.r), y = G.lin(0, 1, H - m.b, m.t), ya = G.lin(0, Amax, H - m.b, m.t);
      let s = G.ejes({ W, H, x, y, m, xl: 'Ma', yl: 'razón', fy: t => G.fmt(t, 1) });
      for (let a = 0; a <= Amax; a += W < 520 ? 2 : 1) s += `<text x="${W - m.r + 6}" y="${ya(a) + 4}">${a}</text>`;
      s += `<line x1="${W - m.r}" x2="${W - m.r}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink2)"/>`;
      s += `<line x1="${x(1)}" x2="${x(1)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--linea)" stroke-dasharray="3 4"/>`;
      s += `<path d="${G.path(c.a, x, ya)}" fill="none" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="6 4"/>`;
      s += `<path d="${G.path(c.r, x, y)}" fill="none" stroke="var(--ok)" stroke-width="2.5"/>`;
      s += `<path d="${G.path(c.p, x, y)}" fill="none" stroke="var(--acento)" stroke-width="2.5"/>`;
      s += `<path d="${G.path(c.t, x, y)}" fill="none" stroke="var(--mar)" stroke-width="2.5"/>`;
      const M = v.M, A = AR(M, k);
      s += `<line x1="${x(M)}" x2="${x(M)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink)" stroke-width="1"/>`;
      s += [[tT(M, k), 'var(--mar)'], [tP(M, k), 'var(--acento)'], [tR(M, k), 'var(--ok)']].map(([q, col]) => `<circle cx="${x(M)}" cy="${y(q)}" r="4.5" fill="${col}"/>`).join('');
      if (A <= Amax) s += `<circle cx="${x(M)}" cy="${ya(A)}" r="4.5" fill="var(--bg)" stroke="var(--ink2)" stroke-width="2"/>`;
      s += leyenda(W, 18, items).s;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const { M, k } = v;
      if (k !== kKey) {
        kKey = k; c = { t: [], p: [], r: [], a: [] };
        for (let i = 0; i <= 300; i++) {
          const m = i / 100; c.t.push([m, tT(m, k)]); c.p.push([m, tP(m, k)]); c.r.push([m, tR(m, k)]);
          if (m > 0.08) c.a.push([m, Math.min(AR(m, k), Amax * 1.02)]);
        }
      }
      o.t.textContent = G.fmt(tT(M, k), 4); o.p.textContent = G.fmt(tP(M, k), 4); o.r.textContent = G.fmt(tR(M, k), 4); o.a.textContent = G.fmt(AR(M, k), 3);
      draw();
    });
  }

  /* ---------- 2. tobera convergente-divergente ---------- */
  {
    const box = root.querySelector('#c12-tob'), el = box.querySelector('.fig');
    const q = id => root.querySelector('#c12-' + id);
    const o = { reg: q('reg'), me: q('me'), pe: q('pe'), xs: q('xs'), mm: q('mm'), pc: q('pc') };
    const xt = 0.35, Ai = 2.5, N = 240;
    let v = { pb: 0.7, ae: 2, k: 1.4 }, R = null;
    const area = (x, ae) => x <= xt ? 1 + (Ai - 1) * ((xt - x) / xt) ** 2 : 1 + (ae - 1) * ((x - xt) / (1 - xt)) ** 2;
    const xDeA = (a, ae) => xt + (1 - xt) * Math.sqrt((a - 1) / (ae - 1));
    const xs_ = Array.from({ length: N + 1 }, (_, i) => i / N);
    const resolver = ({ pb, ae, k }) => {
      const Msb = Msub(ae, k), Msp = Msup(ae, k), pe1 = tP(Msb, k), pe3 = tP(Msp, k), pe2 = pe3 * choque(Msp, k).p21;
      const ramaSub = xs_.map(x => [x, tP(Msub(area(x, ae), k), k)]);
      const ramaSup = xs_.filter(x => x >= xt).map(x => [x, tP(Msup(area(x, ae), k), k)]);
      const tol = 0.0025;
      let reg, P, Me, Pe, mm = 1, xs = null, As = null;
      const isenSup = () => xs_.map(x => [x, tP(x < xt ? Msub(area(x, ae), k) : Msup(area(x, ae), k), k)]);
      if (pb >= 0.9995) {
        reg = 'Sin flujo'; P = xs_.map(x => [x, 1]); Me = 0; Pe = 1; mm = 0;
      } else if (pb > pe1 + tol) {
        Me = MdeP(pb, k); const As_ = ae / AR(Me, k); mm = As_;
        P = xs_.map(x => [x, tP(Msub(area(x, ae) / As_, k), k)]); Pe = pb; reg = 'Subsónico (venturi)';
      } else if (pb >= pe1 - tol) {
        reg = 'Crítico: Ma = 1 solo en la garganta'; P = ramaSub; Me = Msb; Pe = pe1;
      } else if (pb > pe2 + tol) {
        const peDe = a => { const s = choque(Msup(a, k), k), M2 = Msub(ae * s.p0, k); return s.p0 * tP(M2, k); };
        As = G.raiz(a => peDe(a) - pb, 1 + 1e-9, ae); xs = xDeA(As, ae);
        const s = choque(Msup(As, k), k), A2 = 1 / s.p0;
        P = []; for (const x of xs_) { if (x <= xs) P.push([x, tP(x < xt ? Msub(area(x, ae), k) : Msup(area(x, ae), k), k)]); }
        P.push([xs, tP(Msup(As, k), k)], [xs, s.p0 * tP(s.M2, k)]);
        for (const x of xs_) if (x > xs) P.push([x, s.p0 * tP(Msub(area(x, ae) / A2, k), k)]);
        Me = Msub(ae / A2, k); Pe = pb; reg = 'Choque normal dentro';
      } else if (pb >= pe2 - tol) {
        const s = choque(Msp, k); reg = 'Choque normal en la salida'; P = isenSup(); P.push([1, pe2]); Me = s.M2; Pe = pe2; xs = 1; As = ae;
      } else if (pb > pe3 + tol) {
        reg = 'Sobreexpandido (choques oblicuos fuera)'; P = isenSup(); Me = Msp; Pe = pe3;
      } else if (pb >= pe3 - tol) {
        reg = 'Diseño: Pₑ = Pb'; P = isenSup(); Me = Msp; Pe = pe3;
      } else {
        reg = 'Subexpandido (expansión fuera)'; P = isenSup(); Me = Msp; Pe = pe3;
      }
      return { reg, P, Me, Pe, mm, xs, As, pe1, pe2, pe3, ramaSub, ramaSup };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      if (!R) return;
      const chico = W < 520, m = { l: chico ? 42 : 50, r: chico ? 30 : 48, t: 0, b: 44 };
      const hT = Math.round(H * 0.27), x = G.lin(0, 1.12, m.l, W - m.r);
      m.t = hT + 34;
      const y = G.lin(0, 1.05, H - m.b, m.t);
      const rmax = Math.sqrt(Math.max(Ai, v.ae)), yc = 6 + hT / 2, sc = (hT / 2 - 6) / rmax;
      const sup = xs_.map(t => [x(t), yc - sc * Math.sqrt(area(t, v.ae))]), inf = sup.map(([a, b]) => [a, 2 * yc - b]);
      const dpts = p => p.map((pt, i) => (i ? 'L' : 'M') + pt[0].toFixed(1) + ',' + pt[1].toFixed(1)).join('');
      let s = `<path d="${dpts(sup)}${dpts(inf.slice().reverse()).replace('M', 'L')}Z" fill="var(--agua)" opacity=".22"/>`;
      s += `<path d="${dpts(sup)}" fill="none" stroke="var(--ink)" stroke-width="2"/><path d="${dpts(inf)}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
      s += `<line x1="${x(xt)}" x2="${x(xt)}" y1="${yc - sc}" y2="${yc + sc}" stroke="var(--ink2)" stroke-dasharray="3 3"/>`;
      if (!chico) s += `<text x="${x(xt)}" y="${yc + sc + 16}" text-anchor="middle">garganta</text>`;
      if (R.xs != null) { const r = sc * Math.sqrt(area(R.xs, v.ae)); s += `<line x1="${x(R.xs)}" x2="${x(R.xs)}" y1="${yc - r}" y2="${yc + r}" stroke="var(--acento)" stroke-width="4"/>`; }
      if (R.mm > 0) s += `<path d="M${x(0.03)},${yc}h${chico ? 22 : 34}" stroke="var(--acento)" stroke-width="2.5" marker-end="url(#c12-fl)"/>`;
      s += `<defs><marker id="c12-fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--acento)"/></marker></defs>`;
      s += G.ejes({ W, H, x, y, m, xl: chico ? 'x/L' : 'posición x/L', yl: 'P/P₀', fx: t => t > 1.001 ? '' : G.fmt(t, 1), fy: t => G.fmt(t, 1) });
      s += `<rect x="${x(1)}" y="${m.t}" width="${x(1.12) - x(1)}" height="${H - m.b - m.t}" fill="var(--bg2)" opacity=".7"/>`;
      if (!chico) s += `<text x="${(x(1) + x(1.12)) / 2}" y="${m.t + 14}" text-anchor="middle">fuera</text>`;
      s += `<path d="${G.path(R.ramaSub, x, y)}" fill="none" stroke="var(--linea)" stroke-width="2"/><path d="${G.path(R.ramaSup, x, y)}" fill="none" stroke="var(--linea)" stroke-width="2"/>`;
      s += `<line x1="${x(xt)}" x2="${x(xt)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--linea)" stroke-dasharray="3 4"/>`;
      s += `<path d="${G.path(R.P, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      s += `<line x1="${x(1)}" x2="${x(1.12)}" y1="${y(v.pb)}" y2="${y(v.pb)}" stroke="var(--acento)" stroke-width="3" stroke-dasharray="6 3"/>`;
      if (Math.abs(R.Pe - v.pb) > 0.004) s += `<line x1="${x(1)}" x2="${x(1)}" y1="${y(R.Pe)}" y2="${y(v.pb)}" stroke="var(--acento)" stroke-width="1.5" stroke-dasharray="2 3"/>`;
      s += `<text x="${x(1.12) + 4}" y="${y(v.pb) + 4}" text-anchor="start">P<tspan baseline-shift="sub" font-size="10">b</tspan></text>`;
      s += `<circle cx="${x(1)}" cy="${y(R.Pe)}" r="4.5" fill="var(--mar)"/>`;
      svg.innerHTML = s;
    });
    const upd = G.on(box, nv => {
      v = nv; R = resolver(v);
      o.reg.textContent = R.reg;
      o.me.textContent = G.fmt(R.Me, 3);
      o.pe.textContent = G.fmt(R.Pe, 4);
      o.xs.textContent = R.xs == null ? 'no hay' : `x/L = ${G.fmt(R.xs, 3)}, A/Aₜ = ${G.fmt(R.As, 2)}`;
      o.mm.textContent = G.fmt(R.mm, 3);
      o.pc.textContent = `${G.fmt(R.pe1, 3)} · ${G.fmt(R.pe2, 3)} · ${G.fmt(R.pe3, 3)}`;
      draw();
    });
    box.querySelector('.btns').addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a || !R) return;
      const inp = box.querySelector('input[name=pb]');
      inp.value = R['p' + a]; upd();
    });
  }

  /* ---------- 3. choque normal ---------- */
  {
    const box = root.querySelector('#c12-choque'), el = box.querySelector('.fig');
    const q = id => root.querySelector('#c12-' + id);
    const o = { m2: q('m2'), p21: q('p21'), t21: q('t21'), r21: q('r21'), p0: q('p0'), ds: q('ds') };
    let v = { M: 2, k: 1.4 }, kKey = 0, cur = [];
    const items = [['Ma₂', 'var(--mar)'], ['P₂/P₁', 'var(--acento)'], ['T₂/T₁', 'var(--ok)'], ['ρ₂/ρ₁', 'var(--agua)'], ['P₀₂/P₀₁', 'var(--ink2)', 1]];
    const keys = ['M2', 'p21', 't21', 'r21', 'p0'];
    const draw = G.fig(el, ({ W, H, svg }) => {
      const nf = nLeg(W, items), m = { l: 44, r: 16, t: 30 + 17 * nf, b: 44 }, k = v.k;
      const x = G.lin(1, 5, m.l, W - m.r), y = G.log(0.05, 50, H - m.b, m.t);
      let s = G.ejes({ W, H, x, y, m, xl: 'Ma₁', yl: 'razón (log)', fy: t => G.fmt(t, 2) });
      for (const t of [0.5, 2, 5, 20]) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" stroke="var(--linea)" stroke-dasharray="2 4"/>`;
      cur.forEach((c, j) => { s += `<path d="${G.path(c, x, y)}" fill="none" stroke="${items[j][1]}" stroke-width="2.5"${items[j][2] ? ' stroke-dasharray="6 4"' : ''}/>`; });
      const c = choque(v.M, k);
      s += `<line x1="${x(v.M)}" x2="${x(v.M)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink)"/>`;
      keys.forEach((kk, j) => { s += `<circle cx="${x(v.M)}" cy="${y(c[kk])}" r="4.5" fill="${items[j][1]}"/>`; });
      s += leyenda(W, 18, items).s;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv;
      if (v.k !== kKey) {
        kKey = v.k; cur = keys.map(() => []);
        for (let i = 0; i <= 200; i++) { const M = 1 + i / 50, c = choque(M, v.k); keys.forEach((kk, j) => cur[j].push([M, c[kk]])); }
      }
      const c = choque(v.M, v.k);
      o.m2.textContent = G.fmt(c.M2, 4); o.p21.textContent = G.fmt(c.p21, 3); o.t21.textContent = G.fmt(c.t21, 3);
      o.r21.textContent = G.fmt(c.r21, 3); o.p0.textContent = G.fmt(c.p0, 4); o.ds.textContent = G.fmt(-Math.log(c.p0), 4);
      draw();
    });
  }
});
