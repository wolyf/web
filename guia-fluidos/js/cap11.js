G.registrar(11, root => {
  const g = 9.81;
  const FL = [{ rho: 1.204, mu: 1.825e-5 }, { rho: 998, mu: 1.002e-3 }];
  // correlación de Morrison (2013) para esfera lisa
  const cdS = Re => 24 / Re + 2.6 * (Re / 5) / (1 + (Re / 5) ** 1.52) + 0.411 * (Re / 263000) ** -7.94 / (1 + (Re / 263000) ** -8) + 0.25 * (Re / 1e6) / (1 + Re / 1e6);
  const txt = (x, y, s, a = 'start', c) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}"${c ? ` style="fill:${c}"` : ''}>${s}</text>`;
  const fx10 = v => { const e = Math.round(Math.log10(v)); return e === 0 ? '1' : e === 1 ? '10' : '10' + String(e).replace('-', '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]); };
  const linea = (pts, x, y, c, w = 2.5, dash) => `<path d="${G.path(pts, x, y)}" fill="none" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const rango = (a, b, n, f) => { const o = []; for (let i = 0; i <= n; i++) { const t = 10 ** (a + (b - a) * i / n); o.push([t, f(t)]); } return o; };

  /* ---------- placa plana ---------- */
  {
    const box = root.querySelector('#c11-placa'), el = box.querySelector('.fig');
    const lam = R => 1.328 / Math.sqrt(R), tur = R => 0.074 / R ** 0.2, mix = R => 0.074 / R ** 0.2 - 1742 / R;
    const cfReal = R => R < 5e5 ? lam(R) : mix(R);
    const cL1 = rango(3, Math.log10(5e5), 60, lam), cL2 = rango(Math.log10(5e5), 9, 60, lam);
    const cT1 = rango(Math.log10(5e5), 7, 60, tur), cT2 = rango(3, Math.log10(5e5), 60, tur), cT3 = rango(7, 9, 30, tur);
    const cM1 = rango(Math.log10(5e5), 7, 60, mix), cM2 = rango(7, 9, 30, mix);
    let v = {}, Re = 1e6;
    const draw = G.fig(el, ({ W, H, svg }) => {
      const ch = W < 520, m = { l: 56, r: 14, t: 28, b: 38 };
      const x = G.log(1e3, 1e9, m.l, W - m.r), y = G.log(5e-4, 5e-2, H - m.b, m.t);
      let s = G.ejes({ W, H, x, y, m, xl: ch ? 'ReL' : 'Reynolds ReL', yl: 'Cf', fx: fx10, fy: v => G.fmt(v, 4) });
      s += `<line x1="${x(5e5)}" x2="${x(5e5)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink2)" stroke-dasharray="3 4"/>`;
      s += linea(cL1, x, y, 'var(--mar)') + linea(cL2, x, y, 'var(--mar)', 1.5, '5 5');
      s += linea(cT1, x, y, 'var(--agua)') + linea(cT2, x, y, 'var(--agua)', 1.5, '5 5') + linea(cT3, x, y, 'var(--agua)', 1.5, '5 5');
      s += linea(cM1, x, y, 'var(--ok)') + linea(cM2, x, y, 'var(--ok)', 1.5, '5 5');
      s += txt(x(2e3), y(lam(2e3)) - 10, 'laminar', 'start', 'var(--mar)');
      s += txt(x(ch ? 3e7 : 1e8), y(tur(ch ? 3e7 : 1e8)) - 10, 'turbulento', 'middle', 'var(--agua)');
      s += txt(x(1.2e6), y(mix(1.2e6)) + 20, 'mixto', 'start', 'var(--ok)');
      if (!ch) s += txt(x(5e5) + 5, m.t + 14, 'Re cr = 5×10⁵');
      const cf = cfReal(Re), px = x(Math.min(Math.max(Re, 1e3), 1e9)), py = y(cf);
      s += `<circle cx="${px}" cy="${py}" r="7" fill="var(--acento)" stroke="var(--bg)" stroke-width="2"/>`;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const f = FL[v.f], nu = f.mu / f.rho; Re = v.V * v.L / nu;
      const cf = cfReal(Re), xc = 5e5 * nu / v.V;
      root.querySelector('#c11-pre').textContent = G.fmt(Re, 0);
      root.querySelector('#c11-pxc').textContent = xc >= v.L ? '> L' : G.fmt(xc, 3) + ' m';
      root.querySelector('#c11-prg').textContent = Re < 5e5 ? 'laminar' : Re <= 1e7 ? 'mixto' : 'fuera de rango';
      root.querySelector('#c11-pcf').textContent = G.fmt(cf, 5);
      root.querySelector('#c11-pfd').textContent = G.fmt(cf * 0.5 * f.rho * v.V ** 2 * v.L, 3) + ' N';
      draw();
    });
  }

  /* ---------- CD de esfera ---------- */
  {
    const box = root.querySelector('#c11-cd'), el = box.querySelector('.fig');
    const stCur = rango(-1, 1.3, 40, R => 24 / R), cdCur = rango(-1, 6, 400, cdS);
    let Re = 1e5;
    const reg = R => R < 1 ? 'Stokes' : R < 1e3 ? 'separación' : R < 2e5 ? 'Newton' : R < 5e5 ? 'crisis' : 'turbulento';
    const draw = G.fig(el, ({ W, H, svg }) => {
      const ch = W < 520, m = { l: 48, r: 14, t: 28, b: 38 };
      const x = G.log(0.1, 1e6, m.l, W - m.r), y = G.log(0.05, 400, H - m.b, m.t);
      let s = G.ejes({ W, H, x, y, m, xl: 'Re = VD/ν', yl: 'CD', fx: fx10, fy: v => G.fmt(v, 2) });
      s += `<rect x="${x(2e5)}" y="${m.t}" width="${x(5e5) - x(2e5)}" height="${H - m.b - m.t}" fill="var(--acento)" opacity=".10"/>`;
      s += `<rect x="${x(1e3)}" y="${m.t}" width="${x(2e5) - x(1e3)}" height="${H - m.b - m.t}" fill="var(--agua)" opacity=".08"/>`;
      s += linea(stCur, x, y, 'var(--ink2)', 1.5, '6 5');
      s += linea(cdCur, x, y, 'var(--mar)', 3);
      if (!ch) {
        s += txt(x(0.25), y(24 / 0.25) - 4, 'CD = 24/Re', 'start');
        s += txt(x(1.2e4), m.t + 16, 'Newton', 'middle');
        s += txt(x(3.2e5), m.t + 16, 'crisis', 'middle', 'var(--acento)');
      }
      const cd = cdS(Re), px = x(Re), py = y(cd);
      s += `<line x1="${px}" x2="${px}" y1="${py}" y2="${H - m.b}" stroke="var(--acento)" stroke-dasharray="2 4"/>`;
      s += `<circle cx="${px}" cy="${py}" r="7" fill="var(--acento)" stroke="var(--bg)" stroke-width="2"/>`;
      s += txt(px + (px > W - 110 ? -12 : 12), Math.max(m.t + 16, py - 12), 'CD = ' + G.fmt(cd, 3), px > W - 110 ? 'end' : 'start', 'var(--ink)');
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      Re = 10 ** nv.lr; const cd = cdS(Re);
      root.querySelector('#c11-cre').textContent = G.fmt(Re, Re < 10 ? 2 : 0);
      root.querySelector('#c11-ccd').textContent = G.fmt(cd, 3);
      root.querySelector('#c11-cst').textContent = G.fmt(24 / Re, 3);
      root.querySelector('#c11-crg').textContent = reg(Re);
      const f = FL[0], D = 0.22, V = Re * f.mu / (f.rho * D), F = cd * 0.5 * f.rho * V * V * Math.PI * D * D / 4;
      root.querySelector('#c11-cbv').textContent = G.fmt(V, 3) + ' m/s';
      root.querySelector('#c11-cbf').textContent = G.fmt(F, 3) + ' N';
      draw();
    });
  }

  /* ---------- velocidad terminal ---------- */
  {
    const box = root.querySelector('#c11-vt'), el = box.querySelector('.fig');
    const CASOS = [[1000, 1.204, 1.825e-5, 2], [900, 1.204, 1.825e-5, 20], [2650, 998, 1.002e-3, 0.2], [80.6, 1.204, 1.825e-5, 40], [7850, 1260, 1.41, 3]];
    const sel = box.querySelector('select'), rD = box.querySelector('input[name=ld]');
    sel.addEventListener('change', () => { rD.value = Math.log10(CASOS[+sel.value][3]).toFixed(2); });
    let R = { cur: [], st: [], Vt: 1, VS: 1, tE: 1 };
    const calc = (k, D) => {
      const [rs, rf, mu] = CASOS[k], gp = g * (rs - rf) / rs, kd = 3 * rf / (4 * rs * D);
      const acc = V => gp - (V > 0 ? kd * cdS(rf * V * D / mu) * V * V : 0);
      const Vt = G.raiz(V => acc(V), 1e-12, 2000, 1e-12);
      const VS = (rs - rf) * g * D * D / (18 * mu), tau = rs * D * D / (18 * mu);
      const tE = 5 * Vt / gp, n = 500, h = tE / n;
      let y = [0], t = 0, t99 = NaN; const cur = [[0, 0]];
      for (let i = 0; i < n; i++) { y = G.rk4((tt, s) => [acc(s[0])], t, y, h); t += h; cur.push([t, y[0]]); if (isNaN(t99) && y[0] >= 0.99 * Vt) t99 = t; }
      const st = []; for (let i = 0; i <= 200; i++) { const tt = tE * i / 200; st.push([tt, VS * (1 - Math.exp(-tt / tau))]); }
      const Re = rf * Vt * D / mu;
      return { cur, st, Vt, VS, tE, t99, Re, cd: cdS(Re) };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const m = { l: 56, r: 14, t: 28, b: 38 }, ymax = 1.3 * R.Vt;
      const tu = R.tE < 0.1 ? 1000 : 1, x = G.lin(0, R.tE * tu, m.l, W - m.r), y = G.lin(0, ymax, H - m.b, m.t);
      let s = G.ejes({ W, H, x, y, m, xl: tu > 1 ? 't (ms)' : 't (s)', yl: 'V (m/s)' });
      s += `<defs><clipPath id="c11-clipv"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath></defs>`;
      const sc = p => p.map(q => [q[0] * tu, q[1]]);
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(R.Vt)}" y2="${y(R.Vt)}" stroke="var(--ink2)" stroke-dasharray="3 4"/>`;
      s += `<g clip-path="url(#c11-clipv)">` + linea(sc(R.st), x, y, 'var(--agua)', 2, '6 5') + linea(sc(R.cur), x, y, 'var(--acento)', 3) + '</g>';
      s += txt(W - m.r - 4, y(R.Vt) + 18, 'Vt = ' + G.fmt(R.Vt, 3) + ' m/s', 'end', 'var(--ink)');
      if (R.VS > ymax) s += txt(m.l + 8, m.t + 14, 'Stokes sale de escala (' + G.fmt(R.VS, 3) + ' m/s)', 'start', 'var(--agua)');
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      const D = 10 ** nv.ld / 1000; R = calc(nv.k, D);
      root.querySelector('#c11-vd').textContent = G.fmt(D * 1000, D < 1e-3 ? 2 : 1) + ' mm';
      root.querySelector('#c11-vv').textContent = G.fmt(R.Vt, R.Vt < 0.1 ? 4 : 2) + ' m/s';
      root.querySelector('#c11-vre').textContent = G.fmt(R.Re, R.Re < 10 ? 3 : 0);
      root.querySelector('#c11-vcd').textContent = G.fmt(R.cd, 3);
      root.querySelector('#c11-vs').textContent = G.fmt(R.VS, R.VS < 0.1 ? 4 : 1) + ' m/s';
      root.querySelector('#c11-v99').textContent = R.t99 < 0.1 ? G.fmt(R.t99 * 1000, 3) + ' ms' : G.fmt(R.t99, 3) + ' s';
      draw();
    });
  }

  /* ---------- perfil y ala ---------- */
  {
    const box = root.querySelector('#c11-ala'), el = box.querySelector('.fig');
    const r = Math.PI / 180, e = 0.9, PERF = [{ a0: 0, as: 14 }, { a0: -2.1, as: 13 }];
    let v = { p: 0, AR: 8, a: 5 }, pts = [], pol = [], d2 = [], best = [0.05, 1];
    const cl2 = (ae, P) => { const lin = 2 * Math.PI * (ae - P.a0) * r; if (ae <= P.as) return lin; const cm = 2 * Math.PI * (P.as - P.a0) * r; return cm * (0.55 + 0.45 * Math.exp(-(ae - P.as) / 2.5)); };
    const cd2 = (ae, cl, P) => 0.006 + 0.0055 * cl * cl + (ae > P.as ? 0.02 * (ae - P.as) ** 1.3 : 0);
    const ala = (a, P, AR) => { const ae = P.a0 + (a - P.a0) / (1 + 2 / (e * AR)), CL = cl2(ae, P), CDi = CL * CL / (Math.PI * e * AR); return { CL, CDi, CD: cd2(ae, CL, P) + CDi }; };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const P = PERF[v.p], ch = W < 560, q = ala(v.a, P, v.AR);
      const g1 = ch ? { x0: 0, y0: 0, w: W, h: H / 2 } : { x0: 0, y0: 0, w: W * 0.55, h: H }, g2 = ch ? { x0: 0, y0: H / 2, w: W, h: H / 2 } : { x0: W * 0.55, y0: 0, w: W * 0.45, h: H };
      const m = { l: 46, r: 12, t: 26, b: 36 };
      const x1 = G.lin(-4, 22, m.l, g1.w - m.r), y1 = G.lin(-0.6, 2, g1.h - m.b, m.t);
      const x2 = G.lin(0, 0.3, m.l, g2.w - m.r), y2 = G.lin(-0.6, 2, g2.h - m.b, m.t);
      let s = `<g transform="translate(${g1.x0},${g1.y0})">` + G.ejes({ W: g1.w, H: g1.h, x: x1, y: y1, m, xl: 'α (grados)', yl: 'CL', nx: ch ? 5 : 6 });
      s += linea(d2, x1, y1, 'var(--ink2)', 1.5, '5 5') + linea(pts, x1, y1, 'var(--mar)', 3);
      s += `<line x1="${x1(v.a)}" x2="${x1(v.a)}" y1="${y1(q.CL)}" y2="${g1.h - m.b}" stroke="var(--acento)" stroke-dasharray="2 4"/><circle cx="${x1(v.a)}" cy="${y1(q.CL)}" r="6" fill="var(--acento)" stroke="var(--bg)" stroke-width="2"/>`;
      s += txt(x1(P.as) - 6, y1(2 * Math.PI * (P.as - P.a0) * r) - 8, '2D', 'end') + '</g>';
      s += `<g transform="translate(${g2.x0},${g2.y0})">` + G.ejes({ W: g2.w, H: g2.h, x: x2, y: y2, m, xl: 'CD', yl: 'CL (polar)', nx: 3, fx: v => G.fmt(v, 2) });
      s += `<defs><clipPath id="c11-clipa"><rect x="${m.l}" y="${m.t}" width="${g2.w - m.l - m.r}" height="${g2.h - m.t - m.b}"/></clipPath></defs>`;
      s += `<g clip-path="url(#c11-clipa)"><line x1="${x2(0)}" y1="${y2(0)}" x2="${x2(0.3)}" y2="${y2(0.3 * best[1] / best[0])}" stroke="var(--ok)" stroke-width="1.5" stroke-dasharray="4 4"/>` + linea(pol, x2, y2, 'var(--mar)', 3) + '</g>';
      s += `<circle cx="${x2(Math.min(q.CD, 0.3))}" cy="${y2(q.CL)}" r="6" fill="var(--acento)" stroke="var(--bg)" stroke-width="2"/>`;
      s += txt(x2(0.3) - 2, y2(-0.45), '(L/D)máx', 'end', 'var(--ok)') + '</g>';
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const P = PERF[v.p], q = ala(v.a, P, v.AR);
      pts = []; pol = []; d2 = [];
      for (let a = -4; a <= 22.001; a += 0.25) { const z = ala(a, P, v.AR); pts.push([a, z.CL]); pol.push([z.CD, z.CL]); d2.push([a, cl2(a, P)]); }
      best = pol[0]; for (const p of pol) if (p[1] / p[0] > best[1] / best[0]) best = p;
      let bestLd = 0, clm = 0; for (let a = -4; a <= 25; a += 0.05) { const z = ala(a, P, v.AR); bestLd = Math.max(bestLd, z.CL / z.CD); clm = Math.max(clm, z.CL); }
      root.querySelector('#c11-acl').textContent = G.fmt(q.CL, 3);
      root.querySelector('#c11-acd').textContent = G.fmt(q.CD, 4);
      root.querySelector('#c11-acdi').textContent = G.fmt(100 * q.CDi / q.CD, 0) + ' %';
      root.querySelector('#c11-ald').textContent = G.fmt(q.CL / q.CD, 1);
      root.querySelector('#c11-aldm').textContent = G.fmt(bestLd, 1);
      root.querySelector('#c11-aclm').textContent = G.fmt(clm, 2);
      root.querySelector('#c11-avm').textContent = G.fmt(Math.sqrt(2 * 10800 / (1.225 * clm * 16.2)), 1) + ' m/s';
      draw();
    });
  }
});
