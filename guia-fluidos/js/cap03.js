G.registrar(3, root => {
  const g = 9.81, rw = 1000;
  const q = s => root.querySelector(s);
  const txt = (x, y, s, a = 'start', extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}"${extra}>${s}</text>`;
  const flecha = (x1, y1, x2, y2, col, w = 2, cab = 8) => {
    const a = Math.atan2(y2 - y1, x2 - x1), c1 = a + 2.7, c2 = a - 2.7;
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${w}"/>` +
      `<path d="M${x2.toFixed(1)},${y2.toFixed(1)}L${(x2 + cab * Math.cos(c1)).toFixed(1)},${(y2 + cab * Math.sin(c1)).toFixed(1)}L${(x2 + cab * Math.cos(c2)).toFixed(1)},${(y2 + cab * Math.sin(c2)).toFixed(1)}Z" fill="${col}"/>`;
  };
  const cota = (x, y1, y2, s, lado = 1) => {   // cota vertical con rótulo a un lado
    const t = 4;
    return `<g stroke="var(--ink2)" stroke-width="1"><line x1="${x}" x2="${x}" y1="${y1}" y2="${y2}"/><line x1="${x - t}" x2="${x + t}" y1="${y1}" y2="${y1}"/><line x1="${x - t}" x2="${x + t}" y1="${y2}" y2="${y2}"/></g>` +
      txt(x + 6 * lado, (y1 + y2) / 2 + 4, s, lado > 0 ? 'start' : 'end');
  };

  /* ---------- 1. Manómetro de tres fluidos ---------- */
  {
    const box = q('#c03-mano'), el = box.querySelector('.fig'), ro = 850;
    let v = {};
    const presiones = () => {
      const h1 = v.h1 / 100, h2 = v.h2 / 100, h3 = v.h3 / 100;
      const PA = (v.f * g * h2 + ro * g * h3 - rw * g * h1) / 1000;   // kPa man
      const P1 = PA + rw * g * h1 / 1000, P2 = P1 - v.f * g * h2 / 1000;
      return { h1, h2, h3, PA, P1, P2 };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const { h1, h2, h3, PA, P1, P2 } = presiones();
      const z1 = -h1, zm = z1 + h2, zo = zm + h3, zb = z1 - 0.08, zt = Math.max(0.12, zo + 0.08);
      const tw = W < 520 ? 18 : 24, m = { t: 26, b: 24 }, y = G.lin(zt, zb, m.t, H - m.b - tw);
      const xL = Math.round(W * (W < 520 ? 0.28 : 0.3)), xR = Math.round(W * (W < 520 ? 0.52 : 0.5));
      const mano = v.f > 5000 ? 'var(--ink2)' : 'var(--mar)';
      let s = '';
      // tubería horizontal con agua
      s += `<rect x="8" y="${y(0) - 14}" width="${xL + tw / 2 - 8}" height="28" fill="var(--agua)" opacity=".45" stroke="var(--ink2)"/>`;
      // rama izquierda: agua de A a la interfaz 1
      s += `<rect x="${xL - tw / 2}" y="${y(0) + 14}" width="${tw}" height="${Math.max(0, y(z1) - y(0) - 14)}" fill="var(--agua)" opacity=".45"/>`;
      // fluido manométrico: rama izquierda bajo z1, fondo y rama derecha hasta zm
      const yb = y(zb) + tw;
      s += `<path d="M${xL - tw / 2},${y(z1)}V${yb}H${xR + tw / 2}V${y(zm)}H${xR - tw / 2}V${yb - tw}H${xL + tw / 2}V${y(z1)}Z" fill="${mano}" opacity=".75"/>`;
      // aceite
      if (h3 > 0) s += `<rect x="${xR - tw / 2}" y="${y(zo)}" width="${tw}" height="${y(zm) - y(zo)}" fill="var(--acento)" opacity=".45"/>`;
      // contorno del tubo
      s += `<path d="M${xL - tw / 2},${y(0) + 14}V${yb}H${xR + tw / 2}V${y(zt) - 6}M${xR - tw / 2},${y(zt) - 6}V${yb - tw}H${xL + tw / 2}V${y(0) + 14}" fill="none" stroke="var(--ink2)" stroke-width="1.5"/>`;
      s += `<line x1="${xL + tw / 2}" x2="${xR + tw / 2 + 20}" y1="${y(z1)}" y2="${y(z1)}" stroke="var(--ink2)" stroke-dasharray="4 3"/>`;
      // punto A
      s += `<circle cx="${xL}" cy="${y(0)}" r="4" fill="var(--acento)"/>` + txt(xL - 9, y(0) + 5, 'A', 'end', ' font-weight="700"');
      s += txt(xR, y(zt) - 10, 'abierto: P = 0', 'middle');
      // cotas
      s += cota(xL - tw / 2 - 14, y(0), y(z1), 'h₁', -1);
      const xc = xR + tw / 2 + 12;
      s += cota(xc, y(z1), y(zm), 'h₂');
      if (h3 > 0.015) s += cota(xc, y(zm), y(zo), 'h₃');
      // presiones manométricas en cada interfaz
      const xp = xc + (W < 520 ? 30 : 40), ch = W < 520;
      const etq = (zz, P, d) => txt(xp, y(zz) + 4 + d, (ch ? '' : 'P = ') + G.fmt(P, 2) + ' kPa', 'start', ' font-weight="600"');
      const sep = Math.abs(y(z1) - y(zm)) < 16 ? 8 : 0;
      s += etq(z1, P1, sep) + etq(zm, P2, -sep);
      if (h3 > 0 && Math.abs(y(zo) - y(zm)) > 30) s += etq(zo, 0, 0);
      s += txt(8, y(0) - 22, 'P<tspan baseline-shift="sub" font-size="10">A</tspan> = ' + G.fmt(PA, 2) + ' kPa', 'start', ' font-weight="600"');
      // leyenda
      const lx = 8, ly0 = H - m.b - 62;
      if (W >= 520) {
        [['var(--agua)', 'Agua'], [mano, 'Manométrico'], ['var(--acento)', 'Aceite']].forEach((c, i) => {
          s += `<rect x="${lx}" y="${ly0 + i * 22}" width="14" height="14" fill="${c[0]}" opacity=".6"/>` + txt(lx + 20, ly0 + i * 22 + 12, c[1]);
        });
      }
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const { PA } = presiones();
      q('#c03-pa').textContent = G.fmt(PA, 2) + ' kPa';
      q('#c03-pabs').textContent = G.fmt(PA + 101.325, 1) + ' kPa';
      draw();
    });
  }

  /* ---------- 2. Compuerta inclinada ---------- */
  {
    const box = q('#c03-comp'), el = box.querySelector('.fig');
    let v = {};
    const calc = () => {
      const th = v.th * Math.PI / 180, sn = Math.sin(th), y1 = v.hs / sn, yC = y1 + v.L / 2;
      const A = v.b * v.L, hC = yC * sn, F = rw * g * hC * A, yP = yC + v.L * v.L / (12 * yC);
      return { th, sn, cs: Math.cos(th), y1, y2: y1 + v.L, yC, yP, F, hC };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const c = calc(), { sn, cs, y1, y2 } = c;
      const d2 = y2 * sn, P = s => [s * cs, s * sn], nw = [sn, -cs];
      const Lp = Math.min(0.6 * v.L, 0.85 * d2 / Math.max(cs, 1e-3), 0.9 * d2 + 0.6 * v.L);
      const ell = s => Lp * s / y2;
      // caja del mundo (x a la derecha, d hacia abajo)
      const xs = [0, P(y2)[0] + ell(y2) * nw[0], P(y1)[0] + ell(y1) * nw[0]];
      const x0 = Math.min(...xs) - 0.25 * (d2 + 1), x1 = Math.max(...xs) + 0.35 * (d2 + 1), dmin = -0.18 * (d2 + 1), dmax = d2 + 0.12 * (d2 + 1);
      const m = { l: 10, r: 10, t: 10, b: 10 }, aw = W - m.l - m.r, ah = H - m.t - m.b;
      const k = Math.min(aw / (x1 - x0), ah / (dmax - dmin));
      const ox = m.l + (aw - k * (x1 - x0)) / 2 - k * x0, oy = m.t + (ah - k * (dmax - dmin)) / 2 - k * dmin;
      const X = x => ox + k * x, Y = d => oy + k * d, pt = s => { const p = P(s); return [X(p[0]), Y(p[1])]; };
      let s = '';
      const pb = pt(y2), xr = X(x1);
      s += `<path d="M${X(0)},${Y(0)}L${pb[0]},${pb[1]}L${xr},${pb[1]}L${xr},${Y(0)}Z" fill="var(--agua)" opacity=".22"/>`;
      s += `<line x1="${X(x0)}" x2="${xr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--mar)" stroke-width="1.5"/>`;
      s += `<path d="M${xr - 30},${Y(0) - 10}l8,0l-4,7z" fill="var(--mar)"/>`;
      s += `<line x1="${pb[0]}" x2="${xr}" y1="${pb[1]}" y2="${pb[1]}" stroke="var(--ink2)" stroke-width="2"/>`;
      // pared (plano de la compuerta) y eje y
      const pa = pt(y1);
      s += `<line x1="${X(0)}" y1="${Y(0)}" x2="${pa[0]}" y2="${pa[1]}" stroke="var(--ink2)" stroke-width="3"/>`;
      // prisma de presión y flechas
      const n = W < 520 ? 7 : 10;
      const tail = s0 => { const p = pt(s0), l = ell(s0) * k; return [p[0] + l * nw[0], p[1] + l * nw[1]]; };
      const t1 = tail(y1), t2 = tail(y2);
      s += `<path d="M${pa[0]},${pa[1]}L${t1[0]},${t1[1]}L${t2[0]},${t2[1]}L${pb[0]},${pb[1]}Z" fill="var(--mar)" opacity=".12" stroke="var(--mar)" stroke-width="1"/>`;
      for (let i = 0; i <= n; i++) {
        const si = y1 + (y2 - y1) * i / n, p = pt(si), t = tail(si);
        if (Math.hypot(t[0] - p[0], t[1] - p[1]) > 9) s += flecha(t[0], t[1], p[0], p[1], 'var(--mar)', 1.4, 6);
      }
      // compuerta
      s += `<line x1="${pa[0]}" y1="${pa[1]}" x2="${pb[0]}" y2="${pb[1]}" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>`;
      // resultante en el centro de presión
      const pp = pt(c.yP), pc = pt(c.yC), lr = Math.max(40, 0.9 * ell(c.yP) * k + 26);
      const fxTail = pp[0] + lr * nw[0], fyTail = pp[1] + lr * nw[1];
      s += flecha(fxTail, fyTail, pp[0], pp[1], 'var(--acento)', 3.5, 12);
      const frNearRight = fxTail > W - 36;
      const frx = Math.max(12, Math.min(W - 12, fxTail + (frNearRight ? -6 : 6)));
      const fry = Math.max(18, Math.min(H - 12, fyTail - 6));
      s += txt(frx, fry, 'F<tspan baseline-shift="sub" font-size="10">R</tspan>', frNearRight ? 'end' : 'start', ' font-weight="700" style="fill:var(--acento)"');
      s += `<circle cx="${pc[0]}" cy="${pc[1]}" r="4.5" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/><circle cx="${pp[0]}" cy="${pp[1]}" r="4.5" fill="var(--acento)"/>`;
      const dn = [-nw[0], -nw[1]], off = 16;
      const sepPx = Math.hypot(pp[0] - pc[0], pp[1] - pc[1]), du = sepPx < 16 ? 16 - sepPx : 0;
      s += txt(pc[0] + off * dn[0] - (du / 2) * cs, pc[1] + off * dn[1] + 4 - (du / 2) * sn, 'C', 'end', ' font-weight="700"');
      s += txt(pp[0] + off * dn[0] + (du / 2) * cs, pp[1] + off * dn[1] + 4 + (du / 2) * sn, 'P', 'end', ' font-weight="700" style="fill:var(--acento)"');
      // ángulo
      if (v.th < 88) s += `<path d="M${X(0) - 34},${Y(0)}A34,34 0 0 0 ${X(0) - 34 * cs},${Y(0) - 34 * sn}" fill="none" stroke="var(--ink2)"/>` + `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(0) - 60 * cs}" y2="${Y(0) - 60 * sn}" stroke="var(--ink2)" stroke-dasharray="3 3"/>` + txt(X(0) - 40, Y(0) - 8, 'θ', 'end');
      s += txt(X(0) + 6, Y(0) - 8, 'O', 'start');
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const c = calc();
      q('#c03-fr').textContent = G.fmt(c.F / 1000, 1) + ' kN';
      q('#c03-yc').textContent = G.fmt(c.yC, 3) + ' m';
      q('#c03-yp').textContent = G.fmt(c.yP, 3) + ' m';
      q('#c03-dy').textContent = G.fmt((c.yP - c.yC) * 100, 1) + ' cm';
      draw();
    });
  }

  /* ---------- 3. Flotación y estabilidad de un pontón rectangular ---------- */
  {
    const box = q('#c03-flot'), el = box.querySelector('.fig'), Hb = 1;
    let v = {};
    const recorta = (poly, e, c) => {   // conserva e·p <= c
      const out = [], f = p => e[0] * p[0] + e[1] * p[1] - c;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
        if (fa <= 0) out.push(a);
        if (fa * fb < 0) { const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
      }
      return out;
    };
    const areaC = poly => {
      let A = 0, cx = 0, cy = 0;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], cr = a[0] * b[1] - b[0] * a[1];
        A += cr; cx += (a[0] + b[0]) * cr; cy += (a[1] + b[1]) * cr;
      }
      return A ? [A / 2, cx / (3 * A), cy / (3 * A)] : [0, 0, 0];
    };
    const escora = (phi, B, d, zg) => {
      const rect = [[-B / 2, 0], [B / 2, 0], [B / 2, Hb], [-B / 2, Hb]];
      const e = [-Math.sin(phi), Math.cos(phi)], h = [Math.cos(phi), Math.sin(phi)];
      const pr = rect.map(p => e[0] * p[0] + e[1] * p[1]), A0 = B * d;
      const c = G.raiz(cc => areaC(recorta(rect, e, cc))[0] - A0, Math.min(...pr), Math.max(...pr), 1e-9);
      const sub = recorta(rect, e, c), [, bx, by] = areaC(sub);
      return { rect, sub, e, h, c, bx, by, gz: bx * h[0] + (by - zg) * h[1] };
    };
    let curva = [], curvaKey = '';
    const draw = G.fig(el, ({ W, H, svg }) => {
      const B = v.B, d = v.s * Hb, zg = v.zg, phi = v.phi * Math.PI / 180, BM = B * B / (12 * d), GM = d / 2 + BM - zg;
      const r = escora(phi, B, d, zg), lado = W >= 560;
      const p1 = lado ? { x: 0, y: 0, w: W * 0.54, h: H } : { x: 0, y: 0, w: W, h: H * 0.56 };
      const p2 = lado ? { x: W * 0.54, y: 0, w: W * 0.46, h: H } : { x: 0, y: H * 0.56, w: W, h: H * 0.44 };
      // panel 1: cuerpo en coordenadas del mundo (X horizontal, Z hacia arriba, Z=0 superficie)
      const wp = p => [r.h[0] * p[0] + r.h[1] * p[1], r.e[0] * p[0] + r.e[1] * p[1] - r.c];
      const cs = r.rect.map(wp), zM = d / 2 + BM;
      const Xs = cs.map(p => p[0]), Zs = cs.map(p => p[1]);
      const ext = Math.max(Math.max(...Xs.map(Math.abs)) + 0.25, 0.9);
      const zlo = Math.min(...Zs) - 0.2, zhi = Math.max(...Zs, wp([0, zg])[1]) + 0.45;
      const k = Math.min((p1.w - 20) / (2 * ext), (p1.h - 20) / (zhi - zlo));
      const cx = p1.x + p1.w / 2, cy = p1.y + 10 + (p1.h - 20 - k * (zhi - zlo)) / 2 + k * zhi;
      const S = p => { const w = wp(p); return [cx + k * w[0], cy - k * w[1]]; };
      const pol = ps => ps.map((p, i) => (i ? 'L' : 'M') + S(p).map(t => t.toFixed(1)).join(',')).join('') + 'Z';
      let s = `<rect x="${p1.x}" y="${cy}" width="${p1.w}" height="${Math.max(0, p1.y + p1.h - cy)}" fill="var(--agua)" opacity=".22"/>`;
      s += `<line x1="${p1.x}" x2="${p1.x + p1.w}" y1="${cy}" y2="${cy}" stroke="var(--mar)" stroke-width="1.5"/>`;
      s += `<path d="${pol(r.rect)}" fill="var(--bg2)" stroke="var(--ink)" stroke-width="2"/>`;
      s += `<path d="${pol(r.sub)}" fill="var(--mar)" opacity=".28"/>`;
      // eje de simetría hasta M
      const pM = S([0, zM]), pBase = S([0, 0]), visM = pM[1] > p1.y + 12 && pM[1] < p1.y + p1.h - 8;
      const topEje = visM ? pM : S([0, Math.min(zM, Hb + 0.4)]);
      s += `<line x1="${pBase[0]}" y1="${pBase[1]}" x2="${topEje[0]}" y2="${topEje[1]}" stroke="var(--ink2)" stroke-dasharray="4 3"/>`;
      const pG = S([0, zg]), pB = S([r.bx, r.by]);
      // vertical del empuje por B'
      const yTop = Math.max(p1.y + 6, Math.min(pM[1], pG[1]) - 30);
      s += `<line x1="${pB[0]}" x2="${pB[0]}" y1="${pB[1]}" y2="${yTop}" stroke="var(--mar)" stroke-dasharray="2 3"/>`;
      s += flecha(pB[0], pB[1] + 2, pB[0], pB[1] - 36, 'var(--mar)', 2.5, 9);
      s += flecha(pG[0], pG[1], pG[0], pG[1] + 36, 'var(--ink)', 2.5, 9);
      s += `<circle cx="${pG[0]}" cy="${pG[1]}" r="5" fill="var(--ink)"/><circle cx="${pB[0]}" cy="${pB[1]}" r="5" fill="var(--mar)"/>`;
      s += txt(pG[0] - 9, pG[1] + 4, 'G', 'end', ' font-weight="700"');
      s += txt(pB[0] + 9, pB[1] + 16, "B′", 'start', ' font-weight="700" style="fill:var(--mar)"');
      if (visM) s += `<circle cx="${pM[0]}" cy="${pM[1]}" r="5" fill="var(--acento)"/>` + txt(pM[0] + 9, pM[1] + 4, 'M', 'start', ' font-weight="700" style="fill:var(--acento)"');
      else if (pM[1] <= p1.y + 12) s += txt(topEje[0] + 8, p1.y + 18, 'M ↑ (más arriba)', 'start', ' style="fill:var(--acento)"');
      // panel 2: curva GZ(φ)
      const m = { l: p2.x + 52, r: 14, t: p2.y + 26, b: 44 };
      const ymax = Math.max(0.05, ...curva.map(p => p[1])) * 1.15, ymin = Math.min(0, ...curva.map(p => p[1])) * 1.15 - 0.01;
      const x = G.lin(0, 90, m.l, W - m.r), y = G.lin(ymax, ymin, m.t, p2.y + p2.h - m.b);
      const mm = { l: m.l, r: m.r, t: m.t, b: m.b };
      s += G.ejes({ W, H: p2.y + p2.h, x, y, m: mm, xl: 'escora φ (°)', yl: 'GZ (m)', nx: 4, ny: 4 });
      if (ymin < 0) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" stroke="var(--ink2)"/>`;
      const tang = [];
      for (let a = 0; a <= 90; a += 1) { const val = GM * a * Math.PI / 180; if (val > ymax || val < ymin) break; tang.push([a, val]); }
      if (tang.length > 1) s += `<path d="${G.path(tang, x, y)}" fill="none" stroke="var(--ink2)" stroke-dasharray="5 4" stroke-width="1.5"/>`;
      s += `<path d="${G.path(curva, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      s += `<circle cx="${x(v.phi)}" cy="${y(r.gz)}" r="5.5" fill="var(--acento)"/>`;
      svg.innerHTML = s;
      return r;
    });
    G.on(box, nv => {
      v = nv;
      const d = v.s * Hb, BM = v.B * v.B / (12 * d), GM = d / 2 + BM - v.zg;
      const key = `${v.B}|${v.s}|${v.zg}`;
      if (key !== curvaKey) {
        curvaKey = key;
        curva = [];
        for (let a = 0; a <= 90; a += 2) curva.push([a, escora(a * Math.PI / 180, v.B, d, v.zg).gz]);
      }
      const gz = escora(v.phi * Math.PI / 180, v.B, d, v.zg).gz;
      q('#c03-d').textContent = G.fmt(d, 2) + ' m';
      q('#c03-gm').textContent = G.fmt(GM, 3) + ' m';
      q('#c03-gz').textContent = G.fmt(gz, 3) + ' m';
      const est = q('#c03-est');
      est.textContent = GM <= 0 ? 'Inestable' : gz >= 0 || v.phi === 0 ? 'Estable' : 'Vuelca aquí';
      est.className = GM > 0 && (gz >= 0 || v.phi === 0) ? 'ok' : 'mal';
      draw();
    });
  }

  /* ---------- 4. Rotación de cuerpo rígido ---------- */
  {
    const box = q('#c03-rot'), el = box.querySelector('.fig'), Hc = 0.5;
    let v = {};
    const sup = () => {
      const R = v.R / 100, h0 = v.h0 / 100, w = v.n * 2 * Math.PI / 60, dzM = w * w * R * R / (2 * g);
      let r0 = 0, zs;
      if (h0 - dzM / 2 >= 0) zs = r => h0 - dzM / 2 + w * w * r * r / (2 * g);
      else { r0 = Math.sqrt(R * R - 2 * R * Math.sqrt(g * h0) / w); zs = r => Math.max(0, w * w * (r * r - r0 * r0) / (2 * g)); }
      const derrame = zs(R) > Hc + 1e-9;
      if (derrame) {
        if (Hc >= dzM) { r0 = 0; zs = r => Hc - dzM + w * w * r * r / (2 * g); }
        else { r0 = Math.sqrt(Math.max(0, R * R - 2 * g * Hc / (w * w))); zs = r => Math.max(0, w * w * (r * r - r0 * r0) / (2 * g)); }
      }
      return { R, h0, w, r0, zs, derrame };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const { R, h0, r0, zs, derrame } = sup();
      const m = { l: 34, r: 34, t: 30, b: 26 }, xw = 0.27, zw = Hc + 0.03;
      const k = Math.min((W - m.l - m.r) / (2 * xw), (H - m.t - m.b) / zw);
      const cx = W / 2, by = m.t + (H - m.t - m.b + k * zw) / 2;
      const X = r => cx + k * r, Z = z => by - k * z;
      const N = 80, rr = i => -R + 2 * R * i / N;
      let s = '';
      // líquido
      let d = `M${X(-R)},${Z(0)}L${X(R)},${Z(0)}`;
      for (let i = N; i >= 0; i--) d += `L${X(rr(i)).toFixed(1)},${Z(zs(Math.abs(rr(i)))).toFixed(1)}`;
      s += `<path d="${d}Z" fill="var(--agua)" opacity=".35"/>`;
      // isobaras cada 0.5 kPa
      const dz = 500 / (rw * g);
      for (let j = 1; j < 40; j++) {
        let p = '', pen = false;
        for (let i = 0; i <= N; i++) {
          const r = Math.abs(rr(i)), z = zs(r) - j * dz;
          if (r >= r0 && z > 0.002) { p += (pen ? 'L' : 'M') + X(rr(i)).toFixed(1) + ',' + Z(z).toFixed(1); pen = true; } else pen = false;
        }
        if (!p) break;
        s += `<path d="${p}" fill="none" stroke="var(--mar)" stroke-width="1" stroke-dasharray="3 3" opacity=".8"/>`;
      }
      // superficie libre
      let ps = '';
      for (let i = 0; i <= N; i++) ps += (i ? 'L' : 'M') + X(rr(i)).toFixed(1) + ',' + Z(zs(Math.abs(rr(i)))).toFixed(1);
      s += `<path d="${ps}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      // nivel inicial
      s += `<line x1="${X(-R)}" x2="${X(R)}" y1="${Z(h0)}" y2="${Z(h0)}" stroke="var(--acento)" stroke-dasharray="6 4" stroke-width="1.5"/>`;
      s += txt(X(-R) - 6, Z(h0) + 4, 'h₀', 'end', ' style="fill:var(--acento)"');
      // recipiente y eje
      s += `<path d="M${X(-R)},${Z(Hc)}V${Z(0)}H${X(R)}V${Z(Hc)}" fill="none" stroke="var(--ink)" stroke-width="3"/>`;
      s += `<line x1="${cx}" x2="${cx}" y1="${Z(Hc) - 18}" y2="${Z(0) + 14}" stroke="var(--ink2)" stroke-dasharray="8 4"/>`;
      s += `<path d="M${cx - 16},${Z(Hc) - 12}A16,6 0 1 0 ${cx + 16},${Z(Hc) - 12}" fill="none" stroke="var(--acento)" stroke-width="2"/><path d="M${cx + 16},${Z(Hc) - 12}l-7,-3l2,6z" fill="var(--acento)"/>`;
      s += txt(cx + 22, Z(Hc) - 14, 'ω', 'start');
      if (derrame) s += txt(cx, Z(Hc) - 34 > 12 ? Z(Hc) - 34 : 14, 'se derrama', 'middle', ' font-weight="700" style="fill:var(--acento)"');
      if (r0 > 0) s += txt(cx, Z(0) + 18, 'fondo seco r < ' + G.fmt(r0 * 100, 1) + ' cm', 'middle');
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const { R, w, zs, derrame } = sup();
      q('#c03-w').textContent = G.fmt(w, 2) + ' rad/s';
      q('#c03-zc').textContent = G.fmt(zs(0) * 100, 1) + ' cm';
      q('#c03-zp').textContent = G.fmt(zs(R) * 100, 1) + ' cm' + (derrame ? ' (derramó)' : '');
      q('#c03-pp').textContent = G.fmt(rw * g * zs(0) / 1000, 2) + ' / ' + G.fmt(rw * g * zs(R) / 1000, 2) + ' kPa';
      draw();
    });
  }
});
