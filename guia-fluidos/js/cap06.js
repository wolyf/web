G.registrar(6, root => {
  const rho = 1000, g = 9.81, D2R = Math.PI / 180;
  const z = x => Math.abs(x) < 1e-6 ? 0 : x, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const flecha = (x1, y1, x2, y2, col, w, lab, W, H, dash) => {
    const L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return '';
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = Math.min(11, L * 0.6), b = h * 0.5;
    const bx = x2 - ux * h, by = y2 - uy * h;
    let s = `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${col}" stroke-width="${w}"${dash ? ' stroke-dasharray="5 4"' : ''}/>` +
      `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${(bx - uy * b).toFixed(1)},${(by + ux * b).toFixed(1)} ${(bx + uy * b).toFixed(1)},${(by - ux * b).toFixed(1)}" fill="${col}"/>`;
    if (lab) {
      let tx = x2 + ux * 10, ty = y2 + uy * 10 + 4;
      const anc = ux > 0.35 ? 'start' : ux < -0.35 ? 'end' : 'middle';
      tx = clamp(tx, anc === 'end' ? 70 : 4, anc === 'start' ? W - 70 : W - 4); ty = clamp(ty, 14, H - 6);
      s += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anc}" style="fill:${col}">${lab}</text>`;
    }
    return s;
  };

  /* ---------- 1. chorro sobre álabe ---------- */
  {
    const box = root.querySelector('#c06-alabe'), el = box.querySelector('.fig');
    const o = { m: root.querySelector('#c06-am'), fx: root.querySelector('#c06-afx'), fy: root.querySelector('#c06-afy'), p: root.querySelector('#c06-ap') };
    let v = {}, r = {};
    const calc = (V, A, th, u, rueda) => {
      const Vr = Math.max(0, V - u), m = rho * A * (rueda ? V : Vr);
      const Fx = m * Vr * (1 - Math.cos(th)), Fy = -m * Vr * Math.sin(th);
      return { Vr, m, Fx, Fy, P: Fx * u };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const lado = W >= 560;
      const sw = lado ? W * 0.56 : W, sh = lado ? H : H * 0.56;
      const th = v.th * D2R, R = Math.min(sw, sh) * 0.15;
      const px = sw * 0.46, py = sh * 0.72, cx = px, cy = py - R;
      const pt = f => [cx + R * Math.cos(f), cy - R * Math.sin(f)];
      let s = '';
      const n = 40, arc = [], arcV = [];
      for (let i = 0; i <= n; i++) { const f = -Math.PI / 2 + th * i / n; arc.push(pt(f)); arcV.push([cx + (R + 7) * Math.cos(f), cy - (R + 7) * Math.sin(f)]); }
      const [ex, ey] = arc[n], Lo = R * 0.6, tx = Math.cos(th), ty = -Math.sin(th);
      const toD = a => a.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
      if (r.Vr > 0) s += `<path d="M10,${py}L${px},${py}${toD(arc).replace('M', 'L')}L${(ex + tx * Lo).toFixed(1)},${(ey + ty * Lo).toFixed(1)}" fill="none" stroke="var(--agua)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`;
      else s += `<path d="M10,${py}L${px - 40},${py}" stroke="var(--agua)" stroke-width="9" opacity=".7"/>`;
      const vane = th > 0.02 ? toD(arcV) : `M${px - 24},${py + 7}L${px + 24},${py + 7}`;
      s += `<path d="${vane}" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>`;
      s += `<line x1="${px}" y1="${py + 7}" x2="${px}" y2="${py + 7 + R * 0.55}" stroke="var(--ink2)" stroke-width="3"/>`;
      const kV = Math.min(sw, sh) * 0.26 / v.V, yb = py + 7 + R * 0.55 + 16;
      s += flecha(14, py - 22, 14 + kV * v.V, py - 22, 'var(--acento)', 3, 'V', W, H);
      if (v.u > 0) s += flecha(px - kV * v.u / 2, yb, px + kV * v.u / 2, yb, 'var(--ink2)', 2.5, 'u', W, H);
      if (r.Vr > 0) {
        const ox = ex + tx * Lo, oy = ey + ty * Lo;
        s += flecha(ox, oy, ox + kV * r.Vr * tx, oy + kV * r.Vr * ty, 'var(--ink2)', 2, lado || W > 420 ? 'V rel' : '', W, H, 1);
        const ax = v.u + r.Vr * Math.cos(th), ay = r.Vr * Math.sin(th);
        s += flecha(ox, oy, ox + kV * ax, oy - kV * ay, 'var(--acento)', 3, 'V sal', W, H);
        const Fref = 2 * rho * Math.PI * (v.D / 100) ** 2 / 4 * v.V * v.V, kF = Math.min(sw, sh) * 0.32 / Fref;
        const mid = pt(-Math.PI / 2 + th / 2), fx = mid[0], fy = mid[1];
        s += flecha(fx, fy, fx + kF * r.Fx, fy - kF * r.Fy, 'var(--mar)', 3.5, 'F', W, H);
      } else s += `<text x="${px}" y="${py - R * 1.4}" text-anchor="middle">el chorro no alcanza al álabe</text>`;
      const m = lado ? { l: sw + 46, r: 14, t: 26, b: 44 } : { l: 46, r: 14, t: sh + 22, b: 44 };
      const A = Math.PI * (v.D / 100) ** 2 / 4, P1 = [], P2 = [];
      for (let i = 0; i <= 60; i++) { const u = v.V * i / 60; P1.push([u, calc(v.V, A, th, u, 0).P / 1000]); P2.push([u, calc(v.V, A, th, u, 1).P / 1000]); }
      const Pm = Math.max(1e-6, ...P2.map(p => p[1])) * 1.12;
      const x = G.lin(0, v.V, m.l, W - m.r), y = G.lin(0, Pm, H - m.b, m.t);
      s += G.ejes({ W, H, x, y, m, xl: 'u (m/s)', yl: 'potencia (kW)', nx: 4, ny: 4 });
      const [act, otra] = v.rueda ? [P2, P1] : [P1, P2];
      s += `<path d="${G.path(otra, x, y)}" fill="none" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
      s += `<path d="${G.path(act, x, y)}" fill="none" stroke="var(--acento)" stroke-width="3"/>`;
      const uop = v.rueda ? v.V / 2 : v.V / 3, uc = Math.min(v.u, v.V);
      s += `<line x1="${x(uop)}" x2="${x(uop)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ok)" stroke-dasharray="3 3"/>`;
      s += `<circle cx="${x(uc)}" cy="${y(r.P / 1000)}" r="6" fill="var(--mar)"/>`;
      s += `<text x="${x(uop) + 5}" y="${m.t + 14}" style="fill:var(--ok)">${v.rueda ? 'V/2' : 'V/3'}</text>`;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const A = Math.PI * (v.D / 100) ** 2 / 4;
      r = calc(v.V, A, v.th * D2R, v.u, v.rueda);
      o.m.textContent = G.fmt(r.m, 2) + ' kg/s'; o.fx.textContent = G.fmt(r.Fx, 1) + ' N';
      o.fy.textContent = G.fmt(z(r.Fy), 1) + ' N'; o.p.textContent = G.fmt(r.P / 1000, 2) + ' kW';
      draw();
    });
  }

  /* ---------- 2. codo reductor (escala ampliada en escritorio) ---------- */
  {
    const box = root.querySelector('#c06-codo'), el = box.querySelector('.fig');
    const o = { v: root.querySelector('#c06-cv'), p: root.querySelector('#c06-cp'), fx: root.querySelector('#c06-cfx'), fz: root.querySelector('#c06-cfz') };
    let v = {}, r = {};
    const draw = G.fig(el, ({ W, H, svg }) => {
      const th = v.th * D2R, Li = 1.1, Rc = 0.72, Lo = 0.85;
      const w1 = 0.055 * Math.sqrt(v.A1), w2 = 0.055 * Math.sqrt(v.A2);
      const cl = [{ x: 0, y: 0, w: w1, nx: 0, ny: 1 }, { x: Li, y: 0, w: w1, nx: 0, ny: 1 }];
      const na = Math.max(2, Math.round(v.th / 5));
      for (let i = 1; i <= na; i++) { const f = th * i / na, s = i / na; cl.push({ x: Li + Rc * Math.sin(f), y: Rc * (1 - Math.cos(f)), w: w1 + (w2 - w1) * s, nx: -Math.sin(f), ny: Math.cos(f) }); }
      const e = cl[cl.length - 1];
      cl.push({ x: e.x + Lo * Math.cos(th), y: e.y + Lo * Math.sin(th), w: w2, nx: -Math.sin(th), ny: Math.cos(th) });
      const ed = cl.map(p => [[p.x + p.nx * p.w / 2, p.y + p.ny * p.w / 2], [p.x - p.nx * p.w / 2, p.y - p.ny * p.w / 2]]);
      const all = ed.flat();
      const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const La = Math.min(W, H) * 0.2, ml = La + 16, mr = La * 0.72 + 16, mt = La * 0.55 + 16, mb = La * 0.55 + 26;
      const k = Math.min((W - ml - mr) / (x1 - x0), (H - mt - mb) / (y1 - y0));
      const ox = ml + (W - ml - mr - k * (x1 - x0)) / 2 - k * x0;
      const oy = mt + (H - mt - mb + k * (y1 - y0)) / 2 + k * y0;
      const X = p => ox + k * p[0], Y = p => oy - k * p[1];
      const poly = ed.map(q => q[0]).concat(ed.map(q => q[1]).reverse()).map(p => X(p).toFixed(1) + ',' + Y(p).toFixed(1)).join(' ');
      let s = `<polygon points="${poly}" fill="var(--agua)" fill-opacity=".3" stroke="var(--mar)" stroke-width="2.5" stroke-linejoin="round"/>`;
      s += `<rect x="${X([x0, 0]) - 8}" y="${Y([0, y1]) - 8}" width="${k * (x1 - x0) + 16}" height="${k * (y1 - y0) + 16}" fill="none" stroke="var(--ink2)" stroke-dasharray="4 5" rx="6"/>`;
      s += flecha(14, H - 14, 46, H - 14, 'var(--ink2)', 1.5, 'x', W, H) + flecha(14, H - 14, 14, H - 46, 'var(--ink2)', 1.5, 'z', W, H);
      const P1A1 = r.P1 * v.A1 * 1e-4, M1 = v.b * v.m * r.V1, M2 = v.b * v.m * r.V2, FR = Math.hypot(r.Fx, r.Fz);
      const kF = La / Math.max(P1A1, M1, M2, FR, 1), corto = W < 520;
      const ix = X([0, 0]), iy = Y([0, 0]);
      s += flecha(ix - kF * P1A1, iy, ix, iy, 'var(--mar)', 3, '', W, H) + `<text x="${Math.max(4, ix - kF * P1A1)}" y="${iy + 20}" style="fill:var(--mar)">${corto ? 'P₁A₁' : 'P₁A₁ = ' + G.fmt(P1A1, 0) + ' N'}</text>`;
      s += flecha(ix + 6, iy - k * w1 / 2 - 12, ix + 6 + kF * M1, iy - k * w1 / 2 - 12, 'var(--acento)', 2.5, '', W, H);
      s += `<text x="${ix + 4}" y="${iy - k * w1 / 2 - 20}">βṁV₁</text>`;
      const last = cl[cl.length - 1], qx = X([last.x, last.y]), qy = Y([last.x, last.y]);
      s += flecha(qx + 4 * Math.cos(th), qy - 4 * Math.sin(th), qx + (4 + kF * M2) * Math.cos(th), qy - (4 + kF * M2) * Math.sin(th), 'var(--acento)', 3, corto ? 'βṁV₂' : 'βṁV₂ = ' + G.fmt(M2, 0) + ' N', W, H);
      const mid = cl[Math.min(cl.length - 2, 1 + Math.ceil(na / 2))], mx = X([mid.x, mid.y]), my0 = Y([mid.x, mid.y]), my = Y([0, y0]) + 26;
      s += `<line x1="${mx}" y1="${my0}" x2="${mx}" y2="${my}" stroke="var(--ink2)" stroke-width="3"/>`;
      s += flecha(mx, my, mx + kF * r.Fx, my - kF * r.Fz, 'var(--ok)', 3.5, corto ? 'F_R' : 'F_R = ' + G.fmt(FR, 0) + ' N', W, H);
      s += `<circle cx="${mx}" cy="${my}" r="4" fill="var(--ok)"/>`;
      s += `<text x="${ix - 8}" y="${iy - k * w1 / 2 - 4}" text-anchor="end">1</text><text x="${qx - (k * w2 / 2 + 14) * Math.sin(th)}" y="${qy - (k * w2 / 2 + 14) * Math.cos(th) + 4}" text-anchor="middle">2</text>`;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const th = v.th * D2R;
      const V1 = v.m / (rho * v.A1 * 1e-4), V2 = v.m / (rho * v.A2 * 1e-4);
      const P1 = rho * ((V2 * V2 - V1 * V1) / 2 + g * v.dz);
      const Fx = v.b * v.m * (V2 * Math.cos(th) - V1) - P1 * v.A1 * 1e-4, Fz = v.b * v.m * V2 * Math.sin(th);
      r = { V1, V2, P1, Fx, Fz };
      o.v.textContent = G.fmt(V1, 2) + ' / ' + G.fmt(V2, 1) + ' m/s'; o.p.textContent = G.fmt(P1 / 1000, 1) + ' kPa';
      o.fx.textContent = G.fmt(z(Fx), 0) + ' N'; o.fz.textContent = G.fmt(z(Fz), 0) + ' N';
      draw();
    });
  }

  /* ---------- 3. rociador ---------- */
  {
    const box = root.querySelector('#c06-rocia'), el = box.querySelector('.fig');
    const o = { v: root.querySelector('#c06-rv'), t: root.querySelector('#c06-rt'), w: root.querySelector('#c06-rw'), n: root.querySelector('#c06-rn') };
    let v = {}, r = {};
    const draw = G.fig(el, ({ W, H, svg }) => {
      const m = { l: 52, r: 54, t: 28, b: 36 };
      const nmax = r.nmax, xm = Math.max(nmax * 1.08, v.n);
      const Tm = r.mt * r.Vj * v.r, Pm = Tm * (r.Vj / v.r) / 4 / 1000;
      const x = G.lin(0, xm, m.l, W - m.r), y = G.lin(0, Pm * 1.2, H - m.b, m.t), yT = G.lin(0, Tm * 1.2, H - m.b, m.t);
      const P = [], T = [];
      for (let i = 0; i <= 80; i++) { const n = nmax * i / 80, w = 2 * Math.PI * n / 60, t = v.r * r.mt * (r.Vj - w * v.r); T.push([n, t]); P.push([n, w * t / 1000]); }
      let s = G.ejes({ W, H, x, y, m, xl: 'rpm', yl: 'potencia (kW)', ny: 4 });
      for (const t of G.ticks(0, Tm * 1.2, 4)) { const py = yT(t); if (py < m.t - 1) continue; s += `<text x="${W - m.r + 6}" y="${py + 4}" style="fill:var(--mar)">${G.fmt(t, 0)}</text>`; }
      s += `<line x1="${W - m.r}" x2="${W - m.r}" y1="${m.t}" y2="${H - m.b}" stroke="var(--mar)" opacity=".6"/>`;
      s += `<text x="${W - 6}" y="${m.t - 8}" text-anchor="end" style="fill:var(--mar)">par (N·m)</text>`;
      s += `<path d="${G.path(T, x, yT)}" fill="none" stroke="var(--mar)" stroke-width="2.5"/>`;
      s += `<path d="${G.path(P, x, y)}" fill="none" stroke="var(--acento)" stroke-width="3"/>`;
      s += `<line x1="${x(nmax / 2)}" x2="${x(nmax / 2)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ok)" stroke-dasharray="3 3"/>`;
      s += `<text x="${x(nmax / 2) + 5}" y="${m.t + 14}" style="fill:var(--ok)">${W < 520 ? 'máx' : 'potencia máxima'}</text>`;
      if (v.n <= nmax) {
        s += `<line x1="${x(v.n)}" x2="${x(v.n)}" y1="${y(r.W / 1000)}" y2="${H - m.b}" stroke="var(--ink2)" stroke-dasharray="2 3"/>`;
        s += `<circle cx="${x(v.n)}" cy="${yT(r.T)}" r="5.5" fill="var(--mar)"/><circle cx="${x(v.n)}" cy="${y(r.W / 1000)}" r="6" fill="var(--acento)"/>`;
      } else s += `<text x="${x(v.n) - 4}" y="${H - m.b - 10}" text-anchor="end">sobre el régimen libre: par negativo</text>`;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const mt = rho * v.Q / 1000, Vj = (v.Q / 4 / 1000) / (Math.PI * (v.d / 100) ** 2 / 4);
      const w = 2 * Math.PI * v.n / 60, Vr = Vj - w * v.r, T = v.r * mt * Vr;
      r = { mt, Vj, T, W: w * T, nmax: Vj / v.r / (2 * Math.PI) * 60 };
      o.v.textContent = G.fmt(Vj, 1) + ' / ' + G.fmt(Vr, 1) + ' m/s'; o.t.textContent = G.fmt(T, 1) + ' N·m';
      o.w.textContent = G.fmt(r.W / 1000, 2) + ' kW'; o.n.textContent = G.fmt(r.nmax, 0) + ' rpm';
      draw();
    });
  }
});
