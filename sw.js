// Service worker: guarda la app para que abra rápido y avisa cuando hay una versión nueva.
// Al publicar cambios, subí el número de VERSION (y el de VERSION_WEB en js/app.js).
const VERSION = '2.29.0';
const CACHE = 'misfinanzas-' + VERSION;
const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest', './css/estilos.css', './js/calculos.js', './js/tiendas.js', './js/pdf.js', './js/app.js', './js/lector.js', './js/ocr-worker.js', './js/vendor/pdf-lib.min.js',
  './icons/icono-192.png', './icons/icono-512.png', './icons/icono-maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const claves = await caches.keys();
    const viejas = claves.filter((k) => k.startsWith('misfinanzas-') && k !== CACHE);
    await Promise.all(viejas.map((k) => caches.delete(k)));
    await self.clients.claim();
    if (viejas.length) (await self.clients.matchAll({ type: 'window' })).forEach((c) => c.postMessage({ tipo: 'actualizada', version: VERSION }));
  })());
});

const LIBS = 'mf-libs-1';   // lector de fotos y PDF (pesados): se guardan aparte y no se borran con cada versión
const COMPARTIDO = 'mf-compartido';

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url0 = new URL(req.url);
  // v2.3: "Compartir → Finanzas" desde la app del banco o Gmail (foto o PDF)
  if (req.method === 'POST' && url0.origin === location.origin && url0.pathname.endsWith('/compartir')) {
    e.respondWith((async () => {
      try {
        const fd = await req.formData();
        const f = fd.get('archivo');
        const c = await caches.open(COMPARTIDO);
        if (f && f.size) await c.put('./__compartido', new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Nombre': encodeURIComponent(f.name || 'archivo') } }));
      } catch (err) { /* sin archivo */ }
      return Response.redirect(new URL('./?compartido=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;
  if (url0.origin === location.origin && url0.pathname.includes('/js/vendor/') && !url0.pathname.endsWith('pdf-lib.min.js')) {
    e.respondWith((async () => {
      const c = await caches.open(LIBS);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    })());
    return;
  }
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Google (datos y fuentes): directo a la red
  if (/\/(version\.json|servidor\/)/.test(url.pathname) || /lista\.html$|lista\.js$|casa\.html$|casa\.js$|casa-sw\.js$|casa\.webmanifest$/.test(url.pathname)) return; // v2.5: siempre lo más nuevo
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    } catch (err) {
      if (req.mode === 'navigate') { const idx = await c.match('./index.html'); if (idx) return idx; }
      throw err;
    }
  })());
});

// ---------------------------------------------------------------- v2.5: avisos en la barra
// Chrome despierta al service worker 1–2 veces al día (periodicsync). Lee la configuración que dejó la app
// en la caché "mf-cfg", pide el resumen al servidor con la llave de avisos y muestra lo que haya.
async function leerCfg(clave) {
  try { const c = await caches.open('mf-cfg'); const r = await c.match(clave || './__cfg'); return r ? await r.json() : null; } catch (e) { return null; }
}
async function guardarCfg(clave, obj) { const c = await caches.open('mf-cfg'); await c.put(clave, new Response(JSON.stringify(obj), { headers: { 'Content-Type': 'application/json' } })); }
function enSilencio(s) {
  if (!s) return false;
  const h = new Date().getHours(), d = Number(s.d), a = Number(s.h);
  return d === a ? false : d < a ? (h >= d && h < a) : (h >= d || h < a);
}
function cmpV(a, b) { const x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; }
const DIAS_SW = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
function dinSW(n, mon) {
  const v = Math.abs(Number(n) || 0); let ent = Math.floor(v), dec = Math.round((v - ent) * 100);
  if (dec === 100) { ent++; dec = 0; }
  return (mon === 'USD' ? '$' : '₡') + String(ent).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec || mon === 'USD' ? ',' + ('0' + dec).slice(-2) : '');
}
function cuerpoPago(p) {
  if (p.CRC === undefined) return 'Revisá la deuda en la app.';
  const monto = [p.CRC > 0.004 ? dinSW(p.CRC, 'CRC') : '', p.USD > 0.004 ? dinSW(p.USD, 'USD') : ''].filter(String).join(' + ');
  const f = p.fecha ? new Date(p.fecha) : null;
  return monto + (p.dias === 0 ? '. Si ya pagaste, ignorá este aviso.' : f ? ' · vence el ' + DIAS_SW[f.getDay()] + ' ' + f.getDate() + '.' : '.');
}
async function revisarAvisos() {
  const cfg = await leerCfg();
  if (!cfg || !cfg.tel || enSilencio(cfg.silencio)) return;
  const t = cfg.tipos || {}, si = (k) => t[k] !== false, ult = (await leerCfg('./__ultimo')) || {}, nuevo = { dia: new Date().toDateString() };
  const mostrar = (tag, titulo, cuerpo, url, accion) => self.registration.showNotification(titulo, { body: cuerpo, tag, icon: 'icons/icono-192.png', badge: 'icons/icono-192.png', data: { url }, actions: accion ? [{ action: 'abrir', title: accion }] : [] });
  const repetido = (k, v) => ult.dia === nuevo.dia && ult[k] === v;
  if (cfg.url && cfg.llave) {
    try {
      const r = await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ avisos: cfg.llave }) });
      const j = await r.json();
      if (j && j.ok) {
        const x = j.resultado;
        if (si('asignar') && x.porAsignar && !repetido('a', x.porAsignar)) await mostrar('asignar', '✉ ' + x.porAsignar + ' movimiento' + (x.porAsignar === 1 ? '' : 's') + ' por asignar', 'Repartilos en tus sobres', './?ir=porasignar', 'Asignar');
        if (si('revisar') && x.porRevisar && !repetido('r', x.porRevisar)) await mostrar('revisar', '⚠ ' + x.porRevisar + ' por revisar', 'Movimientos sin categoría', './?ir=revisar', 'Revisar');
        if (si('salario') && x.salarioHoy && !repetido('s', 1)) await mostrar('salario', '💰 Hoy es día de salario', 'Confirmalo y repartilo en tus sobres', './?ir=inicio', 'Abrir');
        // v2.9.0: aviso de pago con el monto (3 días, 1 día y el día, según Ajustes); si ya se pagó, el servidor no lo manda
        if (si('tarjeta')) for (const p of (x.pagos || [])) {
          if (p.avisar === false) continue;
          if (!repetido('p' + p.nombre, p.dias)) await mostrar('pago-' + p.nombre, '💳 ' + p.nombre + ' · ' + (p.dias === 0 ? 'vence HOY' : p.dias === 1 ? 'vence mañana' : 'pagar en ' + p.dias + ' días'), cuerpoPago(p), './?ir=tarjetas', 'Ver tarjeta');
          nuevo['p' + p.nombre] = p.dias;
        }
        // v2.10.0: resumen diario del viaje en curso (una vez por día)
        if (si('viaje')) for (const v of (x.viajes || [])) {
          if (repetido('v' + v.nombre, v.dia)) continue;
          const pas = (v.pasadas || []).map((p) => p.cat + ' ya se pasó ' + dinSW(p.exceso, v.moneda)).join(' · ');
          await mostrar('viaje-' + v.nombre, '✈ ' + v.nombre + ' · día ' + v.dia + ' de ' + v.dias, 'Ayer gastaste ' + dinSW(v.ayer, v.moneda) + '. Te quedan ' + dinSW(v.quedan, v.moneda) + (v.restantes ? ': ' + dinSW(v.porDia, v.moneda) + ' por día.' : '.') + (pas ? ' ' + pas + '.' : ''), './?ir=viajes', 'Ver viaje');
          nuevo['v' + v.nombre] = v.dia;
        }
        // v2.12.0 (#53): presupuesto al 80% o pasado (una vez por nivel y período)
        if (si('presupuesto')) for (const b of (x.presupuesto || [])) {
          const marca = b.periodo + ':' + b.nivel;
          if (ult['b' + b.cat] !== marca) await mostrar('presu-' + b.cat, '📊 Presupuesto: ' + b.cat + (b.nivel === 100 ? ' · te pasaste' : ' al ' + b.pct + '%'), 'Llevás ' + dinSW(b.gastado, 'CRC') + ' de ' + dinSW(b.limite, 'CRC') + (b.nivel === 100 ? '. Te pasaste por ' + dinSW(-b.quedan, 'CRC') + '.' : ' y faltan ' + b.faltan + ' días. Te quedan ' + dinSW(b.quedan, 'CRC') + '.'), './?ir=presupuesto', 'Ver presupuesto');
          nuevo['b' + b.cat] = marca;
        }
        // v2.21.0 (#73): servicios por pagar (cada N días, el día antes y el día que vence; una vez por día)
        if (si('servicios')) {
          const sv = (x.servicios || []).filter((s) => s.avisar);
          const k = sv.map((s) => s.id).join(',');
          if (sv.length && !repetido('sv', k)) {
            const det = (x.servicios || []).map((s) => s.ico + ' ' + s.nombre + (s.dias === null ? '' : s.dias < 0 ? ' (vencido)' : s.dias === 0 ? ' (vence HOY)' : s.dias === 1 ? ' (vence mañana)' : ' (vence en ' + s.dias + ' días)')).join(' · ');
            await mostrar('servicios', '🧾 Servicios por pagar: ' + (x.servicios || []).length, det, './?ir=inicio', 'Ver');
          }
          nuevo.sv = k;
        }
        if (si('negativo') && (x.negativos || []).length && !repetido('n', x.negativos.join(','))) await mostrar('negativo', '🔴 Sobre en negativo', x.negativos.join(', '), './?ir=sobres', 'Ver sobres');
        if (si('super') && x.consultas && !repetido('c', x.consultas)) await mostrar('super', '🛒 ' + x.consultas + ' “¿este sirve?” sin responder', 'Abrí Super y Otros', './?ir=super', 'Ver');
        Object.assign(nuevo, { a: x.porAsignar, r: x.porRevisar, s: x.salarioHoy ? 1 : 0, n: (x.negativos || []).join(','), c: x.consultas });
      }
    } catch (e) { /* sin internet: la próxima vez */ }
  }
  if (si('version')) {
    try {
      const v = await (await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' })).json();
      if (v && cmpV(v.web, cfg.version) > 0 && ult.ver !== v.web) { await mostrar('version', '⬆ Nueva versión ' + v.web + ' lista', (v.novedades || '') + ' Tocá para actualizar.', './?ir=inicio', 'Actualizar ahora'); }
      nuevo.ver = v && cmpV(v.web, cfg.version) > 0 ? v.web : ult.ver;
    } catch (e) { /* nada */ }
  }
  await guardarCfg('./__ultimo', Object.assign({}, ult.dia === nuevo.dia ? ult : {}, nuevo));
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'mf-avisos') e.waitUntil(revisarAvisos()); });

// ---------------------------------------------------------------- v2.22.0 (#78 A): avisos push al instante
// El servidor, al leer un correo del banco, manda la compra por Firebase Cloud Messaging. Aquí se guarda
// (caché "mf-cfg" → ./__push) para que al abrir la app ya esté, se le pasa a la app si está abierta y se muestra el aviso.
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let d = {};
    try { const j = e.data ? e.data.json() : {}; d = j.data || j || {}; } catch (x) { d = {}; }
    let movs = [];
    try { movs = JSON.parse(d.movs || '[]'); } catch (x) { movs = []; }
    const reales = movs.filter((m) => m && !m.prueba && m.fila > 0);
    if (reales.length) {
      const prev = (await leerCfg('./__push')) || [], mapa = {};
      prev.concat(reales.map((m) => Object.assign({ _llego: Date.now() }, m))).forEach((m) => { mapa[m.fila + '|' + (m.autorizacion || '') + '|' + m.monto] = m; });
      await guardarCfg('./__push', Object.values(mapa).slice(-60));
    }
    const ws = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    ws.forEach((w) => w.postMessage({ tipo: 'push-movs', movs: reales }));
    const cfg = (await leerCfg()) || {};
    const silencio = d.sonido === '0' || enSilencio(cfg.silencio);
    await self.registration.showNotification(d.titulo || 'Mis Finanzas', {
      body: d.cuerpo || '', tag: 'mf-movs', renotify: !silencio, silent: silencio,
      icon: 'icons/icono-192.png', badge: 'icons/icono-192.png', data: { url: './?ir=movimientos' }
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const ws = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of ws) { if (w.url.startsWith(self.registration.scope)) { await w.focus(); return w.navigate(url); } }
    return self.clients.openWindow(url);
  })());
});
