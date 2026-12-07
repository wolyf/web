G.registrar(13, root => {
  const g = 9.81, $ = s => root.querySelector(s);
  const sub = (a, b) => `${a}<tspan baseline-shift="sub" font-size="10">${b}</tspan>`;
  const T = (x, y, s, a = 'start', c = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}"${c ? ` style="fill:${c}"` : ''}>${s}</text>`;
  const L = (x1, y1, x2, y2, c, w = 1.5, d = '') => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
  const dot = (x, y, c, r = 5, hueco) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${hueco ? 'var(--bg)' : c}" stroke="${c}" stroke-width="2.5"/>`;
  const flecha = (x, y1, y2, c) => { const s = y2 > y1 ? 1 : -1; return L(x, y1, x, y2, c, 1.5) + `<path d="M${x - 4},${y1 + s * 7}L${x},${y1}L${x + 4},${y1 + s * 7}M${x - 4},${y2 - s * 7}L${x},${y2}L${x + 4},${y2 - s * 7}" fill="none" stroke="${c}" stroke-width="1.5"/>`; };

  /* ---------- 1. energía específica ---------- */
  {
    const box = $('#c13-energia'), el = box.querySelector('.fig');
    let v = { q: 2, y: 0.4 }, r = {};
    const Es = (y, q) => y + q * q / (2 * g * y * y);
    const calc = () => {
      const { q, y } = v, yc = Math.cbrt(q * q / g), E = Es(y, q);
      let y2 = y;
      if (Math.abs(y - yc) > 1e-4) y2 = y > yc ? G.raiz(z => Es(z, q) - E, 1e-4, yc) : G.raiz(z => Es(z, q) - E, yc, E + 1);
      r = { q, y, yc, E, y2, F1: q / (y * Math.sqrt(g * y)), F2: q / (y2 * Math.sqrt(g * y2)) };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const { q, y, yc, E, y2 } = r, chico = W < 520, m = { l: 48, r: 14, t: 26, b: 36 };
      const D = 1.12 * Math.max(E, 2.2 * yc), x = G.lin(0, D, m.l, W - m.r), yy = G.lin(0, D, H - m.b, m.t);
      const y0 = q / Math.sqrt(2 * g * D), pts = [];
      for (let i = 0; i <= 240; i++) { const z = y0 * (D / y0) ** (i / 240); pts.push([Es(z, q), z]); }
      let s = G.ejes({ W, H, x, y: yy, m, xl: chico ? 'Es (m)' : 'energía específica Es (m)', yl: 'profundidad y (m)' });
      s += `<rect x="${m.l}" y="${yy(yc)}" width="${W - m.l - m.r}" height="${yy(0) - yy(yc)}" fill="var(--acento)" opacity=".07"/>`;
      s += L(x(0), yy(0), x(D), yy(D), 'var(--ink2)', 1, '4 4');
      s += L(m.l, yy(yc), W - m.r, yy(yc), 'var(--acento)', 1.2, '6 4');
      s += `<path d="${G.path(pts, x, yy)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      s += L(x(E), yy(Math.max(y, y2)), x(E), yy(Math.min(y, y2)), 'var(--acento)', 1.5, '3 3');
      s += T(m.l + 6, yy(yc) - 7, sub('y', 'c') + ' = ' + G.fmt(yc, 2) + ' m', 'start', 'var(--acento)');
      s += T(W - m.r - 6, yy(yc) - 7, chico ? 'Fr &lt; 1' : 'subcrítico, Fr &lt; 1', 'end');
      s += T(W - m.r - 6, yy(yc) + 17, chico ? 'Fr &gt; 1' : 'supercrítico, Fr &gt; 1', 'end');
      s += dot(x(1.5 * yc), yy(yc), 'var(--ok)', 4);
      s += dot(x(E), yy(y2), 'var(--acento)', 5, 1) + dot(x(E), yy(y), 'var(--mar)', 6);
      const ax = x(E) + 10 + 80 > W - m.r ? 'end' : 'start', dx = ax === 'end' ? -10 : 10;
      if (Math.abs(yy(y) - yy(y2)) > 16) { s += T(x(E) + dx, yy(y) + 4, sub('y', '1'), ax) + T(x(E) + dx, yy(y2) + 4, sub('y', '2'), ax); }
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; calc();
      $('#c13-e-fr').textContent = G.fmt(r.F1, 2); $('#c13-e-es').textContent = G.fmt(r.E, 3) + ' m';
      $('#c13-e-yc').textContent = G.fmt(r.yc, 3) + ' m'; $('#c13-e-y2').textContent = G.fmt(r.y2, 3) + ' m';
      $('#c13-e-fr2').textContent = G.fmt(r.F2, 2);
      $('#c13-e-reg').textContent = Math.abs(r.F1 - 1) < 0.02 ? 'crítico' : r.F1 < 1 ? 'subcrítico' : 'supercrítico';
      draw();
    });
  }

  /* ---------- 2. Manning en canal trapezoidal ---------- */
  {
    const box = $('#c13-manning'), el = box.querySelector('.fig');
    let r = {};
    const calc = v => {
      const t = v.th * Math.PI / 180, ct = Math.abs(v.th - 90) < 1e-6 ? 0 : 1 / Math.tan(t), sn = Math.sin(t), S = v.S / 1000, n = +v.n, b = v.b, Q = v.Q;
      const A = y => y * (b + y * ct), P = y => b + 2 * y / sn, Tw = y => b + 2 * y * ct;
      const Qm = y => A(y) * (A(y) / P(y)) ** (2 / 3) * Math.sqrt(S) / n;
      const yn = G.raiz(y => Qm(y) - Q, 1e-6, 100), yc = G.raiz(y => Q * Q * Tw(y) / (g * A(y) ** 3) - 1, 1e-6, 100);
      const V = Q / A(yn), Fr = V / Math.sqrt(g * A(yn) / Tw(yn)), Sc = (n * Q / (A(yc) * (A(yc) / P(yc)) ** (2 / 3))) ** 2;
      r = { b, ct, yn, yc, V, Fr, Sc, S };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const { b, ct, yn, yc } = r, ch = W < 520 ? 70 : 86, m = { l: ch, r: ch, t: 30, b: 34 };
      const Y = Math.max(yn, yc) * 1.35, top = b + 2 * Y * ct;
      const k = Math.min((W - m.l - m.r) / top, (H - m.t - m.b) / Y), cx = (m.l + W - m.r) / 2, by = (m.t + H - m.b + Y * k) / 2;
      const X = u => cx + u * k, Yp = z => by - z * k, half = z => b / 2 + z * ct;
      const ground = `M${X(-half(Y)) - 30},${Yp(Y)}L${X(-half(Y))},${Yp(Y)}L${X(-b / 2)},${by}L${X(b / 2)},${by}L${X(half(Y))},${Yp(Y)}L${X(half(Y)) + 30},${Yp(Y)}L${X(half(Y)) + 30},${by + 14}L${X(-half(Y)) - 30},${by + 14}Z`;
      let s = `<path d="${ground}" fill="var(--bg2)" stroke="none"/>`;
      s += `<path d="M${X(-half(yn))},${Yp(yn)}L${X(-b / 2)},${by}L${X(b / 2)},${by}L${X(half(yn))},${Yp(yn)}Z" fill="var(--agua)" opacity=".35"/>`;
      s += L(X(-half(yn)), Yp(yn), X(half(yn)), Yp(yn), 'var(--mar)', 3);
      s += `<path d="M${X(-half(Y))},${Yp(Y)}L${X(-b / 2)},${by}L${X(b / 2)},${by}L${X(half(Y))},${Yp(Y)}" fill="none" stroke="var(--ink2)" stroke-width="2"/>`;
      s += L(X(-half(yc)), Yp(yc), X(half(yc)), Yp(yc), 'var(--acento)', 1.5, '6 4');
      const xl = Math.max(54, X(-half(Y)) - 14), xr = Math.min(W - 54, X(half(Y)) + 14);
      s += flecha(xl, by, Yp(yn), 'var(--mar)') + L(xl, Yp(yn), X(-half(yn)), Yp(yn), 'var(--mar)', 1, '2 3');
      s += T(xl - 6, (by + Yp(yn)) / 2 - 2, sub('y', 'n'), 'end') + T(xl - 6, (by + Yp(yn)) / 2 + 14, G.fmt(yn, 2) + ' m', 'end');
      s += L(X(half(yc)), Yp(yc), xr, Yp(yc), 'var(--acento)', 1, '2 3');
      s += T(xr + 4, Yp(yc) - 2, sub('y', 'c'), 'start', 'var(--acento)') + T(xr + 4, Yp(yc) + 14, G.fmt(yc, 2) + ' m', 'start', 'var(--acento)');
      s += T(cx, by + 24, 'b = ' + G.fmt(b, 1) + ' m', 'middle');
      svg.innerHTML = s;
    });
    G.on(box, v => {
      calc(v);
      $('#c13-m-yn').textContent = G.fmt(r.yn, 3) + ' m'; $('#c13-m-yc').textContent = G.fmt(r.yc, 3) + ' m';
      $('#c13-m-v').textContent = G.fmt(r.V, 2) + ' m/s'; $('#c13-m-fr').textContent = G.fmt(r.Fr, 2);
      $('#c13-m-sc').textContent = G.fmt(r.Sc * 1000, 2) + ' ‰';
      $('#c13-m-cl').textContent = Math.abs(r.yn / r.yc - 1) < 0.01 ? 'crítica' : r.yn > r.yc ? 'suave (M)' : 'empinada (S)';
      draw();
    });
  }

  /* ---------- 3. flujo gradualmente variado ---------- */
  {
    const box = $('#c13-gvf'), el = box.querySelector('.fig');
    let r = {};
    const calc = v => {
      const q = v.q, S = v.S / 1000, n = v.n, y0 = v.y0;
      const yc = Math.cbrt(q * q / g), yn = (n * q / Math.sqrt(S)) ** 0.6;
      const lo = Math.min(yn, yc), hi = Math.max(yn, yc), zona = y0 > hi ? 1 : y0 > lo ? 2 : 3;
      const yb = zona === 1 ? hi : zona === 3 ? lo : yn, aCrit = yb === yc && yb !== yn;
      const letra = Math.abs(yn / yc - 1) < 0.01 ? 'C' : yn > yc ? 'M' : 'S';
      const dxdy = y => (1 - q * q / (g * y ** 3)) / (S - n * n * q * q / y ** (10 / 3));
      const pts = [[0, y0]], tol = (aCrit ? 0.03 : 0.01) * yb;
      let uniforme = Math.abs(y0 - yb) <= tol;
      if (!uniforme) {
        const sg = Math.sign(y0 - yb), u0 = Math.log(Math.abs(y0 - yb)), u1 = Math.log(tol), N = 240, h = (u1 - u0) / N;
        const f = (u, X) => { const y = yb + sg * Math.exp(u); return [dxdy(y) * sg * Math.exp(u)]; };
        let X = [0];
        for (let i = 0; i < N; i++) { const u = u0 + i * h; X = G.rk4(f, u, X, h); pts.push([X[0], yb + sg * Math.exp(u + h)]); }
      }
      const xe = pts[pts.length - 1][0];
      r = { q, yc, yn, y0, pts, xe, zona, letra, aCrit, uniforme, sub: y0 > yc };
    };
    const nombres = { M1: 'remanso', M2: 'caída', M3: 'bajo compuerta', S1: 'tras salto', S2: 'aceleración', S3: 'hacia normal' };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const { yc, yn, y0, pts, xe, aCrit, uniforme } = r, chico = W < 520, m = { l: 48, r: 18, t: 30, b: 42 };
      let x0 = Math.min(0, xe), x1 = Math.max(0, xe);
      if (uniforme || x1 - x0 < 1e-6) { x0 = r.sub ? -100 : 0; x1 = x0 + 100; }
      const x = G.lin(x0, x1, m.l, W - m.r), ymax = Math.max(y0, yn, yc) * 1.25, yy = G.lin(0, ymax, H - m.b, m.t);
      const P = uniforme ? [[x0, y0], [x1, y0]] : pts;
      let s = G.ejes({ W, H, x, y: yy, m, xl: chico ? 'x (m)' : 'distancia x (m), 0 en el control', yl: 'profundidad y (m)' });
      s += `<path d="${G.path(P, x, yy)}L${x(P[P.length - 1][0]).toFixed(1)},${yy(0)}L${x(P[0][0]).toFixed(1)},${yy(0)}Z" fill="var(--agua)" opacity=".3"/>`;
      s += L(m.l, yy(yn), W - m.r, yy(yn), 'var(--ok)', 1.5, '6 4') + L(m.l, yy(yc), W - m.r, yy(yc), 'var(--acento)', 1.5, '6 4');
      s += `<path d="${G.path(P, x, yy)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      const cerca = Math.abs(yy(yn) - yy(yc)) < 18, xt = r.sub ? m.l + 6 : W - m.r - 6, at = r.sub ? 'start' : 'end';
      s += T(xt, yy(yn) + (cerca && yn < yc ? 16 : -6), sub('y', 'n'), at, 'var(--ok)');
      s += T(xt + (r.sub ? 24 : -24), yy(yc) + (cerca && yc < yn ? 16 : -6), sub('y', 'c'), at, 'var(--acento)');
      const xc = x(0);
      s += `<rect x="${(xc - (r.sub ? 0 : 5)).toFixed(1)}" y="${yy(y0 * 1.12)}" width="5" height="${(yy(0) - yy(y0 * 1.12)).toFixed(1)}" fill="var(--ink)"/>`;
      s += T(W - m.r, m.t - 8, 'flujo →', 'end', 'var(--acento)');
      if (aCrit && !uniforme) { const xp = x(xe), ya = yy(pts[pts.length - 1][1]) - 10; s += T(xp + (r.sub ? 8 : -8), ya, chico ? 'salto' : 'salto hidráulico', r.sub ? 'start' : 'end', 'var(--acento)'); }
      svg.innerHTML = s;
    });
    G.on(box, v => {
      calc(v);
      const id = r.letra + r.zona;
      $('#c13-g-tipo').textContent = r.uniforme ? 'uniforme' : r.letra === 'C' ? 'C' + r.zona : id + (nombres[id] ? ' (' + nombres[id] + ')' : '');
      $('#c13-g-yn').textContent = G.fmt(r.yn, 3) + ' m'; $('#c13-g-yc').textContent = G.fmt(r.yc, 3) + ' m';
      $('#c13-g-ctl').textContent = r.sub ? 'aguas abajo' : 'aguas arriba';
      $('#c13-g-L').textContent = r.uniforme ? '0 m' : G.fmt(Math.abs(r.xe), 0) + ' m';
      draw();
    });
  }

  /* ---------- 4. salto hidráulico ---------- */
  {
    const box = $('#c13-salto'), el = box.querySelector('.fig');
    let r = {};
    const tipos = [[1.7, 'ondular'], [2.5, 'débil'], [4.5, 'oscilante'], [9, 'estable'], [1e9, 'fuerte']];
    const calc = v => {
      const { y1, V1 } = v, F = V1 / Math.sqrt(g * y1), hay = F > 1;
      const y2 = hay ? y1 * 0.5 * (-1 + Math.sqrt(1 + 8 * F * F)) : y1, V2 = V1 * y1 / y2;
      const E1 = y1 + V1 * V1 / (2 * g), E2 = y2 + V2 * V2 / (2 * g), hL = E1 - E2;
      r = { y1, V1, F, hay, y2, V2, E1, E2, hL, ra: hL / E1, P: 1000 * g * V1 * y1 * hL / 1000, tipo: hay ? tipos.find(t => F <= t[0])[1] : 'imposible' };
    };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const { y1, y2, E1, E2, hay, V1, V2 } = r, chico = W < 520, m = { l: 14, r: 14, t: 30, b: 16 };
      const Lj = 6 * y2, x = G.lin(-0.55 * Lj, 1.55 * Lj, m.l, W - m.r), yy = G.lin(0, E1 * 1.2, H - m.b, m.t);
      const sup = u => { if (!hay || u <= 0) return y1; if (u >= Lj) return y2; const xi = u / Lj, s = 0.5 * (1 - Math.cos(Math.PI * Math.min(1, xi / 0.7))); return y1 + (y2 - y1) * s + 0.07 * (y2 - y1) * Math.sin(xi * 26) * (1 - xi) * Math.min(1, xi * 4); };
      const pts = []; for (let i = 0; i <= 300; i++) { const u = -0.55 * Lj + 2.1 * Lj * i / 300; pts.push([u, sup(u)]); }
      let s = `<path d="${G.path(pts, x, yy)}L${W - m.r},${yy(0)}L${m.l},${yy(0)}Z" fill="var(--agua)" opacity=".35"/>`;
      s += `<path d="${G.path(pts, x, yy)}" fill="none" stroke="var(--mar)" stroke-width="2.5"/>`;
      s += `<rect x="${m.l}" y="${yy(0)}" width="${W - m.l - m.r}" height="${m.b - 4}" fill="var(--bg2)"/>` + L(m.l, yy(0), W - m.r, yy(0), 'var(--ink2)', 2);
      s += `<path d="${G.path([[-0.55 * Lj, E1], [0, E1], [hay ? Lj : 0, E2], [1.55 * Lj, E2]], x, yy)}" fill="none" stroke="var(--acento)" stroke-width="2" stroke-dasharray="7 5"/>`;
      s += T(x(-0.55 * Lj) + 4, yy(E1) - 8, chico ? 'energía' : 'línea de energía', 'start', 'var(--acento)');
      const xa = x(-0.3 * Lj), xb = x(1.3 * Lj);
      if (yy(0) - yy(y1) > 18) s += flecha(xa, yy(0), yy(y1), 'var(--ink)');
      s += T(xa + 8, yy(y1) - 6, sub('y', '1') + ' ' + G.fmt(y1, 2) + ' m');
      s += T(x(-0.3 * Lj) + 8, yy(y1) - 24, sub('V', '1') + ' ' + G.fmt(V1, 1) + ' m/s →', 'start', 'var(--mar)');
      if (!hay) { s += T(W / 2, yy(E1 * 0.6), 'Fr₁ ≤ 1: no hay salto posible', 'middle', 'var(--acento)'); svg.innerHTML = s; return; }
      s += flecha(xb, yy(0), yy(y2), 'var(--ink)') + T(xb - 8, yy(y2 / 2) + 4, sub('y', '2') + ' ' + G.fmt(y2, 2) + ' m', 'end', 'var(--ink)');
      if (yy(0) - yy(y2) > 40) s += T(xb - 8, yy(0) - 10, sub('V', '2') + ' ' + G.fmt(V2, 2) + ' m/s →', 'end', 'var(--ink)');
      const xh = x(0.12 * Lj);
      s += L(x(0), yy(E2), xh + 30, yy(E2), 'var(--ink2)', 1, '2 3');
      if (yy(E2) - yy(E1) > 18) s += flecha(xh, yy(E1), yy(E2), 'var(--acento)');
      s += T(xh + 8, (yy(E1) + yy(E2)) / 2 + 4, sub('h', 'L') + ' = ' + G.fmt(r.hL, 2) + ' m', 'start', 'var(--acento)');
      svg.innerHTML = s;
    });
    G.on(box, v => {
      calc(v);
      $('#c13-s-fr').textContent = G.fmt(r.F, 2); $('#c13-s-y2').textContent = G.fmt(r.y2, 3) + ' m';
      $('#c13-s-v2').textContent = G.fmt(r.V2, 2) + ' m/s'; $('#c13-s-hl').textContent = G.fmt(r.hL, 3) + ' m';
      $('#c13-s-ra').textContent = G.fmt(100 * r.ra, 1) + ' %'; $('#c13-s-p').textContent = G.fmt(r.P, 1) + ' kW/m';
      $('#c13-s-tipo').textContent = r.tipo;
      draw();
    });
  }
});
