G.registrar(4, root => {
  /* ---------- 1. Tobera: aceleración convectiva ---------- */
  {
    const box = root.querySelector('#c04-tob'), el = box.querySelector('.fig');
    const oU = root.querySelector('#c04-u'), oAm = root.querySelector('#c04-am'), oA2 = root.querySelector('#c04-a2'), oTr = root.querySelector('#c04-tr');
    let v = {}, S = null;
    const g = 9.81, N = 120;
    const calc = () => {
      const Q = v.Q / 60000, D1 = v.D1 / 1000, D2 = v.D2 / 1000, L = v.L / 1000, dD = (D2 - D1) / L;
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const x = L * i / N, D = D1 + dD * x, u = 4 * Q / (Math.PI * D * D);
        pts.push({ x: x * 1000, D: D * 1000, u, a: -2 * u * u * dD / D });
      }
      let tr = 0; // tiempo de tránsito: integral de dx/u (trapecios)
      for (let i = 1; i <= N; i++) tr += (pts[i].x - pts[i - 1].x) / 1000 * 0.5 * (1 / pts[i].u + 1 / pts[i - 1].u);
      const u1 = pts[0].u, u2 = pts[N].u;
      return { pts, u1, u2, am: (u2 * u2 - u1 * u1) / (2 * L), a2: pts[N].a, tr };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      if (!S) return;
      const chico = W < 520, m = { l: 52, r: 14 };
      const x = G.lin(0, v.L, m.l, W - m.r);
      const s0 = 8, s1 = s0 + Math.round(H * 0.2), p2t = s1 + 30, p3b = H - 42, p2b = p2t + (p3b - p2t - 30) / 2, p3t = p2b + 30;
      const Dmax = Math.max(v.D1, v.D2), cy = (s0 + s1) / 2, ks = (s1 - s0) / Dmax;
      const top = S.pts.map(p => [p.x, cy - p.D * ks / 2]), bot = S.pts.map(p => [p.x, cy + p.D * ks / 2]);
      const id = t => t;
      let o = `<path d="${G.path(top, x, id)}L${G.path(bot.slice().reverse(), x, id).slice(1)}Z" fill="var(--agua)" fill-opacity=".25" stroke="var(--mar)" stroke-width="2"/>`;
      o += `<line x1="${m.l}" x2="${W - m.r}" y1="${cy}" y2="${cy}" stroke="var(--ink2)" stroke-dasharray="5 4"/>`;
      o += `<text x="${m.l - 6}" y="${cy + 4}" text-anchor="end">eje</text>`;
      const umax = Math.max(S.u1, S.u2);
      for (const f of [0.1, 0.5, 0.9]) {
        const p = S.pts[Math.round(f * N)], len = 8 + 34 * p.u / umax, x0 = x(p.x) - len / 2;
        o += `<line x1="${x0}" x2="${x0 + len}" y1="${cy}" y2="${cy}" stroke="var(--acento)" stroke-width="3"/><path d="M${x0 + len + 6},${cy}l-8,-5v10z" fill="var(--acento)"/>`;
      }
      const yu = G.lin(0, umax * 1.12, p2b, p2t);
      o += G.ejes({ W, H: p2b, x, y: yu, m: { l: m.l, r: m.r, t: p2t, b: 0 }, yl: 'u (m/s)', fx: () => '', ny: chico ? 3 : 4 });
      o += `<path d="${G.path(S.pts.map(p => [p.x, p.u]), x, yu)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      const amax = Math.max(...S.pts.map(p => p.a)), amin = Math.min(0, ...S.pts.map(p => p.a));
      const ya = G.lin(amin * 1.1, Math.max(amax * 1.12, 1), p3b, p3t);
      o += G.ejes({ W, H, x, y: ya, m: { l: m.l, r: m.r, t: p3t, b: 42 }, xl: 'x (mm)', yl: 'aₓ (m/s²)', ny: chico ? 3 : 4 });
      o += `<line x1="${m.l}" x2="${W - m.r}" y1="${ya(S.am)}" y2="${ya(S.am)}" stroke="var(--ink2)" stroke-dasharray="6 4"/>`;
      o += `<text x="${m.l + 8}" y="${Math.max(p3t + 14, ya(S.am) - 7)}">media ${G.fmt(S.am, 0)}</text>`;
      o += `<path d="${G.path(S.pts.map(p => [p.x, p.a]), x, ya)}" fill="none" stroke="var(--acento)" stroke-width="3"/>`;
      svg.innerHTML = o;
    });
    G.on(box, nv => {
      v = nv; S = calc();
      oU.textContent = G.fmt(S.u1, 2) + ' / ' + G.fmt(S.u2, 2) + ' m/s';
      oAm.textContent = G.fmt(S.am, 1) + ' m/s² (' + G.fmt(S.am / g, 1) + ' g)';
      oA2.textContent = G.fmt(S.a2, 0) + ' m/s² (' + G.fmt(S.a2 / g, 1) + ' g)';
      oTr.textContent = G.fmt(S.tr * 1000, 1) + ' ms';
      draw();
    });
  }

  /* ---------- 2. Corrientes, trayectorias y trazas ---------- */
  {
    const box = root.querySelector('#c04-lin'), el = box.querySelector('.fig'), btn = box.querySelector('[data-a="play"]');
    const tIn = box.querySelector('input[name="t"]'), oV = root.querySelector('#c04-v'), oS = root.querySelector('#c04-sep');
    let v = {}, R = null;
    const X0 = 0, X1 = 5, Y0 = -1, Y1 = 5, seeds = [[0.5, 0.5], [0.5, 2.5], [0.5, 4.5]];
    const vel = (x, y, t) => [0.5 + 0.8 * x, 1.5 + v.A * Math.sin(2 * Math.PI * v.f * t) - 0.8 * y];
    const F = (t, s) => vel(s[0], s[1], t);
    const dentro = p => p[0] > X0 - 0.3 && p[0] < X1 + 0.3 && p[1] > Y0 - 0.3 && p[1] < Y1 + 0.3;
    const corriente = (s, T) => {
      const out = [];
      for (const sg of [-1, 1]) {
        const f = (_, p) => { const q = vel(p[0], p[1], T), n = Math.hypot(q[0], q[1]) || 1; return [sg * q[0] / n, sg * q[1] / n]; };
        let p = s.slice(); const lado = [p];
        for (let k = 0; k < 500 && dentro(p); k++) { p = G.rk4(f, 0, p, 0.03); lado.push(p); }
        if (sg < 0) out.push(...lado.reverse()); else out.push(...lado.slice(1));
      }
      return out;
    };
    const calc = () => {
      const T = v.t, res = { path: [], streak: [], sl: [], bg: [] };
      for (const s of seeds) {
        const n = Math.max(1, Math.round(T / 0.01)), h = T / n; let p = s.slice(); const pa = [p];
        for (let k = 0; k < n; k++) { p = G.rk4(F, k * h, p, h); pa.push(p); }
        res.path.push(pa);
        const st = [];
        for (let tau = 0; tau <= T + 1e-9; tau += 0.02) {
          const m = Math.ceil((T - tau) / 0.02 - 1e-9), hh = m ? (T - tau) / m : 0; let q = s.slice();
          for (let k = 0; k < m; k++) q = G.rk4(F, tau + k * hh, q, hh);
          st.push(q);
        }
        if (st.length && Math.abs(T - (st.length - 1) * 0.02) > 1e-9) st.push(s.slice());
        res.streak.push(st);
        res.sl.push(corriente(s, T));
      }
      for (let y = -1; y <= 5; y += 0.5) res.bg.push(corriente([0.02, y], T));
      for (let x = 1; x <= 4.5; x += 1) { res.bg.push(corriente([x, 4.98], T)); res.bg.push(corriente([x, -0.98], T)); }
      let sep = 0; const pa = res.path[1];
      for (const q of res.streak[1]) { let dm = 1e9; for (const r of pa) dm = Math.min(dm, Math.hypot(q[0] - r[0], q[1] - r[1])); sep = Math.max(sep, dm); }
      res.sep = sep;
      return res;
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      if (!R) return;
      const m = { l: 44, r: 14, t: 26, b: 42 }, x = G.lin(X0, X1, m.l, W - m.r), y = G.lin(Y0, Y1, H - m.b, m.t);
      let o = `<defs><clipPath id="c04-clip"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath></defs>`;
      o += G.ejes({ W, H, x, y, m, xl: 'x (m)', yl: 'y (m)' });
      o += '<g clip-path="url(#c04-clip)" fill="none">';
      for (const c of R.bg) o += `<path d="${G.path(c, x, y)}" stroke="var(--ink2)" stroke-opacity=".28" stroke-width="1"/>`;
      for (const c of R.sl) o += `<path d="${G.path(c, x, y)}" stroke="var(--ink2)" stroke-width="1.6" stroke-dasharray="6 4"/>`;
      for (const c of R.path) o += `<path d="${G.path(c, x, y)}" stroke="var(--mar)" stroke-width="3"/>`;
      for (const c of R.streak) o += `<path d="${G.path(c, x, y)}" stroke="var(--acento)" stroke-width="2.4"/>`;
      for (const c of R.streak) for (let i = 0; i < c.length; i += 5) o += `<circle cx="${x(c[i][0])}" cy="${y(c[i][1])}" r="2.2" fill="var(--acento)"/>`;
      for (const c of R.path) { const e = c[c.length - 1]; o += `<circle cx="${x(e[0])}" cy="${y(e[1])}" r="5" fill="var(--mar)" stroke="var(--bg)" stroke-width="1.5"/>`; }
      o += '</g>';
      for (const s of seeds) o += `<rect x="${x(s[0]) - 5}" y="${y(s[1]) - 5}" width="10" height="10" fill="var(--ink)"/>`;
      svg.innerHTML = o;
    });
    const upd = G.on(box, nv => {
      v = nv; R = calc();
      oV.textContent = G.fmt(vel(0.5, 2.5, v.t)[1], 2) + ' m/s';
      oS.textContent = G.fmt(R.sep, 2) + ' m';
      draw();
    });
    const lp = G.loop(el, dt => {
      let t = +tIn.value + dt * 0.5; if (t > 2) t = 0;
      tIn.value = t.toFixed(2); upd();
    }, { auto: false });
    btn.addEventListener('click', () => { btn.textContent = lp.toggle() ? 'Pausa' : 'Animar'; });
  }

  /* ---------- 3. Deformación de un elemento de fluido ---------- */
  {
    const box = root.querySelector('#c04-def'), el = box.querySelector('.fig'), sel = box.querySelector('select[name="p"]');
    const rng = n => box.querySelector(`input[name="${n}"]`);
    const out = id => root.querySelector('#c04-' + id);
    const PRE = { 0: [0, 0.8, 0, 0], 1: [0.8, 0, 0, -0.8], 2: [0, -0.5, 0.5, 0], 3: [0.3, 0, 0, 0.3] }, NOM = ['ux', 'uy', 'vx', 'vy'];
    const fijar = () => { const p = PRE[sel.value]; if (p) NOM.forEach((n, i) => { rng(n).value = p[i]; }); };
    sel.addEventListener('input', fijar); sel.addEventListener('change', fijar);
    NOM.forEach(n => rng(n).addEventListener('input', () => { sel.value = '9'; }));
    let v = {}, S = null;
    const mueve = (p0, M, T) => {
      const f = (_, p) => [M[0] * p[0] + M[1] * p[1], M[2] * p[0] + M[3] * p[1]];
      const n = Math.max(1, Math.round(T / 0.05)), h = T / n; let p = p0;
      for (let k = 0; k < n; k++) p = G.rk4(f, 0, p, h);
      return p;
    };
    const calc = () => {
      const M = [v.ux, v.uy, v.vx, v.vy], T = v.t, cont = [];
      const esq = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
      for (let i = 0; i < 4; i++) { const a = esq[i], b = esq[(i + 1) % 4]; for (let k = 0; k < 40; k++) { const s = k / 40; cont.push(mueve([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s], M, T)); } }
      const ex = mueve([0.5, 0], M, T), ey = mueve([0, 0.5], M, T);
      let A = 0; for (let i = 0; i < cont.length; i++) { const p = cont[i], q = cont[(i + 1) % cont.length]; A += p[0] * q[1] - q[0] * p[1]; }
      const th1 = Math.atan2(ex[1], ex[0]), th2 = Math.atan2(ey[1], ey[0]);
      let ang = th2 - th1; while (ang > Math.PI) ang -= 2 * Math.PI; while (ang < -Math.PI) ang += 2 * Math.PI;
      return { M, cont, ex, ey, area: A / 2, ang: ang * 180 / Math.PI, rot: (th1 + (ang - Math.PI / 2) / 2) * 180 / Math.PI };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      if (!S) return;
      const m = { l: 40, r: 14, t: 26, b: 42 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
      let R = 0.8; for (const p of S.cont) R = Math.max(R, Math.abs(p[0]), Math.abs(p[1]));
      R *= 1.1; const k = Math.min(pw, ph) / (2 * R), Rx = pw / 2 / k, Ry = ph / 2 / k;
      const x = G.lin(-Rx, Rx, m.l, W - m.r), y = G.lin(-Ry, Ry, H - m.b, m.t);
      let o = `<defs><marker id="c04-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--ink2)"/></marker></defs>`;
      o += G.ejes({ W, H, x, y, m, xl: 'δx (m)', yl: 'δy (m)', nx: W < 520 ? 4 : 6 });
      const st = G.ticks(-R, R, W < 520 ? 4 : 6), M = S.M, sc = 0.35 * (st[1] - st[0]);
      let vm = 1e-9; for (const a of st) for (const b of st) vm = Math.max(vm, Math.hypot(M[0] * a + M[1] * b, M[2] * a + M[3] * b));
      for (const a of st) for (const b of st) {
        if (Math.abs(a) > Rx || Math.abs(b) > Ry) continue;
        const du = (M[0] * a + M[1] * b) / vm * sc, dv = (M[2] * a + M[3] * b) / vm * sc;
        if (Math.hypot(du, dv) * k < 4) continue;
        o += `<line x1="${x(a)}" y1="${y(b)}" x2="${x(a + du)}" y2="${y(b + dv)}" stroke="var(--ink2)" stroke-opacity=".55" marker-end="url(#c04-ah)"/>`;
      }
      o += `<rect x="${x(-0.5)}" y="${y(0.5)}" width="${x(0.5) - x(-0.5)}" height="${y(-0.5) - y(0.5)}" fill="none" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="5 4"/>`;
      o += `<path d="${G.path(S.cont, x, y)}Z" fill="var(--agua)" fill-opacity=".3" stroke="var(--mar)" stroke-width="2.5"/>`;
      for (const e of [S.ex, S.ey]) o += `<line x1="${x(-e[0])}" y1="${y(-e[1])}" x2="${x(e[0])}" y2="${y(e[1])}" stroke="var(--acento)" stroke-width="3"/>`;
      o += `<circle cx="${x(0)}" cy="${y(0)}" r="4" fill="var(--ink)"/>`;
      svg.innerHTML = o;
    });
    G.on(box, nv => {
      v = nv; S = calc();
      const w = 0.5 * (v.vx - v.uy), exy = 0.5 * (v.uy + v.vx), dv = v.ux + v.vy;
      out('w').textContent = G.fmt(w, 2) + ' rad/s';
      out('exy').textContent = G.fmt(exy, 2) + ' s⁻¹';
      out('div').textContent = G.fmt(dv, 2) + ' s⁻¹';
      out('ar').textContent = G.fmt(S.area, 3);
      out('ang').textContent = G.fmt(S.ang, 1) + '°';
      out('rot').textContent = G.fmt(S.rot, 1) + '°';
      draw();
    });
  }
});
