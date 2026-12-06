// Ambiente animado sobre el fondo: partículas pintadas a la misma resolución que los fondos
// (400×225) para que parezcan parte del pixel art. Cada tipo es un pequeño sistema de partículas.
'use strict';

window.AMBIENTE = (() => {
  const W = 400, H = 225;
  let lienzo = null, ctx = null, tipo = null, parts = [], t = 0, anterior = 0, activo = true;
  const al = (a, b) => a + Math.random() * (b - a);
  const quieto = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cada tipo: cuántas partículas, cómo nace una y cómo se mueve y pinta
  const TIPOS = {
    dia: {
      n: 26,
      nace: () => ({ x: al(0, W), y: al(20, 170), vx: al(0.05, 0.18), vy: al(-0.03, 0.03), f: al(0, 6) }),
      paso(p) { p.x += p.vx; p.y += p.vy + Math.sin(t / 40 + p.f) * 0.04; if (p.x > W) p.x = 0; },
      pinta(p) { ctx.fillStyle = `rgba(255,248,215,${0.35 + 0.3 * Math.sin(t / 25 + p.f)})`; ctx.fillRect(p.x | 0, p.y | 0, 1, 1); },
      extra: pajaros,
    },
    alba: {
      n: 30,
      nace: () => ({ x: al(0, W), y: al(H * 0.4, H), vx: al(-0.05, 0.08), vy: al(-0.18, -0.05), f: al(0, 6) }),
      paso(p) { p.x += p.vx + Math.sin(t / 50 + p.f) * 0.05; p.y += p.vy; if (p.y < 0) Object.assign(p, this.nace(), { y: H }); },
      pinta(p) { ctx.fillStyle = `rgba(255,${190 + 40 * Math.sin(p.f) | 0},120,${0.25 + 0.35 * Math.abs(Math.sin(t / 30 + p.f))})`; ctx.fillRect(p.x | 0, p.y | 0, 1, 1); },
    },
    noche: {
      n: 46,
      nace: () => ({ x: al(0, W), y: al(0, 120), f: al(0, 6), v: al(15, 60) }),
      paso() {},
      pinta(p) { const b = Math.sin(t / p.v + p.f); if (b < 0.35) return; ctx.fillStyle = `rgba(250,240,210,${(b - 0.35) * 1.4})`; ctx.fillRect(p.x | 0, p.y | 0, 1, 1); if (b > 0.97) { ctx.fillRect((p.x | 0) - 1, p.y | 0, 3, 1); ctx.fillRect(p.x | 0, (p.y | 0) - 1, 1, 3); } },
    },
    luciernagas: {
      n: 18,
      nace: () => ({ x: al(0, W), y: al(90, 210), vx: al(-0.15, 0.15), vy: al(-0.1, 0.1), f: al(0, 6) }),
      paso(p) { p.vx += al(-0.02, 0.02); p.vy += al(-0.02, 0.02); p.vx *= 0.97; p.vy *= 0.97; p.x = (p.x + p.vx + W) % W; p.y = Math.min(215, Math.max(70, p.y + p.vy)); },
      pinta(p) { const b = 0.5 + 0.5 * Math.sin(t / 18 + p.f); ctx.fillStyle = `rgba(200,255,120,${0.15 * b})`; ctx.fillRect((p.x | 0) - 1, (p.y | 0) - 1, 3, 3); ctx.fillStyle = `rgba(230,255,150,${0.9 * b})`; ctx.fillRect(p.x | 0, p.y | 0, 1, 1); },
    },
    lluvia: {
      n: 110,
      nace: () => ({ x: al(0, W + 60), y: al(-H, H), v: al(3.2, 4.6) }),
      paso(p) { p.y += p.v; p.x -= p.v * 0.32; if (p.y > H) { p.y = al(-30, 0); p.x = al(0, W + 60); } },
      pinta(p) { ctx.fillStyle = 'rgba(215,225,232,0.45)'; for (let k = 0; k < 4; k++) ctx.fillRect((p.x + k * 0.32) | 0, (p.y - k) | 0, 1, 1); },
    },
    mar: {
      n: 40,
      nace: () => ({ x: al(0, W), y: al(132, 178), f: al(0, 6), v: al(12, 30) }),
      paso(p) { p.x += 0.05; if (p.x > W) p.x = 0; },
      pinta(p) { const b = Math.sin(t / p.v + p.f); if (b < 0.6) return; ctx.fillStyle = `rgba(240,250,255,${(b - 0.6) * 2})`; ctx.fillRect(p.x | 0, p.y | 0, b > 0.9 ? 3 : 2, 1); },
      extra: pajaros,
    },
    niebla: {
      n: 7,
      nace: () => ({ x: al(-200, W), y: al(110, 200), w: al(120, 260), h: al(6, 14), v: al(0.03, 0.09), a: al(0.05, 0.11) }),
      paso(p) { p.x += p.v; if (p.x > W) p.x = -p.w; },
      pinta(p) { ctx.fillStyle = `rgba(225,230,225,${p.a})`; ctx.fillRect(p.x | 0, p.y | 0, p.w | 0, p.h | 0); ctx.fillRect((p.x + 12) | 0, (p.y - 3) | 0, (p.w - 24) | 0, 3); },
    },
    vela: {
      n: 34,
      nace: () => ({ x: al(0, W), y: al(0, H), vx: al(-0.04, 0.04), vy: al(-0.06, 0.02), f: al(0, 6) }),
      paso(p) { p.x += p.vx + Math.sin(t / 60 + p.f) * 0.03; p.y += p.vy; if (p.y < -2) p.y = H; },
      pinta(p) { ctx.fillStyle = `rgba(255,214,140,${0.2 + 0.35 * Math.abs(Math.sin(t / 35 + p.f))})`; ctx.fillRect(p.x | 0, p.y | 0, 1, 1); },
      // la luz de las velas tiembla
      fondo() { const v = 0.05 + 0.035 * Math.sin(t / 7) * Math.sin(t / 3.3); ctx.fillStyle = `rgba(255,170,70,${v.toFixed(3)})`; ctx.fillRect(0, 0, W, H); },
    },
    polvo: {
      n: 28,
      nace: () => ({ x: al(0, W), y: al(0, H), vx: al(-0.03, 0.05), vy: al(-0.03, 0.03), f: al(0, 6) }),
      paso(p) { p.x = (p.x + p.vx + W) % W; p.y = (p.y + p.vy + Math.sin(t / 70 + p.f) * 0.02 + H) % H; },
      pinta(p) { ctx.fillStyle = `rgba(255,244,214,${0.18 + 0.25 * Math.abs(Math.sin(t / 40 + p.f))})`; ctx.fillRect(p.x | 0, p.y | 0, 1, 1); },
    },
    tinta: {
      n: 26,
      nace: () => ({ x: al(0, W), y: al(H * 0.3, H + 20), vy: al(-0.25, -0.08), r: al(1, 3) | 0, f: al(0, 6) }),
      paso(p) { p.y += p.vy; p.x += Math.sin(t / 30 + p.f) * 0.12; if (p.y < -4) Object.assign(p, this.nace(), { y: H + 4 }); },
      pinta(p) { ctx.fillStyle = `rgba(120,90,200,${0.25 + 0.2 * Math.sin(t / 20 + p.f)})`; ctx.fillRect(p.x | 0, p.y | 0, p.r, p.r); },
    },
  };

  // De vez en cuando, una bandada de pájaros cruza el cielo
  let bandada = null;
  function pajaros() {
    if (!bandada && Math.random() < 0.0025) bandada = { x: -20, y: al(25, 80), v: al(0.35, 0.6), n: 3 + (Math.random() * 4 | 0) };
    if (!bandada) return;
    bandada.x += bandada.v;
    ctx.fillStyle = 'rgba(40,36,44,0.75)';
    for (let i = 0; i < bandada.n; i++) {
      const x = (bandada.x - i * 7) | 0, y = (bandada.y + (i % 2) * 4 + i * 2) | 0, ala = Math.sin(t / 5 + i) > 0 ? 1 : 0;
      ctx.fillRect(x, y, 1, 1); ctx.fillRect(x - 1, y - ala, 1, 1); ctx.fillRect(x + 1, y - ala, 1, 1);
    }
    if (bandada.x - bandada.n * 7 > W) bandada = null;
  }

  function cuadro(ms) {
    requestAnimationFrame(cuadro);
    if (!tipo || !activo || ms - anterior < 33) return; // unos 30 fotogramas por segundo bastan
    anterior = ms; t++;
    const T = TIPOS[tipo];
    ctx.clearRect(0, 0, W, H);
    if (T.fondo) T.fondo();
    for (const p of parts) { T.paso(p); T.pinta(p); }
    if (T.extra) T.extra();
  }

  return {
    montar(canvas) {
      lienzo = canvas; lienzo.width = W; lienzo.height = H; ctx = lienzo.getContext('2d');
      document.addEventListener('visibilitychange', () => { activo = !document.hidden; });
      requestAnimationFrame(cuadro);
    },
    // Cambia el ambiente según el fondo (o lo apaga)
    poner(fondo) {
      const nuevo = quieto() ? null : (window.AMBIENTES[fondo] || null);
      if (nuevo === tipo) return;
      tipo = nuevo; bandada = null;
      if (ctx) ctx.clearRect(0, 0, W, H);
      if (!tipo) { parts = []; return; }
      const T = TIPOS[tipo];
      parts = Array.from({ length: T.n }, () => T.nace());
    },
  };
})();
