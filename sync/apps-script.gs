// Servidor de «Juegos»: guarda en esta Hoja el progreso que envía el menú y lo devuelve a quien tenga el código familiar.
// Instalación: ver LEEME.md en esta misma carpeta. Cambia CODIGO por el tuyo antes de publicar.
const CODIGO = 'CAMBIA-ESTE-CODIGO';
const HOJA = 'Progreso';
const COLS = ['dispositivo', 'jugador', 'juego', 'modo', 'nivel', 'estrellas', 'medallas', 'racha', 'retoHoy', 'actualizado'];

// La Hoja se crea sola la primera vez (proyecto independiente) o se usa la Hoja a la que está unido el script.
function hoja_() {
  const props = PropertiesService.getScriptProperties();
  let ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) { const id = props.getProperty('HOJA_ID'); ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('Juegos – progreso'); props.setProperty('HOJA_ID', ss.getId()) }
  let sh = ss.getSheetByName(HOJA);
  if (!sh) { sh = ss.insertSheet(HOJA); sh.appendRow(COLS); sh.setFrozenRows(1) }
  return sh;
}
// ejecútala una vez desde el editor para autorizar y crear la Hoja; muestra su dirección en el registro
function preparar() { Logger.log(hoja_().getParent().getUrl()) }
const salida_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const corto_ = (v, n) => String(v == null ? '' : v).slice(0, n);

// El menú envía { codigo, dispositivo, filas: [{ jugador, juego, modo, nivel, estrellas, medallas, racha, retoHoy }] }
function doPost(e) {
  let b; try { b = JSON.parse(e.postData.contents) } catch (err) { return salida_({ ok: false, error: 'json' }) }
  if (!b || b.codigo !== CODIGO) return salida_({ ok: false, error: 'codigo' });
  if (b.accion === 'leer') return leer_();
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = hoja_(), datos = sh.getDataRange().getValues(), pos = {};
    // { accion: 'borrar', jugador }: quita todas sus filas (de todos los móviles)
    if (b.accion === 'borrar') { for (let i = datos.length - 1; i >= 1; i--) if (datos[i][1] === b.jugador) sh.deleteRow(i + 1); return salida_({ ok: true }) }
    for (let i = 1; i < datos.length; i++) pos[datos[i][0] + '|' + datos[i][1] + '|' + datos[i][2]] = i + 1;
    const ahora = new Date(), disp = corto_(b.dispositivo, 40);
    for (const f of (Array.isArray(b.filas) ? b.filas : []).slice(0, 400)) {
      const fila = [disp, corto_(f.jugador, 16), corto_(f.juego, 20), corto_(f.modo, 10), Number(f.nivel) || 0, Number(f.estrellas) || 0,
        Number(f.medallas) || 0, Number(f.racha) || 0, f.retoHoy ? 'sí' : '', ahora];
      const k = fila[0] + '|' + fila[1] + '|' + fila[2];
      if (pos[k]) sh.getRange(pos[k], 1, 1, COLS.length).setValues([fila]);
      else { sh.appendRow(fila); pos[k] = sh.getLastRow() }
    }
  } finally { lock.releaseLock() }
  return salida_({ ok: true });
}

// { codigo, accion: 'leer' } devuelve todas las filas (se pide por POST para que el código no viaje en la dirección)
function leer_() {
  const datos = hoja_().getDataRange().getValues(); datos.shift();
  return salida_({ ok: true, filas: datos.map(r => Object.fromEntries(COLS.map((c, i) => [c, r[i] instanceof Date ? r[i].toISOString() : r[i]]))) });
}
// abrir la dirección en el navegador sirve para comprobar que está publicado
function doGet() { return salida_({ ok: true, servicio: 'Juegos' }) }
