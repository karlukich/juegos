// Juegos: menú común. Todos los juegos viven en el mismo origen (karlukich.github.io), así que se leen y escriben sus datos de localStorage
// con el mismo formato que usan ellos: <clave>.profiles, <clave>.current y <clave>.p.<nombre>.<dato>.
const GAMES = [
  { key: 'flechas', repo: 'flechas-fuera', name: 'Flechas Fuera', desc: 'Saca las flechas sin que choquen' },
  { key: 'gotas', repo: 'gotas-de-color', name: 'Gotas de Color', desc: 'Ordena los colores en sus tubos' },
  { key: 'atasco', repo: 'paso-pipo', name: '¡Paso, Pipo!', desc: 'Aparta los barcos y lleva a Pipo a casa' },
  { key: 'bloques', repo: 'flores-en-fila', name: 'Flores en Fila', desc: 'Planta y cosecha filas de flores' },
  { key: 'trio', repo: 'tres-puntadas', name: 'Tres Puntadas', desc: 'Junta tres fichas iguales' },
  { key: 'sopa', repo: 'bibliobus-de-tilde', name: 'El Bibliobús de Tilde', desc: 'Busca las palabras escondidas' },
  { key: 'pinta', repo: 'bordado-secreto', name: 'Bordado Secreto', desc: 'Descubre el dibujo con los números' },
  { key: 'ordena', repo: 'todo-en-su-sitio', name: 'Todo en su Sitio', desc: 'Ordena la casa antes de la visita' },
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
  if (b.id === 'bDelYes') { const n = who; deletePlayer(n); confirmDel = false; who = null; render(); msg(`${n} se ha borrado.`) }
  if (b.id === 'bExport') exportAll();
  if (b.id === 'bImport') $('fImport').click();
});
document.addEventListener('submit', e => {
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
addEventListener('pageshow', render); // al volver de un juego con «atrás», los datos pueden haber cambiado
render();
}
