// Motor de la novela visual: lee el GUION paso a paso y lo muestra en pantalla.
'use strict';

(() => {
  const $ = (s) => document.querySelector(s);
  const el = (tag, clase, html) => { const e = document.createElement(tag); if (clase) e.className = clase; if (html != null) e.innerHTML = html; return e; };
  const CLAVE = 'quijote-linea-1605';
  const LINEA = 1.605;
  const POS = { izq: 25, centro: 50, der: 75 };

  // ───────── Progreso guardado en el navegador ─────────
  const G = (() => {
    const base = { finales: {}, glosario: {}, caps: { 0: true }, leidos: {}, hitos: {}, partidas: {}, ajustes: { vel: 26, auto: 1, soloLeido: true, sonido: true } };
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE) || '{}');
      return { ...base, ...g, ajustes: { ...base.ajustes, ...(g.ajustes || {}) } };
    } catch { return base; }
  })();
  // v2: se insertó el capítulo «El retablo de maese Pedro» en la posición 9.
  // El progreso guardado antes apunta a capítulos que se han movido un puesto.
  if ((G.version || 1) < 2) {
    const mover = (c) => (c >= 9 ? c + 1 : c);
    const caps = {}; Object.keys(G.caps).forEach((c) => { caps[mover(+c)] = true; }); G.caps = caps;
    const leidos = {}; Object.keys(G.leidos).forEach((k) => { const [c, i] = k.split(':'); leidos[`${mover(+c)}:${i}`] = 1; }); G.leidos = leidos;
    Object.values(G.partidas).forEach((P) => {
      if (!P || !P.S) return;
      P.S.c = mover(P.S.c);
      if (P.S.cruce) { try { const x = JSON.parse(P.S.cruce); x.c = mover(x.c); P.S.cruce = JSON.stringify(x); } catch { P.S.cruce = null; } }
    });
    G.version = 2;
    try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch { /* sin espacio */ }
  }
  // v3: se reordenaron las voces de tres encrucijadas (caps. III, VIII y XIII) para que la
  // verdadera no salga casi siempre en el centro. Las opciones tachadas se recuerdan por su
  // posición, así que se cambian de sitio en las partidas guardadas.
  if (G.version < 3) {
    const cambios = { 3: [0, 1], 8: [1, 2], 13: [0, 1] };
    Object.values(G.partidas).forEach((P) => {
      if (!P || !P.S || !P.S.tach) return;
      for (const [clave, lista] of Object.entries(P.S.tach)) {
        const par = cambios[clave.split(':')[0]]; if (!par) continue;
        P.S.tach[clave] = lista.map((k) => (k === par[0] ? par[1] : k === par[1] ? par[0] : k));
      }
    });
    G.version = 3;
    try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch { /* sin espacio */ }
  }
  let guardadoPendiente = null;
  const guardarGlobal = (ya) => {
    clearTimeout(guardadoPendiente);
    const f = () => { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch { /* sin espacio */ } };
    if (ya) f(); else guardadoPendiente = setTimeout(f, 400);
  };

  // Etiquetas del guion → posición
  const ETQ = {};
  GUION.forEach((cap, c) => cap.pasos.forEach((p, i) => { if (p.t === 'et') ETQ[p.id] = { c, i }; }));

  // ───────── Estado de la partida ─────────
  let S = null;
  let historial = [];
  let escribiendo = null, esperando = false, bloqueo = false;
  let auto = false, saltar = false, saltarTecla = false, timerAuto = null;
  let textoActual = '', ocultaUI = false;
  // gen cambia al empezar, cargar o salir: así los temporizadores de una partida anterior ya no hacen nada
  let gen = 0;
  const tarde = (fn, ms) => { const g = gen; return setTimeout(() => { if (g === gen && S) fn(); }, ms); };

  // entera: la lectura empezó en el prólogo (si no, no puede ser «perfecta»)
  const nuevaS = (c) => ({ c, i: 0, actual: 0, entera: c === 0, div: c === 0 ? null : LINEA, cic: 0, escena: { fondo: 'negro', actores: {}, obj: null, congelado: false }, tach: {}, cruce: null });

  // ───────── Sonido (sintetizado, muy suave) ─────────
  let audio = null;
  function sonar(tipo) {
    if (!G.ajustes.sonido) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
      o.connect(g); g.connect(audio.destination);
      const conf = { elegir: ['triangle', 660, 880, 0.08, 0.25], tinta: ['sawtooth', 120, 40, 0.06, 0.7], fiel: ['square', 1400, 1400, 0.02, 0.05], pagina: ['triangle', 420, 300, 0.05, 0.18], fin: ['sine', 330, 220, 0.09, 1.4] }[tipo];
      if (!conf) return;
      const [forma, f1, f2, vol, dur] = conf;
      o.type = forma; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur);
    } catch { /* sin audio */ }
  }

  // ───────── Escalado del escenario ─────────
  function ajustarTamano() {
    const k = Math.min(innerWidth / 1600, innerHeight / 900);
    document.documentElement.style.setProperty('--k', k);
  }
  addEventListener('resize', ajustarTamano);

  // ───────── Fondo, actores, objeto ─────────
  let capaFondo = 0, fondoPedido = 0, fondoActual = null;
  // El fondo en pixel art se prepara aparte (FONDO_PIXEL); mientras tanto se queda el anterior.
  function ponerFondo(id, fundido) {
    const turno = ++fondoPedido;
    FONDO_PIXEL.pedir(id).then((url) => {
      if (turno !== fondoPedido) return; // ya se ha pedido otro fondo
      const capas = document.querySelectorAll('.fondo-capa');
      const nueva = capas[1 - capaFondo], vieja = capas[capaFondo];
      nueva.innerHTML = url ? `<img class="fondo-img" src="${url}" alt="">` : FONDOS(id);
      nueva.classList.toggle('sin-transicion', !fundido);
      nueva.classList.add('visible'); vieja.classList.remove('visible'); capaFondo = 1 - capaFondo;
      if (!fundido) requestAnimationFrame(() => requestAnimationFrame(() => nueva.classList.remove('sin-transicion')));
      fondoActual = id;
      AMBIENTE.poner(id);
    });
  }
  const pintarFondo = (fundido) => { if (S.escena.fondo !== fondoActual || !fundido) ponerFondo(S.escena.fondo, fundido); };
  function pintarActores() {
    const cont = $('#actores');
    const actuales = S.escena.actores;
    cont.querySelectorAll('.actor').forEach((a) => {
      if (!(a.dataset.id in actuales)) { a.classList.add('saliendo'); setTimeout(() => a.remove(), 450); a.dataset.id = '__fuera'; }
    });
    for (const [pid, pos] of Object.entries(actuales)) {
      const P = PERSONAJES[pid]; if (!P || !P.sprite) continue;
      let a = cont.querySelector(`.actor[data-id="${pid}"]`);
      if (!a) {
        // Cada actor: su sombra en el suelo y el dibujo (que respira un poco)
        a = el('div', 'actor entrando', `<div class="actor-sombra"></div><img class="actor-img" src="assets/personajes/${P.sprite}.png" alt="${P.nombre}">`);
        a.dataset.id = pid;
        a.style.setProperty('--retraso', (-Math.random() * 4).toFixed(2) + 's');
        a.classList.add(pos === 'der' ? 'desde-der' : pos === 'izq' ? 'desde-izq' : 'desde-abajo');
        cont.appendChild(a);
        requestAnimationFrame(() => requestAnimationFrame(() => a.classList.remove('entrando')));
      }
      const girar = (pos === 'der' && P.mira === 'der') || (pos === 'izq' && P.mira === 'izq');
      a.style.left = POS[pos] + '%';
      a.style.setProperty('--alto', P.alto || 66);
      a.style.setProperty('--pie', P.pie || 0.933);
      a.style.setProperty('--giro', girar ? -1 : 1);
    }
  }
  function marcarHablante(pid) {
    const enEscena = !!pid && pid in S.escena.actores;
    document.querySelectorAll('#actores .actor').forEach((a) => {
      a.classList.toggle('callado', enEscena && a.dataset.id !== pid);
      a.classList.toggle('hablando', enEscena && a.dataset.id === pid);
    });
  }
  function pintarObjeto() {
    const o = $('#objeto');
    if (S.escena.obj) { o.innerHTML = `<img src="assets/objetos/${S.escena.obj}.png" alt="">`; o.classList.add('visible'); }
    else o.classList.remove('visible');
  }
  function pintarEscena() {
    pintarFondo(false);
    $('#actores').innerHTML = '';
    pintarActores(); pintarObjeto();
    document.body.classList.toggle('congelado', !!S.escena.congelado);
    ponerFiel(S.div, false);
  }

  // ───────── El Fiel de Cide Hamete (medidor) ─────────
  let timerFiel = null;
  function textoFiel(v) { return v == null ? '-.------' : v.toFixed(6); }
  function ponerFiel(v, animar = true) {
    S && (S.div = v);
    const caja = $('#fiel-digitos');
    const final = textoFiel(v);
    $('#fiel').classList.toggle('apocrifo', v != null && v >= 1.609);
    $('#fiel').classList.toggle('vacio', v === 0);
    clearInterval(timerFiel);
    const pintar = (txt) => { caja.innerHTML = [...txt].map((ch) => ch === '.' ? '<span class="punto">.</span>' : `<span class="cifra">${ch}</span>`).join(''); };
    if (!animar) { pintar(final); return; }
    let n = 0;
    timerFiel = setInterval(() => {
      n++;
      if (n > 14) { clearInterval(timerFiel); pintar(final); return; }
      pintar([...final].map((ch, i) => ch === '.' || i < n / 2.2 ? ch : '0123456789'[(Math.random() * 10) | 0]).join(''));
      if (n % 3 === 0) sonar('fiel');
    }, 45);
  }
  const lineaFiel = () => LINEA + S.cic;

  // ───────── Avisos ─────────
  function aviso(html) {
    const caja = $('#avisos');
    const a = el('div', 'aviso', html);
    caja.appendChild(a);
    while (caja.children.length > 3) caja.firstElementChild.remove();
    setTimeout(() => a.classList.add('fuera'), 3200);
    setTimeout(() => a.remove(), 3800);
  }
  // Varias notas que se abren a la vez salen en un solo aviso
  function desbloquearGlosas(ids) {
    const nuevas = ids.filter((gid) => GLOSARIO[gid] && !G.glosario[gid]);
    if (!nuevas.length) return;
    nuevas.forEach((gid) => { G.glosario[gid] = true; });
    guardarGlobal();
    const nombres = nuevas.map((gid) => `<b>${GLOSARIO[gid][0]}</b>`).join(' · ');
    aviso(`<img src="assets/ui/menu_cuaderno.png" alt=""> <span>${nuevas.length > 1 ? 'Notas' : 'Nota'} al cuaderno: ${nombres}</span>`);
  }

  // ───────── Bucle principal ─────────
  function avanzar() {
    clearTimeout(timerAuto);
    esperando = false;
    for (;;) {
      const p = GUION[S.c].pasos[S.i];
      if (!p || p.t === 'fincap') { siguienteCapitulo(); return; }
      S.actual = S.i; S.i++;
      switch (p.t) {
        case 'n': case 'd': mostrarTexto(p); return;
        case 'fondo': S.escena.fondo = p.id; pintarFondo(true); break;
        case 'entra': S.escena.actores[p.p] = p.pos; pintarActores(); break;
        case 'sale': delete S.escena.actores[p.p]; pintarActores(); break;
        case 'salen': S.escena.actores = {}; pintarActores(); break;
        case 'obj': S.escena.obj = p.id; pintarObjeto(); break;
        case 'glosa': desbloquearGlosas(p.ids); break;
        case 'hito':
          if (!G.hitos[p.id]) { G.hitos[p.id] = true; guardarGlobal(); aviso(`<img src="assets/logros/${HITOS[p.id][1]}.png" alt=""> Hito: <b>${HITOS[p.id][0]}</b>`); }
          break;
        case 'div': ponerFiel(p.v === '?' ? null : lineaFiel()); break;
        case 'fx': efecto(p.id); break;
        case 'voces': mostrarVoces(p); return;
        case 'rel': relectura(); return;
        case 'fin': mostrarFin(p.id); return;
        default: break; // 'et'
      }
    }
  }

  function siguienteCapitulo() {
    if (S.c + 1 >= GUION.length) { volverAlTitulo(); return; }
    S.c++; S.i = 0; S.actual = 0; S.cruce = null;
    S.escena.actores = {}; S.escena.obj = null;
    pintarActores(); pintarObjeto();
    iniciarCapitulo();
  }

  function iniciarCapitulo() {
    G.caps[S.c] = true; guardarGlobal();
    guardarPartida('auto');
    mostrarCartel(GUION[S.c], () => avanzar());
  }

  // ───────── Texto ─────────
  function formatoRef(ref) {
    const [parte, cap] = ref.split('-');
    return `❦ Texto de Cervantes · ${parte === 'I' ? 'Primera' : 'Segunda'} parte, cap. ${cap}`;
  }
  function mostrarTexto(p) {
    const clave = `${S.c}:${S.actual}`;
    const yaLeido = !!G.leidos[clave];
    G.leidos[clave] = 1; guardarGlobal();
    const P = p.t === 'd' ? (PERSONAJES[p.p] || { nombre: p.p }) : null;
    const nombre = p.nombre || (P && P.nombre) || '';
    const caja = $('#caja');
    caja.className = 'caja' + (p.t === 'n' ? ' narracion' : '') + (p.p ? ' de-' + p.p : '');
    $('#nombre').textContent = nombre;
    $('#nombre').style.color = (P && P.color) || '';
    $('#nombre').hidden = !nombre;
    const retrato = P && P.retrato && (!p.nombre || p.p !== 'alonso') ? P.retrato : null;
    $('#retrato').innerHTML = retrato ? `<img src="assets/retratos/${retrato}.png" alt="">` : '';
    $('#retrato').hidden = !retrato;
    $('#cita').textContent = p.ref ? formatoRef(p.ref) : '';
    $('#cita').hidden = !p.ref;
    marcarHablante(p.t === 'd' ? p.p : null);
    $('#lector').textContent = (nombre ? nombre + ': ' : '') + p.x;
    historial.push({ nombre, x: p.x, ref: p.ref });
    if (historial.length > 300) historial.shift();
    escribir(p.x, yaLeido);
  }

  function escribir(texto, yaLeido) {
    clearInterval(escribiendo);
    textoActual = texto;
    const t = $('#texto');
    $('#sigue').classList.remove('visible');
    const vel = G.ajustes.vel;
    const deprisa = saltar || saltarTecla;
    if (deprisa && !yaLeido && G.ajustes.soloLeido) { pararSaltar(); }
    if (vel <= 0 || ((saltar || saltarTecla) && (yaLeido || !G.ajustes.soloLeido))) { t.textContent = texto; terminarTexto(yaLeido); return; }
    let n = 0;
    t.textContent = '';
    escribiendo = setInterval(() => {
      n += 1;
      t.textContent = texto.slice(0, n);
      if (n >= texto.length) { clearInterval(escribiendo); escribiendo = null; terminarTexto(yaLeido); }
    }, vel);
    textoYaLeido = yaLeido;
  }
  let textoYaLeido = false;
  function completarTexto() {
    if (!escribiendo) return;
    const ya = textoYaLeido;
    clearInterval(escribiendo); escribiendo = null;
    $('#texto').textContent = textoActual;
    terminarTexto(ya);
  }
  function terminarTexto(yaLeido) {
    esperando = true;
    $('#sigue').classList.add('visible');
    if ((saltar || saltarTecla) && (yaLeido || !G.ajustes.soloLeido)) { timerAuto = tarde(avanzar, 35); return; }
    if (auto) timerAuto = tarde(avanzar, (900 + textoActual.length * 32) / G.ajustes.auto);
  }

  function pulsar() {
    if (bloqueo || hayModal() || !S || ocultaUI) { if (ocultaUI) alternarUI(); return; }
    if (escribiendo) { completarTexto(); return; }
    if (esperando) { sonar('pagina'); avanzar(); }
  }

  // ───────── Efectos ─────────
  function efecto(fx) {
    const esc = $('#escenario');
    const capa = $('#efecto');
    switch (fx) {
      case 'temblor': esc.classList.remove('temblor'); void esc.offsetWidth; esc.classList.add('temblor'); break;
      case 'destello': capa.className = ''; void capa.offsetWidth; capa.className = 'destello'; break;
      case 'oscuro': capa.className = ''; void capa.offsetWidth; capa.className = 'oscuro'; break;
      case 'tinta': capa.className = ''; void capa.offsetWidth; capa.className = 'tinta'; sonar('tinta'); $('#fiel').classList.add('tembloroso'); setTimeout(() => $('#fiel').classList.remove('tembloroso'), 1200); break;
      case 'congelar': S.escena.congelado = true; document.body.classList.add('congelado'); break;
      case 'descongelar': S.escena.congelado = false; document.body.classList.remove('congelado'); break;
      default: break;
    }
  }

  // ───────── Cartel de capítulo ─────────
  function mostrarCartel(cap, alAcabar) {
    bloqueo = true;
    const c = $('#cartel');
    const lugar = cap.lugar ? `<div class="cartel-lugar"><img src="assets/lugares/lugar_${cap.lugar}.png" alt=""> ${LUGARES[cap.lugar]}</div>` : '<div class="cartel-lugar">❦</div>';
    c.innerHTML = `<div class="cartel-marco"><div class="cartel-num">${cap.num}</div><div class="cartel-titulo">${cap.titulo}</div><img class="cartel-divisor" src="assets/ui/divisor_noche.png" alt=""><div class="cartel-ref">${cap.ref}</div>${lugar}</div>`;
    c.classList.add('visible');
    sonar('fin');
    let hecho = false;
    const cerrar = () => {
      if (hecho) return; hecho = true;
      c.classList.remove('visible'); c.onclick = null;
      tarde(() => { bloqueo = false; alAcabar(); }, 450);
    };
    c.onclick = (e) => { e.stopPropagation(); cerrar(); };
    tarde(cerrar, saltar || saltarTecla ? 500 : 3200);
  }

  // ───────── Las tres voces (encrucijada) ─────────
  function mostrarVoces(p) {
    bloqueo = true;
    pararSaltar(); pararAuto();
    const copia = { ...S, cruce: null, i: S.actual };
    S.cruce = JSON.stringify(copia);
    guardarPartida('auto');
    const clave = `${S.c}:${S.actual}`;
    const tachadas = S.tach[clave] || [];
    const v = $('#voces');
    v.innerHTML = '';
    v.appendChild(el('div', 'voces-pregunta', p.q));
    const fila = el('div', 'voces-fila');
    p.ops.forEach((op, k) => {
      const VZ = VOCES[op.voz];
      const b = el('button', `voz voz-${op.voz}` + (tachadas.includes(k) ? ' tachada' : ''));
      b.style.setProperty('--i', k);
      b.innerHTML = `<span class="voz-tecla">${k + 1}</span><span class="voz-retrato"><img src="assets/retratos/${VZ.retrato}.png" alt=""></span><span class="voz-nombre"><img src="assets/ui/${VZ.icono}.png" alt=""> ${VZ.nombre}</span><span class="voz-texto">${op.x}</span>${tachadas.includes(k) ? '<span class="voz-sello">Línea apócrifa ya leída</span>' : ''}`;
      b.onclick = (e) => { e.stopPropagation(); elegir(p, k); };
      fila.appendChild(b);
    });
    v.appendChild(fila);
    v.classList.add('visible');
    v._p = p;
    $('#lector').textContent = `Encrucijada. ${p.q} Elige una voz con las teclas 1, 2 o 3.`;
  }
  function elegir(p, k) {
    const v = $('#voces');
    if (!v.classList.contains('visible')) return;
    const op = p.ops[k];
    v.classList.remove('visible'); v._p = null;
    bloqueo = false;
    sonar('elegir');
    historial.push({ nombre: VOCES[op.voz].nombre, x: '➤ ' + op.x, eleccion: true });
    if (op.ok) { avanzar(); return; }
    const clave = `${S.c}:${S.actual}`;
    S.tach[clave] = [...new Set([...(S.tach[clave] || []), k])];
    efecto('tinta');
    ponerFiel(op.div);
    const destino = ETQ[op.ir];
    S.c = destino.c; S.i = destino.i;
    tarde(avanzar, 500);
  }
  function relectura() {
    bloqueo = true;
    pararSaltar(); pararAuto();
    const r = $('#relectura');
    r.innerHTML = '<div>La tinta se retira…</div><small>El segundo autor vuelve atrás en el cartapacio.</small>';
    r.classList.add('visible');
    sonar('tinta');
    tarde(() => {
      volverACruce(true);
      r.classList.remove('visible');
    }, 1900);
  }
  function volverACruce(cicatriz) {
    if (!S.cruce) { volverAlTitulo(); return; }
    const guardar = { tach: S.tach, cic: S.cic + (cicatriz ? 0.000071 : 0), cruce: S.cruce };
    const snap = JSON.parse(S.cruce);
    S = { ...snap, ...guardar };
    if (S.div != null) S.div = lineaFiel();
    pintarEscena();
    bloqueo = false;
    avanzar();
  }

  // ───────── Finales ─────────
  function mostrarFin(fid) {
    bloqueo = true;
    pararSaltar(); pararAuto();
    const F = FINALES[fid];
    const nuevo = !G.finales[fid];
    G.finales[fid] = true;
    // Tras el final verdadero la lectura ha terminado: «Continuar» ya no tiene sentido.
    if (fid === 'verdadero') delete G.partidas.auto;
    guardarGlobal(true);
    const verdadero = fid === 'verdadero';
    const linea = verdadero ? textoFiel(lineaFiel()) : F.linea;
    ponerFiel(verdadero ? lineaFiel() : parseFloat(F.linea));
    const perfecta = verdadero && S.cic === 0 && S.entera !== false;
    sonar('fin');
    const f = $('#fin');
    f.className = verdadero ? 'visible verdadero' : 'visible';
    f.innerHTML = `
      <div class="fin-rayos"></div>
      <div class="fin-tipo">${F.tipo}${nuevo ? ' · nuevo' : ''}</div>
      <img class="fin-icono" src="assets/logros/${F.icono}.png" alt="">
      <div class="fin-titulo">${F.titulo}</div>
      <div class="fin-linea">Línea ${linea}${perfecta ? ' · lectura perfecta' : ''}</div>
      <p class="fin-texto">${F.texto}</p>
      ${verdadero ? `<p class="fin-creditos">Basado en <i>El ingenioso hidalgo don Quijote de la Mancha</i> (1605) y su <i>Segunda parte</i> (1615), de Miguel de Cervantes.<br>Las citas marcadas con ❦ son texto original de la novela.<br>Finales descubiertos: ${Object.keys(G.finales).length} de ${ORDEN_FINALES.length}.</p>` : ''}
      <div class="fin-botones"></div>`;
    const bot = f.querySelector('.fin-botones');
    if (!verdadero && S.cruce) {
      const b = el('button', 'boton primario', 'Volver a la encrucijada');
      b.onclick = (e) => { e.stopPropagation(); f.className = ''; volverACruce(true); };
      bot.appendChild(b);
    }
    const t = el('button', 'boton', 'Volver al título');
    t.onclick = (e) => {
      e.stopPropagation(); f.className = '';
      // «Continuar» llevará de vuelta a la encrucijada, no a este final
      if (S.cruce && !verdadero) { S = { ...JSON.parse(S.cruce), tach: S.tach, cic: S.cic + 0.000071, cruce: S.cruce }; guardarPartida('auto'); }
      volverAlTitulo();
    };
    bot.appendChild(t);
  }

  // ───────── Auto / saltar / ocultar ─────────
  function pararAuto() { auto = false; clearTimeout(timerAuto); $('#b-auto').classList.remove('activo'); }
  function pararSaltar() { saltar = false; $('#b-saltar').classList.remove('activo'); }
  function alternarAuto() {
    auto = !auto; $('#b-auto').classList.toggle('activo', auto);
    if (auto) { pararSaltar(); if (esperando && !bloqueo) avanzar(); }
    else clearTimeout(timerAuto);
  }
  function alternarSaltar() {
    saltar = !saltar; $('#b-saltar').classList.toggle('activo', saltar);
    if (saltar) { auto = false; $('#b-auto').classList.remove('activo'); if (escribiendo) completarTexto(); else if (esperando && !bloqueo) avanzar(); }
  }
  function alternarUI() { ocultaUI = !ocultaUI; document.body.classList.toggle('ui-oculta', ocultaUI); }

  // ───────── Guardar / cargar ─────────
  function guardarPartida(hueco) {
    if (!S) return;
    const copia = JSON.parse(JSON.stringify(S));
    if (hueco !== 'auto' || copia.i !== 0) copia.i = copia.actual;
    const ultimo = historial.filter((h) => !h.eleccion).slice(-1)[0];
    G.partidas[hueco] = { S: copia, hist: historial.slice(-80), fecha: new Date().toISOString(), cap: `${GUION[S.c].num} · ${GUION[S.c].titulo}`, texto: ultimo ? ultimo.x.slice(0, 90) : '' };
    guardarGlobal(true);
  }
  function cargarPartida(hueco) {
    const P = G.partidas[hueco]; if (!P) return;
    cerrarModal();
    limpiarPantalla();
    S = JSON.parse(JSON.stringify(P.S));
    historial = (P.hist || []).slice();
    entrarAlJuego();
    pintarEscena();
    if (S.i === 0) iniciarCapitulo(); else avanzar();
  }

  // ───────── Ventanas (modales) ─────────
  const hayModal = () => $('#modal').classList.contains('visible');
  function abrirModal(titulo, contenido, clase = '', icono = '') {
    pararAuto();
    const m = $('#modal');
    m.className = 'visible ' + clase;
    m.innerHTML = '';
    const caja = el('div', 'modal-caja');
    const cab = el('div', 'modal-cab', `<span>${icono ? `<img src="assets/ui/${icono}.png" alt="">` : ''}${titulo}</span>`);
    const x = el('button', 'modal-cerrar', '<img src="assets/ui/ui_cerrar.png" alt="Cerrar">');
    x.onclick = cerrarModal; cab.appendChild(x);
    caja.appendChild(cab);
    const cuerpo = el('div', 'modal-cuerpo'); cuerpo.appendChild(contenido);
    caja.appendChild(cuerpo);
    m.appendChild(caja);
    m.onclick = (e) => { if (e.target === m) cerrarModal(); };
    x.setAttribute('aria-label', 'Cerrar');
    caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', titulo.replace(/<[^>]+>/g, ''));
    focoPrevio = document.activeElement;
    x.focus({ preventScroll: true });
  }
  let focoPrevio = null;
  function cerrarModal() {
    $('#modal').className = ''; $('#modal').innerHTML = '';
    if (focoPrevio && focoPrevio.focus && document.contains(focoPrevio)) focoPrevio.focus({ preventScroll: true });
    focoPrevio = null;
  }

  function verHistorial() {
    const c = el('div', 'historial');
    if (!historial.length) c.appendChild(el('p', 'vacio', 'Todavía no hay nada que releer.'));
    historial.forEach((h) => {
      const l = el('div', 'hist-linea' + (h.eleccion ? ' eleccion' : ''));
      l.innerHTML = `${h.nombre ? `<b>${h.nombre}</b>` : ''}<span>${h.x}</span>${h.ref ? `<small>${formatoRef(h.ref)}</small>` : ''}`;
      c.appendChild(l);
    });
    abrirModal('Historial', c, 'oscuro');
    requestAnimationFrame(() => { const cu = $('#modal .modal-cuerpo'); cu.scrollTop = cu.scrollHeight; });
  }

  function verCuaderno() {
    const c = el('div', 'cuaderno');
    const lista = el('div', 'cuaderno-lista');
    const def = el('div', 'cuaderno-def', '<p class="vacio">Elige una palabra. Las notas se desbloquean al leer.</p>');
    const ids = Object.keys(GLOSARIO);
    const total = ids.filter((k) => G.glosario[k]).length;
    ids.forEach((k) => {
      const ok = G.glosario[k];
      const b = el('button', 'cuaderno-item' + (ok ? '' : ' bloqueado'), ok ? GLOSARIO[k][0] : '· · ·');
      b.disabled = !ok;
      b.onclick = () => {
        lista.querySelectorAll('.activo').forEach((x) => x.classList.remove('activo'));
        b.classList.add('activo');
        def.innerHTML = `<h3>${GLOSARIO[k][0]}</h3><img src="assets/ui/divisor_pergamino.png" alt=""><p>${GLOSARIO[k][1]}</p>`;
      };
      lista.appendChild(b);
    });
    c.append(lista, def);
    abrirModal(`Cuaderno del segundo autor · ${total}/${ids.length}`, c, 'pergamino', 'menu_cuaderno');
  }

  function verPartidas(modo) {
    const c = el('div', 'partidas');
    const huecos = modo === 'cargar' ? ['auto', 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6];
    huecos.forEach((h) => {
      const P = G.partidas[h];
      const b = el('button', 'hueco' + (P ? '' : ' libre'));
      const fecha = P ? new Date(P.fecha).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '';
      b.innerHTML = `<span class="hueco-n">${h === 'auto' ? 'Auto' : h}</span>${P ? `<span class="hueco-cap">${P.cap}</span><span class="hueco-texto">${P.texto}</span><span class="hueco-fecha">${fecha}</span>` : '<span class="hueco-cap">— vacío —</span>'}`;
      if (modo === 'cargar') { b.disabled = !P; b.onclick = () => cargarPartida(h); }
      else b.onclick = () => { if (P && !confirm('¿Sobrescribir esta partida?')) return; guardarPartida(h); cerrarModal(); aviso(`<img src="assets/ui/menu_guardar.png" alt=""> Partida guardada en el hueco ${h}`); };
      c.appendChild(b);
    });
    abrirModal(modo === 'cargar' ? 'Cargar partida' : 'Guardar partida', c, 'oscuro', 'menu_guardar');
  }

  function verAjustes() {
    const A = G.ajustes;
    const c = el('div', 'ajustes');
    c.innerHTML = `
      <label>Velocidad del texto <input type="range" id="a-vel" min="0" max="60" step="2" value="${60 - A.vel}"><small>lenta · rápida (al máximo, instantáneo)</small></label>
      <label>Velocidad del modo automático <input type="range" id="a-auto" min="0.5" max="2.5" step="0.1" value="${A.auto}"><small>pausada · ágil</small></label>
      <label class="fila"><input type="checkbox" id="a-leido" ${A.soloLeido ? 'checked' : ''}> Saltar solo el texto ya leído</label>
      <label class="fila"><input type="checkbox" id="a-sonido" ${A.sonido ? 'checked' : ''}> Sonidos</label>
      <div class="ajustes-botones"><button class="boton" id="a-pantalla">Pantalla completa (F)</button><button class="boton peligro" id="a-borrar">Borrar todo el progreso</button></div>
      <div class="teclas"><b>Teclas:</b> Espacio/Intro avanzar · Ctrl (mantener) saltar · A automático · S saltar · L historial · C cuaderno · Q florilegio · H ocultar texto · 1-2-3 elegir voz · Esc menú</div>`;
    c.querySelector('#a-vel').oninput = (e) => { A.vel = 60 - +e.target.value; guardarGlobal(); };
    c.querySelector('#a-auto').oninput = (e) => { A.auto = +e.target.value; guardarGlobal(); };
    c.querySelector('#a-leido').onchange = (e) => { A.soloLeido = e.target.checked; guardarGlobal(); };
    c.querySelector('#a-sonido').onchange = (e) => { A.sonido = e.target.checked; guardarGlobal(); };
    c.querySelector('#a-pantalla').onclick = pantallaCompleta;
    c.querySelector('#a-borrar').onclick = () => {
      if (!confirm('Se borrarán partidas, finales, notas y capítulos desbloqueados. ¿Seguro?')) return;
      localStorage.removeItem(CLAVE); location.reload();
    };
    abrirModal('Ajustes', c, 'oscuro', 'menu_ajustes');
  }

  function verFinales() {
    const c = el('div', 'galeria');
    c.appendChild(el('h4', '', 'Finales'));
    const g = el('div', 'galeria-grid');
    ORDEN_FINALES.forEach((fid) => {
      const F = FINALES[fid], ok = G.finales[fid];
      g.appendChild(el('div', 'galeria-item' + (ok ? '' : ' bloqueado'), `<img src="assets/logros/${ok ? F.icono : 'bloqueado'}.png" alt=""><b>${ok ? F.titulo : '???'}</b><small>${ok ? F.tipo + ' · Línea ' + F.linea : 'Sin descubrir'}</small>`));
    });
    c.appendChild(g);
    c.appendChild(el('h4', '', 'Hitos de la historia'));
    const h = el('div', 'galeria-grid');
    Object.entries(HITOS).forEach(([hid, [nombre, icono]]) => {
      const ok = G.hitos[hid];
      h.appendChild(el('div', 'galeria-item' + (ok ? '' : ' bloqueado'), `<img src="assets/logros/${ok ? icono : 'bloqueado'}.png" alt=""><b>${ok ? nombre : '???'}</b>`));
    });
    c.appendChild(h);
    abrirModal(`Finales · ${Object.keys(G.finales).length}/${ORDEN_FINALES.length}`, c, 'oscuro', 'menu_logros');
  }

  function verCapitulos() {
    const c = el('div', 'capitulos');
    GUION.forEach((cap, i) => {
      const ok = G.caps[i];
      const b = el('button', 'capitulo' + (ok ? '' : ' bloqueado'));
      b.innerHTML = ok
        ? `${cap.lugar ? `<img src="assets/lugares/lugar_${cap.lugar}.png" alt="">` : '<span class="sin-lugar">❦</span>'}<span><b>${cap.num}</b> ${cap.titulo}<small>${cap.ref}</small></span>`
        : `<img src="assets/ui/ui_candado.png" alt=""><span><b>${cap.num}</b> · · ·</span>`;
      b.disabled = !ok;
      b.onclick = () => { cerrarModal(); empezar(i); };
      c.appendChild(b);
    });
    abrirModal('Capítulos', c, 'oscuro', 'menu_mapa');
  }

  // Florilegio: las citas literales de Cervantes que ya se han leído, por capítulo
  function verFlorilegio() {
    const c = el('div', 'florilegio');
    let total = 0, leidas = 0;
    GUION.forEach((cap, ci) => {
      const citas = [];
      cap.pasos.forEach((p, i) => { if ((p.t === 'n' || p.t === 'd') && p.ref) citas.push({ p, leida: !!G.leidos[`${ci}:${i}`] }); });
      if (!citas.length) return;
      const n = citas.filter((x) => x.leida).length;
      total += citas.length; leidas += n;
      const sec = el('section', 'flori-cap');
      sec.appendChild(el('h4', '', `${cap.num} · ${cap.titulo} <small>${n}/${citas.length}</small>`));
      if (!n) sec.appendChild(el('p', 'vacio', 'Todavía no has leído este capítulo.'));
      citas.filter((x) => x.leida).forEach(({ p }) => {
        const P = p.t === 'd' ? (PERSONAJES[p.p] || {}) : null;
        const quien = p.nombre || (P && P.nombre) || 'El narrador';
        sec.appendChild(el('blockquote', 'flori-cita', `<p>«${p.x.replace(/^[«"]|[»"]$/g, '')}»</p><cite>${quien} · ${formatoRef(p.ref).replace('❦ Texto de Cervantes · ', '')}</cite>`));
      });
      c.appendChild(sec);
    });
    c.prepend(el('p', 'flori-intro', 'Las frases de Cervantes que ya has leído, tal como aparecen en la novela (a veces abreviadas con puntos suspensivos). Se van reuniendo aquí a medida que avanzas.'));
    abrirModal(`Florilegio de Cervantes · ${leidas}/${total}`, c, 'pergamino', 'fleuron_estrella');
  }

  function verSobre() {
    const c = el('div', 'sobre');
    c.innerHTML = `
      <p><i>Quijote · Línea 1605</i> es una novela visual que recorre la historia de don Quijote desde la primera salida (1605) hasta la muerte de Alonso Quijano (1615), siguiendo el orden y el texto de Cervantes.</p>
      <h4>Tres fechas</h4>
      <ul>
        <li><b>1605</b> · Madrid publica <i>El ingenioso hidalgo don Quijote de la Mancha</i>, la primera parte.</li>
        <li><b>1614</b> · En Tarragona aparece un <i>Segundo tomo</i> firmado por «Alonso Fernández de Avellaneda», un autor que aún hoy no se sabe quién era.</li>
        <li><b>1615</b> · Cervantes publica su <i>Segunda parte</i>, en la que don Quijote y Sancho saben que existe el libro falso y se burlan de él.</li>
      </ul>
      <h4>Cómo se lee</h4>
      <p>El <b>Fiel de Cide Hamete</b> mide cuánto se parece lo que lees a la historia de Cervantes: <b>1.605000</b> es la historia verdadera; cuanto más se acerca a <b>1.614000</b>, más se parece a la del Impostor. En cada encrucijada hablan tres voces —el Caballero, la Razón y Sancho— y solo una cuenta lo que de verdad pasó. No siempre es la misma: a veces acierta el idealismo de don Quijote, a veces la prudencia, a veces el sentido práctico de Sancho.</p>
      <h4>Qué es de Cervantes y qué no</h4>
      <p>Las frases marcadas con ❦ reproducen el texto de Cervantes, con su parte y capítulo, a veces abreviadas con puntos suspensivos. El resto resume o adapta la novela. Las ramas que se abren al elegir otra voz son invención de esta adaptación y se avisan como apócrifas, salvo los episodios de Bárbara, Bramidán de Tajayunque y la Casa del Nuncio, que resumen el Quijote de Avellaneda.</p>
      <p>Las palabras y nombres difíciles se explican en el <b>Cuaderno del segundo autor</b>, y todas las citas leídas se reúnen en el <b>Florilegio</b>.</p>`;
    abrirModal('Sobre la obra', c, 'pergamino');
  }

  function pantallaCompleta() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }

  // ───────── Pantalla de título ─────────
  function limpiarPantalla() {
    gen++;
    clearInterval(escribiendo); escribiendo = null; esperando = false; bloqueo = false;
    clearTimeout(timerAuto); pararAuto(); pararSaltar();
    ['#voces', '#cartel', '#relectura'].forEach((q) => $(q).classList.remove('visible'));
    $('#fin').className = ''; $('#cartel').onclick = null;
    document.body.classList.remove('congelado', 'ui-oculta'); ocultaUI = false;
  }
  function entrarAlJuego() {
    $('#titulo').classList.remove('visible');
    document.body.classList.add('jugando');
  }
  function empezar(c) {
    limpiarPantalla();
    S = nuevaS(c);
    historial = [];
    entrarAlJuego();
    pintarEscena();
    iniciarCapitulo();
  }
  function volverAlTitulo() {
    limpiarPantalla();
    S = null;
    document.body.classList.remove('jugando');
    montarTitulo();
  }
  function montarTitulo() {
    const t = $('#titulo');
    ponerFondo('titulo', true);
    t.querySelector('.titulo-fondo').innerHTML = '<img class="silueta silueta-q" src="assets/personajes/quijote_rocinante.png" alt=""><img class="silueta silueta-s" src="assets/personajes/sancho_rucio.png" alt="">';
    const menu = t.querySelector('.titulo-menu');
    menu.innerHTML = '';
    const nFin = Object.keys(G.finales).length;
    const opciones = [
      G.partidas.auto && ['Continuar', () => cargarPartida('auto'), 'primario ancho'],
      ['Nueva lectura', () => empezar(0), 'ancho' + (G.partidas.auto ? '' : ' primario')],
      ['Cargar', () => verPartidas('cargar')],
      ['Capítulos', verCapitulos],
      [`Finales ${nFin}/${ORDEN_FINALES.length}`, verFinales],
      ['Cuaderno', verCuaderno],
      ['Florilegio', verFlorilegio],
      ['Sobre la obra', verSobre],
      ['Ajustes', verAjustes, 'ancho'],
    ].filter(Boolean);
    opciones.forEach(([txt, fn, cl]) => { const b = el('button', 'boton ' + (cl || ''), txt); b.onclick = fn; menu.appendChild(b); });
    const v = G.finales.verdadero ? '1.605000' : '1.6' + String((Math.random() * 99999) | 0).padStart(5, '0');
    t.querySelector('.titulo-fiel').textContent = v;
    t.classList.add('visible');
  }

  // ───────── Entrada: ratón, toque y teclado ─────────
  function montar() {
    ajustarTamano();
    AMBIENTE.montar($('#ambiente'));
    // Los demás fondos se preparan en segundo plano, empezando por los del principio
    const fondos = []; GUION.forEach((cap) => cap.pasos.forEach((p) => { if (p.t === 'fondo' && !fondos.includes(p.id)) fondos.push(p.id); }));
    FONDO_PIXEL.precargar(fondos);
    $('#escenario').addEventListener('click', (e) => { if (e.target.closest('button, #modal, .barra, #titulo')) return; pulsar(); });
    $('#escenario').addEventListener('contextmenu', (e) => { if (!document.body.classList.contains('jugando')) return; e.preventDefault(); alternarUI(); });
    $('#escenario').addEventListener('wheel', (e) => { if (document.body.classList.contains('jugando') && !hayModal() && e.deltaY < 0) verHistorial(); }, { passive: true });
    const barra = {
      'b-auto': alternarAuto, 'b-saltar': alternarSaltar, 'b-hist': verHistorial, 'b-cuaderno': verCuaderno,
      'b-guardar': () => verPartidas('guardar'), 'b-cargar': () => verPartidas('cargar'), 'b-ajustes': verAjustes,
      'b-ocultar': alternarUI,
      'b-titulo': () => { if (confirm('¿Volver al título? Se guardará automáticamente donde estás.')) { guardarPartida('auto'); volverAlTitulo(); } },
    };
    // Tras un clic de ratón se quita el foco, para que Espacio no vuelva a pulsar el botón
    for (const [bid, fn] of Object.entries(barra)) $('#' + bid).onclick = (e) => { e.stopPropagation(); if (e.detail) e.currentTarget.blur(); fn(); };
    $('#girar-seguir').onclick = (e) => { e.stopPropagation(); document.body.classList.add('sin-girar'); };

    addEventListener('keydown', (e) => {
      const jugando = document.body.classList.contains('jugando');
      if (e.key === 'Escape') { if (hayModal()) cerrarModal(); else if (jugando) verAjustes(); return; }
      if (e.key === 'f' || e.key === 'F') { pantallaCompleta(); return; }
      if (hayModal() || !jugando) return;
      const v = $('#voces');
      if (v.classList.contains('visible') && ['1', '2', '3'].includes(e.key)) { const k = +e.key - 1; if (v._p && v._p.ops[k]) elegir(v._p, k); return; }
      if (e.key === 'Control') { if (!saltarTecla) { saltarTecla = true; if (escribiendo) completarTexto(); else if (esperando && !bloqueo) avanzar(); } return; }
      if (e.key === ' ' || e.key === 'Enter') {
        // Con el teclado (Tab) se puede pulsar un botón; si no, Espacio/Intro avanzan el texto
        if (e.target.closest && e.target.closest('button')) return;
        e.preventDefault(); pulsar(); return;
      }
      const k = e.key.toLowerCase();
      if (k === 'a') alternarAuto();
      else if (k === 's') alternarSaltar();
      else if (k === 'l') verHistorial();
      else if (k === 'c') verCuaderno();
      else if (k === 'q') verFlorilegio();
      else if (k === 'h') alternarUI();
    });
    addEventListener('keyup', (e) => { if (e.key === 'Control') saltarTecla = false; });
    addEventListener('blur', () => { saltarTecla = false; });
    montarTitulo();
  }

  document.addEventListener('DOMContentLoaded', montar);
})();
