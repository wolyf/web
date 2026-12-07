G.registrar(5, root => {
  const g = 9.81;

  /* ---------- (a) Vaciado de un tanque: Torricelli + masa, RK4 frente a exacta ---------- */
  {
    const box = root.querySelector('#c05-tanque'), el = box.querySelector('.fig');
    const te = root.querySelector('#c05-te'), v0 = root.querySelector('#c05-v0'), q0 = root.querySelector('#c05-q0'), er = root.querySelector('#c05-er');
    const btn = box.querySelector('[data-a="play"]');
    let v = {}, k = 1, tv = 1, num = [], tc = 0, dyn = null;
    const exacta = t => { const s = Math.sqrt(v.h0) - k * t / 2; return s > 0 ? s * s : 0; };
    const calc = () => {
      const At = Math.PI * v.Dt ** 2 / 4, Ao = Math.PI * (v.d / 100) ** 2 / 4;
      k = v.Cd * Ao / At * Math.sqrt(2 * g);
      tv = 2 * Math.sqrt(v.h0) / k;
      const f = (t, y) => [-k * Math.sqrt(Math.max(y[0], 0))];
      const dt = tv / v.N; let y = [v.h0], emax = 0; num = [[0, v.h0]];
      for (let i = 1; i <= v.N; i++) { y = G.rk4(f, (i - 1) * dt, y, dt); y[0] = Math.max(y[0], 0); num.push([i * dt, y[0]]); emax = Math.max(emax, Math.abs(y[0] - exacta(i * dt))); }
      const V0 = Math.sqrt(2 * g * v.h0);
      te.textContent = tv < 120 ? G.fmt(tv, 1) + ' s' : G.fmt(tv / 60, 2) + ' min';
      v0.textContent = G.fmt(V0, 2) + ' m/s';
      q0.textContent = G.fmt(v.Cd * Ao * V0 * 1000, 2) + ' L/s';
      er.textContent = G.fmt(emax * 1000, 1) + ' mm';
    };
    const actual = () => {
      if (!dyn) return;
      const hc = exacta(tc), { x, y, ty, tu, tx0, tw, jw, mb, mt, agua, chorro, htxt, cur, pt } = dyn;
      const yh = ty(hc), y0 = ty(0);
      agua.setAttribute('y', yh); agua.setAttribute('height', Math.max(0, y0 - yh));
      htxt.setAttribute('y', Math.max(yh - 6, mt + 4)); htxt.textContent = G.fmt(hc, 2) + ' m';
      if (hc > 0.002) {
        const alc = Math.min(30, Math.sqrt(2 * g * hc) * 4);
        chorro.setAttribute('d', `M${tx0 + tw},${y0 - jw / 2 - 2} q${alc},0 ${alc + 4},${Math.min(mb - 6, 14 + alc / 2)}`);
        chorro.setAttribute('visibility', 'visible');
      } else chorro.setAttribute('visibility', 'hidden');
      const px = x(tc / tu);
      cur.setAttribute('x1', px); cur.setAttribute('x2', px);
      pt.setAttribute('cx', px); pt.setAttribute('cy', y(hc));
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, wT = chico ? 78 : 150;
      const m = { l: wT + 54, r: 14, t: 26, b: 44 };
      const tu = tv < 120 ? 1 : 60, ul = tu === 1 ? 's' : 'min';
      const x = G.lin(0, tv * 1.04 / tu, m.l, W - m.r), y = G.lin(0, v.h0 * 1.08, H - m.b, m.t);
      const pts = []; for (let i = 0; i <= 120; i++) { const t = tv * 1.04 * i / 120; pts.push([t / tu, exacta(t)]); }
      const ty = G.lin(0, v.h0 * 1.08, H - m.b, m.t), tx0 = 8, tw = wT - 34;
      const jw = Math.max(2, Math.min(10, v.d * 1.2));
      const s = `<rect data-agua x="${tx0}" y="${ty(0)}" width="${tw}" height="0" fill="var(--agua)" opacity=".45"/>` +
        `<path d="M${tx0},${ty(v.h0 * 1.06)}V${ty(0)}H${tx0 + tw}V${ty(v.h0 * 1.06)}" fill="none" stroke="var(--ink2)" stroke-width="2"/>` +
        `<line x1="${tx0}" x2="${tx0 + tw}" y1="${ty(v.h0)}" y2="${ty(v.h0)}" stroke="var(--ink2)" stroke-dasharray="3 3"/>` +
        `<path data-chorro d="" fill="none" stroke="var(--acento)" stroke-width="${jw}" stroke-linecap="round" opacity=".8" visibility="hidden"/>` +
        `<text data-htxt x="${tx0 + tw / 2}" y="${m.t + 4}" text-anchor="middle"></text>`;
      svg.innerHTML = G.ejes({ W, H, x, y, m, xl: 't (' + ul + ')', yl: 'h (m)' }) + s +
        `<path d="${G.path(pts, x, y)}" fill="none" stroke="var(--mar)" stroke-width="2.5"/>` +
        num.map(p => `<circle cx="${x(p[0] / tu)}" cy="${y(p[1])}" r="4" fill="var(--acento)"/>`).join('') +
        `<line data-cur x1="0" x2="0" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink2)" stroke-dasharray="4 4"/>` +
        `<circle data-pt cx="0" cy="0" r="5" fill="none" stroke="var(--ink)" stroke-width="2"/>` +
        (chico ? '' : `<g><line x1="${W - m.r - 150}" x2="${W - m.r - 128}" y1="${m.t + 12}" y2="${m.t + 12}" stroke="var(--mar)" stroke-width="2.5"/><text x="${W - m.r - 122}" y="${m.t + 16}">exacta</text><circle cx="${W - m.r - 139}" cy="${m.t + 32}" r="4" fill="var(--acento)"/><text x="${W - m.r - 122}" y="${m.t + 36}">RK4</text></g>`);
      dyn = {
        x, y, ty, tu, tx0, tw, jw, mb: m.b, mt: m.t,
        agua: svg.querySelector('[data-agua]'), chorro: svg.querySelector('[data-chorro]'),
        htxt: svg.querySelector('[data-htxt]'), cur: svg.querySelector('[data-cur]'), pt: svg.querySelector('[data-pt]')
      };
      actual();
    });
    const lp = G.loop(el, dt => { tc += dt * tv / 6; if (tc > tv * 1.04) tc = 0; actual(); }, { auto: false });
    btn.addEventListener('click', () => { btn.textContent = lp.toggle() ? 'Pausa' : 'Animar'; });
    G.on(box, nv => { v = nv; calc(); if (!lp.on) tc = 0.3 * tv; draw(); });
  }

  /* ---------- (b) Venturi: continuidad + Bernoulli, cavitación ---------- */
  {
    const box = root.querySelector('#c05-venturi'), el = box.querySelector('.fig');
    const o = ['v1', 'v2', 'dp', 'p2', 'cav'].reduce((a, n) => (a[n] = root.querySelector('#c05-' + n), a), {});
    const rho = 998, Pv = 2.34, D = 0.10;
    let v = {}, V1 = 0, P2 = 0;
    const Dx = x => { const d = v.d / 100; if (x <= 15 || x >= 85) return D; if (x < 35) return D + (d - D) * (x - 15) / 20; if (x <= 45) return d; return d + (D - d) * (x - 45) / 40; };
    const Px = x => { const V = v.Q / 1000 / (Math.PI * Dx(x) ** 2 / 4); return v.P1 + rho * (V1 * V1 - V * V) / 2000; };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: chico ? 44 : 56, r: 14, t: 0, b: 44 };
      const Hd = Math.round(H * 0.36), yc = Hd / 2 + 6, rs = (Hd / 2 - 10) / (D / 2);
      const x = G.lin(0, 100, m.l, W - m.r);
      const sup = [], inf = [];
      for (let i = 0; i <= 100; i += 1) { sup.push([i, yc - Dx(i) / 2 * rs]); inf.push([i, yc + Dx(i) / 2 * rs]); }
      const id = q => q, pd = arr => G.path(arr, x, id);
      let s = `<path d="${pd(sup)}L${x(100)},${yc + D / 2 * rs}${pd(inf.slice().reverse()).replace('M', 'L')}Z" fill="var(--agua)" opacity=".25"/>` +
        `<path d="${pd(sup)}" fill="none" stroke="var(--ink2)" stroke-width="2"/><path d="${pd(inf)}" fill="none" stroke="var(--ink2)" stroke-width="2"/>`;
      for (const fr of [-0.6, 0, 0.6]) s += `<path d="${pd(sup.map(p => [p[0], yc + fr * Dx(p[0]) / 2 * rs]))}" fill="none" stroke="var(--mar)" stroke-width="1" opacity=".7"/>`;
      s += `<path d="M${x(2)},${yc}h${chico ? 22 : 34}" stroke="var(--acento)" stroke-width="3" marker-end="url(#c05-fl)"/>`;
      s += `<text x="${x(7)}" y="${Math.max(12, yc - D / 2 * rs - 6)}" text-anchor="middle">1</text><text x="${x(40)}" y="${yc - Dx(40) / 2 * rs - 6}" text-anchor="middle">2</text>`;
      const m2 = { l: m.l, r: m.r, t: Hd + 34, b: m.b };
      const pmax = Math.max(v.P1, 110) * 1.08, y = G.lin(0, pmax, H - m2.b, m2.t);
      const cav = P2 < Pv, pts = [];
      for (let i = 0; i <= 200; i++) { const xi = i / 2; pts.push([xi, Math.max(Px(xi), Pv)]); }
      s += G.ejes({ W, H, x, y, m: m2, xl: 'x (cm)', yl: 'P absoluta (kPa)', ny: 4 });
      if (cav) { const xs = pts.filter(p => p[1] <= Pv + 1e-9).map(p => p[0]); s += `<rect x="${x(xs[0])}" y="${m2.t}" width="${x(xs[xs.length - 1]) - x(xs[0])}" height="${H - m2.b - m2.t}" fill="var(--acento)" opacity=".15"/><rect x="${x(xs[0])}" y="${yc - Dx(40) / 2 * rs}" width="${x(xs[xs.length - 1]) - x(xs[0])}" height="${Dx(40) * rs}" fill="var(--acento)" opacity=".35"/>`; }
      s += `<line x1="${m2.l}" x2="${W - m2.r}" y1="${y(101.3)}" y2="${y(101.3)}" stroke="var(--ink2)" stroke-dasharray="5 4"/><text x="${W - m2.r - 4}" y="${y(101.3) - 6}" text-anchor="end">P atm</text>`;
      s += `<line x1="${m2.l}" x2="${W - m2.r}" y1="${y(Pv)}" y2="${y(Pv)}" stroke="var(--acento)" stroke-dasharray="5 4"/><text x="${W - m2.r - 4}" y="${y(Pv) - 6}" text-anchor="end">P vapor</text>`;
      s += `<path d="${G.path(pts, x, y)}" fill="none" stroke="var(--mar)" stroke-width="2.5"/>`;
      const p2 = Math.max(P2, Pv);
      s += `<circle cx="${x(40)}" cy="${y(p2)}" r="5" fill="var(--acento)"/><text x="${x(40)}" y="${y(p2) - 10 < m2.t + 12 ? y(p2) + 20 : y(p2) - 10}" text-anchor="middle">${cav ? 'cavitación' : G.fmt(P2, 1) + ' kPa'}</text>`;
      svg.innerHTML = `<defs><marker id="c05-fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10Z" fill="var(--acento)"/></marker></defs>` + s;
    });
    G.on(box, nv => {
      v = nv;
      const Q = v.Q / 1000, A1 = Math.PI * D * D / 4, A2 = Math.PI * (v.d / 100) ** 2 / 4;
      V1 = Q / A1; const V2 = Q / A2, dp = rho * (V2 * V2 - V1 * V1) / 2000; P2 = v.P1 - dp;
      o.v1.textContent = G.fmt(V1, 2) + ' m/s'; o.v2.textContent = G.fmt(V2, 2) + ' m/s';
      o.dp.textContent = G.fmt(dp, 1) + ' kPa';
      o.p2.textContent = P2 < Pv ? '< P vapor' : G.fmt(P2, 1) + ' kPa';
      o.cav.textContent = P2 < Pv ? 'cavita' : 'sin cavitación';
      o.cav.style.color = P2 < Pv ? 'var(--acento)' : 'var(--ok)';
      draw();
    });
  }

  /* ---------- (c) EGL y HGL con bomba o turbina y pérdidas ---------- */
  {
    const box = root.querySelector('#c05-lineas'), el = box.querySelector('.fig');
    const o = ['q', 'vv', 'hl', 'w', 'pm'].reduce((a, n) => (a[n] = root.querySelector('#c05-' + n), a), {});
    const zA = 10, D1 = 0.12, f = 0.02, rho = 1000;
    const t1 = [[0, 6], [4, 1], [14, 1]], t2 = [[14, 1], [22, 1], [28, 9], [34, 9], [38, 5]];
    const largo = t => t.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - t[i][0], p[1] - t[i][1]), 0);
    const L1 = largo(t1), L2 = largo(t2);
    let v = {}, sol = null;
    const tramo = (t, E0, j, hv) => {
      const out = []; let s = 0;
      for (let i = 1; i < t.length; i++) {
        const [xa, za] = t[i - 1], [xb, zb] = t[i], l = Math.hypot(xb - xa, zb - za);
        for (let k = 0; k <= 20; k++) { const r = k / 20, E = E0 - j * (s + r * l); out.push({ x: xa + r * (xb - xa), z: za + r * (zb - za), E, P: E - hv }); }
        s += l;
      }
      return out;
    };
    const calc = () => {
      const D2 = v.D2 / 100, r = (D2 / D1) ** 2, hp = v.maq === 1 ? v.hm : 0, ht = v.maq === 2 ? v.hm : 0;
      const Kc = 0.42 * (1 - r);
      const c = r * r * (0.5 + f * L1 / D1) + Kc + f * L2 / D2 + 1;
      const dH = zA - v.zB + hp - ht;
      if (dH <= 0) { sol = null; return; }
      const hv2 = dH / c, hv1 = r * r * hv2, V2 = Math.sqrt(2 * g * hv2), Q = V2 * Math.PI * D2 * D2 / 4;
      const a = tramo(t1, zA - 0.5 * hv1, f / D1 * hv1, hv1);
      const E1 = a[a.length - 1].E + hp - ht - Kc * hv2;
      const b = tramo(t2, E1, f / D2 * hv2, hv2);
      sol = { a, b, hv1, hv2, V2, Q, hp, ht, hL: c * hv2, Ebef: a[a.length - 1].E, E1 };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: chico ? 40 : 50, r: 12, t: 34, b: 44 };
      let zmax = Math.max(zA, v.zB) + 2;
      if (sol) zmax = Math.max(zmax, sol.E1 + 1, sol.Ebef + 1);
      const x = G.lin(-6, 44, m.l, W - m.r), y = G.lin(0, Math.ceil(zmax / 5) * 5, H - m.b, m.t);
      let s = G.ejes({ W, H, x, y, m, xl: 'x (m)', yl: 'altura (m)', nx: chico ? 4 : 6 });
      s += `<rect x="${x(-6)}" y="${y(zA)}" width="${x(0) - x(-6)}" height="${y(0) - y(zA)}" fill="var(--agua)" opacity=".35"/>`;
      s += `<rect x="${x(38)}" y="${y(v.zB)}" width="${x(44) - x(38)}" height="${y(0) - y(v.zB)}" fill="var(--agua)" opacity=".35"/>`;
      s += `<text x="${x(-3)}" y="${y(zA) - 6}" text-anchor="middle">A</text><text x="${x(41)}" y="${y(v.zB) - 6}" text-anchor="middle">B</text>`;
      const w1 = chico ? 6 : 9, w2 = w1 * v.D2 / 12;
      s += `<path d="${G.path(t1, x, y)}" fill="none" stroke="var(--ink2)" stroke-width="${w1}" stroke-linejoin="round" opacity=".55"/>`;
      s += `<path d="${G.path(t2, x, y)}" fill="none" stroke="var(--ink2)" stroke-width="${Math.max(3, w2)}" stroke-linejoin="round" opacity=".55"/>`;
      if (sol) {
        const all = sol.a.concat(sol.b);
        let seg = [];
        const flush = () => { if (seg.length > 1) s += `<path d="${G.path(seg, x, y)}" fill="none" stroke="var(--acento)" stroke-width="${Math.max(4, w2)}" opacity=".6"/>`; seg = []; };
        for (const p of sol.b) { if (p.P < p.z) seg.push([p.x, p.z]); else flush(); }
        flush();
        const egl = [[-6, zA], [0, zA]].concat(sol.a.map(p => [p.x, p.E]), sol.b.map(p => [p.x, p.E]), [[38, v.zB], [44, v.zB]]);
        const hgl = [[-6, zA], [0, zA]].concat(sol.a.map(p => [p.x, p.P]), sol.b.map(p => [p.x, p.P]), [[38, v.zB], [44, v.zB]]);
        s += `<path d="${G.path(hgl, x, y)}" fill="none" stroke="var(--mar)" stroke-width="2.5" stroke-dasharray="7 4"/>`;
        s += `<path d="${G.path(egl, x, y)}" fill="none" stroke="var(--acento)" stroke-width="2.5"/>`;
        let pmin = all[0]; for (const p of all) if (p.P - p.z < pmin.P - pmin.z) pmin = p;
        s += `<circle cx="${x(pmin.x)}" cy="${y(pmin.z)}" r="5" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
      } else {
        s += `<text x="${(m.l + W - m.r) / 2}" y="${m.t + 30}" text-anchor="middle">sin flujo de A a B: la carga disponible no alcanza</text>`;
      }
      if (v.maq) s += `<circle cx="${x(14)}" cy="${y(1)}" r="${chico ? 9 : 12}" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/><text x="${x(14)}" y="${y(1) + 5}" text-anchor="middle" style="fill:var(--ink)">${v.maq === 1 ? 'B' : 'T'}</text>`;
      const lx = W - m.r - (chico ? 150 : 250);
      s += `<line x1="${lx}" x2="${lx + 20}" y1="12" y2="12" stroke="var(--acento)" stroke-width="2.5"/><text x="${lx + 25}" y="16">${chico ? 'EGL' : 'línea de energía'}</text>`;
      s += `<line x1="${lx + (chico ? 70 : 140)}" x2="${lx + (chico ? 90 : 160)}" y1="12" y2="12" stroke="var(--mar)" stroke-width="2.5" stroke-dasharray="7 4"/><text x="${lx + (chico ? 95 : 165)}" y="16">${chico ? 'HGL' : 'piezométrica'}</text>`;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; calc();
      if (!sol) { for (const k in o) o[k].textContent = '0'; o.pm.textContent = 'sin flujo'; draw(); return; }
      const mg = rho * g * sol.Q, all = sol.a.concat(sol.b);
      let pm = Infinity; for (const p of all) pm = Math.min(pm, rho * g * (p.P - p.z) / 1000);
      o.q.textContent = G.fmt(sol.Q * 1000, 1) + ' L/s';
      o.vv.textContent = G.fmt(sol.V2, 2) + ' m/s';
      o.hl.textContent = G.fmt(sol.hL, 2) + ' m';
      const Wk = v.maq === 1 ? mg * sol.hp / v.eta / 1000 : v.maq === 2 ? v.eta * mg * sol.ht / 1000 : 0;
      o.w.textContent = v.maq ? G.fmt(Wk, 2) + ' kW' : 'sin máquina';
      o.pm.textContent = G.fmt(pm, 1) + ' kPa';
      o.pm.style.color = pm < 0 ? 'var(--acento)' : '';
      draw();
    });
  }
});
