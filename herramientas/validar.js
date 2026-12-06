// Comprueba la coherencia del guion y de los datos sin abrir el navegador.
// Uso: node herramientas/validar.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const raiz = path.join(__dirname, '..');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['datos.js', 'guion.js']) vm.runInContext(fs.readFileSync(path.join(raiz, 'js', f), 'utf8'), ctx);
const { PERSONAJES, VOCES, LUGARES, GLOSARIO, FINALES, ORDEN_FINALES, HITOS, GUION } = ctx.window;

const errores = [], avisos = [];
const existe = (rel) => fs.existsSync(path.join(raiz, rel));
const etiquetas = {};
GUION.forEach((cap, c) => cap.pasos.forEach((p, i) => {
  if (p.t !== 'et') return;
  if (etiquetas[p.id]) errores.push(`Etiqueta repetida: ${p.id}`);
  etiquetas[p.id] = { c, i };
}));

const fondosUsados = new Set(), glosasUsadas = new Set(), finalesUsados = new Set(), hitosUsados = new Set();
let citas = 0, lineas = 0, encrucijadas = 0;

GUION.forEach((cap, c) => {
  const donde = (i) => `${cap.num} (paso ${i})`;
  if (cap.lugar && !LUGARES[cap.lugar]) errores.push(`${cap.num}: lugar desconocido «${cap.lugar}»`);
  if (cap.lugar && !existe(`assets/lugares/lugar_${cap.lugar}.png`)) errores.push(`${cap.num}: falta la imagen del lugar`);
  const fin = cap.pasos.findIndex((p) => p.t === 'fincap' || p.t === 'fin');
  if (fin < 0) errores.push(`${cap.num}: no tiene FINCAP ni FIN`);
  cap.pasos.forEach((p, i) => {
    switch (p.t) {
      case 'n': case 'd':
        lineas++;
        if (p.ref) {
          citas++;
          if (!/^(I|II)-\d+$/.test(p.ref)) errores.push(`${donde(i)}: referencia mal escrita «${p.ref}»`);
        }
        if (p.t === 'd' && !PERSONAJES[p.p]) errores.push(`${donde(i)}: personaje desconocido «${p.p}»`);
        if (!p.x || !p.x.trim()) errores.push(`${donde(i)}: texto vacío`);
        break;
      case 'entra':
        if (!PERSONAJES[p.p]) errores.push(`${donde(i)}: entra un personaje desconocido «${p.p}»`);
        else if (!PERSONAJES[p.p].sprite) avisos.push(`${donde(i)}: «${p.p}» entra en escena pero no tiene dibujo`);
        if (!['izq', 'centro', 'der'].includes(p.pos)) errores.push(`${donde(i)}: posición «${p.pos}»`);
        break;
      case 'fondo': fondosUsados.add(p.id); break;
      case 'obj': if (p.id && !existe(`assets/objetos/${p.id}.png`)) errores.push(`${donde(i)}: falta el objeto ${p.id}`); break;
      case 'glosa': p.ids.forEach((g) => { glosasUsadas.add(g); if (!GLOSARIO[g]) errores.push(`${donde(i)}: nota desconocida «${g}»`); }); break;
      case 'hito': hitosUsados.add(p.id); if (!HITOS[p.id]) errores.push(`${donde(i)}: hito desconocido «${p.id}»`); break;
      case 'fin': finalesUsados.add(p.id); if (!FINALES[p.id]) errores.push(`${donde(i)}: final desconocido «${p.id}»`); break;
      case 'voces': {
        encrucijadas++;
        const buenas = p.ops.filter((o) => o.ok);
        if (buenas.length !== 1) errores.push(`${donde(i)}: la encrucijada tiene ${buenas.length} opciones verdaderas`);
        const voces = p.ops.map((o) => o.voz);
        if (new Set(voces).size !== voces.length) errores.push(`${donde(i)}: voces repetidas`);
        p.ops.forEach((o) => {
          if (!VOCES[o.voz]) errores.push(`${donde(i)}: voz desconocida «${o.voz}»`);
          if (o.ok) return;
          const d = etiquetas[o.ir];
          if (!d) { errores.push(`${donde(i)}: la opción lleva a «${o.ir}», que no existe`); return; }
          if (d.c !== c) errores.push(`${donde(i)}: la rama «${o.ir}» está en otro capítulo`);
          if (typeof o.div !== 'number') errores.push(`${donde(i)}: la opción «${o.ir}» no dice qué marca el Fiel`);
          // La rama debe acabar en REL (vuelta) o en FIN antes de la siguiente etiqueta
          const resto = GUION[d.c].pasos.slice(d.i + 1);
          const cierre = resto.findIndex((q) => q.t === 'rel' || q.t === 'fin' || q.t === 'et');
          if (cierre < 0 || resto[cierre].t === 'et') errores.push(`Rama «${o.ir}»: no termina en vuelta atrás ni en final`);
        });
        break;
      }
      default: break;
    }
  });
});

// Fondos: los que no existen caen en negro sin avisar
const fuenteFondos = fs.readFileSync(path.join(raiz, 'js', 'fondos.js'), 'utf8');
fondosUsados.forEach((f) => { if (!new RegExp(`\\b${f}: \\(\\)`).test(fuenteFondos)) errores.push(`Fondo desconocido «${f}» (saldría negro)`); });
Object.entries(PERSONAJES).forEach(([k, P]) => {
  if (P.sprite && !existe(`assets/personajes/${P.sprite}.png`)) errores.push(`Personaje ${k}: falta assets/personajes/${P.sprite}.png`);
  if (P.retrato && !existe(`assets/retratos/${P.retrato}.png`)) errores.push(`Personaje ${k}: falta el retrato ${P.retrato}`);
});
Object.keys(GLOSARIO).forEach((g) => { if (!glosasUsadas.has(g)) avisos.push(`La nota «${g}» nunca se desbloquea`); });
ORDEN_FINALES.forEach((f) => { if (!finalesUsados.has(f)) errores.push(`El final «${f}» no se alcanza nunca`); });
Object.keys(HITOS).forEach((h) => { if (!hitosUsados.has(h)) avisos.push(`El hito «${h}» no se consigue nunca`); });
Object.values(FINALES).forEach((F) => { if (!existe(`assets/logros/${F.icono}.png`)) errores.push(`Falta el icono ${F.icono}`); });

console.log(`Capítulos: ${GUION.length} · líneas de texto: ${lineas} · citas literales: ${citas} (${Math.round((citas / lineas) * 100)} %)`);
console.log(`Encrucijadas: ${encrucijadas} · finales: ${ORDEN_FINALES.length} · notas: ${Object.keys(GLOSARIO).length} · hitos: ${Object.keys(HITOS).length}`);
avisos.forEach((a) => console.log('AVISO  ' + a));
errores.forEach((e) => console.log('ERROR  ' + e));
console.log(errores.length ? `\n${errores.length} error(es).` : '\nTodo correcto.');
process.exit(errores.length ? 1 : 0);
