G.registrar(8, root => {
  const g = 9.81;
  const cole = (Re, rr) => { const x = G.raiz(x => x + 2 * Math.log10(rr / 3.7 + 2.51 * x / Re), 1, 40, 1e-9); return 1 / (x * x); };
  const fric = (Re, rr) => Re < 2300 ? 64 / Re : cole(Re, rr);
  const sup = s => s.replace(/-/g, '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  const coma = x => G.fmt(x, 4);
  const etq = r => { if (!r) return 'liso'; if (r >= 1e-3) return G.fmt(r, 3); const e = Math.floor(Math.log10(r) + 1e-9); return Math.round(r / 10 ** e) + '·10' + sup(String(e)); };

  /* ---------- (a) perfiles laminar y turbulento ---------- */
  {
    const box = root.querySelector('#c08-perfil'), el = box.querySelector('.fig');
    const oUm = root.querySelector('#c08-um'), oAl = root.querySelector('#c08-al'), oRn = root.querySelector('#c08-rn');
    let n = 7, c = 1;
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: 48, r: 14, t: 26, b: 40 };
      const x = G.lin(0, 2.5, m.l, W - m.r), y = G.lin(-1, 1, H - m.b, m.t);
      const lam = [], tur = [];
      for (let i = 0; i <= 200; i++) { const r = -1 + i / 100; lam.push([2 * (1 - r * r), r]); tur.push([c * Math.pow(Math.max(0, 1 - Math.abs(r)), 1 / n), r]); }
      const area = G.path([[0, -1], ...tur, [0, 1]], x, y) + 'Z';
      let flechas = '';
      for (let r = -0.8; r <= 0.81; r += chico ? 0.4 : 0.2) {
        const u = c * Math.pow(1 - Math.abs(r), 1 / n), py = y(r), px = x(u);
        flechas += `<line x1="${x(0)}" x2="${px - 5}" y1="${py}" y2="${py}" stroke="var(--acento)" stroke-width="1.5" opacity=".7"/><path d="M${px},${py}l-7,-4v8z" fill="var(--acento)" opacity=".8"/>`;
      }
      svg.innerHTML = G.ejes({ W, H, x, y, m, xl: 'u / V', yl: 'r / R', ny: 4 }) +
        `<path d="${area}" fill="var(--acento)" opacity=".1"/>` + flechas +
        `<line x1="${x(1)}" x2="${x(1)}" y1="${y(-1)}" y2="${y(1)}" stroke="var(--ink2)" stroke-dasharray="4 4"/>` +
        `<text x="${x(1) + 4}" y="${y(-1) - 6}">V</text>` +
        `<path d="${G.path(tur, x, y)}" fill="none" stroke="var(--acento)" stroke-width="3"/>` +
        `<path d="${G.path(lam, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>` +
        `<line x1="${m.l}" x2="${W - m.r}" y1="${y(1)}" y2="${y(1)}" stroke="var(--ink)" stroke-width="4"/>` +
        `<line x1="${m.l}" x2="${W - m.r}" y1="${y(-1)}" y2="${y(-1)}" stroke="var(--ink)" stroke-width="4"/>` +
        `<text x="${x(2) + 6}" y="${y(0) + 4}" style="fill:var(--mar)">laminar</text>` +
        `<text x="${x(c) + 8}" y="${y(0) - 8}" style="fill:var(--acento)">turbulento</text>`;
    });
    G.on(box, v => {
      n = v.n;
      c = (n + 1) * (2 * n + 1) / (2 * n * n);
      const N = 4000; let a = 0;
      for (let i = 0; i < N; i++) { const s = (i + 0.5) / N, p = Math.pow(1 - s, 1 / n); a += 2 * p * p * p * s / N; }
      const reAprox = 10 ** ((n + 1.7) / 1.8);
      oRn.textContent = '≈ ' + G.fmt(reAprox, 1);
      oUm.textContent = G.fmt(c, 3);
      oAl.textContent = '2 / ' + G.fmt(a * c * c * c, 3);
      draw();
    });
  }

  /* ---------- (b) diagrama de Moody ---------- */
  {
    const box = root.querySelector('#c08-moody'), el = box.querySelector('.fig');
    const o = id => root.querySelector('#c08-' + id);
    const FL = [[998, 1.002e-3], [1.204, 1.825e-5], [852, 0.0320]];
    const EPS = [0, 0.0015, 0.045, 0.15, 0.26, 3];
    const FAM = [0.05, 0.03, 0.02, 0.01, 0.005, 0.002, 0.001, 5e-4, 2e-4, 1e-4, 5e-5, 1e-5, 0];
    const RE0 = 500, RE1 = 1e8, F0 = 0.008, F1 = 0.12;
    const muestra = rr => { const p = []; for (let i = 0; i <= 90; i++) { const Re = 2300 * Math.pow(RE1 / 2300, i / 90); p.push([Re, cole(Re, rr)]); } return p; };
    const curvas = FAM.map(muestra);
    let pt = { Re: 1e5, f: 0.02, rr: 9e-4 }, propia = null, rrKey = -1;
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: 50, r: chico ? 46 : 58, t: 26, b: 40 };
      const x = G.log(RE0, RE1, m.l, W - m.r), y = G.log(F0, F1, H - m.b, m.t);
      let s = `<defs><clipPath id="c08-clip"><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}"/></clipPath></defs><g class="ejes">`;
      const yt = chico ? [0.008, 0.01, 0.015, 0.02, 0.03, 0.04, 0.06, 0.1] : [0.008, 0.009, 0.01, 0.012, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12];
      for (const v of yt) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linea)"/><text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end">${G.fmt(v, 3)}</text>`;
      for (let e = 3; e <= 8; e++) {
        for (const k of [1, 2, 5]) { const v = k * 10 ** e; if (v > RE1 || (chico && k > 1)) continue; s += `<line x1="${x(v)}" x2="${x(v)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--linea)" opacity="${k === 1 ? 1 : 0.5}"/>`; }
        if (!chico || e % 2 === 1) s += `<text x="${x(10 ** e)}" y="${H - m.b + 19}" text-anchor="middle">10${sup(String(e))}</text>`;
      }
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" stroke="var(--ink2)"/><line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink2)"/>` +
        `<text x="${W - m.r}" y="${H - 6}" text-anchor="end">Re</text><text x="${m.l}" y="${m.t - 8}">f</text><text x="${W - 4}" y="${m.t - 8}" text-anchor="end">ε/D</text></g>`;
      s += `<g clip-path="url(#c08-clip)"><rect x="${x(2300)}" y="${m.t}" width="${x(4000) - x(2300)}" height="${H - m.t - m.b}" fill="var(--agua)" opacity=".15"/>` +
        `<path d="${G.path([[RE0, 64 / RE0], [2300, 64 / 2300]], x, y)}" stroke="var(--mar)" stroke-width="2.5" fill="none"/>`;
      curvas.forEach(c => { s += `<path d="${G.path(c, x, y)}" stroke="var(--mar)" stroke-width="1.3" fill="none" opacity=".75"/>`; });
      if (propia) s += `<path d="${G.path(propia, x, y)}" stroke="var(--acento)" stroke-width="2.5" fill="none"/>`;
      s += '</g>';
      let ult = -99;
      FAM.forEach((rr, i) => {
        const fy = curvas[i][curvas[i].length - 1][1]; if (fy < F0 || fy > F1) return;
        const py = y(fy); if (py - ult < 13) return; ult = py;
        s += `<text x="${W - m.r + 4}" y="${py + 4}" style="font-size:11px">${etq(rr)}</text>`;
      });
      if (!chico) s += `<text x="${x(1000) + 8}" y="${y(64 / 1000) + 4}" style="fill:var(--mar)">64/Re</text>`;
      const px = Math.min(Math.max(x(Math.max(pt.Re, RE0)), m.l), W - m.r), py = Math.min(Math.max(y(pt.f), m.t), H - m.b);
      s += `<line x1="${px}" x2="${px}" y1="${py}" y2="${H - m.b}" stroke="var(--acento)" stroke-dasharray="4 3"/><line x1="${m.l}" x2="${px}" y1="${py}" y2="${py}" stroke="var(--acento)" stroke-dasharray="4 3"/>` +
        `<circle cx="${px}" cy="${py}" r="6.5" fill="var(--acento)" stroke="var(--bg)" stroke-width="2"/>`;
      svg.innerHTML = s;
    });
    G.on(box, v => {
      const [rho, mu] = FL[v.fl], D = v.D / 100, rr = EPS[v.mat] / 1000 / D, Re = rho * v.V * D / mu, f = fric(Re, rr);
      const hL = f * v.L / D * v.V * v.V / (2 * g), dP = rho * g * hL;
      pt = { Re, f, rr };
      if (Math.abs(rr - rrKey) > 1e-12) {
        rrKey = rr;
        propia = FAM.some(a => Math.abs(a - rr) < 1e-12) ? null : muestra(rr);
      }
      o('re').textContent = G.fmt(Re, 0); o('rr').textContent = rr ? G.fmt(rr, 2) : '0';
      o('f').textContent = coma(f);
      o('reg').textContent = Re < 2300 ? 'laminar' : Re < 4000 ? 'transición' : 'turbulento';
      o('hl').textContent = G.fmt(hL, hL < 10 ? 2 : 1) + ' m';
      o('dp').textContent = dP < 1e6 ? G.fmt(dP / 1000, 2) + ' kPa' : G.fmt(dP / 1e6, 2) + ' MPa';
      draw();
    });
  }

  /* ---------- (c) punto de operación bomba-sistema ---------- */
  {
    const box = root.querySelector('#c08-bomba'), el = box.querySelector('.fig');
    const o = id => root.querySelector('#c08-' + id);
    const rho = 998, mu = 1.002e-3, eps = 0.045e-3;
    let v = {}, op = null, pb = [], ps = [], ymax = 50, Qx = 20;
    const sist = (Q, s) => {
      const D = s.D / 100, V = Q / 1000 / (Math.PI * D * D / 4);
      if (V <= 0) return [s.dz, 0, 0];
      const f = fric(rho * V * D / mu, eps / D);
      return [s.dz + (f * s.L / D + s.K) * V * V / (2 * g), V, f];
    };
    const bomba = (Q, s) => s.H0 * (1 - (Q / s.Qm) ** 2);
    const draw = G.fig(el, ({ W, H, svg }) => {
      const m = { l: 48, r: 16, t: 26, b: 40 };
      const x = G.lin(0, Qx, m.l, W - m.r), y = G.lin(0, ymax, H - m.b, m.t);
      let s = G.ejes({ W, H, x, y, m, xl: 'caudal (L/s)', yl: 'carga H (m)' }) +
        `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v.dz)}" y2="${y(v.dz)}" stroke="var(--ink2)" stroke-dasharray="4 4"/>` +
        `<text x="${W - m.r - 4}" y="${y(v.dz) + 16}" text-anchor="end">Δz</text>` +
        `<path d="${G.path(pb, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>` +
        `<path d="${G.path(ps, x, y)}" fill="none" stroke="var(--agua)" stroke-width="3"/>` +
        `<text x="${x(v.Qm * 0.06)}" y="${y(v.H0) - 8}" style="fill:var(--mar)">bomba</text>`;
      const ul = ps[ps.length - 1];
      s += `<text x="${x(ul[0]) - 6}" y="${y(ul[1]) + (ul[1] > ymax * 0.9 ? 18 : -8)}" text-anchor="end" style="fill:var(--agua)">sistema</text>`;
      if (op) s += `<line x1="${x(op.Q)}" x2="${x(op.Q)}" y1="${y(op.H)}" y2="${H - m.b}" stroke="var(--acento)" stroke-dasharray="4 3"/>` +
        `<circle cx="${x(op.Q)}" cy="${y(op.H)}" r="7" fill="var(--acento)" stroke="var(--bg)" stroke-width="2"/>` +
        `<text x="${x(op.Q) + (x(op.Q) > W * 0.6 ? -12 : 14)}" y="${y(op.H) + (x(op.Q) > W * 0.6 ? -12 : 5)}" text-anchor="${x(op.Q) > W * 0.6 ? 'end' : 'start'}">${G.fmt(op.Q, 1)} L/s, ${G.fmt(op.H, 1)} m</text>`;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv;
      Qx = v.Qm * 1.12; ymax = Math.max(v.H0, v.dz) * 1.3;
      pb = []; ps = [];
      for (let i = 0; i <= 120; i++) { const Q = Qx * i / 120; if (Q <= v.Qm) pb.push([Q, bomba(Q, v)]); const h = sist(Q, v)[0]; ps.push([Q, Math.min(h, ymax * 1.05)]); if (h > ymax * 1.05) break; }
      const F = Q => bomba(Q, v) - sist(Q, v)[0];
      if (F(0) <= 0) op = null;
      else { const Q = G.raiz(F, 0, v.Qm, 1e-9); const [Hs, V, f] = sist(Q, v); op = { Q, H: Hs, V, f }; }
      o('q').textContent = op ? G.fmt(op.Q, 2) + ' L/s' : '0 (no vence Δz)';
      o('h').textContent = op ? G.fmt(op.H, 1) + ' m' : 'n/a';
      o('v').textContent = op ? G.fmt(op.V, 2) + ' m/s' : 'n/a';
      o('fb').textContent = op ? coma(op.f) : 'n/a';
      o('w').textContent = op ? G.fmt(rho * g * op.Q / 1000 * op.H / 1000, 2) + ' kW' : '0';
      draw();
    });
  }
});
