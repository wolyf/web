/* Núcleo de Mecánica de fluidos: navegación multipágina, tema en gráficos y utilidades G. */
(() => {
  'use strict';

  const CAPS = [
    [1, 'Introducción y conceptos básicos', 'Qué es un fluido, el continuo, clasificación de flujos, no deslizamiento y homogeneidad dimensional.'],
    [2, 'Propiedades de los fluidos', 'Densidad, presión de vapor y cavitación, compresibilidad, viscosidad y tensión superficial.'],
    [3, 'Presión y estática de fluidos', 'Variación hidrostática, manómetros, fuerzas sobre superficies, flotación y estabilidad.'],
    [4, 'Cinemática de fluidos', 'Descripción lagrangiana y euleriana, derivada material, líneas de corriente, vorticidad y Reynolds.'],
    [5, 'Masa, Bernoulli y energía', 'Conservación de masa, ecuación de Bernoulli, línea de energía y balance de energía con pérdidas.'],
    [6, 'Cantidad de movimiento', 'Ecuación de momento para volúmenes de control: chorros, codos, empuje y momento angular.'],
    [7, 'Análisis dimensional y modelado', 'Teorema Pi de Buckingham, números adimensionales y semejanza entre modelo y prototipo.'],
    [8, 'Flujo en tuberías', 'Laminar y turbulento, Darcy y Moody, pérdidas menores, redes y selección de bombas.'],
    [9, 'Análisis diferencial', 'Continuidad diferencial, función de corriente, Navier-Stokes y soluciones exactas.'],
    [10, 'Soluciones aproximadas de Navier-Stokes', 'Flujo de Stokes, flujo potencial, capa límite y espesores.'],
    [11, 'Flujo sobre cuerpos: arrastre y sustentación', 'Arrastre de forma y fricción, coeficientes, placas, cilindros, esferas y perfiles.'],
    [12, 'Flujo compresible', 'Estancamiento, número de Mach, toberas, ondas de choque, flujo de Fanno y Rayleigh.'],
    [13, 'Flujo en canales abiertos', 'Número de Froude, energía específica, flujo uniforme de Manning y salto hidráulico.'],
    [14, 'Turbomaquinaria', 'Bombas y turbinas: curvas, triángulos de velocidad, Euler, semejanza y velocidad específica.'],
    [15, 'Dinámica de fluidos computacional', 'Mallas, discretización, condiciones de frontera, convergencia y turbulencia en CFD.']
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const pad = (n) => String(n).padStart(2, '0');
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const figuras = [];
  let limpiar = [];
  const registro = {};
  let iniciado = false;
  let capIniciado = false;
  let capActual = 0;
  let rootCap = null;

  let visto = {};
  try {
    visto = JSON.parse(localStorage.getItem('fluidos-visto') || '{}');
  } catch {
    visto = {};
  }

  /* ---------- utilidades para capítulos (API pública G) ---------- */
  function css(v, el) {
    return getComputedStyle(el || document.body).getPropertyValue(v).trim() || '#888';
  }

  function color(v) {
    const p = document.createElement('span');
    p.style.color = 'var(' + v + ')';
    p.style.display = 'none';
    document.body.appendChild(p);
    const c = getComputedStyle(p).color;
    p.remove();
    return c;
  }

  function rgbComponentes(c) {
    const a = (c.match(/[\d.]+/g) || [250, 251, 253]).map(Number);
    const k = a.slice(0, 3).every((x) => x <= 1) && c.indexOf('rgb') < 0 ? 255 : 1;
    return [Math.round(a[0] * k), Math.round(a[1] * k), Math.round(a[2] * k)];
  }

  function lin(d0, d1, r0, r1) {
    const k = (r1 - r0) / ((d1 - d0) || 1);
    const f = (x) => r0 + (x - d0) * k;
    f.inv = (y) => d0 + (y - r0) / k;
    f.d = [d0, d1];
    f.r = [r0, r1];
    return f;
  }

  function log(d0, d1, r0, r1) {
    const a = Math.log10(d0);
    const b = Math.log10(d1);
    const k = (r1 - r0) / (b - a);
    const f = (x) => r0 + (Math.log10(x) - a) * k;
    f.inv = (y) => 10 ** (a + (y - r0) / k);
    f.d = [d0, d1];
    f.r = [r0, r1];
    f.log = 1;
    return f;
  }

  function ticks(a, b, n = 5) {
    const span = Math.abs(b - a) || 1;
    const raw = span / n;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const e = raw / mag;
    const step = (e < 1.5 ? 1 : e < 3 ? 2 : e < 7 ? 5 : 10) * mag;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const out = [];
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) {
      out.push(+v.toPrecision(12));
    }
    return out;
  }

  function fmt(x, d = 2) {
    if (!isFinite(x)) return '∞';
    const ax = Math.abs(x);
    if (ax !== 0 && (ax < 1e-3 || ax >= 1e6)) {
      const e = Math.floor(Math.log10(ax));
      return (x / 10 ** e).toFixed(d) + '×10' + String(e).replace(/-/g, '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
    }
    return x.toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  }

  function path(pts, x, y) {
    let s = '';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!isFinite(p[0]) || !isFinite(p[1])) continue;
      s += (s ? 'L' : 'M') + x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1);
    }
    return s;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function logTicks(a, b) {
    const out = [];
    for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) {
      const v = 10 ** e;
      if (v >= a * 0.999 && v <= b * 1.001) out.push(v);
    }
    return out;
  }

  /* ejes SVG: o = {W,H,x,y,xl,yl,m:{l,r,t,b},nx,ny} ; devuelve string SVG */
  function ejes(o) {
    const { W, H, x, y } = o;
    const m = o.m;
    const chico = W < 520;
    const nx = o.nx || (chico ? 4 : 6);
    const ny = o.ny || 5;
    const tl = (s) => (s.log ? logTicks(s.d[0], s.d[1]) : ticks(s.d[0], s.d[1], s === x ? nx : ny));
    let g = '<g class="ejes">';
    const xt = tl(x);
    const yt = tl(y);
    const lc = 'var(--linea)';
    const ic = 'var(--ink2)';
    for (const v of yt) {
      const py = y(v);
      if (py < m.t - 1 || py > H - m.b + 1) continue;
      g += `<line x1="${m.l}" x2="${W - m.r}" y1="${py}" y2="${py}" stroke="${lc}" stroke-width="1"/><text x="${m.l - 6}" y="${py + 4}" text-anchor="end">${o.fy ? o.fy(v) : fmt(v, 3)}</text>`;
    }
    for (const v of xt) {
      const px = x(v);
      if (px < m.l - 1 || px > W - m.r + 1) continue;
      g += `<line x1="${px}" x2="${px}" y1="${H - m.b}" y2="${H - m.b + 5}" stroke="${ic}"/><text x="${px}" y="${H - m.b + 19}" text-anchor="middle">${o.fx ? o.fx(v) : fmt(v, 3)}</text>`;
    }
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" stroke="${ic}"/><line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}" stroke="${ic}"/>`;
    if (o.xl) g += `<text x="${W - m.r}" y="${H - 6}" text-anchor="end">${esc(o.xl)}</text>`;
    if (o.yl) g += `<text x="${m.l}" y="${m.t - 8}" text-anchor="start">${esc(o.yl)}</text>`;
    return g + '</g>';
  }

  /* figura que se redibuja al cambiar de tamaño o de tema */
  function fig(el, draw) {
    const svg = el.querySelector('svg');
    const cv = el.querySelector('canvas');
    const r = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      if (!W || !H) return;
      if (cv) {
        const d = Math.min(devicePixelRatio || 1, 2);
        if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) {
          cv.width = Math.round(W * d);
          cv.height = Math.round(H * d);
        }
        const ctx = cv.getContext('2d');
        ctx.setTransform(d, 0, 0, d, 0, 0);
        draw({ W, H, ctx, cv });
      } else {
        draw({ W, H, svg });
      }
    };
    const ro = new ResizeObserver(() => r());
    ro.observe(el);
    limpiar.push(() => ro.disconnect());
    figuras.push(r);
    return r;
  }

  /* bucle de animación que solo corre si el elemento es visible */
  function loop(el, step, opt = {}) {
    let vis = false;
    let on = opt.auto !== false && !RM.matches;
    let id = 0;
    let last = 0;
    let t = 0;
    const tick = (ts) => {
      const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016);
      last = ts;
      t += dt;
      step(dt, t);
      id = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(id);
      last = 0;
      if (vis && on) id = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((es) => {
      vis = es[0].isIntersecting;
      sync();
    });
    io.observe(el);
    limpiar.push(() => {
      io.disconnect();
      cancelAnimationFrame(id);
    });
    return {
      play() { on = true; sync(); },
      pause() { on = false; sync(); },
      toggle() { on = !on; sync(); return on; },
      get on() { return on; },
      reset() { t = 0; }
    };
  }

  /* controles: box con <input name=..> y <output> dentro del mismo <label> */
  function vals(box) {
    const v = {};
    box.querySelectorAll('input[name],select[name]').forEach((i) => {
      v[i.name] = i.type === 'checkbox'
        ? i.checked
        : (i.type === 'range' || i.type === 'number')
          ? +i.value
          : (isNaN(+i.value) ? i.value : +i.value);
    });
    return v;
  }

  function on(box, cb) {
    const upd = () => {
      box.querySelectorAll('label').forEach((l) => {
        const i = l.querySelector('input[type=range],input[type=number]');
        const o = l.querySelector('output');
        if (i && o) {
          const d = o.dataset.d != null ? +o.dataset.d : (i.step && i.step.includes('.') ? i.step.split('.')[1].length : 0);
          o.textContent = (+i.value).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d }) + (o.dataset.u || '');
        }
      });
      cb(vals(box));
    };
    box.addEventListener('input', upd);
    box.addEventListener('change', upd);
    limpiar.push(() => {
      box.removeEventListener('input', upd);
      box.removeEventListener('change', upd);
    });
    upd();
    return upd;
  }

  function onSalir(f) {
    limpiar.push(f);
  }

  function rk4(f, t, y, h) {
    const k1 = f(t, y);
    const y2 = y.map((v, i) => v + (h / 2) * k1[i]);
    const k2 = f(t + h / 2, y2);
    const y3 = y.map((v, i) => v + (h / 2) * k2[i]);
    const k3 = f(t + h / 2, y3);
    const y4 = y.map((v, i) => v + h * k3[i]);
    const k4 = f(t + h, y4);
    return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }

  function raiz(f, a, b, tol = 1e-10, it = 200) {
    let fa = f(a);
    for (let i = 0; i < it; i++) {
      const c = (a + b) / 2;
      const fc = f(c);
      if (Math.abs(fc) < tol || (b - a) / 2 < tol) return c;
      if (Math.sign(fc) === Math.sign(fa)) {
        a = c;
        fa = fc;
      } else {
        b = c;
      }
    }
    return (a + b) / 2;
  }

  function arrancarCap() {
    if (capIniciado || !iniciado || !capActual || !rootCap) return;
    if (typeof registro[capActual] !== 'function') return;
    capIniciado = true;
    try {
      registro[capActual](rootCap);
    } catch (e) {
      console.error('cap ' + capActual, e);
    }
  }

  window.G = {
    registrar(n, init) {
      registro[n] = init;
      arrancarCap();
    },
    fig,
    loop,
    on,
    vals,
    lin,
    log,
    ticks,
    ejes,
    path,
    fmt,
    esc,
    css,
    color,
    rk4,
    raiz,
    onSalir,
    RM
  };

  /* ---------- figura de portada: flujo potencial alrededor de un cilindro con circulación ---------- */
  function heroe() {
    const el = $('#h-fig');
    const box = $('#h-ctl');
    const lec = $('#h-lec');
    if (!el || !box || !lec) return;
    let P = { g: 1, u: 1.5 };
    const a = 1;
    const N = 520;
    let pts = [];
    let sz = { W: 1, H: 1 };
    let esc0 = 60;
    let col = { bg: '#fafbfd', bgRgb: [250, 251, 253], cil: '#e7ecf2', mar: '#0b4f6c', ac: '#d94c1a' };

    const leerColores = () => {
      const bg = color('--bg');
      col = {
        bg,
        bgRgb: rgbComponentes(bg),
        cil: color('--surface-2'),
        mar: color('--mar'),
        ac: color('--acento')
      };
    };

    const vel = (x, y) => {
      const r2 = x * x + y * y;
      if (r2 < a * a) return [0, 0];
      const th = Math.atan2(y, x);
      const r = Math.sqrt(r2);
      const G2 = P.g * 2 * Math.PI * a;
      const ur = Math.cos(th) * (1 - (a * a) / r2);
      const ut = -Math.sin(th) * (1 + (a * a) / r2) - G2 / (2 * Math.PI * r);
      return [ur * Math.cos(th) - ut * Math.sin(th), ur * Math.sin(th) + ut * Math.cos(th)];
    };

    const semilla = (p, inicio) => {
      const Lx = sz.W / 2 / esc0;
      const Ly = sz.H / 2 / esc0;
      p.x = inicio ? -Lx + Math.random() * 2 * Lx : -Lx - Math.random() * 0.5;
      p.y = (Math.random() * 2 - 1) * Ly;
      p.px = p.x;
      p.py = p.y;
      return p;
    };

    function cil(ctx, W, H) {
      const cx = W / 2;
      const cy = H / 2;
      const R = a * esc0;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 7);
      ctx.fillStyle = col.cil;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = col.mar;
      ctx.stroke();

      const sn = -P.g / 2;
      ctx.fillStyle = col.ac;
      if (Math.abs(sn) <= 1) {
        const t1 = Math.asin(sn);
        const t2 = Math.PI - t1;
        for (const t of [t1, t2]) {
          ctx.beginPath();
          ctx.arc(cx + R * Math.cos(t), cy - R * Math.sin(t), 5.5, 0, 7);
          ctx.fill();
        }
      } else {
        const g = Math.abs(P.g);
        const yy = (-Math.sign(P.g) * (g + Math.sqrt(g * g - 4))) / 2;
        ctx.beginPath();
        ctx.arc(cx, cy - yy * esc0, 5.5, 0, 7);
        ctx.fill();
      }
    }

    function estaticas(ctx, W, H) {
      ctx.strokeStyle = col.mar;
      ctx.lineWidth = 1.2;
      for (let j = -12; j <= 12; j++) {
        let x = -W / 2 / esc0;
        let y = j * 0.25;
        ctx.beginPath();
        ctx.moveTo(W / 2 + x * esc0, H / 2 - y * esc0);
        for (let k = 0; k < 900; k++) {
          const u = vel(x, y);
          const n = Math.hypot(u[0], u[1]) || 1;
          x += (0.02 * u[0]) / n;
          y += (0.02 * u[1]) / n;
          if (x * x + y * y < 1) break;
          ctx.lineTo(W / 2 + x * esc0, H / 2 - y * esc0);
        }
        ctx.stroke();
      }
      cil(ctx, W, H);
    }

    const draw = fig(el, ({ W, H, ctx }) => {
      const prim = sz.W === 1;
      sz = { W, H };
      esc0 = Math.min(W, H) / 5.2;
      leerColores();
      if (prim || pts.length < N) {
        pts = Array.from({ length: N }, () => semilla({}, true));
      }
      ctx.fillStyle = col.bg;
      ctx.fillRect(0, 0, W, H);
      if (RM.matches) estaticas(ctx, W, H);
      else cil(ctx, W, H);
    });

    const lp = loop(el, (dt) => {
      const cv = el.querySelector('canvas');
      if (!cv) return;
      const ctx = cv.getContext('2d');
      const { W, H } = sz;
      if (W < 2) return;
      const [r, g, b] = col.bgRgb;
      ctx.fillStyle = `rgba(${r},${g},${b},0.14)`;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = col.mar;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      const h = dt * P.u * 0.9;
      const Lx = W / 2 / esc0;
      const Ly = H / 2 / esc0;
      for (const p of pts) {
        const k1 = vel(p.x, p.y);
        const k2 = vel(p.x + (h / 2) * k1[0], p.y + (h / 2) * k1[1]);
        p.px = p.x;
        p.py = p.y;
        p.x += h * k2[0];
        p.y += h * k2[1];
        if (p.x > Lx + 0.2 || Math.abs(p.y) > Ly + 0.5 || p.x * p.x + p.y * p.y < a * a * 0.98 || Math.random() < 0.002) {
          semilla(p, false);
          continue;
        }
        ctx.moveTo(W / 2 + p.px * esc0, H / 2 - p.py * esc0);
        ctx.lineTo(W / 2 + p.x * esc0, H / 2 - p.y * esc0);
      }
      ctx.stroke();
      cil(ctx, W, H);
    });

    on(box, (v) => {
      P = v;
      const rho = 1.2;
      const Gm = v.g * 2 * Math.PI * a * 0.1 * v.u;
      const L = rho * v.u * Gm;
      lec.textContent = `Kutta-Joukowski: L′ = ρU∞Γ = ${fmt(L, 3)} N/m para un cilindro de 10 cm de radio en aire. Los puntos naranjas son de estancamiento; con |Γ| > 4πaU∞ se despegan del cilindro.`;
      draw();
    });
    void lp;
  }

  function construirNavegacion() {
    const nav = $('#nav');
    const ind = $('#indice');
    const lista = $('#lista');

    if (nav) {
      nav.innerHTML =
        `<a href="index.html" title="Portada"${capActual === 0 ? ' aria-current="page"' : ''}>Inicio</a>` +
        CAPS.map((c) => `<a href="cap${pad(c[0])}.html" title="${esc(c[1])}"${capActual === c[0] ? ' aria-current="page"' : ''}>${c[0]}</a>`).join('');
      const cur = nav.querySelector('a[aria-current="page"]');
      if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
    }

    if (ind) {
      ind.innerHTML =
        `<li><a href="index.html"${capActual === 0 ? ' aria-current="page"' : ''}><b>00</b>Portada</a></li>` +
        CAPS.map((c) => `<li><a href="cap${pad(c[0])}.html"${capActual === c[0] ? ' aria-current="page"' : ''}><b>${pad(c[0])}</b>${esc(c[1])}</a></li>`).join('');
      const curLado = ind.querySelector('a[aria-current="page"]');
      if (curLado) curLado.scrollIntoView({ block: 'nearest' });
    }

    if (lista) {
      lista.innerHTML = CAPS.map((c) => `<li><a href="cap${pad(c[0])}.html"><b>${pad(c[0])}</b><strong>${esc(c[1])}</strong><span>${esc(c[2])}</span></a></li>`).join('');
    }
  }

  function marcaVistos() {
    document.querySelectorAll('.lado a, .lista a').forEach((a) => {
      const m = /cap(\d+)\.html$/.exec(a.getAttribute('href') || '');
      const n = m ? +m[1] : 0;
      a.classList.toggle('visto', !!(n && visto[n]));
    });
  }

  function iniciar() {
    if (iniciado) return;
    iniciado = true;

    rootCap = $('.cap[data-cap]');
    capActual = rootCap ? +rootCap.dataset.cap : 0;

    // Compatibilidad con enlaces antiguos #cap-N hacia la portada
    if (!capActual) {
      const m = /^#cap-(\d+)$/.exec(location.hash);
      if (m) {
        const n = +m[1];
        if (n >= 1 && n <= 15) {
          location.replace('cap' + pad(n) + '.html');
          return;
        }
      }
    }

    construirNavegacion();

    if (capActual >= 1 && capActual <= 15) {
      // Mini índice de secciones del capítulo
      const hs = [...rootCap.querySelectorAll(':scope > section > h2, :scope > section.resumen > h2')];
      const head = rootCap.querySelector('.cap-head');
      if (head && hs.length > 2 && !head.querySelector('.secs')) {
        const ul = document.createElement('ul');
        ul.className = 'secs';
        ul.setAttribute('data-no-subrayar', '');
        hs.forEach((h2) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = h2.textContent;
          b.onclick = () => h2.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth' });
          const li = document.createElement('li');
          li.appendChild(b);
          ul.appendChild(li);
        });
        head.appendChild(ul);
      }

      visto[capActual] = 1;
      try {
        localStorage.setItem('fluidos-visto', JSON.stringify(visto));
      } catch {
        /* sin almacenamiento */
      }
      marcaVistos();
      arrancarCap();
    } else {
      marcaVistos();
      heroe();
    }

    // Redibujar gráficos al cambiar tema claro/oscuro o color de acento
    const redibujar = () => {
      for (const fn of figuras) {
        try {
          fn();
        } catch {
          /* figura oculta */
        }
      }
    };
    const obs = new MutationObserver(redibujar);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema', 'data-acento'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redibujar);
    addEventListener('pagehide', () => {
      obs.disconnect();
      limpiar.forEach((f) => {
        try {
          f();
        } catch {
          /* nada */
        }
      });
      limpiar = [];
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
