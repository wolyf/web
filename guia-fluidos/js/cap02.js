G.registrar(2, root => {
  const $ = s => root.querySelector(s);
  const sup = e => String(e).replace(/-/g, '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  const p10 = e => (e === 0 ? '1' : e === 1 ? '10' : '10' + sup(e));

  /* ---------- 1. Couette: perfil lineal y curvas de flujo tau(gamma) ---------- */
  {
    const box = $('#c02-couette'), el = box.querySelector('.fig'), svgEl = el.querySelector('svg');
    // K (Pa·s^n), n, tau_y (Pa)
    const F = [
      { nm: 'agua', K: 1.0e-3, n: 1, ty: 0 },
      { nm: 'aceite SAE 30', K: 0.29, n: 1, ty: 0 },
      { nm: 'glicerina', K: 1.52, n: 1, ty: 0 },
      { nm: 'pseudoplástico', K: 2, n: 0.4, ty: 0 },
      { nm: 'dilatante', K: 0.05, n: 1.6, ty: 0 },
      { nm: 'Bingham', K: 0.5, n: 1, ty: 20 }
    ];
    const tau = (f, g) => f.ty + f.K * g ** f.n;
    let v = { f: 1, V: 1, l: 2 }, fase = 600, trzs = [], trPx0 = 18, trSpan = 100;
    const draw = G.fig(el, ({ W, H, svg }) => {
      const f = F[v.f], gam = v.V / (v.l / 1000), t0 = tau(f, gam), ancho = W >= 560, chico = W < 520;
      // panel esquemático
      const sw = ancho ? Math.round(W * 0.3) : W, sh = ancho ? H : Math.round(H * 0.34);
      const px0 = 14, px1 = sw - (ancho ? 18 : 14), pt = 34, pb = sh - 30;
      const yb = pb, yt = pt + 10, lenMax = Math.min(px1 - px0 - 40, ancho ? 150 : 170);
      trPx0 = px0 + 4; trSpan = Math.max(10, px1 - px0 - 8);
      let s = `<rect x="${px0}" y="${yt}" width="${px1 - px0}" height="${yb - yt}" fill="var(--agua)" opacity=".14"/>`;
      s += `<rect x="${px0}" y="${yt - 8}" width="${px1 - px0}" height="8" fill="var(--ink2)"/><rect x="${px0}" y="${yb}" width="${px1 - px0}" height="8" fill="var(--ink2)" opacity=".55"/>`;
      const x0 = px0 + 12, N = 7;
      s += `<line x1="${x0}" x2="${x0}" y1="${yt}" y2="${yb}" stroke="var(--ink2)"/>`;
      for (let i = 1; i <= N; i++) {
        const yy = yb - (yb - yt) * i / N, L = lenMax * i / N;
        s += `<line x1="${x0}" x2="${x0 + L - 5}" y1="${yy}" y2="${yy}" stroke="var(--mar)" stroke-width="2"/><path d="M${x0 + L},${yy}l-7,-4v8z" fill="var(--mar)"/>`;
      }
      s += `<line x1="${x0}" y1="${yb}" x2="${x0 + lenMax}" y2="${yt}" stroke="var(--acento)" stroke-width="2.5"/>`;
      // trazadores que avanzan con u(y); sus atributos cx se actualizan directo en G.loop
      s += '<g data-trz>';
      for (let i = 1; i < 10; i++) {
        const r = i / 10, yy = yb - (yb - yt) * r;
        const xx = trPx0 + (((fase * r) % trSpan) + trSpan) % trSpan;
        s += `<circle cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" r="2.6" fill="var(--ink)" opacity=".55"/>`;
      }
      s += '</g>';
      s += `<path d="M${px1 - 64},${yt - 18}h48" stroke="var(--acento)" stroke-width="2.5"/><path d="M${px1 - 10},${yt - 18}l-9,-5v10z" fill="var(--acento)"/><text x="${px1 - 70}" y="${yt - 13}" text-anchor="end">V = ${G.fmt(v.V, 2)} m/s</text>`;
      s += `<text x="${px0}" y="${yb + 24}">fija · ℓ = ${G.fmt(v.l, 1)} mm</text>`;
      // panel de curvas log-log
      const m = { l: ancho ? sw + 58 : 54, r: 24, t: ancho ? 30 : sh + 34, b: 38 };
      const x = G.log(1, 1e4, m.l, W - m.r), y = G.log(1e-3, 1e6, H - m.b, m.t);
      const fx = val => p10(Math.round(Math.log10(val)));
      const fy = val => { const e = Math.round(Math.log10(val)); return chico && Math.abs(e) % 2 ? '' : p10(e); };
      s += G.ejes({ W, H, x, y, m, xl: 'du/dy (1/s)', yl: 'τ (Pa)', fx, fy });
      for (let k = 0; k < F.length; k++) {
        if (k === v.f) continue;
        const pts = []; for (let i = 0; i <= 80; i++) { const g = 10 ** (4 * i / 80); pts.push([g, tau(F[k], g)]); }
        s += `<path d="${G.path(pts.filter(p => p[1] <= 1e6), x, y)}" fill="none" stroke="var(--ink2)" stroke-width="1.3" opacity=".4"/>`;
      }
      const pts = []; for (let i = 0; i <= 120; i++) { const g = 10 ** (4 * i / 120); pts.push([g, tau(f, g)]); }
      s += `<path d="${G.path(pts.filter(p => p[1] <= 1e6), x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      if (gam >= 1 && gam <= 1e4 && t0 >= 1e-3 && t0 <= 1e6) {
        const cx = x(gam), cy = y(t0);
        s += `<line x1="${cx}" x2="${cx}" y1="${cy}" y2="${H - m.b}" stroke="var(--acento)" stroke-dasharray="4 3"/><line x1="${m.l}" x2="${cx}" y1="${cy}" y2="${cy}" stroke="var(--acento)" stroke-dasharray="4 3"/><circle cx="${cx}" cy="${cy}" r="6" fill="var(--acento)"/>`;
        const izq = cx > (m.l + W - m.r) / 2, ty = cy < m.t + 26 ? cy + 20 : cy - 12;
        s += `<text x="${cx + (izq ? -10 : 10)}" y="${ty}" text-anchor="${izq ? 'end' : 'start'}" style="fill:var(--acento);font-weight:700">${G.esc(f.nm)}</text>`;
      }
      svg.innerHTML = s;
      trzs = [...svg.querySelectorAll('[data-trz] circle')];
    });
    const out = { g: $('#c02-g'), t: $('#c02-t'), ma: $('#c02-ma'), p: $('#c02-p') };
    G.on(box, nv => {
      v = nv; const f = F[v.f], gam = v.V / (v.l / 1000), t0 = tau(f, gam);
      out.g.textContent = G.fmt(gam, 0) + ' s⁻¹';
      out.t.textContent = G.fmt(t0, t0 < 1 ? 3 : 1) + ' Pa';
      out.ma.textContent = G.fmt(t0 / gam, 4) + ' Pa·s';
      out.p.textContent = G.fmt(t0 * v.V, t0 * v.V < 1 ? 3 : 1) + ' W/m²';
      draw();
    });
    const lp = G.loop(el, dt => {
      fase += dt * Math.max(20, 55 * v.V);
      for (let i = 0; i < trzs.length; i++) {
        const r = (i + 1) / 10;
        const xx = trPx0 + (((fase * r) % trSpan) + trSpan) % trSpan;
        trzs[i].setAttribute('cx', xx.toFixed(1));
      }
    });
    const bt = box.querySelector('[data-a="play"]');
    const etq = () => { bt.textContent = lp.on ? 'Pausa' : 'Animar'; };
    bt.addEventListener('click', () => { lp.toggle(); etq(); }); etq();
    void svgEl;
  }

  /* ---------- 2. Viscosidad contra temperatura ---------- */
  {
    const box = $('#c02-mut'), el = box.querySelector('.fig');
    const muW = T => 2.414e-5 * 10 ** (247.8 / (T + 273.15 - 140));
    const muA = T => { const K = T + 273.15; return 1.458e-6 * Math.sqrt(K) / (1 + 110.4 / K); };
    const rhoW = T => 1000 - 0.0178 * Math.abs(T - 4) ** 1.7;
    const rhoA = T => 101325 / (287 * (T + 273.15));
    const nuA = T => muA(T) / rhoA(T);
    const w20 = muW(20), a20 = muA(20), n20 = nuA(20);
    let v = { T: 60 };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: 46, r: 16, t: 28, b: 38 };
      const x = G.lin(0, 150, m.l, W - m.r), y = G.lin(0, 2, H - m.b, m.t);
      let s = G.ejes({ W, H, x, y, m, xl: 'T (°C)', yl: chico ? 'μ / μ(20 °C)' : 'propiedad / valor a 20 °C', fy: q => G.fmt(q, 1) });
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(1)}" y2="${y(1)}" stroke="var(--ink2)" stroke-dasharray="2 4"/>`;
      s += `<line x1="${x(20)}" x2="${x(20)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink2)" stroke-dasharray="2 4"/>`;
      const curva = (fn, ref) => { const p = []; for (let T = 0; T <= 150; T += 2) p.push([T, fn(T) / ref]); return G.path(p, x, y); };
      s += `<path d="${curva(nuA, n20)}" fill="none" stroke="var(--acento)" stroke-width="2" stroke-dasharray="6 4"/>`;
      s += `<path d="${curva(muA, a20)}" fill="none" stroke="var(--acento)" stroke-width="3"/>`;
      s += `<path d="${curva(muW, w20)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      const tl = chico ? 115 : 126;
      s += `<text x="${x(tl)}" y="${Math.max(m.t + 14, y(nuA(tl) / n20) - 10)}" text-anchor="middle">ν aire</text>`;
      s += `<text x="${x(tl)}" y="${y(muA(tl) / a20) + 18}" text-anchor="middle">μ aire</text>`;
      s += `<text x="${x(tl)}" y="${y(muW(tl) / w20) - 10}" text-anchor="middle">μ agua</text>`;
      const cx = x(v.T);
      s += `<line x1="${cx}" x2="${cx}" y1="${m.t}" y2="${H - m.b}" stroke="var(--ink2)" stroke-width="1"/>`;
      s += `<circle cx="${cx}" cy="${y(muW(v.T) / w20)}" r="5.5" fill="var(--mar)"/><circle cx="${cx}" cy="${y(muA(v.T) / a20)}" r="5.5" fill="var(--acento)"/><circle cx="${cx}" cy="${y(nuA(v.T) / n20)}" r="4" fill="var(--bg)" stroke="var(--acento)" stroke-width="2"/>`;
      svg.innerHTML = s;
    });
    const o = { mw: $('#c02-mw'), ma: $('#c02-mair'), nw: $('#c02-nw'), na: $('#c02-nair'), r: $('#c02-rat') };
    G.on(box, nv => {
      v = nv; const T = v.T;
      o.mw.textContent = G.fmt(muW(T), 2) + ' Pa·s';
      o.ma.textContent = G.fmt(muA(T), 2) + ' Pa·s';
      o.nw.textContent = G.fmt(muW(T) / rhoW(T), 2) + ' m²/s';
      o.na.textContent = G.fmt(nuA(T), 2) + ' m²/s';
      o.r.textContent = G.fmt(muW(T) / muA(T), 1);
      draw();
    });
  }

  /* ---------- 3. Capilaridad ---------- */
  {
    const box = $('#c02-cap'), el = box.querySelector('.fig'), g = 9.81;
    const L = [
      { nm: 'agua', s: 0.073, rho: 1000, phi: 0, c: 'var(--agua)' },
      { nm: 'mercurio', s: 0.440, rho: 13600, phi: 130, c: 'var(--ink2)' },
      { nm: 'queroseno', s: 0.028, rho: 820, phi: 26, c: 'var(--agua)' }
    ];
    const hcm = (q, Rmm) => 100 * 2 * q.s * Math.cos(q.phi * Math.PI / 180) / (q.rho * g * Rmm / 1000);
    let v = { f: 0, R: 0.3 };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const q = L[v.f], h = hcm(q, v.R), chico = W < 520;
      const sw = Math.round(W * (chico ? 0.3 : 0.28));
      const m = { l: sw + 48, r: 16, t: 28, b: 38 };
      const x = G.lin(0, 5, m.l, W - m.r), y = G.lin(-6, 16, H - m.b, m.t);
      const yv = hv => Math.max(m.t, Math.min(H - m.b, y(hv)));
      // esquema: recipiente y tubo
      const bx0 = 10, bx1 = sw - 6, y0 = y(0), yB = H - m.b;
      let s = `<rect x="${bx0}" y="${y0}" width="${bx1 - bx0}" height="${yB - y0}" fill="${q.c}" opacity=".35"/>`;
      s += `<path d="M${bx0},${y0 - 30}V${yB}H${bx1}V${y0 - 30}" fill="none" stroke="var(--ink2)" stroke-width="2"/>`;
      const xc = (bx0 + bx1) / 2, hw = Math.min((bx1 - bx0) / 2 - 6, 4 + v.R * 4.5), tl = xc - hw, tr = xc + hw;
      const ytop = m.t - 6, yh = yv(h), d = Math.min(hw * 0.7, 10) * Math.sign(Math.cos(q.phi * Math.PI / 180));
      s += `<rect x="${tl}" y="${ytop}" width="${2 * hw}" height="${yB - 10 - ytop}" fill="var(--bg)"/>`;
      s += `<path d="M${tl},${yB - 10}V${yh - d}Q${xc},${yh + d} ${tr},${yh - d}V${yB - 10}Z" fill="${q.c}" opacity=".7"/>`;
      s += `<line x1="${tl}" x2="${tl}" y1="${ytop}" y2="${yB - 10}" stroke="var(--ink)" stroke-width="1.6"/><line x1="${tr}" x2="${tr}" y1="${ytop}" y2="${yB - 10}" stroke="var(--ink)" stroke-width="1.6"/>`;
      // gráfica h(R)
      s += G.ejes({ W, H, x, y, m, xl: 'R (mm)', yl: 'h (cm)', nx: chico ? 3 : 5 });
      s += `<line x1="${bx0}" x2="${W - m.r}" y1="${y0}" y2="${y0}" stroke="var(--ink2)" stroke-dasharray="3 3"/>`;
      for (let k = 0; k < L.length; k++) {
        const p = []; for (let R = 0.1; R <= 5.001; R += 0.025) p.push([R, Math.max(-6, Math.min(16, hcm(L[k], R)))]);
        s += `<path d="${G.path(p, x, y)}" fill="none" stroke="${k === v.f ? 'var(--mar)' : 'var(--ink2)'}" stroke-width="${k === v.f ? 3 : 1.3}" opacity="${k === v.f ? 1 : 0.45}"/>`;
      }
      const cx = x(v.R);
      s += `<line x1="${tr + 2}" x2="${cx}" y1="${yh}" y2="${yh}" stroke="var(--acento)" stroke-dasharray="4 3"/><circle cx="${cx}" cy="${yh}" r="6" fill="var(--acento)"/>`;
      const der = cx < (m.l + W - m.r) / 2;
      const ly = Math.max(m.t + 16, Math.min(H - m.b - 8, yh + (h >= 0 ? -10 : 20)));
      s += `<text x="${cx + (der ? 10 : -10)}" y="${ly}" text-anchor="${der ? 'start' : 'end'}">h = ${G.fmt(h, 2)} cm</text>`;
      svg.innerHTML = s;
    });
    const oh = $('#c02-h'), od = $('#c02-dp');
    G.on(box, nv => {
      v = nv; const q = L[v.f], h = hcm(q, v.R);
      oh.textContent = G.fmt(h, 2) + ' cm' + (h < 0 ? ' (desciende)' : '');
      od.textContent = G.fmt(2 * q.s / (v.R / 1000), 0) + ' Pa';
      draw();
    });
  }
});
