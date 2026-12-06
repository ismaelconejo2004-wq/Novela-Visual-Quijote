// Fondos de escena dibujados en SVG (1600×900). Cada fondo es una función que devuelve el SVG.
'use strict';

window.FONDOS = (() => {
  const W = 1600, H = 900;
  let uid = 0;
  const id = (p) => `${p}${++uid}`;
  const azar = (semilla) => { let s = semilla % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const gradV = (gid, stops) => `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const svg = (cuerpo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${cuerpo}</svg>`;

  // ── Cielos ──
  const CIELOS = {
    dia: ['#6f9cc6', '#a9c7d8', '#eadfbd'], alba: ['#232b45', '#8d6b84', '#f0b985'],
    tarde: ['#221a36', '#7d4048', '#e39a55'], noche: ['#03050c', '#0d1430', '#1f2a4a'],
    lluvia: ['#4e5761', '#7c838a', '#a8a597'], gris: ['#6c7780', '#9aa3a6', '#cfc6ad'],
  };
  function cielo(tipo, hasta = 620) {
    const g = id('c'); const [a, b, c] = CIELOS[tipo];
    return `<defs>${gradV(g, [[0, a], [0.6, b], [1, c]])}</defs><rect width="${W}" height="${hasta + 40}" fill="url(#${g})"/>`;
  }
  function estrellas(n, semilla, alto = 520) {
    const r = azar(semilla); let s = '';
    for (let i = 0; i < n; i++) s += `<rect x="${(r() * W) | 0}" y="${(r() * alto) | 0}" width="${r() > 0.85 ? 4 : 2}" height="${r() > 0.85 ? 4 : 2}" fill="#f4ecd0" opacity="${(0.3 + r() * 0.7).toFixed(2)}"/>`;
    return s;
  }
  const luna = (x, y, r = 46) => { const g = id('l'); return `<defs><radialGradient id="${g}"><stop offset="0.5" stop-color="#f5eccd" stop-opacity="0.35"/><stop offset="1" stop-color="#f5eccd" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r * 3}" fill="url(#${g})"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f2e8c9"/><circle cx="${x - 12}" cy="${y - 8}" r="${r * 0.22}" fill="#ddd2b0"/><circle cx="${x + 14}" cy="${y + 12}" r="${r * 0.15}" fill="#ddd2b0"/>`; };
  const sol = (x, y, r, color = '#fff1c4') => { const g = id('s'); return `<defs><radialGradient id="${g}"><stop offset="0.3" stop-color="${color}" stop-opacity="0.8"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r * 4}" fill="url(#${g})"/><circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`; };
  function nubes(semilla, color = '#fbf5e6', op = 0.7) {
    const r = azar(semilla); let s = '';
    for (let i = 0; i < 5; i++) {
      const x = r() * W, y = 60 + r() * 220, w = 140 + r() * 220;
      s += `<g opacity="${op}" fill="${color}"><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${18 + r() * 14}"/><ellipse cx="${x - w * 0.2}" cy="${y - 14}" rx="${w / 4}" ry="${20 + r() * 10}"/><ellipse cx="${x + w * 0.15}" cy="${y - 18}" rx="${w / 5}" ry="${18}"/></g>`;
    }
    return s;
  }
  function lluvia(semilla) {
    const r = azar(semilla); let s = '<g stroke="#d9dde0" stroke-width="2" opacity="0.35">';
    for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * H; s += `<line x1="${x}" y1="${y}" x2="${x - 12}" y2="${y + 38}"/>`; }
    return s + '</g>';
  }

  // ── Tierra ──
  function colinas(y, color, amp, semilla, op = 1) {
    const r = azar(semilla); let d = `M0 ${H} L0 ${y}`;
    for (let x = 0; x <= W; x += 200) d += ` Q${x + 100} ${y - amp * (0.3 + r())} ${x + 200} ${y + (r() - 0.5) * amp * 0.4}`;
    return `<path d="${d} L${W} ${H} Z" fill="${color}" opacity="${op}"/>`;
  }
  function llanura(y, c1, c2, surcos = true, semilla = 3) {
    const g = id('ll'); let s = `<defs>${gradV(g, [[0, c1], [1, c2]])}</defs><rect y="${y}" width="${W}" height="${H - y}" fill="url(#${g})"/>`;
    if (surcos) {
      const r = azar(semilla);
      s += '<g stroke="#00000018" stroke-width="3">';
      for (let i = 0; i < 14; i++) { const yy = y + 20 + i * i * 2.6; s += `<line x1="0" y1="${yy}" x2="${W}" y2="${yy + (r() - 0.5) * 10}"/>`; }
      s += '</g>';
    }
    return s;
  }
  function matojos(y, semilla, claro = '#ffffff', oscuro = '#000000', n = 420) {
    const r = azar(semilla); let s = '';
    for (let i = 0; i < n; i++) {
      const p = r() ** 1.6, yy = y + 8 + p * (H - y - 8), esc = 0.35 + p * 1.4;
      const x = r() * W, w = (4 + r() * 10) * esc, h = (4 + r() * 4) * esc;
      s += `<rect x="${x | 0}" y="${yy | 0}" width="${w | 0 || 1}" height="${h | 0 || 1}" fill="${r() > 0.45 ? oscuro : claro}" opacity="${(0.08 + r() * 0.12).toFixed(2)}"/>`;
    }
    return s;
  }
  // Bruma del horizonte: lo lejano se aclara con el color del cielo
  const bruma = (y, color, alto = 90) => { const g = id('b'); return `<defs>${gradV(g, [[0, color + '00'], [0.55, color + '66'], [1, color + '00']])}</defs><rect y="${y - alto / 2}" width="${W}" height="${alto}" fill="url(#${g})"/>`; };
  const camino = (y, color = '#cdb27e') => `<path d="M${W / 2 - 30} ${y} L${W / 2 + 30} ${y} L${W / 2 + 360} ${H} L${W / 2 - 360} ${H} Z" fill="${color}"/><path d="M${W / 2 - 4} ${y} L${W / 2 + 4} ${y} L${W / 2 + 40} ${H} L${W / 2 - 40} ${H} Z" fill="#00000010"/>`;
  const encina = (x, y, s = 1, c = '#3d4a2a') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-6" y="-40" width="12" height="42" fill="#3a2a1c"/><ellipse cx="0" cy="-62" rx="54" ry="34" fill="${c}"/><ellipse cx="-24" cy="-74" rx="28" ry="20" fill="${c}"/><ellipse cx="22" cy="-80" rx="26" ry="18" fill="${c}"/><ellipse cx="10" cy="-58" rx="40" ry="20" fill="#00000022"/></g>`;
  function molino(x, y, s = 1, ang = 20, cuerpo = '#efe9dc', sombra = '#cfc6b3', tejado = '#4b3b30') {
    let aspas = '';
    for (let i = 0; i < 4; i++) {
      aspas += `<g transform="rotate(${ang + i * 90})"><rect x="-4" y="-150" width="8" height="150" fill="#5a4636"/><rect x="4" y="-148" width="34" height="112" fill="none" stroke="#5a4636" stroke-width="3"/><line x1="4" y1="-120" x2="38" y2="-120" stroke="#5a4636" stroke-width="2"/><line x1="4" y1="-92" x2="38" y2="-92" stroke="#5a4636" stroke-width="2"/><line x1="4" y1="-64" x2="38" y2="-64" stroke="#5a4636" stroke-width="2"/><rect x="5" y="-147" width="32" height="110" fill="#e8ddc6" opacity="0.35"/></g>`;
    }
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-48 0 L-38 -170 L38 -170 L48 0 Z" fill="${cuerpo}"/><path d="M10 0 L16 -170 L38 -170 L48 0 Z" fill="${sombra}"/><path d="M-46 -168 L0 -222 L46 -168 Z" fill="${tejado}"/><rect x="-12" y="-46" width="24" height="46" fill="#3a2a1c"/><rect x="-8" y="-128" width="14" height="18" fill="#3a2a1c"/><g transform="translate(0 -190)">${aspas}<circle r="10" fill="#3a2a1c"/></g></g>`;
  }
  const casa = (x, y, w, h, pared = '#ece4d2', tejado = '#a2553a', puerta = true) =>
    `<g><rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${pared}"/><rect x="${x + w * 0.6}" y="${y - h}" width="${w * 0.4}" height="${h}" fill="#00000012"/><path d="M${x - 10} ${y - h} L${x + w / 2} ${y - h - h * 0.45} L${x + w + 10} ${y - h} Z" fill="${tejado}"/>${puerta ? `<rect x="${x + w * 0.4}" y="${y - h * 0.55}" width="${w * 0.2}" height="${h * 0.55}" fill="#4a3324"/>` : ''}<rect x="${x + w * 0.12}" y="${y - h * 0.75}" width="${w * 0.14}" height="${h * 0.18}" fill="#3b2c22"/></g>`;
  const iglesia = (x, y, s = 1, pared = '#d9cdb4', sombra = '#00000018') =>
    `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-120" y="-150" width="240" height="150" fill="${pared}"/><path d="M-130 -150 L0 -210 L130 -150 Z" fill="#8e4a33"/><rect x="60" y="-330" width="80" height="330" fill="${pared}"/><rect x="100" y="-330" width="40" height="330" fill="${sombra}"/><path d="M52 -330 L100 -400 L148 -330 Z" fill="#8e4a33"/><path d="M84 -300 a16 16 0 0 1 32 0 v36 h-32 Z" fill="#2e2118"/><rect x="-26" y="-90" width="52" height="90" fill="#3e2a1d"/><path d="M-26 -90 a26 26 0 0 1 52 0" fill="#3e2a1d"/><rect x="95" y="-440" width="10" height="40" fill="#4a3a2a"/><rect x="86" y="-428" width="28" height="8" fill="#4a3a2a"/></g>`;
  function montanas(y, color, semilla, alto = 260) {
    const r = azar(semilla); let d = `M0 ${H} L0 ${y}`;
    let x = 0;
    while (x < W) { const w = 120 + r() * 200; d += ` L${x + w / 2} ${y - alto * (0.4 + r() * 0.6)} L${x + w} ${y - r() * 40}`; x += w; }
    return `<path d="${d} L${W} ${H} Z" fill="${color}"/>`;
  }
  const pino = (x, y, s = 1, c = '#2f3d2a') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="-30" width="10" height="30" fill="#3a2a1c"/><path d="M-40 -30 L0 -130 L40 -30 Z" fill="${c}"/><path d="M-30 -70 L0 -160 L30 -70 Z" fill="${c}"/></g>`;
  function roca(x, y, s, c = '#7d776c') { return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-60 0 L-48 -40 L-10 -62 L30 -50 L58 -18 L62 0 Z" fill="${c}"/><path d="M-10 -62 L30 -50 L58 -18 L62 0 L10 0 Z" fill="#00000022"/></g>`; }

  // ── Interiores ──
  function pared(c1, c2, y = 0, h = H) {
    const g = id('p'); const r = azar((y + h) * 7 + c1.length);
    let manchas = '';
    for (let i = 0; i < 70; i++) manchas += `<rect x="${(r() * W) | 0}" y="${(y + r() * h) | 0}" width="${(8 + r() * 40) | 0}" height="${(4 + r() * 10) | 0}" fill="${r() > 0.5 ? '#fff' : '#000'}" opacity="${(0.025 + r() * 0.04).toFixed(3)}"/>`;
    return `<defs>${gradV(g, [[0, c1], [1, c2]])}</defs><rect y="${y}" width="${W}" height="${h}" fill="url(#${g})"/>${manchas}`;
  }
  function estanteria(x, y, w, h, semilla) {
    const r = azar(semilla); const colores = ['#6b2a22', '#2f4a3a', '#7a5a2a', '#3a3456', '#8a3c22', '#4d3a28', '#6d5b3b', '#2c3b4f'];
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#3a2618"/>`;
    const filas = Math.floor(h / 110);
    for (let f = 0; f < filas; f++) {
      const yb = y + 16 + f * 110 + 94; let xx = x + 14;
      while (xx < x + w - 30) {
        const bw = 14 + r() * 16, bh = 60 + r() * 30;
        if (r() > 0.93) { xx += 24; continue; }
        s += `<rect x="${xx}" y="${yb - bh}" width="${bw}" height="${bh}" fill="${colores[(r() * colores.length) | 0]}"/><rect x="${xx + 2}" y="${yb - bh + 10}" width="${bw - 4}" height="3" fill="#d8b46a" opacity="0.6"/>`;
        xx += bw + 2;
      }
      s += `<rect x="${x}" y="${yb}" width="${w}" height="12" fill="#2a1a10"/>`;
    }
    return s;
  }
  const vela = (x, y, r = 260) => { const g = id('v'); return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#ffcf7a" stop-opacity="0.45"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y - 50}" r="${r}" fill="url(#${g})"/><rect x="${x - 9}" y="${y - 40}" width="18" height="40" fill="#efe3c4"/><ellipse cx="${x}" cy="${y - 52}" rx="7" ry="13" fill="#ffd27a"/><rect x="${x - 22}" y="${y}" width="44" height="6" fill="#8a6a3a"/>`; };
  const ventana = (x, y, w, h, tipo = 'noche') => { const g = id('w'); const [a, b] = CIELOS[tipo]; return `<defs>${gradV(g, [[0, a], [1, b]])}</defs><rect x="${x - 12}" y="${y - 12}" width="${w + 24}" height="${h + 24}" fill="#2a1a10"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${g})"/>${tipo === 'noche' ? estrellasEn(x, y, w, h) : ''}<rect x="${x + w / 2 - 4}" y="${y}" width="8" height="${h}" fill="#2a1a10"/><rect x="${x}" y="${y + h / 2 - 4}" width="${w}" height="8" fill="#2a1a10"/>`; };
  function estrellasEn(x, y, w, h) { const r = azar(x + y); let s = ''; for (let i = 0; i < 12; i++) s += `<rect x="${x + r() * w}" y="${y + r() * h}" width="3" height="3" fill="#f4ecd0" opacity="0.8"/>`; return s; }
  function suelo(y, c1, c2, baldosa = 0) {
    let s = pared(c1, c2, y, H - y);
    if (baldosa) { s += '<g stroke="#00000030" stroke-width="2">'; for (let i = 0; i < 8; i++) { const yy = y + i * i * 6 + 8; s += `<line x1="0" y1="${yy}" x2="${W}" y2="${yy}"/>`; } for (let i = -10; i <= 10; i++) s += `<line x1="${W / 2 + i * 40}" y1="${y}" x2="${W / 2 + i * 220}" y2="${H}"/>`; s += '</g>'; }
    return s;
  }
  const viga = (y, c = '#3a2617') => `<rect y="${y}" width="${W}" height="34" fill="${c}"/><rect y="${y + 28}" width="${W}" height="6" fill="#00000040"/>`;
  function antorcha(x, y) { const g = id('a'); return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="#ff9a3a" stop-opacity="0.55"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="220" fill="url(#${g})"/><rect x="${x - 5}" y="${y}" width="10" height="60" fill="#3a2617"/><ellipse cx="${x}" cy="${y - 8}" rx="12" ry="20" fill="#ffb347"/><ellipse cx="${x}" cy="${y - 4}" rx="6" ry="10" fill="#fff0b0"/>`; }
  function salpicaduras(semilla, color, n = 22) {
    const r = azar(semilla); let s = '';
    for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, rr = 10 + r() * 90; s += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${color}" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`; for (let k = 0; k < 4; k++) s += `<circle cx="${x + (r() - 0.5) * rr * 3}" cy="${y + (r() - 0.5) * rr * 3}" r="${2 + r() * 10}" fill="${color}"/>`; }
    return s;
  }
  function renglones(color, op = 0.12) { let s = `<g stroke="${color}" stroke-width="3" opacity="${op}">`; const r = azar(77); for (let y = 80; y < H; y += 46) { let x = 60; while (x < W - 80) { const w = 30 + r() * 120; s += `<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y}"/>`; x += w + 18; } } return s + '</g>'; }

  // Composiciones reutilizables
  function exterior(tipo, extra = '') {
    let s = cielo(tipo);
    if (tipo === 'noche') s += estrellas(140, 9) + luna(1260, 150);
    if (tipo === 'dia') s += sol(1300, 140, 46) + nubes(4);
    if (tipo === 'alba') s += sol(300, 600, 60, '#ffd9a0') + nubes(12, '#f4c7a8', 0.45);
    if (tipo === 'tarde') s += sol(1180, 560, 70, '#ffc078') + nubes(21, '#e7a27c', 0.4);
    if (tipo === 'lluvia') s += nubes(31, '#6a737b', 0.8);
    return s + extra;
  }
  const tonosTierra = { dia: ['#b9a26a', '#8c7442', '#d6bf86', '#9b8350'], alba: ['#6e5c5a', '#4a3c3a', '#8c7058', '#584640'], tarde: ['#6b4a3a', '#3e2a22', '#9a6a44', '#5a3c2a'], noche: ['#1e2534', '#121722', '#262d3c', '#151a26'], lluvia: ['#7d7a68', '#5c5a4c', '#958f74', '#6d6955'] };
  function mancha(tipo, conCamino) {
    const [lejos, cerca, ll1, ll2] = tonosTierra[tipo];
    const cieloBajo = CIELOS[tipo][2];
    let s = exterior(tipo) + colinas(540, lejos, 40, 9, 0.45) + colinas(560, lejos, 60, 5, 0.9) + bruma(585, cieloBajo) + llanura(600, ll1, ll2) + matojos(600, 13);
    if (conCamino) s += camino(600, tipo === 'noche' ? '#3a3a40' : tipo === 'lluvia' ? '#a39a7c' : '#d4b985');
    s += encina(220, 700, 1.1, tipo === 'noche' ? '#141a14' : '#3d4a2a') + encina(1380, 660, 0.8, tipo === 'noche' ? '#141a14' : '#45522e') + encina(1050, 620, 0.45) + encina(420, 630, 0.5);
    if (tipo === 'lluvia') s += lluvia(8);
    return s;
  }
  function aldea(tipo) {
    const [lejos, , ll1, ll2] = tonosTierra[tipo];
    const pared = tipo === 'noche' ? '#4a5064' : tipo === 'tarde' ? '#d8b49a' : '#ece4d2';
    const tejado = tipo === 'noche' ? '#3a2a2c' : '#a2553a';
    let s = exterior(tipo) + colinas(520, lejos, 40, 7, 0.8) + llanura(640, ll1, ll2, false);
    s += iglesia(1150, 640, 0.9, tipo === 'noche' ? '#555a6e' : '#d9cdb4');
    s += casa(80, 660, 220, 150, pared, tejado) + casa(330, 650, 180, 130, pared, tejado) + casa(540, 670, 260, 170, pared, tejado) + casa(1320, 680, 240, 160, pared, tejado);
    if (tipo === 'noche') s += '<rect x="608" y="560" width="30" height="30" fill="#ffcf7a" opacity="0.7"/>';
    return s;
  }

  const F = {
    negro: () => svg(`<rect width="${W}" height="${H}" fill="#000"/>`),
    titulo: () => svg(exterior('tarde') + colinas(600, '#2a1c22', 50, 3) + molino(380, 610, 0.9, 12, '#3a2a2e', '#2a1e22', '#1e1418') + molino(620, 590, 0.65, 40, '#3a2a2e', '#2a1e22', '#1e1418') + molino(1420, 620, 0.75, 70, '#3a2a2e', '#2a1e22', '#1e1418') + llanura(640, '#2a1c22', '#120c10', false)),
    camino: () => svg(mancha('dia', true)),
    mancha: () => svg(mancha('dia', false)),
    mancha_alba: () => svg(mancha('alba', true)),
    camino_lluvia: () => svg(mancha('lluvia', true)),
    corral_alba: () => svg(exterior('alba') + llanura(640, '#6e5c5a', '#3e302e', false) + `<rect x="0" y="380" width="${W}" height="300" fill="#a98f74"/><rect x="0" y="380" width="${W}" height="18" fill="#7a6250"/>` + '<rect x="640" y="430" width="200" height="250" fill="#5a3c24"/><rect x="650" y="440" width="85" height="230" fill="#6b4a2e"/><rect x="745" y="440" width="85" height="230" fill="#6b4a2e"/><circle cx="728" cy="560" r="6" fill="#2a1a10"/>' + encina(1300, 380, 0.9, '#3a3a30')),
    molinos: () => svg(exterior('dia') + colinas(560, '#b9a26a', 50, 2) + molino(260, 540, 0.75, 15) + molino(520, 520, 0.6, 50) + molino(760, 500, 0.5, 5) + molino(1060, 520, 0.85, 30) + molino(1380, 545, 0.7, 65) + bruma(565, '#eadfbd') + llanura(580, '#d6bf86', '#9b8350') + matojos(580, 17) + encina(140, 760, 0.9) + roca(1240, 820, 0.7, '#a08a5c')),
    venta_tarde: () => svg(exterior('tarde') + colinas(560, '#6b4a3a', 40, 6) + llanura(620, '#9a6a44', '#5a3c2a', false) + `<g>${casa(820, 640, 560, 230, '#d8b49a', '#8a3c2a', false)}<path d="M1060 640 v-120 a40 40 0 0 1 80 0 v120 Z" fill="#3e2a1d"/><rect x="1240" y="470" width="44" height="44" fill="#ffcf7a" opacity="0.7"/><rect x="900" y="470" width="44" height="44" fill="#ffcf7a" opacity="0.6"/><rect x="1150" y="400" width="10" height="70" fill="#3e2a1d"/><rect x="1110" y="400" width="90" height="30" fill="#c8a46a"/></g>` + '<g transform="translate(600 660)"><rect x="-50" y="-60" width="100" height="60" fill="#8a7a66"/><rect x="-60" y="-70" width="120" height="14" fill="#6a5a48"/><rect x="-44" y="-150" width="8" height="90" fill="#4a3324"/><rect x="36" y="-150" width="8" height="90" fill="#4a3324"/><rect x="-50" y="-158" width="100" height="10" fill="#4a3324"/></g>'),
    venta_noche: () => svg(exterior('noche') + llanura(600, '#262d3c', '#151a26', false) + `<rect x="0" y="420" width="${W}" height="200" fill="#3a3a48"/><rect x="0" y="420" width="${W}" height="14" fill="#2a2a36"/>` + casa(1100, 620, 460, 260, '#4a5064', '#2a2028', false) + '<rect x="1300" y="470" width="40" height="40" fill="#ffcf7a" opacity="0.75"/>' + '<g transform="translate(560 700)"><rect x="-150" y="-60" width="300" height="60" fill="#55505a"/><rect x="-160" y="-70" width="320" height="14" fill="#3e3a44"/><rect x="-140" y="-60" width="280" height="10" fill="#2a3550" opacity="0.8"/></g><g transform="translate(240 700)"><rect x="-60" y="-80" width="120" height="80" fill="#4a4652"/><rect x="-70" y="-90" width="140" height="14" fill="#3a3640"/><rect x="-54" y="-200" width="8" height="110" fill="#2a2228"/><rect x="46" y="-200" width="8" height="110" fill="#2a2228"/><rect x="-60" y="-208" width="120" height="10" fill="#2a2228"/></g>' + antorcha(900, 440)),
    aldea: () => svg(aldea('dia')),
    aldea_noche: () => svg(aldea('noche')),
    aldea_tarde: () => svg(aldea('tarde')),
    toboso_noche: () => svg(exterior('noche') + llanura(640, '#1e2534', '#0e121a', false) + casa(40, 680, 260, 170, '#3a4052', '#241c22') + casa(1300, 690, 280, 170, '#3a4052', '#241c22') + iglesia(820, 700, 1.45, '#454b5e', '#00000030')),
    toboso_dia: () => svg(exterior('dia') + colinas(560, '#b9a26a', 40, 11) + `<g transform="translate(1000 0) scale(0.5) translate(0 520)">${casa(0, 600, 200, 120)}${casa(230, 600, 160, 100)}${iglesia(560, 600, 0.9)}${casa(700, 600, 200, 120)}</g>` + llanura(600, '#d6bf86', '#9b8350') + camino(600) + encina(260, 820, 1.8, '#3d4a2a')),
    sierra: () => svg(exterior('gris') + montanas(520, '#6c7470', 13, 300) + bruma(520, '#cfc6ad', 140) + montanas(620, '#4f5a50', 17, 220) + bruma(640, '#cfc6ad', 80) + llanura(700, '#5e6650', '#3a4032', false) + matojos(700, 21) + roca(300, 760, 1.6) + roca(1300, 800, 2.2, '#6d675c') + roca(900, 720, 0.8) + pino(120, 720, 1.4) + pino(1480, 740, 1.6) + pino(1050, 700, 0.9)),
    bosque_noche: () => { let s = exterior('noche') + llanura(640, '#141a1c', '#080b0c', false); const r = azar(41); for (let i = 0; i < 14; i++) { const x = r() * W, w = 30 + r() * 50; s += `<rect x="${x}" y="0" width="${w}" height="${H}" fill="#0b1012" opacity="${0.6 + r() * 0.4}"/>`; } s += '<ellipse cx="800" cy="0" rx="1000" ry="260" fill="#0a0f10"/>'; return svg(s); },
    bosque_alba: () => { let s = exterior('alba') + llanura(640, '#4a4a3a', '#2a2a22', false); const r = azar(43); for (let i = 0; i < 12; i++) { const x = r() * W, w = 30 + r() * 50; s += `<rect x="${x}" y="0" width="${w}" height="${H}" fill="#2a2420" opacity="${0.7 + r() * 0.3}"/>`; } s += '<ellipse cx="800" cy="0" rx="1000" ry="220" fill="#2e3a28"/>'; return svg(s); },
    playa: () => { const g = id('m'); return svg(exterior('dia') + `<defs>${gradV(g, [[0, '#2f6f95'], [1, '#6fb0c6']])}</defs><rect y="520" width="${W}" height="200" fill="url(#${g})"/>` + '<g stroke="#e8f3f5" stroke-width="3" opacity="0.5"><line x1="100" y1="600" x2="260" y2="600"/><line x1="500" y1="640" x2="700" y2="640"/><line x1="1000" y1="580" x2="1140" y2="580"/><line x1="1300" y1="660" x2="1500" y2="660"/></g>' + '<g transform="translate(1180 540)"><path d="M-80 0 L80 0 L60 20 L-60 20 Z" fill="#3a2a1c"/><rect x="-3" y="-90" width="6" height="90" fill="#3a2a1c"/><path d="M3 -86 L60 -40 L3 -40 Z" fill="#efe6d0"/></g>' + `<rect x="0" y="420" width="420" height="110" fill="#c9b48e"/><g fill="#c9b48e">${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 42}" y="400" width="24" height="24"/>`).join('')}</g><rect x="240" y="340" width="80" height="80" fill="#bba67e"/>` + llanura(700, '#e6d3a4', '#c8ad78', false)); },
    alcana: () => svg(exterior('tarde', '') + iglesia(1240, 520, 1.1, '#6b4f4a', '#00000030') + `<rect y="500" width="${W}" height="400" fill="#7a5a48"/>` + Array.from({ length: 5 }, (_, i) => `<path d="M${i * 340 + 20} 900 V600 a130 130 0 0 1 260 0 V900 Z" fill="#3a2620"/><path d="M${i * 340 + 40} 900 V610 a110 110 0 0 1 220 0 V900 Z" fill="#5a3c30"/>`).join('') + '<path d="M60 760 L300 760 L280 700 L80 700 Z" fill="#8a2c2c"/><path d="M740 760 L980 760 L960 700 L760 700 Z" fill="#2c5a6a"/><rect x="420" y="720" width="160" height="60" fill="#c8a46a"/><rect x="440" y="700" width="40" height="30" fill="#e8dcc0"/><rect x="490" y="705" width="40" height="25" fill="#d8c8a0"/>' + suelo(800, '#6a4a3a', '#3a2620') + vela(1100, 790, 200)),
    biblioteca: () => svg(pared('#4a3020', '#2a1a10') + estanteria(40, 80, 620, 700, 5) + estanteria(940, 80, 620, 700, 9) + ventana(700, 140, 200, 280, 'noche') + suelo(780, '#3a2414', '#1e120a') + '<rect x="620" y="640" width="360" height="24" fill="#5a3a22"/><rect x="640" y="664" width="20" height="120" fill="#3a2414"/><rect x="940" y="664" width="20" height="120" fill="#3a2414"/>' + vela(720, 640, 300) + '<rect x="790" y="618" width="120" height="22" fill="#e8dcc0"/><rect x="848" y="618" width="4" height="22" fill="#b8a888"/>'),
    alcoba: () => svg(pared('#5a4a3e', '#2e241e') + ventana(1180, 160, 220, 300, 'dia') + '<g opacity="0.25"><path d="M1180 160 L1400 160 L1000 900 L640 900 Z" fill="#fff4d6"/></g>' + suelo(760, '#4a3a2e', '#241a14') + '<rect x="420" y="320" width="20" height="460" fill="#3a2414"/><rect x="980" y="320" width="20" height="460" fill="#3a2414"/><rect x="400" y="300" width="620" height="40" fill="#6a2a24"/><path d="M420 340 L520 340 L470 720 L420 720 Z" fill="#7a3a30"/><path d="M1000 340 L900 340 L950 720 L1000 720 Z" fill="#7a3a30"/><rect x="440" y="600" width="540" height="140" fill="#e8dcc8"/><rect x="440" y="580" width="540" height="40" fill="#d8ccb8"/><rect x="460" y="560" width="140" height="50" fill="#f4ecd8"/>' + '<rect x="230" y="200" width="10" height="70" fill="#3a2a1a"/><rect x="210" y="218" width="50" height="10" fill="#3a2a1a"/>'),
    venta2: () => svg(pared('#3e2a1e', '#22160e') + viga(80) + viga(260) + '<g stroke="#2a1a10" stroke-width="4">' + Array.from({ length: 16 }, (_, i) => `<line x1="${i * 100 + 50}" y1="300" x2="${i * 100 + 50}" y2="760"/>`).join('') + '</g>' + suelo(760, '#3a2616', '#1a0f08') + '<rect x="480" y="620" width="640" height="28" fill="#6a4426"/><rect x="510" y="648" width="22" height="130" fill="#3a2414"/><rect x="1070" y="648" width="22" height="130" fill="#3a2414"/>' + vela(800, 620, 340) + '<rect x="640" y="590" width="36" height="30" fill="#7a5a3a"/><rect x="900" y="596" width="60" height="24" fill="#c8b48a"/>'),
    palacio: () => svg(pared('#5a1e1e', '#2a0c0c') + Array.from({ length: 4 }, (_, i) => `<rect x="${i * 440 + 60}" y="80" width="300" height="560" fill="#7a2a24"/><rect x="${i * 440 + 80}" y="100" width="260" height="520" fill="none" stroke="#d8b060" stroke-width="6"/><circle cx="${i * 440 + 210}" cy="360" r="60" fill="none" stroke="#d8b060" stroke-width="6"/>`).join('') + Array.from({ length: 5 }, (_, i) => `<rect x="${i * 440 - 30}" y="40" width="60" height="700" fill="#cfc2a6"/><rect x="${i * 440 - 40}" y="30" width="80" height="30" fill="#b8a88a"/>`).join('') + suelo(740, '#6a5a48', '#2a2018', 1)),
    barataria: () => svg(pared('#7a6a54', '#4a3e30') + ventana(680, 90, 240, 260, 'dia') + '<g opacity="0.2"><path d="M680 90 L920 90 L1100 900 L500 900 Z" fill="#fff4d6"/></g>' + suelo(720, '#5a4632', '#2e2418', 1) + '<rect x="500" y="560" width="600" height="160" fill="#4a3220"/><rect x="480" y="540" width="640" height="30" fill="#6a4a2e"/><rect x="720" y="380" width="160" height="170" fill="#5a1e1e"/><rect x="740" y="360" width="120" height="30" fill="#d8b060"/>'),
    barataria_noche: () => svg(pared('#2a2420', '#120e0c') + ventana(680, 90, 240, 260, 'noche') + suelo(720, '#2a2018', '#0e0a08', 1) + '<rect x="500" y="560" width="600" height="160" fill="#2a1c12"/><rect x="480" y="540" width="640" height="30" fill="#3a2a1a"/>' + antorcha(260, 340) + antorcha(1340, 340)),
    tinta: () => svg(`<rect width="${W}" height="${H}" fill="#120c18"/>` + renglones('#b8a8d8', 0.08) + salpicaduras(91, '#05030a') + salpicaduras(13, '#2a1a3a', 12)),
    nuncio: () => svg(pared('#3a3630', '#1a1814') + '<g stroke="#00000040" stroke-width="3">' + Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${i * 70 + 30}" x2="${W}" y2="${i * 70 + 30}"/>`).join('') + '</g>' + '<rect x="660" y="140" width="280" height="220" fill="#1a2438"/>' + Array.from({ length: 6 }, (_, i) => `<rect x="${670 + i * 50}" y="140" width="12" height="220" fill="#2a2a2a"/>`).join('') + suelo(740, '#3a3428', '#1a1610') + '<ellipse cx="400" cy="800" rx="260" ry="40" fill="#8a7a4a"/>' + salpicaduras(55, '#0a0612', 8)),
    espetera: () => svg(pared('#2a2018', '#0e0a06') + '<g opacity="0.35"><path d="M700 0 L900 0 L1100 900 L500 900 Z" fill="#fff0c8"/></g><rect x="460" y="220" width="680" height="34" fill="#5a3a20"/>' + Array.from({ length: 6 }, (_, i) => `<path d="M${520 + i * 110} 254 v40 a14 14 0 0 1 -14 14" fill="none" stroke="#9a8a6a" stroke-width="5"/>`).join('') + '<line x1="800" y1="254" x2="800" y2="400" stroke="#c8c0a8" stroke-width="2"/><g transform="translate(800 400) rotate(18)"><path d="M0 0 C 30 40 40 140 10 300 C 4 320 -4 320 -6 300 C -30 140 -20 40 0 0 Z" fill="#efe6d0"/><path d="M0 0 L2 320" stroke="#8a7a5a" stroke-width="3"/><path d="M-4 300 L2 360 L6 300 Z" fill="#2a1a10"/></g>' + suelo(780, '#2a1e14', '#0e0a06')),
    campo_pastoril: () => { let s = exterior('dia') + colinas(520, '#7a9a5a', 70, 23) + colinas(600, '#6a8a4a', 50, 29) + llanura(660, '#7d9a52', '#4e6a34', false) + matojos(660, 23, '#e8f0c0', '#1e2a10'); const r = azar(61); for (let i = 0; i < 18; i++) { const x = r() * W, y = 680 + r() * 180; s += `<g transform="translate(${x} ${y})"><ellipse rx="26" ry="16" fill="#f0ece0"/><circle cx="24" cy="-6" r="8" fill="#3a3430"/></g>`; } return svg(s + encina(1300, 640, 1.2, '#3a5a2a')); },
  };

  return (nombre) => (F[nombre] || F.negro)();
})();

// ───────── Fondos en pixel art ─────────
// Cada fondo SVG se pinta a 400×225 (un píxel del dibujo = 4 de pantalla, como los sprites)
// y se le aplica un tramado ordenado (Bayer 4×4) que convierte los degradados en bandas
// punteadas, al estilo de los juegos clásicos. El resultado se guarda para no repetirlo.
window.FONDO_PIXEL = (() => {
  const W = 400, H = 225, NIVELES = 20, FUERZA = 0.45;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const cache = new Map();
  function tramar(ctx) {
    const d = ctx.getImageData(0, 0, W, H), a = d.data, paso = 255 / (NIVELES - 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4, t = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * paso * FUERZA;
      for (let k = 0; k < 3; k++) a[o + k] = Math.round((a[o + k] + t) / paso) * paso;
    }
    ctx.putImageData(d, 0, 0);
  }
  function generar(nombre) {
    const svg = FONDOS(nombre).replace('<svg ', `<svg width="${W * 4}" height="${H * 4}" `);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return img.decode().then(() => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, W, H);
      try { tramar(ctx); } catch { /* el navegador no deja leer el lienzo: se queda sin tramar */ }
      return c.toDataURL();
    });
  }
  // Devuelve una promesa con la imagen (data URL). Si algo falla, null: se usará el SVG.
  function pedir(nombre) {
    if (!cache.has(nombre)) cache.set(nombre, generar(nombre).catch(() => null));
    return cache.get(nombre);
  }
  // Prepara poco a poco los demás fondos cuando el navegador está libre
  function precargar(nombres) {
    const cola = nombres.slice();
    const sig = () => { const n = cola.shift(); if (!n) return; pedir(n).then(() => (window.requestIdleCallback || setTimeout)(sig)); };
    sig();
  }
  return { pedir, precargar };
})();

// Qué ambiente animado acompaña a cada fondo
window.AMBIENTES = {
  camino: 'dia', mancha: 'dia', molinos: 'dia', toboso_dia: 'dia', campo_pastoril: 'dia', aldea: 'dia',
  mancha_alba: 'alba', corral_alba: 'alba', aldea_tarde: 'alba', venta_tarde: 'alba', titulo: 'alba',
  venta_noche: 'noche', aldea_noche: 'noche', toboso_noche: 'noche', bosque_noche: 'luciernagas',
  camino_lluvia: 'lluvia', playa: 'mar', sierra: 'niebla', bosque_alba: 'niebla',
  biblioteca: 'vela', venta2: 'vela', alcana: 'vela', alcoba: 'polvo', espetera: 'polvo',
  palacio: 'polvo', barataria: 'polvo', barataria_noche: 'vela', tinta: 'tinta', nuncio: 'tinta',
};
