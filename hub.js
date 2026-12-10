// Juegos: menú común. Todos los juegos viven en el mismo origen (karlukich.github.io), así que se leen y escriben sus datos de localStorage
// con el mismo formato que usan ellos: <clave>.profiles, <clave>.current y <clave>.p.<nombre>.<dato>.
const GAMES = [
  { key: 'flechas', repo: 'flechas-fuera', name: 'Flechazo', desc: 'Saca las flechas sin que choquen' },
  { key: 'gotas', repo: 'gotas-de-color', name: 'Tarros de Arcoíris', desc: 'Ordena los colores en sus tubos' },
  { key: 'atasco', repo: 'paso-pipo', name: '¡Paso, Pipo!', desc: 'Aparta los barcos y lleva a Pipo a casa' },
  { key: 'bloques', repo: 'flores-en-fila', name: 'Jardín Encajado', desc: 'Planta y cosecha filas de flores' },
  { key: 'trio', repo: 'tres-puntadas', name: 'La Colcha del Pueblo', desc: 'Junta tres fichas iguales' },
  { key: 'sopa', repo: 'bibliobus-de-tilde', name: 'El Bibliobús de Tilde', desc: 'Busca las palabras escondidas' },
  { key: 'pinta', repo: 'bordado-secreto', name: 'Bordado Secreto', desc: 'Descubre el dibujo con los números' },
  { key: 'ordena', repo: 'todo-en-su-sitio', name: 'La Casa Patas Arriba', desc: 'Ordena la casa antes de la visita' },
  { key: 'pompas', repo: 'pompas-de-palabras', name: 'Pompas de Palabras', desc: 'Junta las palabras de la misma familia' },
  { key: 'cinta', repo: 'cinta-de-la-merceria', name: 'La Cinta de la Mercería', desc: 'Borda el dibujo con los ovillos de la cinta' },
  { key: 'huerto', repo: 'huerto-que-crece', name: 'Semilla a Semilla', desc: 'Junta plantas iguales y cumple los pedidos' },
  { key: 'tornillos', repo: 'tornillos-y-tuercas', name: 'El Taller de Tuerqui', desc: 'Saca los tornillos y guárdalos por colores' },
  { key: 'corro', repo: 'letras-en-corro', name: 'La Ventolera de Letras', desc: 'Une las letras y llena el crucigrama' },
  { key: 'diferencias', repo: 'siete-diferencias', name: 'Ojo de Lince', desc: 'Encuentra lo que cambia entre los dos dibujos' },
  { key: 'solitario', repo: 'solitario-del-jardin', name: 'Baraja de las Estaciones', desc: 'Limpia el tablero carta a carta' },
  { key: 'cuadros', repo: 'cuadros-escondidos', name: 'Casillas con Sorpresa', desc: 'Descubre el dibujo con las pistas de números' },
  { key: 'ovillos', repo: 'ovillos-liados', name: 'Ovillos Liados', desc: 'Desenreda la lana sin que se crucen los hilos' },
];
const MODES = { facil: 'Fácil', medio: 'Medio', dificil: 'Difícil' };
const isNode = typeof window === 'undefined';
const LS = isNode ? null : localStorage;
const $ = id => document.getElementById(id);
const get = (k, d) => { try { return JSON.parse(LS.getItem(k)) ?? d } catch { return d } };
const set = (k, v) => { try { LS.setItem(k, JSON.stringify(v)) } catch {} };
const keys = () => { const a = []; for (let i = 0; i < LS.length; i++) a.push(LS.key(i)); return a };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clean = s => String(s).trim().replace(/\s+/g, ' ').slice(0, 16);
// días AAAAMMDD, igual que en los juegos
const dayKey = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const dayBefore = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
function streak(days) { const s = new Set(days); let d = new Date(), n = 0; if (!s.has(dayKey(d))) d = dayBefore(d); while (s.has(dayKey(d))) { n++; d = dayBefore(d) } return n }
const hue = name => [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const avatar = name => `<span class="av" style="background:hsl(${hue(name)} 65% 42%)" aria-hidden="true">${esc(name.trim()[0]?.toUpperCase() || '?')}</span>`;

// progreso de un jugador en un juego (null si no tiene perfil allí)
function progress(g, name) {
  if (!get(g.key + '.profiles', []).includes(name)) return null;
  const p = k => get(`${g.key}.p.${name}.${k}`, null);
  const days = [...(p('days') || [])], daily = p('daily'); if (daily && !days.includes(daily)) days.push(daily);
  return { mode: MODES[p('mode')] || 'Fácil', level: p('max') || 1, stars: Object.values(p('stars') || {}).reduce((a, x) => a + x, 0),
    medals: (p('medals') || []).length, streak: streak(days), today: days.includes(dayKey(new Date())) };
}
const allPlayers = () => [...new Set(GAMES.flatMap(g => get(g.key + '.profiles', [])))];
const nameTaken = (name, except) => allPlayers().some(n => n !== except && n.toLowerCase() === name.toLowerCase());

// ---- altas, cambio de nombre y borrado (en todos los juegos a la vez)
function addToGame(g, name, mode) {
  const list = get(g.key + '.profiles', []); if (list.includes(name)) return false;
  // Flechas: el progreso de antes de haber perfiles pasa al primer jugador, como hace el propio juego
  if (g.key === 'flechas' && !list.length) for (const k of ['max', 'stars', 'daily']) { const v = get('flechas.' + k, null); if (v !== null) { set(`flechas.p.${name}.${k}`, v); LS.removeItem('flechas.' + k) } }
  set(`${g.key}.p.${name}.mode`, mode); set(g.key + '.profiles', [...list, name]);
  if (!get(g.key + '.current', null)) set(g.key + '.current', name);
  return true;
}
function renamePlayer(from, to) {
  for (const g of GAMES) {
    const list = get(g.key + '.profiles', []); if (!list.includes(from)) continue;
    const pre = `${g.key}.p.${from}.`;
    keys().filter(k => k.startsWith(pre)).forEach(k => { LS.setItem(`${g.key}.p.${to}.` + k.slice(pre.length), LS.getItem(k)); LS.removeItem(k) });
    set(g.key + '.profiles', list.map(n => n === from ? to : n));
    if (get(g.key + '.current', null) === from) set(g.key + '.current', to);
  }
  const hp = `juegos.p.${from}.`; keys().filter(k => k.startsWith(hp)).forEach(k => { LS.setItem(`juegos.p.${to}.` + k.slice(hp.length), LS.getItem(k)); LS.removeItem(k) });
  if (get('juegos.current', null) === from) set('juegos.current', to);
}
function deletePlayer(name) {
  for (const g of GAMES) {
    const list = get(g.key + '.profiles', []); if (!list.includes(name)) continue;
    const pre = `${g.key}.p.${name}.`; keys().filter(k => k.startsWith(pre)).forEach(k => LS.removeItem(k));
    const rest = list.filter(n => n !== name); set(g.key + '.profiles', rest);
    if (get(g.key + '.current', null) === name) rest.length ? set(g.key + '.current', rest[0]) : LS.removeItem(g.key + '.current');
  }
  keys().filter(k => k.startsWith(`juegos.p.${name}.`)).forEach(k => LS.removeItem(k));
  if (get('juegos.current', null) === name) LS.removeItem('juegos.current'); // si no, los juegos lo volverían a dar de alta
}

// ---- medallas del menú: se ganan entre todos los juegos y se guardan una vez conseguidas
const HUB_MEDALS = [
  { id: 'h5', ic: '🧭', name: 'Exploradora', desc: 'Juega a 5 juegos distintos', ok: r => r.filter(p => p && (p.level > 1 || p.stars)).length >= 5 },
  { id: 'hall', ic: '🗺️', name: 'De todo un poco', desc: 'Juega a todos los juegos', ok: r => r.every(p => p && (p.level > 1 || p.stars)) },
  { id: 'hw1', ic: '🏅', name: 'Gran viajera', desc: 'Termina el primer mundo en 5 juegos', ok: r => r.filter(p => p && p.level > 30).length >= 5 },
  { id: 'hday', ic: '☀️', name: 'Día completo', desc: 'Haz el reto diario en 5 juegos el mismo día', ok: r => r.filter(p => p?.today).length >= 5 },
  { id: 'hstreak', ic: '🔥', name: 'Constancia', desc: 'Racha de 7 días en 3 juegos a la vez', ok: r => r.filter(p => p && p.streak >= 7).length >= 3 },
  { id: 's500', ic: '⭐', name: 'Cielo estrellado', desc: 'Reúne 500 estrellas entre todos los juegos', ok: r => r.reduce((a, p) => a + (p?.stars || 0), 0) >= 500 },
  { id: 's2000', ic: '🌌', name: 'Constelación', desc: 'Reúne 2.000 estrellas entre todos los juegos', ok: r => r.reduce((a, p) => a + (p?.stars || 0), 0) >= 2000 },
  { id: 'm50', ic: '🎖️', name: 'Vitrina llena', desc: 'Consigue 50 medallas entre todos los juegos', ok: r => r.reduce((a, p) => a + (p?.medals || 0), 0) >= 50 },
];
function hubMedals(name, rows) {
  const have = get(`juegos.p.${name}.medals`, []), fresh = HUB_MEDALS.filter(m => !have.includes(m.id) && m.ok(rows)).map(m => m.id);
  if (fresh.length) set(`juegos.p.${name}.medals`, [...have, ...fresh]);
  return { have: [...have, ...fresh], fresh };
}

if (isNode) { module.exports = { GAMES, HUB_MEDALS, progress, addToGame, renamePlayer, deletePlayer, hubMedals, nameTaken, allPlayers, streak, dayKey } }
else {
let who = null, confirmDel = false, renaming = false;
const msg = t => { $('bkMsg').textContent = t };

function render() {
  const players = allPlayers();
  if (!players.includes(who)) who = players.includes(get('juegos.current', '')) ? get('juegos.current', '') : players[0] || null;
  if (who && get('juegos.current', null) !== who) set('juegos.current', who); // jugador por defecto al entrar en cualquier juego
  $('players').innerHTML = players.length
    ? players.map(n => `<button type="button" aria-pressed="${n === who}" data-p="${esc(n)}">${avatar(n)}${esc(n)}</button>`).join('')
    : '<p class="muted">Todavía no hay jugadores. Crea uno abajo, en «Jugador nuevo».</p>';
  const rows = GAMES.map(g => ({ g, p: who ? progress(g, who) : null }));
  const done = rows.filter(r => r.p?.today).length, have = rows.filter(r => r.p).length;
  $('today').hidden = !who || !have;
  $('today').innerHTML = who && have ? `<b>${done} / ${have}</b><span>retos diarios hechos hoy</span>` : '';
  // rachas en peligro: tienen racha y hoy aún no han hecho el reto
  const risk = rows.filter(r => r.p && r.p.streak > 0 && !r.p.today);
  $('warn').innerHTML = risk.length ? `<div class="warn" role="status">🔥 No pierdas tu racha: ${risk.map(r => `<a href="../${r.g.repo}/" data-key="${r.g.key}">${r.g.name}</a> (${r.p.streak} ${r.p.streak === 1 ? 'día' : 'días'})`).join(', ')}. Haz hoy su reto diario.</div>` : '';
  try { navigator.setAppBadge?.(risk.length || 0).catch(() => {}) } catch {}
  $('list').innerHTML = rows.map(({ g, p }) => `<a class="g" href="../${g.repo}/" data-key="${g.key}">
    ${p?.today ? '<span class="done" aria-label="Reto de hoy hecho">✓</span>' : ''}
    <img src="../${g.repo}/icon-192.png" alt=""><b>${g.name}</b>
    ${p ? `<span class="prog">Nivel ${p.level} · ${p.stars} ★</span>` : `<small>${g.desc}</small>`}</a>`).join('');
  if (!who) { $('detail').innerHTML = ''; return }
  const tot = rows.reduce((a, { p }) => p ? { stars: a.stars + p.stars, medals: a.medals + p.medals } : a, { stars: 0, medals: 0 });
  const med = hubMedals(who, rows.map(r => r.p)), missing = GAMES.length - have;
  if (med.fresh.length) msg('¡Medalla nueva! ' + med.fresh.map(id => HUB_MEDALS.find(m => m.id === id).name).join(', '));
  $('detail').innerHTML = `<h2>Progreso de ${esc(who)}</h2>
    <table class="tbl"><thead><tr><th>Juego</th><th>Modo</th><th>Nivel</th><th>★</th><th>Medallas</th><th>Racha</th></tr></thead><tbody>
    ${rows.map(({ g, p }) => `<tr><td>${g.name}</td>${p ? `<td>${p.mode}</td><td>${p.level}</td><td>${p.stars}</td><td>${p.medals}</td><td>${p.streak ? p.streak + ' d' : '–'}</td>` : '<td colspan="5" class="muted">sin perfil</td>'}</tr>`).join('')}
    </tbody><tfoot><tr><td>Total</td><td></td><td></td><td>${tot.stars}</td><td>${tot.medals}</td><td></td></tr></tfoot></table>
    <h2>Medallas de todos los juegos</h2>
    <div class="medals">${HUB_MEDALS.map(m => `<div class="medal${med.have.includes(m.id) ? '' : ' off'}"><span class="ic" aria-hidden="true">${m.ic}</span><b>${m.name}</b>${m.desc}${med.have.includes(m.id) ? '' : ' <span class="muted">(pendiente)</span>'}</div>`).join('')}</div>
    ${players.length > 1 ? ranking(players) : ''}
    <h2>Gestionar a ${esc(who)}</h2>
    <div class="row">
      ${missing ? `<button type="button" id="bAddAll">Darle de alta en ${missing === 1 ? 'el juego que le falta' : `los ${missing} juegos que le faltan`}</button>` : ''}
      <button type="button" id="bRen">Cambiar nombre</button>
      <button type="button" id="bDel">Borrar de todos los juegos</button>
    </div>
    ${renaming ? `<form class="card" id="fRen" autocomplete="off"><input type="text" id="renName" maxlength="16" value="${esc(who)}" aria-label="Nombre nuevo">
      <p class="err" id="renErr" role="alert"></p><div class="row"><button type="submit" class="main">Guardar nombre</button><button type="button" id="bRenNo">Cancelar</button></div></form>` : ''}
    ${confirmDel ? `<div class="confirm" role="alertdialog" aria-label="Confirmar borrado"><p>Se borrará todo el progreso de <b>${esc(who)}</b> en ${have} juego${have === 1 ? '' : 's'}. No se puede deshacer, salvo que tengas una copia guardada.</p>
      <div class="row"><button type="button" class="main" id="bDelYes">Sí, borrar</button><button type="button" id="bDelNo">No</button></div></div>` : ''}`;
}
// clasificación por estrellas totales entre todos los jugadores
function ranking(players) {
  const r = players.map(n => ({ n, s: GAMES.reduce((a, g) => a + (progress(g, n)?.stars || 0), 0) })).sort((a, b) => b.s - a.s);
  return `<h2>Clasificación</h2><table class="tbl"><tbody>${r.map((x, i) => `<tr><td>${i + 1}. ${esc(x.n)}</td><td>${x.s} ★</td></tr>`).join('')}</tbody></table>`;
}
const modeOf = name => { for (const g of GAMES) { const m = get(`${g.key}.p.${name}.mode`, null); if (MODES[m]) return m } return 'facil' };

document.addEventListener('click', e => {
  const b = e.target.closest('button, a[data-key]'); if (!b) return;
  if (b.dataset.p !== undefined) { who = b.dataset.p; set('juegos.current', who); confirmDel = renaming = false; return render() }
  if (b.matches('a[data-key]') && who && get(b.dataset.key + '.profiles', []).includes(who)) set(b.dataset.key + '.current', who); // entra con el jugador elegido
  if (b.id === 'bAddAll') { const m = modeOf(who), n = GAMES.filter(g => addToGame(g, who, m)).length; render(); msg(`${who} ya está en ${n} juego${n === 1 ? '' : 's'} más, en modo ${MODES[m]}.`) }
  if (b.id === 'bRen') { renaming = true; confirmDel = false; render(); $('renName').select() }
  if (b.id === 'bRenNo') { renaming = false; render() }
  if (b.id === 'bDel') { confirmDel = true; renaming = false; render(); $('bDelYes').focus() }
  if (b.id === 'bDelNo') { confirmDel = false; render() }
  if (b.id === 'bDelYes') { const n = who; deletePlayer(n); confirmDel = false; who = null; render(); msg(`${n} se ha borrado.`); if (cloudCfg()) cloud({ accion: 'borrar', jugador: n }).then(() => sync(true), () => {}) }
  if (b.id === 'bExport') exportAll();
  if (b.id === 'bImport') $('fImport').click();
});
document.addEventListener('submit', e => {
  if (e.target.id === 'fSync') return;
  e.preventDefault();
  if (e.target.id === 'fNew') {
    const name = clean($('newName').value), mode = new FormData(e.target).get('mode') || 'facil';
    if (!name) return $('newErr').textContent = 'Escribe un nombre.';
    if (nameTaken(name)) return $('newErr').textContent = 'Ese nombre ya existe.';
    GAMES.forEach(g => addToGame(g, name, mode)); $('newName').value = ''; $('newErr').textContent = '';
    who = name; set('juegos.current', name); render(); msg(`${name} ya está en todos los juegos, en modo ${MODES[mode]}.`); scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (e.target.id === 'fRen') {
    const to = clean($('renName').value);
    if (!to) return $('renErr').textContent = 'Escribe un nombre.';
    if (to === who) { renaming = false; return render() }
    if (nameTaken(to, who)) return $('renErr').textContent = 'Ese nombre ya existe.';
    const from = who; renamePlayer(from, to); who = to; renaming = false; render(); msg(`${from} ahora se llama ${to} en todos los juegos.`);
    if (cloudCfg()) cloud({ accion: 'borrar', jugador: from }).then(() => sync(true), () => {});
  }
});

const PREFIXES = [...GAMES.map(g => g.key + '.'), 'juegos.'];
function exportAll() {
  const data = {}; keys().filter(k => PREFIXES.some(p => k.startsWith(p))).forEach(k => data[k] = LS.getItem(k));
  const blob = new Blob([JSON.stringify({ juegos: 1, fecha: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `juegos-copia-${dayKey(new Date())}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  msg(`Copia guardada (${Object.keys(data).length} datos).`);
}
$('fImport').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (j.juegos !== 1 || typeof j.data !== 'object') throw 0;
    // solo claves de nuestros juegos y valores de texto: un archivo ajeno no puede escribir otra cosa
    const ok = Object.entries(j.data).filter(([k, v]) => PREFIXES.some(p => k.startsWith(p)) && typeof v === 'string');
    ok.forEach(([k, v]) => LS.setItem(k, v));
    who = null; render(); msg(`Copia recuperada: ${ok.length} datos.`);
  } catch { msg('Ese archivo no es una copia de los juegos.') }
});

// ---- nube: Hoja de Google del usuario (sync/apps-script.gs). Se envía un resumen por jugador y juego, no los datos de partida.
const SERVER = 'https://script.google.com/macros/s/AKfycbxzCYbSyQXsb1lJbNSUzteRSChC5XWqLWp1dfdu3lg2CasAA2Jqh-81FKIPEFqefX6U/exec';
const FAMILY = 'tilde-8159'; // el código va puesto: cualquier móvil que abra el menú entra en la familia
const cloudCfg = () => { const c = get('juegos.sync', null); return c?.off ? null : { url: c?.url || SERVER, code: c?.code || FAMILY } };
// enlace de invitación: …/juegos/#codigo=XXXX guarda el código en este móvil (el # no viaja a ningún servidor) y se borra de la barra
function applyInvite() { const m = /[#&]codigo=([^&]+)/.exec(location.hash); if (!m) return false; set('juegos.sync', { url: SERVER, code: decodeURIComponent(m[1]) }); history.replaceState(null, '', location.pathname); return true }
applyInvite();
addEventListener('hashchange', () => { if (applyInvite()) sync(true) });
const device = () => { let d = get('juegos.device', null); if (!d) { d = 'm-' + Math.random().toString(36).slice(2, 10); set('juegos.device', d) } return d };
const localRows = () => allPlayers().flatMap(n => GAMES.map(g => ({ g, p: progress(g, n), n })).filter(x => x.p)
  .map(({ g, p, n }) => ({ jugador: n, juego: g.key, modo: p.mode, nivel: p.level, estrellas: p.stars, medallas: p.medals, racha: p.streak, retoHoy: p.today })));
async function cloud(body) {
  const c = cloudCfg(); if (!c) return null;
  // text/plain: petición simple sin preflight, que es lo que acepta Apps Script
  const r = await fetch(c.url, { method: 'POST', body: JSON.stringify({ codigo: c.code, dispositivo: device(), ...body }) });
  const j = await r.json(); if (!j.ok) throw new Error(j.error || 'error'); return j;
}
let lastSync = 0, famState = '';
async function sync(force) {
  if (!cloudCfg() || (!force && Date.now() - lastSync < 20000)) return renderFamily();
  lastSync = Date.now(); famState = 'Sincronizando…'; renderFamily();
  try { await cloud({ filas: localRows() }); const j = await cloud({ accion: 'leer' }); set('juegos.cloud', { at: Date.now(), filas: j.filas }); famState = '' }
  catch (e) { famState = e.message === 'codigo' ? 'El código familiar no es correcto.' : 'Sin conexión con la Hoja; se reintentará al volver al menú.' }
  renderFamily();
}
let famDel = null;
function renderFamily() {
  const c = cloudCfg(), data = get('juegos.cloud', null);
  $('syncUrl').value ||= c?.url || SERVER; $('syncCode').value ||= c?.code || '';
  $('connectTip').hidden = !!c; if (!c) $('syncBox').open = true;
  if (!c) { $('famInfo').textContent = 'Escribe el código familiar en «Conectar» para ver aquí el progreso de toda la familia, juegue en el móvil que juegue.'; $('family').innerHTML = ''; return }
  $('famInfo').textContent = famState || (data ? `Actualizado ${new Date(data.at).toLocaleString('es-ES', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.` : '');
  if (!data) return;
  // por jugador y juego, lo mejor de todos sus móviles
  const by = {};
  for (const f of data.filas) { const p = by[f.jugador] ||= { games: {}, last: '' }, g = p.games[f.juego] ||= { nivel: 0, estrellas: 0, medallas: 0, racha: 0, hoy: false };
    g.nivel = Math.max(g.nivel, +f.nivel || 0); g.estrellas = Math.max(g.estrellas, +f.estrellas || 0); g.medallas = Math.max(g.medallas, +f.medallas || 0);
    g.racha = Math.max(g.racha, +f.racha || 0); g.hoy ||= f.retoHoy === 'sí'; if (f.actualizado > p.last) p.last = f.actualizado }
  const names = Object.keys(by).sort((a, b) => by[b].last.localeCompare(by[a].last));
  $('family').innerHTML = names.length ? names.map(n => { const p = by[n], gs = GAMES.filter(g => p.games[g.key]), tot = gs.reduce((a, g) => a + p.games[g.key].estrellas, 0);
    return `<div class="fam"><header>${avatar(n)}<b>${esc(n)}</b><span class="muted">${tot} ★ · ${gs.length} juego${gs.length === 1 ? '' : 's'} · ${p.last ? 'visto ' + new Date(p.last).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</span></header>
      <table class="tbl"><thead><tr><th>Juego</th><th>Nivel</th><th>★</th><th>Racha</th><th>Hoy</th></tr></thead><tbody>
      ${gs.map(g => { const x = p.games[g.key]; return `<tr><td>${g.name}</td><td>${x.nivel}</td><td>${x.estrellas}</td><td>${x.racha ? x.racha + ' d' : '–'}</td><td>${x.hoy ? '✓' : ''}</td></tr>` }).join('')}</tbody></table>
      ${famDel === n ? `<div class="confirm" role="alertdialog" aria-label="Confirmar"><p>Se quitará a <b>${esc(n)}</b> de la Hoja. ${allPlayers().includes(n) ? 'En este móvil sigue existiendo: bórralo también abajo, en «Gestionar», o volverá a aparecer.' : 'Si existe en otro móvil, volverá a aparecer cuando ese móvil abra el menú; bórralo allí desde «Gestionar».'}</p>
        <div class="row"><button type="button" class="main" data-famyes="${esc(n)}">Sí, quitar</button><button type="button" data-famno="1">No</button></div></div>`
        : `<div class="row"><button type="button" data-famdel="${esc(n)}">Quitar de la lista</button></div>`}</div>` }).join('')
    : '<p class="muted">Todavía no hay nadie en la Hoja.</p>';
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.famdel) { famDel = b.dataset.famdel; renderFamily() }
  if (b.dataset.famno) { famDel = null; renderFamily() }
  if (b.dataset.famyes) { const n = b.dataset.famyes; famDel = null; try { await cloud({ accion: 'borrar', jugador: n }); msg(`${n} se ha quitado de la Hoja.`) } catch { msg('No se ha podido quitar: sin conexión con la Hoja.') } sync(true) }
  if (b.id === 'bSyncOff') { set('juegos.sync', { off: true }); LS.removeItem('juegos.cloud'); $('syncUrl').value = $('syncCode').value = ''; renderFamily(); msg('Este móvil ya no envía ni ve el progreso de la familia.') }
});
$('fSync').addEventListener('submit', e => {
  e.preventDefault(); e.stopPropagation();
  const url = $('syncUrl').value.trim(), code = $('syncCode').value.trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return $('syncErr').textContent = 'La dirección debe ser la de la aplicación web: https://script.google.com/macros/s/…/exec';
  if (!code) return $('syncErr').textContent = 'Escribe el código familiar.';
  $('syncErr').textContent = ''; set('juegos.sync', { url, code }); $('syncBox').open = false; sync(true);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync() });
addEventListener('pageshow', () => { render(); sync() }); // al volver de un juego con «atrás», los datos pueden haber cambiado
render();
}
