G.registrar(1, root => {
  const $ = s => root.querySelector(s);
  const sup = e => String(e).replace(/-/g, '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  const p10 = e => (e === 0 ? '1' : e === 1 ? '10' : '10' + sup(e));
  const largo = L => L >= 1 ? G.fmt(L, 2) + ' m' : L >= 1e-2 ? G.fmt(L * 100, 2) + ' cm' : L >= 1e-3 ? G.fmt(L * 1e3, 2) + ' mm' : L >= 1e-6 ? G.fmt(L * 1e6, 2) + ' µm' : G.fmt(L * 1e9, 1) + ' nm';
  // propiedades a 20 °C: [nu (m²/s), mu (Pa·s)]
  const FL = [[1.004e-6, 1.002e-3], [1.516e-5, 1.825e-5], [9.429e-4, 0.8374], [1.205e-3, 1.519]];

  /* ---------- 0. Elemento entre placas: rapidez de deformación ---------- */
  {
    const box = $('#c01-cz'), el = box.querySelector('.fig');
    let v = {};
    const draw = G.fig(el, ({ W, H, svg }) => {
      const mu = FL[v.f][1], l = v.l / 1000, t = v.t / 1000, V = v.V;
      const chico = W < 520, m = { l: 16, r: 16, t: 46, b: 40 };
      const yTop = m.t, yBot = H - m.b, gap = yBot - yTop, k = gap / l; // px por metro
      const x0 = m.l + (chico ? 0.1 : 0.16) * (W - m.l - m.r), sh = V * t * k;
      const xP = W - m.r - (chico ? 0.3 : 0.26) * (W - m.l - m.r), lenMax = (W - m.r - xP) * 0.85, wE = Math.min(gap * 0.6, (xP - x0) * 0.35);
      let g = `<defs><clipPath id="c01-czc"><rect x="${m.l}" y="${yTop}" width="${xP - m.l - 10}" height="${gap}"/></clipPath>
        <marker id="c01-czm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--acento)"/></marker>
        <marker id="c01-czn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--mar)"/></marker></defs>`;
      g += `<rect x="${m.l}" y="${yTop}" width="${W - m.l - m.r}" height="${gap}" fill="var(--agua)" opacity=".10"/>`;
      g += `<rect x="${m.l}" y="${yBot}" width="${W - m.l - m.r}" height="8" fill="var(--ink2)"/>`;
      g += `<rect x="${m.l}" y="${yTop - 8}" width="${W - m.l - m.r}" height="8" fill="var(--mar)"/>`;
      g += `<g clip-path="url(#c01-czc)"><rect x="${x0}" y="${yTop}" width="${wE}" height="${gap}" fill="none" stroke="var(--ink2)" stroke-dasharray="5 4"/>`;
      g += `<path d="M${x0},${yBot}L${x0 + wE},${yBot}L${x0 + wE + sh},${yTop}L${x0 + sh},${yTop}Z" fill="var(--acento)" fill-opacity=".18" stroke="var(--acento)" stroke-width="2"/></g>`;
      // ángulo alfa en la esquina inferior izquierda
      const al = Math.atan2(sh, gap), rA = Math.min(46, gap * 0.35);
      if (al > 0.02) g += `<path d="M${x0},${yBot - rA}A${rA},${rA} 0 0 1 ${x0 + rA * Math.sin(al)},${yBot - rA * Math.cos(al)}" fill="none" stroke="var(--acento)" stroke-width="1.5"/><text x="${x0 + rA * Math.sin(al / 2) + 4}" y="${yBot - rA - 6}">α</text>`;
      // perfil de velocidad lineal u = V y / l
      for (let i = 0; i <= 5; i++) { const fy = i / 5, y = yBot - fy * gap, L = fy * lenMax; if (L > 4) g += `<line x1="${xP}" y1="${y}" x2="${xP + L}" y2="${y}" stroke="var(--mar)" stroke-width="1.6" marker-end="url(#c01-czn)"/>`; }
      g += `<line x1="${xP}" y1="${yTop}" x2="${xP}" y2="${yBot}" stroke="var(--ink2)"/><line x1="${xP}" y1="${yBot}" x2="${xP + lenMax}" y2="${yTop}" stroke="var(--mar)" stroke-dasharray="3 3"/>`;
      g += `<text x="${xP + lenMax * 0.35}" y="${yBot - gap * 0.18}">u(y) = V y/ℓ</text>`;
      // flechas y rótulos
      g += `<line x1="${W / 2 - 40}" y1="${yTop - 26}" x2="${W / 2 + 40}" y2="${yTop - 26}" stroke="var(--acento)" stroke-width="2.4" marker-end="url(#c01-czm)"/><text x="${W / 2 + 48}" y="${yTop - 21}">F, V</text>`;
      g += `<text x="${m.l + 4}" y="${yTop - 16}">placa móvil</text><text x="${m.l + 4}" y="${H - 12}">placa fija (u = 0)</text>`;
      g += `<line x1="${x0 - 10}" y1="${yTop}" x2="${x0 - 10}" y2="${yBot}" stroke="var(--ink2)"/><text x="${x0 - 16}" y="${(yTop + yBot) / 2 + 4}" text-anchor="end">ℓ</text>`;
      if (sh > 14) g += `<text x="${x0 + sh / 2}" y="${yTop + 18}" text-anchor="middle">V t</text>`;
      svg.innerHTML = g;
      const alpha = Math.atan(V * t / l), rate = V / l, tau = mu * rate;
      $('#c01-ca').textContent = G.fmt(alpha * 180 / Math.PI, 1) + '°';
      $('#c01-cr').textContent = G.fmt(rate, 0) + ' s⁻¹';
      $('#c01-ct').textContent = G.fmt(tau, 3) + ' Pa';
      $('#c01-cf').textContent = G.fmt(tau, 3) + ' N';
    });
    G.on(box, nv => { v = nv; draw(); });
  }

  /* ---------- 1. Knudsen en la atmósfera estándar ---------- */
  {
    const box = $('#c01-kn'), el = box.querySelector('.fig');
    const R = 287.053, g0 = 9.80665;
    // capas: [z base (km), T base (K), gradiente (K/km)]
    const CAP = [[0, 288.15, -6.5], [11, 216.65, 0], [20, 216.65, 1], [32, 228.65, 2.8], [47, 270.65, 0], [51, 270.65, -2.8], [71, 214.65, -2]];
    const PB = [101325];
    for (let i = 1; i < CAP.length; i++) PB[i] = pz(CAP[i][0], i - 1);
    function pz(z, i) {
      const [zb, Tb, a] = CAP[i], P0 = PB[i], T = Tb + a * (z - zb);
      return a === 0 ? P0 * Math.exp(-g0 * (z - zb) * 1000 / (R * Tb)) : P0 * (T / Tb) ** (-g0 / (R * a / 1000));
    }
    const atm = z => { let i = 0; while (i < CAP.length - 1 && z >= CAP[i + 1][0]) i++; return { T: CAP[i][1] + CAP[i][2] * (z - CAP[i][0]), P: pz(z, i) }; };
    const lam = z => { const { T, P } = atm(z), mu = 1.458e-6 * T ** 1.5 / (T + 110.4); return mu / P * Math.sqrt(Math.PI * R * T / 2); };
    const REG = [[0.01, 'continuo'], [0.1, 'deslizamiento'], [10, 'transición'], [Infinity, 'molecular libre']];
    const reg = k => REG.find(r => k < r[0])[1];
    let v = {};
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: 46, r: 14, t: 52, b: 36 };
      const x = G.log(1e-8, 1e5, m.l, W - m.r), y = G.lin(0, 85, H - m.b, m.t), L = 10 ** v.lL;
      const pas = chico ? 4 : 2;
      let s = '';
      const zonas = [[1e-8, 0.01, 'var(--ok)', .10, chico ? 'continuo' : 'continuo: Navier–Stokes'], [0.01, 0.1, 'var(--agua)', .25, chico ? '' : 'desliz.'], [0.1, 10, 'var(--acento)', .14, chico ? 'trans.' : 'transición'], [10, 1e5, 'var(--mar)', .14, chico ? 'molecular' : 'molecular libre']];
      for (const [a, b, c, o, t] of zonas) {
        s += `<rect x="${x(a)}" y="${m.t}" width="${x(b) - x(a)}" height="${H - m.t - m.b}" fill="${c}" opacity="${o}"/>`;
        if (t) s += `<text x="${(x(a) + x(b)) / 2}" y="${m.t + 16}" text-anchor="middle">${t}</text>`;
      }
      s += G.ejes({ W, H, x, y, m, xl: 'Kn = λ/L', yl: 'altitud (km)', fx: val => { const e = Math.round(Math.log10(val)); return (e % pas || e >= 4) ? '' : p10(e); } });
      const pts = []; for (let z = 0; z <= 85; z += 0.5) pts.push([lam(z) / L, z]);
      const k = lam(v.z) / L;
      s += `<path d="${G.path(pts.filter(p => p[0] > 1e-8 && p[0] < 1e5), x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      if (k > 1e-8 && k < 1e5) {
        const px = x(k), py = y(v.z), der = px < W - 130;
        s += `<line x1="${m.l}" x2="${px}" y1="${py}" y2="${py}" stroke="var(--acento)" stroke-dasharray="4 4"/><circle cx="${px}" cy="${py}" r="6" fill="var(--acento)"/>` +
          `<text x="${px + (der ? 10 : -10)}" y="${py - 10}" text-anchor="${der ? 'start' : 'end'}">Kn = ${G.fmt(k, 2)}</text>`;
      }
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const L = 10 ** v.lL, a = atm(v.z), l = lam(v.z), k = l / L;
      $('#c01-lo').textContent = largo(L);
      $('#c01-t').textContent = G.fmt(a.T - 273.15, 1) + ' °C';
      $('#c01-p').textContent = a.P >= 1000 ? G.fmt(a.P / 1000, 2) + ' kPa' : G.fmt(a.P, 3) + ' Pa';
      $('#c01-la').textContent = largo(l);
      $('#c01-kv').textContent = G.fmt(k, 3);
      $('#c01-reg').textContent = reg(k);
      draw();
    });
  }

  /* ---------- 2. Primer problema de Stokes ---------- */
  {
    const box = $('#c01-st'), el = box.querySelector('.fig'), inT = box.querySelector('[name=t]'), btn = box.querySelector('[data-a=play]');
    // erfc con Abramowitz y Stegun 7.1.26 (error < 1.5e-7)
    const erfc = z => { const t = 1 / (1 + 0.3275911 * z); return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-(z * z)); };
    let v = {};
    const perfil = (nu, t, ymax) => { const p = [], s = 2 * Math.sqrt(nu * t); for (let i = 0; i <= 120; i++) { const yy = ymax * i / 120; p.push([erfc(yy / s), yy * 1000]); } return p; };
    const draw = G.fig(el, ({ W, H, svg }) => {
      const nu = FL[v.f][0], ymax = 4 * Math.sqrt(nu * 30), m = { l: 52, r: 18, t: 30, b: 54 };
      const x = G.lin(0, 1.05, m.l + 8, W - m.r), y = G.lin(0, ymax * 1000, H - m.b - 8, m.t), d = 3.64 * Math.sqrt(nu * v.t);
      let s = G.ejes({ W, H, x, y, m, xl: 'u/U', yl: 'y (mm)', fx: a => G.fmt(a, 1) });
      for (const tr of [1, 10, 30]) s += `<path d="${G.path(perfil(nu, tr, ymax), x, y)}" fill="none" stroke="var(--ink2)" stroke-width="1.2" opacity=".45"/>`;
      const P = perfil(nu, v.t, ymax);
      s += `<path d="${G.path(P.concat([[0, ymax * 1000], [0, 0]]), x, y)}" fill="var(--agua)" opacity=".18"/>`;
      for (let i = 6; i < 120; i += 12) { const [u, yy] = P[i]; if (u > 0.04) s += `<line x1="${x(0)}" x2="${x(u) - 5}" y1="${y(yy)}" y2="${y(yy)}" stroke="var(--acento)" stroke-width="1.5"/><path d="M${x(u)},${y(yy)}l-7,-3.5v7z" fill="var(--acento)"/>`; }
      s += `<path d="${G.path(P, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3"/>`;
      if (d < ymax) s += `<line x1="${x(0)}" x2="${W - m.r}" y1="${y(d * 1000)}" y2="${y(d * 1000)}" stroke="var(--acento)" stroke-dasharray="5 4"/><text x="${W - m.r - 4}" y="${y(d * 1000) - 7}" text-anchor="end">δ₉₉ = ${G.fmt(d * 1000, d < 0.01 ? 1 : 0)} mm</text>`;
      s += `<rect x="${m.l}" y="${H - m.b - 8}" width="${W - m.l - m.r}" height="8" fill="var(--ink)"/><text x="${m.l}" y="${H - 6}">placa móvil a U</text>`;
      svg.innerHTML = s;
    });
    const upd = G.on(box, nv => {
      v = nv; const [nu, mu] = FL[v.f];
      $('#c01-nu').textContent = G.fmt(nu, 2) + ' m²/s';
      $('#c01-d').textContent = G.fmt(3.64 * Math.sqrt(nu * v.t) * 1000, 1) + ' mm';
      $('#c01-tw').textContent = G.fmt(mu * v.U / Math.sqrt(Math.PI * nu * v.t), 3) + ' Pa';
      draw();
    });
    const lp = G.loop(el, dt => {
      let t = +inT.value + dt * 3; if (t > 30) t = 0.1;
      inT.value = t.toFixed(1); upd();
    }, { auto: false });
    btn.addEventListener('click', () => { if (!lp.on && +inT.value >= 29.9) inT.value = 0.1; btn.textContent = lp.toggle() ? 'Pausa' : 'Animar'; });
  }

  /* ---------- 3. Reynolds en tubería ---------- */
  {
    const box = $('#c01-re'), el = box.querySelector('.fig');
    let v = {}, Re = 1;
    const draw = G.fig(el, ({ W, H, svg }) => {
      const chico = W < 520, m = { l: 46, r: 16, t: 34, b: 36 }, hb = 26, yb = 40;
      // barra de Reynolds
      const xr = G.log(10, 1e7, m.l, W - m.r);
      let s = `<text x="${m.l}" y="20">Reynolds (escala log)</text>`;
      for (const [a, b, c, o] of [[10, 2300, 'var(--ok)', .3], [2300, 4000, 'var(--acento)', .45], [4000, 1e7, 'var(--mar)', .3]]) s += `<rect x="${xr(a)}" y="${yb}" width="${xr(b) - xr(a)}" height="${hb}" fill="${c}" opacity="${o}"/>`;
      s += `<text x="${(xr(10) + xr(2300)) / 2}" y="${yb + 18}" text-anchor="middle">laminar</text><text x="${(xr(4000) + xr(1e7)) / 2}" y="${yb + 18}" text-anchor="middle">turbulento</text>`;
      for (let e = 1; e <= 7; e++) if (!chico || e % 2) s += `<text x="${xr(10 ** e)}" y="${yb + hb + 16}" text-anchor="middle">${p10(e)}</text>`;
      const rc = Math.min(1e7, Math.max(10, Re));
      s += `<path d="M${xr(rc)},${yb - 2}l-7,-10h14z" fill="var(--acento)"/><line x1="${xr(rc)}" x2="${xr(rc)}" y1="${yb}" y2="${yb + hb}" stroke="var(--ink)" stroke-width="2"/>`;
      // perfil
      const top = yb + hb + 56, M = { l: m.l, r: m.r, t: top, b: m.b };
      const x = G.lin(0, 2.1, M.l, W - M.r), y = G.lin(-1, 1, H - M.b, top);
      s += G.ejes({ W, H, x, y, m: M, xl: 'u/V', yl: 'r/R', fx: a => G.fmt(a, 1), fy: a => G.fmt(a, 1) });
      s += `<rect x="${M.l}" y="${top - 6}" width="${W - M.l - M.r}" height="6" fill="var(--ink2)"/><rect x="${M.l}" y="${H - M.b}" width="${W - M.l - M.r}" height="6" fill="var(--ink2)"/>`;
      const lam = [], tur = [], n = Math.max(6, 1.8 * Math.log10(Math.max(Re, 4000)) - 1.7), k = (n + 1) * (2 * n + 1) / (2 * n * n);
      for (let i = 0; i <= 100; i++) { const r = -1 + i / 50; lam.push([2 * (1 - r * r), r]); tur.push([k * (1 - Math.abs(r)) ** (1 / n), r]); }
      const esL = Re < 4000, esT = Re > 2300;
      if (esL) s += `<path d="${G.path(lam, x, y)}" fill="none" stroke="var(--ok)" stroke-width="3" ${esT ? 'stroke-dasharray="7 5"' : ''}/>`;
      if (esT) s += `<path d="${G.path(tur, x, y)}" fill="none" stroke="var(--mar)" stroke-width="3" ${esL ? 'stroke-dasharray="7 5"' : ''}/>`;
      s += `<line x1="${x(1)}" x2="${x(1)}" y1="${top}" y2="${H - M.b}" stroke="var(--ink2)" stroke-dasharray="2 4"/>`;
      if (esL) s += `<text x="${x(2) - 12}" y="${y(0) + 4}" text-anchor="end">laminar</text>`;
      if (esT) s += `<text x="${x(k) + 6}" y="${y(0) + (esL ? 20 : -8)}" text-anchor="start">${chico ? 'turb.' : 'turbulento'} (n = ${G.fmt(n, 1)})</text>`;
      svg.innerHTML = s;
    });
    G.on(box, nv => {
      v = nv; const nu = FL[v.f][0], V = 10 ** v.lV, D = v.D / 100;
      Re = V * D / nu;
      $('#c01-vo').textContent = V < 1 ? G.fmt(V * 100, 1) + ' cm/s' : G.fmt(V, 2) + ' m/s';
      $('#c01-rv').textContent = G.fmt(Re, Re < 100 ? 1 : 0);
      $('#c01-rg').textContent = Re < 2300 ? 'laminar' : Re < 4000 ? 'transición' : 'turbulento';
      const vc = 2300 * nu / D;
      $('#c01-vc').textContent = vc < 1 ? G.fmt(vc * 100, 2) + ' cm/s' : G.fmt(vc, 2) + ' m/s';
      draw();
    });
  }
});
