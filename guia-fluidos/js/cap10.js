G.registrar(10, root => {
  const PI = Math.PI, g = 9.81;
  const sup = n => String(n).replace(/-/g, '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  const pot10 = v => { const e = Math.round(Math.log10(v)); return e === 0 ? '1' : e === 1 ? '10' : '10' + sup(e); };

  /* ---------- 1. Stokes: velocidad terminal de una esfera ---------- */
  {
    const box = root.querySelector('#c10-stokes'), el = box.querySelector('.fig');
    const FL = [[0.8588, 1.474e-5], [1.204, 1.825e-5], [998, 1.002e-3], [1261, 1.519]];
    const out = id => root.querySelector('#c10-' + id);
    const CD = Re => 24 / Re + 6 / (1 + Math.sqrt(Re)) + 0.4;
    let st = null;
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: chico ? 46 : 54, r: 14, t: 26, b: 44 };
      const x = G.log(1e-3, 1e5, m.l, W - m.r), y = G.log(0.1, 1e5, H - m.b, m.t);
      let s = `<rect x="${m.l}" y="${m.t}" width="${x(1) - m.l}" height="${H - m.b - m.t}" fill="var(--ok)" opacity=".12"/>`;
      s += G.ejes({ W, H, x, y, m, xl: 'Re = ρVD/μ', yl: 'CD', fx: pot10, fy: pot10 });
      const st1 = [], co = [];
      for (let i = 0; i <= 160; i++) { const Re = 10 ** (-3 + 8 * i / 160); if (24 / Re >= 0.1) st1.push([Re, 24 / Re]); co.push([Re, CD(Re)]); }
      s += `<path d="${G.path(co, x, y)}" fill="none" stroke="var(--ink)" stroke-width="2.2"/>`;
      s += `<path d="${G.path(st1, x, y)}" fill="none" stroke="var(--mar)" stroke-width="2" stroke-dasharray="7 5"/>`;
      s += `<text x="${x(1) - 6}" y="${m.t + 16}" text-anchor="end" style="fill:var(--ok)">Re &lt; 1</text>`;
      s += `<text x="${x(30)}" y="${y(24 / 30) + 20}" text-anchor="middle" style="fill:var(--mar)">24/Re</text>`;
      if (!chico) s += `<text x="${x(3000)}" y="${y(CD(3000)) - 10}" text-anchor="middle">correlación</text>`;
      if (st) {
        const cl = (v, a, b) => Math.min(b, Math.max(a, v));
        const ps = [cl(st.Res, 1e-3, 1e5), cl(24 / st.Res, 0.1, 1e5)], pr = [cl(st.Rer, 1e-3, 1e5), cl(CD(st.Rer), 0.1, 1e5)];
        s += `<circle cx="${x(ps[0])}" cy="${y(ps[1])}" r="6" fill="var(--mar)" stroke="var(--bg)" stroke-width="2"/>`;
        s += `<circle cx="${x(pr[0])}" cy="${y(pr[1])}" r="7" fill="var(--acento)" stroke="var(--bg)" stroke-width="2"/>`;
      }
      svg.innerHTML = s;
    });
    G.on(box, v => {
      const [rf, mu] = FL[v.f], D = 10 ** v.lD;
      out('dlab').textContent = D < 1e-3 ? G.fmt(D * 1e6, 1) + ' µm' : G.fmt(D * 1e3, 2) + ' mm';
      const Wn = PI / 6 * D ** 3 * (v.rp - rf) * g;
      if (Wn <= 0) { st = null; ['vs', 'vr', 're', 'er'].forEach(k => { out(k).textContent = 'no cae'; }); draw(); return; }
      const Vs = D * D * (v.rp - rf) * g / (18 * mu);
      const arr = V => { const Re = rf * V * D / mu; return 0.5 * rf * V * V * PI * D * D / 4 * CD(Re); };
      const lv = G.raiz(l => Math.log(arr(10 ** l) / Wn), -15, 4, 1e-12);
      const Vr = 10 ** lv;
      st = { Res: rf * Vs * D / mu, Rer: rf * Vr * D / mu };
      const fv = V => V < 0.01 ? G.fmt(V * 1000, 3) + ' mm/s' : G.fmt(V, 3) + ' m/s';
      out('vs').textContent = fv(Vs); out('vr').textContent = fv(Vr);
      out('re').textContent = G.fmt(st.Rer, 3);
      out('er').textContent = '+' + G.fmt((Vs / Vr - 1) * 100, 1) + ' %';
      draw();
    });
  }

  /* ---------- 2. Superposición de flujos potenciales ---------- */
  {
    const box = root.querySelector('#c10-pot'), el = box.querySelector('.fig');
    const o = id => root.querySelector('#c10-' + id), RHO = 1.204;
    let v = { cfg: 2, V: 10, m: 25, a: 0.8, G: 60 };
    const X0 = -1.5;
    const psi = (x, y) => {
      if (v.cfg === 0) return v.V * y + v.m / (2 * PI) * Math.atan2(y, x - X0);
      if (v.cfg === 1) return v.V * y + v.m / (2 * PI) * (Math.atan2(y, x + 1) - Math.atan2(y, x - 1));
      const r2 = x * x + y * y, a2 = v.a * v.a;
      return v.V * y * (1 - a2 / r2) + (v.cfg === 3 ? v.G / (4 * PI) * Math.log(r2 / a2) : 0);
    };
    const estanc = () => {
      if (v.cfg === 0) return [[X0 - v.m / (2 * PI * v.V), 0]];
      if (v.cfg === 1) { const xs = Math.sqrt(1 + v.m / (PI * v.V)); return [[-xs, 0], [xs, 0]]; }
      if (v.cfg === 2) return [[-v.a, 0], [v.a, 0]];
      const sn = -v.G / (4 * PI * v.V * v.a);
      if (Math.abs(sn) <= 1) { const t = Math.asin(sn); return [[v.a * Math.cos(t), v.a * sn], [-v.a * Math.cos(t), v.a * sn]]; }
      const q = Math.abs(v.G) / (2 * PI), r = (q + Math.sqrt(q * q - 4 * v.V * v.V * v.a * v.a)) / (2 * v.V);
      return [[0, -Math.sign(v.G) * r]];
    };
    const draw = G.fig(el, ({ W, H, ctx }) => {
      const cMar = G.color('--mar'), cAc = G.color('--acento'), cBg = G.color('--bg'), cBg2 = G.color('--bg2'), cInk = G.color('--ink2');
      ctx.fillStyle = cBg; ctx.fillRect(0, 0, W, H);
      const s = W / 8, Ly = H / 2 / s, px = x => W / 2 + x * s, py = y => H / 2 - y * s;
      const c = W < 520 ? 4 : 5, nx = Math.ceil(W / c) + 1, ny = Math.ceil(H / c) + 1;
      const P = new Float64Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) P[j * nx + i] = psi((i * c - W / 2) / s, (H / 2 - j * c) / s);
      const dP = v.V * 2 * Ly / 24, thr = 3 * dP;
      const contorno = niveles => {
        ctx.beginPath();
        for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
          const q = [P[j * nx + i], P[j * nx + i + 1], P[(j + 1) * nx + i + 1], P[(j + 1) * nx + i]];
          const lo = Math.min(...q), hi = Math.max(...q);
          if (!isFinite(lo) || !isFinite(hi) || hi - lo > thr) continue;
          const xy = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
          for (const L0 of niveles(lo, hi)) {
            const L = L0 + 1e-9, pts = [];
            for (let k = 0; k < 4; k++) {
              const a = q[k] - L, b = q[(k + 1) % 4] - L;
              if (a * b < 0) { const t = a / (a - b), A = xy[k], B = xy[(k + 1) % 4]; pts.push([(A[0] + t * (B[0] - A[0])) * c, (A[1] + t * (B[1] - A[1])) * c]); }
            }
            for (let k = 0; k + 1 < pts.length; k += 2) { ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k + 1][0], pts[k + 1][1]); }
          }
        }
      };
      ctx.lineWidth = 1.2; ctx.strokeStyle = cMar; ctx.globalAlpha = 0.8;
      contorno((lo, hi) => { const r = []; for (let k = Math.ceil(lo / dP); k <= Math.floor(hi / dP); k++) r.push(k * dP); return r; });
      ctx.stroke(); ctx.globalAlpha = 1;
      ctx.lineWidth = 3; ctx.strokeStyle = cAc;
      if (v.cfg <= 1) {
        const nb = v.cfg === 0 ? [v.m / 2, -v.m / 2] : [0];
        contorno((lo, hi) => nb.filter(L => L >= lo && L <= hi)); ctx.stroke();
        ctx.fillStyle = cInk; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const fs = v.cfg === 0 ? [[X0, '+']] : [[-1, '+'], [1, '−']];
        for (const [xf, t] of fs) { ctx.beginPath(); ctx.arc(px(xf), py(0), 9, 0, 7); ctx.fillStyle = cBg2; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = cInk; ctx.stroke(); ctx.fillStyle = cInk; ctx.fillText(t, px(xf), py(0) + 1); }
      } else {
        ctx.beginPath(); ctx.arc(px(0), py(0), v.a * s, 0, 7); ctx.fillStyle = cBg2; ctx.fill(); ctx.stroke();
        if (v.cfg === 3 && v.G !== 0) {
          const r = v.a * s * 0.55, cw = v.G > 0;
          ctx.lineWidth = 2; ctx.strokeStyle = cInk; ctx.beginPath(); ctx.arc(px(0), py(0), r, -2.4, 0.9); ctx.stroke();
          const t = cw ? 0.9 : -2.4, ex = px(0) + r * Math.cos(t), ey = py(0) + r * Math.sin(t), d = cw ? 1 : -1;
          const tx = -Math.sin(t) * d, ty = Math.cos(t) * d;
          ctx.beginPath(); ctx.moveTo(ex + tx * 8, ey + ty * 8); ctx.lineTo(ex - ty * 5, ey + tx * 5); ctx.lineTo(ex + ty * 5, ey - tx * 5); ctx.closePath(); ctx.fillStyle = cInk; ctx.fill();
        }
      }
      ctx.fillStyle = cAc;
      for (const [xs, ys] of estanc()) { ctx.beginPath(); ctx.arc(px(xs), py(ys), 6, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = cBg; ctx.stroke(); }
      const ay = 22; ctx.strokeStyle = cAc; ctx.fillStyle = cAc; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(14, ay); ctx.lineTo(60, ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(68, ay); ctx.lineTo(58, ay - 6); ctx.lineTo(58, ay + 6); ctx.closePath(); ctx.fill();
      ctx.font = '14px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const lab = 'V∞ = ' + G.fmt(v.V, 1) + ' m/s'; ctx.fillStyle = cBg; ctx.fillRect(72, ay - 10, ctx.measureText(lab).width + 8, 20); ctx.fillStyle = cInk;
      ctx.fillText(lab, 76, ay);
    });
    const ctls = [...box.querySelectorAll('.ctl[data-c]')];
    G.on(box, nv => {
      v = nv;
      ctls.forEach(l => { const on = l.dataset.c.includes(String(v.cfg)); l.classList.toggle('off', !on); l.querySelector('input').disabled = !on; });
      const t1 = o('t1'), t2 = o('t2'), p1 = o('p1'), p2 = o('p2'), p3 = o('p3');
      p3.textContent = '0 (d’Alembert)';
      if (v.cfg === 0) {
        const b = v.m / (2 * PI * v.V);
        t1.textContent = 'Distancia b fuente-estanc.'; p1.textContent = G.fmt(b, 3) + ' m';
        t2.textContent = 'Anchura lejana 2πb'; p2.textContent = G.fmt(2 * PI * b, 2) + ' m';
      } else if (v.cfg === 1) {
        const xs = Math.sqrt(1 + v.m / (PI * v.V));
        const h = G.raiz(y => v.V * y + v.m / (2 * PI) * (2 * Math.atan(y) - PI), 0, 50);
        t1.textContent = 'Estancamiento'; p1.textContent = 'x = ±' + G.fmt(xs, 3) + ' m';
        t2.textContent = 'Largo × alto'; p2.textContent = G.fmt(2 * xs, 2) + ' × ' + G.fmt(2 * h, 2) + ' m';
      } else {
        const vs = 2 * v.V + (v.cfg === 3 ? Math.abs(v.G) / (2 * PI * v.a) : 0);
        t2.textContent = 'Rapidez máx. en la pared'; p2.textContent = G.fmt(vs, 1) + ' m/s';
        if (v.cfg === 2) { t1.textContent = 'Estancamiento'; p1.textContent = 'θ = 0°, 180°'; }
        else {
          const sn = -v.G / (4 * PI * v.V * v.a);
          t1.textContent = 'Estancamiento';
          if (Math.abs(sn) <= 1) { const d = Math.asin(sn) * 180 / PI; p1.textContent = 'θ = ' + G.fmt(d, 0) + '°, ' + G.fmt((d < 0 ? -180 : 180) - d, 0) + '°'; }
          else { const e = estanc()[0]; p1.textContent = 'libre en y = ' + G.fmt(e[1], 2) + ' m'; }
          const F = RHO * v.V * v.G;
          p3.textContent = G.fmt(Math.abs(F), 0) + ' N/m ' + (F > 0 ? '↑' : F < 0 ? '↓' : '');
        }
      }
      draw();
    });
  }

  /* ---------- 3. Capa límite: Blasius por disparo (calculado una vez) + turbulenta ---------- */
  {
    const box = root.querySelector('#c10-capa'), el = box.querySelector('.fig');
    const o = id => root.querySelector('#c10-' + id);
    const FB = (t, y) => [y[1], y[2], -0.5 * y[0] * y[2]], h = 0.02, N = 500;
    const tiro = s => { let y = [0, 0, s]; for (let i = 0; i < N; i++) y = G.rk4(FB, 0, y, h); return y[1] - 1; };
    const fpp0 = G.raiz(tiro, 0.1, 1, 1e-10);
    const prof = [[0, 0]]; let y = [0, 0, fpp0], th = 0, e99 = 0;
    for (let i = 1; i <= N; i++) {
      const y0 = y; y = G.rk4(FB, 0, y, h); prof.push([i * h, y[1]]);
      th += h * (y[1] * (1 - y[1]) + y0[1] * (1 - y0[1])) / 2;
      if (!e99 && y[1] >= 0.99) e99 = i * h - h * (y[1] - 0.99) / (y[1] - y0[1]);
    }
    const dsB = N * h - y[0];
    o('fp').textContent = G.fmt(fpp0, 4);
    const FL = [[1.516e-5, 1.204], [1.004e-6, 998]], Lp = 3, REC = 5e5;
    let v = { f: 0, U: 10, x: 0.5 };
    const capa = (x, nu) => {
      const Re = v.U * x / nu, l = Math.sqrt(nu * x / v.U), t = x / Re ** 0.2;
      return { Re, dl: e99 * l, dsl: dsB * l, tl: th * l, cfl: 2 * fpp0 / Math.sqrt(Re), dt: 0.38 * t, dst: 0.048 * t, tt: 0.037 * t, cft: 0.059 / Re ** 0.2 };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const [nu] = FL[v.f];
      const pw1 = W, ph1 = Math.round(H * 0.52), pw2 = W, ph2 = H - ph1, oy2 = ph1;
      const m1 = { l: 50, r: 12, t: 26, b: 44 };
      const fin = capa(Lp, nu), yM = Math.max(fin.dl, fin.dt) * 1000 * 1.12;
      const x1 = G.lin(0, Lp, m1.l, pw1 - m1.r), y1 = G.lin(0, yM, ph1 - m1.b, m1.t);
      const xcr = REC * nu / v.U;
      let s = '<g>';
      if (xcr < Lp) s += `<rect x="${x1(xcr)}" y="${m1.t}" width="${x1(Lp) - x1(xcr)}" height="${ph1 - m1.b - m1.t}" fill="var(--acento)" opacity=".07"/>`;
      s += G.ejes({ W: pw1, H: ph1, x: x1, y: y1, m: m1, xl: 'x (m)', yl: 'espesor (mm)', nx: 4, ny: 4 });
      const cur = { dl: [], dsl: [], dt: [], dst: [] };
      for (let i = 1; i <= 150; i++) { const xx = Lp * i / 150, c = capa(xx, nu); for (const k in cur) cur[k].push([xx, c[k] * 1000]); }
      s += `<path d="${G.path(cur.dt, x1, y1)}" fill="none" stroke="var(--acento)" stroke-width="2.4"/><path d="${G.path(cur.dst, x1, y1)}" fill="none" stroke="var(--acento)" stroke-width="1.6" stroke-dasharray="6 4"/>`;
      s += `<path d="${G.path(cur.dl, x1, y1)}" fill="none" stroke="var(--mar)" stroke-width="2.4"/><path d="${G.path(cur.dsl, x1, y1)}" fill="none" stroke="var(--mar)" stroke-width="1.6" stroke-dasharray="6 4"/>`;
      if (xcr < Lp) s += `<line x1="${x1(xcr)}" x2="${x1(xcr)}" y1="${m1.t}" y2="${ph1 - m1.b}" stroke="var(--ink2)" stroke-dasharray="3 3"/><text x="${x1(xcr) + 5}" y="${m1.t + 14}">Re = 5×10⁵</text>`;
      const c = capa(v.x, nu), turb = c.Re >= REC, dA = (turb ? c.dt : c.dl) * 1000;
      s += `<line x1="${x1(v.x)}" x2="${x1(v.x)}" y1="${m1.t}" y2="${ph1 - m1.b}" stroke="var(--ink)" stroke-width="1.5"/>`;
      s += `<circle cx="${x1(v.x)}" cy="${y1(dA)}" r="5.5" fill="${turb ? 'var(--acento)' : 'var(--mar)'}" stroke="var(--bg)" stroke-width="2"/>`;
      s += `<text x="${pw1 - m1.r - 4}" y="${y1(fin.dt * 1000) + 18}" text-anchor="end" style="fill:var(--acento)">turbulento</text>`;
      s += `<text x="${pw1 - m1.r - 4}" y="${y1(fin.dl * 1000) - 8}" text-anchor="end" style="fill:var(--mar)">laminar</text>`;
      s += '</g>';
      const m2 = { l: 48, r: 14, t: 26, b: 44 }, yP = Math.max(c.dl, c.dt) * 1000 * 1.15;
      const x2 = G.lin(0, 1.08, m2.l, pw2 - m2.r), y2 = G.lin(0, yP, ph2 - m2.b, m2.t), l = Math.sqrt(nu * v.x / v.U) * 1000;
      s += `<g transform="translate(0,${oy2})">` + G.ejes({ W: pw2, H: ph2, x: x2, y: y2, m: m2, xl: 'u/U', yl: 'y (mm)', nx: 4, ny: 4, fx: t => G.fmt(t, 1) });
      const pl = prof.filter(p => p[0] * l <= yP).map(p => [p[1], p[0] * l]); pl.push([1, yP]);
      const pt = []; for (let i = 0; i <= 100; i++) { const yy = c.dt * 1000 * i / 100; pt.push([(i / 100) ** (1 / 7), yy]); } pt.push([1, yP]);
      s += `<path d="${G.path(pt, x2, y2)}" fill="none" stroke="var(--acento)" stroke-width="${turb ? 3 : 1.6}" opacity="${turb ? 1 : 0.6}"/>`;
      s += `<path d="${G.path(pl, x2, y2)}" fill="none" stroke="var(--mar)" stroke-width="${turb ? 1.6 : 3}" opacity="${turb ? 0.6 : 1}"/>`;
      s += `<line x1="${m2.l}" x2="${pw2 - m2.r}" y1="${y2(dA)}" y2="${y2(dA)}" stroke="var(--ink2)" stroke-dasharray="3 3"/><text x="${m2.l + 6}" y="${y2(dA) - 6}">δ = ${G.fmt(dA, 2)} mm</text>`;
      s += '</g>';
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv;
      const [nu, rho] = FL[v.f], c = capa(v.x, nu), turb = c.Re >= REC, mm = q => G.fmt(q * 1000, q < 1e-3 ? 3 : 2) + ' mm';
      { const e = Math.floor(Math.log10(c.Re)); o('rx').textContent = (c.Re / 10 ** e).toFixed(2) + '×10' + sup(e); }
      o('rg').textContent = turb ? 'turbulento' : 'laminar';
      o('dd').textContent = mm(turb ? c.dt : c.dl);
      o('ds').textContent = mm(turb ? c.dst : c.dsl);
      o('th').textContent = mm(turb ? c.tt : c.tl);
      o('tw').textContent = G.fmt(0.5 * rho * v.U * v.U * (turb ? c.cft : c.cfl), 3) + ' Pa';
      draw();
    });
  }
});
