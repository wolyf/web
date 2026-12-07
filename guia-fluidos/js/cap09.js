G.registrar(9, root => {
  // fluidos a 20 °C: [rho kg/m3, mu Pa·s]
  const FL = [[998, 1.002e-3], [888, 0.837], [1260, 1.41]];
  const g = 9.81;

  /* ---------- (1) función de corriente ---------- */
  {
    const box = root.querySelector('#c09-psi'), el = box.querySelector('.fig');
    const o = id => root.querySelector('#c09-' + id);
    const A = 1, U = 1, h = 2, al = 20 * Math.PI / 180, ca = Math.cos(al), sa = Math.sin(al);
    const CAMPOS = [
      { psi: (x, y) => U * (y * ca - x * sa), vel: () => [U * ca, U * sa] },
      { psi: (x, y) => A * x * y, vel: (x, y) => [A * x, -A * y] },
      { psi: (x, y) => U * y * y / (2 * h), vel: (x, y) => [U * y / h, 0] }
    ];
    let v = {};
    const caudal = (c, xa, ya, xb, yb) => {
      const n = 200, dx = xb - xa, dy = yb - ya; let s = 0;
      for (let i = 0; i <= n; i++) { const t = i / n, [u, w] = c.vel(xa + t * dx, ya + t * dy); s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * (u * dy - w * dx); }
      return s / (3 * n);
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const c = CAMPOS[v.f], chico = W < 520;
      const m = { l: 40, r: 14, t: 24, b: 46 }, pw = W - m.l - m.r, ph = H - m.t - m.b, r = pw / ph;
      const X = r >= 1 ? 2 * r : 2, Y = r >= 1 ? 2 : 2 / r;
      const x = G.lin(0, X, m.l, W - m.r), y = G.lin(0, Y, H - m.b, m.t);
      const nx = Math.round(pw / 6), ny = Math.round(ph / 6), Z = [];
      let lo = Infinity, hi = -Infinity;
      for (let j = 0; j <= ny; j++) { Z.push([]); for (let i = 0; i <= nx; i++) { const z = c.psi(X * i / nx, Y * j / ny); Z[j].push(z); lo = Math.min(lo, z); hi = Math.max(hi, z); } }
      const lev = G.ticks(lo, hi, chico ? 10 : 16), paso = lev.length > 1 ? lev[1] - lev[0] : 0;
      let d = '';
      const px = i => x(X * i / nx).toFixed(1), py = j => y(Y * j / ny).toFixed(1);
      for (const L of lev) {
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const q = [[i, j, Z[j][i]], [i + 1, j, Z[j][i + 1]], [i + 1, j + 1, Z[j + 1][i + 1]], [i, j + 1, Z[j + 1][i]]], p = [];
          for (let k = 0; k < 4; k++) {
            const a = q[k], b = q[(k + 1) % 4];
            if ((a[2] - L) * (b[2] - L) < 0 || (a[2] === L && b[2] !== L)) { const t = (L - a[2]) / (b[2] - a[2]); p.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
          }
          for (let k = 0; k + 1 < p.length; k += 2) d += `M${px(p[k][0])},${py(p[k][1])}L${px(p[k + 1][0])},${py(p[k + 1][1])}`;
        }
      }
      let vmax = 0; const nv = chico ? 6 : 9, vec = [];
      for (let j = 0; j < nv; j++) for (let i = 0; i < Math.round(nv * X / Y); i++) {
        const xx = X * (i + 0.5) / Math.round(nv * X / Y), yy = Y * (j + 0.5) / nv, [u, w] = c.vel(xx, yy);
        vec.push([xx, yy, u, w]); vmax = Math.max(vmax, Math.hypot(u, w));
      }
      const Lp = Math.min(pw / Math.round(nv * X / Y), ph / nv) * 0.75;
      let fl = '';
      for (const [xx, yy, u, w] of vec) {
        const s = Lp / (vmax || 1), x0 = x(xx), y0 = y(yy), x1 = x0 + u * s, y1 = y0 - w * s, ln = Math.hypot(x1 - x0, y1 - y0);
        if (ln < 2) continue;
        const ux = (x1 - x0) / ln, uy = (y1 - y0) / ln, k = Math.min(5, ln * 0.4);
        fl += `M${x0.toFixed(1)},${y0.toFixed(1)}L${x1.toFixed(1)},${y1.toFixed(1)}M${(x1 - k * ux - k * 0.5 * uy).toFixed(1)},${(y1 - k * uy + k * 0.5 * ux).toFixed(1)}L${x1.toFixed(1)},${y1.toFixed(1)}L${(x1 - k * ux + k * 0.5 * uy).toFixed(1)},${(y1 - k * uy - k * 0.5 * ux).toFixed(1)}`;
      }
      const ax = x(v.xa), ay = y(v.ya), bx = x(v.xb), by = y(v.yb);
      const etq = (X0, Y0, t) => `<circle cx="${X0}" cy="${Y0}" r="5" fill="var(--acento)"/><text x="${X0 + 8}" y="${Y0 - 8}" style="fill:var(--ink);font-weight:600">${t}</text>`;
      svg.innerHTML = G.ejes({ W, H, x, y, m, xl: 'x (m)', yl: 'y (m)', nx: chico ? 4 : 6, ny: 4 }) +
        `<path d="${fl}" fill="none" stroke="var(--ink2)" stroke-width="1.2" opacity=".55"/>` +
        `<path d="${d}" fill="none" stroke="var(--mar)" stroke-width="1.8"/>` +
        `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="var(--acento)" stroke-width="3"/>` + etq(ax, ay, 'A') + etq(bx, by, 'B');
      o('paso').textContent = G.fmt(paso, 3) + ' m²/s';
    });
    G.on(box, nv => {
      v = nv; const c = CAMPOS[v.f], pa = c.psi(v.xa, v.ya), pb = c.psi(v.xb, v.yb);
      o('pab').textContent = G.fmt(pa, 3) + ' y ' + G.fmt(pb, 3) + ' m²/s';
      o('dpsi').textContent = G.fmt(pb - pa, 4) + ' m²/s';
      o('q').textContent = G.fmt(caudal(c, v.xa, v.ya, v.xb, v.yb), 4) + ' m²/s';
      draw();
    });
  }

  /* ---------- (2) Couette–Poiseuille ---------- */
  {
    const box = root.querySelector('#c09-cp'), el = box.querySelector('.fig');
    const o = id => root.querySelector('#c09-' + id);
    let v = {};
    const draw = G.fig(el, ({ W, H, svg }) => {
      const P = v.ps, chico = W < 520, m = { l: 44, r: 16, t: 26, b: 46 };
      const x = G.lin(-1.5, 2.5, m.l, W - m.r), y = G.lin(0, 1, H - m.b, m.t);
      const us = s => s + 0.5 * P * s * (s - 1), pts = [];
      for (let i = 0; i <= 100; i++) { const s = i / 100; pts.push([us(s), s]); }
      let fl = '';
      const n = chico ? 7 : 11;
      for (let i = 1; i < n; i++) {
        const s = i / n, u = us(s), x0 = x(0), x1 = x(u), yy = y(s).toFixed(1);
        if (Math.abs(x1 - x0) < 4) continue;
        const k = Math.sign(x1 - x0) * Math.min(6, Math.abs(x1 - x0) * 0.5);
        fl += `M${x0},${yy}L${x1.toFixed(1)},${yy}M${(x1 - k).toFixed(1)},${(+yy - 3.5).toFixed(1)}L${x1.toFixed(1)},${yy}L${(x1 - k).toFixed(1)},${(+yy + 3.5).toFixed(1)}`;
      }
      let inv = '';
      if (P > 2) {
        const sr = 1 - 2 / P, ip = [[0, 0]];
        for (let i = 0; i <= 40; i++) { const s = sr * i / 40; ip.push([us(s), s]); }
        ip.push([0, sr]);
        inv = `<path d="${G.path(ip, x, y)}Z" fill="var(--acento)" opacity=".22"/>` +
          `<line x1="${m.l}" x2="${x(0)}" y1="${y(sr)}" y2="${y(sr)}" stroke="var(--acento)" stroke-dasharray="3 3"/>`;
      }
      svg.innerHTML = G.ejes({ W, H, x, y, m, xl: 'u/U', yl: 'y/h', ny: 5 }) + inv +
        `<line x1="${x(0)}" x2="${x(0)}" y1="${y(0)}" y2="${y(1)}" stroke="var(--ink2)"/>` +
        `<path d="${G.path([[0, 0], [1, 1]], x, y)}" fill="none" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 5"/>` +
        `<path d="${fl}" fill="none" stroke="var(--acento)" stroke-width="1.6"/>` +
        `<path d="${G.path(pts, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>` +
        `<line x1="${m.l}" x2="${W - m.r}" y1="${y(1)}" y2="${y(1)}" stroke="var(--ink)" stroke-width="4"/>` +
        `<line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" stroke="var(--ink)" stroke-width="4"/>` +
        `<text x="${W - m.r}" y="${m.t - 8}" text-anchor="end">${chico ? 'placa móvil, U' : 'placa móvil, velocidad U'}</text>`;
    });
    G.on(box, nv => {
      v = nv; const [, mu] = FL[v.fl], h = v.h / 1000, U = v.U, P = v.ps;
      const dp = P * mu * U / (h * h), q = U * h * (0.5 - P / 12), t0 = mu * U / h * (1 - P / 2);
      o('dp').textContent = G.fmt(dp / 1000, 3) + ' kPa/m';
      o('cq').textContent = G.fmt(q * 1000, 3) + ' L/s por m';
      o('t0').textContent = G.fmt(t0, 3) + ' Pa';
      o('inv').textContent = P > 2 ? 'sí, y < ' + G.fmt((1 - 2 / P) * v.h, 2) + ' mm' : 'no';
      draw();
    });
  }

  /* ---------- (3) película descendente ---------- */
  {
    const box = root.querySelector('#c09-pel'), el = box.querySelector('.fig');
    const o = id => root.querySelector('#c09-' + id);
    let v = {}, c = {};
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: 44, r: 16, t: 26, b: 46 }, hm = v.h;
      const umax = c.um * 1000, x = G.lin(0, umax * 1.15, m.l, W - m.r), y = G.lin(0, hm, H - m.b, m.t);
      const pts = [];
      for (let i = 0; i <= 80; i++) { const s = i / 80; pts.push([umax * (2 * s - s * s), hm * s]); }
      let fl = '';
      const n = chico ? 5 : 7;
      for (let i = 1; i <= n; i++) {
        const s = i / n, x0 = x(0), x1 = x(umax * (2 * s - s * s)), yy = y(hm * s).toFixed(1);
        if (x1 - x0 < 4) continue;
        const k = Math.min(6, (x1 - x0) * 0.5);
        fl += `M${x0},${yy}L${x1.toFixed(1)},${yy}M${(x1 - k).toFixed(1)},${(+yy - 3.5).toFixed(1)}L${x1.toFixed(1)},${yy}L${(x1 - k).toFixed(1)},${(+yy + 3.5).toFixed(1)}`;
      }
      svg.innerHTML = G.ejes({ W, H, x, y, m, xl: 'u (mm/s)', yl: 'y (mm)', ny: 4 }) +
        `<rect x="${m.l}" y="${y(hm)}" width="${W - m.l - m.r}" height="${y(0) - y(hm)}" fill="var(--agua)" opacity=".15"/>` +
        `<line x1="${m.l}" x2="${W - m.r}" y1="${y(hm)}" y2="${y(hm)}" stroke="var(--agua)" stroke-width="2" stroke-dasharray="6 4"/>` +
        `<path d="${fl}" fill="none" stroke="var(--acento)" stroke-width="1.6"/>` +
        `<path d="${G.path(pts, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>` +
        `<line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" stroke="var(--ink)" stroke-width="4"/>` +
        `<text x="${W - m.r}" y="${m.t - 8}" text-anchor="end">${chico ? 'superficie libre: τ = 0' : 'superficie libre: du/dy = 0'}</text>`;
    });
    G.on(box, nv => {
      v = nv; const [rho, mu] = FL[v.fl], h = v.h / 1000, K = rho * g * Math.sin(v.a * Math.PI / 180);
      c.um = K * h * h / (2 * mu); const q = K * h ** 3 / (3 * mu), Vm = 2 * c.um / 3;
      o('um').textContent = G.fmt(c.um, 4) + ' m/s';
      o('pq').textContent = G.fmt(q * 1e6, 2) + ' mL/(s·m)';
      o('tw').textContent = G.fmt(K * h, 3) + ' Pa';
      o('re').textContent = G.fmt(rho * Vm * h / mu, 3) + (rho * Vm * h / mu > 20 ? ' (ondas)' : '');
      draw();
    });
  }
});
