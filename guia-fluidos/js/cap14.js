G.registrar(14, root => {
  const g = 9.81, $ = s => root.querySelector(s);
  /* ---------- bomba de referencia: 25 cm, 1750 rpm (Q en L/s) ---------- */
  const N0 = 1750, D0 = 0.25;
  const Hb = q => 30 + 0.05 * q - 0.0048 * q * q;              // m
  const Pb = q => 6.55 + 0.1344 * q;                                // kW al freno
  const Qf = (0.05 + Math.sqrt(0.0025 + 4 * 0.0048 * 30)) / (2 * 0.0048); // descarga libre
  const etaB = q => q <= 0 || q >= Qf ? 0 : 0.00981 * q * Hb(q) / Pb(q);
  let Qs = 0; { let best = 0; for (let q = 0; q < Qf; q += 0.01) { const e = etaB(q); if (e > best) { best = e; Qs = q; } } }
  const Hs = Hb(Qs), Ps = Pb(Qs), ETAs = etaB(Qs);
  const pct = x => G.fmt(100 * x, 1) + ' %';
  const lbl = (x, y, t, c, a) => `<text x="${x}" y="${y}" fill="${c || 'var(--ink2)'}" text-anchor="${a || 'start'}">${t}</text>`;
  const pun = (x, y, r, c, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f || c}" stroke="${c}" stroke-width="2"/>`;

  /* ---------- 1. Bomba + sistema + NPSH ---------- */
  {
    const box = $('#c14-bomba'), el = box.querySelector('.fig');
    const D = 0.15, A = Math.PI * D * D / 4, L = 60, Ls = 6, eps = 4.5e-5, nu = 1e-6, Ksis = 4, Ks = 1.5, xmax = 100;
    const fCole = Re => {
      if (Re < 1) return 0;
      if (Re < 2300) return 64 / Re;
      const x = G.raiz(x => x + 2 * Math.log10(eps / (3.7 * D) + 2.51 * x / Re), 1, 40);
      return 1 / (x * x);
    };
    const kin = q => { const V = q / 1000 / A; return { V, f: fCole(V * D / nu), c: V * V / (2 * g) }; };
    const NPSHr = q => 1.5 + 0.0012 * q * q;
    const KIN = [], pb = [], pe = [], pr = [];
    for (let q = 0; q <= xmax; q++) {
      KIN.push(kin(q));
      if (q <= Qf) { pb.push([q, Hb(q)]); pe.push([q, etaB(q)]); }
      pr.push([q, NPSHr(q)]);
    }
    if (Qf < xmax) { pb.push([Qf, 0]); pe.push([Qf, 0]); }
    let v = {};
    const calc = () => {
      const Hreq = q => { const k = kin(q); return v.dz + (k.f * L / D + Ksis + v.kv) * k.c; };
      const rho = 1000 - 0.0178 * Math.abs(v.T - 4) ** 1.7;
      const Pv = 133.322 * 10 ** (8.07131 - 1730.63 / (233.426 + v.T));
      const NPd = q => { const k = kin(q); return (101325 - Pv) / (rho * g) + v.zs - (k.f * Ls / D + Ks) * k.c; };
      const qo = Hreq(0) >= Hb(0) ? 0 : G.raiz(q => Hb(q) - Hreq(q), 0, Qf);
      const d0 = NPd(0) - NPSHr(0);
      const qm = d0 <= 0 ? 0 : (NPd(130) - NPSHr(130) > 0 ? 130 : G.raiz(q => NPd(q) - NPSHr(q), 0, 130));
      return { NPd, qo, qm, rho, Pv };
    };
    let r = null;
    const draw = G.fig(el, ({ W, H, svg }) => {
      if (!r) return;
      const chico = W < 520;
      const m1 = { l: 44, r: 40, t: 24, b: H - Math.round(H * 0.56) };
      const top2 = Math.round(H * 0.56) + 48, m2 = { l: 44, r: 40, t: top2, b: 42 };
      const x = G.lin(0, xmax, m1.l, W - m1.r);
      const y1 = G.lin(0, 40, H - m1.b, m1.t), ye = G.lin(0, 1, H - m1.b, m1.t), y2 = G.lin(0, 15, H - m2.b, m2.t);
      const base = (101325 - r.Pv) / (r.rho * g) + v.zs;
      const ps = [], pd = [];
      for (let q = 0; q <= xmax; q++) {
        const k = KIN[q], hr = v.dz + (k.f * L / D + Ksis + v.kv) * k.c;
        if (hr <= 42) ps.push([q, hr]);
        pd.push([q, base - (k.f * Ls / D + Ks) * k.c]);
      }
      let s = `<defs><clipPath id="c14-cl1"><rect x="${m1.l}" y="${m1.t}" width="${W - m1.l - m1.r}" height="${H - m1.b - m1.t}"/></clipPath>` +
        `<clipPath id="c14-cl2"><rect x="${m2.l}" y="${m2.t}" width="${W - m2.l - m2.r}" height="${H - m2.b - m2.t}"/></clipPath></defs>`;
      s += G.ejes({ W, H, x, y: y1, m: m1, yl: 'H (m)', ny: 4 });
      for (const e of [0, 0.25, 0.5, 0.75, 1]) s += lbl(W - m1.r + 5, ye(e) + 4, Math.round(e * 100), 'var(--ok)');
      s += lbl(W - m1.r, m1.t - 8, 'η (%)', 'var(--ok)', 'end');
      s += G.ejes({ W, H, x, y: y2, m: m2, yl: 'NPSH (m)', xl: 'caudal (L/s)', ny: 3 });
      // zona de cavitación
      if (r.qm < xmax) s += `<rect x="${x(r.qm)}" y="${m2.t}" width="${x(xmax) - x(r.qm)}" height="${H - m2.b - m2.t}" fill="var(--acento)" opacity=".12"/>`;
      s += `<g clip-path="url(#c14-cl1)"><path d="${G.path(pe, x, ye)}" fill="none" stroke="var(--ok)" stroke-width="2"/>` +
        `<path d="${G.path(ps, x, y1)}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 4"/>` +
        `<path d="${G.path(pb, x, y1)}" fill="none" stroke="var(--mar)" stroke-width="3"/></g>`;
      s += `<g clip-path="url(#c14-cl2)"><path d="${G.path(pr, x, y2)}" fill="none" stroke="var(--mar)" stroke-width="2.5"/>` +
        `<path d="${G.path(pd, x, y2)}" fill="none" stroke="var(--agua)" stroke-width="2.5"/></g>`;
      // rótulos de curvas
      s += lbl(x(2) + 2, y1(Hb(2)) - 7, chico ? 'H' : 'H bomba', 'var(--mar)');
      s += pun(x(Qs), ye(ETAs), 3, 'var(--ok)') + lbl(x(Qs), ye(ETAs) - 8, chico ? 'η' : 'η máx ' + Math.round(ETAs * 100) + ' %', 'var(--ok)', 'middle');
      s += pun(x(Qs), y1(Hs), 4, 'var(--mar)', 'var(--bg)') + lbl(x(Qs) - 7, y1(Hs) + 16, 'BEP', 'var(--mar)', 'end');
      if (ps.length > 1) { const e = ps[ps.length - 1]; s += lbl(x(e[0]) - 4, y1(e[1]) + (e[1] > 36 ? 16 : -7), 'sistema', 'var(--ink)', 'end'); }
      s += lbl(W - m2.r - 4, y2(NPSHr(xmax)) < m2.t + 12 ? m2.t + 12 : y2(NPSHr(xmax)) - 6, 'req', 'var(--mar)', 'end');
      const nd = pd[xmax][1]; s += lbl(W - m2.r - 4, Math.min(H - m2.b - 4, Math.max(m2.t + 26, y2(nd) + 16)), 'disp', 'var(--agua)', 'end');
      if (r.qm > 0 && r.qm < xmax) s += `<line x1="${x(r.qm)}" x2="${x(r.qm)}" y1="${m2.t}" y2="${H - m2.b}" stroke="var(--acento)" stroke-width="1.5"/>` + lbl(x(r.qm) + 4, m2.t + 12, 'cavita', 'var(--acento)');
      // punto de operación
      if (r.qo > 0) {
        const xo = x(r.qo);
        s += `<line x1="${xo}" x2="${xo}" y1="${y1(Hb(r.qo))}" y2="${H - m2.b}" stroke="var(--acento)" stroke-dasharray="3 3"/>` +
          pun(xo, y1(Hb(r.qo)), 6, 'var(--acento)') + pun(xo, y2(Math.max(0, Math.min(15, r.NPd(r.qo)))), 4, 'var(--acento)');
      }
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; r = calc();
      const q = r.qo, ok = q > 0;
      $('#c14-q').textContent = ok ? G.fmt(q, 1) + ' L/s' : 'sin flujo';
      $('#c14-h').textContent = ok ? G.fmt(Hb(q), 1) + ' m' : 'n/a';
      $('#c14-eta').textContent = ok ? pct(etaB(q)) : 'n/a';
      $('#c14-bhp').textContent = ok ? G.fmt(Pb(q), 1) + ' kW' : G.fmt(Pb(0), 1) + ' kW';
      const nd = r.NPd(q), nr = NPSHr(q);
      $('#c14-npsh').textContent = G.fmt(nd, 1) + ' / ' + G.fmt(nr, 1) + ' m' + (nd < nr ? ' (cavita)' : '');
      $('#c14-qmax').textContent = r.qm <= 0 ? 'cavita siempre' : r.qm >= 130 ? '> 130 L/s' : G.fmt(r.qm, 1) + ' L/s';
      draw();
    });
  }

  /* ---------- 2. Triángulos de velocidad y Euler ---------- */
  {
    const box = $('#c14-euler'), el = box.querySelector('.fig');
    const r1 = 0.05, b1 = 0.04, r2 = 0.125, b2 = 0.02, rad = Math.PI / 180;
    let v = {}, k = {};
    const calc = () => {
      const w = 2 * Math.PI * v.n / 60, Q = v.q / 1000;
      const U1 = w * r1, U2 = w * r2, Vn1 = Q / (2 * Math.PI * r1 * b1), Vn2 = Q / (2 * Math.PI * r2 * b2);
      const Vt1 = Math.max(0, U1 - Vn1 / Math.tan(v.b1 * rad)), Vt2 = U2 - Vn2 / Math.tan(v.b2 * rad);
      const He = qq => { const q = qq / 1000, vt1 = Math.max(0, U1 - q / (2 * Math.PI * r1 * b1 * Math.tan(v.b1 * rad))); return (U2 * (U2 - q / (2 * Math.PI * r2 * b2 * Math.tan(v.b2 * rad))) - U1 * vt1) / g; };
      const Qd = 2 * Math.PI * b1 * w * r1 * r1 * Math.tan(v.b1 * rad) * 1000;
      return { w, U1, U2, Vn1, Vn2, Vt1, Vt2, H: (U2 * Vt2 - U1 * Vt1) / g, He, Qd };
    };
    const flecha = (xa, ya, xb, yb, c, wd) => {
      const L = Math.hypot(xb - xa, yb - ya); if (L < 1) return '';
      const ux = (xb - xa) / L, uy = (yb - ya) / L, h = Math.min(10, L * 0.5);
      const p1 = [xb - h * ux + h * 0.45 * uy, yb - h * uy - h * 0.45 * ux], p2 = [xb - h * ux - h * 0.45 * uy, yb - h * uy + h * 0.45 * ux];
      return `<line x1="${xa}" y1="${ya}" x2="${xb - h * 0.8 * ux}" y2="${yb - h * 0.8 * uy}" stroke="${c}" stroke-width="${wd || 2.5}"/><path d="M${xb},${yb}L${p1}L${p2}Z" fill="${c}"/>`;
    };
    const triangulo = (ox, oy, s, U, Vt, Vn, b, sub, tit) => {
      const X = u => ox + u * s, Y = n => oy - n * s;
      let t = `<line x1="${X(Math.min(0, Vt)) - 8}" x2="${X(Math.max(U, Vt)) + 8}" y1="${oy}" y2="${oy}" stroke="var(--linea)"/>`;
      t += `<line x1="${X(Vt)}" y1="${Y(Vn)}" x2="${X(Vt)}" y2="${oy}" stroke="var(--ink2)" stroke-dasharray="3 3"/>`;
      t += flecha(X(0), oy, X(U), oy, 'var(--ink2)') + flecha(X(U), oy, X(Vt), Y(Vn), 'var(--agua)') + flecha(X(0), oy, X(Vt), Y(Vn), 'var(--acento)', 3);
      // arco del ángulo beta en la punta de U (desde la tangencial inversa)
      const R = 22, a0 = Math.PI, a1 = Math.PI - b * rad;
      t += `<path d="M${X(U) + R * Math.cos(a0)},${oy}A${R},${R} 0 0 1 ${X(U) + R * Math.cos(a1)},${oy - R * Math.sin(a1)}" fill="none" stroke="var(--agua)"/>`;
      t += lbl(X(U) + (b > 100 ? 10 : -R - 4), oy - 8, 'β' + sub, 'var(--agua)', b > 100 ? 'start' : 'end');
      t += lbl(X(U) + 6, oy + 16, 'U' + sub, 'var(--ink2)');
      t += lbl(X(Vt / 2) - 6, Y(Vn / 2) - 4, 'V' + sub, 'var(--acento)', 'end');
      t += lbl((X(U) + X(Vt)) / 2 + 8, Y(Vn / 2) + 2, 'W' + sub, 'var(--agua)');
      t += lbl(X(Vt), oy + 16, 'V' + sub + 't', 'var(--ink2)', 'middle');
      t += lbl(ox - 4, Y(Vn) - 6 > oy - 60 ? oy - 60 : Y(Vn) - 6, tit, 'var(--ink)');
      return t;
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      if (!k.U2) return;
      const ancho = W >= 600;
      const TW = ancho ? W * 0.58 : W, TH = ancho ? H : H * 0.56;
      // escala común para ambos triángulos
      const ex2 = [Math.min(0, k.Vt2), Math.max(k.U2, k.Vt2)], ex1 = [Math.min(0, k.Vt1), Math.max(k.U1, k.Vt1)];
      const lo = Math.min(ex1[0], ex2[0]), hi = Math.max(ex1[1], ex2[1]);
      const s = Math.min((TW - 50) / Math.max(1e-3, hi - lo), Math.max(40, TH - 150 - (ancho ? 0 : 16)) / Math.max(1e-3, k.Vn1 + k.Vn2));
      const ox = 22 - lo * s;
      const oy2 = 50 + k.Vn2 * s, oy1 = oy2 + 72 + k.Vn1 * s;
      let o = triangulo(ox, oy2, s, k.U2, k.Vt2, k.Vn2, v.b2, '₂', 'Salida (r₂)') + triangulo(ox, oy1, s, k.U1, k.Vt1, k.Vn1, v.b1, '₁', 'Entrada (r₁)');
      // gráfica H(Q) de Euler
      const m = ancho ? { l: TW + 40, r: 14, t: 30, b: 42 } : { l: 44, r: 14, t: TH + 30, b: 42 };
      const qs = k.Qd > 0 && k.Qd < 120 ? [0, k.Qd, 120] : [0, 120], hs = qs.map(k.He), hmax = Math.max(10, ...hs, k.H) * 1.08, hmin = Math.min(0, ...hs, k.H);
      const x = G.lin(0, 120, m.l, W - m.r), y = G.lin(hmin, hmax, H - m.b, m.t);
      o += G.ejes({ W, H, x, y, m, xl: 'Q (L/s)', yl: 'H Euler (m)', nx: 4, ny: 4 });
      if (k.Qd > 0 && k.Qd < 120) o += `<line x1="${x(k.Qd)}" x2="${x(k.Qd)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ok)" stroke-dasharray="4 3"/>` + lbl(x(k.Qd) + 4, m.t + 12, 'V₁t = 0', 'var(--ok)');
      o += `<path d="${G.path(qs.map((q, i) => [q, hs[i]]), x, y)}" stroke="var(--mar)" stroke-width="3" fill="none"/>`;
      o += pun(x(v.q), y(k.H), 6, 'var(--acento)');
      svg.innerHTML = o;
    });
    G.on(box, nv => {
      v = nv; k = calc();
      $('#c14-u2').textContent = G.fmt(k.U2, 1) + ' / ' + G.fmt(k.Vt2, 1) + ' m/s';
      $('#c14-u1').textContent = G.fmt(k.U1, 1) + ' / ' + G.fmt(k.Vt1, 1) + ' m/s';
      $('#c14-he').textContent = G.fmt(k.H, 1) + ' m';
      $('#c14-pe').textContent = G.fmt(1000 * g * v.q / 1000 * k.H / 1000, 2) + ' kW';
      $('#c14-qd').textContent = G.fmt(k.Qd, 1) + ' L/s';
      draw();
    });
  }

  /* ---------- 3. Leyes de afinidad ---------- */
  {
    const box = $('#c14-afin'), el = box.querySelector('.fig');
    let v = {};
    const draw = G.fig(el, ({ W, H, svg }) => {
      if (!v.n) return;
      const rn = v.n / N0, rd = v.D / 100 / D0, fq = rn * rd ** 3, fh = rn * rn * rd * rd;
      const ref = [], nue = [];
      for (let i = 0; i <= 60; i++) { const q = Qf * i / 60; ref.push([q, Hb(q)]); nue.push([q * fq, Hb(q) * fh]); }
      const xmax = Qf * Math.max(1, fq) * 1.06, ymax = 30.2 * Math.max(1, fh) * 1.12;
      const m = { l: 48, r: 16, t: 26, b: 42 };
      const x = G.lin(0, xmax, m.l, W - m.r), y = G.lin(0, ymax, H - m.b, m.t);
      const qb = Qs * fq, hb = Hs * fh, kp = hb / (qb * qb), par = [];
      for (let i = 0; i <= 60; i++) { const q = xmax * i / 60; if (kp * q * q <= ymax) par.push([q, kp * q * q]); }
      let s = G.ejes({ W, H, x, y, m, xl: 'caudal (L/s)', yl: 'H (m)' });
      s += `<path d="${G.path(par, x, y)}" fill="none" stroke="var(--acento)" stroke-width="1.5" stroke-dasharray="2 4"/>`;
      s += `<path d="${G.path(ref, x, y)}" fill="none" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="6 4"/>`;
      s += `<path d="${G.path(nue, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      s += pun(x(Qs), y(Hs), 4, 'var(--ink2)', 'var(--bg)') + pun(x(qb), y(hb), 5, 'var(--acento)');
      s += lbl(x(qb) + 8, y(hb) - 8, 'BEP', 'var(--acento)');
      const ar = Math.abs(fh - 1) < 0.08;
      s += lbl(m.l + 6, y(30) + (fh >= 1 ? 16 : -8), ar ? '' : 'original', 'var(--ink2)');
      s += lbl(m.l + 6, y(30 * fh) + (fh >= 1 ? -8 : 16), ar ? 'original y nueva' : 'nueva', 'var(--mar)');
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv;
      const rn = v.n / N0, rd = v.D / 100 / D0, D = v.D / 100, w = 2 * Math.PI * v.n / 60;
      const q = Qs * rn * rd ** 3, h = Hs * rn * rn * rd * rd, p = Ps * rn ** 3 * rd ** 5;
      const Q = q / 1000, CQ = Q / (w * D ** 3), CH = g * h / (w * w * D * D);
      $('#c14-abep').textContent = G.fmt(q, 1) + ' L/s / ' + G.fmt(h, 1) + ' m';
      $('#c14-abhp').textContent = G.fmt(p, 1) + ' kW';
      $('#c14-acoef').textContent = G.fmt(CQ, 4) + ' / ' + G.fmt(CH, 4);
      $('#c14-ans').textContent = G.fmt(w * Math.sqrt(Q) / (g * h) ** 0.75, 3) + ' (radial)';
      draw();
    });
  }

  /* ---------- 4. Velocidad específica ---------- */
  {
    const box = $('#c14-ns'), el = box.querySelector('.fig');
    const BANDAS = [
      [[0.01, 1.5, 'Centrífuga (radial)', 'Radial'], [1.5, 3.5, 'Flujo mixto', 'Mixta'], [3.5, 30, 'Axial', 'Axial']],
      [[0.01, 0.3, 'Pelton (impulso)', 'Pelton'], [0.3, 2, 'Francis', 'Francis'], [2, 30, 'Kaplan', 'Kaplan']]
    ];
    const FILL = ['var(--agua)', 'var(--mar)', 'var(--ok)'];
    let v = {}, ns = 1;
    const draw = G.fig(el, ({ W, H, svg }) => {
      if (!v.n) return;
      const chico = W < 520, m = { l: 16, r: 16 }, yt = 48, yb = H - 56;
      const x = G.log(0.01, 30, m.l, W - m.r), bs = BANDAS[v.tipo];
      let s = '';
      bs.forEach((b, i) => {
        const dentro = ns >= b[0] && ns < b[1];
        s += `<rect x="${x(b[0])}" y="${yt}" width="${x(b[1]) - x(b[0])}" height="${yb - yt}" fill="${FILL[i]}" opacity="${dentro ? 0.35 : 0.12}"/>`;
        s += lbl((x(b[0]) + x(b[1])) / 2, yt + 18, chico ? b[3] : b[2], 'var(--ink)', 'middle');
      });
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${yb}" y2="${yb}" stroke="var(--ink2)"/>`;
      for (const t of [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30]) {
        if (chico && (t === 0.03 || t === 3)) continue;
        const a = t === 0.01 ? 'start' : t === 30 ? 'end' : 'middle';
        s += `<line x1="${x(t)}" x2="${x(t)}" y1="${yb}" y2="${yb + 5}" stroke="var(--ink2)"/>` + lbl(x(t), yb + 19, G.fmt(t, 2), 'var(--ink2)', a);
      }
      s += lbl(W - m.r, H - 8, 'velocidad específica (adimensional)', 'var(--ink2)', 'end');
      const nc = Math.min(30, Math.max(0.01, ns)), xn = x(nc);
      s += `<line x1="${xn}" x2="${xn}" y1="${yt + 30}" y2="${yb}" stroke="var(--acento)" stroke-width="3"/><path d="M${xn - 7},${yt - 12}L${xn + 7},${yt - 12}L${xn},${yt - 2}Z" fill="var(--acento)"/>`;
      const anc = xn < 70 ? 'start' : xn > W - 70 ? 'end' : 'middle';
      s += lbl(xn + (anc === 'start' ? -4 : anc === 'end' ? 4 : 0), yt - 18, 'N = ' + G.fmt(ns, 3), 'var(--acento)', anc);
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv;
      const Q = 10 ** v.lq, H = 10 ** v.lh, w = 2 * Math.PI * v.n / 60, rho = 1000;
      box.querySelector('[name=lq]').parentNode.querySelector('output').textContent = G.fmt(Q, Q < 1 ? 3 : 1) + ' m³/s';
      box.querySelector('[name=lh]').parentNode.querySelector('output').textContent = G.fmt(H, H < 10 ? 1 : 0) + ' m';
      const Ph = rho * g * Q * H;
      let P, us, tipo;
      if (v.tipo) { P = 0.9 * Ph; ns = w * Math.sqrt(P) / (Math.sqrt(rho) * (g * H) ** 1.25); us = ns * 43.46; }
      else { P = Ph; ns = w * Math.sqrt(Q) / (g * H) ** 0.75; us = ns * 2734; }
      for (const b of BANDAS[v.tipo]) if (ns >= b[0] && ns < b[1]) tipo = b[2];
      if (!tipo) tipo = ns < 0.01 ? 'fuera de rango (muy bajo)' : 'fuera de rango (muy alto)';
      $('#c14-nsv').textContent = G.fmt(ns, 3);
      $('#c14-nsus').textContent = G.fmt(us, us < 10 ? 3 : 0);
      $('#c14-nsp').textContent = (P >= 1e6 ? G.fmt(P / 1e6, 2) + ' MW' : G.fmt(P / 1e3, 2) + ' kW');
      $('#c14-nst').textContent = tipo;
      draw();
    });
  }
});
