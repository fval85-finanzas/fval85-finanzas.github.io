var App = (function () {
  'use strict';
  var D = null;                       // datos de la hoja
  var hoy = new Date();
  var mes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  var pantalla = 'inicio';
  var filtro = { q: '', chip: 'todos', cuenta: '', moneda: '', tipo: '', buscando: false, per: '', desde: null, hasta: null };
  var verTodoHistorial = false;
  var C = Calc;
  var token = guardado('mf-ses', null, sessionStorage);
  var pinActivo = false;
  var pinLargo = Number(guardado('mf-pinlen', '0')) || null;   // cuántos números tiene el PIN
  var AJ = null;                      // ajustes del servidor
  var ocultoDesde = null;
  var MINUTOS_BLOQUEO = 5;
  var VERSION_WEB = '2.35.0';

  function guardado(clave, def, donde) { try { var v = (donde || localStorage).getItem(clave); return v === null ? def : v; } catch (e) { return def; } }
  function guardar(clave, v, donde) { try { if (v === null) (donde || localStorage).removeItem(clave); else (donde || localStorage).setItem(clave, v); } catch (e) {} }

  // ------------------------------------------------------------ íconos
  var I = {
    inicio: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    tarjeta: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    sobre: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 7l10 6 10-6"/>',
    casa: '<path d="M3 21h18M5 21V10l7-5 7 5v11M10 21v-5h4v5"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    atras: '<path d="M15 6l-6 6 6 6"/>',
    adelante: '<path d="M9 6l6 6-6 6"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    alerta: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    bolsa: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
    sube: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    correo: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 6l10 7 10-7"/>',
    recargar: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    flechas: '<path d="M7 7h13l-3-3M17 17H4l3 3"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    candado: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    ojo: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    luna: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    campana: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    hoja: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>',
    huella: '<path d="M7.5 4.2A9 9 0 0 1 20 10M4 8.5A9 9 0 0 0 3.5 13M12 6a6 6 0 0 1 6 6c0 2-.3 4-1 6M6 12a6 6 0 0 1 2-4.5M9 12a3 3 0 0 1 6 0c0 3-.6 5.6-1.7 8M12 12c0 3.5-.8 6.3-2.4 8.6M6.2 15.5c-.3 1.6-.8 3-1.6 4.2"/>',
    avion: '<path d="M10.5 21l1.5-1v-5l8 3v-2l-8-5V5.5a1.5 1.5 0 0 0-3 0V11l-8 5v2l8-3v5l1.5 1z"/>',
    lapiz: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
    ojoNo: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1.9 0 3.5-.6 4.9-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    cuadros: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    compartir: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    guardar: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>'
  };
  function ico(n, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + I[n] + '</svg>';
  }
  var LOGO = '<svg aria-hidden="true" viewBox="0 0 512 512"><rect width="512" height="512" rx="116" fill="#121417"/><path d="M120 168h244a28 28 0 0 1 28 28v28" fill="none" stroke="#B9871A" stroke-width="24" stroke-linecap="round"/><rect x="104" y="196" width="304" height="196" rx="34" fill="#F5B82E"/><rect x="300" y="254" width="128" height="80" rx="26" fill="#121417"/><circle cx="342" cy="294" r="16" fill="#F5B82E"/><path d="M196 252a42 42 0 1 0 0 84" fill="none" stroke="#121417" stroke-width="16" stroke-linecap="round"/><path d="M180 232l-14 124M202 232l-14 124" stroke="#121417" stroke-width="9" stroke-linecap="round"/></svg>';

  // ------------------------------------------------------------ utilidades
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  var MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function nombreMes(d) { var t = MESES[d.getMonth()] + ' ' + d.getFullYear(); return t.charAt(0).toUpperCase() + t.slice(1); }
  function fechaCorta(iso) { if (!iso) return '—'; var d = new Date(iso); return d.getDate() + ' ' + MESES_C[d.getMonth()] + ' ' + d.getFullYear(); }
  function hora(iso) { var d = new Date(iso); return d.getHours() || d.getMinutes() ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : ''; }
  function din(n, m, dec) { return '<span class="m">' + (guardado('mf-privado', 'no') === 'si' ? (m === 'USD' ? '$' : '₡') + '******' : C.dinero(n, m, dec)) + '</span>'; }
  var txt = C.dinero;   // versión sin HTML (para textos y atributos)
  function barra(p, alerta) { var w = Math.max(0, Math.min(100, (p || 0) * 100)); return '<div class="barra' + (alerta ? ' alerta' : '') + '"><i style="width:' + w.toFixed(1) + '%"></i></div>'; }
  function toast(t, ms) { var e = $('toast'); e.textContent = String(t).replace(/<\/?[a-z][^>]*>/gi, ''); e.classList.add('ver'); clearTimeout(toast._t); toast._t = setTimeout(function () { e.classList.remove('ver'); }, ms || 3200); }
  function localInput(iso, conHora) {
    var d = iso ? new Date(iso) : new Date();
    var s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return conHora ? s + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : s;
  }
  function desdeInput(v, conHora) { if (!v) return null; var d = conHora ? new Date(v) : new Date(v + 'T12:00'); return isNaN(d) ? null : d.toISOString(); }
  function cuentaPorNombre(n) { return D.cuentas.filter(function (c) { return c.nombre === n; })[0]; }
  function etiquetaCuenta(n) { if (C.esFamilia({ cuenta: n })) { var fx = infoFamilia(n); return fx.persona + ' · ' + fx.nombre + ' ••' + fx.u4; } var c = cuentaPorNombre(n); return c && c.ultimos4 ? n + ' ••' + c.ultimos4 : n; }
  function opciones(lista, sel, vacio) {
    return (vacio !== undefined ? '<option value="">' + esc(vacio) + '</option>' : '') + lista.map(function (v) {
      return '<option' + (v === sel ? ' selected' : '') + ' value="' + esc(v) + '">' + esc(v) + '</option>';
    }).join('');
  }

  // ------------------------------------------------------------ servidor
  // La app habla con Apps Script (doPost) igual que Registro de Cajuelas:
  // POST como texto plano para evitar la consulta previa (CORS) que Apps Script no responde.
  function conexion() { return { url: guardado('mf-url', ''), clave: guardado('mf-clave', '') }; }

  // ---- aviso visible mientras se habla con Google (en cualquier acción)
  var enCurso = 0, avisoTimer = null;
  var TEXTO_ACCION = { obtenerDatos: 'Actualizando…', revisarCorreosAhora: 'Revisando correos…', verificarPIN: 'Verificando…', entrarConHuella: 'Entrando…', obtenerAjustes: 'Actualizando…' };
  function trabajando(accion, on) {
    if (accion === 'ping' || accion === 'estadoAcceso') return;
    enCurso = Math.max(0, enCurso + (on ? 1 : -1));
    var e = null;   // v1.9: sin avisos ni barras; el botón muestra su circulito cuando hace falta
    if (on) {
      if (e) e.textContent = TEXTO_ACCION[accion] || 'Guardando…';
      clearTimeout(avisoTimer);
      avisoTimer = setTimeout(function () { if (enCurso && e) e.classList.add('ver'); }, 250);
    } else if (!enCurso) {
      clearTimeout(avisoTimer);
      if (e) e.classList.remove('ver');
    }
  }
  function llamar(accion, args, conex, id) {
    trabajando(accion, true);
    return llamarDirecto(accion, args, conex, id).then(function (x) { trabajando(accion, false); return x; }, function (e) { trabajando(accion, false); throw e; });
  }
  function llamarDirecto(accion, args, conex, id) {
    var c = conex || conexion();
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 60000);
    return fetch(c.url, {
      method: 'POST', redirect: 'follow', signal: ctl ? ctl.signal : undefined,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ clave: c.clave, sesion: token, accion: accion, args: args || [], id: id || undefined })
    }).then(function (r) { return r.text(); }, function (e) {
      clearTimeout(t);
      var err = new Error(e && e.name === 'AbortError' ? 'Google tardó demasiado en responder. Intentá de nuevo.' : 'Sin conexión con Google. Revisá tu internet y la URL /exec.');
      err.red = true;
      throw err;
    }).then(function (texto) {
      clearTimeout(t);
      var j;
      try { j = JSON.parse(texto); } catch (e) { throw new Error('Respuesta inesperada de Google. Revisá la URL /exec y que la implementación sea para «Cualquier persona».'); }
      if (!j.ok) throw new Error(j.error || 'Error desconocido');
      return j.resultado;
    });
  }

  /** Botón "ocupado": círculo girando y texto mientras habla con Google (no se puede tocar dos veces). */
  function ocupar(b) {
    if (b && b.classList.contains('opcion') && b.closest('#p-ajustes')) { if (b.classList.contains('trab')) return; b.classList.remove('listo-ok', 'listo-mal'); b.classList.add('trab', 'ocupado'); b.disabled = true; return; }   // v2.5: aro alrededor del ícono
    if (!b || b.classList.contains('ocupado')) return;
    b.disabled = true; b.classList.add('ocupado');
    b.dataset.html = b.innerHTML;
    var grande = b.classList.contains('btn') && !b.classList.contains('chico');
    b.innerHTML = '<span class="giro"></span>' + (grande ? 'Guardando…' : '');
  }
  function liberar(b, bien) {
    if (b && b.classList.contains('opcion') && b.closest('#p-ajustes')) { b.classList.remove('trab', 'ocupado'); b.disabled = false; b.classList.add(bien ? 'listo-ok' : 'listo-mal'); setTimeout(function () { b.classList.remove('listo-ok', 'listo-mal'); }, 1800); return; }
    if (!b || !b.classList.contains('ocupado')) return;
    b.classList.remove('ocupado'); b.disabled = false;
    if (b.dataset.html !== undefined) b.innerHTML = b.dataset.html;
    if (bien) { b.classList.add('hecho'); setTimeout(function () { b.classList.remove('hecho'); }, 900); }
  }
  // ------------------------------------------------------------ LOCAL PRIMERO (v1.9)
  // Lo de todos los días se aplica al instante en el teléfono y se manda a Google por detrás, en orden y con reintentos.
  var cola = leerJSONSeguro('mf-cola') || [];
  // v2.35.0 (#101): lo que Google rechazó no se pierde: queda acá con el motivo, para reintentar o descartar
  var rechazados = leerJSONSeguro('mf-rechazados') || [];
  var ERROR_PASAJERO = /candado|\block\b|bloqueo|ocupado|timed? ?out|tiempo de espera|Respuesta inesperada|service error|unavailable|server error|error del servidor|too many|try again/i;
  function guardarRechazados() { guardar('mf-rechazados', rechazados.length ? JSON.stringify(rechazados) : null); }
  var envios = 0, enviando = false, ultimoErrorCola = guardado('mf-cola-error', '');
  function movF(f) { return D.movimientos.filter(function (x) { return x.fila === f; })[0]; }
  /** v2.23.0: la compra y las cuotas de una tasa cero (igual que movsDeTasaCero_ del servidor) */
  function movsDeTC(fila, antes, z) {
    var compra = null, porFecha = null, cuotas = [], dia = function (s) { return s ? String(s).slice(0, 10) : ''; };
    D.movimientos.forEach(function (r) {
      if (r.tipo === 'Cuota tasa cero' && String(r.autorizacion || '').indexOf('TC-' + fila + '-') === 0) { cuotas.push(r); return; }
      if (r.tipo !== 'Compra tasa cero' || r.cuenta !== antes.tarjeta) return;
      if (!compra && r.comercio === antes.descripcion) compra = r;
      else if (!porFecha && z && dia(r.fecha) === dia(z.fechaCompra) && Math.abs((Number(r.monto) || 0) - (Number(z.monto) || 0)) < 0.01) porFecha = r;
    });
    return { compra: compra || porFecha, cuotas: cuotas };
  }
  /** v2.23.0: algo recién anotado que Google todavía no numeró */
  function esperarGoogle(f) { if (f < 0) { toast('⏳ Eso todavía se está guardando en Google. Probá en un momentito.'); enviarCola(true); return true; } return false; }
  var APLICAR = {
    guardarSobresMov: function (args) { D.sobresMov = (D.sobresMov || []).concat(args[0].map(function (x) { return Object.assign({ fila: 0 }, x); })); },
    eliminarGrupoSobres: function (args) { D.sobresMov = (D.sobresMov || []).filter(function (x) { return x.grupo !== args[0]; }); },
    guardarReglaSobre: function () { /* solo afecta correos futuros */ },
    guardarServicios: function (args) { if (ajYa()) { AJ.servicios = args[0]; guardar('mf-aj', JSON.stringify(AJ)); } },   // v2.21.0 (#73)
    // v2.20.0 (#77): borrar al instante. El servidor borra la fila y las de abajo suben un número: aquí se hace lo mismo
    // (también en Movimientos de sobres y Abonos tasa cero) para que lo que se anote después apunte a la fila correcta.
    eliminarMovimiento: function (args) {
      var f = args[0], ctl = args[1] || {}, o = movF(f);
      if (!(f > 0) || !o || (ctl.monto !== undefined && Math.abs((Number(o.monto) || 0) - (Number(ctl.monto) || 0)) > 0.004)) return;   // ya no está (o ya se borró en Google)
      D.movimientos = D.movimientos.filter(function (x) { return x !== o; });
      D.movimientos.forEach(function (x) { if (x.fila > f) x.fila--; });
      var sm = D.sobresMov || [], fueraSm = sm.filter(function (x) { return x.movimiento === f && x.fila > 0; }).map(function (x) { return x.fila; });
      D.sobresMov = sm.filter(function (x) { return x.movimiento !== f; });
      D.sobresMov.forEach(function (x) {
        if (x.movimiento > f) x.movimiento--;
        if (x.fila > 0) x.fila -= fueraSm.filter(function (b) { return b < x.fila; }).length;
      });
      var fueraAb = [];
      (D.tasaCero || []).forEach(function (t) { (t.abonos || []).forEach(function (a) { if (a.movimiento === f && C.tipoAbono(a) === 'pago' && a.fila > 0) fueraAb.push(a.fila); }); });
      (D.tasaCero || []).forEach(function (t) {
        t.abonos = (t.abonos || []).filter(function (a) { return !(a.movimiento === f && C.tipoAbono(a) === 'pago'); });
        t.abonos.forEach(function (a) {
          if (a.movimiento === f) a.movimiento = null; else if (a.movimiento > f) a.movimiento--;
          if (a.fila > 0) a.fila -= fueraAb.filter(function (b) { return b < a.fila; }).length;
        });
      });
    },
    guardarPreferencias: function (args) { if (D && D.ajustes) D.ajustes.prefs = Object.assign({}, D.ajustes.prefs || {}, args[0]); if (AJ && AJ !== D.ajustes) AJ.prefs = Object.assign({}, AJ.prefs || {}, args[0]); },
    guardarReparto: function (args) {
      D.sobres.forEach(function (s) {
        var x = (args[0] || []).filter(function (y) { return y.nombre === s.nombre; })[0];
        if (x && !s.asignadoAuto) s.asignado = x.monto;
        s.ajuste = s.nombre === args[1];
      });
    },
    guardarMovimiento: function (args, it) {
      var m = args[0];
      var datos = { fecha: m.fecha, comercio: m.comercio, lugar: m.lugar, monto: m.monto, moneda: m.moneda, tipo: m.tipo, cuenta: m.cuenta,
        categoria: m.categoria, sobre: m.sobre, origen: m.origen, autorizacion: m.autorizacion, nota: m.nota };
      if (m.viaje !== undefined && m.viaje !== null) datos.viaje = m.viaje;
      if (m.fila) { var o = movF(m.fila); if (o) Object.assign(o, datos); (D.sobresMov || []).forEach(function (x) { if (x.movimiento === m.fila && m.fecha) x.fecha = m.fecha; }); }
      else if (!movF(it.temp)) D.movimientos.push(Object.assign({ fila: it.temp, subcuenta: '', viaje: '' }, datos));
    },
    marcarMovimiento: function (args) { var o = movF(args[0]); if (o) o[{ 'Subcuenta': 'subcuenta', 'Viaje': 'viaje', 'Para otra persona': 'para', 'Cobro': 'cobro', 'Nota': 'nota', 'Desde': 'desde', 'División': 'division' }[args[1]] || 'x'] = args[2]; },
    actualizarSaldoCuenta: function (args) { var c = D.cuentas.filter(function (x) { return x.fila === args[0]; })[0]; if (c) { c.saldoCRC = args[1]; c.saldoUSD = args[2]; c.fechaSaldo = args[3]; } },
    guardarAbonoTC: function (args, it) {
      var x = args[0];
      var t = D.tasaCero.filter(function (z) { return z.descripcion === x.compra && (!x.tarjeta || z.tarjeta === x.tarjeta); })[0];
      if (!t) return;
      t.abonos = t.abonos || [];
      var datos = { fecha: x.fecha, compra: x.compra, tarjeta: x.tarjeta, monto: x.monto, moneda: x.moneda, origen: x.origen, gasto: x.gasto !== false, movimiento: x.movimiento || null, nota: x.nota, tipo: x.tipo || 'abono' };
      if (x.fila) { var ab = t.abonos.filter(function (z) { return z.fila === x.fila; })[0]; if (ab) Object.assign(ab, datos); }
      else if (!t.abonos.some(function (z) { return z.fila === it.temp; })) t.abonos.push(Object.assign({ fila: it.temp }, datos));
    },
    // v2.23.0 (#78 D): préstamo, tasa cero y fondos al instante (lo mismo que hace Google, aplicado en el teléfono)
    registrarPagoPrestamo: function (args, it) {
      var p = args[0], P = D.prestamo; if (!P) return;
      P.pagos = P.pagos || [];
      if (P.pagos.some(function (x) { return x.cola === it.id; })) return;   // ya aplicado (al recargar con la cola pendiente)
      if (p.comprobante && P.pagos.some(function (x) { return String(x.comprobante) === String(p.comprobante); })) return;
      var prin = Number(p.principal) || 0, int = Number(p.intereses) || 0, pol = Number(p.polizas) || 0;
      var saldo = typeof P.saldo === 'number' ? Math.round((P.saldo - prin) * 100) / 100 : null;
      P.pagos.push({ fecha: p.fecha, comprobante: p.comprobante || '', principal: prin, intereses: int, polizas: pol, total: Math.round((prin + int + pol) * 100) / 100, saldo: saldo, tbp: null, tasa: p.tasa || null, vence: null, anticipo: null, cola: it.id });
      if (saldo !== null) P.saldo = saldo;
      if (typeof P.cuotasPagadas === 'number') P.cuotasPagadas++;
      if (typeof P.restantes === 'number' && P.restantes > 0) P.restantes--;
      P.ultimoPago = p.fecha;
    },
    actualizarSaldoFondo: function (args) {
      var f = (D.fondos || []).filter(function (x) { return x.fila === args[0]; })[0]; if (!f) return;
      f.saldo = Number(args[1]) || 0; f.fechaSaldo = new Date().toISOString(); f.intereses = Math.round((Number(args[2]) || 0) * 100) / 100;
    },
    pasarATasaCero: function (args, it) {
      var o = movF(args[0]); if (!o || (D.tasaCero || []).some(function (t) { return t.fila === it.temp; })) return;
      o.tipo = 'Compra tasa cero'; o.sobre = (D.sobreEspecial || {}).tasaCero || 'Cuotas tasa cero';
      D.tasaCero = D.tasaCero || [];
      D.tasaCero.push({ fila: it.temp, descripcion: o.comercio || 'Compra tasa cero', tarjeta: o.cuenta, fechaCompra: o.fecha, monto: o.monto, moneda: o.moneda || 'CRC', meses: Number(args[2]) || 1, primeraCuota: args[3], abonos: [] });
    },
    editarTasaCero: function (args) {
      var fila = args[0], d = args[1], antes = args[2], t = tcPorFila(fila);
      if (!t || t.descripcion !== antes.descripcion) return;
      var desc = String(d.descripcion || '').trim() || antes.descripcion, tj = d.tarjeta || antes.tarjeta, m = movsDeTC(fila, antes, t);
      if (m.compra) { m.compra.cuenta = tj; if (Number(d.monto)) m.compra.monto = Number(d.monto); }
      m.cuotas.forEach(function (q) { q.cuenta = tj; q.comercio = String(q.comercio || '').replace(antes.descripcion, desc); });
      (t.abonos || []).forEach(function (a) { a.compra = desc; if (a.tarjeta) a.tarjeta = tj; });
      t.descripcion = desc; t.tarjeta = tj;
      if (Number(d.monto)) t.monto = Number(d.monto);
      if (Number(d.meses)) t.meses = Number(d.meses);
      if (d.primeraCuota) t.primeraCuota = d.primeraCuota;
    },
    quitarTasaCero: function (args) {
      var fila = args[0], antes = args[1], t = tcPorFila(fila);
      if (!t || t.descripcion !== antes.descripcion) return;
      var m = movsDeTC(fila, antes, t);
      if (m.compra) { m.compra.tipo = 'Gasto'; m.compra.sobre = ''; }
      // Google borra las cuotas (las filas de abajo suben) y los abonos de esa compra
      m.cuotas.map(function (q) { return q.fila; }).filter(function (f) { return f > 0; }).sort(function (a, b) { return b - a; }).forEach(function (f) {
        D.movimientos = D.movimientos.filter(function (x) { return x.fila !== f; });
        D.movimientos.forEach(function (x) { if (x.fila > f) x.fila--; });
      });
      D.movimientos = D.movimientos.filter(function (x) { return m.cuotas.indexOf(x) < 0; });
      var fuera = (t.abonos || []).map(function (a) { return a.fila; }).filter(function (f) { return f > 0; });
      D.tasaCero = D.tasaCero.filter(function (x) { return x !== t; });
      D.tasaCero.forEach(function (x) { (x.abonos || []).forEach(function (a) { if (a.fila > 0) a.fila -= fuera.filter(function (b) { return b < a.fila; }).length; }); });
    },
    eliminarAbonoTC: function (args) {
      var f = args[0], ctl = args[1] || {}, hay = null;
      (D.tasaCero || []).forEach(function (t) { (t.abonos || []).forEach(function (a) { if (a.fila === f) hay = a; }); });
      if (!(f > 0) || !hay || (ctl.monto !== undefined && Math.abs((Number(hay.monto) || 0) - (Number(ctl.monto) || 0)) > 0.004)) return;
      (D.tasaCero || []).forEach(function (t) {
        t.abonos = (t.abonos || []).filter(function (a) { return a !== hay; });
        t.abonos.forEach(function (a) { if (a.fila > f) a.fila--; });
      });
    },
    // v2.15 (#62): reparto de un pago de tarjeta entre las compras tasa cero
    guardarRepartoTC: function (args, it) {
      var r = args[0], ref = r.movimiento || r.movTemp;
      D.tasaCero.forEach(function (t) { t.abonos = (t.abonos || []).filter(function (a) { return !(C.tipoAbono(a) === 'pago' && a.movimiento && a.movimiento === ref); }); });
      (r.reparto || []).forEach(function (x, i) {
        var t = D.tasaCero.filter(function (z) { return z.descripcion === x.compra && (!x.tarjeta || z.tarjeta === x.tarjeta); })[0];
        if (t && x.monto > 0) t.abonos.push({ fila: it.temp - 1 - i, fecha: r.fecha, compra: x.compra, tarjeta: x.tarjeta, monto: x.monto, moneda: r.moneda, origen: '', gasto: false, movimiento: ref, nota: '', tipo: 'pago' });
      });
    }
  };
  function guardarCola() { guardar('mf-cola', JSON.stringify(cola)); actualizarBadges(); }
  /** Aplica en el teléfono y deja en la cola para Google. desc = lo que se ve en "Por enviar". */
  function encolar(accion, args, desc) {
    var it = { id: grupoNuevo(), accion: accion, args: args, desc: desc || '', creado: Date.now(), temp: -(Date.now() % 1e9) - Math.floor(Math.random() * 1000) };
    cola.push(it); guardarCola(); sbMemo = null;
    if (APLICAR[accion] && D) { try { APLICAR[accion](args, it); } catch (e) { /* nada */ } guardarCache(JSON.stringify(D)); }
    setTimeout(enviarCola, 0);
    return it;
  }
  function reaplicarCola() { cola.forEach(function (it) { if (APLICAR[it.accion]) { try { APLICAR[it.accion](it.args, it); } catch (e) { /* nada */ } } }); }
  var fallosRed = 0, siguienteIntento = 0;
  function enviarCola(forzar) {
    if (enviando || !cola.length || !conexion().url) return;
    if (forzar !== true && Date.now() < siguienteIntento) return;   // v2.3.1: si falla la red, espera cada vez más (hasta 10 min)
    if (navigator.onLine === false) { ultimoErrorCola = 'Sin internet.'; actualizarBadges(); return; }
    enviando = true;
    var it = cola[0];
    llamar(it.accion, it.args, null, it.id).then(function () {
      cola.shift(); guardarCola(); enviando = false; envios++; fallosRed = 0; siguienteIntento = 0;
      ultimoErrorCola = ''; guardar('mf-cola-error', null);
      if (cola.length) enviarCola(); else cargar();
    }, function (e) {
      enviando = false;
      var msg = e && e.message ? e.message : String(e);
      if (e && e.red) { fallosRed++; siguienteIntento = Date.now() + Math.min(600000, 30000 * Math.pow(2, fallosRed - 1)); ultimoErrorCola = msg; guardar('mf-cola-error', msg); actualizarBadges(); return; }
      if (msg.indexOf('PIN_REQUERIDO') >= 0) { token = null; guardar('mf-ses', null, sessionStorage); bloquear(); return; }
      if (msg.indexOf('CLAVE_INVALIDA') >= 0) { mostrarConexion('La clave ya no es válida. Escribí la clave actual.'); return; }
      // v2.35.0 (#101): servidor ocupado (leyendo correos) o falla pasajera de Google: se queda en la cola y se intenta solo otra vez
      if (ERROR_PASAJERO.test(msg) && (it.intentos = (it.intentos || 0) + 1) <= 12) {
        if (/candado|\block\b|bloqueo|ocupado/i.test(msg)) it.id = grupoNuevo();   // no alcanzó a hacer nada: id nuevo, para que el servidor no repita el error que recuerda
        siguienteIntento = Date.now() + 15000; ultimoErrorCola = 'Google está ocupado. Lo mando de nuevo en unos segundos.'; guardar('mf-cola-error', ultimoErrorCola); guardarCola();
        setTimeout(enviarCola, 15500); return;
      }
      // Google lo rechazó: sale de la cola (la recarga lo deshace en la pantalla) y queda en «No se guardaron» para reintentar
      cola.shift(); guardarCola(); envios++;
      rechazados.unshift({ id: it.id, accion: it.accion, args: it.args, desc: it.desc, cuando: Date.now(), error: msg.replace(/ Recarg.*$/, '') }); rechazados = rechazados.slice(0, 20); guardarRechazados();
      toast('⚠️ No se guardó «' + it.desc + '»: ' + msg.replace(/ Recarg.*$/, '') + ' Quedó en Inicio para reintentar.', 8000);
      if (cola.length) enviarCola(); else cargar();
    });
  }
  window.addEventListener('online', function () { enviarCola(true); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') enviarCola(); });
  setInterval(enviarCola, 30000);
  function badgeCola() { return '<span class="badge-cola"' + (cola.length ? '' : ' hidden') + ' onclick="event.stopPropagation();App.formCola()">' + cola.length + '</span>'; }
  function actualizarBadges() {
    document.querySelectorAll('.badge-cola').forEach(function (b) { b.textContent = cola.length; b.hidden = !cola.length; });
    var lista = $('cola-lista'); if (lista && $('velo').classList.contains('abierto')) formCola();
  }
  function reintentarRechazado(id) {
    var x = rechazados.filter(function (y) { return y.id === id; })[0]; if (!x) return;
    rechazados = rechazados.filter(function (y) { return y.id !== id; }); guardarRechazados();
    siguienteIntento = 0; encolar(x.accion, x.args, x.desc); hecho('Mandando de nuevo: ' + x.desc);
  }
  function descartarRechazado(id, b) {
    if (!b.dataset.ok) { b.dataset.ok = '1'; b.textContent = '¿Seguro?'; return; }
    rechazados = rechazados.filter(function (y) { return y.id !== id; }); guardarRechazados(); formCola(); if (D) pintar();
  }
  function listaRechazados() {
    return rechazados.length ? '<h3 style="margin:14px 0 6px">⚠️ No se guardaron</h3><div class="caja" style="gap:12px;background:var(--fondo)">' + rechazados.map(function (x) {
      return '<div><b>' + esc(x.desc || x.accion) + '</b><div class="suave chico">' + hace(x.cuando) + ' · ' + esc(x.error) + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:8px"><button class="chip on" onclick="App.reintentarRechazado(\'' + x.id + '\')">Reintentar</button><button class="chip" onclick="App.descartarRechazado(\'' + x.id + '\',this)">Descartar</button></div></div>';
    }).join('') + '</div>' : '';
  }
  function formCola() {
    abrir('<h2>' + (cola.length ? 'Por enviar a Google (' + cola.length + ')' : rechazados.length ? 'Cambios sin guardar' : 'Todo está en Google ✓') + '</h2>' +
      '<div class="suave chico" id="cola-lista">' + (cola.length ? 'Ya están aplicados en el teléfono. Se envían solos cuando haya internet.' : 'No queda nada pendiente.') + '</div>' +
      (cola.length ? '<div class="caja sinpad" style="margin-top:10px;background:var(--fondo)">' + cola.map(function (it) {
        return '<div class="item" style="cursor:default"><span class="cuerpo"><span class="nombre" style="display:block">' + esc(it.desc || it.accion) + '</span><span class="det" style="display:block">' + hace(it.creado) + '</span></span>' +
          '<button class="chip" onclick="App.quitarDeCola(\'' + it.id + '\', this)">Quitar</button></div>';
      }).join('') + '</div>' + (ultimoErrorCola ? '<div class="suave chico" style="margin-top:8px">⚠️ Último intento: ' + esc(ultimoErrorCola) + '</div>' : '') : '') +
      listaRechazados() +
      '<div class="acciones">' + (cola.length ? '<button class="btn" onclick="App.reintentarCola()">Reintentar ahora</button>' : '') + '<button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  /** Cierra el formulario y muestra el resultado al instante (lo de la cola ya está aplicado). */
  function hecho(msg) { cerrar(); toast(msg); if (D) pintar(); }

  function srv(fn, args, ok, boton, mal) {
    ocupar(boton);
    llamar(fn, args).then(function (x) { liberar(boton, true); ok(x); }, function (e) {
      liberar(boton, false);
      if (mal) mal(e);
      var msg = e && e.message ? e.message : String(e);
      if (msg.indexOf('PIN_REQUERIDO') >= 0) { token = null; guardar('mf-ses', null, sessionStorage); bloquear(); return; }
      if (msg.indexOf('CLAVE_INVALIDA') >= 0) { mostrarConexion('La clave ya no es válida. Escribí la clave actual.'); return; }
      $('cargando').style.display = 'none';
      toast('⚠️ ' + msg, 7000);
    });
  }
  // ---- datos guardados en el teléfono: la app abre al instante y se actualiza por detrás
  function leerJSONSeguro(k) { try { var t = localStorage.getItem(k); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function leerCache() { try { var t = localStorage.getItem('mf-cache'); return t ? limpiarD(JSON.parse(t)) : null; } catch (e) { return null; } }
  function limpiarD(d) {
    if (d && d.sobres) {
      d.sobres = d.sobres.filter(C.esSobreReal);
      // v2.14 (#58f): los archivados se guardan aparte (no salen en el reparto ni en las listas)
      var ts = d.sobres.concat(d.sobresArch || []);
      d.sobres = ts.filter(function (x) { return !x.archivado; }); d.sobresArch = ts.filter(function (x) { return x.archivado; });
    }
    if (d && d.fondos) {   // v2.14 (#58g): subcuentas archivadas aparte
      var fa = d.fondos.filter(function (x) { return x.archivada; });
      if (fa.length || d.fondosArch) { var todos = d.fondos.concat(d.fondosArch || []); d.fondos = todos.filter(function (x) { return !x.archivada; }); d.fondosArch = todos.filter(function (x) { return x.archivada; }); }
    }
    if (d && d.cuentas) {
      d.cuentas = d.cuentas.filter(C.esCuentaReal);
      // v2.5.7: "Ahorros BCR colones" y "Ahorros BCR Colones" son la misma cuenta (mayúsculas, tildes, espacios)
      var canon = {}; d.cuentas.forEach(function (c) { canon[C.normNom(c.nombre)] = c.nombre; });
      (d.movimientos || []).forEach(function (m) { var k = m.cuenta && canon[C.normNom(m.cuenta)]; if (k) m.cuenta = k; });
      (d.tasaCero || []).forEach(function (x) { var k = x.tarjeta && canon[C.normNom(x.tarjeta)]; if (k) x.tarjeta = k; });
    }
    return d;
  }   // v2.4: sin filas de totales/notas
  function guardarCache(json) { try { localStorage.setItem('mf-cache', json); } catch (e) { /* sin espacio: no pasa nada */ } }
  var pintarPendiente = false;
  function sincronizando() { /* v1.9: la descarga es silenciosa */ }
  function escribiendo() { var e = document.activeElement; return e && /INPUT|SELECT|TEXTAREA/.test(e.tagName) && !$('panel').contains(e); }
  function cargar(cb) {
    sincronizando(true);
    var n0 = envios;
    srv('obtenerDatos', [], function (json) {
      if (n0 !== envios && D) { if (cb) cb(); return; }   // llegó algo a Google mientras tanto: viene otra recarga más fresca
      aplicarDatos(json, cb);
    }, null, function () { sincronizando(false); });
  }
  /** Pone los datos que llegaron de Google (v2.14: también marca las compras que entraron desde la última vez). */
  function aplicarDatos(json, cb) {
    var previo = D;
    D = limpiarD(JSON.parse(json));
    hoy = new Date(D.hoy);
    reaplicarCola();   // lo que todavía no llegó a Google se sigue viendo
    guardarCache(JSON.stringify(D)); guardar('mf-cache-t', String(Date.now()));   // v2.14: hora de los datos frescos
    marcarNuevas(previo, D);
    if (D.ajustes) { AJ = D.ajustes; pinActivo = AJ.pinActivo; guardar('mf-aj', JSON.stringify(AJ)); }
    sincronizando(false);
    $('cargando').style.display = 'none';
    if (escribiendo()) pintarPendiente = true; else pintar();   // no borrar lo que la persona está escribiendo
    if (cb) cb();
    if (cola.length) enviarCola();
    if (/compartido=1/.test(location.search)) setTimeout(revisarCompartido, 300);
    revMigrar(); revEnviar();   // v2.31.0 (#95)
    intentarRepartoSalario(); finPlanPendiente(); migrarEspejo(); autoIVA(); autoCuotasTC(); autoPlanEsp(); autoSacado(); autoMetido(); avisosPresupuesto();
    var irA = (location.search.match(/[?&]ir=([a-z]+)/) || [])[1];   // v2.5: al tocar un aviso
    if (irA && !cargar.irHecho) { cargar.irHecho = true; history.replaceState(null, '', location.pathname); ir(irA); }
    if (!cargar.verRevisada) { cargar.verRevisada = true; revisarVersion(); cfgSW(); }
  }

  // ------------------------------------------------------------ navegación
  var PRINCIPALES = ['inicio', 'movimientos', 'tarjetas', 'ajustes'];
  var NAV = [['inicio', 'Inicio', 'inicio'], ['movimientos', 'Movimientos', 'lista'], ['tarjetas', 'Tarjetas', 'tarjeta'], ['ajustes', 'Ajustes', 'ajustes']];
  /** v2.0: el + amarillo va arriba a la derecha en las pantallas principales */
  var ICO_CALC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="5.5" width="8" height="4" rx="1"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/></svg>';
  /** v2.13.0 (#56): la calculadora va en el encabezado, al lado del + */
  function botonMas() { return '<button class="btn-mas" aria-label="Registrar" onclick="App.formRapido()">' + ico('mas') + '</button>'; }
  var origen = 'inicio';
  // ---- botón "atrás" del teléfono: cierra el formulario, vuelve a la pantalla anterior o (en Inicio) avisa antes de salir
  var pila = [], armado = false;
  function armar() { if (armado) return; try { history.pushState({ mf: 1 }, ''); armado = true; } catch (e) { /* nada */ } }
  window.addEventListener('popstate', function () {
    armado = false;
    if ($('bloqueo').classList.contains('ver') || $('conexion').classList.contains('ver')) return armar();
    if ($('velo').classList.contains('abierto')) { cerrar(); return armar(); }
    if (pila.length) { irDirecto(pila.pop()); return armar(); }
    if (pantalla !== 'inicio') { irDirecto('inicio'); return armar(); }
    toast('Tocá atrás otra vez para salir', 2400);
    setTimeout(armar, 2500);
  });
  function ir(p, chip) {
    if (p !== pantalla) {
      if (PRINCIPALES.indexOf(p) >= 0) pila = p === 'inicio' ? [] : ['inicio'];
      else if (pila[pila.length - 1] === p) pila.pop();
      else { pila.push(pantalla); if (pila.length > 30) pila.shift(); }
    }
    armar();
    irDirecto(p, chip);
  }
  function irDirecto(p, chip) {
    if (p !== 'lista') pantallaEncendida(false);
    if (p !== 'movimientos') selMov = null;
    if (editIni && p !== 'inicio') { guardar('mf-inicio', JSON.stringify(editIni)); editIni = null; }   // v2.5: salir de editar Inicio guarda
    if (PRINCIPALES.indexOf(pantalla) >= 0 && PRINCIPALES.indexOf(p) < 0) origen = pantalla;
    if (p === 'calculadora') { calcVista = 'datos'; if (pantalla !== 'calculadora' && !calcConservar) limpiarCalc(); calcConservar = false; }
    if (p !== pantalla) { plegAbierto = {}; if (p === 'tarjetas') tarjetaAbierta = null; }
    pantalla = p;
    if (chip) filtro.chip = chip;
    pintarPendiente = false;
    window.scrollTo(0, 0);
    pintar();
  }
  function volver() { if (pila.length) irDirecto(pila.pop()); else irDirecto(PRINCIPALES.indexOf(origen) >= 0 ? origen : 'inicio'); }
  function cambiarMes(delta) { mes = new Date(mes.getFullYear(), mes.getMonth() + delta, 1); pintar(); }
  function botonAtras(accion) {
    return '<button class="btn-icono" aria-label="Volver" onclick="' + (accion || 'App.volver()') + '">' + ico('atras') + '</button>';
  }
  function cabMes(titulo, extra) {
    var sub = PRINCIPALES.indexOf(pantalla) < 0;
    if (!sub) return '<div class="cab cab2"><div class="cab2-fila"><div class="sobretitulo">' + nombreMes(mes) + '</div><div class="mesnav">' + (extra || '') +
      '<button class="btn-icono" aria-label="Mes anterior" onclick="App.cambiarMes(-1)">' + ico('atras') + '</button>' +
      '<button class="btn-icono" aria-label="Mes siguiente" onclick="App.cambiarMes(1)">' + ico('adelante') + '</button>' + botonMas() + '</div></div><h1 class="titulo">' + titulo + '</h1></div>';
    return '<div class="cab"><div class="atras-cab">' + (sub ? botonAtras() : '') + '<div><div class="sobretitulo">' + nombreMes(mes) + '</div><h1 class="titulo">' + titulo + '</h1></div></div>' +
      '<div class="mesnav">' + (extra || '') +
      '<button class="btn-icono" aria-label="Mes anterior" onclick="App.cambiarMes(-1)">' + ico('atras') + '</button>' +
      '<button class="btn-icono" aria-label="Mes siguiente" onclick="App.cambiarMes(1)">' + ico('adelante') + '</button>' + (sub ? '' : botonMas()) + '</div></div>';
  }
  function cabSimple(titulo, sub, accion, derecha) {
    return '<div class="cab"><div class="atras-cab">' + botonAtras(accion) + '<div>' + (sub ? '<div class="sobretitulo">' + sub + '</div>' : '') + '<h1 class="titulo">' + titulo + '</h1></div></div>' + (derecha || '') + '</div>';
  }
  /** v2.1: botón de agregar con nombre, arriba a la derecha */
  function botonNuevo(texto, accion) { return '<button class="btn-nuevo" onclick="' + accion + '">＋ ' + texto + '</button>'; }
  /** v2.1: sección que se abre y se cierra (siempre cerrada al entrar a la pantalla) */
  var plegAbierto = {};
  function plegable(id, titulo, derecha, cuerpo, clase) {
    return '<details class="pleg' + (clase ? ' ' + clase : '') + '"' + (plegAbierto[id] ? ' open' : '') + ' ontoggle="App.pleg(\'' + id + '\',this.open)"><summary><span class="pl-t">' + titulo + '</span>' +
      '<span class="pl-d">' + (derecha || '') + '</span><span class="flecha">›</span></summary><div class="pl-c">' + cuerpo + '</div></details>';
  }

  function pintar() {
    if (!D) return;
    sbMemo = null;
    var res = C.resumenMes(D, mes);
    var sob = C.sobres(D, mes, res);
    var activa = PRINCIPALES.indexOf(pantalla) >= 0 ? pantalla : origen;
    $('tabs').innerHTML = NAV.map(function (t) {
      return '<button class="' + (t[0] === activa ? 'on' : '') + '" onclick="App.ir(\'' + t[0] + '\')"' + (t[0] === activa ? ' aria-current="page"' : '') + '><span class="tab-ic">' + ico(t[2]) +
        (t[0] === 'ajustes' ? badgeCola() : '') + '</span>' + t[1] + '</button>';
    }).join('');
    chipsGuardar();
    document.querySelectorAll('.pantalla').forEach(function (s) { s.classList.toggle('activa', s.id === 'p-' + pantalla); });
    ({
      inicio: pInicio, movimientos: pMovimientos, tarjetas: pTarjetas, sobres: pSobres, prestamo: pPrestamo, ajustes: pAjustes,
      mas: pMas, calculadora: pCalc, tasacero: pTasaCero, tcdetalle: pTCDetalle, porasignar: pPorAsignar, reparto: pReparto, limpiar: pLimpiar, fondos: pFondos, medeben: pMeDeben, super: pSuper, lista: pLista, plan: pPlan, sobre: pSobre, ctamov: pCtaMov, revisar: pRevisar, aldia: pAlDia, viajes: pViajes, viaje: pViaje, reportes: pReportes, patrimonio: pPatrimonio, presupuesto: pPresupuesto
    })[pantalla](res, sob);
    chipsArreglar();   // v2.25.0 (#86)
    formatearMontos();
    montarCalc(); if (CALC.abierta) pintarCalc();
  }

  // ---- v2.25.0 (#86): filas de chips que se deslizan: no brincan al inicio al tocar un chip, el elegido queda centrado
  // (con un deslizado suave) y se sombrea el borde cuando hay más chips de ese lado.
  var chipsPos = {};
  var SEL_CHIPS = '.chips.desliza, .rap .chips';
  function chipsGuardar() {
    var p = document.getElementById('p-' + pantalla); if (!p) return;
    p.querySelectorAll(SEL_CHIPS).forEach(function (c, i) { chipsPos[pantalla + ':' + i] = c.scrollLeft; });
  }
  function chipsArreglar(raiz) {
    var p = raiz || document.getElementById('p-' + pantalla); if (!p) return;
    p.querySelectorAll(SEL_CHIPS).forEach(function (c, i) {
      var k = pantalla + ':' + i;
      if (!raiz && chipsPos[k] !== undefined) c.scrollLeft = chipsPos[k];
      if (!c._chFx) { c._chFx = 1; c.addEventListener('scroll', function () { chipsBordes(c); }, { passive: true }); }
      var on = c.querySelector('.chip.on');
      if (on && c.scrollWidth > c.clientWidth + 4) {
        var obj = on.offsetLeft - (c.clientWidth - on.offsetWidth) / 2;
        obj = Math.max(0, Math.min(obj, c.scrollWidth - c.clientWidth));
        if (Math.abs(obj - c.scrollLeft) > 2) { try { c.scrollTo({ left: obj, behavior: 'smooth' }); } catch (e) { c.scrollLeft = obj; } }
      }
      chipsBordes(c);
    });
  }
  function chipsBordes(c) {
    var izq = c.scrollLeft > 4, der = c.scrollLeft + c.clientWidth < c.scrollWidth - 4;
    c.classList.toggle('mas-izq', izq); c.classList.toggle('mas-der', der);
  }

  // ------------------------------------------------------------ INICIO
  function oculto() { return guardado('mf-privado', 'no') === 'si'; }
  function botonOjo() {
    var o = oculto();
    return '<button class="ojo" aria-label="' + (o ? 'Mostrar montos' : 'Ocultar montos') + '" onclick="App.privado(' + (!o) + ')">' + ico(o ? 'ojoNo' : 'ojo') + '</button>';
  }
  // ---- v2.0: Inicio con widgets que se eligen y ordenan en Ajustes → Apariencia → Tu inicio
  var WIDGETS = [
    ['queda', 'Te quedan / Gastado', 'Grande, arriba', true],
    ['sobreBajo', 'Sobre más bajo', 'Pequeño', true],
    ['proxPago', 'Próximo pago', 'Pequeño', true],
    ['viaje', 'Viaje activo', 'Ancho · solo cuando hay un viaje', true],
    ['tasaCero', 'Tasa cero del mes', 'Pequeño', false],
    ['fondos', 'Fondos de inversión', 'Pequeño', false],
    ['prestamo', 'Cuota de la casa', 'Pequeño', false],
    ['sobres', 'Sobres (los más usados)', 'Ancho', false],
    ['medeben', 'Me deben', 'Pequeño · solo si alguien te debe', true],
    ['accesos', 'Accesos rápidos', 'Fila de íconos (incluye Más)', true],
    ['ultimos', 'Últimos movimientos', 'Ancho', true]
  ];
  // v2.5: tamaños por widget (Chico = media fila, Mediano = fila entera, Grande = fila entera y más grande)
  var TAMANOS = { queda: 'SML', sobreBajo: 'SML', proxPago: 'SML', tasaCero: 'SML', fondos: 'SML', prestamo: 'SML', medeben: 'SML', viaje: 'M', sobres: 'ML', accesos: 'M', ultimos: 'ML' };
  var TAM_INICIAL = { queda: 'L', sobreBajo: 'S', proxPago: 'S', tasaCero: 'S', fondos: 'S', prestamo: 'S', medeben: 'S' };
  var NOM_TAM = { S: 'Chico', M: 'Mediano', L: 'Grande' };
  var VACIO = { viaje: ['✈', 'Ningún viaje en curso · Crear uno ›', 'viajes'], medeben: ['🤝', 'Nadie te debe ✓', 'medeben'], tasaCero: ['◷', 'Sin cuotas tasa cero', 'tasacero'],
    fondos: ['📈', 'Sin fondos todavía · Agregar ›', 'fondos'], prestamo: ['🏠', 'Sin préstamo anotado', 'prestamo'], sobres: ['✉', 'Configurá tus sobres ›', 'sobres'],
    sobreBajo: ['✉', 'Configurá tus sobres ›', 'sobres'], proxPago: ['📅', 'Sin pagos próximos', 'tarjetas'] };
  function tamanosDe(k) { return /^acc:/.test(k) ? 'SM' : (TAMANOS[k] || 'M'); }
  function nomTam(k, t) { return /^acc:/.test(k) ? (t === 'S' ? 'Mediano' : 'Ancho') : NOM_TAM[t]; }
  function defWidget(k) { if (/^acc:/.test(k)) { var it = ITEMS[k.slice(4)] || ['Acceso']; return [k, it[0], 'Acceso', true]; } return WIDGETS.filter(function (x) { return x[0] === k; })[0]; }
  /** v2.5: un acceso puesto como widget (Mediano = media fila, Ancho = fila entera) con un dato útil */
  function datoAcceso(c, res) {
    try {
      if (c === 'planpago') { var ts = tarjetasActivas(), tt = 0; ts.forEach(function (x) { tt += totalSinPagar(x.nombre); }); return [din(tt, 'CRC'), 'sin pagar en ' + ts.length + ' tarjeta' + (ts.length === 1 ? '' : 's')]; }
      if (c === 'super') { var l = (LISTAS || [])[0]; return l ? [l.nombre, l.marcados + ' de ' + l.total + ' en el carrito'] : ['Tus listas', 'Crear una lista']; }
      if (c === 'inversiones') { var fl = D.fondos ? FD().lista : [], tf = 0; fl.forEach(function (f) { if (f.moneda === 'CRC') tf += f.saldo; }); return [din(tf, 'CRC'), fl.length + ' subcuenta' + (fl.length === 1 ? '' : 's')]; }
      if (c === 'sobres') { return sinServidorSobres() ? ['Sobres', ''] : [din(SB().total.CRC, 'CRC'), SB().pendientes.length ? SB().pendientes.length + ' por asignar' : 'todo asignado']; }
      if (c === 'prestamo') { return D.prestamo && D.prestamo.estimado ? [din(D.prestamo.estimado.total, 'CRC'), D.prestamo.proximoVenc ? 'cuota ' + enDias(C.diasEntre(hoy, new Date(D.prestamo.proximoVenc))) : ''] : ['Préstamo', '']; }
      if (c === 'tasacero') { return [din(res.cuotasTC.CRC, 'CRC'), 'cuotas de este mes']; }
      if (c === 'recurrentes' && D.recurrentes) { var ra = D.recurrentes.filter(function (r) { return r.activo; }), rt = 0; ra.forEach(function (r) { rt += r.moneda === 'USD' ? r.monto * (D.tipoCambio || 0) : r.monto; }); return [din(rt, 'CRC'), ra.length + ' activo' + (ra.length === 1 ? '' : 's') + ' al mes']; }
      if (c === 'medeben') { var md = C.meDeben(D); return [md.total.CRC ? din(md.total.CRC, 'CRC') : 'Nadie', md.personas.length ? md.personas.length + ' persona' + (md.personas.length === 1 ? '' : 's') : 'te debe nada']; }
      if (c === 'viajes') { var v = (D.viajes || [])[0]; return v ? [esc(v.nombre || 'Viaje'), (D.viajes || []).length + ' viaje' + ((D.viajes || []).length === 1 ? '' : 's')] : ['Viajes', 'Crear un presupuesto']; }
      if (c === 'tarjetas') { var dt = 0; D.cuentas.forEach(function (x) { if (x.activa && x.tipo === 'Tarjeta de crédito') dt += C.deudaTarjeta(D, x).CRC; }); return [din(dt, 'CRC'), 'deuda de tarjetas hoy']; }
      if (c === 'reportes' || c === 'categorias') { return [din(res.total.CRC, 'CRC'), 'gastado este mes']; }
    } catch (e) { /* sin datos */ }
    var it = ITEMS[c] || ['', ''];
    return [esc(it[0]), 'Abrir'];
  }
  function svgItem(c) { var it = ITEMS[c]; return '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="b" d="' + it[1] + '"/>' + (it[2] ? '<path class="a" d="' + it[2] + '"/>' : '') + '</svg>'; }
  function widgetAcceso(c, res, tam) {
    var it = ITEMS[c]; if (!it) return '';
    var d = datoAcceso(c, res);
    if (tam === 'M') return '<button class="widget acc-ancho" onclick="App.abrirItem(\'' + c + '\')"><span class="acc-ic tile"><span class="ic">' + svgItem(c) + '</span></span><span class="acc-c"><span class="w-n">' + esc(it[0]) + '</span><span class="w-t">' + d[1] + '</span></span><span class="w-v acento">' + d[0] + '</span></button>';
    return '<button class="widget acc-med" onclick="App.abrirItem(\'' + c + '\')"><span class="acc-ic tile"><span class="ic">' + svgItem(c) + '</span></span><span class="w-t">' + esc(it[0]) + '</span><span class="w-n">' + d[0] + '</span><span class="w-v chico-v suave">' + d[1] + '</span></button>';
  }
  function widgetsInicio() {
    var guardados = leerJSONSeguro('mf-inicio');
    var base = WIDGETS.map(function (w) { return { k: w[0], on: w[3] }; });
    var lista = !Array.isArray(guardados) ? base : guardados.filter(function (x) { return x && (WIDGETS.some(function (w) { return w[0] === x.k; }) || (/^acc:/.test(x.k) && ITEMS[x.k.slice(4)])); });
    if (Array.isArray(guardados)) base.forEach(function (b) { if (!lista.some(function (x) { return x.k === b.k; })) lista.push(b); });   // widgets nuevos de versiones futuras
    lista.forEach(function (w) { var ok = tamanosDe(w.k); if (!w.t || ok.indexOf(w.t) < 0) w.t = TAM_INICIAL[w.k] && ok.indexOf(TAM_INICIAL[w.k]) >= 0 ? TAM_INICIAL[w.k] : ok.charAt(0) === 'S' && ok.length === 1 ? 'S' : (ok.indexOf('M') >= 0 ? 'M' : ok.charAt(0)); });
    return lista;
  }
  function proximosPagos() {
    var pagos = [];
    D.cuentas.forEach(function (c) {
      if (!c.activa || c.tipo !== 'Tarjeta de crédito' || !c.diaPago) return;
      var f = C.proximaFecha(c.diaPago, hoy);
      pagos.push({ nombre: c.nombre, cuenta: c, dias: C.diasEntre(hoy, f), fecha: f });
    });
    if (D.prestamo && D.prestamo.proximoVenc) pagos.push({ nombre: 'Cuota de la casa', prestamo: true, dias: C.diasEntre(hoy, new Date(D.prestamo.proximoVenc)) });
    return pagos.sort(function (a, b) { return a.dias - b.dias; });
  }
  function enDias(d) { return d < 0 ? 'vencido' : d === 0 ? 'hoy' : d === 1 ? 'mañana' : 'en ' + d + ' días'; }
  function wChico(onclick, titulo, nombre, valor, cls) {
    return '<button class="widget" onclick="' + onclick + '"><span class="w-t">' + titulo + '</span><span class="w-n">' + nombre + '</span><span class="w-v ' + (cls || '') + '">' + valor + '</span></button>';
  }
  function widget(k, res, tam) {
    if (/^acc:/.test(k)) return widgetAcceso(k.slice(4), res, tam);
    if (k === 'queda') {
      var ing = res.ingresos.CRC, q = res.queda.CRC, pct = ing ? res.total.CRC / ing : 0;
      return '<div class="widget ancho grande-w"><div class="fila"><span class="w-t">' + (ing ? 'Te quedan este mes' : 'Gastado este mes') + '</span>' + botonOjo() + '</div>' +
        '<div class="w-grande ' + (ing ? (q < 0 ? 'rojo' : 'verde-pos') : '') + '">' + din(ing ? q : res.total.CRC, 'CRC') + '</div>' +
        (ing ? barra(pct, pct >= 0.9) : '') +
        '<div class="w-sub">' + (ing ? 'Gastado ' + din(res.total.CRC, 'CRC') : 'Ingresos ' + din(0, 'CRC')) + (res.total.USD ? ' · ' + din(res.total.USD, 'USD') : '') +
        (res.cuotasTC.CRC || res.cuotasTC.USD ? '<br>Incluye cuotas tasa cero ' + din(res.cuotasTC.CRC, 'CRC') + (res.cuotasTC.USD ? ' + ' + din(res.cuotasTC.USD, 'USD') : '') : '') + '</div></div>';
    }
    if (k === 'sobreBajo') {
      if (sinServidorSobres()) return '';
      var cand = SB().lista.filter(function (s) { return s.moneda === 'CRC' && s.tipo !== 'Ahorro' && s.tipo !== 'Fijo'; }).sort(function (a, b) { return a.saldo - b.saldo; });
      if (!cand.length) return '';
      var s = cand[0];
      return wChico("App.ir('sobres')", '✉ Sobre más bajo', esc(nomSobre(s.nombre)), din(s.saldo, 'CRC'), s.saldo < 10000 ? 'rojo' : '');
    }
    if (k === 'proxPago') {
      var p = proximosPagos()[0];
      if (!p) return '';
      return wChico(p.prestamo ? "App.ir('prestamo')" : "App.ir('tarjetas')", '📅 Próximo pago', esc(p.nombre), enDias(p.dias), p.dias <= 3 ? 'rojo' : 'acento');
    }
    if (k === 'viaje') { var tv = D.viajes ? tarjetaViajeInicio() : ''; return tv ? tv.replace('class="caja"', 'class="caja ancho"') : ''; }
    if (k === 'tasaCero') {
      if (!D.tasaCero.length) return '';
      return wChico("App.ir('tasacero')", '◷ Tasa cero', 'Cuotas del mes', din(res.cuotasTC.CRC, 'CRC') + (res.cuotasTC.USD ? '<small> + ' + din(res.cuotasTC.USD, 'USD') + '</small>' : ''));
    }
    if (k === 'fondos') {
      if (!D.fondos || !D.fondos.length) return '';
      var fl = FD().lista, tot = 0, it = 0;
      fl.forEach(function (f) { if (f.moneda === 'CRC') { tot += f.saldo; it += f.intereses || 0; } });
      return wChico("App.ir('fondos')", '📈 Fondos', din(tot, 'CRC'), it ? '+' + din(it, 'CRC') + ' intereses' : fl.length + ' subcuentas', 'verde-pos chico-v');
    }
    if (k === 'prestamo') {
      if (!D.prestamo || !D.prestamo.proximoVenc) return '';
      var dd = C.diasEntre(hoy, new Date(D.prestamo.proximoVenc));
      return wChico("App.ir('prestamo')", '🏠 Cuota de la casa', din(D.prestamo.estimado.total, 'CRC'), enDias(dd), dd <= 3 ? 'rojo' : 'acento');
    }
    if (k === 'medeben') {
      var md = C.meDeben(D);
      if (!md.lista.length) return '';
      return wChico("App.ir('medeben')", '🤝 Me deben', md.personas.length + ' persona' + (md.personas.length === 1 ? '' : 's'), md.total.CRC ? din(md.total.CRC, 'CRC') : din(md.total.USD, 'USD'), 'acento');
    }
    if (k === 'sobres') {
      if (sinServidorSobres()) return '';
      var sbI = SB(), lst = sbI.lista.filter(function (s) { return s.moneda === 'CRC'; }).sort(function (a, b) { return (b.pct || 0) - (a.pct || 0); }).slice(0, tam === 'L' ? 8 : 4);
      if (!lst.length) return '';
      return '<div class="caja ancho"><div class="fila"><h3>Sobres · ' + din(sbI.total.CRC, 'CRC') + '</h3><a href="#" onclick="App.ir(\'sobres\');return false" class="enlace">Ver todos</a></div>' + lst.map(function (s) {
        return '<div style="display:flex;flex-direction:column;gap:4px"><div class="fila" style="font-size:14px"><span>' + esc(nomSobre(s.nombre)) + '</span><span class="fuerte' + (s.saldo < 0 ? ' rojo' : '') + '">' + din(s.saldo, s.moneda) + '</span></div>' + barra(s.pct, s.pct >= 0.85) + '</div>';
      }).join('') + '</div>';
    }
    if (k === 'accesos') {
      return '<div class="ancho"><div class="accesos fila-accesos">' + accesos().slice(0, MAX_ACCESOS).concat(['mas']).map(function (x) {
        return editIni && x !== 'mas' ? '<span class="tile-ed">' + tile(x, false) + '<button class="wi-x" aria-label="Quitar ' + esc(ITEMS[x][0]) + '" onclick="App.iniQuitarAcceso(\'' + x + '\')">×</button></span>' : tile(x, false);
      }).join('') + '</div></div>';
    }
    if (k === 'ultimos') {
      if (!res.movimientos.length) return '<div class="caja vacio ancho">No hay movimientos en ' + nombreMes(mes).toLowerCase() + '.<br>Tocá el + amarillo para agregar uno.</div>';
      return '<div class="caja sinpad ancho"><div class="fila" style="padding:14px 16px 4px"><h3>Últimos movimientos</h3><a href="#" onclick="App.ir(\'movimientos\');return false" class="enlace">Ver todos</a></div>' +
        res.movimientos.slice(0, tam === 'L' ? 8 : 4).map(itemMov).join('') + '</div>';
    }
    return '';
  }
  function avisosInicio(res) {
    var h = tarjetasVersion() + tarjetaSalario() + tarjetaServicios() + tarjetaPlanes();
    var linea = function (icono, texto, accion, alerta) {
      return '<button class="linea-aviso' + (alerta ? ' alerta' : '') + '" onclick="' + accion + '"><span class="li-ic">' + icono + '</span><span class="li-t">' + texto + '</span><span class="enlace">Ver ›</span></button>';
    };
    if (rechazados.length) h = linea('⚠️', '<b>' + rechazados.length + '</b> ' + (rechazados.length > 1 ? 'cambios no se guardaron' : 'cambio no se guardó') + ' · tocá para reintentar', 'App.formCola()', true) + h;
    // v2.6.0: "sin categoría" y "por asignar" ahora están en la tarjeta «Para revisar» de arriba
    if (D.fondos) { var f = FD().pendientes.length; if (f) h += linea('📈', '<b>' + f + '</b> ' + (f > 1 ? 'inversiones' : 'inversión') + ' sin subcuenta', "App.ir('fondos')"); }
    return h ? '<div class="ancho avisos">' + h + '</div>' : '';
  }
  function pInicio(res) {
    var h = cabMes('Resumen'), ed = !!editIni;
    var ws = (editIni || widgetsInicio()).filter(function (w) { return w.on; });
    var cuerpo = '', avisosPuestos = false;
    var avisos = function () { var a = avisosInicio(res); return a ? '<div class="wi wi-M wi-fijo">' + a + '</div>' : ''; };
    ws.forEach(function (w) {
      if (!avisosPuestos && (w.k === 'accesos' || w.k === 'ultimos' || w.k === 'sobres')) { cuerpo += avisos(); avisosPuestos = true; }
      var html = widget(w.k, res, w.t), def = defWidget(w.k);
      if (!html) {   // v2.5.2: un widget sin datos se ve igual, con un mensaje (antes desaparecía y parecía que no se había agregado)
        var vac = VACIO[w.k] || ['', 'Sin datos por ahora', ''];
        html = '<button class="widget wi-vacio"' + (vac[2] ? ' onclick="App.ir(\'' + vac[2] + '\')"' : '') + '><span class="w-t">' + (vac[0] ? vac[0] + ' ' : '') + esc(def[1]) + '</span><span class="w-v chico-v suave">' + vac[1] + '</span></button>';
      }
      var tams = tamanosDe(w.k);
      cuerpo += '<div class="wi wi-' + w.t + '" data-k="' + w.k + '">' + html +
        (ed ? '<div class="wi-capa"></div><button class="wi-x" aria-label="Quitar ' + esc(def[1]) + '" onclick="App.iniQuitar(\'' + w.k + '\')">×</button>' +
          '<button class="wi-mover" aria-label="Mover" data-k="' + w.k + '">⠿</button>' +
          '<span class="wi-flechas"><button aria-label="Subir" onclick="App.iniMover(\'' + w.k + '\',-1)">↑</button><button aria-label="Bajar" onclick="App.iniMover(\'' + w.k + '\',1)">↓</button></span>' +
          (tams.length > 1 ? '<button class="wi-tam" onclick="App.iniTam(\'' + w.k + '\')">' + nomTam(w.k, w.t) + ' ⤢</button>' : '') : '') + '</div>';
    });
    if (!avisosPuestos) cuerpo += avisos();
    if (!ed) h += tarjetaRevisar(res);   // v2.6.0
    h += (ed ? '<div class="ayuda-edit">Mantené presionado y arrastrá (o usá ↑ ↓) · × quita · Tamaño cambia</div>' : '') + '<div class="widgets' + (ed ? ' editando' : '') + '">' + cuerpo + '</div>';
    h += ed ? '<div class="barra-edit"><button onclick="App.iniAgregarW()">＋ Widget</button><button onclick="App.iniAgregarA()">＋ Acceso</button><button class="ok" onclick="App.iniListo()">Listo</button></div><div style="height:90px"></div>'
      : '<button class="enlace-editar" onclick="App.editarInicio()">✏ Editar Inicio</button>';
    $('p-inicio').innerHTML = h;
    if (ed) activarArrastre();
  }
  // ---- v2.5: editar Inicio ahí mismo (mantener presionado)
  var editIni = null, presIni = null, suprimirClick = false;
  function editarInicio() { if (pantalla !== 'inicio') ir('inicio'); editIni = widgetsInicio(); pintar(); vibrar(); }
  function vibrar() { if (navigator.vibrate) { try { navigator.vibrate(20); } catch (e) { /* nada */ } } }
  function iniQuitar(k) { if (/^acc:/.test(k)) editIni = editIni.filter(function (w) { return w.k !== k; }); else editIni.forEach(function (w) { if (w.k === k) w.on = false; }); pintar(); }
  function iniTam(k) { editIni.forEach(function (w) { if (w.k === k) { var o = tamanosDe(k); w.t = o.charAt((o.indexOf(w.t) + 1) % o.length); } }); pintar(); }
  function iniMover(k, d) {
    var vis = editIni.filter(function (w) { return w.on; }), i = vis.map(function (w) { return w.k; }).indexOf(k), j = i + d;
    if (i < 0 || j < 0 || j >= vis.length) return;
    var a = editIni.indexOf(vis[i]), b = editIni.indexOf(vis[j]), tmp = editIni[a]; editIni[a] = editIni[b]; editIni[b] = tmp;
    pintar(); vibrar();
  }
  function iniListo() { guardar('mf-inicio', JSON.stringify(editIni)); editIni = null; pintar(); toast('✅ Inicio guardado'); }
  function iniAgregarW() {
    var fuera = editIni.filter(function (w) { return !w.on && !/^acc:/.test(w.k); });
    abrir('<h2>Agregar widget</h2>' + (fuera.length ? '<div class="caja sinpad">' + fuera.map(function (w) {
      var d = WIDGETS.filter(function (x) { return x[0] === w.k; })[0];
      return '<button class="opcion" onclick="App.iniActivar(\'' + w.k + '\')"><span class="cuerpo"><span class="nombre" style="display:block">' + esc(d[1]) + '</span><span class="det" style="display:block">' + esc(d[2]) + '</span></span><b class="acento" style="font-size:22px">＋</b></button>';
    }).join('') + '</div>' : '<div class="caja vacio">Ya están todos en Inicio.</div>') +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button><button class="btn sec" onclick="App.iniFabrica()">Volver a lo de fábrica</button></div>');
  }
  function iniActivar(k) {
    var i = -1; editIni.forEach(function (w, j) { if (w.k === k) i = j; });
    var w = editIni.splice(i, 1)[0]; w.on = true;
    var u = -1; editIni.forEach(function (x, j) { if (x.k === 'ultimos' && x.on) u = j; });
    editIni.splice(u >= 0 ? u : editIni.length, 0, w);
    cerrar(); pintar(); toast('Agregado: ' + WIDGETS.filter(function (x) { return x[0] === k; })[0][1]);
  }
  function iniFabrica() { guardar('mf-inicio', null); editIni = widgetsInicio(); cerrar(); pintar(); toast('Inicio como venía de fábrica'); }
  var accSel = null, accTam = 'S';
  function accesoUsado(c) { return accesos().indexOf(c) >= 0 || (editIni || widgetsInicio()).some(function (w) { return w.k === 'acc:' + c && w.on; }); }
  function iniAgregarA(c, tam) {
    if (c) accSel = c; if (tam) accTam = tam;
    var lista = []; SECCIONES.forEach(function (s) { s[1].forEach(function (k) { if (k !== 'agregar' && !accesoUsado(k)) lista.push(k); }); });
    if (!accSel || accesoUsado(accSel)) accSel = lista[0] || null;
    var res = C.resumenMes(D, mes);
    var opT = function (v, n, s, barraW) { return '<button class="tam-op' + (accTam === v ? ' on' : '') + '" onclick="App.iniAgregarA(null,\'' + v + '\')"><span class="tam-dib" style="width:' + barraW + 'px"></span><b>' + n + '</b><span class="suave chico">' + s + '</span></button>'; };
    var prev = !accSel ? '' : accTam === 'I' ? '<div class="accesos fila-accesos" style="justify-content:flex-start">' + tile(accSel, false) + '</div>' : '<div class="widgets"><div class="wi wi-' + accTam + '">' + widgetAcceso(accSel, res, accTam) + '</div></div>';
    abrir('<h2>Agregar acceso</h2><div class="suave">Tocá uno y elegí cómo se ve en Inicio.</div>' +
      (lista.length ? '<div class="accesos" style="margin-top:10px">' + lista.map(function (k) { return '<button class="tile' + (k === accSel ? ' elegido' : '') + '" onclick="App.iniAgregarA(\'' + k + '\')"><span class="ic">' + svgItem(k) + '</span><span class="n">' + esc(ITEMS[k][0]) + '</span></button>'; }).join('') + '</div>' +
        '<div class="suave chico fuerte" style="margin-top:14px">¿CÓMO LO QUERÉS? · ' + esc(ITEMS[accSel][0]).toUpperCase() + '</div><div class="tam-ops">' + opT('I', 'Ícono', 'en la fila', 22) + opT('S', 'Mediano', 'media fila', 42) + opT('M', 'Ancho', 'fila entera', 84) + '</div>' +
        '<div class="suave chico" style="margin:12px 0 6px">Vista previa</div><div class="prev-acc">' + prev + '</div>' +
        '<div class="acciones"><button class="btn" onclick="App.agregarAcceso()">Agregar a Inicio</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>'
        : '<div class="caja vacio">Ya están todos en Inicio.</div><div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>'));
  }
  function agregarAcceso() {
    var c = accSel; if (!c) return;
    if (accTam === 'I') {
      var a = accesos();
      if (a.length >= MAX_ACCESOS) { cerrar(); return alternarAcceso(c); }   // pregunta cuál reemplazar
      a.push(c); guardar('mf-accesos', JSON.stringify(a));
    } else {
      var w = { k: 'acc:' + c, on: true, t: accTam }, u = -1;
      editIni.forEach(function (x, j) { if (x.k === 'ultimos' && x.on) u = j; });
      editIni.splice(u >= 0 ? u : editIni.length, 0, w);
    }
    cerrar(); pintar(); vibrar(); toast('✅ ' + ITEMS[c][0] + ' agregado a Inicio');
  }
  var arrastre = null;
  function activarArrastre() {
    Array.prototype.forEach.call(document.querySelectorAll('#p-inicio .widgets.editando > .wi[data-k]'), function (nodo) {
      nodo.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.wi-x, .wi-tam, .wi-flechas, .tile-ed .wi-x')) return;
        var manija = !!e.target.closest('.wi-mover'), x0 = e.clientX, y0 = e.clientY, id = e.pointerId;
        var empezar = function () { arrastre = { nodo: nodo, cont: nodo.parentNode, y: y0, id: id }; nodo.classList.add('arrastrando'); vibrar(); };
        if (manija) { e.preventDefault(); return empezar(); }
        var tm = setTimeout(empezar, 280);   // mantener presionado el widget entero
        var cancelar = function (ev) { if (arrastre) return; if (ev.type !== 'pointermove' || Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 10) { clearTimeout(tm); quitar(); } };
        var quitar = function () { ['pointermove', 'pointerup', 'pointercancel'].forEach(function (t2) { document.removeEventListener(t2, cancelar); }); };
        ['pointermove', 'pointerup', 'pointercancel'].forEach(function (t2) { document.addEventListener(t2, cancelar); });
      });
    });
  }
  var autoScroll = null;
  document.addEventListener('pointermove', function (ev) {
    if (!arrastre) return;
    var a = arrastre, bajo;
    a.ultY = ev.clientY;
    a.nodo.style.visibility = 'hidden'; bajo = document.elementFromPoint(ev.clientX, ev.clientY); a.nodo.style.visibility = '';
    var otro = bajo && bajo.closest && bajo.closest('#p-inicio .widgets.editando > .wi[data-k]');
    if (otro && otro !== a.nodo) {
      var r = otro.getBoundingClientRect(), antes = ev.clientY < r.top + r.height / 2 || (ev.clientY < r.bottom && ev.clientX < r.left + r.width / 2 && otro.classList.contains('wi-S'));
      a.cont.insertBefore(a.nodo, antes ? otro : otro.nextSibling);
    }
    // cerca del borde, la pantalla baja o sube sola
    var vel = ev.clientY < 90 ? -14 : ev.clientY > window.innerHeight - 170 ? 14 : 0;
    clearInterval(autoScroll); if (vel) autoScroll = setInterval(function () { window.scrollBy(0, vel); }, 16);
  });
  function soltarArrastre() {
    if (!arrastre) return;
    clearInterval(autoScroll);
    var a = arrastre; arrastre = null;
    a.nodo.classList.remove('arrastrando');
    var orden = Array.prototype.map.call(a.cont.querySelectorAll('.wi[data-k]'), function (n) { return n.dataset.k; });
    editIni.sort(function (x, y) { var ia = orden.indexOf(x.k), ib = orden.indexOf(y.k); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
    suprimirClick = true; setTimeout(function () { suprimirClick = false; }, 80);
  }
  document.addEventListener('pointerup', soltarArrastre);
  document.addEventListener('pointercancel', soltarArrastre);
  document.addEventListener('touchmove', function (ev) { if (arrastre) ev.preventDefault(); }, { passive: false });   // mientras se arrastra, la página no se desliza
  // mantener presionado en Inicio (widget o acceso) → editar
  document.addEventListener('pointerdown', function (e) {
    if (pantalla !== 'inicio' || editIni || !e.target.closest) return;
    var w = e.target.closest('#p-inicio .wi[data-k], #p-inicio .tile');
    if (!w) return;
    var x0 = e.clientX, y0 = e.clientY;
    clearTimeout(presIni);
    presIni = setTimeout(function () {
      presIni = null; suprimirClick = true; editarInicio();
      var fin = function () { document.removeEventListener('pointerup', fin); setTimeout(function () { suprimirClick = false; }, 80); };
      document.addEventListener('pointerup', fin);
    }, 550);
    var cancelar = function (ev) { if (ev.type !== 'pointermove' || Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 12) { clearTimeout(presIni); quitar(); } };
    var quitar = function () { ['pointermove', 'pointerup', 'pointercancel'].forEach(function (t2) { document.removeEventListener(t2, cancelar); }); };
    ['pointermove', 'pointerup', 'pointercancel'].forEach(function (t2) { document.addEventListener(t2, cancelar); });
  });
  document.addEventListener('click', function (e) { if (suprimirClick) { suprimirClick = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', function (e) { if (pantalla === 'inicio' && e.target.closest && e.target.closest('#p-inicio .wi, #p-inicio .tile')) e.preventDefault(); });
  function formInicio() {
    var ws = widgetsInicio();
    var nombre = function (k) { return WIDGETS.filter(function (w) { return w[0] === k; })[0]; };
    abrir('<h2>Tu inicio</h2><div class="suave">Elegí qué ver en Inicio y ordenalo con las flechas.</div><div class="caja sinpad" style="margin-top:12px">' + ws.map(function (w, i) {
      var d = nombre(w.k);
      return '<div class="opcion"><span class="orden"><button aria-label="Subir" onclick="App.moverWidget(' + i + ',-1)"' + (i ? '' : ' disabled') + '>▲</button><button aria-label="Bajar" onclick="App.moverWidget(' + i + ',1)"' + (i < ws.length - 1 ? '' : ' disabled') + '>▼</button></span>' +
        '<span class="cuerpo"><span class="nombre" style="display:block">' + esc(d[1]) + '</span><span class="det" style="display:block">' + esc(d[2]) + '</span></span>' +
        interruptor('wi-' + w.k, w.on, 'App.alternarWidget(\'' + w.k + '\',this.checked)', d[1]) + '</div>';
    }).join('') + '</div><div class="acciones"><button class="btn" onclick="App.cerrar()">Listo</button><button class="btn sec" onclick="App.restaurarInicio()">Volver a lo de fábrica</button></div>');
  }
  function guardarWidgets(ws) { guardar('mf-inicio', JSON.stringify(ws)); if (D) pintar(); }
  function moverWidget(i, d) { var ws = widgetsInicio(), j = i + d; if (j < 0 || j >= ws.length) return; var t = ws[i]; ws[i] = ws[j]; ws[j] = t; guardarWidgets(ws); formInicio(); }
  function alternarWidget(k, on) { var ws = widgetsInicio(); ws.forEach(function (w) { if (w.k === k) w.on = on; }); guardarWidgets(ws); }
  function restaurarInicio() { guardar('mf-inicio', null); if (D) pintar(); formInicio(); toast('Inicio como venía de fábrica'); }

  // ------------------------------------------------------------ ACCESOS Y PESTAÑA "MÁS"
  // Cada ícono: trazo blanco (b) + detalle de color (a)
  var ITEMS = {
    tarjetas: ['Tarjetas', 'M2 5h20v14H2zM2 10h20', 'M5 14h4v2H5z', 'ir:tarjetas'],
    ahorros: ['Ahorros', 'M5 9a7 6 0 0 1 14 0v6H5zM9 15v4M15 15v4', 'M11 5h2v2h-2z', 'ir:patrimonio'],
    prestamo: ['Préstamo', 'M3 11l9-7 9 7M5 10v10h14V10', 'M10 20v-5h4v5z', 'ir:prestamo'],
    inversiones: ['Fondos', 'M4 20V4M4 20h16M7 15l4-4 3 3 5-6', 'M18 7.5a1.5 1.5 0 1 0 0.01 0z', 'ir:fondos'],
    medeben: ['Me deben', 'M7 11a3 3 0 1 0 0.01 0zM2 20c0-3 2.5-5 5-5s5 2 5 5', 'M16 8l4 4-4 4M20 12h-7', 'ir:medeben'],
    viajes: ['Viajes', 'M10.5 21l1.5-1v-5l8 3v-2l-8-5V5.5a1.5 1.5 0 0 0-3 0V11l-8 5v2l8-3v5l1.5 1z', 'M17 3.5a1.5 1.5 0 1 0 0.01 0z', 'ir:viajes'],
    presupuesto: ['Presupuesto', 'M4 20V4M4 20h16', 'M8 16v-5M12 16V8M16 16v-3', 'ir:presupuesto'],
    sobres: ['Sobres', 'M3 6h18v12H3zM3 7l9 6 9-6', 'M17 15.5a2 2 0 1 0 0.01 0z', 'ir:sobres'],
    planpago: ['Planear pago', 'M5 4h14v17H5zM9 2h6v4H9zM8 10h8M8 14h5', 'M15 15.5l1.5 1.5 3-3', 'plan'],
    super: ['Super y Otros', 'M3 4h2l2.4 11h11l2-8H7M9 20a1 1 0 1 0 0.01 0zM18 20a1 1 0 1 0 0.01 0z', 'M11 9h6v3h-6z', 'ir:super'],
    calculadora: ['Calculadora', 'M5 2h14v20H5zM8 5h8v4H8z', 'M8 13h2v2H8zM14 13h2v2h-2zM8 17h2v2H8zM14 17h2v2h-2z', 'ir:calculadora'],
    tasacero: ['Tasa cero', 'M3 5h18v16H3zM3 9h18M8 3v4M16 3v4', 'M12 12.5a2.5 3 0 1 0 0.01 0z', 'ir:tasacero'],
    recurrentes: ['Recurrentes', 'M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4', 'M12 11a1.5 1.5 0 1 0 0.01 0z', 'fn:formRecurrentes'],
    reportes: ['Reportes', 'M4 20V4M4 20h16', 'M8 16v-4h2v4zM12 16V8h2v8zM16 16v-6h2v6z', 'ir:reportes'],
    patrimonio: ['Patrimonio', 'M12 3l9 5H3zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18', 'M11 6.5h2v1h-2z', 'ir:patrimonio'],
    categorias: ['Categorías', 'M12 3a9 9 0 1 0 9 9h-9z', 'M14 2.5a8 8 0 0 1 7.5 7.5H14z', 'ir:reportes'],
    exportar: ['Exportar', 'M4 14v6h16v-6M12 3v11', 'M8.5 7.5L12 3l3.5 4.5z', 'exportar'],
    configuracion: ['Ajustes', 'M12 9a3 3 0 1 0 0.01 0zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1', 'M11 11h2v2h-2z', 'ir:ajustes'],
    hoja: ['Mi hoja', 'M4 3h16v18H4zM4 9h16M4 15h16M10 3v18', 'M12 11h6v2h-6z', 'hoja:'],
    bancos: ['Bancos', 'M3 9l9-5 9 5M5 10v8M19 10v8M3 20h18', 'M10 12h4v6h-4z', 'fn:formBancos'],
    mas: ['Más', 'M4 4h6v6H4zM4 14h6v6H4zM14 14h6v6h-6z', 'M17 3.5l3.5 3.5-3.5 3.5-3.5-3.5z', 'ir:mas'],
    agregar: ['Agregar', 'M12 7v10M7 12h10', '', 'agregar']
  };
  var SECCIONES = [
    ['MIS CUENTAS', ['tarjetas', 'ahorros', 'prestamo', 'inversiones', 'medeben']],
    ['PLANIFICAR', ['presupuesto', 'planpago', 'super', 'sobres', 'viajes', 'calculadora', 'tasacero', 'recurrentes']],
    ['ANÁLISIS', ['reportes', 'patrimonio', 'categorias', 'exportar']],
    ['AJUSTES', ['configuracion', 'hoja', 'bancos', 'agregar']]
  ];
  var ACCESOS_INICIALES = ['sobres', 'prestamo', 'calculadora', 'tasacero', 'recurrentes', 'reportes', 'patrimonio'];
  var MAX_ACCESOS = 4;   // v2.5: la fila de Inicio muestra 4 + Más

  function accesos() {
    try {
      var a = JSON.parse(guardado('mf-accesos', 'null'));
      if (Array.isArray(a)) return a.filter(function (k) { return ITEMS[k] && k !== 'mas' && k !== 'agregar'; }).slice(0, MAX_ACCESOS);
    } catch (e) { /* valor dañado */ }
    return ACCESOS_INICIALES.slice();
  }
  function tile(k, conPin) {
    var it = ITEMS[k];
    var fijado = conPin && accesos().indexOf(k) >= 0;
    var eventos = conPin && k !== 'agregar'
      ? ' onpointerdown="App.presionar(\'' + k + '\')" onpointerup="App.soltar(\'' + k + '\')" onpointerleave="App.cancelarPresion()" oncontextmenu="return false"'
      : ' onclick="App.abrirItem(\'' + k + '\')"';
    return '<button class="tile' + (k === 'agregar' ? ' prox' : '') + '"' + eventos + ' aria-label="' + esc(it[0]) + (fijado ? ' (en Inicio)' : '') + '">' +
      '<span class="ic"><svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="b" d="' + it[1] + '"/>' +
      (it[2] ? '<path class="a" d="' + it[2] + '"/>' : '') + '</svg>' + (fijado ? '<span class="pin"></span>' : '') + '</span>' +
      '<span class="n">' + esc(it[0]) + '</span></button>';
  }
  function abrirItem(k) {
    var accion = ITEMS[k][3];
    if (accion.indexOf('ir:') === 0) return ir(accion.slice(3));
    if (accion.indexOf('hoja:') === 0) return abrirHoja(accion.slice(5));
    if (accion === 'fn:formRecurrentes') return formRecurrentes();   // v2.14
    if (accion === 'fn:formBancos') return formBancos();
    if (accion === 'exportar') return exportarCSV();
    if (accion === 'plan') return abrirPlan();
    if (accion === 'agregar') return toast('¿Qué te gustaría agregar aquí? Contámelo y lo sumamos en la próxima versión.', 5000);
  }
  var presionTimer = null, presionLarga = false;
  function presionar(k) {
    presionLarga = false;
    clearTimeout(presionTimer);
    presionTimer = setTimeout(function () { presionLarga = true; alternarAcceso(k); }, 550);
  }
  function soltar(k) {
    clearTimeout(presionTimer);
    if (!presionLarga) abrirItem(k);
    presionLarga = false;
  }
  function cancelarPresion() { clearTimeout(presionTimer); }
  function alternarAcceso(k) {
    if (k === 'mas' || k === 'agregar') return;
    var a = accesos(), i = a.indexOf(k);
    if (i >= 0) { a.splice(i, 1); toast(ITEMS[k][0] + ' ya no está en Inicio'); }
    else if (a.length >= MAX_ACCESOS) {   // v2.5: Inicio lleno → elegir cuál reemplazar
      vibrar();
      return abrir('<h2>Inicio está lleno</h2><div class="suave">¿Cuál cambiás por <b>' + esc(ITEMS[k][0]) + '</b>?</div><div class="accesos" style="margin-top:12px">' +
        a.map(function (x) { return '<button class="tile" onclick="App.reemplazarAcceso(\'' + x + '\',\'' + k + '\')"><span class="ic"><svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="b" d="' + ITEMS[x][1] + '"/>' + (ITEMS[x][2] ? '<path class="a" d="' + ITEMS[x][2] + '"/>' : '') + '</svg></span><span class="n">' + esc(ITEMS[x][0]) + '</span></button>'; }).join('') +
        '</div><div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    }
    else { a.push(k); toast('✅ ' + ITEMS[k][0] + ' agregado a Inicio'); }
    guardar('mf-accesos', JSON.stringify(a));
    if (navigator.vibrate) { try { navigator.vibrate(20); } catch (e) { /* nada */ } }
    pintar();
  }
  function reemplazarAcceso(viejo, nuevo) {
    var a = accesos(), i = a.indexOf(viejo); if (i < 0) return;
    a[i] = nuevo; guardar('mf-accesos', JSON.stringify(a)); cerrar(); vibrar(); pintar();
    toast('✅ ' + ITEMS[nuevo][0] + ' en Inicio · ' + ITEMS[viejo][0] + ' volvió a Más');
  }
  function iniQuitarAcceso(k) { var a = accesos(), i = a.indexOf(k); if (i >= 0) { a.splice(i, 1); guardar('mf-accesos', JSON.stringify(a)); } pintar(); }
  function formAccesos() {
    var a = accesos();
    var lista = [];
    SECCIONES.forEach(function (s) { s[1].forEach(function (k) { if (k !== 'agregar') lista.push(k); }); });
    abrir('<h2>Accesos de Inicio</h2><div class="suave">Elegí hasta ' + MAX_ACCESOS + '. También podés mantener presionado un ícono en <b>Más</b>.</div>' +
      lista.map(function (k) {
        return '<label class="check"><input type="checkbox" class="acc" value="' + k + '"' + (a.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(ITEMS[k][0]) + '</label>';
      }).join('') +
      '<div class="acciones"><button class="btn" onclick="App.guardarAccesos()">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarAccesos() {
    var sel = Array.prototype.slice.call(document.querySelectorAll('.acc:checked')).map(function (e) { return e.value; });
    if (sel.length > MAX_ACCESOS) return toast('Elegí como máximo ' + MAX_ACCESOS + '.');
    guardar('mf-accesos', JSON.stringify(sel));
    cerrar(); pintar(); toast('✅ Accesos actualizados');
  }
  function pMas() {
    var h = cabSimple('Más', 'Mantené presionado un ícono para agregarlo a Inicio'), fij = accesos().concat(widgetsInicio().filter(function (w) { return w.on && /^acc:/.test(w.k); }).map(function (w) { return w.k.slice(4); }));
    SECCIONES.forEach(function (s) {
      var ks = s[1].filter(function (k) { return fij.indexOf(k) < 0; });   // v2.5: lo que ya está en Inicio no se repite aquí
      if (ks.length) h += '<div class="seccion-t">' + s[0] + '</div><div class="accesos">' + ks.map(function (k) { return tile(k, true); }).join('') + '</div>';
    });
    $('p-mas').innerHTML = h;
  }
  function abrirHoja(pestaña) {
    function ir2() {
      if (pestaña) toast('Abriendo tu hoja: los ' + pestaña.toLowerCase() + ' están en la pestaña "' + pestaña + '".', 5000);
      window.open(AJ.urlHoja, '_blank', 'noopener');
    }
    if (AJ) return ir2();
    toast('Abriendo tu hoja…');
    srv('obtenerAjustes', [], function (a) { AJ = a; ir2(); });
  }

  // Compartir un archivo (WhatsApp, correo…) o descargarlo si el teléfono no permite compartir
  function compartirArchivo(bytes, nombre, tipo, titulo) {
    var archivo;
    try { archivo = new File([bytes], nombre, { type: tipo }); } catch (e) { archivo = null; }
    if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
      return navigator.share({ files: [archivo], title: titulo }).catch(function (e) {
        if (e && e.name !== 'AbortError') descargar(bytes, nombre, tipo);
      });
    }
    descargar(bytes, nombre, tipo);
    return Promise.resolve();
  }
  function descargar(bytes, nombre, tipo) {
    var url = URL.createObjectURL(new Blob([bytes], { type: tipo }));
    var a = document.createElement('a');
    a.href = url; a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
    toast('Descargado: ' + nombre);
  }
  function exportarCSV() {
    var res = C.resumenMes(D, mes);
    var cols = ['Fecha', 'Comercio', 'Lugar', 'Monto', 'Moneda', 'Tipo', 'Cuenta', 'Categoría', 'Sobre', 'Origen', 'Nota'];
    var q = function (v) { v = String(v === null || v === undefined ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lineas = [cols.join(';')].concat(res.movimientos.slice().reverse().map(function (m) {
      var d = new Date(m.fecha);
      return [localInput(m.fecha, true).replace('T', ' '), m.comercio, m.lugar, String(m.monto).replace('.', ','), m.moneda, m.tipo, m.cuenta, m.categoria, m.sobre, m.origen, m.nota].map(q).join(';');
    }));
    var nombre = 'Movimientos-' + MESES[mes.getMonth()] + '-' + mes.getFullYear() + '.csv';
    compartirArchivo('﻿' + lineas.join('\n'), nombre, 'text/csv', 'Movimientos de ' + nombreMes(mes));
  }

  // ------------------------------------------------------------ TASA CERO (lista, detalle y abonos extra)
  var tcSel = null, tcFiltro = 'todos', tcVerTodo = false;
  function tcPorFila(f) { return D.tasaCero.filter(function (t) { return t.fila === f; })[0]; }
  function mesCorto(d) { return d ? MESES_C[d.getMonth()] + ' ' + d.getFullYear() : '—'; }

  function pTasaCero(res) {
    var h = cabMes('Tasa cero', botonNuevo('Compra', 'App.formNuevaTC()'));   // v2.24.0 (#82 C)
    var items = D.tasaCero.map(function (t) { return { t: t, e: C.estadoTasaCero(t, hoy) }; });
    var pend = { CRC: 0, USD: 0 };
    items.forEach(function (x) { pend[x.t.moneda === 'USD' ? 'USD' : 'CRC'] += x.e.saldo; });
    var cuotasMes = { CRC: res.cuotasTC.CRC - res.abonosTC.CRC, USD: res.cuotasTC.USD - res.abonosTC.USD };
    h += '<div class="hero"><span class="et" style="font-size:13px;font-weight:600">Falta por pagar</span>' +
      '<div style="display:flex;gap:18px;align-items:baseline;flex-wrap:wrap"><span class="grande">' + din(pend.CRC, 'CRC') + '</span>' + (pend.USD ? '<span class="medio">' + din(pend.USD, 'USD') + '</span>' : '') + '</div>' +
      '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Cuotas de ' + MESES[mes.getMonth()] + '</span><b>' + din(cuotasMes.CRC, 'CRC') + (cuotasMes.USD ? ' + ' + din(cuotasMes.USD, 'USD') : '') + '</b></div>' +
      (res.abonosTC.CRC || res.abonosTC.USD ? '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Abonos extra este mes</span><b style="color:var(--acento)">' +
        [res.abonosTC.CRC ? din(res.abonosTC.CRC, 'CRC') : '', res.abonosTC.USD ? din(res.abonosTC.USD, 'USD') : ''].filter(String).join(' + ') + '</b></div>' : '') + '</div>';
    var activas = items.filter(function (x) { return x.e.saldo > 0; });
    var cerradas = items.filter(function (x) { return x.e.saldo <= 0; });
    function filaTC(x) {
      var t = x.t, e = x.e, mon = t.moneda, fija = vistaTC(t) === 'fija' && e.abonado > 0;
      var cuota = fija ? e.cuotaOriginal : e.cuota, fin = fija ? planFijo(t, e).termina : e.ultima;
      var det = e.estado === 'Pagada' ? 'Pagada en ' + mesCorto(e.liquidada) : e.saldo <= 0 ? 'Terminada' :
        (e.cobradas ? e.cobradas + ' de ' + t.meses : 'por iniciar') + ' · termina ' + mesCorto(fin);
      return '<button class="tc-fila" onclick="App.verTC(' + t.fila + ')"><span class="fila"><span class="cuerpo"><b>' + esc(t.descripcion) + '</b><span class="suave chico">' + det + '</span></span>' +
        '<span class="monto">' + (e.saldo > 0 ? '<b>' + din(cuota, mon) + '<small>/mes</small></b><span class="suave chico">falta ' + din(e.saldo, mon) + '</span>' : '<span class="pill ok">✓</span>') + '</span></span>' +
        '<span class="fila" style="gap:8px">' + barra(t.monto ? e.pagado / t.monto : 0) + '<span class="flecha">›</span></span></button>';
    }
    h += activas.length ? '<div class="seccion">Activas · ' + activas.length + '</div><div class="caja sinpad">' + activas.map(filaTC).join('') + '</div>' : '<div class="caja vacio">No tenés compras a tasa cero activas.</div>';
    if (cerradas.length) h += plegable('tc-term', 'Terminadas', String(cerradas.length), cerradas.map(filaTC).join(''));
    h += '<div class="suave chico" style="text-align:center">Tocá una compra para ver el detalle o hacer un abono extra. Para agregar una: <b>＋ Compra</b> arriba, o abrila en Movimientos y tocá <b>Pasar a tasa cero</b>.</div>';
    $('p-tasacero').innerHTML = h;
  }
  // ---- v2.1: ver el plan con la cuota que baja (como lo calcula el banco con abonos) o con la cuota fija original
  function vistaTC(t) { var v = leerJSONSeguro('mf-tc-vista') || {}; return v[t.fila] === 'fija' ? 'fija' : 'baja'; }
  function setVistaTC(f, v) { var m = leerJSONSeguro('mf-tc-vista') || {}; m[f] = v; guardar('mf-tc-vista', JSON.stringify(m)); pintar(); }
  /** Con cuota fija: las cuotas cobradas valen la cuota original y los abonos acortan el plazo. */
  function planFijo(t, e) {
    var c = e.cuotaOriginal;
    var saldo = Math.max(0, (t.monto || 0) - e.cobradas * c - (e.abonado || 0));
    var n = c > 0 ? Math.ceil(saldo / c - 1e-9) : 0;
    var ultima = n ? saldo - (n - 1) * c : 0;
    var base = e.proxima ? e.proxima.fecha : new Date();
    return { saldo: saldo, restantes: n, ultima: ultima, termina: n ? C.sumarMeses(base, n - 1) : base, pagadoCuotas: e.cobradas * c };
  }
  function verTC(fila) { tcSel = fila; tcFiltro = 'todos'; tcVerTodo = false; ir('tcdetalle'); }

  /** Gráfico "Camino a cero": plan del banco, con tus abonos y si seguís pagando la cuota original. */
  function graficoTC(t, e) {
    var W = 340, H = 190, X0 = 40, X1 = W - 10, Y0 = 14, Y1 = 160, n = t.meses, M = t.monto || 1;
    var x = function (k) { return X0 + (X1 - X0) * k / n; };
    var y = function (v) { return Y1 - (Y1 - Y0) * Math.max(0, v) / M; };
    var linea = function (pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1); }).join(' '); };
    var plan = [[0, M]];
    for (var k = 1; k <= n; k++) plan.push([k, M - e.cuotaOriginal * k]);
    // con abonos: caída a mitad del mes en que se abonó
    var real = [[0, M]], prev = M;
    e.plan.filas.forEach(function (f) {
      var pre = f.saldo + f.cuota;
      if (pre < prev - 0.5) real.push([f.n - 0.5, pre]);
      real.push([f.n, f.saldo]); prev = f.saldo;
    });
    var ultimo = real[real.length - 1];
    if (ultimo[1] > 0.5) real.push([ultimo[0] + 0.5, 0]);   // abono que dejó el saldo en cero
    var corte = e.cobradas + (e.abonado && e.saldo >= 0 ? 0.5 : 0);
    var hechos = real.filter(function (p) { return p[0] <= corte + 0.001; });
    var falta = [hechos[hechos.length - 1]].concat(real.filter(function (p) { return p[0] > corte + 0.001; }));
    var hoyP = hechos[hechos.length - 1];
    var alt = null;
    if (e.abonado > 0 && e.saldo > 0 && e.cuota < e.cuotaOriginal - 0.5) {
      alt = [[hoyP[0], e.saldo]]; var s = e.saldo, kk = e.cobradas;
      while (s > 0.5 && kk < n) { kk++; s -= e.cuotaOriginal; alt.push([kk, Math.max(0, s)]); }
    }
    var corto = function (v) { return v >= 1e6 ? (v / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + 'M' : v >= 1000 ? Math.round(v / 1000) + 'k' : String(Math.round(v)); };
    var g = '<svg viewBox="0 0 ' + W + ' ' + (H + 6) + '" style="width:100%;display:block" role="img" aria-label="Saldo por mes hasta llegar a cero">';
    [0, M / 2, M].forEach(function (v) {
      g += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="var(--borde)"/>' +
        '<text x="' + (X0 - 6) + '" y="' + (y(v) + 3).toFixed(1) + '" fill="var(--suave)" font-size="10" text-anchor="end">' + (t.moneda === 'USD' ? '$' : '') + corto(v) + '</text>';
    });
    var paso = Math.max(1, Math.ceil(n / 6));
    if (t.primeraCuota) {
      var p0 = new Date(t.primeraCuota);
      for (var j = 1; j <= n; j += paso) {
        var f = C.sumarMeses(p0, j - 1);
        g += '<text x="' + x(j).toFixed(1) + '" y="' + (H - 4) + '" fill="var(--suave)" font-size="10" text-anchor="middle">' + MESES_C[f.getMonth()] + (f.getMonth() === 0 || j === 1 ? ' ' + String(f.getFullYear()).slice(2) : '') + '</text>';
      }
    }
    g += '<path d="' + linea(plan) + '" fill="none" stroke="var(--suave)" stroke-width="2" stroke-dasharray="5 5"/>';
    if (alt) g += '<path d="' + linea(alt) + '" fill="none" stroke="#3DD68C" stroke-width="2.2" stroke-dasharray="2 4" stroke-linecap="round"/>';
    if (falta.length > 1) g += '<path d="' + linea(falta) + '" fill="none" stroke="var(--acento)" stroke-width="3" stroke-dasharray="7 5" opacity=".65"/>';
    g += '<path d="' + linea(hechos) + '" fill="none" stroke="var(--acento)" stroke-width="3" stroke-linejoin="round"/>';
    g += '<circle cx="' + x(hoyP[0]).toFixed(1) + '" cy="' + y(hoyP[1]).toFixed(1) + '" r="5" fill="var(--acento)" stroke="var(--tarjeta)" stroke-width="2"/>';
    return g + '</svg>';
  }

  /** v2.15 (#62): arriba del detalle, lo que vos le has puesto y lo que te falta. */
  function heroCuentaTC(t, e, cu, fija) {
    var mon = t.moneda, ln = function (a, b, st) { return '<div class="fila" style="font-size:13px' + (st || '') + '"><span class="et" style="font-size:13px' + (st || '') + '">' + a + '</span><b>' + b + '</b></div>'; };
    var partes = [];
    if (cu.antes) partes.push('cuotas de antes ' + txt(cu.antes, mon));
    if (cu.pagado) partes.push('pagos ' + txt(cu.pagado, mon));
    if (cu.adelanto) partes.push('adelanto ' + txt(cu.adelanto, mon));
    if (cu.abonos) partes.push('abonos ' + txt(cu.abonos, mon));
    return '<div class="hero"><div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:6px"><span class="et" style="font-size:13px;font-weight:600">Le has puesto</span>' + botonOjo() + '</div>' +
      '<div style="font-size:24px;font-weight:800;color:var(--positivo)">' + din(cu.puesto, mon) + '</div></div>' +
      '<div style="flex:1;min-width:0;text-align:right"><div class="et" style="font-size:13px;font-weight:600">' + (cu.falta > 0 ? 'Te falta poner' : '¡Ya le pusiste todo!') + '</div><div style="font-size:24px;font-weight:800">' + din(cu.falta, mon) + '</div></div></div>' +
      barra(t.monto ? cu.puesto / t.monto : 0) + '<div class="suave chico">' + esc(partes.join(' + ')) + ' · de ' + esc(txt(t.monto, mon)) + '</div>' +
      '<div style="height:6px"></div>' +
      ln('Cobrado por el banco', din(cu.cobradoTotal, mon) + ' · ' + cu.nCobradas + ' de ' + t.meses) +
      (cu.antes ? ln('Cuotas de antes (pagadas)', din(cu.antes, mon)) : '') +
      ln('Pagado por vos', din(cu.pagado, mon)) +
      (cu.usado > 0.004 ? ln('Cubierto con el adelanto', din(cu.usado, mon), ';color:var(--naranja-txt)') : '') +
      (cu.sinCubrir > 0.004 ? ln('Cuotas sin pago anotado', din(cu.sinCubrir, mon), ';color:var(--naranja-txt)') : '') +
      (cu.porPagar > 0.004 ? ln('Cuota' + (cu.nPorPagar === 1 ? '' : 's') + ' por pagar', din(cu.porPagar, mon)) : '') +
      ln('Falta que cobre el banco', din(e.saldo, mon)) +
      (e.saldo > 0 ? ln('Cuota del banco', din(fija ? e.cuotaOriginal : e.cuota, mon)) : '') + '</div>';
  }
  function cajaAdelantoTC(t, cu) {
    var mon = t.moneda, total = cu.adelanto + Math.max(0, cu.queda + cu.usado - cu.adelanto);
    var h = '<div class="caja" style="gap:6px"><div class="fila"><h3 style="margin:0">Adelanto</h3><span class="suave chico">queda a favor</span></div>' +
      '<div class="fila"><span>Quedan</span><b style="font-size:22px;color:var(--positivo)">' + din(cu.queda, mon) + '</b></div>' + barra(total ? cu.queda / total : 0) +
      '<div class="suave chico">de ' + esc(txt(total, mon)) + ' · usado ' + esc(txt(cu.usado, mon)) + '</div>';
    if (cu.meses !== undefined) {
      h += '<div class="chico" style="line-height:1.55">Pagando <b>' + din(cu.ultimoPago, mon) + '</b> al mes, ' + (cu.alcanza
        ? 'el adelanto cubre ' + (cu.restantes === 1 ? 'la cuota que falta' : 'las ' + cu.restantes + ' cuotas que faltan') + (cu.sobra > 0.5 ? ' y te sobran <b>' + din(cu.sobra, mon) + '</b>' : '') + '.'
        : 'el adelanto te alcanza para <b>' + cu.meses + ' mes' + (cu.meses === 1 ? '' : 'es') + '</b> más (faltan ' + cu.restantes + ' cuotas).') + '</div>';
    } else if (cu.queda > 0 && cu.ultimoPago >= cu.cuota - 0.005 && cu.restantes > 0) {
      h += '<div class="suave chico">Estás pagando la cuota completa: el adelanto no se está usando.</div>';
    }
    return h + '</div>';
  }

  function pTCDetalle() {
    var t = tcPorFila(tcSel);
    if (!t) { pantalla = 'tasacero'; return pintar(); }
    var e = C.estadoTasaCero(t, hoy), mon = t.moneda;
    var h = '<div class="cab"><div class="atras-cab">' + botonAtras('App.ir(\'tasacero\')') + '<div><div class="sobretitulo">' + esc(etiquetaCuenta(t.tarjeta)) + ' · Tasa cero</div><h1 class="titulo">' + esc(t.descripcion) + '</h1></div></div>' +
      '<div class="mesnav"><button class="btn-icono" aria-label="Editar compra tasa cero" onclick="App.formEditarTC(' + t.fila + ')">✏️</button>' + (e.saldo > 0 ? botonNuevo('Pago', 'App.formAbonoTC(' + t.fila + ',0,0,\'pago\')') + botonNuevo('Abono', 'App.formAbonoTC(' + t.fila + ')') : '') + '</div></div>';
    var cu = C.cuentaTasaCero(t, hoy);
    var hayAb = e.abonado > 0 && e.saldo > 0;
    var fija = hayAb && vistaTC(t) === 'fija', pf = planFijo(t, e);
    if (hayAb) h += '<div class="seg">' + [['baja', 'Cuota baja con abonos'], ['fija', 'Cuota fija']].map(function (o) {
      return '<button class="' + ((fija ? 'fija' : 'baja') === o[0] ? 'on' : '') + '" onclick="App.vistaTC(' + t.fila + ',\'' + o[0] + '\')">' + o[1] + '</button>';
    }).join('') + '</div>';
    var bajo = !fija && e.saldo > 0 && e.cuota < e.cuotaOriginal - 0.5;
    if (cu) h += heroCuentaTC(t, e, cu, fija);
    else h += '<div class="hero"><div style="display:flex;align-items:center;gap:6px"><span class="et" style="font-size:13px;font-weight:600">' + (e.saldo > 0 ? 'Falta por pagar' : '¡Pagada!') + '</span>' + botonOjo() + '</div>' +
      '<div class="grande">' + din(e.saldo, mon) + '</div>' + barra(t.monto ? e.pagado / t.monto : 0) +
      '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">✓ Pagado</span><b>' + din(e.pagado, mon) + ' · ' + Math.round(t.monto ? e.pagado / t.monto * 100 : 0) + '%</b></div>' +
      '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Compra</span><span>' + din(t.monto, mon) + ' · ' + t.meses + ' meses · ' + mesCorto(t.primeraCuota ? new Date(t.primeraCuota) : null) + '</span></div>' +
      (e.saldo > 0 ? '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Cuota actual</span><span>' + (bajo ? '<s style="opacity:.6">' + din(e.cuotaOriginal, mon) + '</s> ' : '') + '<b style="color:var(--acento)">' + din(fija ? e.cuotaOriginal : e.cuota, mon) + '</b></span></div>' : '') + '</div>';

    if (cu && (cu.adelanto > 0 || cu.queda > 0)) h += cajaAdelantoTC(t, cu);
    if (t.primeraCuota) {
      h += '<div class="caja"><div class="fila"><h3>Camino a cero</h3><span class="suave chico">saldo por mes</span></div>' +
        '<div class="leyenda" style="grid-template-columns:none;display:flex;flex-wrap:wrap;gap:4px 14px">' +
        '<div><span class="punto" style="background:var(--suave)"></span>Plan del banco</div><div><span class="punto" style="background:var(--acento)"></span>Con tus abonos</div>' +
        (bajo && e.abonado ? '<div><span class="punto" style="background:#3DD68C"></span>Si seguís pagando ' + din(e.cuotaOriginal, mon) + '</div>' : '') + '</div>' +
        graficoTC(t, e) + '</div>';
    }

    if (e.saldo > 0 && e.proxima) {
      var termina = fija ? pf.termina : e.ultima, faltan = fija ? pf.restantes : e.restantes;
      var antes = e.restantes - pf.restantes;
      h += '<div class="dos"><div class="caja" style="gap:4px"><div class="suave chico">Terminás de pagar</div><div style="font-size:20px;font-weight:800">' + mesCorto(termina) + '</div>' +
        '<div class="suave chico">' + faltan + ' pago' + (faltan === 1 ? '' : 's') + (fija && antes > 0 ? ' · ' + antes + ' mes' + (antes === 1 ? '' : 'es') + ' antes' : ' más') + '</div></div>' +
        '<div class="caja" style="gap:4px"><div class="suave chico">Cuota del mes</div><div style="font-size:20px;font-weight:800;color:var(--acento)">' + din(fija ? e.cuotaOriginal : e.cuota, mon) + '</div>' +
        '<div class="suave chico">' + (fija ? 'siempre igual' : hayAb ? 'bajó con cada abono' : 'cuota del plan') + '</div></div></div>';
      if (hayAb) {
        var celda = function (v, on) { return '<span class="d' + (on ? ' fuerte' : '') + '">' + v + '</span>'; };
        h += '<div class="caja comp-tc"><h3>¿Qué pasa con tus abonos?</h3><div class="suave chico">Te quedan ' + din(e.saldo, mon) + ' por pagar</div>' +
          '<div class="tabla-k" style="grid-template-columns:1.1fr 1fr 1fr"><span class="h"></span>' +
          '<button class="h d' + (!fija ? ' on' : '') + '" onclick="App.vistaTC(' + t.fila + ',\'baja\')">Baja la cuota</button><button class="h d' + (fija ? ' on' : '') + '" onclick="App.vistaTC(' + t.fila + ',\'fija\')">Cuota fija</button>' +
          '<span class="suave">Cuota</span>' + celda(din(e.cuota, mon), !fija) + celda(din(e.cuotaOriginal, mon), fija) +
          '<span class="suave">Pagos que faltan</span>' + celda(e.restantes, !fija) + celda(pf.restantes, fija) +
          '<span class="suave">Termina</span>' + celda(mesCorto(e.ultima), !fija) + celda(mesCorto(pf.termina), fija) +
          '<span class="suave">Última cuota</span>' + celda(din(e.cuota, mon), !fija) + celda(din(pf.ultima, mon), fija) + '</div>' +
          '<div class="suave chico">Tocá una columna para ver todo el plan así. Es solo para ver: el gasto del mes no cambia.</div></div>';
      }
    }

    var cuotasPag = e.plan.filas.filter(function (f) { return f.cobrada; });
    h += '<div class="caja" style="gap:6px"><h3>Resumen</h3>' +
      '<div class="fila chico"><span class="suave">Cuotas pagadas</span><span>' + cuotasPag.length + ' · ' + din(fija ? cuotasPag.length * e.cuotaOriginal : cuotasPag.reduce(function (a, f) { return a + f.cuota; }, 0), mon) + '</span></div>' +
      '<div class="fila chico"><span class="suave">Abonos extra</span><b style="color:var(--acento)">' + e.plan.abonos.length + ' · ' + din(e.abonado, mon) + '</b></div>' +
      (cu ? '<div class="fila chico"><span class="suave">Pagos anotados</span><span>' + cu.pagos.length + ' · ' + din(cu.pagado, mon) + '</span></div>' : '') +
      (e.proxima && e.saldo > 0 ? '<div class="fila chico"><span class="suave">Próxima cuota</span><span>' + fechaCorta(e.proxima.fecha.toISOString()) + ' · ' + din(fija ? Math.min(e.cuotaOriginal, pf.saldo) : e.proxima.cuota, mon) + '</span></div>' : '') +
      (fija && pf.restantes ? '<div class="fila chico"><span class="suave">Última cuota</span><b class="verde-pos">' + mesCorto(pf.termina) + ' · ' + din(pf.ultima, mon) + '</b></div>' : '') + '</div>';

    // historial
    var hist = [];
    e.plan.abonos.forEach(function (x) { hist.push({ tipo: 'abono', fecha: new Date(x.abono.fecha), x: x }); });
    (t.abonos || []).forEach(function (a) { var k = C.tipoAbono(a); if (k !== 'abono' && a.fecha) hist.push({ tipo: k, fecha: new Date(a.fecha), a: a }); });
    cuotasPag.forEach(function (f) { hist.push({ tipo: 'cuota', fecha: f.fecha, f: f }); });
    hist.sort(function (a, b) { return b.fecha - a.fecha; });
    if (tcFiltro === 'abonos') hist = hist.filter(function (x) { return x.tipo !== 'cuota'; });
    var total = hist.length;
    if (!tcVerTodo) hist = hist.slice(0, 6);
    h += '<div class="fila"><h3 style="margin:0">Historial de pagos</h3><div class="chips" style="gap:6px;margin:0">' +
      [['todos', 'Todos'], ['abonos', cu ? 'Tus pagos' : 'Abonos']].map(function (c) { return '<button class="chip' + (tcFiltro === c[0] ? ' on' : '') + '" onclick="App.tcFiltro(\'' + c[0] + '\')">' + c[1] + '</button>'; }).join('') + '</div></div>';
    if (!total) h += '<div class="caja vacio">' + (tcFiltro === 'abonos' ? 'Todavía no hay abonos extra.' : 'Todavía no se ha cobrado ninguna cuota.') + '</div>';
    else {
      h += '<div class="caja sinpad">' + hist.map(function (x) {
        if (x.tipo === 'pago' || x.tipo === 'adelanto') {
          var a2 = x.a, dePago = x.tipo === 'pago' && a2.movimiento > 0, mp = dePago ? movF(a2.movimiento) : null;
          var cuotaRef = e.cuota, dif = x.tipo === 'pago' ? cuotaRef - a2.monto : 0;
          return '<button class="item" onclick="App.formAbonoTC(' + t.fila + ',' + a2.fila + ')"><span class="ico" style="' + (x.tipo === 'adelanto' ? 'background:var(--positivo);color:#121417' : '') + '">' + ico(x.tipo === 'adelanto' ? 'mas' : 'tarjeta') + '</span>' +
            '<span class="cuerpo"><span class="nombre" style="display:block">' + (x.tipo === 'adelanto' ? 'Adelanto · queda a favor' : 'Pago') + '</span><span class="det" style="display:block">' + fechaCorta(a2.fecha) +
            (x.tipo === 'pago' ? (dePago ? ' · del pago de ' + esc(txt(mp ? mp.monto : 0, mon)) : ' · anotado') : (a2.origen ? ' · ' + esc(a2.origen) : '')) + '</span></span>' +
            '<span class="monto"><b style="display:block' + (x.tipo === 'adelanto' ? ';color:var(--positivo)' : '') + '">' + din(a2.monto, mon) + '</b>' +
            (x.tipo === 'pago' && dif > 0.5 ? '<span class="origen naranja">' + txt(dif, mon) + ' menos que la cuota</span>' : '') + '</span></button>';
        }
        if (x.tipo === 'abono') {
          var a = x.x.abono;
          return '<button class="item" onclick="App.formAbonoTC(' + t.fila + ',' + a.fila + ')"><span class="ico" style="background:var(--acento);color:#121417">' + ico('mas') + '</span>' +
            '<span class="cuerpo"><span class="nombre" style="display:block">Abono extraordinario</span><span class="det" style="display:block">' + fechaCorta(a.fecha) + (a.origen ? ' · ' + esc(a.origen) : '') + (a.gasto === false ? ' · no cuenta como gasto' : '') + '</span></span>' +
            '<span class="monto"><b style="display:block;color:var(--acento)">' + din(a.monto, mon) + '</b><span class="origen">' + (x.x.saldo <= 0 ? 'saldo en cero' : fija ? (a.monto >= e.cuotaOriginal ? 'quita ' + Math.floor(a.monto / e.cuotaOriginal + 1e-9) + ' cuota' + (Math.floor(a.monto / e.cuotaOriginal + 1e-9) === 1 ? '' : 's') + ' del final' : 'adelanta el final') : 'cuota → ' + txt(x.x.cuotaNueva, mon)) + '</span></span></button>';
        }
        return '<div class="item" style="cursor:default"><span class="ico">' + ico('calendario') + '</span><span class="cuerpo"><span class="nombre" style="display:block">Cuota ' + x.f.n + ' de ' + t.meses + '</span>' +
          '<span class="det" style="display:block">' + mesCorto(x.f.fecha) + ' · en el estado de cuenta</span></span><span class="monto"><b style="display:block">' + din(fija ? e.cuotaOriginal : x.f.cuota, mon) + '</b></span></div>';
      }).join('') +
        (total > hist.length ? '<button class="item" style="justify-content:center;color:var(--acento);font-weight:700" onclick="App.tcVerTodo()">Ver ' + (total - hist.length) + ' más</button>' : '') + '</div>';
    }
    h += '<div class="suave chico" style="text-align:center">Tocá un pago o abono para editarlo o borrarlo. Las cuotas salen solas del plan.</div>';
    $('p-tcdetalle').innerHTML = h;
  }

  // ---- formulario de abono: tcFila (compra), abFila (abono existente), movFila (pago de tarjeta del que sale)
  var abCtx = null;
  function formAbonoTC(tcFila, abFila, movFila, tipo) {
    var mov = movFila ? D.movimientos.filter(function (m) { return m.fila === movFila; })[0] : null;
    var opcionesTC = D.tasaCero.filter(function (t) { return C.estadoTasaCero(t, hoy).saldo > 0 || t.fila === tcFila; });
    if (mov && !tcFila) {
      var misma = opcionesTC.filter(function (t) { return t.tarjeta === mov.cuenta; });
      if (misma.length) opcionesTC = misma.concat(opcionesTC.filter(function (t) { return t.tarjeta !== mov.cuenta; }));
    }
    var t = tcFila ? tcPorFila(tcFila) : opcionesTC[0];
    if (!t) return toast('No hay compras a tasa cero con saldo pendiente.');
    var ab = abFila ? (t.abonos || []).filter(function (a) { return a.fila === abFila; })[0] : null;
    if (ab && C.tipoAbono(ab) === 'pago' && ab.movimiento > 0 && movF(ab.movimiento)) return formMovimiento(ab.movimiento);   // lo repartido de un pago se edita en el pago
    abCtx = { tcFila: t.fila, abFila: abFila || 0, movFila: ab ? ab.movimiento : (movFila || null), mov: mov, tipo: ab ? C.tipoAbono(ab) : (tipo === 'pago' || tipo === 'adelanto' ? tipo : 'abono') };
    var esPago = abCtx.tipo === 'pago';
    var sobrantes = D.sobres.filter(function (s) { return s.tipo !== 'Fijo' && s.nombre !== (D.sobreEspecial || {}).tasaCero; }).map(function (s) { return 'Sobrante del sobre ' + s.nombre; });
    var origenes = sobrantes.concat(['Venta de algo', 'Aguinaldo o extra', 'Otro']);
    if (ab && ab.origen && origenes.indexOf(ab.origen) < 0) origenes.unshift(ab.origen);
    var h = '<h2>' + (esPago ? 'Pago a ' : ab ? 'Abono a ' : 'Abono extra a ') + '<span id="ab-nombre">' + esc(t.descripcion) + '</span></h2>';
    if (!tcFila) {
      h += '<label class="campo"><span>Compra</span><select id="ab-compra" onchange="App.abonoCompra(this.value)">' + opcionesTC.map(function (x) {
        return '<option value="' + x.fila + '"' + (x.fila === t.fila ? ' selected' : '') + '>' + esc(x.descripcion) + ' · falta ' + esc(txt(C.estadoTasaCero(x, hoy).saldo, x.moneda)) + '</option>';
      }).join('') + '</select></label>';
    }
    h += '<div class="suave chico" id="ab-info"></div>' +
      (esPago ? '' : '<div class="campo compacto" style="margin-top:8px"><span>¿Qué hizo el banco con el abono?</span><div class="seg" id="ab-tipo" style="margin-top:4px">' +
        [['abono', 'Bajó la cuota'], ['adelanto', 'Mantiene la cuota · queda a favor']].map(function (o) { return '<button type="button" data-t="' + o[0] + '" class="' + (abCtx.tipo === o[0] ? 'on' : '') + '" onclick="App.abonoTipo(\'' + o[0] + '\')">' + o[1] + '</button>'; }).join('') + '</div></div>') +
      '<div class="dos-campos"><label class="campo compacto"><span>' + (esPago ? 'Monto que pagaste' : 'Monto del abono') + '</span><input id="ab-monto" data-dinero class="monto" inputmode="decimal" placeholder="0" oninput="App.abonoVista()" value="' + (ab ? esc(String(ab.monto).replace('.', ',')) : '') + '"></label>' +
      '<label class="campo compacto"><span>Fecha</span><input id="ab-fecha" type="date" onchange="App.abonoVista()" value="' + localInput(ab ? ab.fecha : (mov ? mov.fecha : new Date().toISOString())) + '"></label></div>' +
      '<div class="chips" id="ab-chips" style="margin-top:10px"></div>' +
      '<label class="campo compacto"><span>¿De dónde salió? (opcional)</span><select id="ab-origen">' + opciones(origenes, ab ? ab.origen : '', '—') + '</select></label>' +
      '<label class="campo compacto"><span>Nota</span><input id="ab-nota" value="' + esc(ab ? ab.nota : '') + '" placeholder="Opcional"></label>' +
      '<div class="caja" id="ab-vista" style="margin-top:12px;background:var(--fondo);gap:6px"></div>' +
      '<label class="check" id="ab-gasto-l"' + (abCtx.tipo === 'abono' ? '' : ' hidden') + '><input type="checkbox" id="ab-gasto"' + (!ab || ab.gasto !== false ? ' checked' : '') + '> Contarlo como gasto del mes</label>' +
      (abCtx.movFila ? '<div class="suave chico" style="margin-top:8px">Sale del pago de tarjeta' + (mov ? ' de ' + esc(txt(mov.monto, mov.moneda)) + ' del ' + fechaCorta(mov.fecha) : '') + '. El resto queda como pago normal.</div>' : '') +
      '<div class="acciones"><button class="btn" id="ab-ok" onclick="App.guardarAbonoTC()">' + (esPago ? 'Guardar pago' : 'Guardar abono') + '</button>' +
      (ab ? '<button class="btn peligro" id="ab-borrar" onclick="App.borrarAbonoTC()">' + (esPago ? 'Eliminar pago' : 'Eliminar abono') + '</button>' : '') +
      '<button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>';
    abrir(h);
    abonoVista();
  }
  function abonoTipo(k) {
    abCtx.tipo = k;
    document.querySelectorAll('#ab-tipo button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === k); });
    $('ab-gasto-l').hidden = k !== 'abono';
    abonoVista();
  }
  function abonoCompra(f) { abCtx.tcFila = Number(f); $('ab-nombre').textContent = tcPorFila(abCtx.tcFila).descripcion; abonoVista(); }
  /** La compra sin el abono que se está editando (para calcular la vista previa). */
  function tcSinEsteAbono() {
    var t = JSON.parse(JSON.stringify(tcPorFila(abCtx.tcFila)));
    t.abonos = (t.abonos || []).filter(function (a) { return a.fila !== abCtx.abFila; });
    return t;
  }
  function abonoVista() {
    formatearMontos();
    var t = tcSinEsteAbono(), mon = t.moneda, e = C.estadoTasaCero(t, hoy);
    var monto = C.leerNumero(val('ab-monto')) || 0;
    $('ab-info').textContent = 'Falta ' + txt(e.saldo, mon) + ' · ' + (e.restantes ? 'quedan ' + e.restantes + ' cuota' + (e.restantes === 1 ? '' : 's') + ' de ' + txt(e.cuota, mon) : 'sin cuotas pendientes');
    var r = function (n) { return String(Math.round(n * 100) / 100).replace('.', ','); };
    var chipsAb = abCtx.tipo === 'pago' ? [[e.cuota, 'La cuota · ' + txt(e.cuota, mon)]] : [[e.cuota, txt(e.cuota, mon)], [e.cuota * 2, txt(e.cuota * 2, mon)], [e.saldo, 'Pagar todo']].filter(function (c, i) { return i === 2 || c[0] < e.saldo; });
    $('ab-chips').innerHTML = chipsAb.map(function (c) {
      return '<button class="chip' + (Math.abs(monto - c[0]) < 0.01 ? ' on' : '') + '" onclick="document.getElementById(\'ab-monto\').value=\'' + r(c[0]) + '\';App.abonoVista()">' + esc(c[1]) + '</button>';
    }).join('');
    if (abCtx.tipo === 'pago') {
      $('ab-vista').innerHTML = '<div class="chico">Queda anotado en esta compra para llevar la cuenta de lo que le has pagado. <b>No cambia la deuda de la tarjeta.</b></div>' +
        '<div class="suave chico">Si el pago ya está en Movimientos, mejor abrilo ahí y repartilo: así queda todo junto.</div>';
      return;
    }
    if (abCtx.tipo === 'adelanto') {
      $('ab-vista').innerHTML = monto > e.saldo + 0.01 ? '<div class="naranja fuerte chico">El adelanto es mayor que lo que falta (' + esc(txt(e.saldo, mon)) + ').</div>' :
        '<div class="chico" style="line-height:1.55">La cuota sigue en <b>' + din(e.cuota, mon) + '</b>.' + (monto ? ' Los <b>' + din(monto, mon) + '</b>' : ' El monto') + ' queda' + (monto ? 'n' : '') + ' como <b>adelanto de esta compra</b>: cada mes que pagués menos de la cuota, la diferencia sale de aquí.</div>' +
        (abCtx.movFila ? '' : '<div class="suave chico">Para que la tarjeta muestre el saldo a favor, el pago a la tarjeta tiene que estar en Movimientos. Si ya está, abrilo y usá «Aplicar abono» desde ahí.</div>');
      return;
    }
    if (!monto) { $('ab-vista').innerHTML = '<div class="suave chico">Escribí el monto para ver cómo queda la cuota.</div>'; return; }
    var fecha = val('ab-fecha') ? new Date(val('ab-fecha') + 'T12:00') : new Date();
    var sim = JSON.parse(JSON.stringify(t)); sim.abonos = (sim.abonos || []).concat([{ fecha: fecha.toISOString(), monto: monto }]);
    var ref = fecha > hoy ? fecha : hoy;
    var e0 = C.estadoTasaCero(t, ref), e1 = C.estadoTasaCero(sim, ref);
    if (monto > e0.saldo + 0.01) {
      $('ab-vista').innerHTML = '<div class="naranja fuerte chico">El abono es mayor que lo que falta (' + esc(txt(e0.saldo, mon)) + ').</div>'; return;
    }
    $('ab-vista').innerHTML = e1.saldo <= 0
      ? '<div class="fila"><span>Con este abono</span><b style="color:var(--positivo)">¡Queda pagada! 🎉</b></div><div class="suave chico">No se cobran más cuotas. Si la tarjeta queda con saldo a favor, pedí al banco la cancelación anticipada.</div>'
      : '<div class="fila chico"><span class="suave">Cuota ahora</span><s class="suave">' + din(e0.cuota, mon) + '</s></div>' +
        '<div class="fila"><span>Cuota nueva (desde la próxima)</span><b style="color:var(--acento);font-size:18px">' + din(e1.cuota, mon) + '</b></div>' +
        '<div class="fila chico"><span class="suave">Cuotas que faltan</span><span>' + e1.restantes + ' (el plazo no cambia)</span></div>' +
        '<div class="fila chico"><span class="suave">Falta después del abono</span><span>' + din(e1.saldo, mon) + '</span></div>';
  }
  function guardarAbonoTC() {
    var t = tcPorFila(abCtx.tcFila), e = C.estadoTasaCero(tcSinEsteAbono(), hoy);
    var monto = C.leerNumero(val('ab-monto'));
    var tipoAb = abCtx.tipo || 'abono';
    if (!monto || monto <= 0) return toast(tipoAb === 'pago' ? 'Escribí el monto del pago.' : 'Escribí el monto del abono.');
    if (tipoAb !== 'pago' && monto > e.saldo + 0.01) return toast('El abono es mayor que lo que falta (' + txt(e.saldo, t.moneda) + ').');
    if (!val('ab-fecha')) return toast('Falta la fecha.');
    if (abCtx.mov) {
      var usado = 0;
      D.tasaCero.forEach(function (x) { (x.abonos || []).forEach(function (a) { if (a.movimiento === abCtx.movFila && a.fila !== abCtx.abFila) usado += a.monto; }); });
      if (monto + usado > abCtx.mov.monto + 0.01) return toast('El abono no puede ser mayor que el pago (' + txt(abCtx.mov.monto - usado, abCtx.mov.moneda) + ' disponibles).');
    }
    var orig = abCtx.abFila ? (t.abonos || []).filter(function (a) { return a.fila === abCtx.abFila; })[0] : null;
    var a = {
      fila: abCtx.abFila || null, control: orig ? { monto: orig.monto } : null,
      fecha: desdeInput(val('ab-fecha')), compra: t.descripcion, tarjeta: t.tarjeta, monto: monto, moneda: t.moneda,
      origen: val('ab-origen'), gasto: tipoAb === 'abono' && $('ab-gasto').checked, movimiento: abCtx.movFila || '', nota: val('ab-nota').trim(), tipo: tipoAb
    };
    encolar('guardarAbonoTC', [a], (tipoAb === 'pago' ? 'Pago a ' : tipoAb === 'adelanto' ? 'Adelanto a ' : 'Abono a ') + t.descripcion + ' · ' + txt(monto, t.moneda));
    hecho(tipoAb === 'pago' ? '✅ Pago anotado en ' + t.descripcion : tipoAb === 'adelanto' ? '✅ Adelanto guardado. La cuota no cambia.' : e.saldo - monto <= 0.01 ? '🎉 ¡' + t.descripcion + ' quedó pagada!' : '✅ Abono guardado. La cuota se recalculó.');
  }
  function borrarAbonoTC() {
    var b = $('ab-borrar');
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Tocá otra vez'; return; }
    var t = tcPorFila(abCtx.tcFila);
    var orig = (t.abonos || []).filter(function (a) { return a.fila === abCtx.abFila; })[0];
    if (esperarGoogle(abCtx.abFila)) return;
    encolar('eliminarAbonoTC', [abCtx.abFila, { monto: orig.monto }], 'Borrar abono de ' + t.descripcion);   // v2.23.0 (#78 D)
    hecho('Abono eliminado');
  }
  /** Bloque que se muestra dentro de un "Pago de tarjeta". */
  function bloqueAbonosDePago(m) {
    var ligados = [];
    D.tasaCero.forEach(function (t) { (t.abonos || []).forEach(function (a) { if (a.movimiento === m.fila && C.tipoAbono(a) !== 'pago') ligados.push({ t: t, a: a }); }); });
    var hayActivas = D.tasaCero.some(function (t) { return C.estadoTasaCero(t, hoy).saldo > 0; });
    if (!ligados.length && !hayActivas) return '';
    var h = '<div class="caja" style="margin-top:14px;background:var(--fondo);gap:8px"><b style="font-size:14px">¿Parte de este pago fue abono a una tasa cero?</b>';
    ligados.forEach(function (x) {
      h += '<div class="fila chico"><span>' + esc(x.t.descripcion) + '</span><a href="#" style="color:var(--acento);font-weight:700;text-decoration:none" onclick="App.formAbonoTC(' + x.t.fila + ',' + x.a.fila + ');return false">' + esc(txt(x.a.monto, x.t.moneda)) + ' ✎</a></div>';
    });
    if (hayActivas) h += '<button class="btn sec chico" style="justify-content:center" onclick="App.formAbonoTC(0,0,' + m.fila + ')">' + (ligados.length ? 'Agregar otro abono' : 'Aplicar abono') + '</button>';
    return h + '</div>';
  }

  // ------------------------------------------------------------ REPORTES
  var COLORES_CAT = ['#F5B82E', '#3D8BFD', '#3DD68C', '#FF8A3D', '#B57BFF', '#FF6B9A', '#4FD1E0', '#9AA1AB'];
  function pReportes(res) {
    var h = cabMes('Reportes');
    ['CRC', 'USD'].forEach(function (mon) {
      var total = res.gastos[mon];
      if (!total && mon === 'USD') return;
      var cats = Object.keys(res.porCategoria).map(function (k) { return [k, res.porCategoria[k][mon]]; })
        .filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
      h += '<div class="caja"><div class="fila"><h3>Gastos por categoría ' + (mon === 'USD' ? '($)' : '(₡)') + '</h3><b>' + din(total, mon) + '</b></div>';
      if (!cats.length) h += '<div class="suave">Sin gastos este mes.</div>';
      else {
        h += '<div class="apilada" role="img" aria-label="Reparto de gastos por categoría">' + cats.map(function (x, i) {
          return '<i style="width:' + (x[1] / total * 100).toFixed(1) + '%;background:' + COLORES_CAT[i % COLORES_CAT.length] + '"></i>';
        }).join('') + '</div>';
        h += cats.map(function (x, i) {
          return '<div class="fila" style="font-size:14px"><span><span class="punto" style="background:' + COLORES_CAT[i % COLORES_CAT.length] + '"></span>' + esc(x[0]) + '</span>' +
            '<span>' + din(x[1], mon) + ' <span class="suave chico">' + Math.round(x[1] / total * 100) + '%</span></span></div>';
        }).join('');
      }
      h += '</div>';
    });
    var porTarjeta = Object.keys(res.porCuenta).map(function (k) { return [k, res.porCuenta[k]]; }).filter(function (x) { return x[1].CRC || x[1].USD; });
    if (porTarjeta.length) {
      h += '<div class="caja"><h3>Por tarjeta o cuenta</h3>' + porTarjeta.map(function (x) {
        return '<div class="fila" style="font-size:14px"><span>' + esc(etiquetaCuenta(x[0])) + '</span><b>' + [x[1].CRC ? din(x[1].CRC, 'CRC') : '', x[1].USD ? din(x[1].USD, 'USD') : ''].filter(String).join(' + ') + '</b></div>';
      }).join('') + '</div>';
    }
    h += '<button class="btn sec" onclick="App.exportarCSV()">Exportar movimientos del mes (Excel)</button>';
    $('p-reportes').innerHTML = h;
  }

  // ------------------------------------------------------------ PATRIMONIO
  function pPatrimonio() {
    var h = cabSimple('Patrimonio', 'Según el saldo de cada cuenta');
    var act = { CRC: 0, USD: 0 }, deu = { CRC: 0, USD: 0 };
    var filasA = [], filasD = [];
    D.cuentas.forEach(function (c) {
      if (!c.activa) return;
      var crc = c.saldoCRC || 0, usd = c.saldoUSD || 0;
      if (c.tipo === 'Préstamo' && D.prestamo && D.prestamo.saldo && !crc) crc = D.prestamo.saldo;
      if (c.tipo === 'Tarjeta de crédito') { var dtp = C.deudaTarjeta(D, c); crc = Math.max(0, dtp.CRC); usd = Math.max(0, dtp.USD); }
      if (!crc && !usd) return;
      var txtS = [crc ? din(crc, 'CRC') : '', usd ? din(usd, 'USD') : ''].filter(String).join(' + ');
      var linea = '<div class="fila" style="font-size:14px"><span>' + esc(c.nombre) + '<br><span class="suave chico">' + esc(c.tipo) + '</span></span><b>' + txtS + '</b></div>';
      if (c.tipo === 'Cuenta de ahorro' || c.tipo === 'Inversión') { act.CRC += crc; act.USD += usd; filasA.push(linea); }
      else { deu.CRC += crc; deu.USD += usd; filasD.push(linea); }
    });
    if (D.fondos) FD().lista.forEach(function (f) {
      if (!f.saldo) return;
      act[f.moneda === 'USD' ? 'USD' : 'CRC'] += f.saldo;
      filasA.push('<div class="fila" style="font-size:14px"><span>' + esc(f.nombre) + '<br><span class="suave chico">Fondo · ' + esc(f.fondo || 'BCR SAFI') + '</span></span><b>' + din(f.saldo, f.moneda) + '</b></div>');
    });
    var tc = D.tipoCambio || 0;
    var neto = (act.CRC - deu.CRC) + (act.USD - deu.USD) * tc;
    h += '<div class="hero"><div style="display:flex;align-items:center;gap:6px"><span class="et" style="font-size:13px;font-weight:600">Patrimonio neto (todo en colones)</span>' + botonOjo() + '</div>' +
      '<div class="grande' + (neto < 0 ? ' rojo' : '') + '">' + din(neto, 'CRC') + '</div>' +
      '<div class="et">Dólares convertidos a ' + txt(tc, 'CRC') + ' (tipo de cambio en Config). No incluye el valor de tu casa ni de otros bienes.</div></div>';
    h += plegable('pa-act', 'Ahorros e inversiones', '<b class="verde-pos">' + din(act.CRC, 'CRC') + (act.USD ? ' + ' + din(act.USD, 'USD') : '') + '</b>', '<div class="lista-pl">' + (filasA.join('') || '<div class="suave">Sin saldos registrados.</div>') + '</div>');
    h += plegable('pa-deu', 'Deudas', '<b class="rojo">' + din(deu.CRC, 'CRC') + (deu.USD ? ' + ' + din(deu.USD, 'USD') : '') + '</b>', '<div class="lista-pl">' + (filasD.join('') || '<div class="suave">Sin deudas registradas.</div>') + '</div>');
    h += '<div class="suave chico" style="text-align:center">Los saldos se actualizan en Tarjetas (tocando cada cuenta) o en la pestaña Cuentas de la hoja.</div>';
    $('p-patrimonio').innerHTML = h;
  }

  // ------------------------------------------------------------ CALCULADORA DE PRÉSTAMOS
  // la calculadora es para simular (también para otras personas): nunca oculta montos
  function dk(n, m, dec) { return '<span class="m">' + C.dinero(n, m, dec) + '</span>'; }
  function leerJSON(k, def) { try { var v = JSON.parse(guardado(k, 'null')); return v || def; } catch (e) { return def; } }
  var CALC_VACIA = { para: '', concepto: '', monto: '', moneda: 'CRC', plazo: '', plazoU: 'meses', tasa: '', tasaU: 'anual', pol: '', polT: 'fijo', com: '', comT: 'fijo', fecha: '', tipo: 'fija',
    clase: '', tasaModo: 'fija', tbp: '', margen: '', tasaOk: false };
  var calc = Object.assign(JSON.parse(JSON.stringify(CALC_VACIA)), leerJSON('mf-calc', {}));
  var calcVista = 'datos', calcConservar = false;
  var calcAbono = { monto: '', frecuencia: 'mensual', mes: '12', modo: 'plazo' };
  /** v2.1: la calculadora se abre limpia cada vez que se entra (las simulaciones guardadas se mantienen) */
  function limpiarCalc() {
    calc = JSON.parse(JSON.stringify(CALC_VACIA));
    calcAbono = { monto: '', frecuencia: 'mensual', mes: '12', modo: 'plazo' };
    guardar('mf-calc', JSON.stringify(calc));
  }
  function botonLimpiar() { return '<button class="btn-limpiar" onclick="App.limpiarCalc()">🧹 Limpiar</button>'; }
  var CLASES = [['casa', '🏠 Casa', 'Préstamo de casa', '30', 'anios'], ['personal', '👤 Personal', 'Préstamo personal', '5', 'anios'], ['carro', '🚗 Carro', 'Préstamo de carro', '8', 'anios'], ['otro', '✏ Otro', '', '', 'meses']];
  function claseCalc(k) {
    leerFormCalc();
    var c = CLASES.filter(function (x) { return x[0] === k; })[0]; if (!c) return;
    var antes = CLASES.filter(function (x) { return x[0] === calc.clase; })[0];
    calc.clase = k;
    if (!calc.concepto || (antes && calc.concepto === antes[2])) calc.concepto = c[2];
    if (c[3] && (!calc.plazo || (antes && calc.plazo === antes[3]))) { calc.plazo = c[3]; calc.plazoU = c[4]; }
    calc.tasaModo = k === 'casa' ? (calc.tasaModo || 'fija') : 'fija';
    guardar('mf-calc', JSON.stringify(calc)); pintar();
  }
  function tasaAnualCalc() {
    if (calc.tasaModo === 'tbp') return (C.leerNumero(calc.tbp) || 0) + (C.leerNumero(calc.margen) || 0);
    var t = C.leerNumero(calc.tasa);
    if (t === null) return null;
    return calc.tasaU === 'mensual' ? t * 12 : t;
  }
  function pctTxt(n, dec) { return String((Math.round(n * Math.pow(10, dec)) / Math.pow(10, dec)).toFixed(dec)).replace('.', ',').replace(/,0+$/, '').replace(/(,\d*?)0+$/, '$1'); }
  /** Texto de ayuda bajo la tasa y aviso si la tasa "al mes" parece un error */
  function ayudaTasa() {
    var t = calc.tasaModo === 'tbp' ? null : C.leerNumero(calc.tasa);
    if (calc.tasaModo === 'tbp') { var s = tasaAnualCalc(); return '<div class="ayuda-tasa">= <b>' + pctTxt(s, 2) + '% al año</b> · ' + pctTxt(s / 12, 3) + '% por mes</div>'; }
    if (t === null || !(t > 0)) return '<div class="ayuda-tasa">Los bancos dan la tasa <b>al año</b> y la dividen entre 12 para cada mes.</div>';
    if (calc.tasaU === 'mensual') {
      var h = '<div class="ayuda-tasa">= <b>' + pctTxt(t * 12, 2) + '% al año</b></div>';
      if (t > 3 && !calc.tasaOk) h += '<div class="aviso-tasa">⚠️ <b>' + pctTxt(t, 2) + '% al mes = ' + pctTxt(t * 12, 2) + '% al año.</b> Los bancos casi siempre dan la tasa <b>anual</b>.' +
        '<div class="chips" style="margin-top:8px"><button class="chip on" onclick="App.calcSet(\'tasaU\',\'anual\')">Usar ' + pctTxt(t, 2) + '% al año</button><button class="chip" onclick="App.calcSet(\'tasaOk\',true)">Sí, es al mes</button></div></div>';
      return h;
    }
    return '<div class="ayuda-tasa">= <b>' + pctTxt(t / 12, 3) + '% por mes</b> · así lo calculan los bancos (anual ÷ 12)</div>';
  }
  function alEscribirTasa() { leerFormCalc(); calc.tasaOk = false; var e = $('k-tasa-ayuda'); if (e) e.innerHTML = ayudaTasa(); }
  /** v2.1: gráfico "Cuánto debés con el tiempo" (una o dos líneas de saldo) */
  function graficoSaldo(series, mon) {
    var W = 340, H = 170, X0 = 40, X1 = W - 8, Y0 = 10, Y1 = 140;
    var n = Math.max.apply(null, series.map(function (s) { return s.filas.length; })), M = series[0].monto || 1;
    var x = function (k) { return X0 + (X1 - X0) * k / n; }, y = function (v) { return Y1 - (Y1 - Y0) * Math.max(0, v) / M; };
    var corto = function (v) { return v >= 1e6 ? (v / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + 'M' : v >= 1000 ? Math.round(v / 1000) + 'k' : String(Math.round(v)); };
    var g = '<svg viewBox="0 0 ' + W + ' ' + (H + 4) + '" style="width:100%;display:block" role="img" aria-label="Saldo del préstamo con el tiempo">';
    [0, M / 2, M].forEach(function (v) {
      g += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="var(--borde)"/><text x="' + (X0 - 6) + '" y="' + (y(v) + 3).toFixed(1) + '" fill="var(--suave)" font-size="10" text-anchor="end">' + (mon === 'USD' ? '$' : '') + corto(v) + '</text>';
    });
    var anios = n / 12, paso = anios > 20 ? 10 : anios > 8 ? 5 : anios > 3 ? 1 : 0;
    if (paso) for (var a2 = 0; a2 <= anios + 0.001; a2 += paso) g += '<text x="' + x(a2 * 12).toFixed(1) + '" y="' + (H - 4) + '" fill="var(--suave)" font-size="10" text-anchor="middle">' + (a2 ? a2 + ' a' : 'hoy') + '</text>';
    else for (var m2 = 0; m2 <= n; m2 += Math.max(1, Math.ceil(n / 6))) g += '<text x="' + x(m2).toFixed(1) + '" y="' + (H - 4) + '" fill="var(--suave)" font-size="10" text-anchor="middle">' + (m2 ? m2 + ' m' : 'hoy') + '</text>';
    series.forEach(function (s) {
      var d = 'M' + x(0).toFixed(1) + ' ' + y(s.monto).toFixed(1) + s.filas.map(function (f) { return ' L' + x(f.n).toFixed(1) + ' ' + y(f.saldo).toFixed(1); }).join('');
      g += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="3" stroke-linejoin="round"/>';
    });
    return g + '</svg>' + (series.length > 1 ? '<div class="leyenda" style="grid-template-columns:none;display:flex;flex-wrap:wrap;gap:4px 14px">' + series.map(function (s) {
      return '<div><span class="punto" style="background:' + s.color + '"></span>' + s.nombre + '</div>';
    }).join('') + '</div>' : '');
  }

  function leerFormCalc() {
    if (!$('k-monto')) return;
    ['para', 'concepto', 'monto', 'plazo', 'tasa', 'pol', 'com', 'fecha', 'tbp', 'margen'].forEach(function (c) { if ($('k-' + c)) calc[c] = val('k-' + c); });
    calc.moneda = val('k-moneda') || 'CRC';
    guardar('mf-calc', JSON.stringify(calc));
  }
  function leerFormAbono() {
    if (!$('a-monto')) return;
    calcAbono.monto = val('a-monto'); calcAbono.frecuencia = val('a-frec'); calcAbono.mes = val('a-mes') || calcAbono.mes;
  }
  function calcSet(campo, valor) {
    leerFormCalc(); leerFormAbono();
    if (campo.indexOf('abono.') === 0) calcAbono[campo.slice(6)] = valor; else calc[campo] = valor;
    if (campo === 'tasaU') calc.tasaOk = false;
    guardar('mf-calc', JSON.stringify(calc)); pintar();
  }

  /** Parámetros para el motor a partir de lo que escribió la persona. Devuelve null y avisa si falta algo. */
  function parametrosCalc(conAbono) {
    var monto = C.leerNumero(calc.monto), plazo = C.leerNumero(calc.plazo), tasa = calc.tasaModo === 'tbp' ? tasaAnualCalc() : C.leerNumero(calc.tasa);
    if (!monto || monto <= 0) { toast('Escribí el monto del préstamo.'); return null; }
    if (!plazo || plazo <= 0) { toast('Escribí el plazo.'); return null; }
    if (tasa === null || tasa < 0) { toast('Escribí la tasa de interés (puede ser 0).'); return null; }
    var meses = Math.round(calc.plazoU === 'anios' ? plazo * 12 : plazo);
    if (meses > 600) { toast('El plazo máximo es de 50 años.'); return null; }
    var pol = C.leerNumero(calc.pol) || 0;
    var p = {
      monto: monto, plazo: meses, tasaMensual: calc.tasaModo !== 'tbp' && calc.tasaU === 'mensual' ? tasa / 100 : tasa / 100 / 12,
      tipo: calc.tipo, poliza: { monto: calc.polT === 'pct' ? pol / 100 : pol, tipo: calc.polT },
      comision: calc.comT === 'pct' ? Math.round(monto * (C.leerNumero(calc.com) || 0)) / 100 : (C.leerNumero(calc.com) || 0), primerPago: calc.fecha ? new Date(calc.fecha + 'T12:00') : C.sumarMeses(new Date(new Date().setHours(12, 0, 0, 0)), 1)
    };
    if (conAbono) {
      var am = C.leerNumero(calcAbono.monto);
      if (am > 0) p.abono = { monto: am, frecuencia: calcAbono.frecuencia, mes: C.leerNumero(calcAbono.mes) || 1, modo: calcAbono.modo };
    }
    return p;
  }
  function textosCalc(p) {
    var t = C.leerNumero(calc.tasa) || 0;
    return {
      tasaTexto: calc.tasaModo === 'tbp' ? 'TBP ' + pctTxt(C.leerNumero(calc.tbp) || 0, 2) + '% + ' + pctTxt(C.leerNumero(calc.margen) || 0, 2) + '% = ' + String(tasaAnualCalc().toFixed(2)).replace('.', ',') + '% anual'
        : String(t.toFixed(2)).replace('.', ',') + '% ' + (calc.tasaU === 'mensual' ? 'mensual' : 'anual'),
      polizaTexto: !p.poliza.monto ? 'Sin pólizas' : calc.polT === 'pct' ? String(calc.pol).replace('.', ',') + '% del saldo' : C.dinero(p.poliza.monto, calc.moneda) + '/mes',
      tipoTexto: calc.tipo === 'decreciente' ? 'Cuota decreciente' : 'Cuota fija'
    };
  }

  function pCalc() {
    if (calcVista === 'resultado' || calcVista === 'ysi') {
      var p = parametrosCalc(false);
      if (!p) { calcVista = 'datos'; } else return calcVista === 'ysi' ? pCalcYSi(p) : pCalcResultado(p);
    }
    var seg = function (campo, opciones) {
      return '<div class="seg">' + opciones.map(function (o) {
        return '<button class="' + (calc[campo] === o[0] ? 'on' : '') + '" onclick="App.calcSet(\'' + campo + '\',\'' + o[0] + '\')">' + o[1] + '</button>';
      }).join('') + '</div>';
    };
    var h = cabSimple('Calculadora', 'Préstamos', null, botonLimpiar());
    h += '<div class="suave chico" style="margin-bottom:-6px">¿Qué tipo de préstamo?</div><div class="chips">' + CLASES.map(function (c) {
      return '<button class="chip' + (calc.clase === c[0] ? ' on' : '') + '" onclick="App.claseCalc(\'' + c[0] + '\')">' + c[1] + '</button>';
    }).join('') + '</div>';
    if (D.prestamo && D.prestamo.saldo) h += '<button class="btn borde" onclick="App.usarCasa()">' + ico('casa') + 'Usar mi préstamo de casa</button>';
    h += '<div class="caja" style="gap:0">' +
      '<div class="dos-campos"><label class="campo compacto"><span>Para (nombre)</span><input id="k-para" value="' + esc(calc.para) + '" placeholder="Opcional"></label>' +
      '<label class="campo compacto"><span>Concepto</span><input id="k-concepto" value="' + esc(calc.concepto) + '" placeholder="Ej. Carro nuevo"></label></div>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:8px"><label class="campo compacto"><span>Monto del préstamo</span><input id="k-monto" data-dinero class="monto" inputmode="decimal" value="' + esc(calc.monto) + '" placeholder="0"></label>' +
      '<label class="campo compacto"><span>Moneda</span><select id="k-moneda"><option value="CRC"' + (calc.moneda === 'CRC' ? ' selected' : '') + '>₡</option><option value="USD"' + (calc.moneda === 'USD' ? ' selected' : '') + '>$</option></select></label></div>' +
      '<div class="dos-campos"><label class="campo compacto"><span>Plazo</span><input id="k-plazo" inputmode="numeric" value="' + esc(calc.plazo) + '" placeholder="60"></label>' +
      '<div class="campo compacto"><span>&nbsp;</span>' + seg('plazoU', [['meses', 'Meses'], ['anios', 'Años']]) + '</div></div>' +
      (calc.clase === 'casa' || calc.clase === 'otro' || calc.tasaModo === 'tbp' ? '<div class="campo compacto"><span>Tasa</span>' + seg('tasaModo', [['fija', 'Tasa fija'], ['tbp', 'TBP + margen']]) + '</div>' : '') +
      (calc.tasaModo === 'tbp'
        ? '<div class="dos-campos"><label class="campo compacto"><span>TBP (% al año)</span><input id="k-tbp" inputmode="decimal" value="' + esc(calc.tbp) + '" placeholder="3,56" oninput="App.alEscribirTasa()"></label>' +
          '<label class="campo compacto"><span>Margen del banco (%)</span><input id="k-margen" inputmode="decimal" value="' + esc(calc.margen) + '" placeholder="3" oninput="App.alEscribirTasa()"></label></div>'
        : '<div class="dos-campos"><label class="campo compacto"><span>Tasa de interés (%)</span><input id="k-tasa" inputmode="decimal" value="' + esc(calc.tasa) + '" placeholder="9,5" oninput="App.alEscribirTasa()"></label>' +
          '<div class="campo compacto"><span>&nbsp;</span>' + seg('tasaU', [['anual', '% al año'], ['mensual', '% al mes']]) + '</div></div>') +
      '<div id="k-tasa-ayuda">' + ayudaTasa() + '</div>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:8px;align-items:end"><label class="campo compacto"><span>Pólizas y seguros (opcional)</span><input id="k-pol" data-dinero inputmode="decimal" value="' + esc(calc.pol) + '" placeholder="0"></label>' +
      '<div style="margin-top:10px">' + seg('polT', [['fijo', 'Monto'], ['pct', '% saldo']]) + '</div></div>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:8px;align-items:end"><label class="campo compacto"><span>Comisión de formalización (una vez)</span><input id="k-com" ' + (calc.comT === 'pct' ? '' : 'data-dinero ') + 'inputmode="decimal" value="' + esc(calc.com) + '" placeholder="' + (calc.comT === 'pct' ? '1,5' : '0') + '"></label>' +
      '<div style="margin-top:10px">' + seg('comT', [['fijo', 'Monto'], ['pct', '%']]) + '</div></div>' +
      '<label class="campo compacto"><span>Primer pago</span><input id="k-fecha" type="date" value="' + esc(calc.fecha) + '"></label>' +
      '<div class="campo compacto"><span>Tipo de cuota</span>' + seg('tipo', [['fija', 'Fija (nivelada)'], ['decreciente', 'Decreciente']]) + '</div>' +
      '<button class="btn" style="margin-top:16px" onclick="App.calcular()">Calcular</button></div>';

    var sims = leerJSON('mf-sims', []);
    if (sims.length) {
      h += '<div class="seccion-t">SIMULACIONES GUARDADAS</div><div class="sim-lista">' + sims.map(function (s, i) {
        return '<div class="sim" role="button" tabindex="0" onclick="App.cargarSim(' + i + ')"><b>' + esc(s.calc.concepto || 'Sin nombre') + '</b><span>' +
          (s.calc.para ? esc(s.calc.para) + ' · ' : '') + txt(s.cuota, s.calc.moneda) + '/mes · ' + s.meses + ' m</span>' +
          '<button class="x" aria-label="Borrar simulación" onclick="event.stopPropagation();App.borrarSim(' + i + ')">×</button></div>';
      }).join('') + '</div>';
    }
    h += '<div class="suave chico" style="text-align:center">Los cálculos son estimados. El banco puede calcular por días o cambiar la tasa.</div>';
    $('p-calculadora').innerHTML = h;
  }

  function calcularPrestamo() { leerFormCalc(); if (parametrosCalc(false)) { calcVista = 'resultado'; window.scrollTo(0, 0); pintar(); } }
  function verDatos() { calcVista = 'datos'; window.scrollTo(0, 0); pintar(); }
  function verYSi() { calcVista = 'ysi'; window.scrollTo(0, 0); pintar(); }

  function resumenCalc(r, mon) {
    var tot = r.totalPagado - r.comision || 1;
    var pc = (Number(C.leerNumero(calc.monto)) / tot * 100), pi = r.totalIntereses / tot * 100, pp = r.totalPolizas / tot * 100;
    return '<div class="caja"><div class="fila" style="align-items:flex-end"><div><div class="suave chico" style="font-weight:600">Cuota mensual' + (r.totalPolizas ? ' con pólizas' : '') + '</div>' +
      '<div class="cifra-g">' + dk(r.cuotaConPoliza, mon, true) + '</div></div>' +
      (r.totalPolizas ? '<div class="suave chico" style="text-align:right">' + dk(r.cuota, mon, true) + ' cuota<br>+ ' + dk(r.filas[0].poliza, mon) + ' pólizas</div>' : '') + '</div>' +
      (calc.tipo === 'decreciente' ? '<div class="suave chico">Baja cada mes hasta ' + dk(r.ultimaCuota + (r.filas[r.filas.length - 1].poliza || 0), mon) + '</div>' : '') +
      '<div class="apilada" role="img" aria-label="Del total: capital ' + Math.round(pc) + '%, intereses ' + Math.round(pi) + '%, pólizas ' + Math.round(pp) + '%">' +
      '<i style="width:' + pc.toFixed(1) + '%;background:#3D8BFD"></i><i style="width:' + pi.toFixed(1) + '%;background:var(--acento)"></i><i style="width:' + pp.toFixed(1) + '%;background:var(--suave)"></i></div>' +
      '<div class="leyenda"><div><span class="punto" style="background:#3D8BFD"></span>Capital<b>' + dk(C.leerNumero(calc.monto), mon) + '</b></div>' +
      '<div><span class="punto" style="background:var(--acento)"></span>Intereses<b>' + dk(r.totalIntereses, mon) + '</b></div>' +
      '<div><span class="punto" style="background:var(--suave)"></span>Pólizas<b>' + dk(r.totalPolizas, mon) + '</b></div></div>' +
      (r.comision ? '<div class="fila chico"><span class="suave">Comisión de formalización</span><span>' + dk(r.comision, mon) + '</span></div>' : '') +
      '<div class="fila" style="border-top:1px solid var(--linea);padding-top:10px"><span class="suave">Total a pagar</span><b>' + dk(r.totalPagado, mon) + '</b></div></div>';
  }

  function pCalcResultado(p) {
    var r = C.amortizar(p), mon = calc.moneda;
    var t = textosCalc(p);
    var sub = [calc.para ? 'Para ' + calc.para : '', C.dinero(p.monto, mon), p.plazo + ' meses', t.tasaTexto].filter(String).join(' · ');
    var h = cabSimple(esc(calc.concepto || 'Resultado'), esc(sub), 'App.verDatos()', botonLimpiar());
    h += resumenCalc(r, mon);
    h += '<div class="rapidos" style="grid-template-columns:repeat(3,minmax(0,1fr))"><button class="principal" onclick="App.compartirPDF(false, this)">' + ico('compartir') + 'Compartir PDF</button>' +
      '<button onclick="App.verYSi()">' + ico('flechas') + '¿Y si…?</button><button onclick="App.guardarSim()">' + ico('guardar') + 'Guardar</button></div>';
    h += '<button class="opcion" style="background:var(--tarjeta);border-radius:14px" onclick="App.formPreparado()"><span class="cuerpo"><span class="nombre" style="display:block">Nombre en los PDF</span><span class="det" style="display:block">' + (guardado('mf-preparado', '') ? 'Preparado por ' + esc(guardado('mf-preparado', '')) : 'Sin nombre · tocá para escribirlo') + '</span></span><span class="flecha">›</span></button>';   // v2.14 (#59): antes en Ajustes
    h += '<div class="caja"><div class="fila"><h3>Cuánto debés con el tiempo</h3><span class="suave chico">' + (r.meses >= 24 ? String((r.meses / 12).toFixed(1)).replace('.0', '').replace('.', ',') + ' años' : r.meses + ' meses') + '</span></div>' +
      graficoSaldo([{ filas: r.filas, monto: p.monto, color: 'var(--acento)', nombre: 'Saldo' }], mon) + '</div>';
    h += '<div class="caja"><div class="fila"><h3>Mes a mes</h3><span class="suave chico">' + r.meses + ' cuotas</span></div>' +
      '<div class="tabla-k mes-a-mes"><span class="h">#</span><span class="h d">Capital</span><span class="h d">Interés</span><span class="h d">Saldo</span>' +
      r.filas.map(function (f) {
        return '<span class="nf"><b>' + f.n + '</b>' + (f.fecha ? ' <span class="s">· ' + MESES_C[f.fecha.getMonth()] + ' ' + String(f.fecha.getFullYear()).slice(2) + '</span>' : '') + '</span>' +
          '<span class="d">' + dk(Math.round(f.capital), mon) + '</span><span class="d" style="color:var(--acento)">' + dk(Math.round(f.interes), mon) + '</span><span class="d fuerte">' + dk(Math.round(f.saldo), mon) + '</span>';
      }).join('') + '</div></div>';
    $('p-calculadora').innerHTML = h;
  }

  function pCalcYSi(p) {
    var mon = calc.moneda, base = C.amortizar(p);
    var h = cabSimple('¿Y si…?', esc(calc.concepto || 'Simulación'), 'App.calcVer(\'resultado\')', botonLimpiar());
    h += '<div class="caja" style="gap:6px"><div class="fila chico"><span class="suave">Hoy</span><span>' + dk(base.cuotaConPoliza, mon) + '/mes · ' + base.meses + ' cuotas</span></div>' +
      '<div class="fila chico"><span class="suave">Intereses por pagar</span><b style="color:var(--acento)">' + dk(base.totalIntereses, mon) + '</b></div></div>';

    // abono extra
    var conAb = parametrosCalc(true);
    h += '<div class="caja"><h3>Abono extra a capital</h3>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 140px;gap:8px"><label class="campo compacto" style="margin-top:0"><span>Monto</span><input id="a-monto" data-dinero inputmode="decimal" value="' + esc(calcAbono.monto) + '" placeholder="50.000"></label>' +
      '<label class="campo compacto" style="margin-top:0"><span>¿Cada cuánto?</span><select id="a-frec" onchange="App.calcSet(\'abono.frecuencia\', this.value)">' +
      [['mensual', 'Cada mes'], ['anual', 'Cada año'], ['unica', 'Una sola vez']].map(function (o) { return '<option value="' + o[0] + '"' + (calcAbono.frecuencia === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div>' +
      (calcAbono.frecuencia === 'unica' ? '<label class="campo compacto"><span>¿En cuál cuota? (1 = la primera)</span><input id="a-mes" inputmode="numeric" value="' + esc(calcAbono.mes) + '"></label>' : '') +
      '<div class="seg" style="margin-top:4px"><button class="' + (calcAbono.modo === 'plazo' ? 'on' : '') + '" onclick="App.calcSet(\'abono.modo\',\'plazo\')">Bajar el plazo</button>' +
      '<button class="' + (calcAbono.modo === 'cuota' ? 'on' : '') + '" onclick="App.calcSet(\'abono.modo\',\'cuota\')">Bajar la cuota</button></div>' +
      '<button class="btn sec chico" style="justify-content:center" onclick="App.calcSet(\'abono.monto\', document.getElementById(\'a-monto\').value)">Calcular el ahorro</button>';
    if (conAb && conAb.abono) {
      var ra = C.amortizar(conAb);
      var ahorro = base.totalIntereses - ra.totalIntereses;
      var antes = base.meses - ra.meses;
      var despues = ra.filas.filter(function (f) { return f.abono > 0; })[0];
      var nuevaCuota = despues && ra.filas[despues.n] ? ra.filas[despues.n].cuota + ra.filas[despues.n].poliza : null;
      h += '<div class="bien-col">' +
        (calcAbono.modo === 'plazo'
          ? '<div class="bien"><div class="et">Terminás en</div><div class="v">' + ra.meses + ' cuotas</div><div class="et">' + (antes > 0 ? antes + ' cuotas antes' + (antes >= 12 ? ' (≈ ' + String((antes / 12).toFixed(1)).replace('.', ',').replace(',0', '') + ' años)' : '') : 'mismo plazo') + '</div></div>'
          : '<div class="bien"><div class="et">La cuota baja a</div><div class="v">' + (nuevaCuota ? dk(nuevaCuota, mon) : '—') + '</div><div class="et">después del abono</div></div>') +
        '<div class="bien"><div class="et">Te ahorrás</div><div class="v">' + dk(ahorro, mon) + '</div><div class="et">en intereses</div></div></div>' +
        '<div class="suave chico">Abonos en total: ' + dk(ra.totalAbonos, mon) + '</div>' +
        graficoSaldo([{ filas: base.filas, monto: p.monto, color: 'var(--suave)', nombre: 'Sin abonos' }, { filas: ra.filas, monto: p.monto, color: 'var(--acento)', nombre: 'Con abonos' }], mon) +
        '<button class="btn" onclick="App.compartirPDF(true, this)">Compartir PDF con este abono</button>';
    }
    h += '</div>';

    // fija vs decreciente
    var fija = C.amortizar(Object.assign({}, p, { tipo: 'fija' })), dec = C.amortizar(Object.assign({}, p, { tipo: 'decreciente' }));
    var pol0 = fija.filas[0].poliza, polU = fija.filas[fija.filas.length - 1].poliza;
    h += '<div class="caja"><h3>Cuota fija o decreciente</h3>' +
      '<div class="tabla-k" style="grid-template-columns:1.2fr 1fr 1fr"><span class="h"></span><span class="h d">Fija</span><span class="h d">Decreciente</span>' +
      '<span class="suave">Primera cuota</span><span class="d">' + dk(fija.cuota + pol0, mon) + '</span><span class="d">' + dk(dec.cuota + pol0, mon) + '</span>' +
      '<span class="suave">Última cuota</span><span class="d">' + dk(fija.ultimaCuota + polU, mon) + '</span><span class="d">' + dk(dec.ultimaCuota + polU, mon) + '</span>' +
      '<span class="suave">Intereses</span><span class="d">' + dk(fija.totalIntereses, mon) + '</span><span class="d verde fuerte">' + dk(dec.totalIntereses, mon) + '</span></div>' +
      '<div class="suave chico">La decreciente paga ' + dk(fija.totalIntereses - dec.totalIntereses, mon) + ' menos de intereses, pero empieza más alta.</div></div>';

    // si sube la tasa
    var anual = p.tasaMensual * 12 * 100;
    h += '<div class="caja"><h3>Si la tasa sube (tasa variable)</h3>' + [0, 1, 2].map(function (sube) {
      var r = C.amortizar(Object.assign({}, p, { tasaMensual: p.tasaMensual + sube / 100 / 12 }));
      var dif = r.cuotaConPoliza - base.cuotaConPoliza;
      return '<div class="fila" style="font-size:14px"><span class="suave">' + (sube ? '+' + sube + ' punto' + (sube > 1 ? 's' : '') + ' · ' : 'Hoy · ') + String((anual + sube).toFixed(2)).replace('.', ',') + '%</span>' +
        '<span class="' + (sube ? 'naranja fuerte' : '') + '">' + dk(r.cuotaConPoliza, mon) + (sube ? ' <span class="chico">(+' + dk(dif, mon) + ')</span>' : '') + '</span></div>';
    }).join('') + '</div>';
    $('p-calculadora').innerHTML = h;
  }

  function usarCasa() {
    var p = D.prestamo;
    calc = {
      para: '', concepto: 'Préstamo de casa', moneda: 'CRC',
      monto: String((Math.round(p.saldo * 100) / 100).toFixed(2)).replace('.', ','),
      plazo: String(p.restantes), plazoU: 'meses',
      tasa: String(((p.tasa || 0) * 100).toFixed(2)).replace('.', ','), tasaU: 'anual',
      pol: p.estimado && p.estimado.polizas ? String(Math.round(p.estimado.polizas * 100) / 100).replace('.', ',') : '', polT: 'fijo',
      com: '', fecha: p.proximoVenc ? localInput(p.proximoVenc) : '', tipo: 'fija', clase: 'casa', comT: 'fijo', tasaModo: 'fija', tbp: '', margen: '', tasaOk: false
    };
    guardar('mf-calc', JSON.stringify(calc));
    if (!calcAbono.monto) calcAbono.monto = '50.000';
    if (pantalla !== 'calculadora') { calcConservar = true; ir('calculadora'); }
    calcVista = 'ysi'; window.scrollTo(0, 0); pintar();
    toast('Cargado: saldo, cuotas y tasa de tu préstamo de casa');
  }

  function guardarSim() {
    var p = parametrosCalc(false); if (!p) return;
    var r = C.amortizar(p);
    var sims = leerJSON('mf-sims', []);
    sims.unshift({ calc: JSON.parse(JSON.stringify(calc)), cuota: r.cuotaConPoliza, meses: r.meses, fecha: new Date().toISOString() });
    guardar('mf-sims', JSON.stringify(sims.slice(0, 30)));
    toast('✅ Simulación guardada en este teléfono');
  }
  function cargarSim(i) {
    var s = leerJSON('mf-sims', [])[i]; if (!s) return;
    calc = Object.assign(JSON.parse(JSON.stringify(CALC_VACIA)), s.calc);
    guardar('mf-calc', JSON.stringify(calc));
    calcVista = 'resultado'; window.scrollTo(0, 0); pintar();
  }
  function borrarSim(i) {
    var sims = leerJSON('mf-sims', []); sims.splice(i, 1);
    guardar('mf-sims', JSON.stringify(sims)); pintar();
  }

  // PDF: se arma en el teléfono con pdf-lib (js/vendor) y se comparte por WhatsApp, correo, etc.
  var scriptsCargados = {};
  function cargarScript(src) {
    if (scriptsCargados[src]) return scriptsCargados[src];
    scriptsCargados[src] = new Promise(function (ok, mal) {
      var s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = function () { delete scriptsCargados[src]; mal(new Error('No se pudo cargar ' + src)); };
      document.head.appendChild(s);
    });
    return scriptsCargados[src];
  }
  function compartirPDF(conAbono, boton) {
    var p = parametrosCalc(conAbono); if (!p) return;
    if (boton) boton.disabled = true;
    toast('Preparando el PDF…', 8000);
    var r = C.amortizar(p), t = textosCalc(p);
    var datos = {
      para: calc.para.trim(), concepto: calc.concepto.trim(), moneda: calc.moneda, monto: p.monto, plazo: p.plazo,
      tasaTexto: t.tasaTexto, polizaTexto: t.polizaTexto, tipoTexto: t.tipoTexto, comision: p.comision, res: r,
      base: p.abono ? C.amortizar(Object.assign({}, p, { abono: null })) : null
    };
    Promise.all([
      cargarScript('js/vendor/pdf-lib.min.js'),
      fetch('icons/icono-192.png').then(function (x) { return x.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); }).catch(function () { return null; })
    ]).then(function (v) {
      return PDFPrestamo.construir(window.PDFLib, datos, { preparadoPor: guardado('mf-preparado', ''), fecha: new Date(), logoPng: v[1] });
    }).then(function (bytes) {
      if (boton) boton.disabled = false;
      var nombre = PDFPrestamo.nombreArchivo(datos);
      return compartirArchivo(bytes, nombre, 'application/pdf', 'Simulación de préstamo' + (datos.para ? ' para ' + datos.para : ''));
    }).catch(function (e) {
      if (boton) boton.disabled = false;
      toast('⚠️ No se pudo crear el PDF: ' + (e && e.message ? e.message : e), 6000);
    });
  }
  function formPreparado() {
    abrir('<h2>Tu nombre en los PDF</h2><div class="suave">Aparece arriba a la derecha como "Preparado por…". Dejalo vacío si no querés que salga.</div>' +
      '<label class="campo"><span>Preparado por</span><input id="pp-nombre" value="' + esc(guardado('mf-preparado', '')) + '" placeholder="Tu nombre"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarPreparado()">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarPreparado() { guardar('mf-preparado', val('pp-nombre').trim()); cerrar(); toast('✅ Guardado'); pintar(); }

  // ------------------------------------------------------------ MOVIMIENTOS
  // ---- v2.0: lista más fácil de leer
  var SIGLAS = /^(BCR|BAC|BN|SINPE|CR|SA|S\.A\.|MC|USA|KFC|AM|PM|II|III|IVA|ATM|POS|CCSS|ICE|INS|AYA|CNFL|ESPH|JASEC|SAFI|TC|USD|CRC|-I-)$/;
  // v2.6.0: nombres largos de servicios → cortos ("INSTITUTO COSTARRICENSE DE ELECTRICIDAD - COBRO DE SERVICIOS ELECTRICOS" → "ICE · Electricidad")
  var CORTOS = [[/instituto costarricense de electricidad/i, 'ICE'], [/compa[nñ][ií]a nacional de fuerza y luz/i, 'CNFL'], [/acueductos y alcantarillados/i, 'AyA'],
    [/caja costarricense de seguro social/i, 'CCSS'], [/instituto nacional de seguros/i, 'INS'], [/servicios p[uú]blicos de heredia/i, 'ESPH'], [/radiograf[ií]a costarricense/i, 'RACSA'],
    [/junta administrativa del servicio el[eé]ctrico/i, 'JASEC'], [/cooperativa de electrificaci[oó]n rural/i, 'Coope electrificación']];
  function nombreCorto(s) {
    var p = String(s || '').split(/\s+-\s+/);
    var izq = p[0].trim(), der = (p[1] || '').trim(), k = CORTOS.filter(function (x) { return x[0].test(izq); })[0];
    if (!k && !(der && s.length > 26)) return '';
    izq = k ? k[1] : nombreBonitoBase(izq.replace(/\s+(s\.?\s?a\.?|sociedad an[oó]nima)$/i, ''));
    if (!der) return izq;
    var d = der.replace(/^cobro de\s+/i, '').replace(/^servicios?\s+/i, '');
    d = /el[eé]ctric/i.test(d) ? 'Electricidad' : /agua|acueduct/i.test(d) ? 'Agua' : /tel[eé]f|celular|m[oó]vil/i.test(d) ? 'Teléfono' : nombreBonitoBase(d).replace(/\bE\b/, 'e');
    return izq + ' · ' + d;
  }
  function nombreBonito(s) {
    s = String(s || '');
    var c = s.length > 26 || /\s-\s/.test(s) ? nombreCorto(s) : '';
    return c || nombreBonitoBase(s);
  }
  function nombreBonitoBase(s) {
    s = String(s || '');
    if (!s || /[a-záéíóúñ]/.test(s)) return s;    // ya viene con minúsculas: se deja igual
    return s.toLowerCase().replace(/[^\s]+/g, function (w) {
      var W = w.toUpperCase();
      if (SIGLAS.test(W) || /^[^aeiouáéíóú]{2,4}$/i.test(w) && !/\d/.test(w) && w.length <= 3) return W;
      return w.charAt(0).toUpperCase() + w.slice(1);
    });
  }
  var EMOJI_CAT = [[/super|mercado|abarrot|pulper/i, '🛒'], [/rest|comida|soda|almuer|cena|caf[eé]|pizza|food/i, '🍽'], [/gasol|combust|servicentro/i, '⛽'],
    [/transp|uber|taxi|bus|parqueo|peaje|carro|auto|veh[ií]c/i, '🚗'], [/luz|agua|internet|tel[eé]f|celular|cable|servicio|electric/i, '💡'],
    [/salud|farm|m[eé]dic|doctor|dent|hospital|seguro/i, '💊'], [/suscrip|netflix|spotify|stream|apple|google/i, '📺'], [/entreten|ocio|cine|diversi/i, '🎬'],
    [/ropa|compra|tienda|amazon/i, '🛍'], [/casa|hogar|alquiler|mueble|ferreter/i, '🏠'], [/educ|colegio|escuela|curso|libro/i, '📚'],
    [/mascota|veterin|perro|gato/i, '🐾'], [/viaje|hotel|vuelo|avi[oó]n/i, '✈'], [/regalo/i, '🎁'], [/deporte|gym|gimnas/i, '🏋'], [/belleza|pelu|barber/i, '💇']];
  var PALETA_CAT = ['#F5B82E', '#5B8DEF', '#3DD68C', '#FF8A3D', '#B794F6', '#FF6B9A', '#2EC5CE', '#E5A33B'];
  function colorDe(txt) { var n = 0; String(txt || '').split('').forEach(function (c) { n = (n * 31 + c.charCodeAt(0)) % 9973; }); return PALETA_CAT[n % PALETA_CAT.length]; }
  function iconoMov(m) {
    if (m.tipo === 'Gasto' && !m.categoria) return ['?', 'var(--rojo)'];
    if (m.tipo === 'Ingreso' || m.tipo === 'Retiro de fondo') return ['↓', 'var(--positivo)'];
    if (m.tipo === 'Transferencia') return ['⇄', '#5B8DEF'];
    if (m.tipo === C.TIPO_SACAR) return ['📤', '#F5B82E'];
    if (m.tipo === C.TIPO_METER) return ['📥', '#3DD68C'];
    if (m.tipo === 'Pago de tarjeta') return ['💳', '#B794F6'];
    if (m.tipo === 'Inversión') return ['📈', '#B794F6'];
    if (m.tipo === 'Compra tasa cero' || m.tipo === 'Cuota tasa cero') return ['◷', '#FF8A3D'];
    var cat = m.categoria || '';
    for (var i = 0; i < EMOJI_CAT.length; i++) if (EMOJI_CAT[i][0].test(cat)) return [EMOJI_CAT[i][1], colorDe(cat)];
    return [(cat.charAt(0) || '•').toUpperCase(), colorDe(cat)];
  }
  /** Etiqueta del sobre: verde si ya está asignado, amarilla si falta */
  function etiquetaSobre(m) {
    if (sinServidorSobres()) return '';
    if (C.esCompraTarjeta(D, m)) return '';
    if (C.esSacarMeter(m)) return '<span class="et-sobre ok">✉ ' + esc(nomSobre(m.sobre)) + '</span>';
    var sb = SB();
    if (!sb.desde || new Date(m.fecha) < sb.desde) return '';
    var p = sb.pendientes.filter(function (x) { return x.mov.fila === m.fila; })[0];
    if (p) return '<span class="et-sobre falta">✉ ' + (p.asignado > 0.005 ? 'Falta ' + txt(p.falta, m.moneda) : p.sentido === 'entra' ? 'Por repartir' : 'Sin sobre') + '</span>';
    var filas = (sb.porMov[m.fila] || []).filter(function (x) { return x.sobre; });
    var nombres = [];
    filas.forEach(function (x) { if (nombres.indexOf(x.sobre) < 0) nombres.push(x.sobre); });
    if (!nombres.length && m.sobre) nombres = [m.sobre];
    if (!nombres.length) return sb.cubierto[m.fila] ? '<span class="et-sobre ok">✉ Cubierto</span>' :
      (sb.porMov[m.fila] || []).length ? '<span class="et-sobre otro">💳 Sin sobre</span>' : '';
    return '<span class="et-sobre ok">✉ ' + esc(nomSobre(nombres[0])) + (nombres.length > 1 ? ' +' + (nombres.length - 1) : '') + '</span>';
  }
  function itemMov(m) {
    var revisar = m.tipo === 'Gasto' && !m.categoria;
    var ic = iconoMov(m);
    var entra = m.tipo === 'Ingreso' || m.tipo === 'Retiro de fondo';
    var signo = entra ? '+' : m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero' || m.tipo === 'Cuota tasa cero' ? '−' : '';
    var desc = revisar ? '<span class="naranja fuerte">Sin categoría</span>' : esc(m.tipo === 'Gasto' ? (m.categoria || '') : m.tipo === 'Compra tasa cero' ? 'Tasa cero' : m.tipo === 'Cuota tasa cero' ? 'Cuota tasa cero · al corte' : m.tipo);
    var cta = m.cuenta ? cuentaPorNombre(m.cuenta) : null;
    var extra = [cta && cta.ultimos4 ? '••' + esc(cta.ultimos4) : '', hora(m.fecha)].filter(String);
    if (!et && m.cuenta && !(cta && cta.ultimos4)) extra.unshift(esc(m.cuenta));
    var et = m.para && m.tipo !== 'Ingreso' ? '<span class="et-sobre otro">🤝 ' + esc(m.para) + (m.cobro ? ' · pagado' : '') + '</span>' : C.esCobro(m) ? '<span class="et-sobre otro">🤝 ' + esc(m.cobro) + '</span>' : etiquetaSobre(m);
    if (m.tipo === 'Gasto' && !m.para && C.division(m).length) et = (et ? et + ' ' : '') + '<span class="et-sobre otro">➗ tu parte ' + txt(C.miParte(m), m.moneda) + '</span>';   // v2.27.0
    if (porConfirmar(m)) et = (et ? et + ' ' : '') + '<span class="et-sobre falta">≈ estimado</span>';
    var enSel = selMov && pantalla === 'movimientos';
    return '<button class="item mov' + (esNueva(m) ? ' mov-nueva' : '') + (enSel ? ' modo-sel' + (selMov[m.fila] ? ' sel' : '') : '') + '" onclick="App.formMovimiento(' + m.fila + ')">' + (enSel ? '<span class="sel-ck">' + (selMov[m.fila] ? '✓' : '') + '</span>' : '') + '<span class="ico-cat" style="background:color-mix(in srgb, ' + ic[1] + ' 18%, transparent);color:' + ic[1] + '">' + ic[0] + '</span>' +
      '<span class="cuerpo"><span class="nombre" style="display:block">' + esc(nombreBonito(m.comercio) || m.tipo) + (esNueva(m) ? '<span class="et-nueva">NUEVA</span>' : '') + '</span>' +
      '<span class="det" style="display:block">' + desc + (et ? ' ' + et : extra.length ? ' · ' + extra.join(' · ') : '') + '</span></span>' +
      '<span class="monto"><span class="' + (entra ? 'verde-pos' : '') + '" style="display:block">' + signo + din(m.monto, m.moneda).replace('−', '') + '</span>' +
      (et && extra.length ? '<span class="origen">' + extra.join(' · ') + '</span>' : '') + '</span></button>';
  }

  function pMovimientos(res) {
    var h = cabMes('Movimientos');
    if (filtro.buscando || filtro.q) h += '<label class="buscador">' + ico('buscar', ' style="width:18px;height:18px;color:var(--suave)"') +
      '<input type="search" id="q" aria-label="Buscar movimientos" placeholder="Comercio, mes, 15/10, >20000…" value="' + esc(filtro.q) + '" oninput="App.buscar(this.value)"></label>' +
      '<div class="suave chico ayuda-q">Entiende: <b>comercio</b>, <b>mes</b> («octubre»), <b>fecha</b> («15/10») y <b>montos</b> («>20000», «5000-10000»).</div>';
    // v2.5.5: período
    var esteMes = mes.getMonth() === hoy.getMonth() && mes.getFullYear() === hoy.getFullYear();
    var pers = [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['semana', 'Esta semana'], ['', esteMes ? 'Este mes' : MESES[mes.getMonth()].charAt(0).toUpperCase() + MESES[mes.getMonth()].slice(1)], ['pasado', 'Mes pasado'], ['3m', '3 meses'], ['todo', 'Todo'],
      ['rango', filtro.per === 'rango' && filtro.desde ? '📅 ' + textoRango(filtro.desde, filtro.hasta) : '📅 Rango…']];
    h += '<div class="chips desliza per">' + pers.map(function (x) { return '<button class="chip' + (filtro.per === x[0] ? ' on' : '') + '" onclick="App.movPer(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
    // resumen del mes
    h += '<div class="resumen-mov" id="resMov"><div><span>Gastos</span><b>' + din(res.total.CRC, 'CRC') + '</b>' + (res.total.USD ? '<small>+ ' + din(res.total.USD, 'USD') + '</small>' : '') + '</div>' +
      '<div><span>Ingresos</span><b class="verde-pos">' + din(res.ingresos.CRC, 'CRC') + '</b>' + (res.ingresos.USD ? '<small>+ ' + din(res.ingresos.USD, 'USD') + '</small>' : '') + '</div>' +
      '<div><span>Neto</span><b class="' + (res.queda.CRC < 0 ? 'rojo' : '') + '">' + din(res.queda.CRC, 'CRC') + '</b></div></div>';
    // chips: todas, por revisar, sin sobre, categorías con su total, filtros
    var chips = [['todos', 'Todas']];
    if (res.porRevisar) chips.push(['revisar', '⚠ Revisar ' + res.porRevisar]);
    if (!sinServidorSobres()) { var ns = SB().pendientes.filter(function (p) { var f = new Date(p.mov.fecha); return f.getMonth() === mes.getMonth() && f.getFullYear() === mes.getFullYear(); }).length; if (ns) chips.push(['sinsobre', '✉ Sin sobre ' + ns]); }
    Object.keys(res.porCategoria).filter(function (c) { return c !== 'Sin categoría'; }).sort(function (x, y) { return res.porCategoria[y].CRC - res.porCategoria[x].CRC; }).slice(0, 6).forEach(function (c) {
      var t = res.porCategoria[c];
      chips.push(['c:' + c, iconoMov({ tipo: 'Gasto', categoria: c })[0] + ' ' + (t.CRC ? txt(t.CRC, 'CRC') : txt(t.USD, 'USD')), c]);
    });
    var nf = (filtro.cuenta ? 1 : 0) + (filtro.moneda ? 1 : 0) + (filtro.tipo ? 1 : 0);
    h += '<div class="chips desliza"><button class="chip' + (filtro.buscando || filtro.q ? ' on' : '') + '" aria-label="Buscar" onclick="App.alternarBuscar()">' + ico('buscar', ' style="width:16px;height:16px;vertical-align:-3px"') + '</button>' +
      '<button class="chip' + (nf ? ' on' : '') + '" aria-label="Filtros" onclick="App.formFiltros()">☰' + (nf ? ' ' + nf : '') + '</button>' + chips.map(function (c) {
      return '<button class="chip' + (filtro.chip === c[0] ? ' on' : '') + '"' + (c[2] ? ' aria-label="' + esc(c[2]) + '"' : '') + ' onclick="App.chip(\'' + esc(c[0]).replace(/'/g, '') + '\')">' + esc(c[1]) + '</button>';
    }).join('') + '</div>';
    if (filtro.chip.indexOf('c:') === 0) {
      var cc = res.porCategoria[filtro.chip.slice(2)];
      if (cc) h += '<div class="suave chico" style="margin:-4px 2px 0">' + esc(filtro.chip.slice(2)) + ': ' + din(cc.CRC, 'CRC') + (cc.USD ? ' + ' + din(cc.USD, 'USD') : '') + ' este mes</div>';
    }
    h += '<div id="listaMov"></div>';
    $('p-movimientos').innerHTML = h + barraSel();
    pintarLista(res);
  }
  function alternarBuscar() { filtro.buscando = !filtro.buscando; if (!filtro.buscando) filtro.q = ''; pintar(); if (filtro.buscando) setTimeout(function () { var e = $('q'); if (e) e.focus(); }, 50); }

  function pintarLista(res) {
    res = res || C.resumenMes(D, mes);
    var bq = C.leerBusqueda(filtro.q, hoy);
    var r = bq.desde ? [bq.desde, bq.hasta] : filtro.per === 'rango' ? [filtro.desde, filtro.hasta] : filtro.per && filtro.per !== 'todo' ? C.rangoPeriodo(filtro.per, hoy) : [null, null];
    var todo = !!(bq.desde || filtro.per);
    if ($('resMov')) $('resMov').style.display = todo ? 'none' : '';
    var base = todo ? D.movimientos.filter(function (m) { var f = m.fecha && new Date(m.fecha); return f && (!r[0] || f >= r[0]) && (!r[1] || f < r[1]); }).sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); }) : res.movimientos;
    var sinSobre = {};
    if (filtro.chip === 'sinsobre' && !sinServidorSobres()) SB().pendientes.forEach(function (p) { sinSobre[p.mov.fila] = 1; });
    var lista = base.filter(function (m) {
      if (filtro.chip === 'revisar' && !(m.tipo === 'Gasto' && !m.categoria)) return false;
      if (filtro.chip === 'sinsobre' && !sinSobre[m.fila]) return false;
      if (filtro.chip.indexOf('c:') === 0 && !(m.tipo === 'Gasto' && m.categoria === filtro.chip.slice(2))) return false;
      if (filtro.chip.indexOf('b:') === 0) { var c0 = cuentaPorNombre(m.cuenta); if (!c0 || c0.banco !== filtro.chip.slice(2)) return false; }
      if (filtro.moneda && m.moneda !== filtro.moneda) return false;
      if (filtro.cuenta && m.cuenta !== filtro.cuenta) return false;
      if (filtro.tipo && m.tipo !== filtro.tipo) return false;
      if (!C.coincide(m, { palabras: bq.palabras, min: bq.min, max: bq.max })) return false;
      return true;
    });
    if (!lista.length) { $('listaMov').innerHTML = '<div class="caja vacio">No hay movimientos con ese filtro.' + (filtro.per !== 'todo' && (bq.palabras.length || bq.min !== null || bq.max !== null) && !bq.desde ? '<br><button class="btn sec chico" style="margin-top:10px" onclick="App.movPer(\'todo\')">Buscar en todos los meses</button>' : '') + '</div>'; return; }
    var tg = { CRC: 0, USD: 0 }, ti = { CRC: 0, USD: 0 };
    lista.forEach(function (m) { var mon = m.moneda === 'USD' ? 'USD' : 'CRC'; if (m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero' || m.tipo === 'Cuota tasa cero') tg[mon] += m.monto; else if (m.tipo === 'Ingreso' || m.tipo === 'Retiro de fondo') ti[mon] += m.monto; });
    var pie = '<div class="pie-mov"><span>' + lista.length + ' movimiento' + (lista.length === 1 ? '' : 's') + '</span>' +
      (tg.CRC || tg.USD ? '<span>Gastos <b>' + dosMon(tg) + '</b></span>' : '') + (ti.CRC || ti.USD ? '<span>Ingresos <b class="verde-pos">' + dosMon(ti) + '</b></span>' : '') + '</div>';
    if (lista.length > 400) lista = lista.slice(0, 400);
    var dias = [], porDia = {};
    lista.forEach(function (m) {
      var d = new Date(m.fecha), clave = d.toDateString();
      if (!porDia[clave]) { porDia[clave] = { d: d, movs: [], CRC: 0, USD: 0 }; dias.push(clave); }
      var x = porDia[clave];
      x.movs.push(m);
      var mon = m.moneda === 'USD' ? 'USD' : 'CRC';
      if (m.tipo === 'Ingreso' || m.tipo === 'Retiro de fondo') x[mon] += m.monto;
      else if (m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero' || m.tipo === 'Cuota tasa cero') x[mon] -= m.monto;
    });
    var tot = function (n, mon) { return (n > 0 ? '+' : '−') + txt(Math.abs(n), mon); };
    var h = dias.map(function (k) {
      var x = porDia[k], dd = C.diasEntre(x.d, hoy);
      var et = dd === 0 ? 'Hoy · ' : dd === 1 ? 'Ayer · ' : '';
      var t = [Math.abs(x.CRC) > 0.004 ? tot(x.CRC, 'CRC') : '', Math.abs(x.USD) > 0.004 ? tot(x.USD, 'USD') : ''].filter(String).join(' · ');
      return '<div class="dia"><span>' + et + DIAS[x.d.getDay()] + ' ' + x.d.getDate() + (todo ? ' ' + MESES_C[x.d.getMonth()] + (x.d.getFullYear() !== hoy.getFullYear() ? ' ' + x.d.getFullYear() : '') : '') + '</span><span class="m">' + (oculto() ? '' : t) + '</span></div><div class="caja sinpad">' + x.movs.map(itemMov).join('') + '</div>';
    }).join('');
    $('listaMov').innerHTML = '<div style="display:flex;flex-direction:column;gap:10px">' + h + pie + '</div>';
    formatearMontos();
  }
  function formFiltros() {
    var cuentas = D.cuentas.filter(function (c) { return c.activa; }).map(function (c) { return c.nombre; });
    var tipos = D.tiposMovimiento && D.tiposMovimiento.length ? D.tiposMovimiento : ['Gasto', 'Ingreso'];
    abrir('<h2>Filtros</h2>' +
      '<label class="campo"><span>Tarjeta o cuenta</span><select id="fl-cuenta">' + opciones(cuentas, filtro.cuenta, 'Todas') + '</select></label>' +
      '<label class="campo"><span>Moneda</span><select id="fl-moneda"><option value="">Las dos</option><option value="CRC"' + (filtro.moneda === 'CRC' ? ' selected' : '') + '>Colones ₡</option><option value="USD"' + (filtro.moneda === 'USD' ? ' selected' : '') + '>Dólares $</option></select></label>' +
      '<label class="campo"><span>Tipo</span><select id="fl-tipo">' + opciones(tipos, filtro.tipo, 'Todos') + '</select></label>' +
      '<div class="acciones"><button class="btn" onclick="App.aplicarFiltros()">Aplicar</button><button class="btn sec" onclick="App.limpiarFiltros()">Quitar filtros</button></div>');
  }
  function aplicarFiltros() { filtro.cuenta = val('fl-cuenta'); filtro.moneda = val('fl-moneda'); filtro.tipo = val('fl-tipo'); cerrar(); pintar(); }
  function limpiarFiltros() { filtro.cuenta = filtro.moneda = filtro.tipo = ''; filtro.chip = 'todos'; cerrar(); pintar(); }
  function verComprasDe(cuenta) { filtro.cuenta = cuenta; filtro.moneda = filtro.tipo = ''; filtro.chip = 'todos'; ir('movimientos'); }

  // ------------------------------------------------------------ TARJETAS (v2.0: lista + por pagar)
  var COLOR_BANCO = { 'BCR': '#1B3A6B', 'Davibank': '#8A1C2B', 'BAC': '#B5121B', 'BN': '#0B5E3B', 'Promerica': '#00573F' };
  function colorBanco(b) {
    if (COLOR_BANCO[b]) return COLOR_BANCO[b];
    var pal = ['#13221B', '#3B2E6B', '#6B4A1B', '#1B5E6B', '#5E1B4A'], n = 0;
    String(b).split('').forEach(function (ch) { n += ch.charCodeAt(0); });
    return pal[n % pal.length];
  }
  var tarjetaAbierta = null;
  function alternarTarjeta(f) { tarjetaAbierta = tarjetaAbierta === f ? -1 : f; pintar(); }
  // ------------------------------------------------------------ ME DEBEN (v2.2 · v2.27.0: dividir, abonos, WhatsApp, pagos por SINPE)
  function sugerenciasCobro() {
    return C.meDeben(D).sugerencias.filter(function (s) { return !revTiene('md', hk(claveMov(s.ingreso) + '|' + s.persona)); });
  }
  function textoDeudas(s) { var g = s.deudas[0] && s.deudas[0].grupo, mismo = g && s.deudas.every(function (x) { return x.cuenta2 === s.deudas[0].cuenta2; }); return s.deudas.length === 1 ? '«' + esc(tituloDeuda(s.deudas[0])) + '»' : mismo ? 'la cuenta ' + esc(g) + ' · ' + mesCorto(C.mesIso(s.deudas[0].fecha)) : s.deudas.length + ' compras'; }
  function fechaDia(dt) { dt = dt ? new Date(dt) : new Date(); if (isNaN(dt)) dt = new Date(); return C.isoDia(dt); }
  function bannerCobro(m) {
    if (m.tipo !== 'Ingreso') return '';
    var s = sugerenciasCobro().filter(function (x) { return x.ingreso.fila === m.fila; })[0];
    if (!s) return '';
    return '<div class="cobro-sug"><b>🤝 ¿Es el pago de ' + esc(s.persona) + '?</b><span>' + textoDeudas(s) + ' · ' + din(s.ingreso.monto, s.ingreso.moneda) + (s.abono ? ' · se aplica como abono' : '') + '</span>' +
      '<div class="chips"><button class="chip on" onclick="App.cobrar(' + m.fila + ',\'' + q(s.persona) + '\',true)">Sí, ya me pagó</button><button class="chip" onclick="App.noCobro(' + m.fila + ',\'' + q(s.persona) + '\')">No</button></div></div>';
  }
  /** Aplica el plan de C.planPago: abonos en la división (o «Cobro» en los de antes) y marca el ingreso como pago (no es ingreso tuyo). ing.fila = 0 → abono a mano, sin ingreso. */
  function aplicarPlan(ing, persona, plan) {
    var dia = fechaDia(ing.fecha), porMov = {};
    plan.pasos.forEach(function (p) {
      if (p.it.idx < 0) { encolar('marcarMovimiento', [p.it.fila, 'Cobro', 'Pagado ' + fechaCorta(ing.fecha || new Date().toISOString()) + (ing.fila ? ' · ingreso fila ' + ing.fila : ' · a mano'), { monto: p.it.mov.monto }], 'Cobrado a ' + persona + ': ' + (p.it.comercio || 'compra')); return; }
      var g = porMov[p.it.fila] = porMov[p.it.fila] || { mov: p.it.mov, dv: C.division(p.it.mov) };
      g.dv[p.it.idx].ab.push({ f: dia, m: p.monto, i: ing.fila || 0 });
    });
    Object.keys(porMov).forEach(function (k) { var g = porMov[k]; encolar('marcarMovimiento', [g.mov.fila, 'División', C.divJson(g.dv, C.divInfo(g.mov)), { monto: g.mov.monto }], 'Abono de ' + persona + ': ' + (g.mov.comercio || 'compra')); });
    if (ing.fila) encolar('marcarMovimiento', [ing.fila, 'Cobro', 'Pago de ' + persona + (plan.sobra > 0.004 ? ' · sobraron ' + txt(plan.sobra, ing.moneda) + ' sin aplicar' : ''), { monto: ing.monto }], 'Ingreso es pago de ' + persona);
  }
  function msgPlan(persona, plan, mon) {
    var completa = plan.pasos.length && plan.pasos.every(function (p) { return p.completa; }) && plan.aplicado + 0.004 >= plan.debe;
    return '✅ ' + persona + (completa ? ' ya te pagó' : ' abonó ' + txt(plan.aplicado, mon)) + '.';
  }
  function cobrar(ingFila, persona, desdeAsignar) {
    var ing = movPorFila(ingFila); if (!ing) return toast('Ya no encuentro ese ingreso.');
    var sg = sugerenciasCobro().filter(function (x) { return x.ingreso.fila === ingFila && x.persona === persona && !x.abono; })[0];   // v2.29.0: si coincide justo con una cuenta (o una deuda), se aplica a esas
    var plan = C.planPago(D, ing, persona, sg ? sg.deudas : null);
    if (!plan.pasos.length) return toast('Ya no encuentro esa deuda.');
    aplicarPlan(ing, persona, plan);
    hecho(msgPlan(persona, plan, ing.moneda) + ' Ese ingreso no cuenta como tuyo.' + (plan.sobra > 0.004 ? ' Sobraron ' + txt(plan.sobra, ing.moneda) + ' sin aplicar.' : ''));
    if (desdeAsignar) setTimeout(function () { formAsignar(ingFila); toast('Ahora asigná esa plata a un sobre (por ejemplo, el de pagar tarjetas).', 4500); }, 400);
  }
  function noCobro(ingFila, persona) { var ing = movPorFila(ingFila); if (ing) revMarcar('md', [hk(claveMov(ing) + '|' + persona)]); if ($('velo').classList.contains('abierto')) formAsignar(ingFila); pintar(); }
  // ---- Para revisar: «¿Es el pago de…?»
  function htmlCobroRev(a, cab) {
    var s = a.s, ing = a.mov, otras = sugerenciasCobro().filter(function (x) { return x.ingreso.fila === ing.fila && x.persona !== s.persona; });
    var q1 = 'Te entró un pago de <b>' + txt(ing.monto, ing.moneda) + '</b>' + (s.porNombre ? ' de alguien que se llama como <b>' + esc(s.persona) + '</b>' : '') + '. ' + (s.abono ? '¿Es un abono de <b>' + esc(s.persona) + '</b>?' : '¿Es el pago de <b>' + esc(s.persona) + '</b> por ' + textoDeudas(s) + '?');
    return cab + '<div class="rev-q">💰 ' + q1 + '</div><div class="chips">' + chipRev('✓ Sí, es de ' + esc(s.persona), 'App.cobrar(' + ing.fila + ',\'' + q(s.persona) + '\')', true) +
      otras.map(function (x) { return chipRev('Es de ' + esc(x.persona), 'App.cobrar(' + ing.fila + ',\'' + q(x.persona) + '\')'); }).join('') +
      chipRev('Otra persona…', 'App.formPagoDeuda(' + ing.fila + ')') + chipRev('No es pago', 'App.noCobro(' + ing.fila + ',\'' + q(s.persona) + '\')') + '</div>';
  }
  // ---- A mano: «💰 Es pago de una deuda» (desde el ingreso)
  var PD = null;
  function formPagoDeuda(ingFila) {
    var ing = movPorFila(ingFila); if (!ing) return;
    if (ing.fila < 0) return toast('Se está guardando en Google; en unos segundos lo podés abrir.');
    var md = C.meDeben(D), pers = md.personas.filter(function (p) { return p.movs.some(function (it) { return it.moneda === ing.moneda; }); });
    if (!pers.length) return toast('Nadie te debe en ' + (ing.moneda === 'USD' ? 'dólares' : 'colones') + '. Primero dividí un cargo o marcalo «Para otra persona».', 4500);
    var sug = sugerenciasCobro().filter(function (x) { return x.ingreso.fila === ingFila; })[0];
    PD = { fila: ingFila, persona: sug ? sug.persona : (pers.length === 1 ? pers[0].nombre : '') };
    pdPintar();
  }
  function pdPintar() {
    var ing = movPorFila(PD.fila), md = C.meDeben(D), mon = ing.moneda;
    var pers = md.personas.filter(function (p) { return p.movs.some(function (it) { return it.moneda === mon; }); });
    var h = '<div class="suave chico">' + fechaCorta(ing.fecha) + (ing.cuenta ? ' · ' + esc(etiquetaCuenta(ing.cuenta)) : '') + '</div><h2>💰 Es pago de una deuda</h2><div style="font-size:26px;font-weight:800">' + din(ing.monto, mon) + '</div>' +
      '<div class="suave" style="margin-bottom:6px">' + esc(nombreBonito(ing.comercio) || 'Ingreso') + '</div><div class="suave chico fuerte">¿DE QUIÉN?</div><div class="caja sinpad">' +
      pers.map(function (p) {
        var deb = p.movs.filter(function (it) { return it.moneda === mon; }).reduce(function (s, it) { return s + it.monto; }, 0), on = PD.persona === p.nombre;
        return '<button class="item" onclick="App.pdElegir(\'' + q(p.nombre) + '\')" style="' + (on ? 'outline:2px solid var(--verde);border-radius:12px' : '') + '"><span class="ico-cat" style="background:color-mix(in srgb, #5B8DEF 18%, transparent)">' + (on ? '✓' : '🤝') + '</span><span class="cuerpo"><span class="nombre" style="display:block">' + esc(p.nombre) + '</span>' +
          '<span class="det" style="display:block">' + p.movs.filter(function (it) { return it.moneda === mon; }).map(function (it) { return esc(nombreBonito(it.comercio) || 'compra'); }).slice(0, 3).join(' · ') + '</span></span><span class="monto"><b>' + din(deb, mon) + '</b><span class="origen">debe</span></span></button>';
      }).join('') + '</div>';
    if (PD.persona) {
      var plan = C.planPago(D, ing, PD.persona), completa = plan.pasos.length && plan.pasos.every(function (p) { return p.completa; }) && plan.aplicado + 0.004 >= plan.debe;
      h += '<div class="cobro-sug" style="margin-top:10px"><b>' + (plan.pasos.length ? (completa ? esc(PD.persona) + ' paga todo → queda <span class="verde-pos">Cobrado ✓</span>' : esc(PD.persona) + ' abona ' + txt(plan.aplicado, mon) + ' de ' + txt(plan.debe, mon) + ' → le quedan ' + txt(plan.debe - plan.aplicado, mon)) : 'No se puede aplicar a las deudas de ' + esc(PD.persona)) + '</b>' +
        (plan.sobra > 0.004 ? '<span>Sobran ' + txt(plan.sobra, mon) + ' que no se aplican a ninguna deuda (queda anotado en el ingreso).</span>' : '') +
        (plan.saltadas.length ? '<span>' + plan.saltadas.length + ' cargo(s) viejos de «Para otra persona» solo se cierran completos.</span>' : '') + '</div>';
    }
    h += '<div class="suave chico" style="margin-top:8px">Este ingreso no cuenta como salario ni como ingreso tuyo: es plata que ya habías puesto.</div>' +
      '<div class="acciones"><button class="btn" id="pd-ok" onclick="App.pdAplicar()"' + (PD.persona && C.planPago(D, ing, PD.persona).pasos.length ? '' : ' disabled') + '>Aplicar pago</button><button class="btn sec" onclick="App.formMovimiento(' + ing.fila + ')">Ver movimiento</button></div>';
    abrir(h);
  }
  function pdElegir(n) { if (!PD) return; PD.persona = n; pdPintar(); }
  function pdAplicar() {
    if (!PD || !PD.persona) return toast('Elegí de quién es el pago.');
    cobrar(PD.fila, PD.persona);
  }
  // ---- v2.29.0 (#93): cuentas de grupo por mes, nombre para cobrar, imagen del desglose, dividir varios a la vez
  function mesTexto(mesIso) { var p = String(mesIso).split('-'); return MESES[(+p[1] || 1) - 1] + ' ' + p[0]; }
  function mesNom(mesIso) { return MESES[(+String(mesIso).split('-')[1] || 1) - 1]; }
  function nombreDeuda(c) { return c ? nombreSug(nombreBonito(c)) : ''; }   // «UBR PENDING UBER COM Amsterdam» → «Uber Amsterdam»
  function tituloMov(m) { return C.nombreCobro(m) || nombreDeuda(m.comercio) || 'Compra'; }
  function filaNombre(m) { var i = C.divInfo(m); return i.t || nombreDeuda(m.comercio) || 'Compra'; }
  function tituloDeuda(it) { return it.titulo || nombreDeuda(it.comercio) || 'Compra'; }
  function cuentaPorClave(k) { if (/^suelta\|/.test(k)) return cuentaSuelta(k); return C.cuentasGrupo(D).filter(function (c) { return c.clave === k; })[0]; }
  /** v2.30.0: lo suelto que te debe una persona (sin grupo), armado como una «cuenta» para la imagen. k = 'suelta|<nombre>|<CRC|USD>' */
  function cuentaSuelta(k) {
    var pz = k.split('|'), mon = pz[pz.length - 1], nombre = pz.slice(1, -1).join('|'), kn = nombre.toLowerCase();
    var its = C.meDeben(D).lista.filter(function (it) { return !it.grupo && it.nombre.toLowerCase() === kn && nombreMon(it) === mon; });
    if (!its.length) return null;
    var c = { suelta: true, clave: k, g: '', mes: C.mesIso(new Date()), moneda: mon, movs: [], personas: [{ n: its[0].nombre, total: 0, abonado: 0, falta: 0 }], total: 0, mio: 0, falta: 0, abierta: true };
    its.slice().sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); }).forEach(function (it) {
      var m = it.mov, dv = C.division(m), partes = it.idx >= 0 ? dv.map(function (x, i) { return { n: x.n, m: x.m, ab: x.ab, abonado: C.abonadoDe(x), falta: C.restoDe(x), idx: i }; }) : [{ n: it.nombre, m: m.monto, ab: [], abonado: 0, falta: m.monto, idx: -1 }];
      c.movs.push({ mov: m, fila: m.fila, fecha: m.fecha, monto: m.monto, mio: it.idx >= 0 ? C.miParte(m) : 0, partes: partes, nombre: it.titulo || '' });
      var p = c.personas[0]; p.total += it.total; p.abonado += it.abonado; p.falta += it.monto; c.total += m.monto;
    });
    c.falta = c.personas[0].falta;
    return c;
  }
  function formImagenSuelta(nombre) {
    var mons = ['CRC', 'USD'].filter(function (mo) { return cuentaSuelta('suelta|' + nombre + '|' + mo); });
    if (!mons.length) return toast('No hay deudas sueltas de ' + nombre + '.');
    formImagenCuenta('suelta|' + nombre + '|' + mons[0], nombre);
  }
  function cuentaDeMov(m) { var i = C.divInfo(m); return i.g ? i.g.toLowerCase() + '|' + C.mesIso(m.fecha) + '|' + (m.moneda === 'USD' ? 'USD' : 'CRC') : ''; }
  function grupoPorNombre(n) { n = String(n || '').toLowerCase(); return (PREFS().divGrupos || []).filter(function (g) { return g.n.toLowerCase() === n; })[0]; }
  function entreCuantos(it) { return it.partes.length + (it.mio > 0.004 ? 1 : 0); }
  function sonIguales(it) { var n = entreCuantos(it), b = it.monto / n; return it.partes.every(function (x) { return Math.abs(x.m - b) < 0.02; }); }
  function htmlCuentaCard(c) {
    return '<button class="item cg-card" onclick="App.formCuentaG(\'' + q(c.clave) + '\')" style="display:block;text-align:left"><div class="fila"><b style="font-size:16px">👥 ' + esc(c.g) + ' · ' + mesNom(c.mes) + '</b><span class="tag-dv' + (c.abierta ? ' tag-ab' : '') + '">' + (c.abierta ? 'abierta' : '✓ cobrada') + '</span></div>' +
      '<div class="suave chico">' + c.movs.length + ' compra' + (c.movs.length === 1 ? '' : 's') + ' · ' + txt(c.total, c.moneda) + ' · ' + fechaCorta(c.movs[0].fecha).replace(/ \d{4}$/, '') + (c.movs.length > 1 ? ' – ' + fechaCorta(c.movs[c.movs.length - 1].fecha).replace(/ \d{4}$/, '') : '') + '</div>' +
      (c.abierta ? c.personas.filter(function (p) { return p.falta > 0.004; }).map(function (p) { return '<div class="fila-dv"><span>' + esc(p.n) + (p.abonado > 0.004 ? ' <span class="suave chico">abonó ' + txt(p.abonado, c.moneda) + '</span>' : '') + '</span><b>' + din(p.falta, c.moneda) + '</b></div>'; }).join('') +
        '<div class="suave chico">Tu parte: ' + txt(c.mio, c.moneda) + ' (cuenta como gasto tuyo)</div>' : '') + '</button>';
  }
  /** Pantalla de una cuenta de grupo: tabla con cada compra y lo que le toca a cada quien */
  function formCuentaG(k) {
    var c = cuentaPorClave(k); if (!c) return toast('Esa cuenta ya no tiene compras.');
    var her = C.cuentasGrupo(D).filter(function (x) { return x.g.toLowerCase() === c.g.toLowerCase() && x.moneda === c.moneda; }).sort(function (a, b) { return a.mes < b.mes ? -1 : 1; });
    var i = her.map(function (x) { return x.clave; }).indexOf(k), ant = her[i - 1], sig = her[i + 1], mon = c.moneda, conYo = c.mio > 0.004;
    var n0 = function (v) { return C.dinero(v, mon).replace(/^[₡$]/, ''); };
    var h = '<h2>👥 ' + esc(c.g) + '</h2><div class="chips">' + (ant ? '<button class="chip" onclick="App.formCuentaG(\'' + q(ant.clave) + '\')">‹ ' + mesNom(ant.mes) + '</button>' : '') +
      '<button class="chip on">' + mesTexto(c.mes) + '</button>' + (sig ? '<button class="chip" onclick="App.formCuentaG(\'' + q(sig.clave) + '\')">' + mesNom(sig.mes) + ' ›</button>' : '') + '</div>' +
      '<div class="caja sinpad" style="overflow-x:auto"><table class="tb-cg"><tr><th>Fecha · compra</th><th>Original</th>' + c.personas.map(function (p) { return '<th>' + esc(p.n) + '</th>'; }).join('') + (conYo ? '<th>Yo</th>' : '') + '</tr>' +
      c.movs.map(function (it) {
        var por = {}; it.partes.forEach(function (x) { por[x.n.toLowerCase()] = x; });
        return '<tr onclick="App.formDeuda(' + it.fila + ',-2)"><td>' + fechaCorta(it.fecha).replace(/ \d{4}$/, '') + ' · ' + esc(filaNombre(it.mov)) + '</td><td>' + n0(it.monto) + '</td>' +
          c.personas.map(function (p) { var x = por[p.n.toLowerCase()]; return '<td' + (x && x.falta < 0.005 ? ' class="verde-pos"' : '') + '>' + (x ? n0(x.m) : '—') + '</td>'; }).join('') + (conYo ? '<td>' + n0(it.mio) + '</td>' : '') + '</tr>';
      }).join('') +
      '<tr class="tot"><td>Total</td><td>' + n0(c.total) + '</td>' + c.personas.map(function (p) { return '<td>' + n0(p.total) + '</td>'; }).join('') + (conYo ? '<td>' + n0(c.mio) + '</td>' : '') + '</tr>' +
      (c.personas.some(function (p) { return p.abonado > 0.004; }) ? '<tr><td class="suave">Abonado</td><td></td>' + c.personas.map(function (p) { return '<td class="suave">' + (p.abonado > 0.004 ? n0(p.abonado) : '—') + '</td>'; }).join('') + (conYo ? '<td></td>' : '') + '</tr>' : '') +
      '<tr><td><b>Falta</b></td><td></td>' + c.personas.map(function (p) { return '<td class="' + (p.falta > 0.004 ? 'naranja' : 'verde-pos') + '"><b>' + (p.falta > 0.004 ? n0(p.falta) : '✓') + '</b></td>'; }).join('') + (conYo ? '<td></td>' : '') + '</tr></table></div>' +
      '<div class="suave chico">Tocá una fila para ver la compra completa. Los abonos se aplican de la compra más vieja a la más nueva.</div>' +
      '<div class="acciones"><button class="btn" onclick="App.formCobrarCuenta(\'' + q(k) + '\')">📲 Cobrar ' + mesNom(c.mes) + '</button><button class="btn sec" onclick="App.formImagenCuenta(\'' + q(k) + '\')">📷 Imagen del desglose</button><button class="btn sec" onclick="App.formSumarCuenta(\'' + q(k) + '\')">＋ Sumar otro cargo a esta cuenta</button></div>' +
      '<div class="suave chico fuerte" style="margin-top:12px">POR PERSONA</div><div class="caja">' + c.personas.map(function (p) {
        var kp = q(p.n);
        return '<div class="fila-dv"><span><b>' + esc(p.n) + '</b> <span class="suave chico">' + (p.falta > 0.004 ? 'falta ' + txt(p.falta, mon) : 'Cobrado ✓') + '</span></span>' + (p.falta > 0.004 ? '<span class="chips" style="margin:0"><button class="chip" onclick="App.formAbonoPersona(\'' + kp + '\',0,\'' + q(k) + '\')">＋ Abono</button><button class="chip" onclick="App.formAbonoPersona(\'' + kp + '\',1,\'' + q(k) + '\')">✓ Cobrado</button></span>' : '') + '</div>';
      }).join('') + '</div><div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>';
    abrir(h);
  }
  /** Texto de WhatsApp para una persona con el detalle de la cuenta del mes */
  function textoCuenta(c, nombre) {
    var k = nombre.toLowerCase(), mon = c.moneda, p = c.personas.filter(function (x) { return x.n.toLowerCase() === k; })[0]; if (!p) return '';
    var lin = c.movs.map(function (it) {
      var x = it.partes.filter(function (z) { return z.n.toLowerCase() === k; })[0]; if (!x) return '';
      return '• ' + fechaCorta(it.fecha).replace(/ \d{4}$/, '') + ' · ' + filaNombre(it.mov) + ' · ' + txt(it.monto, mon) + (sonIguales(it) ? ' ÷ ' + entreCuantos(it) : '') + ' → ' + txt(x.m, mon);
    }).filter(String);
    return 'Hola ' + p.n + ' 👋 te paso la cuenta de ' + c.g + ' · ' + mesTexto(c.mes) + ':\n\n' + lin.join('\n') + '\n\nTotal: ' + txt(p.total, mon) +
      (p.abonado > 0.004 ? '\nYa me pasaste ' + txt(p.abonado, mon) + ' · faltan ' + txt(p.falta, mon) : '') + ' 🙏';
  }
  var CC = null;
  function formCobrarCuenta(k, nombre) {
    var c = cuentaPorClave(k); if (!c) return;
    var pend = c.personas.filter(function (p) { return p.falta > 0.004; }), lista = pend.length ? pend : c.personas;
    CC = { k: k, n: nombre || lista[0].n };
    var t = textoCuenta(c, CC.n);
    abrir('<h2>📲 Cobrar ' + mesNom(c.mes) + '</h2><div class="chips">' + lista.map(function (p) { return '<button class="chip' + (p.n === CC.n ? ' on' : '') + '" onclick="App.formCobrarCuenta(\'' + q(k) + '\',\'' + q(p.n) + '\')">' + esc(p.n) + ' · ' + txt(p.falta > 0.004 ? p.falta : p.total, c.moneda) + '</button>'; }).join('') + '</div>' +
      '<div class="wa-prev">' + esc(t).replace(/\n/g, '<br>') + '</div>' +
      '<div class="acciones"><button class="btn" onclick="App.waCuenta()">Abrir WhatsApp</button><button class="btn sec" onclick="App.copiarCuenta()">📋 Copiar</button><button class="btn sec" onclick="App.formImagenCuenta(\'' + q(k) + '\',\'' + q(CC.n) + '\')">📷 Mandar como imagen</button><button class="btn sec" onclick="App.formCuentaG(\'' + q(k) + '\')">Volver</button></div>');
  }
  function waCuenta() { var c = CC && cuentaPorClave(CC.k); if (!c) return; window.open('https://wa.me/?text=' + encodeURIComponent(textoCuenta(c, CC.n)), '_blank'); }
  function copiarCuenta() { var c = CC && cuentaPorClave(CC.k); if (!c) return; try { navigator.clipboard.writeText(textoCuenta(c, CC.n)).then(function () { toast('📋 Mensaje copiado'); }, function () { toast('No se pudo copiar.'); }); } catch (e) { toast('No se pudo copiar.'); } }
  // ---- 📷 Imagen del desglose (canvas → PNG para compartir)
  var IMG = null;
  function dibujarCuenta(c, nombre, op) {
    var S = 2, W = 760, pad = 34, mon = c.moneda, conYo = op.yo && c.mio > 0.004, yo = miNombre();
    var n0 = function (v) { return C.dinero(v, mon); };
    var cols, filas = [], tot, extra = [], titulo, sub;
    if (nombre) {
      var k = nombre.toLowerCase(), p = c.personas.filter(function (x) { return x.n.toLowerCase() === k; })[0];
      titulo = 'Hola ' + p.n + ' 👋'; sub = c.suelta ? 'Lo pendiente al ' + fechaCorta(new Date().toISOString()) : '👥 ' + c.g + ' · ' + mesTexto(c.mes);
      cols = ['Fecha · compra', 'Original', 'Entre', 'Te toca'];
      c.movs.forEach(function (it) { var x = it.partes.filter(function (z) { return z.n.toLowerCase() === k; })[0]; if (x) filas.push([fechaCorta(it.fecha).replace(/ \d{4}$/, '') + ' · ' + filaNombre(it.mov), n0(it.monto), sonIguales(it) ? String(entreCuantos(it)) : '—', n0(x.m)]); });
      var orig = 0; c.movs.forEach(function (it) { if (it.partes.some(function (z) { return z.n.toLowerCase() === k; })) orig += it.monto; });
      tot = ['Total', n0(orig), '', n0(p.total)];
      if (op.ab && p.abonado > 0.004) { extra.push(['Ya me pasaste', '', '', '−' + n0(p.abonado)]); extra.push(['Falta', '', '', n0(p.falta), 'f']); }
      var con = c.personas.map(function (x) { return x.n; }).concat(c.mio > 0.004 ? [yo] : []);
      op.nota = c.suelta ? '' : 'Con: ' + con.join(', ');
    } else {
      titulo = '👥 ' + c.g; sub = mesTexto(c.mes).replace(/^./, function (x) { return x.toUpperCase(); }) + ' · ' + c.movs.length + ' compra' + (c.movs.length === 1 ? '' : 's') + ' · por fecha de compra';
      cols = ['Fecha · compra', 'Original'].concat(c.personas.map(function (p) { return p.n; })).concat(conYo ? [yo] : []);
      c.movs.forEach(function (it) {
        var por = {}; it.partes.forEach(function (x) { por[x.n.toLowerCase()] = x; });
        filas.push([fechaCorta(it.fecha).replace(/ \d{4}$/, '') + ' · ' + filaNombre(it.mov), n0(it.monto)].concat(c.personas.map(function (p) { var x = por[p.n.toLowerCase()]; return x ? n0(x.m) : '—'; })).concat(conYo ? [n0(it.mio)] : []));
      });
      tot = ['Total', n0(c.total)].concat(c.personas.map(function (p) { return n0(p.total); })).concat(conYo ? [n0(c.mio)] : []);
      if (op.ab) {
        if (c.personas.some(function (p) { return p.abonado > 0.004; })) extra.push(['Abonado', ''].concat(c.personas.map(function (p) { return p.abonado > 0.004 ? n0(p.abonado) : '—'; })).concat(conYo ? [''] : []));
        extra.push(['Falta', ''].concat(c.personas.map(function (p) { return p.falta > 0.004 ? n0(p.falta) : '✓'; })).concat(conYo ? [''] : []).concat(['f']));
      }
      op.nota = c.movs.every(sonIguales) ? 'Cada compra dividida en partes iguales.' : '';
    }
    var cv = document.createElement('canvas'), x = cv.getContext('2d'), F = '-apple-system,Roboto,"Segoe UI",Helvetica,Arial,sans-serif';
    x.font = '15px ' + F;
    var anchos = cols.map(function (t, i) { var w = x.measureText(t).width; filas.concat([tot]).concat(extra).forEach(function (r) { x.font = (i ? 'bold ' : '') + '16px ' + F; w = Math.max(w, x.measureText(r[i] || '').width); }); return w + 18; });
    var tabla = anchos.reduce(function (s, w) { return s + w; }, 0); W = Math.max(W, Math.ceil(tabla + pad * 2));
    if (tabla < W - pad * 2) anchos[0] += (W - pad * 2 - tabla);
    var fh = 38, H = pad + 80 + fh * (1 + filas.length + 1 + extra.length) + (op.nota ? 30 : 0) + 46;
    cv.width = W * S; cv.height = H * S; x.scale(S, S);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#0F6B54'; x.fillRect(0, 0, W, 8);
    var y = pad + 28; x.fillStyle = '#13221B'; x.font = 'bold 28px ' + F; x.textBaseline = 'alphabetic'; x.fillText(titulo, pad, y);
    y += 28; x.font = '16px ' + F; x.fillStyle = '#56645C'; x.fillText(sub, pad, y); y += 24;
    var fila = function (r, estilo) {
      var cx = pad;
      if (estilo === 'tot') { x.fillStyle = '#E3EFEA'; x.fillRect(pad, y, W - pad * 2, fh); }
      r.slice(0, cols.length).forEach(function (t, i) {
        x.font = (estilo === 'cab' ? '600 13px ' : (estilo === 'tot' || estilo === 'f' || (i && estilo !== 'ab') ? 'bold 16px ' : '16px ')) + F;
        x.fillStyle = estilo === 'cab' || estilo === 'ab' ? '#56645C' : (estilo === 'f' && i && t !== '✓' && t) ? '#C2571A' : (t === '✓' ? '#0F6B54' : '#13221B');
        var tt = String(t || ''); if (i === 0) { while (x.measureText(tt).width > anchos[0] - 12 && tt.length > 4) tt = tt.slice(0, -2) + '…'; x.fillText(tt, cx + 6, y + 25); }
        else x.fillText(tt, cx + anchos[i] - 6 - x.measureText(tt).width, y + 25);
        cx += anchos[i];
      });
      y += fh; x.fillStyle = '#E6EBE8'; x.fillRect(pad, y - 1, W - pad * 2, 1);
    };
    fila(cols, 'cab'); filas.forEach(function (r) { fila(r); }); fila(tot, 'tot');
    extra.forEach(function (r) { fila(r, r[r.length - 1] === 'f' ? 'f' : 'ab'); });
    if (op.nota) { y += 24; x.font = '14px ' + F; x.fillStyle = '#56645C'; x.fillText(op.nota, pad, y); }
    x.font = '12px ' + F; x.fillStyle = '#8A968F'; var pie = 'Mis Finanzas · ' + fechaCorta(new Date().toISOString()); x.fillText(pie, W - pad - x.measureText(pie).width, H - 16);
    return cv;
  }
  function formImagenCuenta(k, nombre) {
    var c = cuentaPorClave(k); if (!c) return;
    IMG = { k: k, quien: nombre || 'todos', yo: true, ab: true };
    imgPintar();
  }
  function imgPintar() {
    var c = cuentaPorClave(IMG.k); if (!c) return;
    var chip = function (v, t) { return '<button class="chip' + (IMG.quien === v ? ' on' : '') + '" onclick="App.imgQuien(\'' + q(v) + '\')">' + t + '</button>'; };
    var cv = dibujarCuenta(c, IMG.quien === 'todos' || IMG.quien === 'cada' ? (IMG.quien === 'cada' ? c.personas[0].n : null) : IMG.quien, { yo: IMG.yo, ab: IMG.ab });
    var otraMon = c.suelta ? ['CRC', 'USD'].filter(function (mo) { return mo !== c.moneda && cuentaSuelta('suelta|' + c.personas[0].n + '|' + mo); })[0] : null;
    abrir('<h2>📷 Imagen ' + (c.suelta ? 'de lo que te debe ' + esc(c.personas[0].n) : 'del desglose') + '</h2>' +
      (c.suelta ? (otraMon ? '<div class="chips"><button class="chip on">' + (c.moneda === 'USD' ? 'Dólares' : 'Colones') + '</button><button class="chip" onclick="App.formImagenCuenta(\'' + q('suelta|' + c.personas[0].n + '|' + otraMon) + '\',\'' + q(c.personas[0].n) + '\')">' + (otraMon === 'USD' ? 'Dólares' : 'Colones') + '</button></div>' : '') :
      '<div class="suave chico fuerte">¿QUÉ IMAGEN?</div><div class="chips">' + chip('todos', '👥 Todos juntos') + c.personas.map(function (p) { return chip(p.n, esc(p.n)); }).join('') + (c.personas.length > 1 ? chip('cada', 'Una por persona') : '') + '</div>') +
      (IMG.quien === 'cada' ? '<div class="suave chico">Arma ' + c.personas.length + ' imágenes (una para cada persona) y las comparte juntas. Vista previa: la primera.</div>' : '') +
      (c.suelta ? '' : '<label class="campo compacto"><span>Tu nombre (en la imagen)</span><input id="img-yo" value="' + esc(miNombre()) + '" onchange="App.imgYo(this.value)"></label>') +
      '<div class="chips">' + (c.suelta ? '' : '<button class="chip' + (IMG.yo ? ' on' : '') + '" onclick="App.imgOp(\'yo\')">' + (IMG.yo ? '✓ ' : '') + 'Mi parte</button>') + '<button class="chip' + (IMG.ab ? ' on' : '') + '" onclick="App.imgOp(\'ab\')">' + (IMG.ab ? '✓ ' : '') + 'Abonos y lo que falta</button></div>' +
      '<div class="caja" style="padding:6px"><img id="img-prev" src="' + cv.toDataURL('image/png') + '" style="width:100%;border-radius:8px;display:block"></div>' +
      '<div class="acciones"><button class="btn" onclick="App.imgCompartir()">📲 Compartir (WhatsApp…)</button><button class="btn sec" onclick="App.imgCompartir(1)">💾 Guardar en el teléfono</button><button class="btn sec" onclick="' + (c.suelta ? 'App.cerrar()' : 'App.formCuentaG(\'' + q(IMG.k) + '\')') + '">' + (c.suelta ? 'Cerrar' : 'Volver') + '</button></div>');
  }
  function imgQuien(v) { IMG.quien = v; imgPintar(); }
  function imgYo(v) { v = String(v || '').trim().slice(0, 30); if (!v) return; guardar('mf-mi-nombre', v); guardarPrefs({ miNombre: v }, 'Tu nombre'); imgPintar(); toast('Listo: en las imágenes sale «' + v + '»'); }
  function imgOp(o) { IMG[o] = !IMG[o]; imgPintar(); }
  function imgCompartir(guardarSolo) {
    var c = cuentaPorClave(IMG.k); if (!c) return;
    var quienes = IMG.quien === 'cada' ? c.personas.map(function (p) { return p.n; }) : [IMG.quien === 'todos' ? null : IMG.quien];
    var nom = function (n) { return ((c.suelta ? 'Pendiente ' + c.personas[0].n + ' ' + C.isoDia(new Date()) : 'Cuenta ' + c.g + ' ' + c.mes + (n ? ' ' + n : ''))).replace(/[^\wÁÉÍÓÚÑáéíóúñü .-]/g, '').replace(/\s+/g, '_') + '.png'; };
    Promise.all(quienes.map(function (n) {
      return new Promise(function (res) { dibujarCuenta(c, n, { yo: IMG.yo, ab: IMG.ab }).toBlob(function (b) { res({ b: b, nombre: nom(n) }); }, 'image/png'); });
    })).then(function (l) {
      var files = []; try { files = l.map(function (z) { return new File([z.b], z.nombre, { type: 'image/png' }); }); } catch (e) { files = []; }
      if (!guardarSolo && files.length && navigator.canShare && navigator.canShare({ files: files })) {
        return navigator.share({ files: files, title: c.suelta ? 'Pendiente de ' + c.personas[0].n : c.g + ' · ' + mesTexto(c.mes) }).catch(function (e) { if (e && e.name !== 'AbortError') l.forEach(function (z) { descargar(z.b, z.nombre, 'image/png'); }); });
      }
      l.forEach(function (z) { descargar(z.b, z.nombre, 'image/png'); });
    });
  }
  // ---- ➗ Dividir varios gastos con un grupo (desde Movimientos seleccionados o «＋ Sumar otro cargo»)
  var DG = null;
  function dividirConGrupo(movs, grp, nombreT) {
    var n = 0;
    movs.forEach(function (m) {
      var pers = (grp.p || []).slice(), yo = grp.yo !== false, pt = C.partesIguales(m.monto, pers.length + (yo ? 1 : 0)), k0 = yo ? 1 : 0;
      var dv = pers.map(function (nm, i) { return { n: nm, m: pt[k0 + i] }; });
      encolar('marcarMovimiento', [m.fila, 'División', C.divJson(dv, { g: grp.n, t: nombreT || C.divInfo(m).t || '' }), { monto: m.monto }], 'Dividir ' + (m.comercio || 'gasto') + ' con ' + grp.n);
      if (m.para && !m.cobro) encolar('marcarMovimiento', [m.fila, 'Para otra persona', '', { monto: m.monto }], 'Quitar «Para otra persona» de ' + (m.comercio || 'gasto'));
      n++;
    });
    return n;
  }
  function divisibles(lista) {
    var ok = [], salt = 0;
    lista.forEach(function (m) { if (!m || m.tipo !== 'Gasto' || m.fila < 0 || C.esFamilia(m)) { salt++; return; } if (C.division(m).some(function (x) { return C.abonadoDe(x) > 0.004; })) { salt++; return; } ok.push(m); });
    return { ok: ok, salt: salt };
  }
  function formDivSel() {
    var lista = Object.keys(selMov || {}).map(function (f) { return movPorFila(Number(f)); }), dd = divisibles(lista);
    if (!dd.ok.length) return toast('Elegí gastos (compras) para dividir.');
    DG = { filas: dd.ok.map(function (m) { return m.fila; }), salt: dd.salt, g: '', desde: 'sel' };
    dgPintar();
  }
  function dgPintar() {
    var grupos = PREFS().divGrupos || [], movs = DG.filas.map(movPorFila).filter(Boolean), tot = {};
    movs.forEach(function (m) { var mo = m.moneda === 'USD' ? 'USD' : 'CRC'; tot[mo] = (tot[mo] || 0) + m.monto; });
    var g = grupoPorNombre(DG.g), n = g ? g.p.length + (g.yo !== false ? 1 : 0) : 0;
    var h = '<h2>➗ Dividir ' + movs.length + ' gasto' + (movs.length === 1 ? '' : 's') + ' con un grupo</h2><div class="suave">' + Object.keys(tot).map(function (mo) { return txt(tot[mo], mo); }).join(' + ') + (DG.salt ? ' · ' + DG.salt + ' no se tocan (no son gastos o ya tienen abonos)' : '') + '</div>';
    if (!grupos.length) h += '<div class="cobro-sug" style="margin-top:10px"><b>Todavía no tenés grupos guardados</b><span>Dividí un cargo, elegí a las personas y tocá «Guardar este grupo como…». Después aparece aquí.</span></div>';
    else h += '<div class="suave chico fuerte" style="margin-top:10px">¿CON QUÉ GRUPO?</div><div class="chips">' + grupos.map(function (x) { var on = DG.g && x.n.toLowerCase() === DG.g.toLowerCase(); return '<button class="chip' + (on ? ' on' : '') + '" onclick="App.dgGrupo(\'' + q(x.n) + '\')">👥 ' + esc(x.n) + (on ? ' ✓' : '') + '</button>'; }).join('') + '</div>';
    if (g) h += '<div class="caja"><div class="fila-dv"><span>Cada gasto entre ' + n + ' (partes iguales)</span><span class="verde-pos">✓</span></div><div class="suave chico">' + esc(g.p.join(', ')) + (g.yo !== false ? ' y vos' : '') + '. Cada uno queda dividido por aparte (su fecha y su monto) y se suma a la cuenta «' + esc(g.n) + '» del mes de la compra.</div></div>' +
      movs.map(function (m) { var pt = C.partesIguales(m.monto, n); return '<div class="fila-dv"><span>' + fechaCorta(m.fecha).replace(/ \d{4}$/, '') + ' · ' + esc(nombreBonito(m.comercio) || 'Gasto') + (C.division(m).length ? ' <span class="suave chico">(se reemplaza la división)</span>' : '') + '</span><span>' + txt(m.monto, m.moneda) + ' → <b>' + txt(pt[pt.length - 1], m.moneda) + '</b></span></div>'; }).join('');
    h += '<div class="acciones"><button class="btn" onclick="App.dgGuardar()"' + (g ? '' : ' disabled') + '>Dividir ' + (movs.length === 1 ? 'el gasto' : 'los ' + movs.length) + '</button><button class="btn sec" onclick="' + (DG.desde === 'sel' ? 'App.cerrar()' : 'App.formCuentaG(\'' + q(DG.desde) + '\')') + '">Cancelar</button></div>';
    abrir(h);
  }
  function dgGrupo(n) { DG.g = DG.g && DG.g.toLowerCase() === n.toLowerCase() ? '' : n; dgPintar(); }
  function dgGuardar() {
    var g = grupoPorNombre(DG.g); if (!g) return toast('Elegí un grupo.');
    var movs = DG.filas.map(movPorFila).filter(Boolean), n = dividirConGrupo(movs, g);
    if (DG.desde === 'sel') selMov = null;
    hecho('➗ ' + n + ' gasto' + (n === 1 ? '' : 's') + ' dividido' + (n === 1 ? '' : 's') + ' con «' + g.n + '». Ya están en Me deben.');
  }
  // «＋ Sumar otro cargo a esta cuenta»: gastos del mismo mes y moneda que todavía no están divididos
  function formSumarCuenta(k) {
    var c = cuentaPorClave(k); if (!c) return;
    var ya = {}; c.movs.forEach(function (it) { ya[it.fila] = 1; });
    var l = D.movimientos.filter(function (m) { return m.tipo === 'Gasto' && m.fila > 0 && !ya[m.fila] && !C.esFamilia(m) && C.mesIso(m.fecha) === c.mes && (m.moneda === 'USD' ? 'USD' : 'CRC') === c.moneda && !C.division(m).length && !(m.para && !m.cobro); })
      .sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); }).slice(0, 60);
    DG = DG && DG.desde === k ? DG : { filas: [], salt: 0, g: c.g, desde: k, marcados: {} };
    var g = grupoPorNombre(c.g);
    var h = '<h2>＋ Sumar a «' + esc(c.g) + '» · ' + mesNom(c.mes) + '</h2><div class="suave">Gastos de ' + mesTexto(c.mes) + ' que todavía no están divididos. Marcá los que van en esta cuenta.</div>';
    if (!g) h += '<div class="cobro-sug"><b>El grupo «' + esc(c.g) + '» no está guardado</b><span>Se usan las personas de esta cuenta' + (c.mio > 0.004 ? ' y vos' : '') + '.</span></div>';
    h += '<div class="caja sinpad">' + (l.length ? l.map(function (m) { var on = DG.marcados[m.fila]; return '<button class="item" onclick="App.smMarcar(' + m.fila + ',\'' + q(k) + '\')"><span class="ico-cat">' + (on ? '☑' : '☐') + '</span><span class="cuerpo"><span class="nombre" style="display:block">' + esc(nombreBonito(m.comercio) || 'Gasto') + '</span><span class="det" style="display:block">' + fechaCorta(m.fecha) + (m.cuenta ? ' · ' + esc(etiquetaCuenta(m.cuenta)) : '') + '</span></span><span class="monto"><b>' + din(m.monto, m.moneda) + '</b></span></button>'; }).join('') : '<div class="suave" style="padding:14px">No hay más gastos de ese mes sin dividir.</div>') + '</div>' +
      '<div class="acciones"><button class="btn" onclick="App.smGuardar(\'' + q(k) + '\')"' + (Object.keys(DG.marcados).length ? '' : ' disabled') + '>Sumar ' + Object.keys(DG.marcados).length + ' a la cuenta</button><button class="btn sec" onclick="App.formCuentaG(\'' + q(k) + '\')">Volver</button></div>';
    abrir(h);
  }
  function smMarcar(f, k) { if (DG.marcados[f]) delete DG.marcados[f]; else DG.marcados[f] = 1; formSumarCuenta(k); }
  function smGuardar(k) {
    var c = cuentaPorClave(k); if (!c) return;
    var g = grupoPorNombre(c.g) || { n: c.g, p: c.personas.map(function (p) { return p.n; }), yo: c.mio > 0.004 };
    var movs = Object.keys(DG.marcados).map(function (f) { return movPorFila(Number(f)); }).filter(Boolean), n = dividirConGrupo(movs, g);
    DG = null; cerrar(); if (D) pintar(); toast('➗ ' + n + ' sumado' + (n === 1 ? '' : 's') + ' a «' + c.g + '»'); setTimeout(function () { formCuentaG(k); }, 150);
  }
  // ---- La pantalla «Me deben»
  function nombreMon(it) { return it.moneda === 'USD' ? 'USD' : 'CRC'; }
  function textoCobro(p) {
    var its = p.movs, tot = {}; its.forEach(function (it) { tot[nombreMon(it)] = (tot[nombreMon(it)] || 0) + it.monto; });
    var totTxt = Object.keys(tot).map(function (k) { return txt(tot[k], k); }).join(' + ');
    if (its.length === 1) return 'Hola ' + p.nombre + ' 👋 te toca ' + txt(its[0].monto, its[0].moneda) + ' de ' + tituloDeuda(its[0]) + ' del ' + fechaCorta(its[0].fecha).replace(/ \d{4}$/, '') + '.';
    return 'Hola ' + p.nombre + ' 👋 te recuerdo lo pendiente:\n' + its.map(function (it) { return '• ' + tituloDeuda(it) + ' (' + fechaCorta(it.fecha).replace(/ \d{4}$/, '') + '): ' + txt(it.monto, it.moneda); }).join('\n') + '\nTotal: ' + totTxt;
  }
  function textoCobroTodos() {
    var md = C.meDeben(D);
    return 'Pendientes por cobrar 🤝\n' + md.personas.map(function (p) { return '• ' + p.nombre + ': ' + [p.CRC ? txt(p.CRC, 'CRC') : '', p.USD ? txt(p.USD, 'USD') : ''].filter(String).join(' + '); }).join('\n');
  }
  function personaPorClave(k, soloSueltas) {
    var p = C.meDeben(D).personas.filter(function (p) { return p.nombre.toLowerCase() === String(k).toLowerCase(); })[0]; if (!p || !soloSueltas) return p;
    var mv = p.movs.filter(function (it) { return !it.grupo; }); if (!mv.length) return p;
    var o = { nombre: p.nombre, CRC: 0, USD: 0, movs: mv }; mv.forEach(function (it) { o[nombreMon(it)] += it.monto; }); return o;
  }
  function waCobro(k) { var p = personaPorClave(k, true); if (!p) return; window.open('https://wa.me/?text=' + encodeURIComponent(textoCobro(p)), '_blank'); }
  function waCobroTodos() { window.open('https://wa.me/?text=' + encodeURIComponent(textoCobroTodos()), '_blank'); }
  function copiarCobro(k) { var t = k ? (personaPorClave(k, true) ? textoCobro(personaPorClave(k, true)) : '') : textoCobroTodos(); if (!t) return; try { navigator.clipboard.writeText(t).then(function () { toast('📋 Mensaje copiado'); }, function () { toast('No se pudo copiar.'); }); } catch (e) { toast('No se pudo copiar.'); } }
  function pMeDeben() {
    var md = C.meDeben(D), cg = C.cuentasGrupo(D), abiertas = cg.filter(function (c) { return c.abierta; });
    var h = cabSimple('Me deben', 'Compras para otras personas');
    if (!md.lista.length) {
      h += '<div class="vacio-lindo"><div class="dibujo">🤝</div><b>Nadie te debe nada</b><span>Cuando dividas un cargo o lo asignes como <b>Para otra persona</b>, aparece aquí hasta que te paguen.</span></div>';
      h += htmlCobradas(md, cg);
      $('p-medeben').innerHTML = h; return;
    }
    var sueltas = md.lista.filter(function (it) { return !it.grupo; }), pers = {};
    sueltas.forEach(function (it) { var k = it.nombre.toLowerCase(); pers[k] = pers[k] || { nombre: it.nombre, CRC: 0, USD: 0, movs: [] }; pers[k][nombreMon(it)] += it.monto; pers[k].movs.push(it); });
    h += '<div class="caja" style="gap:4px"><div class="suave chico">Te deben en total</div><div class="fuerte" style="font-size:26px">' + [md.total.CRC ? din(md.total.CRC, 'CRC') : '', md.total.USD ? din(md.total.USD, 'USD') : ''].filter(String).join(' + ') + '</div>' +
      '<div class="suave chico">' + md.personas.length + ' persona' + (md.personas.length === 1 ? '' : 's') + (abiertas.length ? ' · ' + abiertas.length + ' cuenta' + (abiertas.length === 1 ? '' : 's') + ' de grupo' : '') + (sueltas.length ? ' · ' + sueltas.length + ' deuda' + (sueltas.length === 1 ? '' : 's') + ' suelta' + (sueltas.length === 1 ? '' : 's') : '') + '</div></div>';
    sugerenciasCobro().slice(0, 3).forEach(function (s) {
      h += '<div class="cobro-sug"><b>Llegó ' + din(s.ingreso.monto, s.ingreso.moneda) + ' · ' + esc(nombreBonito(s.ingreso.comercio) || 'Ingreso') + '</b><span>' + (s.abono ? '¿Es un abono de ' : '¿Es el pago de ') + esc(s.persona) + ' (' + textoDeudas(s) + ')?</span>' +
        '<div class="chips"><button class="chip on" onclick="App.cobrar(' + s.ingreso.fila + ',\'' + q(s.persona) + '\')">Sí, ya me pagó</button><button class="chip" onclick="App.noCobro(' + s.ingreso.fila + ',\'' + q(s.persona) + '\')">No</button></div></div>';
    });
    if (abiertas.length) h += '<div class="seccion">Cuentas de grupo</div>' + abiertas.map(htmlCuentaCard).join('');
    var lp = Object.keys(pers).map(function (k) { return pers[k]; });
    if (lp.length) h += abiertas.length ? '<div class="seccion">Sueltas</div>' : '';
    lp.forEach(function (p) {
      var k = q(p.nombre);
      h += '<div class="seccion">' + esc(p.nombre) + ' · ' + [p.CRC ? txt(p.CRC, 'CRC') : '', p.USD ? txt(p.USD, 'USD') : ''].filter(String).join(' + ') + '</div><div class="caja sinpad">' + p.movs.map(function (it) {
        var parc = it.abonado > 0.004 && it.idx >= 0, tit = tituloDeuda(it), banco = nombreBonito(it.comercio) || '';
        return '<button class="item" onclick="App.formDeuda(' + it.fila + ',' + it.idx + ')"><span class="ico-cat" style="background:color-mix(in srgb, #5B8DEF 18%, transparent)">🤝</span><span class="cuerpo"><span class="nombre" style="display:block">' + esc(tit) + '</span>' +
          '<span class="det" style="display:block">' + (it.titulo && banco && banco !== tit ? esc(banco) + ' · ' : '') + fechaCorta(it.fecha) + (parc ? ' · abonó ' + txt(it.abonado, it.moneda) + ' de ' + txt(it.total, it.moneda) : '') + (it.nota && !parc ? ' · ' + esc(it.nota) : '') + (it.cuenta ? ' · ' + esc(etiquetaCuenta(it.cuenta)) : '') + '</span>' +
          (parc ? '<span class="barra-md"><i style="width:' + Math.min(100, Math.round(it.abonado / it.total * 100)) + '%"></i></span>' : '') + '</span><span class="monto"><b>' + din(it.monto, it.moneda) + '</b><span class="origen">' + (parc ? 'falta' : 'pendiente') + '</span></span></button>';
      }).join('') + '</div><div class="chips" style="margin:4px 0 10px"><button class="chip on" onclick="App.waCobro(\'' + k + '\')">📲 WhatsApp</button><button class="chip" onclick="App.formImagenSuelta(\'' + k + '\')">📷 Imagen</button><button class="chip" onclick="App.formAbonoPersona(\'' + k + '\',0,\'\')">＋ Abono</button><button class="chip" onclick="App.formAbonoPersona(\'' + k + '\',1,\'\')">✓ Cobrado</button></div>';
    });
    if (md.personas.length > 1) h += '<div class="chips" style="margin:0 0 6px"><button class="chip" onclick="App.waCobroTodos()">📲 Mensaje para todos los que me deben</button><button class="chip" onclick="App.copiarCobro()">📋 Copiar</button></div>';
    h += htmlCobradas(md, cg);
    h += '<div class="suave chico" style="text-align:center">Estas compras suman a la deuda de la tarjeta, pero tu gasto es solo tu parte. Cuando te paguen, el ingreso tampoco cuenta como tuyo.</div>';
    $('p-medeben').innerHTML = h;
  }
  function htmlCobradas(md, cg) {
    var lim = Date.now() - 90 * 86400000, l = md.cobradas.filter(function (it) { return !it.grupo && it.fecha && new Date(it.fecha).getTime() >= lim; }).slice(0, 8);
    var hoyMes = C.mesIso(new Date()), cer = (cg || []).filter(function (c) { return !c.abierta && c.mes >= C.mesIso(new Date(Date.now() - 100 * 86400000)) && c.mes <= hoyMes; }).slice(0, 6);
    if (!l.length && !cer.length) return '';
    return '<div class="seccion">Cobradas hace poco</div>' + cer.map(htmlCuentaCard).join('') + (l.length ? '<div class="caja sinpad">' + l.map(function (it) {
      return '<button class="item" onclick="App.formDeuda(' + it.fila + ',' + it.idx + ')"><span class="ico-cat" style="background:color-mix(in srgb, #3DD68C 18%, transparent)">✓</span><span class="cuerpo"><span class="nombre" style="display:block">' + esc(it.nombre) + ' · ' + esc(tituloDeuda(it)) + '</span>' +
        '<span class="det" style="display:block">' + fechaCorta(it.fecha) + '</span></span><span class="monto"><b>' + din(it.total, it.moneda) + '</b><span class="origen verde-pos">Cobrado ✓</span></span></button>';
    }).join('') + '</div>' : '');
  }
  /** La compra completa: monto original, cómo se dividió y cómo va cada quien. idx = persona enfocada (-1 «para otra persona» viejo, -2 ninguna) */
  function formDeuda(fila, idx) {
    var m = movPorFila(fila); if (!m) return;
    idx = idx === undefined ? -1 : idx;
    var dv = C.division(m), inf = C.divInfo(m), x = idx >= 0 ? dv[idx] : null, legacy = idx === -1 && m.para, quien = x ? x.n : legacy ? m.para : '';
    var hh = hora(m.fecha), kc = cuentaDeMov(m);
    var h = '<div class="suave chico">' + (m.categoria ? esc(m.categoria) + ' · ' : '') + (m.cuenta ? esc(etiquetaCuenta(m.cuenta)) : '') + '</div><h2>' + esc(tituloMov(m)) + '</h2>' +
      '<div style="font-size:26px;font-weight:800">' + din(m.monto, m.moneda) + '</div><div class="suave">' + (C.nombreCobro(m) ? esc(nombreBonito(m.comercio) || '') + ' · ' : '') + DIAS[new Date(m.fecha).getDay()] + ' ' + fechaCorta(m.fecha) + (hh ? ' · ' + hh : '') + (m.origen === 'Correo' ? ' · llegó por correo' : '') + '</div>';
    if (dv.length) {
      var n = dv.length + (C.miParte(m) > 0.004 ? 1 : 0), ig = dv.every(function (z) { return Math.abs(z.m - m.monto / n) < 0.02; });
      h += '<div class="suave chico fuerte" style="margin-top:10px">DIVISIÓN · ' + (ig ? 'partes iguales entre ' + n : 'montos distintos') + '</div><div class="caja" style="gap:2px">' +
        (C.miParte(m) > 0.004 ? '<div class="fila-dv"><span>Yo <span class="tag-dv">tu gasto</span></span><b>' + txt(C.miParte(m), m.moneda) + '</b></div>' : '') +
        dv.map(function (z, i) {
          var ab = C.abonadoDe(z), re = C.restoDe(z), est = re < 0.005 ? '<span class="tag-dv">✓ cobrado</span>' : ab > 0.004 ? '<span class="tag-dv tag-ab">abonó ' + txt(ab, m.moneda) + '</span>' : '<span class="tag-dv tag-ab">pendiente</span>';
          return '<div class="fila-dv"' + (i === idx ? ' style="font-weight:700"' : '') + '><span>' + esc(z.n) + '</span><span><b>' + txt(z.m, m.moneda) + '</b> ' + est + '</span></div>';
        }).join('') + '<div class="fila-dv"><span class="suave">Suma</span><span class="verde-pos fuerte">' + txt(m.monto, m.moneda) + ' ✓</span></div></div>';
    } else if (legacy) h += '<div class="suave" style="margin-top:6px">Todo es de <b>' + esc(quien) + '</b> (Para otra persona)' + (m.nota ? ' · ' + esc(m.nota) : '') + '</div>';
    if (inf.g) h += '<button class="item" onclick="App.formCuentaG(\'' + q(kc) + '\')" style="margin-top:6px"><span class="ico-cat">👥</span><span class="cuerpo"><span class="nombre" style="display:block">Cuenta ' + esc(inf.g) + ' · ' + mesNom(C.mesIso(m.fecha)) + '</span><span class="det" style="display:block">Ver todas las compras del mes</span></span><span class="monto">›</span></button>';
    if (x && x.ab.length) h += '<div class="suave chico fuerte" style="margin-top:10px">ABONOS DE ' + esc(x.n).toUpperCase() + '</div><div class="caja" style="gap:2px">' + x.ab.map(function (b) { return '<div class="fila-ab"><span>' + esc(b.f ? fechaCorta(b.f + 'T12:00:00') : '—') + (b.i ? ' · por SINPE' : ' · a mano') + '</span><b>' + txt(b.m, m.moneda) + '</b></div>'; }).join('') + '</div>';
    h += '<div class="acciones">';
    if (x && C.restoDe(x) > 0.004) h += '<button class="btn" onclick="App.formAbono(' + fila + ',' + idx + ')">＋ Abono / cobrado de ' + esc(x.n) + '</button>' + (inf.g ? '<button class="btn sec" onclick="App.formCobrarCuenta(\'' + q(kc) + '\',\'' + q(x.n) + '\')">📲 Cobrarle el mes por WhatsApp</button>' : '<button class="btn sec" onclick="App.waCobro(\'' + q(quien) + '\')">📲 WhatsApp</button>');
    if (legacy && !m.cobro) h += '<button class="btn" onclick="App.deudaPagada(' + fila + ')">✅ Ya me pagó</button><button class="btn sec" onclick="App.waCobro(\'' + q(quien) + '\')">📲 WhatsApp</button>';
    h += '<button class="btn sec" onclick="App.formDividir(' + fila + ')">➗ ' + (dv.length ? 'Editar la división' : 'Dividir entre varias personas') + '</button>' +
      (x || legacy ? '<button class="btn sec" onclick="App.deudaEraMia(' + fila + ',' + idx + ')">Era mía (quitar de Me deben)</button>' : '') +
      '<button class="btn sec" onclick="App.formMovimiento(' + fila + ')">Ver el movimiento</button><button class="btn sec" onclick="' + (inf.g ? 'App.formCuentaG(\'' + q(kc) + '\')' : 'App.cerrar()') + '">' + (inf.g ? 'Volver a la cuenta' : 'Cerrar') + '</button></div>';
    abrir(h);
  }
  function deudaPagada(fila) { var m = movPorFila(fila); encolar('marcarMovimiento', [fila, 'Cobro', 'Pagado ' + fechaCorta(new Date().toISOString()) + ' · a mano', { monto: m.monto }], 'Cobrado a ' + m.para + ': ' + (m.comercio || 'compra')); hecho('✅ Marcada como pagada'); }
  function deudaEraMia(fila, idx) {
    var m = movPorFila(fila); idx = idx === undefined ? -1 : idx;
    if (idx >= 0) {
      var dv = C.division(m), x = dv[idx]; if (!x) return;
      if (C.abonadoDe(x) > 0.004) return toast(x.n + ' ya abonó ' + txt(C.abonadoDe(x), m.moneda) + '; no se puede quitar. Editá la división.', 4500);
      dv.splice(idx, 1);
      encolar('marcarMovimiento', [fila, 'División', dv.length ? C.divJson(dv, C.divInfo(m)) : '', { monto: m.monto }], 'Era mía la parte de ' + x.n + ': ' + (m.comercio || 'compra'));
      return hecho('Listo: esa parte ahora es gasto tuyo.');
    }
    encolar('marcarMovimiento', [fila, 'Para otra persona', '', { monto: m.monto }], 'Era mía: ' + (m.comercio || 'compra')); hecho('Listo: ahora es gasto tuyo y queda por asignar a un sobre.');
  }
  // ---- Abonos a mano
  var AB = null;
  function formAbono(fila, idx) {
    var m = movPorFila(fila), x = m && C.division(m)[idx]; if (!x) return;
    AB = { tipo: 'uno', fila: fila, idx: idx };
    abrir('<h2>Abono de ' + esc(x.n) + '</h2><div class="suave">' + esc(nombreBonito(m.comercio) || 'Compra') + ' · le falta ' + txt(C.restoDe(x), m.moneda) + '</div>' +
      '<label class="campo"><span>¿Cuánto pagó?</span><input id="ab-monto" data-dinero class="monto" inputmode="decimal" value="' + String(C.restoDe(x)).replace('.', ',') + '"></label>' +
      '<label class="campo compacto"><span>¿Qué día?</span><input id="ab-fecha" type="date" value="' + localInput() + '"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarAbono()">Anotar</button><button class="btn sec" onclick="App.formDeuda(' + fila + ',' + idx + ')">Volver</button></div>' +
      '<div class="suave chico" style="margin-top:8px">Si te pagó por SINPE, mejor aplicá el pago desde ese ingreso (💰 Es pago de una deuda) y no cuenta como ingreso tuyo.</div>');
  }
  function formAbonoPersona(k, todo, clave) {
    var p0 = personaPorClave(k); if (!p0) return;
    var p = clave === undefined ? p0 : { nombre: p0.nombre, movs: p0.movs.filter(function (it) { return clave ? it.cuenta2 === clave : !it.grupo; }) };   // v2.29.0: solo esa cuenta de grupo ('' = sueltas)
    if (!p.movs.length) p = p0;
    var monedas = ['CRC', 'USD'].filter(function (mo) { return p.movs.some(function (it) { return nombreMon(it) === mo; }); });
    AB = { tipo: 'persona', nombre: p.nombre, mon: monedas[0], solo: p === p0 ? null : p.movs, clave: clave };
    var tot = function (mo) { return p.movs.filter(function (it) { return nombreMon(it) === mo; }).reduce(function (s, it) { return s + it.monto; }, 0); };
    var cta = clave ? cuentaPorClave(clave) : null;
    abrir('<h2>' + (todo ? 'Cobrado a ' : 'Abono de ') + esc(p.nombre) + '</h2>' + (cta ? '<div class="suave chico">👥 ' + esc(cta.g) + ' · ' + mesTexto(cta.mes) + '</div>' : '') + '<div class="suave">Debe ' + monedas.map(function (mo) { return txt(tot(mo), mo); }).join(' + ') + '. Se aplica de la deuda más vieja a la más nueva.</div>' +
      (monedas.length > 1 ? '<div class="chips" id="ab-mon">' + monedas.map(function (mo, i) { return '<button class="chip' + (i === 0 ? ' on' : '') + '" onclick="App.abMoneda(\'' + mo + '\',' + tot(mo) + ')">' + (mo === 'USD' ? 'Dólares' : 'Colones') + '</button>'; }).join('') + '</div>' : '') +
      '<label class="campo"><span>¿Cuánto pagó?</span><input id="ab-monto" data-dinero class="monto" inputmode="decimal" value="' + (todo ? String(tot(monedas[0])).replace('.', ',') : '') + '" placeholder="0"></label>' +
      '<label class="campo compacto"><span>¿Qué día?</span><input id="ab-fecha" type="date" value="' + localInput() + '"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarAbono()">Anotar</button><button class="btn sec" onclick="' + (clave ? 'App.formCuentaG(\'' + q(clave) + '\')' : 'App.cerrar()') + '">Cancelar</button></div>' +
      '<div class="suave chico" style="margin-top:8px">Si te pagó por SINPE, mejor aplicá el pago desde ese ingreso (💰 Es pago de una deuda) y no cuenta como ingreso tuyo.</div>');
  }
  function abMoneda(mo, tot) { AB.mon = mo; var e = $('ab-monto'); if (e) { e.value = String(tot).replace('.', ','); formatearMontos(); } var c = $('ab-mon'); if (c) Array.prototype.forEach.call(c.children, function (b) { b.classList.toggle('on', b.getAttribute('onclick').indexOf("'" + mo + "'") >= 0); }); }
  function guardarAbono() {
    if (!AB) return;
    var monto = C.leerNumero(val('ab-monto')), f = desdeInput(val('ab-fecha'));
    if (!(monto > 0)) return toast('Escribí cuánto pagó.');
    var ing = { fila: 0, monto: monto, fecha: f ? new Date(f).toISOString() : new Date().toISOString(), moneda: 'CRC' }, persona;
    if (AB.tipo === 'uno') {
      var m = movPorFila(AB.fila), x = m && C.division(m)[AB.idx]; if (!x) return;
      persona = x.n; ing.moneda = m.moneda;
      if (monto > C.restoDe(x) + 0.004) return toast('Eso es más de lo que falta (' + txt(C.restoDe(x), m.moneda) + ').');
      var dv = C.division(m); dv[AB.idx].ab.push({ f: fechaDia(ing.fecha), m: monto, i: 0 });
      encolar('marcarMovimiento', [m.fila, 'División', C.divJson(dv, C.divInfo(m)), { monto: m.monto }], 'Abono de ' + persona + ': ' + (m.comercio || 'compra'));
      return hecho('✅ Abono de ' + txt(monto, m.moneda) + ' anotado');
    }
    persona = AB.nombre; ing.moneda = AB.mon;
    var plan = C.planPago(D, ing, persona, AB.solo);
    if (!plan.pasos.length) return toast('No se pudo aplicar a esas deudas.');
    if (plan.sobra > 0.004) return toast('Eso es más de lo que debe (' + txt(plan.debe, ing.moneda) + ').');
    aplicarPlan(ing, persona, plan);
    hecho('✅ ' + persona + ': ' + txt(monto, ing.moneda) + ' anotado');
  }
  // ---- ➗ Dividir un cargo entre varias personas
  var DV = null;
  function nombresDividir() {
    var out = [], ya = {}, add = function (n) { n = String(n || '').trim(); if (n && !ya[n.toLowerCase()]) { ya[n.toLowerCase()] = 1; out.push(n); } };
    (PREFS().divNombres || []).forEach(add);
    C.meDeben(D).personas.forEach(function (p) { add(p.nombre); });
    D.movimientos.forEach(function (x) { if (x.para) add(x.para); C.division(x).forEach(function (z) { add(z.n); }); });
    return out.slice(0, 14);
  }
  function formDividir(fila) {
    var m = movPorFila(fila); if (!m) return;
    if (fila < 0) return toast('Se está guardando en Google; en unos segundos lo podés abrir.');
    if (m.tipo !== 'Gasto') return toast('Solo se puede dividir un gasto.');
    var dv = C.division(m);
    var inf = C.divInfo(m);
    DV = { fila: fila, modo: 'iguales', yo: true, pers: [], mio: '', legacy: false, otro: false, g: inf.g, t: inf.t };
    if (dv.length) { DV.pers = dv.map(function (x) { return { n: x.n, m: String(x.m).replace('.', ',') }; }); DV.modo = 'distintos'; DV.mio = String(C.miParte(m)).replace('.', ','); DV.yo = C.miParte(m) > 0.004; }
    else if (m.para && !m.cobro) { DV.pers = [{ n: m.para, m: String(m.monto).replace('.', ',') }]; DV.modo = 'distintos'; DV.mio = '0'; DV.yo = false; DV.legacy = true; }
    dvPintar();
  }
  function dvCalc() {
    var m = movPorFila(DV.fila), tot = m.monto, n = DV.pers.length + (DV.yo ? 1 : 0), r = { tot: tot, mio: 0, partes: [], suma: 0, falta: 0, ok: false };
    if (DV.modo === 'iguales') {
      var pt = C.partesIguales(tot, Math.max(1, n)), k = DV.yo ? 1 : 0;
      r.mio = DV.yo ? pt[0] : 0; r.partes = DV.pers.map(function (p, i) { return pt[k + i] || 0; });
    } else {
      r.mio = C.leerNumero(DV.mio) || 0; r.partes = DV.pers.map(function (p) { return C.leerNumero(p.m) || 0; });
    }
    r.suma = Math.round((r.mio + r.partes.reduce(function (s, x) { return s + x; }, 0)) * 100) / 100;
    r.falta = Math.round((tot - r.suma) * 100) / 100;
    r.ok = DV.pers.length > 0 && Math.abs(r.falta) < 0.005 && r.partes.every(function (x) { return x > 0; });
    return r;
  }
  function dvResumenHtml(c, mon) {
    var est = Math.abs(c.falta) < 0.005 ? '<span class="verde-pos fuerte">' + txt(c.tot, mon) + ' · Cuadra ✓</span>' : c.falta > 0 ? '<span class="naranja fuerte">Falta ' + txt(c.falta, mon) + '</span>' : '<span class="naranja fuerte">Sobra ' + txt(-c.falta, mon) + '</span>';
    return '<div class="fila-dv"><span class="suave">Suma</span>' + est + '</div>' +
      (DV.modo === 'distintos' && Math.abs(c.falta) >= 0.005 && DV.pers.length ? '<div class="chips"><button class="chip" onclick="App.dvCompletar()">Completar con ' + esc(DV.pers[DV.pers.length - 1].n) + '</button>' + (DV.yo ? '<button class="chip" onclick="App.dvCompletar(1)">Completar con lo mío</button>' : '') + '</div>' : '');
  }
  function dvPintar() {
    var m = movPorFila(DV.fila), mon = m.moneda, c = dvCalc(), nombres = nombresDividir(), grupos = PREFS().divGrupos || [], sel = {}; DV.pers.forEach(function (p) { sel[p.n.toLowerCase()] = 1; });
    var h = '<div class="suave chico">' + fechaCorta(m.fecha) + (m.cuenta ? ' · ' + esc(etiquetaCuenta(m.cuenta)) : '') + '</div><h2>➗ Dividir · ' + esc(nombreDeuda(m.comercio) || 'Gasto') + '</h2><div style="font-size:26px;font-weight:800">' + din(m.monto, mon) + '</div>' +
      '<div class="suave chico fuerte" style="margin-top:10px">¿CON QUIÉN?</div><div class="chips"><button class="chip' + (DV.yo ? ' on' : '') + '" onclick="App.dvYo()">' + (DV.yo ? 'Yo ✓' : 'Yo') + '</button>' +
      nombres.map(function (n) { var on = sel[n.toLowerCase()]; return '<button class="chip' + (on ? ' on' : '') + '" onclick="App.dvQuien(\'' + q(n) + '\')">' + esc(n) + (on ? ' ✓' : '') + '</button>'; }).join('') +
      DV.pers.filter(function (p) { return nombres.map(function (n) { return n.toLowerCase(); }).indexOf(p.n.toLowerCase()) < 0; }).map(function (p) { return '<button class="chip on" onclick="App.dvQuien(\'' + q(p.n) + '\')">' + esc(p.n) + ' ✓</button>'; }).join('') +
      '<button class="chip" onclick="App.dvOtro()">＋ Otro</button></div>';
    if (DV.otro) h += '<div class="dos-campos" style="align-items:flex-end"><label class="campo compacto"><span>Nombre</span><input id="dv-nombre" placeholder="Ej. Ana" onkeydown="if(event.key===\'Enter\')App.dvAgregar()"></label><button class="btn" style="margin-bottom:6px" onclick="App.dvAgregar()">Agregar</button></div>';
    if (grupos.length) h += '<div class="chips">' + grupos.map(function (g, i) { var on = DV.g && g.n.toLowerCase() === DV.g.toLowerCase(); return '<button class="chip' + (on ? ' on' : '') + '" onclick="App.dvGrupo(' + i + ')"' + (on ? '' : ' style="background:var(--verde-claro)"') + '>👥 ' + esc(g.n) + (on ? ' ✓' : ' <span onclick="event.stopPropagation();App.dvQuitarGrupo(' + i + ')" style="opacity:.6;margin-left:4px">✕</span>') + '</button>'; }).join('') + '</div>';
    if (DV.g) {   // v2.29.0 (#93): se suma a la cuenta del grupo del mes de la compra
      var kc = DV.g.toLowerCase() + '|' + C.mesIso(m.fecha) + '|' + (mon === 'USD' ? 'USD' : 'CRC'), cta = cuentaPorClave(kc), otros = cta ? cta.movs.filter(function (it) { return it.fila !== m.fila; }) : [];
      var sum = otros.reduce(function (s2, it) { return s2 + it.monto; }, 0);
      h += '<div class="cobro-sug"><b>Se suma a la cuenta «' + esc(DV.g) + '» · ' + mesNom(C.mesIso(m.fecha)) + '</b><span>' + (otros.length ? 'Ya llevás ' + otros.length + ' compra' + (otros.length === 1 ? '' : 's') + ' este mes (' + txt(sum, mon) + '). Con esta: ' + (otros.length + 1) + ' · ' + txt(sum + m.monto, mon) + '.' : 'Es la primera compra de este mes en esa cuenta.') + ' Tocá el grupo otra vez para dejarla suelta.</span></div>';
    }
    h += '<div class="chips" style="margin-top:10px"><button class="chip' + (DV.modo === 'iguales' ? ' on' : '') + '" onclick="App.dvModo(\'iguales\')">Partes iguales</button><button class="chip' + (DV.modo === 'distintos' ? ' on' : '') + '" onclick="App.dvModo(\'distintos\')">Montos distintos</button></div>';
    h += '<div class="caja" id="dv-filas">' + dvFilasHtml(c, mon) + '</div><div id="dv-resumen">' + dvResumenHtml(c, mon) + '</div>';
    h += '<label class="campo compacto" style="margin-top:6px"><span>Nombre para cobrar (opcional)</span><input id="dv-t" value="' + esc(DV.t || '') + '" placeholder="' + esc(DV.g || nombreDeuda(m.comercio) || 'Ej. Adobe') + '" oninput="App.dvT(this.value)"></label>';
    if (DV.pers.length && !DV.g) h += '<div class="dos-campos" style="align-items:flex-end;margin-top:6px"><label class="campo compacto"><span>Guardar este grupo como…</span><input id="dv-grupo" placeholder="Ej. Uber con ' + esc(DV.pers[0].n) + '"></label><button class="btn sec" style="margin-bottom:6px" onclick="App.dvGuardarGrupo()">Guardar</button></div>';
    h += '<div class="suave chico" style="margin-top:4px">Tu parte queda como gasto tuyo (presupuesto y categoría). Lo de los demás pasa a «Me deben». El movimiento del banco sigue completo.' + (DV.legacy ? ' Este cargo estaba como «Para otra persona»: queda dividido.' : '') + '</div>' +
      '<div class="acciones"><button class="btn" id="dv-ok" onclick="App.dvGuardar()"' + (c.ok ? '' : ' disabled') + '>' + (DV.g ? 'Guardar y sumar a la cuenta' : 'Guardar división') + '</button>' +
      (C.division(m).length ? '<button class="btn sec" onclick="App.dvDeshacer()">Deshacer la división</button>' : '') + '<button class="btn sec" onclick="App.formMovimiento(' + DV.fila + ')">Cancelar</button></div>';
    abrir(h);
  }
  function dvFilasHtml(c, mon) {
    var ed = DV.modo === 'distintos', fila = function (nombre, extra, valor, onin, idAttr) {
      return '<div class="fila-dv"><span>' + nombre + extra + '</span>' + (ed ? '<input class="inp-dv" ' + idAttr + ' data-dinero inputmode="decimal" value="' + esc(valor) + '" oninput="' + onin + '">' : '<b>' + txt(valor === '' ? 0 : Number(String(valor).replace(',', '.')), mon) + '</b>') + '</div>';
    };
    var h = '';
    if (DV.yo || ed) h += fila('Yo', ' <span class="tag-dv">tu gasto</span>', ed ? DV.mio : String(c.mio), 'App.dvMio(this.value)', 'id="dv-mio"');
    DV.pers.forEach(function (p, i) { h += fila(esc(p.n), ed ? ' <button class="x-dv" onclick="App.dvQuien(\'' + q(p.n) + '\')">✕</button>' : '', ed ? p.m : String(c.partes[i]), 'App.dvMonto(' + i + ',this.value)', 'id="dv-p' + i + '"'); });
    if (!DV.pers.length) h += '<div class="suave chico" style="padding:8px 0">Elegí con quién dividirlo.</div>';
    return h;
  }
  function dvRefrescar() { var m = movPorFila(DV.fila), c = dvCalc(); var r = $('dv-resumen'); if (r) r.innerHTML = dvResumenHtml(c, m.moneda); var b = $('dv-ok'); if (b) b.disabled = !c.ok; }
  function dvYo() { DV.yo = !DV.yo; if (DV.modo === 'distintos' && DV.yo && !DV.mio) DV.mio = '0'; dvPintar(); }
  function dvModo(mo) {
    if (DV.modo === mo) return;
    if (mo === 'distintos') { var c = dvCalc(); DV.mio = String(c.mio).replace('.', ','); DV.pers.forEach(function (p, i) { p.m = String(c.partes[i]).replace('.', ','); }); }
    DV.modo = mo; dvPintar();
  }
  function dvQuien(n) {
    var i = -1; DV.pers.forEach(function (p, j) { if (p.n.toLowerCase() === String(n).toLowerCase()) i = j; });
    if (i >= 0) DV.pers.splice(i, 1); else DV.pers.push({ n: n, m: '' });
    dvPintar();
  }
  function dvOtro() { DV.otro = !DV.otro; dvPintar(); setTimeout(function () { var e = $('dv-nombre'); if (e) e.focus(); }, 60); }
  function dvAgregar() {
    var n = val('dv-nombre').trim(); if (!n) return toast('Escribí el nombre.');
    if (!DV.pers.some(function (p) { return p.n.toLowerCase() === n.toLowerCase(); })) DV.pers.push({ n: n, m: '' });
    DV.otro = false; dvPintar();
  }
  function dvMonto(i, v) { if (DV.pers[i]) DV.pers[i].m = v; dvRefrescar(); }
  function dvMio(v) { DV.mio = v; dvRefrescar(); }
  function dvCompletar(mio) {
    var m = movPorFila(DV.fila), c = dvCalc(), mon = m.moneda;
    if (mio) DV.mio = String(Math.max(0, Math.round((c.mio + c.falta) * 100) / 100)).replace('.', ',');
    else { var u = DV.pers[DV.pers.length - 1], v = c.partes[DV.pers.length - 1] + c.falta; u.m = String(Math.max(0, Math.round(v * 100) / 100)).replace('.', ','); }
    dvPintar();
  }
  function dvGrupo(i) {
    var g = (PREFS().divGrupos || [])[i]; if (!g) return;
    if (DV.g && DV.g.toLowerCase() === g.n.toLowerCase()) { DV.g = ''; return dvPintar(); }   // v2.29.0: tocar otra vez = suelta (las personas quedan)
    DV.pers = (g.p || []).map(function (n) { return { n: n, m: '' }; }); DV.yo = g.yo !== false; DV.modo = 'iguales'; DV.g = g.n; dvPintar();
  }
  function dvT(v) { DV.t = String(v || '').trim(); }
  function dvQuitarGrupo(i) { var l = (PREFS().divGrupos || []).slice(); l.splice(i, 1); guardarPrefs({ divGrupos: l }, 'Borrar grupo de división'); dvPintar(); }
  function dvGuardarGrupo() {
    var n = val('dv-grupo').trim(); if (!n) return toast('Ponele un nombre al grupo.');
    if (!DV.pers.length) return toast('Elegí a alguien primero.');
    var l = (PREFS().divGrupos || []).filter(function (g) { return g.n.toLowerCase() !== n.toLowerCase(); });
    l.push({ n: n, p: DV.pers.map(function (p) { return p.n; }), yo: DV.yo }); guardarPrefs({ divGrupos: l }, 'Guardar grupo de división'); DV.g = n;
    toast('👥 Grupo guardado'); dvPintar();
  }
  function dvGuardar() {
    var m = movPorFila(DV.fila); if (!m) return;
    var c = dvCalc();
    if (!DV.pers.length) return toast('Elegí con quién dividirlo.');
    if (!c.ok) return toast(c.falta > 0 ? 'Falta repartir ' + txt(c.falta, m.moneda) + '.' : Math.abs(c.falta) >= 0.005 ? 'Sobra ' + txt(-c.falta, m.moneda) + '.' : 'Cada persona debe tener un monto mayor que cero.');
    var viejo = C.division(m), nuevo = [], i, vistos = {};
    for (i = 0; i < DV.pers.length; i++) {
      var p = DV.pers[i], k = p.n.toLowerCase(); if (vistos[k]) return toast('«' + p.n + '» está repetido.'); vistos[k] = 1;
      var prev = viejo.filter(function (x) { return x.n.toLowerCase() === k; })[0], ab = prev ? prev.ab : [], yaPag = ab.reduce(function (s, b) { return s + b.m; }, 0);
      if (c.partes[i] + 0.004 < yaPag) return toast(p.n + ' ya abonó ' + txt(yaPag, m.moneda) + '; su parte no puede quedar menor.', 4500);
      nuevo.push({ n: p.n, m: c.partes[i], ab: ab });
    }
    viejo.forEach(function (x) { if (!vistos[x.n.toLowerCase()] && C.abonadoDe(x) > 0.004) { nuevo = null; } });
    if (!nuevo) return toast('Alguien que ya abonó no se puede quitar de la división.', 4500);
    var tt = $('dv-t') ? String($('dv-t').value || '').trim() : DV.t, json = C.divJson(nuevo, { g: DV.g || '', t: tt || '' });
    encolar('marcarMovimiento', [m.fila, 'División', json, { monto: m.monto }], 'Dividir ' + (m.comercio || 'gasto') + ' entre ' + (nuevo.length + (c.mio > 0 ? 1 : 0)) + ' · tu parte ' + txt(c.mio, m.moneda));
    if (DV.legacy) encolar('marcarMovimiento', [m.fila, 'Para otra persona', '', { monto: m.monto }], 'Quitar «Para otra persona» de ' + (m.comercio || 'gasto'));
    var guardados = (PREFS().divNombres || []).slice(), cambio = false;
    DV.pers.forEach(function (p) { if (guardados.map(function (n) { return n.toLowerCase(); }).indexOf(p.n.toLowerCase()) < 0) { guardados.push(p.n); cambio = true; } });
    if (cambio) guardarPrefs({ divNombres: guardados.slice(-30) }, 'Guardar nombres para dividir');
    hecho('➗ Dividido · tu parte ' + txt(c.mio, m.moneda) + (DV.g ? '. Sumado a la cuenta «' + DV.g + '».' : '. Lo demás está en Me deben.'));
  }
  function dvDeshacer() {
    var m = movPorFila(DV.fila); if (!m) return;
    if (C.division(m).some(function (x) { return C.abonadoDe(x) > 0.004; })) return toast('Ya hay abonos anotados; no se puede deshacer. Editá los montos.', 4500);
    encolar('marcarMovimiento', [m.fila, 'División', '', { monto: m.monto }], 'Deshacer la división de ' + (m.comercio || 'gasto'));
    if (DV.legacy) { /* sigue como «Para otra persona» */ }
    hecho('Listo: el cargo vuelve a ser todo tuyo.');
  }

  function formSaldoTarjeta(fila) {
    var c = D.cuentas.filter(function (x) { return x.fila === fila; })[0]; if (!c) return;
    var dt = C.deudaTarjeta(D, c), r = function (n) { return n ? String(Math.round(n * 100) / 100).replace('.', ',') : ''; };
    abrir('<h2>Actualizar saldo · ' + esc(c.nombre) + '</h2><div class="suave">Poné lo que debés según el estado de cuenta o la app del banco. Desde esa fecha la app suma las compras y resta los pagos sola.' + ((c.diaCorte && D.tasaCero.some(function (t) { return t.tarjeta === c.nombre; })) ? ' <b>Sin el saldo tasa cero</b> (solo la deuda de contado): las cuotas se cargan solas cada corte.' : '') + '</div>' +
      '<div class="dos-campos"><label class="campo compacto"><span>Deuda en colones</span><input id="st-crc" data-dinero inputmode="decimal" value="' + r(dt.CRC) + '" placeholder="0"></label>' +
      '<label class="campo compacto"><span>Deuda en dólares</span><input id="st-usd" data-dinero inputmode="decimal" value="' + r(dt.USD) + '" placeholder="0"></label></div>' +
      '<label class="campo compacto"><span>¿A qué fecha?</span><input id="st-fecha" type="date" value="' + localInput() + '"></label>' +
      '<div class="suave chico" style="margin-top:6px">Lo que ya tenés anotado ese día se considera incluido en el saldo; lo que anotes o llegue después (aunque sea hoy mismo) se suma solo.</div>' +
      '<div class="acciones"><button class="btn" id="st-ok" onclick="App.guardarSaldoTarjeta(' + fila + ')">Guardar saldo</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarSaldoTarjeta(fila) {
    var crc = C.leerNumero(val('st-crc')) || 0, usd = C.leerNumero(val('st-usd')) || 0, f = desdeInput(val('st-fecha'));
    if (!f) return toast('Elegí la fecha.');
    var c = D.cuentas.filter(function (x) { return x.fila === fila; })[0];
    // v2.28.0 (#92): foto de lo anotado ese día en la tarjeta: lo que se anote o llegue después (aunque sea el mismo día) sí suma a la deuda
    if (c) {
      var foto = C.fotoTarjeta(D, c, new Date(f)), ci = {}; ci[c.nombre] = foto;
      var org = Object.assign({}, PREFS().origenes || {}, { cuadreInc: Object.assign({}, (PREFS().origenes || {}).cuadreInc || {}, ci) });
      guardarPrefs({ origenes: org }, 'Saldo de ' + c.nombre);
    }
    encolar('actualizarSaldoCuenta', [fila, crc, usd, f], 'Saldo de ' + (c ? c.nombre : 'tarjeta') + ' · ' + txt(crc, 'CRC') + (usd ? ' + ' + txt(usd, 'USD') : ''));
    hecho('✅ Saldo guardado. Desde ahora se mueve solo, aunque compres hoy mismo.');
  }
  function pTarjetas(res) {
    var tarjetas = D.cuentas.filter(function (c) { return c.tipo === 'Tarjeta de crédito' && c.activa; });
    var tc = D.tipoCambio || 0;
    var reservas = D.sobresDesde ? SB().reservado : {};
    var resDe = function (c, mon) { return Math.max(0, (reservas[c.nombre + '|' + mon] || 0)); };
    var datos = tarjetas.map(function (c) {
      var f = c.diaPago ? C.proximaFecha(c.diaPago, hoy) : null, dt = C.deudaTarjeta(D, c);
      return { c: c, dt: dt, dias: f ? C.diasEntre(hoy, f) : 999, uso: c.limiteCRC ? Math.max(0, dt.CRC) / c.limiteCRC : null, rC: resDe(c, 'CRC'), rU: resDe(c, 'USD') };
    }).sort(function (x, y) { return x.dias - y.dias; });
    var deuC = 0, deuU = 0, cubC = 0, cubU = 0;
    datos.forEach(function (x) { deuC += Math.max(0, x.dt.CRC); deuU += Math.max(0, x.dt.USD); cubC += Math.min(x.rC, Math.max(0, x.dt.CRC)); cubU += Math.min(x.rU, Math.max(0, x.dt.USD)); });
    var deudaEq = deuC + deuU * tc, cubEq = cubC + cubU * tc, pctCub = deudaEq > 0 ? cubEq / deudaEq : 0;
    var h = '<div class="cab cab2"><div class="cab2-fila"><div class="sobretitulo">' + nombreMes(mes) + '</div><div class="mesnav">' + botonOjo().replace('class="ojo"', 'class="btn-icono"') + botonMas() + '</div></div><h1 class="titulo">Tarjetas</h1></div>';
    if (datos.length) {
      h += '<div class="caja" style="gap:8px"><div class="fila" style="align-items:flex-start"><div><div class="suave chico">Deuda total hoy</div><div class="fuerte" style="font-size:21px">' + din(deuC, 'CRC') + (deuU ? ' <span style="white-space:nowrap;display:inline-block;font-size:17px">+ ' + din(deuU, 'USD') + '</span>' : '') + '</div></div>' +
        '</div></div>';
    }
    h += '<div class="caja sinpad">' + datos.map(function (x) {
      var c = x.c, ab = tarjetaAbierta === c.fila, g = res.porCuenta[c.nombre] || { CRC: 0, USD: 0, cuotasTC: { CRC: 0, USD: 0 } };
      var urg = x.dias <= 3, lleno = x.uso !== null && x.uso >= 0.75;
      var dt = x.dt;
      // v2.9.0: solo lo que debés (o "a favor") + la barra; la fecha de pago llega como aviso y está adentro de la tarjeta
      var montoTj = function (v, mon, extra) {
        if (v < -0.004) return '<b class="verde-pos' + (extra ? ' tj-usd' : '') + '">' + (extra ? '+ ' : '') + din(-v, mon) + '</b><span class="chico verde-pos">a favor</span>';
        return '<b' + (extra ? ' class="tj-usd"' : '') + '>' + (extra ? '+ ' : '') + din(v, mon) + '</b>';
      };
      var saldo2 = (Math.abs(dt.USD) > 0.004 ? montoTj(dt.USD, 'USD', true) : '') + (!dt.vivo ? '<span class="suave chico">saldo sin fecha</span>' : '');
      var fila = '<button class="tj limpia" onclick="App.alternarTarjeta(' + c.fila + ')" aria-expanded="' + ab + '"><span class="mini-plastico" style="background:linear-gradient(135deg,' + colorBanco(c.banco) + ',color-mix(in srgb,' + colorBanco(c.banco) + ' 70%, white))">' + esc(c.ultimos4 || '') + '</span>' +
        '<span class="tj-nom">' + esc(c.nombre) + '</span>' +
        '<span class="monto">' + montoTj(dt.CRC, 'CRC') + saldo2 + '</span></button>' +
        (x.uso !== null ? '<div class="tj-barra"><div class="barra' + (lleno ? ' alerta' : '') + '" style="height:5px"><i style="width:' + Math.max(1.5, Math.min(100, x.uso * 100)).toFixed(1) + '%' + (lleno ? ';background:var(--rojo)' : '') + '"></i></div></div>' : '');
      if (ab) {
        var faltaC = Math.max(0, dt.CRC - x.rC), faltaU = Math.max(0, dt.USD - x.rU);
        var dosMon = function (o) { return [o.CRC || !o.USD ? din(o.CRC, 'CRC') : '', o.USD ? din(o.USD, 'USD') : ''].filter(String).join(' + '); };
        var tcs = D.tasaCero.filter(function (t) { return t.tarjeta === c.nombre; }).map(function (t) { return { t: t, e: C.estadoTasaCero(t, hoy) }; }).filter(function (y) { return y.e.restantes > 0; });
        var linea = function (a, b, cls) { return '<div class="fila chico"><span class="suave">' + a + '</span><span class="fuerte ' + (cls || '') + '">' + b + '</span></div>'; };
        var nq = esc(c.nombre).replace(/'/g, "\\'");
        fila += '<div class="tj-det">' +
          (dt.vivo ? linea('Saldo al ' + fechaCorta(dt.fecha) + ' (estado de cuenta)', dosMon(dt.base)) +
            linea('+ ' + dt.compras + ' compra' + (dt.compras === 1 ? '' : 's') + ' desde entonces', '+' + dosMon({ CRC: dt.sube.CRC - dt.cuotas.CRC, USD: dt.sube.USD - dt.cuotas.USD }), 'naranja') +
            (dt.nCuotas ? linea('+ ' + dt.nCuotas + ' cuota' + (dt.nCuotas === 1 ? '' : 's') + ' tasa cero (al corte)', '+' + dosMon(dt.cuotas), 'naranja') : '') +
            linea('− Pagos desde entonces', '−' + dosMon(dt.baja), 'verde-pos') +
            '<div style="border-top:1px solid var(--linea);margin:2px 0"></div>' + linea('Deuda hoy', dosMon(dt))
            : '<div class="aviso-tasa" style="margin:0 0 4px">Este saldo no se mueve solo. Tocá <b>↻ Actualizar saldo</b> y poné lo que debés hoy: desde ahí la app suma las compras y resta los pagos.</div>') +
          (c.limiteCRC ? linea('Disponible', din(c.limiteCRC - Math.max(0, dt.CRC), 'CRC'), 'verde-pos') : '') +
          bloqueFlotTarjeta(c, linea, dosMon) +   // v2.19 (#70)
          linea('Compras del mes', din(g.CRC, 'CRC') + (g.USD ? ' + ' + din(g.USD, 'USD') : '')) +
          (g.cuotasTC.CRC || g.cuotasTC.USD ? linea('Cuotas tasa cero del mes', din(g.cuotasTC.CRC, 'CRC') + (g.cuotasTC.USD ? ' + ' + din(g.cuotasTC.USD, 'USD') : '')) : '') +

          (x.uso !== null ? linea('Límite', din(c.limiteCRC, 'CRC') + ' · usado ' + Math.round(x.uso * 100) + '%') : '') +
          linea('Corte y pago', (c.diaCorte ? 'día ' + c.diaCorte : '—') + ' · ' + (c.diaPago ? 'día ' + c.diaPago : '—')) +
          (x.dias < 999 ? linea('Próximo pago', enDias(x.dias).replace(/^en /, 'en ').replace(/^./, function (l) { return l.toUpperCase(); }), urg ? 'naranja' : '') : '') +
          (tcs.length ? '<div class="suave chico fuerte" style="margin-top:6px">CUOTAS TASA CERO</div>' + tcs.map(function (y) {
            var nCarg = c.diaCorte ? C.cuotasAlCorte(D, c, null, hoy).filter(function (x) { return x.t === y.t; }).length : (y.t.meses - y.e.restantes);
            var cuY = C.cuentaTasaCero(y.t, hoy);
            return linea(esc(y.t.descripcion) + ' · ' + nCarg + ' de ' + y.t.meses, din(y.e.cuota, y.t.moneda) + '/mes' +
              (cuY && cuY.ultimoPago ? ' <span class="' + (cuY.ultimoPago < y.e.cuota - 0.5 ? 'naranja' : 'suave') + '" style="font-weight:600">· vos ' + din(cuY.ultimoPago, y.t.moneda) + '</span>' : ''));
          }).join('') + (function () {   // v2.15 (#62): adelantos que quedan a favor
            var q = { CRC: 0, USD: 0 }, n = 0;
            tcs.forEach(function (y) { var cuY = C.cuentaTasaCero(y.t, hoy); if (cuY && cuY.queda > 0) { q[y.t.moneda === 'USD' ? 'USD' : 'CRC'] += cuY.queda; n++; } });
            return n ? linea('Adelantos a favor (' + n + ')', '<span class="verde-pos">' + [q.CRC ? din(q.CRC, 'CRC') : '', q.USD ? din(q.USD, 'USD') : ''].filter(String).join(' + ') + '</span>') : '';
          })() : '') +
          (tcs.length ? '' : '<div class="suave chico" style="margin-top:4px">Esta tarjeta no tiene compras tasa cero.</div>') +
          (tcs.length && c.diaCorte ? (function () { var st = C.saldoTasaCeroTarjeta(D, c, hoy); return '<div class="suave chico fuerte" style="margin-top:6px">SALDO TASA CERO (SE COBRA EN CUOTAS)</div>' + linea('Lo que falta de ' + st.n + ' compra' + (st.n === 1 ? '' : 's'), dosMon(st)) +
            (st.proxCorte ? linea('Próximas cuotas · corte ' + fechaCorta(st.proxCorte.toISOString()).replace(/ \d{4}$/, ''), dosMon(st.proximo)) : '') + '<div class="suave chico">No entra en el pago de contado: cada corte se carga la cuota del mes.</div>'; })() : '') +
          iconos([['📋', 'Planear pago', 'App.abrirPlan(\'' + nq + '\')', true], ['🧾', 'Movimientos', 'App.verCuentaMov(\'' + nq + '\')'],
            ['💳', 'Registrar pago', 'App.formMovimiento(0,{tipo:\'Pago de tarjeta\',cuenta:\'' + nq + '\'})'], ['↻', 'Actualizar saldo', 'App.formSaldoTarjeta(' + c.fila + ')'],
            ['📷', 'Pago con foto', 'App.elegirArchivo(\'foto\')'], ['✏️', 'Editar', 'App.formCuenta(' + c.fila + ')']]) + '</div>';
      }
      return '<div class="tj-fila' + (ab ? ' abierta' : '') + '">' + fila + '</div>';
    }).join('') + '</div>';
    var otras = D.cuentas.filter(function (c) { return c.tipo !== 'Tarjeta de crédito' && c.activa; });
    if (otras.length) {
      h += '<div class="seccion">Otras cuentas</div><div class="caja sinpad">' + otras.map(function (c) {
        if (C.esAhorro(c)) return filaAhorro(c);
        var icono = c.tipo === 'Préstamo' ? '🏠' : c.tipo === 'Inversión' ? '📈' : c.moneda === 'USD' ? '💵' : '🏦';
        var saldo = [c.saldoCRC ? din(c.saldoCRC, 'CRC') : '', c.saldoUSD ? din(c.saldoUSD, 'USD') : ''].filter(String).join(' + ') || din(0, c.moneda);
        return '<div class="tj-fila"><button class="tj" onclick="App.formCuenta(' + c.fila + ')"><span class="ico-cat tj-ic" style="background:var(--linea)">' + icono + '</span><span class="tj-nom">' + esc(c.nombre) + '</span><span class="tj-sub suave chico">' + esc(c.tipo + (c.banco ? ' · ' + c.banco : '')) + '</span><span class="monto"><b>' + saldo + '</b></span></button></div>';
      }).join('') + '</div>';
    }
    var inact = D.cuentas.filter(function (c) { return !c.activa; });
    if (inact.length) h += '<button class="caja tj-inact" onclick="App.formCuentasLista(\'off\')"><span class="tj-inact-pl">' + inact.slice(0, 3).map(function (c) { return plasticoInact(c); }).join('') + '</span><span style="flex:1;text-align:left"><b style="display:block;font-size:14px">' + inact.length + ' tarjeta' + (inact.length === 1 ? '' : 's') + ' o cuenta' + (inact.length === 1 ? '' : 's') + ' desactivada' + (inact.length === 1 ? '' : 's') + '</b><span class="suave chico">Tocá para activar alguna</span></span><span class="flecha" style="color:var(--acento)">›</span></button>';
    h += '<button class="punteado" onclick="App.formCuenta()">' + ico('mas', ' style="width:20px;height:20px"') + 'Agregar tarjeta o cuenta</button>';
    $('p-tarjetas').innerHTML = h;
  }

  // ------------------------------------------------------------ SOBRES
  // ------------------------------------------------------------ SOBRES CON SALDO (v1.6)
  var sbMemo = null;
  function SB() { if (!sbMemo) sbMemo = C.saldosSobres(D, mes, hoy); return sbMemo; }
  function sobreTarjetas() { return (D.sobreEspecial || {}).tarjetas || ''; }
  function grupoNuevo() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function movPorFila(f) { return D.movimientos.filter(function (m) { return m.fila === f; })[0]; }
  function sinServidorSobres() { return !D.sobresDesde; }
  function avisoServidor() { return '<div class="caja vacio">Para usar los sobres con saldo hay que actualizar el código del servidor (Apps Script) a la versión 1.6.</div>'; }
  function fechaSobre(m) { return m && m.fecha ? m.fecha : new Date().toISOString(); }

  function pSobres() {
    var h = cabMes('Sobres', botonNuevo('Nuevo sobre', 'App.formSobre()'));
    if (sinServidorSobres()) { $('p-sobres').innerHTML = h + avisoServidor(); return; }
    var sb = SB();
    var nPend = sb.pendientes.length + sinOrigen().length;
    h += '<div class="hero"><div style="display:flex;align-items:center;gap:6px"><span class="et" style="font-size:13px;font-weight:600">Dinero en sobres</span>' + botonOjo() + '</div>' +
      '<div style="display:flex;gap:18px;align-items:baseline;flex-wrap:wrap"><span class="grande">' + din(sb.total.CRC, 'CRC') + '</span>' + (sb.total.USD ? '<span class="medio">' + din(sb.total.USD, 'USD') + '</span>' : '') + '</div>' +
      '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Por asignar' + (nPend ? ' (' + nPend + ')' : '') + '</span><b style="color:var(--acento)">' + din(sb.porAsignar.CRC, 'CRC') + (sb.porAsignar.USD ? ' + ' + din(sb.porAsignar.USD, 'USD') : '') + '</b></div>' +
      (sb.reservadoTotal > 0.005 || sb.reservadoUSD > 0.005 ? '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Reservado para pagar tarjetas</span><b>' +
        [sb.reservadoTotal > 0.005 ? din(sb.reservadoTotal, 'CRC') : '', sb.reservadoUSD > 0.005 ? din(sb.reservadoUSD, 'USD') : ''].filter(String).join(' + ') + '</b></div>' : '') +
      '<div class="rapidos"><button class="principal" onclick="App.ir(\'porasignar\')">' + ico('flechas') + (nPend ? 'Asignar (' + nPend + ')' : 'Por asignar') + '</button>' +
      '<button onclick="App.formMover()">' + ico('flechas') + 'Mover</button><button onclick="App.formIgualarTodos()">⚖ Igualar</button><button onclick="App.ir(\'limpiar\')">' + ico('recargar') + 'Limpiar</button></div></div>';
    h += '<div class="caja sinpad">' + sb.lista.map(function (s, i) {
      var neg = s.saldo < -0.005;
      var det = (Math.abs(s.inicioMes) > 0.005 ? 'Venía ' + din(s.inicioMes, s.moneda) + ' · ' : '') + (s.entradas ? '+' + din(s.entradas, s.moneda) + ' · ' : '') + 'salió ' + din(s.salidas, s.moneda);
      if (s.meta) det += ' · meta ' + din(s.meta, s.moneda);
      var avance = s.meta ? Math.max(0, Math.min(1, s.saldo / s.meta)) : s.pct;
      return '<button class="item" style="flex-direction:column;align-items:stretch;gap:6px" onclick="App.verSobre(' + i + ')">' +
        '<span class="fila"><span style="font-weight:700">' + iconoSobre(s.nombre) + ' ' + esc(nomSobre(s.nombre)) + (s.ajuste ? ' <span class="pill" style="font-size:10px;padding:2px 6px">AJUSTE</span>' : '') + '</span>' +
        '<span class="fuerte' + (neg ? ' rojo' : '') + '">' + din(s.saldo, s.moneda) + '</span></span>' +
        barra(avance, !s.meta && s.pct >= 0.85) + '<span class="chico suave">' + det + '</span></button>';
    }).join('') + '</div>';
    h += '<div class="suave chico" style="text-align:center">Saldos desde el ' + fechaCorta(D.sobresDesde) + '. Los sobres son como los del BCR: las compras con tarjeta no los tocan; la plata sale cuando la sacás para pagar.</div>';
    $('p-sobres').innerHTML = h;
  }

  // ---- lista de pendientes
  function iconoPend(p) { return p.sentido === 'entra' ? '<span class="ico" style="background:rgba(61,214,140,.15);color:var(--positivo)">' + ico('sube') + '</span>' : '<span class="ico">' + ico(p.mov.tipo === 'Pago de tarjeta' || p.tarjeta ? 'tarjeta' : 'bolsa') + '</span>'; }
  function itemPend(p) {
    var m = p.mov;
    var det = fechaCorta(m.fecha) + ' · ' + (m.tipo === 'Pago de tarjeta' ? 'pago de ' + etiquetaCuenta(m.cuenta) + (p.reservadoUsado ? ' · ' + txt(p.reservadoUsado, m.moneda) + ' ya reservado' : '') :
      p.tarjeta ? etiquetaCuenta(m.cuenta) + ' · ¿de qué sobre?' : p.sentido === 'entra' ? '¿a qué sobre va?' : '¿de qué sobre salió?') + (p.asignado && !p.reservadoUsado ? ' · falta ' + txt(p.falta, m.moneda) : '');
    return '<button class="item" onclick="App.formAsignar(' + m.fila + ')">' + iconoPend(p) +
      '<span class="cuerpo"><span class="nombre" style="display:block">' + esc(m.comercio || m.tipo) + '</span><span class="det" style="display:block">' + esc(det) + '</span></span>' +
      '<span class="monto"><b class="' + (p.sentido === 'entra' ? 'verde' : 'rojo') + '" style="display:block">' + (p.sentido === 'entra' ? '+' : '−') + din(p.falta, m.moneda) + '</b></span></button>';
  }
  function pPorAsignar() {
    var h = cabSimple('Por asignar', 'Sobres', 'App.ir(\'sobres\')');
    if (sinServidorSobres()) { $('p-porasignar').innerHTML = h + avisoServidor(); return; }
    var sb = SB(), so = sinOrigen();
    if (so.length) h += '<div class="seccion-t">ENTRÓ PLATA A TUS CUENTAS · ¿DE DÓNDE VINO?</div><div class="caja sinpad borde-acento">' + so.map(function (x) {
      var m = x.mov;
      return '<button class="item" onclick="App.formOrigenPlata(' + m.fila + ')"><span class="ico" style="background:rgba(91,141,239,.15)">🏦</span><span class="cuerpo"><span class="nombre" style="display:block">Entró a ' + esc(x.cuenta) + '</span>' +
        '<span class="det" style="display:block">' + esc(fechaCorta(m.fecha).replace(/ \d{4}$/, '') + (hora(m.fecha) ? ' ' + hora(m.fecha) : '') + ' · ¿de dónde vino?') + '</span></span><span class="monto"><b class="verde" style="display:block">+' + din(m.monto, m.moneda) + '</b></span></button>';
    }).join('') + '</div>';
    if (!sb.pendientes.length && !so.length) h += '<div class="caja vacio">Todo está asignado. 🎉</div>';
    else {
      var entra = sb.pendientes.filter(function (p) { return p.sentido === 'entra'; }), sale = sb.pendientes.filter(function (p) { return p.sentido === 'sale'; });
      if (entra.length) h += '<div class="seccion-t">ENTRÓ DINERO</div><div class="caja sinpad">' + entra.map(itemPend).join('') + '</div>';
      if (sale.length) h += '<div class="seccion-t">SALIÓ DINERO</div><div class="caja sinpad">' + sale.map(itemPend).join('') + '</div>';
    }
    if (D.fondos && FD().pendientes.length) h += '<div class="seccion-t">FONDOS: ¿A QUÉ SUBCUENTA?</div><div class="caja sinpad">' + FD().pendientes.map(itemFondoPend).join('') + '</div>';
    h += '<div class="suave chico" style="text-align:center">Aquí solo aparece lo que entra o sale de tu cuenta principal. Las compras con tarjeta no tocan los sobres.</div>';
    $('p-porasignar').innerHTML = h;
  }

  // ---- asignar un movimiento
  var asig = null;   // { fila, modo, filas:[{sobre,monto}] }
  // ------------------------------------------------------------ v2.4: nombres e íconos de sobres + selector propio
  var SIGLAS = /^(BCR|BN|BNCR|BAC|BCT|CCSS|INS|ICE|AYA|IPTV|SAFI|CNFL|ATM|SINPE|USD|CRC|TV|IVA|RTV|ESPH|JASEC|MUCAP|COOPENAE|LAFISE|CMB|CRS|PC)$/;
  /** "SOBRE SAMMY COLEGIO" → "Sammy Colegio" (solo cómo se ve; la hoja no cambia) */
  function nomSobre(n) {
    var orig = String(n || '').trim(), s = orig.replace(/^sobres?\s+(de\s+)?/i, '').trim();
    if (!s) return orig;
    if (s !== s.toUpperCase()) return s;   // ya viene con mayúsculas y minúsculas: se respeta
    return s.split(/(\s+)/).map(function (w, i) {
      if (/^\s+$/.test(w) || !w) return w;
      var up = w.toUpperCase(), lo = w.toLowerCase();
      if (/\d/.test(w) || SIGLAS.test(up.replace(/[^A-ZÑ]/g, '')) || !/[AEIOUÁÉÍÓÚÜ]/.test(up)) return up;
      if (i > 0 && /^(de|del|la|las|el|los|y|e|o|para|en|con|a|al)$/.test(lo)) return lo;
      return lo.charAt(0).toUpperCase() + lo.slice(1);
    }).join('');
  }
  var ICONOS_SOBRE = [
    [/venta|negocio|emprend/, '💼'], [/camara|foto/, '📷'], [/reloj/, '⌚'], [/celular|telefono|iphone|samsung/, '📱'],
    [/super|mercado|abarrot|comida|pulperia|despensa/, '🛒'], [/fruta|verdura|feria|aguacate/, '🥑'],
    [/ingles|idioma|clase|curso|libro|estudio|tutor/, '📚'], [/colegio|escuela|kinder|guarderia|universidad|matricula|uniforme/, '🎒'],
    [/tarjeta|credix|visa|master|amex/, '💳'], [/casa|hipoteca|prestamo|alquiler|renta|vivienda|condominio/, '🏠'],
    [/gasolina|combustible|carro|auto\b|vehiculo|marchamo|riteve|taller|moto|peaje|parqueo|transporte|uber|bus\b|taxi/, '🚗'],
    [/ejercicio|gym|gimnasio|karate|deporte|natacion|futbol|crossfit|yoga|zumba/, '🏋️'],
    [/luz|electric|cnfl/, '💡'], [/agua\b|aya/, '💧'], [/internet|cable|iptv|netflix|streaming|spotify|disney|kolbi|claro|liberty|tigo/, '📺'],
    [/ahorro|fondo|inversion|emergencia|imprevisto/, '🐷'], [/salud|medic|farmacia|doctor|dentista|seguro|ccss|optica/, '💊'],
    [/mascota|perro|gato|veterinari/, '🐾'], [/viaje|vacacion|paseo|hotel/, '✈️'], [/ropa|zapato|calzado/, '👕'],
    [/regalo|navidad|cumple/, '🎁'], [/restaurante|salida|cafe|comer/, '🍽️'], [/belleza|pelo|unas|barberia|salon/, '💇'],
    [/impuesto|hacienda|municipal/, '🧾'], [/diezmo|iglesia|donacion|ofrenda/, '🙏'], [/operacion|banco|deuda|bcr|bn\b|bac/, '🏦'],
    [/personal|gastos|varios|otros/, '🙂']
  ];
  function sinTildes(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function iconoSobre(n) { var el = (PREFS().iconosSobre || {})[n]; if (el) return el;   // v2.25.0 (#83): ícono elegido por vos
    var s = sinTildes(n); for (var i = 0; i < ICONOS_SOBRE.length; i++) if (ICONOS_SOBRE[i][0].test(s)) return ICONOS_SOBRE[i][1]; return '✉'; }
  function sobreInfo(nombre, moneda) {
    if (!D || sinServidorSobres()) return null;
    var l = SB().lista.filter(function (s) { return s.nombre === nombre; });
    return l.filter(function (s) { return !moneda || s.moneda === moneda; })[0] || l[0] || null;
  }
  function claseSaldo(s) { return !s ? '' : s.saldo < 0 ? 'rojo' : (s.asignado && s.saldo < s.asignado * 0.2) ? 'amarillo' : 'verde'; }

  // Todas las listas (<select>) se muestran con una hoja propia en vez de la lista de Android.
  // El <select> queda escondido y sigue guardando el valor: el resto de la app no cambia.
  var selVal = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  var selIdx = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
  Object.defineProperty(HTMLSelectElement.prototype, 'value', { configurable: true, get: selVal.get, set: function (v) { selVal.set.call(this, v); if (this._btn) etiquetaSel(this); } });
  Object.defineProperty(HTMLSelectElement.prototype, 'selectedIndex', { configurable: true, get: selIdx.get, set: function (v) { selIdx.set.call(this, v); if (this._btn) etiquetaSel(this); } });
  function esSelSobre(sel) {
    if (sel._esSobre !== undefined) return sel._esSobre;
    var nombres = {}; ((D && D.sobres) || []).forEach(function (s) { nombres[s.nombre] = 1; });
    var con = 0, si = 0;
    Array.prototype.forEach.call(sel.options, function (o) { if (o.value) { con++; if (nombres[o.value]) si++; } });
    return (sel._esSobre = si > 0 && si * 2 >= con);
  }
  function monedaSel(sel) { return sel.getAttribute('data-moneda') || ''; }
  function mejorarSelects() {
    var l = document.querySelectorAll('select:not([data-mej])');
    for (var i = 0; i < l.length; i++) mejorarSel(l[i]);
  }
  function mejorarSel(sel) {
    sel.setAttribute('data-mej', '1');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sel-btn ' + sel.className;
    if (sel.style.cssText) b.style.cssText = sel.style.cssText;
    if (sel.getAttribute('aria-label')) b.setAttribute('aria-label', sel.getAttribute('aria-label'));
    b.setAttribute('aria-haspopup', 'listbox');
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); abrirElegir(sel); });
    sel.classList.add('sel-oculto');
    sel.parentNode.insertBefore(b, sel.nextSibling);
    sel._btn = b;
    sel.addEventListener('change', function () { etiquetaSel(sel); });
    etiquetaSel(sel);
  }
  function etiquetaSel(sel) {
    var b = sel._btn; if (!b) return;
    var o = sel.options[selIdx.get.call(sel)], h;
    b.disabled = sel.disabled;
    if (!o) h = '<span class="sel-txt suave">Elegí…</span>';
    else if (esSelSobre(sel) && o.value && o.value.indexOf('__') !== 0) {
      var s = sobreInfo(o.value, monedaSel(sel));
      h = '<span class="sel-ic">' + iconoSobre(o.value) + '</span><span class="sel-txt">' + esc(nomSobre(o.value)) + '</span>' +
        (s && !b.classList.contains('sel-mini') ? '<span class="sel-saldo ' + claseSaldo(s) + '">' + esc(txt(s.saldo, s.moneda)) + '</span>' : '');
    } else h = '<span class="sel-txt' + (o.value ? '' : ' suave') + '">' + esc(o.text) + '</span>';
    b.innerHTML = h + '<span class="sel-flecha" aria-hidden="true">▾</span>';
  }
  var elegirSel = null;
  function tituloSel(sel) {
    if (sel.getAttribute('data-titulo')) return sel.getAttribute('data-titulo');
    if (esSelSobre(sel)) return 'Elegí el sobre';
    var lab = sel.closest('label'), sp = lab && lab.querySelector('span');
    var t = (sp && sp.textContent) || sel.getAttribute('aria-label') || '';
    return t.replace(/\s*\(.*\)\s*$/, '').trim() || 'Elegí una opción';
  }
  function abrirElegir(sel) {
    if (sel.disabled) return;
    elegirSel = sel;
    var sobre = esSelSobre(sel), mon = monedaSel(sel), actual = sel.value;
    var ops = Array.prototype.map.call(sel.options, function (o, i) { return { i: i, v: o.value, t: o.text, dis: o.disabled }; });
    var fila = function (op) {
      var real = op.v && op.v.indexOf('__') !== 0;
      var s = sobre && real ? sobreInfo(op.v, mon) : null, nombre = sobre && real ? nomSobre(op.v) : op.t;
      var ic = sobre ? (real ? iconoSobre(op.v) : /sin sobre/i.test(op.t) ? '💳' : '—') : '';
      return '<button type="button" class="el-fila' + (op.v === actual ? ' on' : '') + '"' + (op.dis ? ' disabled' : '') + ' data-q="' + esc(sinTildes(nombre + ' ' + op.v)) + '" onclick="App.elegir(' + op.i + ')">' +
        (ic ? '<span class="el-ic">' + ic + '</span>' : '') + '<span class="el-nom">' + esc(sobre && !real ? op.t.replace(/^💳\s*/, '') : nombre) + '</span>' +
        (s ? '<b class="el-saldo ' + claseSaldo(s) + '">' + esc(txt(s.saldo, s.moneda)) + '</b>' : '') + (op.v === actual ? '<span class="el-ok">✓</span>' : '') + '</button>';
    };
    var muchos = ops.length > 7, h = '';
    if (sobre) {
      var reales = ops.filter(function (o) { return o.v && o.v.indexOf('__') !== 0; }), vacios = ops.filter(function (o) { return !o.v || o.v.indexOf('__') === 0; });
      if (muchos) {
        var uso = {}; (D.sobresMov || []).forEach(function (x) { if (x.sobre) uso[x.sobre] = (uso[x.sobre] || 0) + 1; });
        var top = reales.filter(function (o) { return uso[o.v]; }).sort(function (a, b) { return uso[b.v] - uso[a.v]; }).slice(0, 3);
        if (top.length) h += '<div class="el-sec">MÁS USADOS</div>' + top.map(fila).join('');
        h += '<div class="el-sec">TODOS (A–Z)</div>';
      }
      h += reales.slice().sort(function (a, b) { return nomSobre(a.v).localeCompare(nomSobre(b.v), 'es'); }).map(fila).join('');
      if (vacios.length) h += '<div class="el-sep"></div>' + vacios.map(fila).join('');
    } else h = ops.map(fila).join('');
    var cont = $('elegir');
    if (!cont) { cont = document.createElement('div'); cont.id = 'elegir'; cont.className = 'elegir-velo'; cont.addEventListener('click', function (e) { if (e.target === cont) cerrarElegir(); }); document.body.appendChild(cont); }
    cont.innerHTML = '<div class="elegir" role="listbox"><div class="asa"></div><div class="el-cab"><b>' + esc(tituloSel(sel)) + '</b><button type="button" class="el-x" aria-label="Cerrar" onclick="App.cerrarElegir()">×</button></div>' +
      (muchos ? '<label class="el-buscar"><span aria-hidden="true">🔍</span><input id="el-q" type="search" autocomplete="off" placeholder="' + (sobre ? 'Buscar sobre…' : 'Buscar…') + '" oninput="App.buscarElegir(this.value)"></label>' : '') +
      '<div class="el-lista" id="el-lista">' + h + '<div class="el-nada suave" id="el-nada" hidden>No hay resultados</div></div></div>';
    cont.classList.add('abierto');
    var on = cont.querySelector('.el-fila.on'); if (on && on.scrollIntoView && !muchos) on.scrollIntoView({ block: 'nearest' });
  }
  function buscarElegir(q) {
    q = sinTildes(q).trim();
    var n = 0, filas = document.querySelectorAll('#el-lista .el-fila');
    Array.prototype.forEach.call(filas, function (f) { var ok = !q || f.getAttribute('data-q').indexOf(q) >= 0; f.hidden = !ok; if (ok) n++; });
    Array.prototype.forEach.call(document.querySelectorAll('#el-lista .el-sec, #el-lista .el-sep'), function (e) { e.hidden = !!q; });
    if (q) {   // al buscar, no repetir los "más usados"
      var vistos = {}; Array.prototype.forEach.call(filas, function (f) { if (f.hidden) return; var k = f.getAttribute('onclick'); if (vistos[k]) { f.hidden = true; n--; } vistos[k] = 1; });
    }
    $('el-nada').hidden = n > 0;
  }
  function elegir(i) {
    var sel = elegirSel; cerrarElegir(); if (!sel) return;
    if (selIdx.get.call(sel) !== i) { sel.selectedIndex = i; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function cerrarElegir() { var c = $('elegir'); if (c) { c.classList.remove('abierto'); c.innerHTML = ''; } elegirSel = null; }
  var mejorarPend = false;
  if (typeof MutationObserver !== 'undefined') new MutationObserver(function () {
    if (mejorarPend) return; mejorarPend = true;
    (window.requestAnimationFrame || setTimeout)(function () { mejorarPend = false; mejorarSelects(); });
  }).observe(document.documentElement, { childList: true, subtree: true });

  function opcionesSobre(moneda, sel, conSaldo) {
    var sb = SB();
    return sb.lista.filter(function (s) { return s.moneda === moneda; }).map(function (s) {
      return '<option value="' + esc(s.nombre) + '"' + (s.nombre === sel ? ' selected' : '') + '>' + esc(nomSobre(s.nombre)) + (conSaldo ? ' · ' + txt(s.saldo, s.moneda) : '') + '</option>';
    }).join('');
  }
  function formAsignar(fila) {
    if (fila < 0) return toast('Se está guardando en Google; en unos segundos lo podés asignar.');
    var m = movPorFila(fila); if (!m) return;
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0];
    if (!p) return toast('Este movimiento ya está asignado.');
    var primero = sobreTarjetas() || ((SB().lista.filter(function (s) { return s.moneda === m.moneda; })[0] || {}).nombre) || '';
    asig = { fila: fila, falta: p.falta, sentido: p.sentido, moneda: m.moneda, modo: 'sobre', tarjeta: !!p.tarjeta, reservado: p.reservadoUsado || 0, filas: [{ sobre: primero, monto: p.falta }], items: [], manual: true };
    if (m.tipo === 'Pago de tarjeta') {   // v2.4 (P2): las compras de la tarjeta sin sobre, marcadas solas hasta donde alcance el pago
      var acum = 0;
      asig.items = comprasDelPago(m).map(function (it) {
        it.sobre = sugerirSobre(it.mov); it.on = acum + it.monto <= p.falta + 0.01; if (it.on) acum += it.monto; return it;
      });
      asig.manual = !asig.items.length;
      asig.filas = [{ sobre: asig.items.length ? '' : primero, monto: Math.max(0, Math.round((p.falta - acum) * 100) / 100) }];
    }
    var h = '<div class="suave chico">' + esc(m.tipo) + ' · ' + fechaCorta(m.fecha) + (m.cuenta ? ' · ' + esc(etiquetaCuenta(m.cuenta)) : '') + '</div>' +
      '<h2>' + esc(m.comercio || m.tipo) + '</h2><div class="grande ' + (p.sentido === 'entra' ? 'verde' : 'rojo') + '" style="font-size:28px;font-weight:800">' + (p.sentido === 'entra' ? '+' : '−') + din(m.tipo === 'Pago de tarjeta' ? m.monto : p.falta, m.moneda) + '</div>' +
      (m.nota ? '<div class="suave chico">' + esc(m.nota) + '</div>' : '') + bannerCobro(m) +
      planesPorUsar().filter(function (x) { return x.mov.fila === fila; }).map(function (x) { return '<button class="btn" style="margin-top:10px" onclick="App.usarPlan(\'' + x.plan.id + '\',' + fila + ')">📋 Usar el plan que guardaste (' + txt(x.plan.total, 'CRC') + ')</button>'; }).join('') + '<div id="as-cuerpo"></div>';
    abrir(h);
    pintarAsignar();
  }
  function pintarAsignar() {
    var m = movPorFila(asig.fila), h = '';
    var radio = function (val, txtOp, extra) {
      return '<label class="op' + (asig.modo === val ? ' on' : '') + '"><input type="radio" name="as-modo" value="' + val + '"' + (asig.modo === val ? ' checked' : '') + ' onchange="App.asigModo(\'' + val + '\')">' + txtOp + (extra || '') + '</label>';
    };
    if (m.tipo === 'Pago de tarjeta') {
      var mon = m.moneda, marc = p2Marcado(), resto = p2Resto();
      if (asig.reservado) h += '<div class="aviso-ok"><b>✓ ' + esc(txt(asig.reservado, mon)) + ' ya cubiertos</b> <span class="suave">· compras que ya asignaste a sus sobres</span></div>';
      if (asig.items.length) {
        h += '<div class="suave chico fuerte" style="margin-top:12px">COMPRAS DE ESTA TARJETA SIN SOBRE</div>' +
          '<div class="suave chico">Marcá las que paga este pago; cada una sale de su sobre.</div><div class="p2-lista">' +
          asig.items.map(function (it, i) {
            return '<div class="p2-fila' + (it.on ? ' on' : '') + '"><label class="p2-check"><input type="checkbox"' + (it.on ? ' checked' : '') + ' onchange="App.p2Marcar(' + i + ',this.checked)" aria-label="Pagar ' + esc(it.comercio) + '"></label>' +
              '<div class="p2-info"><b class="p2-nom">' + esc(it.comercio) + '</b><span class="suave chico">' + fechaCorta(it.mov.fecha) + (it.tipo === 'sinsobre' ? ' · estaba sin sobre' : '') + '</span>' +
              '<select class="sel-mini' + (it.sobre ? '' : ' falta') + '" data-titulo="Sobre para ' + esc(it.comercio) + '" onchange="App.p2Sobre(' + i + ',this.value)"><option value="">Elegí sobre</option>' + opcionesSobre(mon, it.sobre, true) + '</select></div>' +
              '<b class="p2-monto">' + esc(txt(it.monto, mon)) + '</b></div>';
          }).join('') + '</div>';
        if (marc > asig.falta + 0.01) h += '<div class="suave chico" style="margin-top:6px">Marcaste ' + esc(txt(marc - asig.falta, mon)) + ' más que el pago: eso queda reservado para el próximo pago.</div>';
      }
      if (asig.manual) {
        h += '<div class="suave chico fuerte" style="margin-top:12px">' + (asig.items.length ? 'LO QUE FALTA (INTERESES, COMISIONES…), ¿DE QUÉ SOBRES?' : '¿DE QUÉ SOBRES SALIÓ?') + '</div>' +
          '<div class="chips" style="margin:6px 0">' + (sobreTarjetas() ? '<button class="chip" onclick="App.asigTodo()">Todo de ' + esc(nomSobre(sobreTarjetas())) + '</button>' : '') +
          '<button class="chip" onclick="App.asigTodo(\'\')">💳 Todo sin sobre</button></div>' +
          filasSobresHtml(mon);
      }
      h += '<div id="p2-barra">' + p2Barra() + '</div>';
      var sinSobre = asig.items.some(function (it) { return it.on && !it.sobre; });
      if (sinSobre || (!asig.manual && resto > 0.005)) h += '<div class="chips" style="margin-top:8px;flex-wrap:wrap">' +
        (sinSobre ? '<button class="chip" onclick="App.p2Sugerir()">✨ Sugerir sobres</button>' : '') +
        (!asig.manual && resto > 0.005 ? '<button class="chip" onclick="App.p2Manual()">Repartir ' + esc(txt(resto, mon)) + ' a mano</button>' : '') + '</div>';
    } else if (asig.sentido === 'entra') {
      h += '<div class="suave chico fuerte" style="margin-top:10px">¿A DÓNDE VA ESTE DINERO?</div>' +
        radio('sobre', 'Meter en un sobre', asig.modo === 'sobre' ? '<select id="as-sobre" onclick="event.stopPropagation()">' + opcionesSobre(m.moneda, null, true) + '</select>' : '') +
        (sobreTarjetas() ? radio('tarjetas', 'Para pagar tarjetas', '<span class="suave chico"> (sobre ' + esc(sobreTarjetas()) + ')</span>') : '') +
        radio('repartir', 'Repartir en varios sobres') +
        radio('ninguno', 'Dejar en la cuenta (sin sobre)');
    } else {
      var personas = C.meDeben(D).personas.map(function (x) { return x.nombre; });
      D.movimientos.forEach(function (x) { if (x.para && personas.indexOf(x.para) < 0) personas.push(x.para); });
      h += '<div class="suave chico fuerte" style="margin-top:10px">¿CÓMO QUERÉS CONTARLA?</div>' +
        radio('sobre', '<span><b>✉ De un sobre</b><br><span class="suave chico">' + (asig.tarjeta ? 'El sobre baja ahora y queda reservado para pagar la tarjeta' : 'La plata sale del sobre que elijás') + '</span></span>',
          asig.modo === 'sobre' ? '<select id="as-sobre" onclick="event.stopPropagation()">' + opcionesSobre(m.moneda, asig.filas[0].sobre, true) + '</select>' : '') +
        radio('varios', '<span><b>✉ De varios sobres</b><br><span class="suave chico">Parte de un sobre y parte de otro</span></span>',
          asig.modo === 'varios' ? '<div class="campos-op" onclick="event.stopPropagation()">' + filasSobresHtml(m.moneda) + '<div id="p2-barra">' + p2Barra() + '</div></div>' : '') +
        radio('ninguno', '<span><b>💳 Mía, sin sobre</b><br><span class="suave chico">Cuenta como gasto tuyo, pero no toca ningún sobre' + (asig.tarjeta ? '; se decide al pagar la tarjeta' : '') + '</span></span>') +
        radio('otro', '<span><b>🤝 Para otra persona</b><br><span class="suave chico">No es gasto tuyo ni toca sobres. Queda en «Me deben»</span></span>',
          asig.modo === 'otro' ? '<div class="campos-op" onclick="event.stopPropagation()"><label class="campo compacto"><span>¿Quién te la debe?</span><input id="as-para" list="as-personas" placeholder="Ej. Mamá" autocomplete="off"></label>' +
            '<datalist id="as-personas">' + personas.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
            '<label class="campo compacto"><span>Nota (opcional)</span><input id="as-nota" placeholder="Ej. Regalo de cumpleaños"></label></div>' : '');
    }
    if (m.tipo !== 'Pago de tarjeta' && asig.modo !== 'repartir' && asig.modo !== 'otro' && asig.modo !== 'varios') {
      h += '<label class="campo compacto"><span>Monto</span><input id="as-monto" data-dinero inputmode="decimal" value="' + esc(String(Math.round(asig.falta * 100) / 100).replace('.', ',')) + '"></label>';
      if ((asig.modo === 'sobre' || asig.sentido === 'sale') && m.comercio) h += '<label class="check"><input type="checkbox" id="as-recordar"> Recordar para «' + esc(m.comercio) + '»</label>';
    }
    h += '<div class="acciones"><button class="btn" id="as-ok" onclick="App.guardarAsignar()">' + (asig.modo === 'repartir' ? 'Ir a repartir' : 'Asignar') + '</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>';
    $('as-cuerpo').innerHTML = h;
    formatearMontos();
  }
  function asigModo(v) {
    if (v === 'varios' && asig.modo !== 'varios') {   // v2.4.1: dos filas; la segunda se llena sola
      var m = movPorFila(asig.fila), uno = ($('as-sobre') && $('as-sobre').value) || asig.filas[0].sobre;
      var otro = SB().lista.filter(function (s) { return s.moneda === m.moneda && s.nombre !== uno; })[0];
      asig.filas = [{ sobre: uno, monto: Math.round(asig.falta * 100) / 100 }, { sobre: otro ? otro.nombre : '', monto: 0 }];
    }
    asig.modo = v; pintarAsignar();
  }
  function asigTodo(s) { asig.filas = [{ sobre: s === '' ? '' : sobreTarjetas(), monto: Math.round(p2Resto() * 100) / 100 }]; pintarAsignar(); }
  function filasSobresHtml(mon) {
    return asig.filas.map(function (f, i) {
            return '<div class="fila-sobre"><select onchange="App.asigFila(' + i + ',\'sobre\',this.value)">' + opcionesSobre(mon, f.sobre, true) +
              '<option value=""' + (f.sobre === '' ? ' selected' : '') + '>💳 Sin sobre</option></select>' +
              '<input data-dinero inputmode="decimal" value="' + esc(String(f.monto).replace('.', ',')) + '" oninput="App.asigFila(' + i + ',\'monto\',this.value)">' +
              (asig.filas.length > 1 ? '<button class="x" aria-label="Quitar" onclick="App.asigQuitar(' + i + ')">×</button>' : '') + '</div>';
          }).join('') +
          (asig.filas.length > 1 ? '<div class="suave chico" style="margin-top:4px">La última fila se llena sola con lo que falta.</div>' : '') +
          '<button class="btn sec chico" style="justify-content:center;margin-top:6px" onclick="App.asigAgregar()">+ Otro sobre</button>';
  }
  function sumaFilas(hasta) { return asig.filas.reduce(function (a, f, j) { return a + (hasta === undefined || j < hasta ? (C.leerNumero(f.monto) || 0) : 0); }, 0); }
  function asigFila(i, k, v) {
    asig.filas[i][k] = v; if (k === 'sobre') return;
    var ult = asig.filas.length - 1;
    if (i < ult) {   // v2.4: la última fila se llena sola con lo que falta
      var r = Math.max(0, Math.round((p2Resto() - sumaFilas(ult)) * 100) / 100);
      asig.filas[ult].monto = r;
      var ins = document.querySelectorAll('#as-cuerpo .fila-sobre input'); if (ins[ult]) { ins[ult].value = String(r).replace('.', ','); formatearMontos(); }
    }
    var b = $('p2-barra'); if (b) b.innerHTML = p2Barra();
  }
  function asigAgregar() {
    var m = movPorFila(asig.fila), otro = SB().lista.filter(function (s) { return s.moneda === m.moneda && !asig.filas.some(function (f) { return f.sobre === s.nombre; }); })[0];
    asig.filas.push({ sobre: otro ? otro.nombre : asig.filas[0].sobre, monto: Math.max(0, Math.round((p2Resto() - sumaFilas()) * 100) / 100) });
    pintarAsignar();
  }
  // ---- v2.4 (P2): un pago de tarjeta repartido por compras
  /** Compras de la tarjeta que todavía no salieron de un sobre, hasta la fecha del pago */
  function comprasDelPago(m) {
    var sb = SB(), fPago = new Date(m.fecha), mon = m.moneda === 'USD' ? 'USD' : 'CRC', pend = {}, previo = null;
    sb.pendientes.forEach(function (p) { pend[p.mov.fila] = p; });
    D.movimientos.forEach(function (x) { if (x.tipo === 'Pago de tarjeta' && x.cuenta === m.cuenta && x.fila !== m.fila && x.fecha && new Date(x.fecha) < fPago && (!previo || new Date(x.fecha) > previo)) previo = new Date(x.fecha); });
    return D.movimientos.filter(function (x) {
      return x.tipo === 'Gasto' && x.cuenta === m.cuenta && (x.moneda === 'USD' ? 'USD' : 'CRC') === mon && !x.para && x.fecha && new Date(x.fecha) <= fPago && (!sb.desde || new Date(x.fecha) >= sb.desde);
    }).map(function (x) {
      var p = pend[x.fila];
      if (p) return { fila: x.fila, mov: x, comercio: x.comercio || 'Compra', monto: Math.round(p.falta * 100) / 100, tipo: 'pend', grupos: [] };
      var filas = sb.porMov[x.fila] || [];
      if (!filas.length || x.sobre || filas.some(function (f) { return f.sobre; })) return null;   // ya tiene sobre
      if (previo && new Date(x.fecha) <= previo) return null;   // "sin sobre" de antes del pago anterior
      var g = {}; filas.forEach(function (f) { if (f.grupo) g[f.grupo] = 1; });
      return { fila: x.fila, mov: x, comercio: x.comercio || 'Compra', monto: x.monto, tipo: 'sinsobre', grupos: Object.keys(g) };
    }).filter(Boolean).sort(function (a, b) { return new Date(a.mov.fecha) - new Date(b.mov.fecha); });
  }
  /** Sobre sugerido: el último que usaste para ese comercio; si no, el más usado para esa categoría */
  function sugerirSobre(x) {
    var mon = x.moneda === 'USD' ? 'USD' : 'CRC', sb = SB(), existe = {};
    sb.lista.forEach(function (s) { if (s.moneda === mon) existe[s.nombre] = 1; });
    var com = sinTildes(x.comercio).trim(), mejor = null, fMejor = 0, porCat = {};
    D.movimientos.forEach(function (y) {
      if (y.fila === x.fila) return;
      var nombres = (sb.porMov[y.fila] || []).filter(function (f) { return f.sobre && existe[f.sobre]; }).map(function (f) { return f.sobre; });
      if (!nombres.length && y.sobre && existe[y.sobre]) nombres = [y.sobre];
      if (!nombres.length) return;
      var f = new Date(y.fecha).getTime() || 0;
      if (com && sinTildes(y.comercio).trim() === com && f >= fMejor) { mejor = nombres[0]; fMejor = f; }
      if (x.categoria && y.categoria === x.categoria) porCat[nombres[0]] = (porCat[nombres[0]] || 0) + 1;
    });
    if (mejor) return mejor;
    var cats = Object.keys(porCat).sort(function (a, b) { return porCat[b] - porCat[a]; });
    return cats[0] || '';
  }
  function p2Marcado() { return asig.items.reduce(function (a, it) { return a + (it.on ? it.monto : 0); }, 0); }
  function p2Resto() { return Math.max(0, asig.falta - p2Marcado()); }
  function p2Barra() {
    var m = movPorFila(asig.fila), total = m.monto;
    var antes = Math.max(0, total - asig.falta - asig.reservado);   // lo que ya estaba asignado
    var hecho2 = Math.min(total, antes + asig.reservado + Math.min(p2Marcado(), asig.falta) + (asig.manual ? sumaFilas() : 0));
    var falta = Math.max(0, Math.round((total - hecho2) * 100) / 100), ok = falta < 0.01;
    return '<div class="barra" style="height:10px;margin-top:14px"><i style="width:' + Math.round(hecho2 / total * 100) + '%;background:var(--positivo)"></i></div>' +
      '<div class="fila chico" style="margin-top:6px"><span class="suave">Repartido ' + esc(txt(hecho2, m.moneda)) + ' de ' + esc(txt(total, m.moneda)) + '</span>' +
      '<b id="as-falta" style="color:' + (ok ? 'var(--positivo)' : 'var(--acento)') + '">' + (ok ? 'Listo ✓' : 'Falta ' + esc(txt(falta, m.moneda))) + '</b></div>';
  }
  function p2Marcar(i, on) { asig.items[i].on = !!on; if (!asig.manual) asig.filas[0].monto = Math.round(p2Resto() * 100) / 100; else { var ult = asig.filas.length - 1; asig.filas[ult].monto = Math.max(0, Math.round((p2Resto() - sumaFilas(ult)) * 100) / 100); } pintarAsignar(); }
  function p2Sobre(i, v) { asig.items[i].sobre = v; if (v && !asig.items[i].on) asig.items[i].on = true; pintarAsignar(); }
  function p2Sugerir() {
    var sin = [];
    asig.items.forEach(function (it) { if (it.on && !it.sobre) { it.sobre = sugerirSobre(it.mov); if (!it.sobre) sin.push(it.comercio); } });
    pintarAsignar();
    if (sin.length) toast('No encontré sobre para ' + sin.join(', ') + '. Elegilo vos.');
  }
  function p2Manual() { asig.manual = true; asig.filas = [{ sobre: sobreTarjetas() || '', monto: Math.round(p2Resto() * 100) / 100 }]; pintarAsignar(); }
  function asigQuitar(i) { asig.filas.splice(i, 1); pintarAsignar(); }
  function guardarPagoTarjeta(m, g) {
    var marcadas = asig.items.filter(function (it) { return it.on; }), lista = [], suma = 0;
    var sinSobre = marcadas.filter(function (it) { return !it.sobre; })[0];
    if (sinSobre) return toast('Elegí el sobre de ' + sinSobre.comercio + '.');
    marcadas.forEach(function (it) { lista.push({ fecha: fechaSobre(it.mov), sobre: it.sobre, monto: -it.monto, tipo: 'Compra con tarjeta', movimiento: it.fila, grupo: g, nota: it.comercio }); });
    if (asig.manual) {
      var dup = {}, rep2 = false;
      asig.filas.forEach(function (f) {
        var v = C.leerNumero(f.monto) || 0; if (v <= 0) return;
        if (dup[f.sobre]) rep2 = true; dup[f.sobre] = 1; suma += v;
        lista.push({ fecha: fechaSobre(m), sobre: f.sobre, monto: -v, tipo: 'Pago tarjeta', movimiento: m.fila, grupo: g, nota: m.comercio || '' });
      });
      if (rep2) return toast('Hay un sobre repetido.');
      if (suma > p2Resto() + 0.01) return toast('Asignaste más de lo que falta (' + txt(p2Resto(), m.moneda) + ').');
    }
    if (!lista.length) return toast(asig.items.length ? 'Marcá al menos una compra.' : 'Escribí cuánto salió de cada sobre.');
    marcadas.forEach(function (it) { it.grupos.forEach(function (gr) { encolar('eliminarGrupoSobres', [gr], 'Quitar «sin sobre» de ' + it.comercio); }); });
    var total = lista.reduce(function (s, x) { return s + Math.abs(x.monto); }, 0);
    encolar('guardarSobresMov', [lista], 'Pago ' + (m.comercio || 'de tarjeta') + ': ' + (marcadas.length ? marcadas.length + ' compras' : '') + (marcadas.length && suma ? ' + ' : '') + (suma ? lista.length - marcadas.length + ' sobres' : '') + ' · ' + txt(total, m.moneda));
    hecho('✅ Pago repartido');
  }
  function guardarAsignar() {
    var m = movPorFila(asig.fila), g = grupoNuevo(), filas = [];
    if (asig.modo === 'repartir') { cerrar(); return irReparto(asig.fila); }
    if (asig.modo === 'otro') {
      var para = val('as-para').trim(), nota = val('as-nota').trim();
      if (!para) return toast('Escribí quién te la debe.');
      encolar('marcarMovimiento', [m.fila, 'Para otra persona', para, { monto: m.monto }], 'Para ' + para + ': ' + (m.comercio || 'compra') + ' · ' + txt(m.monto, m.moneda));
      if (nota) encolar('marcarMovimiento', [m.fila, 'Nota', nota, { monto: m.monto }], 'Nota: ' + nota);
      return hecho('🤝 Anotado en «Me deben»: ' + para);
    }
    if (m.tipo === 'Pago de tarjeta') return guardarPagoTarjeta(m, g);
    if (asig.modo === 'varios') {
      var lv = [], sv = 0, dupv = {}, repv = false;
      asig.filas.forEach(function (f) {
        var v = C.leerNumero(f.monto) || 0; if (v <= 0) return;
        if (dupv[f.sobre]) repv = true; dupv[f.sobre] = 1; sv += v;
        lv.push({ fecha: fechaSobre(m), sobre: f.sobre, monto: -v, tipo: !f.sobre ? 'Sin sobre' : asig.tarjeta ? 'Compra con tarjeta' : 'Gasto', movimiento: m.fila, grupo: g, nota: m.comercio || '' });
      });
      if (!lv.length) return toast('Escribí cuánto salió de cada sobre.');
      if (repv) return toast('Hay un sobre repetido.');
      if (sv > asig.falta + 0.01) return toast('Asignaste más que el movimiento (' + txt(asig.falta, m.moneda) + ').');
      encolar('guardarSobresMov', [lv], 'Asignar ' + (m.comercio || m.tipo) + ' → ' + lv.map(function (x) { return x.sobre || 'sin sobre'; }).join(', ') + ' · ' + txt(sv, m.moneda));
      return hecho('✅ Repartido en ' + lv.length + ' sobres');
    }
    {
      var monto = C.leerNumero(val('as-monto'));
      if (!monto || monto <= 0) return toast('Escribí el monto.');
      if (monto > asig.falta + 0.01) return toast('El monto es mayor que lo que falta asignar (' + txt(asig.falta, m.moneda) + ').');
      var sobre = asig.modo === 'tarjetas' ? sobreTarjetas() : asig.modo === 'ninguno' ? '' : val('as-sobre');
      if (!sobre && asig.sentido === 'sale') asig.modo = 'ninguno';
      filas.push({ sobre: sobre, monto: asig.sentido === 'entra' ? monto : -monto });
    }
    var tipo = m.tipo === 'Pago de tarjeta' ? 'Pago tarjeta' : asig.modo === 'ninguno' ? 'Sin sobre' : asig.sentido === 'entra' ? 'Asignación' : asig.tarjeta ? 'Compra con tarjeta' : 'Gasto';
    var lista = filas.map(function (f) { return { fecha: fechaSobre(m), sobre: f.sobre, monto: f.monto, tipo: tipo, movimiento: m.fila, grupo: g, nota: m.comercio || '' }; });
    var recordar = $('as-recordar') && $('as-recordar').checked && lista[0].sobre;
    var b = $('as-ok');
    var destino = lista.map(function (x) { return x.sobre || 'sin sobre'; }).join(', ');
    encolar('guardarSobresMov', [lista], 'Asignar ' + (m.comercio || m.tipo) + ' → ' + destino + ' · ' + txt(Math.abs(lista.reduce(function (s, x) { return s + x.monto; }, 0)), m.moneda));
    if (recordar) encolar('guardarReglaSobre', [m.comercio, lista[0].sobre], 'Recordar ' + m.comercio + ' → ' + lista[0].sobre);
    hecho('✅ Asignado' + (lista.length === 1 && lista[0].sobre ? ' a ' + lista[0].sobre : ''));
  }

  // ---- repartir un ingreso
  var rep = null;
  function irReparto(fila) {
    var m = movPorFila(fila), p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0];
    if (!m || !p) return toast('Este ingreso ya está asignado.');
    var r = C.reparto(D, p.falta, m.moneda);
    rep = { fila: fila, monto: p.falta, moneda: m.moneda, ajuste: r.ajuste, filas: r.filas.map(function (f) { return { nombre: f.nombre, monto: f.monto }; }), siempre: r.siempre, guardar: false };
    var ant = C.esSalario(m) ? repartoAnteriorSalario(m) : null;   // v2.5: el salario empieza con lo que repartiste la vez anterior
    if (ant) {
      rep.ajuste = null; rep.salario = ant.fecha;
      rep.filas.forEach(function (f) { f.monto = Math.round((ant.por[f.nombre] || 0) * 100) / 100; });
      rep.siempre = rep.filas.reduce(function (a, f) { return a + f.monto; }, 0);
    }
    rep.filas.forEach(function (f) { var s = D.sobres.filter(function (x) { return x.nombre === f.nombre; })[0]; f.base = f.nombre === rep.ajuste ? (s ? Number(s.asignado) || 0 : 0) : f.monto; });
    ir('reparto');
  }
  function repSuma() { return rep.filas.reduce(function (a, f) { return a + (Number(f.monto) || 0); }, 0); }
  function repRecalcular() {
    if (!rep.ajuste) return;
    var otros = rep.filas.reduce(function (a, f) { return a + (f.nombre === rep.ajuste ? 0 : (Number(f.monto) || 0)); }, 0);
    rep.filas.forEach(function (f) { if (f.nombre === rep.ajuste) f.monto = Math.round((rep.monto - otros) * 100) / 100; });
  }
  function pReparto() {
    if (!rep) { pantalla = 'sobres'; return pintar(); }
    var m = movPorFila(rep.fila), mon = rep.moneda;
    var h = cabSimple('Repartir', esc((m && m.comercio) || 'Ingreso') + ' · ' + fechaCorta(m && m.fecha), 'App.ir(\'porasignar\')');
    var dif = rep.monto - rep.siempre;
    h += '<div class="hero"><span class="et" style="font-size:13px;font-weight:600">Entró</span><div class="grande">' + din(rep.monto, mon) + '</div>' +
      '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">' + (rep.salario ? 'Tu reparto del salario anterior (' + fechaCorta(rep.salario) + ')' : 'Tu reparto de siempre') + '</span><b>' + din(rep.siempre, mon) + '</b></div>' +
      '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Diferencia' + (rep.ajuste ? ' → ' + esc(rep.ajuste) : '') + '</span><b style="color:var(--acento)">' + (dif >= 0 ? '+' : '−') + din(Math.abs(dif), mon) + '</b></div></div>';
    var menos = dif < -0.01;   // v2.35.0 (#101): entró menos → elegir de dónde se rebaja
    if (menos) h += '<div class="aviso-sal" id="rep-menos"><b>Entró ' + txt(-dif, mon) + ' menos</b><div class="suave chico">Elegí abajo de cuál sobre rebajarlo, o bajá un poco a todos.</div>' +
      '<button class="btn sec" style="margin-top:10px" onclick="App.repParejo()">' + (rep.parejo ? '✓ ' : '') + 'Bajar parejo entre todos</button></div>';
    h += '<label class="campo compacto" style="margin-top:0"><span>' + (menos ? '¿De cuál sobre rebajo la diferencia?' : 'Sobre de ajuste (recibe o cubre la diferencia)') + '</span><select onchange="App.repAjuste(this.value)"><option value="">— Ninguno —</option>' +
      rep.filas.map(function (f) { return '<option' + (f.nombre === rep.ajuste ? ' selected' : '') + '>' + esc(f.nombre) + '</option>'; }).join('') + '</select></label>';
    h += '<div class="caja" style="gap:0">' + rep.filas.map(function (f, i) {
      var aj = f.nombre === rep.ajuste;
      return '<div class="fila-rep' + (aj ? ' aj' : '') + '"><span>' + iconoSobre(f.nombre) + ' ' + esc(nomSobre(f.nombre)) + (aj ? ' <span class="pill" style="font-size:10px;padding:2px 6px">AJUSTE</span>' : '') + '</span>' +
        '<input data-dinero inputmode="decimal" value="' + esc(String(f.monto).replace('.', ',')) + '"' + (aj ? ' readonly' : ' oninput="App.repCambio(' + i + ',this.value)"') + '></div>';
    }).join('') + '</div>';
    var falta = rep.monto - repSuma();
    h += '<div class="fila"><span class="suave">Por repartir</span><b id="rep-falta" style="color:' + (Math.abs(falta) < 0.01 ? 'var(--positivo)' : 'var(--acento)') + '">' + txt(falta, mon) + (Math.abs(falta) < 0.01 ? ' ✓' : '') + '</b></div>' +
      (rep.salario ? '<button class="btn sec chico" style="margin-top:8px" onclick="App.repCero()">Empezar de cero</button>' : '') +
      '<label class="check"><input type="checkbox" id="rep-guardar"' + (rep.guardar ? ' checked' : '') + ' onchange="App.repGuardarCheck(this.checked)"> Guardar estos montos como mi reparto de siempre</label>' +
      '<button class="btn" id="rep-ok" onclick="App.guardarRepartoMov()">Repartir</button>';
    $('p-reparto').innerHTML = h;
  }
  function repCero() { rep.filas.forEach(function (f) { f.monto = f.base = 0; }); rep.ajuste = null; rep.parejo = false; pintar(); }
  /** v2.35.0 (#101): todos los sobres bajan en la misma proporción; los céntimos que sobran van al más grande */
  function repParejo() {
    var t = rep.filas.reduce(function (a, f) { return a + (Number(f.base) || 0); }, 0); if (!(t > 0)) return toast('Poné primero los montos de los sobres.');
    rep.ajuste = null; rep.parejo = true;
    rep.filas.forEach(function (f) { f.monto = Math.round((Number(f.base) || 0) * rep.monto / t); });
    var g = rep.filas.reduce(function (a, f) { return f.monto > a.monto ? f : a; }, rep.filas[0]);
    g.monto = Math.round((g.monto + rep.monto - repSuma()) * 100) / 100; pintar();
  }
  function repCambio(i, v) {
    rep.filas[i].monto = rep.filas[i].base = C.leerNumero(v) || 0; rep.parejo = false;
    repRecalcular();
    var aj = rep.filas.map(function (f) { return f.nombre; }).indexOf(rep.ajuste);
    if (aj >= 0) { var inp = document.querySelectorAll('#p-reparto .fila-rep input')[aj]; if (inp) inp.value = formatoMonto(String(rep.filas[aj].monto).replace('.', ',')); }
    var falta = rep.monto - repSuma(), e = $('rep-falta'), ok = Math.abs(falta) < 0.01;
    if (e) { e.textContent = txt(falta, rep.moneda) + (ok ? ' ✓' : ''); e.style.color = ok ? 'var(--positivo)' : 'var(--acento)'; }
  }
  function repAjuste(n) {
    rep.ajuste = n || null; rep.parejo = false;
    rep.filas.forEach(function (f) { f.monto = Number(f.base) || 0; });   // v2.35.0: al cambiar de sobre, el anterior vuelve a su monto
    repRecalcular(); pintar();
  }
  function guardarRepartoMov() {
    var m = movPorFila(rep.fila), falta = rep.monto - repSuma();
    if (Math.abs(falta) >= 0.01) return toast(falta > 0 ? 'Todavía quedan ' + txt(falta, rep.moneda) + ' por repartir.' : 'Repartiste ' + txt(-falta, rep.moneda) + ' de más.');
    var neg = rep.filas.filter(function (f) { return f.monto < 0; })[0];
    if (neg) return toast('A «' + nomSobre(neg.nombre) + '» no le alcanza para cubrir la diferencia. Elegí otro sobre, bajá otro monto o usá «Bajar parejo».', 5000);
    var g = grupoNuevo();
    var lista = rep.filas.filter(function (f) { return f.monto > 0; }).map(function (f) {
      return { fecha: fechaSobre(m), sobre: f.nombre, monto: f.monto, tipo: 'Reparto', movimiento: rep.fila, grupo: g, nota: m.comercio || '' };
    });
    var guardarSiempre = rep.guardar;
    var base = rep.filas.map(function (f) {
      var s = D.sobres.filter(function (x) { return x.nombre === f.nombre; })[0];
      return { nombre: f.nombre, monto: f.nombre === rep.ajuste ? (s ? s.asignado : 0) : f.monto };
    });
    var ajuste = rep.ajuste;
    encolar('guardarSobresMov', [lista], 'Repartir ' + (m.comercio || 'ingreso') + ' en ' + lista.length + ' sobres · ' + txt(rep.monto, rep.moneda));
    if (guardarSiempre) encolar('guardarReparto', [base, ajuste], 'Guardar reparto de siempre');
    var n = lista.length; rep = null; pantalla = 'sobres';
    hecho('✅ Repartido en ' + n + ' sobres');
  }

  // ---- mover entre sobres
  function formMover(desde) {
    var mon = 'CRC';
    abrir('<h2>Mover entre sobres</h2>' +
      '<div id="mv-disp"></div>' +
      '<label class="campo"><span>De</span><select id="mv-de" onchange="App.mvDisp()">' + opcionesSobre(mon, desde, true) + '</select></label>' +
      '<label class="campo"><span>A</span><select id="mv-a">' + opcionesSobre(mon, sobreTarjetas() && desde !== sobreTarjetas() ? sobreTarjetas() : null, true) + '</select></label>' +
      '<label class="campo"><span>Monto</span><input id="mv-monto" data-dinero inputmode="decimal" placeholder="0"></label>' +
      '<label class="campo"><span>Nota</span><input id="mv-nota" placeholder="Opcional"></label>' +
      '<div class="acciones"><button class="btn" id="mv-ok" onclick="App.guardarMover()">Mover</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    mvDisp();
  }
  /** v2.24.0 (#80): "Disponible en el sobre" arriba + botón Todo (llena el monto con el saldo completo) */
  function lineaDisponible(s, accionTodo) {
    if (!s) return '';
    var hay = s.saldo > 0.005;
    return '<div class="caja disp-sobre" style="flex-direction:row;align-items:center;gap:10px;padding:10px 14px;margin-top:8px"><span style="flex:1"><span class="suave chico" style="display:block">Disponible en el sobre</span>' +
      '<b style="font-size:20px" class="' + (s.saldo < 0 ? 'rojo' : '') + '">' + din(s.saldo, s.moneda) + '</b></span>' +
      (accionTodo ? '<button class="btn sec chico" style="width:auto;padding:8px 16px" onclick="' + accionTodo + '"' + (hay ? '' : ' disabled') + '>Todo</button>' : '') + '</div>';
  }
  function montoInput(n) { return formatoMonto(String(Math.round(n * 100) / 100).replace('.', ',')); }
  function smTodo() { var s = sobreInfo(SOB.nombre); if (!s || !$('sm-monto')) return; $('sm-monto').value = montoInput(s.saldo); smBoton(); }
  function mvDisp() { var b = $('mv-disp'); if (!b) return; b.innerHTML = lineaDisponible(sobreInfo(val('mv-de')), 'App.mvTodo()'); }
  function mvTodo() { var s = sobreInfo(val('mv-de')); if (s && $('mv-monto')) $('mv-monto').value = montoInput(s.saldo); }
  function guardarMover() {
    var de = val('mv-de'), a = val('mv-a'), monto = C.leerNumero(val('mv-monto'));
    if (de === a) return toast('Elegí dos sobres distintos.');
    if (!monto || monto <= 0) return toast('Escribí el monto.');
    var g = grupoNuevo(), f = new Date().toISOString(), nota = val('mv-nota').trim() || ('De ' + de + ' a ' + a);
    var mv = [{ fecha: f, sobre: de, monto: -monto, tipo: 'Mover', grupo: g, nota: nota }, { fecha: f, sobre: a, monto: monto, tipo: 'Mover', grupo: g, nota: nota }];
    encolar('guardarSobresMov', [mv], 'Mover ' + de + ' → ' + a + ' · ' + txt(monto, 'CRC'));
    hecho('✅ Movido ' + txt(monto, 'CRC') + ' a ' + a);
  }

  // ---- limpiar sobres (fin de mes)
  var limpiar = null;
  function pLimpiar() {
    var sb = SB();
    if (!limpiar) {
      limpiar = { destino: sobreTarjetas() || ((sb.lista.filter(function (s) { return s.tipo === 'Ahorro'; })[0] || sb.lista[0] || {}).nombre || ''), sel: {} };
      sb.lista.forEach(function (s) { if (s.tipo === 'Variable' && s.saldo > 0.005) limpiar.sel[s.nombre] = true; });
    }
    var h = cabSimple('Limpiar sobres', nombreMes(mes), 'App.ir(\'sobres\')');
    h += '<div class="suave">Elegí qué sobres vaciar y a dónde va lo que les sobró.</div>';
    var cand = sb.lista.filter(function (s) { return s.moneda === 'CRC' && s.saldo > 0.005 && s.nombre !== limpiar.destino; });
    var total = 0;
    h += '<div class="caja" style="gap:0">' + (cand.length ? cand.map(function (s) {
      var on = !!limpiar.sel[s.nombre]; if (on) total += s.saldo;
      return '<label class="fila-rep"><span><input type="checkbox"' + (on ? ' checked' : '') + ' onchange="App.limpiarSel(\'' + esc(s.nombre).replace(/'/g, '\\\'') + '\',this.checked)" style="width:20px;height:20px;accent-color:var(--relleno);vertical-align:middle;margin-right:8px">' + esc(nomSobre(s.nombre)) +
        (s.tipo !== 'Variable' ? ' <span class="suave chico">(' + esc(s.tipo.toLowerCase()) + ')</span>' : '') + '</span><b>' + din(s.saldo, 'CRC') + '</b></label>';
    }).join('') : '<div class="suave">No hay sobres con saldo para limpiar.</div>') + '</div>';
    h += '<div class="fila"><span>Total a mover</span><b style="font-size:20px;color:var(--acento)">' + din(total, 'CRC') + '</b></div>' +
      '<label class="campo compacto" style="margin-top:0"><span>Mover a</span><select onchange="App.limpiarDestino(this.value)">' + opcionesSobre('CRC', limpiar.destino, false) + '</select></label>' +
      '<button class="btn" id="lp-ok" onclick="App.guardarLimpiar()"' + (total > 0 ? '' : ' disabled') + '>Mover ' + txt(total, 'CRC') + ' a ' + esc(limpiar.destino) + '</button>';
    $('p-limpiar').innerHTML = h;
  }
  function guardarLimpiar() {
    var sb = SB(), g = grupoNuevo(), f = new Date().toISOString(), lista = [], total = 0;
    sb.lista.forEach(function (s) {
      if (limpiar.sel[s.nombre] && s.moneda === 'CRC' && s.saldo > 0.005 && s.nombre !== limpiar.destino) {
        total += s.saldo; lista.push({ fecha: f, sobre: s.nombre, monto: -Math.round(s.saldo * 100) / 100, tipo: 'Limpiar', grupo: g, nota: 'Limpiar sobres → ' + limpiar.destino });
      }
    });
    if (!lista.length) return toast('Elegí al menos un sobre.');
    lista.push({ fecha: f, sobre: limpiar.destino, monto: Math.round(total * 100) / 100, tipo: 'Limpiar', grupo: g, nota: 'Limpiar sobres (' + (lista.length) + ' sobres)' });
    var dest = limpiar.destino;
    encolar('guardarSobresMov', [lista], 'Limpiar sobres → ' + dest + ' · ' + txt(total, 'CRC'));
    limpiar = null; pantalla = 'sobres';
    hecho('✅ ' + txt(total, 'CRC') + ' pasaron a ' + dest);
  }

  // ---- un sobre (editar y ver su mes)
  function formSobre(i, soloEditar) {
    if (i === undefined) {
      return abrir('<h2>Nuevo sobre</h2><label class="campo"><span>Nombre</span><input id="s-nombre" placeholder="Ej. Mascotas" oninput="App.avisoSobreIgual()"></label><div id="s-igual"></div>' + campoIcono('') +
        '<div class="dos"><label class="campo"><span>Moneda</span><select id="s-moneda"><option value="CRC">Colones ₡</option><option value="USD">Dólares $</option></select></label>' +
        '<label class="campo"><span>Tipo</span><select id="s-tipo"><option>Variable</option><option>Fijo</option><option>Ahorro</option></select></label></div>' +
        '<label class="campo"><span>Reparto de siempre (por mes)</span><input id="s-monto" data-dinero inputmode="decimal" placeholder="0"></label>' +
        '<label class="campo"><span>Saldo inicial (lo que tiene hoy)</span><input id="s-saldo" data-dinero inputmode="decimal" placeholder="0"></label>' +
        '<div class="acciones"><button class="btn" id="s-ok" onclick="App.guardarSob()">Crear sobre</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    }
    var s = SB().lista[i];
    var movs = soloEditar ? [] : s.movs.slice().sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
    var r = function (n) { return n === null || n === undefined ? '' : String(n).replace('.', ','); };
    abrir('<h2>' + iconoSobre(s.nombre) + ' ' + esc(nomSobre(s.nombre)) + '</h2><div class="fila"><span class="suave">Saldo</span><b style="font-size:22px">' + din(s.saldo, s.moneda) + '</b></div>' +
      (movs.length ? '<div class="caja sinpad" style="margin-top:8px">' + movs.slice(0, 8).map(function (e) {
        return '<div class="item" style="cursor:default;padding:10px 14px"><span class="cuerpo"><span class="nombre" style="display:block;font-size:14px">' + esc(e.tipo || '') + (e.nota ? ' · ' + esc(e.nota) : '') + '</span><span class="det" style="display:block">' + fechaCorta(e.fecha) + '</span></span>' +
          '<span class="monto"><b class="' + (e.monto >= 0 ? 'verde' : '') + '">' + (e.monto >= 0 ? '+' : '−') + din(Math.abs(e.monto), s.moneda) + '</b></span></div>';
      }).join('') + '</div>' : soloEditar ? '' : '<div class="suave chico">Sin movimientos en ' + nombreMes(mes).toLowerCase() + '.</div>') +
      '<label class="campo"><span>Nombre</span><input id="s-nom-ed" value="' + esc(s.nombre) + '" data-viejo="' + esc(s.nombre) + '"></label>' + campoIcono(s.nombre) +   // v2.25.0 (#83)
      (s.asignadoAuto ? '' : '<label class="campo"><span>Reparto de siempre (por mes)</span><input id="s-monto" data-dinero inputmode="decimal" value="' + r(s.asignado) + '"></label>') +
      '<div class="dos-campos"><label class="campo compacto"><span>Saldo inicial</span><input id="s-saldo" data-dinero inputmode="decimal" value="' + r(s.saldoInicial) + '"></label>' +
      '<label class="campo compacto"><span>Meta (opcional)</span><input id="s-meta" data-dinero inputmode="decimal" value="' + r(s.meta) + '"></label></div>' +
      '<label class="campo compacto"><span>Tipo</span><select id="s-tipo">' + ['Variable', 'Fijo', 'Ahorro'].map(function (t) { return '<option' + (s.tipo === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>' +
      '<div class="acciones"><button class="btn" id="s-ok" onclick="App.guardarSob(' + s.fila + ',' + (s.asignadoAuto ? s.asignado : 'null') + ')">Guardar</button>' +
      (soloEditar ? '' : '<button class="btn sec" onclick="App.formMover(\'' + esc(s.nombre).replace(/'/g, '\\\'') + '\')">Mover desde este sobre</button>') + '<button class="btn sec" onclick="App.' + (soloEditar ? 'formMisSobres' : 'cerrar') + '()">Cancelar</button></div>' +
      // v2.14 (#58f): archivar (solo con saldo en 0)
      '<div class="caja" style="background:var(--fondo);gap:4px;margin-top:4px"><div style="display:flex;align-items:center;gap:10px"><span style="flex:1"><b style="font-size:14px">📦 Archivar</b><span class="suave chico" style="display:block">Deja de salir en el reparto y en las listas. Se puede volver a activar.</span></span>' +
      '<button class="btn sec chico" style="width:auto;padding:8px 14px" id="ms-arch" onclick="App.archivarSobreApp(' + s.fila + ',true)"' + (cero(s.saldo) ? '' : ' disabled') + '>Archivar</button></div>' +
      (cero(s.saldo) ? '' : '<span class="naranja chico">Para archivarlo, el saldo tiene que estar en ' + din(0, s.moneda) + ' (pasalo a otro sobre primero).</span>') + '</div>' + cajaEliminarSobre(s));
  }
  // ---- v2.33.0 (#99): eliminar un sobre que nunca se usó y avisar si el nombre ya existe
  function todosSobres() { return (D.sobres || []).concat(D.sobresArch || []); }
  function sobreIgual(nombre, menosFila) {
    var k = C.claveSobre(nombre); if (!k) return null;
    return todosSobres().filter(function (x) { return x.fila !== menosFila && C.claveSobre(x.nombre) === k; })[0] || null;
  }
  function textoSobreIgual(x) { return 'Ya tenés un sobre que se llama «' + nomSobre(x.nombre) + '»' + (x.archivado ? ' (archivado: activalo en Mis sobres)' : '') + '. Usá otro nombre.'; }
  function avisoSobreIgual() {
    var c = $('s-igual'); if (!c) return;
    var x = sobreIgual(val('s-nombre'));
    c.innerHTML = x ? '<div class="naranja chico" style="margin:6px 0 8px">⚠ ' + esc(textoSobreIgual(x)) + '</div>' : '';
  }
  /** '' si se puede eliminar; si no, el motivo */
  function porQueNoEliminar(s) {
    if (Math.abs(Number(s.saldoInicial) || 0) >= 0.005) return 'Tiene saldo inicial';
    if (todosSobres().some(function (x) { return x.fila !== s.fila && x.nombre === s.nombre; })) return '';   // repetido exacto: los movimientos son del otro
    if (s.saldo !== undefined && Math.abs(Number(s.saldo) || 0) >= 0.005) return 'Todavía tiene saldo';
    if ((D.sobresMov || []).some(function (x) { return x.sobre === s.nombre; }) || (D.movimientos || []).some(function (m) { return m.sobre === s.nombre; })) return 'Ya tiene movimientos';
    var esp = D.sobreEspecial || {};
    if (Object.keys(esp).some(function (k) { return esp[k] === s.nombre; })) return 'Es un sobre especial (Ajustes → Sobres → Sobres especiales)';
    return '';
  }
  function cajaEliminarSobre(s) {
    var no = porQueNoEliminar(s);
    return '<div class="caja" style="background:var(--fondo);gap:4px;margin-top:8px"><div style="display:flex;align-items:center;gap:10px"><span style="flex:1"><b style="font-size:14px">🗑 Eliminar</b><span class="suave chico" style="display:block">' +
      (no ? esc(no) + ': no se puede eliminar, solo archivar, para no perder el historial.' : 'Nunca se usó, así que se puede borrar del todo. No se puede deshacer.') + '</span></span>' +
      '<button class="btn sec peligro chico" style="width:auto;padding:8px 14px" id="ms-elim-' + s.fila + '" onclick="App.eliminarSobreApp(' + s.fila + ',this)"' + (no ? ' disabled' : '') + '>Eliminar</button></div></div>';
  }
  function eliminarSobreApp(fila, b) {
    var s = SB().lista.filter(function (x) { return x.fila === fila; })[0] || (D.sobresArch || []).filter(function (x) { return x.fila === fila; })[0];
    if (!s) return;
    var no = porQueNoEliminar(s); if (no) return toast(no + ': archivalo mejor.', 4000);
    if (cola.length) { enviarCola(); return toast('Hay cambios mandándose a Google. Probá en un momentito.', 4000); }
    if (b && b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro?'; return; }
    srv('eliminarSobre', [fila, s.nombre], function () {
      D.sobres = (D.sobres || []).filter(function (x) { return x.fila !== fila; }); D.sobresArch = (D.sobresArch || []).filter(function (x) { return x.fila !== fila; });
      sbMemo = null; guardarCache(JSON.stringify(D));
      if (SOB && SOB.nombre === s.nombre && !todosSobres().some(function (x) { return x.nombre === s.nombre; })) { SOB = { nombre: '', f: 'mes', vista: [] }; if (pantalla === 'sobre') pantalla = 'sobres'; }
      pintar(); formMisSobres(MSF.arch); toast('🗑 ' + nomSobre(s.nombre) + ' eliminado', 3000); cargar();
    }, b);
  }
  function guardarSob(fila, asignadoFijo) {
    var monto = asignadoFijo !== null && asignadoFijo !== undefined ? asignadoFijo : (String(val('s-monto')).trim() === '' ? 0 : C.leerNumero(val('s-monto')));   // v2.24.0 (#79): vacío = 0
    if (monto === null || monto < 0) return toast('Escribí un monto válido.');
    var saldo = C.leerNumero(val('s-saldo')) || 0, meta = $('s-meta') ? C.leerNumero(val('s-meta')) : null;
    var s = fila ? { fila: fila, asignado: monto, saldoInicial: saldo, meta: meta || '', tipo: val('s-tipo') }
      : { nombre: val('s-nombre').trim(), moneda: val('s-moneda'), tipo: val('s-tipo'), asignado: monto, saldoInicial: saldo };
    if (!fila && !s.nombre) return toast('Falta el nombre del sobre.');
    if (!fila && sobreIgual(s.nombre)) { avisoSobreIgual(); return toast(textoSobreIgual(sobreIgual(s.nombre)), 5000); }   // v2.33.0 (#99)
    // v2.25.0 (#83): nombre nuevo e ícono elegido
    var viejo = $('s-nom-ed') ? $('s-nom-ed').getAttribute('data-viejo') : null, nuevo = $('s-nom-ed') ? val('s-nom-ed').trim() : null;
    if (fila && $('s-nom-ed')) {
      if (!nuevo) return toast('Falta el nombre del sobre.');
      if (nuevo !== viejo) {
        if (sobreIgual(nuevo, fila)) return toast(textoSobreIgual(sobreIgual(nuevo, fila)), 5000);   // v2.33.0 (#99)
        s.renombrar = { de: viejo, a: nuevo };
      }
    }
    var clave = fila ? (nuevo || viejo) : s.nombre, ic = $('s-icono') ? val('s-icono') : null, mapa = Object.assign({}, PREFS().iconosSobre || {});
    var antes = JSON.stringify(mapa);
    if (fila && viejo && viejo !== clave && mapa[viejo] !== undefined) { mapa[clave] = mapa[viejo]; delete mapa[viejo]; }
    if (ic !== null) { if (ic) mapa[clave] = ic; else delete mapa[clave]; }
    if (JSON.stringify(mapa) !== antes) guardarPrefs({ iconosSobre: mapa }, 'Ícono del sobre ' + nomSobre(clave));
    srv('guardarSobre', [s], function () {
      if (s.renombrar) renombrarLocal(s.renombrar.de, s.renombrar.a);
      listo(s.renombrar ? '✅ Ahora se llama «' + nomSobre(s.renombrar.a) + '»' : '✅ Sobre guardado');
    }, $('s-ok'));
  }

  // ---- v2.25.0 (#83): elegir el ícono de un sobre
  // v2.26.0 (#87): ~200 íconos con palabras para buscar, recientes y "usar otro emoji"
  var ICONOS_ELEGIR = [
    ['Casa', '🏠 casa hogar|🏡 casa jardin|🏢 edificio apartamento alquiler|🛋️ sala mueble|🛏️ cama cuarto|🚪 puerta|🔑 llave alquiler|🧹 limpieza escoba|🧺 ropa lavanderia|🧼 jabon limpieza|🧻 papel|💡 luz electricidad|🔌 enchufe electricidad|💧 agua|🔥 gas fuego|🔧 reparacion herramienta|🛠️ herramientas arreglos|🪴 planta|🧰 caja herramientas|📦 paquete caja envio'],
    ['Comida', '🛒 super supermercado compras|🍔 hamburguesa comida rapida|🍕 pizza|🌮 taco|🍣 sushi|🍗 pollo|🥩 carne|🐟 pescado|🥦 verdura|🍎 fruta manzana|🍞 pan panaderia|🥚 huevo|🧀 queso|🍝 pasta|🍚 arroz|🍽️ restaurante comida|🥡 comida para llevar|🍰 postre pastel|🍦 helado|🍫 chocolate dulce'],
    ['Bebidas', '☕ cafe|🍵 te|🧃 jugo|🥤 refresco|🍺 cerveza|🍷 vino|🍹 coctel|🥛 leche|🍼 bebe biberon|🧋 bubble'],
    ['Transporte', '🚗 carro auto|🚙 carro camioneta|⛽ gasolina combustible|🛞 llanta|🔧 taller mecanico|🚌 bus|🚕 taxi uber|🛵 moto|🚲 bici|🅿️ parqueo|🚆 tren|🛣️ peaje carretera|🚨 multa|🧾 marchamo riteve'],
    ['Viajes', '✈️ avion vuelo viaje|🧳 maleta viaje|🏖️ playa vacaciones|🏝️ isla|⛰️ montaña|🏕️ camping|🗺️ mapa|🏨 hotel|🎢 parque diversiones|🛳️ crucero|🌎 mundo|🎟️ entradas tiquete'],
    ['Salud', '💊 medicina farmacia|🩺 doctor medico|🏥 hospital|🦷 dentista|👓 lentes optica|🩹 curita|💉 vacuna|🧠 psicologo|🧘 yoga|💪 gimnasio ejercicio|🏃 correr|🧴 crema cuidado personal|💆 masaje|💇 pelo peluqueria|💅 uñas belleza'],
    ['Deporte', '⚽ futbol|🏀 basket|🎾 tenis|🏊 natacion|🥋 karate artes marciales|🚴 ciclismo|🏋️ pesas gimnasio|🎳 boliche|⛳ golf|🏓 ping pong|🥊 boxeo|🛹 skate'],
    ['Plata', '💰 plata ahorro|💵 efectivo billete|💴 billetes|💳 tarjeta credito|🏦 banco|🪙 moneda|🐷 alcancia ahorro|📈 inversion fondos subir|📉 bajar|📊 grafico presupuesto|💎 lujo|🎯 meta objetivo|🧾 factura recibo|🧮 calculadora|🛡️ seguro poliza|⚖️ legal abogado|🏛️ impuestos gobierno|🔒 emergencia guardado|💸 gasto deuda|🤝 prestamo deuda amigo'],
    ['Trabajo', '💼 trabajo oficina|🖥️ computadora|💻 laptop|📱 celular telefono|☎️ telefono fijo|📶 internet wifi|📡 cable tv|🖨️ impresora|✏️ lapiz|📎 oficina|🗂️ archivos|📅 calendario|🏭 negocio fabrica|🛍️ ventas tienda'],
    ['Estudio', '📚 libros estudio|🎒 escuela colegio mochila|🎓 universidad graduacion|📝 tareas|🖍️ crayolas niños|🔬 ciencia|🌐 ingles idiomas|🧑‍🏫 profesor clases|🎹 piano musica clases|🎨 arte pintura'],
    ['Familia', '👶 bebe|👧 hija niña|👦 hijo niño|👨‍👩‍👧 familia|👩 esposa mujer|👨 esposo hombre|👵 abuela|👴 abuelo|❤️ amor pareja|💍 boda anillo|🧸 juguetes|🎮 videojuegos'],
    ['Celebrar', '🎁 regalo|🎂 cumpleaños|🎉 fiesta|🎄 navidad|🎃 halloween|💐 flores|🥳 celebracion|🎊 aguinaldo|💝 regalo amor|🕯️ velas'],
    ['Mascotas', '🐶 perro|🐱 gato|🐾 mascotas|🐕 perro paseo|🐈 gato|🐠 pez|🐦 pajaro|🐴 caballo|🦴 hueso comida perro|🐔 gallina'],
    ['Diversión', '🎬 cine pelicula|📺 tv television streaming|🎵 musica|🎧 audifonos spotify|🎤 karaoke|🎮 juegos|🎲 juegos mesa|📷 foto camara|🎸 guitarra|🎭 teatro|📖 lectura|🎰 loteria'],
    ['Ropa', '👕 ropa camisa|👖 pantalon|👗 vestido|👟 tenis zapatos|👠 tacones|👜 bolso|🧥 abrigo|🧢 gorra|⌚ reloj|💄 maquillaje|🕶️ lentes sol|🎒 bulto'],
    ['Naturaleza', '🌱 planta crecer|🌳 arbol|🌻 flor|☀️ sol|🌧️ lluvia|❄️ frio|🌙 luna|⭐ estrella|🌈 arcoiris|🍀 suerte'],
    ['Símbolos', '✉ sobre|📌 fijo|🔔 aviso|⚠️ cuidado|✅ listo|⏳ tiempo|🔁 recurrente|🆘 emergencia|⛪ iglesia diezmo|🙏 donacion ofrenda|🟢 verde|🟡 amarillo|🔴 rojo|🔵 azul|🟣 morado|🟠 naranja|⚫ negro|⚪ blanco']
  ];
  function campoIcono(nombre) {
    var el = (PREFS().iconosSobre || {})[nombre] || '', ver = el || (nombre ? iconoSobre(nombre) : '✉');
    return '<div class="campo"><span>Ícono</span><input type="hidden" id="s-icono" value="' + esc(el) + '" data-auto="' + esc(nombre ? iconoSobre_auto(nombre) : '✉') + '">' +
      '<button type="button" class="btn sec ico-btn" id="s-ico-btn" onclick="App.icoGrid()" style="justify-content:flex-start;gap:12px"><span id="s-ico-ver" style="font-size:24px">' + ver + '</span><span id="s-ico-txt">' + (el ? 'Elegido por vos · cambiar' : 'Automático · cambiar') + '</span></button>' +
      '<div id="s-ico-grid" class="ico-grid" hidden>' +
      '<input id="s-ico-buscar" class="ico-buscar" placeholder="🔍 Buscar: carro, perro, regalo…" oninput="App.icoBuscar()" autocomplete="off">' +
      '<div id="s-ico-lista">' + icoLista('') + '</div>' +
      '<div class="suave chico" style="margin:10px 2px 4px">¿No está? Usá otro emoji del teclado</div>' +
      '<div class="fila" style="gap:8px"><input id="s-ico-otro" class="ico-otro" placeholder="Tocá aquí y elegí un emoji" maxlength="16" autocomplete="off">' +
      '<button type="button" class="btn sec chico" style="width:auto" onclick="App.icoOtro()">✏️ Usar</button></div>' +
      '<button type="button" class="btn sec chico" style="margin-top:8px" onclick="App.icoElegir(\'\')">↺ Automático (según el nombre)</button></div></div>';
  }
  function icoRecientes() { try { return JSON.parse(localStorage.getItem('mf-ico-rec') || '[]'); } catch (e) { return []; } }
  function icoLista(q) {
    var el = $('s-icono') ? $('s-icono').value : '', btn = function (e) { return '<button type="button" class="ico-op' + (e === el ? ' on' : '') + '" onclick="App.icoElegir(\'' + e + '\')">' + e + '</button>'; };
    q = sinTildes(String(q || '')).toLowerCase().trim();
    if (q) {
      var hall = [];
      ICONOS_ELEGIR.forEach(function (g) { g[1].split('|').forEach(function (x) { var p = x.indexOf(' '), e = x.slice(0, p), w = sinTildes(x.slice(p + 1) + ' ' + g[0]).toLowerCase(); if (w.indexOf(q) >= 0 && hall.indexOf(e) < 0) hall.push(e); }); });
      return hall.length ? '<div class="ico-fila" style="margin-top:8px">' + hall.map(btn).join('') + '</div>' : '<div class="suave chico" style="margin:10px 2px">No encontré "' + esc(q) + '". Probá otra palabra o usá otro emoji abajo.</div>';
    }
    var rec = icoRecientes();
    return (rec.length ? '<div class="suave chico" style="margin:8px 2px 4px">Recientes</div><div class="ico-fila">' + rec.map(btn).join('') + '</div>' : '') +
      ICONOS_ELEGIR.map(function (g) { return '<div class="suave chico" style="margin:8px 2px 4px">' + g[0] + '</div><div class="ico-fila">' + g[1].split('|').map(function (x) { return btn(x.slice(0, x.indexOf(' '))); }).join('') + '</div>'; }).join('');
  }
  function icoBuscar() { $('s-ico-lista').innerHTML = icoLista(val('s-ico-buscar')); }
  function icoOtro() {
    var t = String(val('s-ico-otro')).trim();
    var e = (t.match(/\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier}|️⃣)*|[\u{1F1E6}-\u{1F1FF}]{2}/u) || [])[0];
    if (!e) return toast('Escribí o pegá un emoji (no letras).');
    icoElegir(e);
  }
  function iconoSobre_auto(n) { var s = sinTildes(n); for (var i = 0; i < ICONOS_SOBRE.length; i++) if (ICONOS_SOBRE[i][0].test(s)) return ICONOS_SOBRE[i][1]; return '✉'; }
  function icoGrid() { var g = $('s-ico-grid'); if (g) g.hidden = !g.hidden; }
  function icoElegir(e) {
    $('s-icono').value = e;
    if (e) { var r = icoRecientes().filter(function (x) { return x !== e; }); r.unshift(e); try { localStorage.setItem('mf-ico-rec', JSON.stringify(r.slice(0, 10))); } catch (x) { /* sin espacio */ } }
    $('s-ico-ver').textContent = e || $('s-icono').getAttribute('data-auto');
    $('s-ico-txt').textContent = e ? 'Elegido por vos · cambiar' : 'Automático · cambiar';
    if ($('s-ico-buscar')) $('s-ico-buscar').value = '';
    if ($('s-ico-lista')) $('s-ico-lista').innerHTML = icoLista('');
    $('s-ico-grid').hidden = true;
  }
  /** Lo mismo que hace Google al renombrar, en el teléfono (así se ve al instante) */
  function renombrarLocal(de, a) {
    (D.sobres || []).concat(D.sobresArch || []).forEach(function (x) { if (x.nombre === de) x.nombre = a; });
    (D.sobresMov || []).forEach(function (x) { if (x.sobre === de) x.sobre = a; });
    (D.movimientos || []).forEach(function (x) { if (x.sobre === de) x.sobre = a; });
    (D.reglas || []).forEach(function (x) { if (x.sobre === de) x.sobre = a; });
    (D.recurrentes || []).forEach(function (x) { if (x.sobre === de) x.sobre = a; });
    var e = D.sobreEspecial || {}; Object.keys(e).forEach(function (k) { if (e[k] === de) e[k] = a; });
    if (SOB && SOB.nombre === de) SOB.nombre = a;
    sbMemo = null;
  }

  /** Dentro de un movimiento: a qué sobres quedó asignado (y cambiarlo). */
  function bloqueSobresDeMov(m) {
    if (sinServidorSobres() || !C.sentidoSobre(D, m)) return '';
    if (m.fecha && new Date(m.fecha) < new Date(D.sobresDesde)) return '';
    var sb = SB(), filas = sb.porMov[m.fila] || [], pend = sb.pendientes.filter(function (p) { return p.mov.fila === m.fila; })[0];
    var h = '<div class="caja" style="margin-top:14px;background:var(--fondo);gap:6px"><b style="font-size:14px">Sobres</b>';
    if (sb.cubierto[m.fila]) h += '<div class="fila chico"><span>✓ Cubierto con lo reservado de tus compras</span><b class="verde">' + esc(txt(sb.cubierto[m.fila], m.moneda)) + '</b></div>';
    if (filas.length) h += filas.map(function (x) { return '<div class="fila chico"><span>' + (x.sobre ? iconoSobre(x.sobre) + ' ' + esc(nomSobre(x.sobre)) : '💳 Sin sobre') + '</span><span>' + (x.monto >= 0 ? '+' : '−') + esc(txt(Math.abs(x.monto), m.moneda)) + '</span></div>'; }).join('');
    else if (m.sobre && !pend) h += '<div class="fila chico"><span>' + esc(nomSobre(m.sobre)) + ' (por regla)</span><span>' + esc(txt(m.monto, m.moneda)) + '</span></div>';
    if (pend) h += '<button class="btn sec chico" style="justify-content:center" onclick="App.formAsignar(' + m.fila + ')">' + (filas.length ? 'Asignar lo que falta (' + esc(txt(pend.falta, m.moneda)) + ')' : 'Asignar a sobres') + '</button>';
    if (filas.length) h += '<button class="btn sec chico peligro" style="justify-content:center" id="sb-deshacer" onclick="App.deshacerSobres(' + m.fila + ')">Deshacer la asignación</button>';
    return h + '</div>';
  }
  function deshacerSobres(fila) {
    var b = $('sb-deshacer');
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Tocá otra vez'; return; }
    var grupos = {}; (SB().porMov[fila] || []).forEach(function (x) { if (x.grupo) grupos[x.grupo] = 1; });
    var lista = Object.keys(grupos), i = 0;
    var mm = movPorFila(fila);
    lista.forEach(function (g) { encolar('eliminarGrupoSobres', [g], 'Deshacer asignación de ' + ((mm && mm.comercio) || 'movimiento')); });
    hecho('Asignación deshecha. Quedó por asignar.');
  }

  // ------------------------------------------------------------ FONDOS DE INVERSIÓN (v1.7)
  function FD() { return C.fondos(D, hoy); }
  function sobreFondos() { return (D.sobreEspecial || {}).fondos || ''; }
  function sinServidorV17() { return !D.fondos; }
  function avisoV17() { return '<div class="caja vacio">Para esto hay que actualizar el código del servidor (Apps Script) a la versión 1.7.</div>'; }

  function itemFondoPend(m) {
    var sug = C.sugerirSubcuenta(D, m);
    return '<button class="item" onclick="App.formSubcuenta(' + m.fila + ')"><span class="ico" style="background:rgba(61,139,253,.15);color:#3D8BFD">' + ico('sube') + '</span>' +
      '<span class="cuerpo"><span class="nombre" style="display:block">' + esc(m.tipo === 'Inversión' ? 'Inversión' : 'Retiro') + ' · ' + esc(fechaCorta(m.fecha)) + '</span>' +
      '<span class="det" style="display:block">¿A qué subcuenta?' + (sug ? ' Sugerida: ' + esc(sug) : '') + '</span></span>' +
      '<span class="monto"><b style="display:block">' + din(m.monto, m.moneda) + '</b></span></button>';
  }
  function pFondos() {
    var h = cabSimple('Fondos', 'Inversiones', null, sinServidorV17() ? '' : botonNuevo('Subcuenta', 'App.formFondo()'));
    if (sinServidorV17()) { $('p-fondos').innerHTML = h + avisoV17(); return; }
    var fd = FD();
    var sobreF = D.sobresDesde ? SB().lista.filter(function (s) { return s.nombre === sobreFondos(); })[0] : null;
    var interesesTot = fd.lista.reduce(function (a, f) { return a + (f.intereses || 0); }, 0);
    h += '<div class="hero"><div style="display:flex;align-items:center;gap:6px"><span class="et" style="font-size:13px;font-weight:600">Total invertido</span>' + botonOjo() + '</div>' +
      '<div class="grande">' + din(fd.total.CRC, 'CRC') + '</div>' + (fd.total.USD ? '<div class="medio">' + din(fd.total.USD, 'USD') + '</div>' : '') +
      (interesesTot ? '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Intereses (últimos ajustes)</span><b class="' + (interesesTot < 0 ? 'rojo' : 'verde') + '">' + (interesesTot < 0 ? '−' : '+') + din(Math.abs(interesesTot), 'CRC') + '</b></div>' : '') +
      (sobreF ? '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Sobre Fondos (sin invertir)</span><b style="color:var(--acento)">' + din(sobreF.saldo, 'CRC') + '</b></div>' : '') + '</div>';
    if (fd.lista.length) h += '<button class="btn borde" onclick="App.elegirArchivo(\'pdf\')">📄 Cargar estado de cuenta (PDF)</button>';
    if (fd.pendientes.length) h += plegable('fo-pend', '📈 <b>' + fd.pendientes.length + '</b> movimiento' + (fd.pendientes.length === 1 ? '' : 's') + ' sin subcuenta', 'Asignar', fd.pendientes.map(itemFondoPend).join(''), 'alerta');
    if (!fd.lista.length) h += '<div class="vacio-lindo"><div class="dibujo">📈</div><b>Agregá tus subcuentas</b><span>Los nombres y saldos están en tu estado de cuenta de BCR SAFI.</span><button class="btn" onclick="App.formFondo()">＋ Agregar subcuenta</button></div>';
    else h += '<div class="seccion">Subcuentas · ' + fd.lista.length + '</div><div class="caja sinpad">' + fd.lista.map(function (f, i) {
      var det = (f.aportesMes ? '+' + din(f.aportesMes, f.moneda) + ' este mes · ' : '') + (f.retirosMes ? '−' + din(f.retirosMes, f.moneda) + ' retirado · ' : '') +
        'saldo al ' + (f.fechaSaldo ? fechaCorta(f.fechaSaldo) : '—');
      return '<button class="item" style="flex-direction:column;align-items:stretch;gap:6px" onclick="App.formFondo(' + i + ')">' +
        '<span class="fila"><span style="font-weight:700">' + esc(f.nombre) + '</span><span class="fuerte">' + din(f.saldo, f.moneda) + '</span></span>' +
        (f.meta ? barra(Math.max(0, Math.min(1, f.saldo / f.meta))) + '<span class="chico suave">Meta ' + din(f.meta, f.moneda) + (f.saldo < f.meta ? ' · faltan ' + din(f.meta - f.saldo, f.moneda) : ' · ¡lograda!') + '</span>' : '') +
        '<span class="chico suave">' + det + '</span></button>';
    }).join('') + '</div>';
    var ult = D.movimientos.filter(function (m) { return m.tipo === 'Inversión' || m.tipo === 'Retiro de fondo'; }).sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); }).slice(0, 8);
    if (ult.length) h += plegable('fo-ult', 'Últimos movimientos', String(ult.length), ult.map(function (m) {
      return '<button class="item" onclick="App.formSubcuenta(' + m.fila + ')"><span class="cuerpo"><span class="nombre" style="display:block">' + esc(m.tipo === 'Inversión' ? 'Inversión' : 'Retiro') + ' · ' + esc(m.subcuenta || 'sin subcuenta') + '</span>' +
        '<span class="det" style="display:block">' + esc(fechaCorta(m.fecha) + (m.nota ? ' · ' + m.nota : '')) + '</span></span>' +
        '<span class="monto"><b class="' + (m.tipo === 'Inversión' ? '' : 'verde') + '" style="display:block">' + (m.tipo === 'Inversión' ? '' : '+') + din(m.monto, m.moneda) + '</b></span></button>';
    }).join(''));
    if ((D.fondosArch || []).length) h += plegable('fo-arch', '📦 Archivadas', String(D.fondosArch.length), D.fondosArch.map(function (f) {   // v2.14 (#58g)
      return '<div class="cl-fila off"><span class="cl-nom" style="cursor:default"><b>' + esc(f.nombre) + '</b><span class="suave chico">' + esc(f.fondo || '') + ' · archivada</span></span><button class="btn sec chico" style="width:auto;padding:8px 12px" id="fo-ar-' + f.fila + '" onclick="App.archivarFondoApp(' + f.fila + ',false)">Activar</button></div>';
    }).join(''));
    h += '<div class="suave chico" style="text-align:center">Las inversiones salen solas del sobre Fondos. Cuando llegue el estado de cuenta, tocá una subcuenta → Actualizar saldo.</div>';
    $('p-fondos').innerHTML = h;
  }
  function opcionesSubcuenta(sel) {
    return FD().lista.map(function (f) { return '<option' + (f.nombre === sel ? ' selected' : '') + '>' + esc(f.nombre) + '</option>'; }).join('');
  }
  function formSubcuenta(fila) {
    var m = movPorFila(fila); if (!m) return;
    if (!FD().lista.length) return toast('Primero agregá tus subcuentas en Fondos.', 4500);
    var sug = m.subcuenta || C.sugerirSubcuenta(D, m);
    abrir('<div class="suave chico">' + esc(m.tipo) + ' · ' + fechaCorta(m.fecha) + '</div><h2>' + esc(m.comercio || m.tipo) + '</h2>' +
      '<div class="grande" style="font-size:26px;font-weight:800">' + din(m.monto, m.moneda) + '</div>' + (m.nota ? '<div class="suave chico">' + esc(m.nota) + '</div>' : '') +
      '<label class="campo"><span>Subcuenta' + (sug && !m.subcuenta ? ' (sugerida por el monto)' : '') + '</span><select id="sc-sel">' + opcionesSubcuenta(sug) + '</select></label>' +
      '<div class="acciones"><button class="btn" id="sc-ok" onclick="App.guardarSubcuenta(' + fila + ')">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarSubcuenta(fila) {
    var m = movPorFila(fila);
    var sc = val('sc-sel');
    encolar('marcarMovimiento', [fila, 'Subcuenta', sc, { monto: m.monto }], 'Subcuenta ' + sc + ' · ' + txt(m.monto, m.moneda));
    hecho('✅ Asignado a ' + sc);
  }
  function formFondo(i) {
    var f = i === undefined ? null : FD().lista[i];
    var r = function (n) { return n === null || n === undefined ? '' : String(n).replace('.', ','); };
    var h = '<h2>' + (f ? esc(f.nombre) : 'Nueva subcuenta') + '</h2>';
    if (f) h += '<div class="fila"><span class="suave">Saldo calculado</span><b style="font-size:20px">' + din(f.saldo, f.moneda) + '</b></div>' +
      '<button class="btn" onclick="App.formActualizarFondo(' + i + ')">Actualizar saldo (estado de cuenta)</button>';
    h += '<label class="campo"><span>Nombre (como en BCR SAFI)</span><input id="fo-nombre" value="' + esc(f ? f.nombre : '') + '" placeholder="Ej. Marchamo 2026"></label>' +
      '<div class="dos-campos"><label class="campo compacto"><span>Fondo</span><input id="fo-fondo" value="' + esc(f ? f.fondo : 'BCR Mixto Colones') + '"></label>' +
      '<label class="campo compacto"><span>Moneda</span><select id="fo-moneda"><option value="CRC"' + (!f || f.moneda === 'CRC' ? ' selected' : '') + '>₡</option><option value="USD"' + (f && f.moneda === 'USD' ? ' selected' : '') + '>$</option></select></label></div>' +
      (f ? '' : '<label class="campo compacto"><span>Saldo actual</span><input id="fo-saldo" data-dinero inputmode="decimal" placeholder="0"></label>') +
      '<label class="campo compacto"><span>Meta (opcional)</span><input id="fo-meta" data-dinero inputmode="decimal" value="' + r(f ? f.meta : '') + '"></label>' +
      '<div class="acciones"><button class="btn' + (f ? ' sec' : '') + '" id="fo-ok" onclick="App.guardarFondo(' + (f ? f.fila : 0) + ')">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>';
    if (f) h += '<div class="caja" style="background:var(--fondo);gap:4px;margin-top:4px"><div style="display:flex;align-items:center;gap:10px"><span style="flex:1"><b style="font-size:14px">📦 Archivar subcuenta</b><span class="suave chico" style="display:block">Se quita de Fondos, del presupuesto y de la lista para aportar. Sus aportes viejos se quedan en el historial.</span></span>' +
      '<button class="btn sec chico" style="width:auto;padding:8px 14px" id="fo-arch" onclick="App.archivarFondoApp(' + f.fila + ',true)"' + (cero(f.saldo) ? '' : ' disabled') + '>Archivar</button></div>' +
      (cero(f.saldo) ? '' : '<span class="naranja chico">Si todavía tiene plata, primero la retirás o la pasás a otra; después se archiva.</span>') + '</div>';   // v2.14 (#58g)
    abrir(h);
  }
  function guardarFondo(fila) {
    var f = { fila: fila || null, nombre: val('fo-nombre').trim(), fondo: val('fo-fondo').trim(), moneda: val('fo-moneda'), meta: C.leerNumero(val('fo-meta')) || '' };
    if (!fila) f.saldo = C.leerNumero(val('fo-saldo')) || 0;
    if (!f.nombre) return toast('Falta el nombre.');
    srv('guardarFondo', [f], function () { listo('✅ Subcuenta guardada'); }, $('fo-ok'));
  }
  function formActualizarFondo(i) {
    var f = FD().lista[i];
    abrir('<h2>Actualizar ' + esc(f.nombre) + '</h2><div class="suave">Escribí el saldo que dice tu estado de cuenta. La diferencia con lo calculado se anota como intereses.</div>' +
      '<div class="fila" style="margin-top:10px"><span class="suave">Calculado por la app</span><b>' + din(f.saldo, f.moneda) + '</b></div>' +
      '<label class="campo"><span>Saldo según BCR SAFI</span><input id="af-saldo" data-dinero inputmode="decimal" oninput="App.vistaFondo(' + i + ')" placeholder="0"></label>' +
      '<div class="fila"><span class="suave">Intereses</span><b id="af-int">—</b></div>' +
      '<div class="acciones"><button class="btn" id="af-ok" onclick="App.guardarActualizarFondo(' + i + ')">Guardar saldo</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function vistaFondo(i) {
    var f = FD().lista[i], n = C.leerNumero(val('af-saldo'));
    $('af-int').innerHTML = n === null ? '—' : '<span class="' + (n - f.saldo >= 0 ? 'verde' : 'rojo') + '">' + (n - f.saldo >= 0 ? '+' : '−') + din(Math.abs(n - f.saldo), f.moneda) + '</span>';
  }
  function guardarActualizarFondo(i) {
    var f = FD().lista[i], n = C.leerNumero(val('af-saldo'));
    if (n === null || n < 0) return toast('Escribí el saldo.');
    encolar('actualizarSaldoFondo', [f.fila, n, n - f.saldo], 'Saldo de ' + f.nombre);   // v2.23.0 (#78 D)
    estadoLeido = null; hecho('✅ Saldo actualizado');
  }

  // ------------------------------------------------------------ PRESUPUESTO DE VIAJE (v1.7)
  var viajeSel = null;
  var ICON_CAT = { Vuelos: '✈️', Transporte: '🚕', Comida: '🍽️', Hospedaje: '🏨', Tours: '🎟️', Compras: '🛍️', Otros: '•' };
  var COLOR_CAT = { Vuelos: '#5B8DEF', Transporte: '#3D8BFD', Comida: '#3DD68C', Hospedaje: '#FF8A3D', Tours: '#B57BFF', Compras: '#F5B82E', Otros: '#9AA1AB' };
  function viajePorFila(f) { return (D.viajes || []).filter(function (v) { return v.fila === f; })[0]; }
  function viajeActual() {
    return (D.viajes || []).filter(function (v) { return v.activo && v.desde && v.hasta && C.viaje(D, v, hoy).estado === 'En curso'; })[0] || null;
  }
  function tarjetaViajeInicio() {
    var v = viajeActual(); if (!v) return '';
    var r = C.viaje(D, v, hoy), alerta = r.pct >= 0.8;
    return '<button class="caja" style="text-align:left;cursor:pointer;gap:8px;' + (alerta ? 'border-color:var(--naranja-txt)' : '') + '" onclick="App.verViaje(' + v.fila + ')">' +
      '<div class="fila"><b>' + ico('avion', ' style="width:16px;height:16px;vertical-align:-2px"') + ' ' + esc(v.nombre) + '</b><span class="pill' + (r.pct >= 1 ? ' alerta' : '') + '">' + Math.round(r.pct * 100) + '%</span></div>' +
      barra(r.pct, alerta) + '<div class="fila chico"><span class="suave">Disponible ' + din(r.disponible, r.moneda) + '</span><span>' + (r.diasRestantes ? din(r.porDia, r.moneda) + '/día' : '') + '</span></div></button>';
  }
  function pViajes() {
    var h = cabSimple('Viajes', 'Presupuestos', null, sinServidorV17() ? '' : botonNuevo('Nuevo viaje', 'App.formViaje()'));
    if (sinServidorV17()) { $('p-viajes').innerHTML = h + avisoV17(); return; }
    var lista = (D.viajes || []).map(function (v) { return { v: v, r: C.viaje(D, v, hoy) }; });
    if (!lista.length) {
      $('p-viajes').innerHTML = cabSimple('Viajes', 'Presupuestos') + '<div class="vacio-lindo"><div class="dibujo">🧳</div><b>Planeá tu próximo viaje</b>' +
        '<span>Elegís fechas, tarjetas y un límite. La app suma sola cada compra y te avisa al 80% y al 100%.</span>' +
        '<button class="btn" onclick="App.formViaje()">✈ Crear presupuesto de viaje</button></div>';
      return;
    }
    var curso = lista.filter(function (x) { return x.r.estado === 'En curso'; });
    var prox = lista.filter(function (x) { return x.r.estado === 'Próximo'; }).sort(function (a2, b2) { return new Date(a2.v.desde) - new Date(b2.v.desde); });
    var term = lista.filter(function (x) { return x.r.estado === 'Terminado'; }).sort(function (a2, b2) { return new Date(b2.v.desde) - new Date(a2.v.desde); });
    curso.forEach(function (x) {
      h += '<button class="viaje-curso" onclick="App.verViaje(' + x.v.fila + ')"><span class="vc-ic">✈</span><span class="cuerpo"><span class="suave chico">Viaje en curso · ' + Math.round(x.r.pct * 100) + '% usado</span>' +
        '<b>' + esc(x.v.nombre) + '</b><span class="chico">Disponible <b class="' + (x.r.disponible < 0 ? 'rojo' : 'verde-pos') + '">' + din(x.r.disponible, x.r.moneda) + '</b>' + (x.r.diasRestantes ? ' · ' + din(x.r.porDia, x.r.moneda) + ' por día' : '') + '</span>' +
        barra(x.r.pct, x.r.pct >= 0.8) + '</span><span class="flecha">›</span></button>';
    });
    var fila = function (x) {
      var dias = C.diasEntre(hoy, new Date(x.v.desde));
      var pill = x.r.estado === 'Próximo' ? (dias <= 0 ? 'Empieza hoy' : 'En ' + dias + ' día' + (dias === 1 ? '' : 's')) : x.r.estado;
      return '<button class="item" style="flex-direction:column;align-items:stretch;gap:6px" onclick="App.verViaje(' + x.v.fila + ')">' +
        '<span class="fila"><span style="font-weight:700">✈ ' + esc(x.v.nombre) + '</span><span class="pill">' + pill + '</span></span>' + barra(x.r.pct, x.r.pct >= 0.8) +
        '<span class="fila chico suave"><span>' + fechaCorta(x.v.desde) + ' al ' + fechaCorta(x.v.hasta) + '</span><span>' + din(x.r.gastado, x.r.moneda) + ' de ' + din(x.r.limite, x.r.moneda) + ' ›</span></span></button>';
    };
    if (prox.length) h += '<div class="seccion">Próximos</div><div class="caja sinpad">' + prox.map(fila).join('') + '</div>';
    if (term.length) h += plegable('vj-term', 'Viajes terminados', String(term.length), '<div class="caja sinpad" style="border:0">' + term.map(fila).join('') + '</div>');
    if (!curso.length && !prox.length && !term.length) h += '<div class="caja vacio">No hay viajes.</div>';
    $('p-viajes').innerHTML = h;
  }
  function verViaje(f) { viajeSel = f; ir('viaje'); }
  var VJ = { filtro: '' };
  function etiquetaFuente(k) { return k === 'Efectivo' ? '💵 Efectivo' : '💳 ' + etiquetaCuenta(k); }
  function cortoFuente(k) { if (k === 'Efectivo') return 'Efectivo'; if (C.esFamilia({ cuenta: k })) return infoFamilia(k).persona; var c = cuentaPorNombre(k); return c && c.banco ? c.banco : nombreCorto ? nombreCorto(k) : k; }
  function plasticoMini(k) {
    if (k === 'Efectivo') return '<span class="vj-pl" style="background:#2f6b45">💵</span>';
    if (C.esFamilia({ cuenta: k })) { var fx = infoFamilia(k); return '<span class="vj-pl" style="background:' + colorBanco(fx.banco) + '">' + esc(fx.u4) + '</span>'; }
    var c = cuentaPorNombre(k);
    return '<span class="vj-pl" style="background:' + colorBanco(c ? c.banco : '') + '">' + esc(c && c.ultimos4 ? c.ultimos4 : '') + '</span>';
  }
  function pViaje() {
    var v = viajePorFila(viajeSel);
    if (!v) { pantalla = 'viajes'; return pintar(); }
    if (VJ.fila !== v.fila) VJ = { fila: v.fila, filtro: '' };
    var r = C.viaje(D, v, hoy), mon = r.moneda;
    var h = '<div class="cab"><div class="atras-cab">' + botonAtras('App.ir(\'viajes\')') + '<div><div class="sobretitulo">' + fechaCorta(v.desde) + ' al ' + fechaCorta(v.hasta) + ' · ' + r.estado + (r.estado === 'En curso' ? ' · día ' + r.diaActual + ' de ' + r.diasTotal : '') + '</div><h1 class="titulo">' + esc(v.nombre) + '</h1></div></div>' +
      '<button class="btn-icono" aria-label="Editar viaje" onclick="App.formViaje(' + v.fila + ')">' + ico('lapiz') + '</button></div>';
    h += sugerenciaAntes(v, r);
    h += repetidasViaje(v, r);
    var enV = {}; r.compras.forEach(function (c) { enV[c.mov.fila] = 1; });
    cobrosRepetidos().forEach(function (p) { if (enV[p.a.fila] && enV[p.b.fila]) h += htmlRepetido(p.a, p.b, false); });   // v2.11.0 (#49)
    h += '<div class="hero"><div class="fila" style="align-items:flex-end"><div><div class="et" style="font-size:13px;font-weight:600">' + (r.antes > 0.004 ? 'Costo del viaje' : 'Gastado') + '</div><div class="grande">' + din(r.gastado, mon) + '</div></div>' +
      '<div style="text-align:right"><a href="#" onclick="App.formLimiteViaje(' + v.fila + ');return false" class="et" style="font-size:12px;text-decoration:none;color:inherit">de ' + din(r.limite, mon) + ' <b style="color:var(--acento)">✎</b></a><div style="font-weight:800;color:' + (r.disponible < 0 ? 'var(--rojo)' : 'var(--positivo)') + '">' + (r.disponible < 0 ? 'Te pasaste ' + din(-r.disponible, mon) : din(r.disponible, mon) + ' libres') + '</div></div></div>' +
      barra(r.pct, r.pct >= 0.8) +
      (r.antes > 0.004 ? '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">✈ Antes del viaje</span><span>' + din(r.antes, mon) + '</span></div><div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">🧳 Durante el viaje</span><span>' + din(r.durante, mon) + '</span></div>' : '') +
      (r.estado === 'En curso' ? '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Quedan ' + r.diasRestantes + ' día' + (r.diasRestantes === 1 ? '' : 's') + '</span><b>Podés gastar ' + din(r.porDia, mon) + '/día</b></div>' : '') +
      (r.promedio ? '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Promedio por día</span><span>' + din(r.promedio, mon) + '</span></div>' : '');
    if (v.subcuenta && D.fondos) {
      var fo = FD().lista.filter(function (x) { return x.nombre === v.subcuenta; })[0];
      if (fo) h += '<div class="fila" style="font-size:13px"><span class="et" style="font-size:13px">Fondo ligado: ' + esc(fo.nombre) + '</span><span>' + din(fo.saldo, fo.moneda) + '</span></div>';
    }
    h += '</div>';
    if (r.pct >= 0.8) h += '<div class="aviso" style="padding:12px 14px;border-radius:14px;font-size:14px">' + (r.pct >= 1 ? '⚠️ Llegaste al límite del presupuesto.' : '🔔 Ya usaste más del 80 % del presupuesto.') + '</div>';
    // por tarjeta
    var fuentes = Object.keys(r.porTarjeta);
    (v.tarjetas || []).forEach(function (t) { if (fuentes.indexOf(t) < 0 && t !== C.SIN_FAMILIA) fuentes.push(t); });
    if (r.hayFamilia) h += porPersonaViaje(r, fuentes, mon);
    else if (fuentes.length > 1) h += '<div class="caja borde-acento" style="gap:4px"><div class="suave chico fuerte">POR TARJETA</div>' + fuentes.map(function (k) {
      var x = r.porTarjeta[k] || { monto: 0, n: 0 }, pc = r.gastado ? x.monto / r.gastado : 0;
      return '<div class="fila"><span style="display:flex;align-items:center;gap:6px;min-width:0">' + plasticoMini(k) + '<b style="overflow:hidden;text-overflow:ellipsis">' + esc(k === 'Efectivo' ? 'Efectivo' : etiquetaCuenta(k)) + '</b></span><b>' + din(x.monto, mon) + '</b></div>' +
        (x.n ? barra(pc) + '<div class="suave" style="font-size:11.5px;margin-bottom:4px">' + Math.round(pc * 100) + '% · ' + x.n + ' compra' + (x.n === 1 ? '' : 's') + '</div>' : '');
    }).join('') + '</div>';
    // categorías (con presupuesto si lo hay)
    var cats = C.CATS_VIAJE.filter(function (c) { return r.porCategoria[c] > 0 || (r.presupuesto && r.presupuesto[c]); });
    if (cats.length) h += '<div class="caja" style="gap:6px"><h3>' + (r.presupuesto ? 'Presupuesto por categoría' : 'Por categoría') + '</h3>' + cats.map(function (c) {
      var pr = r.presupuesto && r.presupuesto[c];
      if (pr) {
        var pasa = pr.gastado > pr.limite + 0.004, col = pasa ? 'var(--rojo)' : pr.pct >= 0.8 ? 'var(--acento)' : COLOR_CAT[c];
        return '<div class="fila chico"><span>' + ICON_CAT[c] + ' ' + c + '</span><span><b class="' + (pasa ? 'rojo' : '') + '">' + din(pr.gastado, mon) + '</b> <span class="suave">/ ' + din(pr.limite, mon) + '</span></span></div>' +
          '<div class="barra"><i style="width:' + Math.min(100, pr.pct * 100).toFixed(1) + '%;background:' + col + '"></i></div><div class="' + (pasa ? 'rojo' : 'suave') + '" style="font-size:11.5px;margin-bottom:2px">' + (pasa ? 'te pasaste ' + din(pr.gastado - pr.limite, mon) : 'quedan ' + din(pr.limite - pr.gastado, mon)) + '</div>';
      }
      return '<div class="fila chico"><span>' + ICON_CAT[c] + ' ' + c + '</span><b>' + din(r.porCategoria[c], mon) + '</b></div>' +
        '<div class="barra"><i style="width:' + (r.gastado ? r.porCategoria[c] / r.gastado * 100 : 0).toFixed(1) + '%;background:' + COLOR_CAT[c] + '"></i></div>';
    }).join('') + '</div>';
    // efectivo del viaje
    if ((v.tarjetas || []).indexOf('Efectivo') >= 0 || r.efectivo.retiros.length) {
      var ef = r.efectivo;
      h += '<div class="caja" style="gap:4px"><div class="fila"><div><div class="suave chico">💵 Te queda en efectivo</div><b style="font-size:22px" class="' + (ef.queda < -0.004 ? 'rojo' : '') + '">' + din(ef.queda, mon) + '</b></div></div>' +
        '<div class="fila chico"><span class="suave">🏧 Efectivo llevado y retiros</span><span>' + din(ef.retirado, mon) + '</span></div>' +
        ef.retiros.map(function (x) { return '<button class="fila chico vj-ret" onclick="App.formRetiroQuitar(' + v.fila + ',' + x.mov.fila + ')"><span class="suave">· ' + esc(fechaCorta(x.mov.fecha).replace(/ \d{4}$/, '') + ' · ' + (nombreBonito(x.mov.comercio) || 'Retiro')) + ' <span style="color:var(--acento)">›</span></span><span class="suave">' + din(x.monto, mon) + '</span></button>'; }).join('') +
        '<div class="fila chico"><span class="suave">− Gastado en efectivo</span><span>' + din(ef.gastado, mon) + '</span></div>' +
        '<div class="dos" style="margin-top:8px"><button class="btn chico" onclick="App.formCompraManual(' + v.fila + ',\'Efectivo\')">＋ Gasto en efectivo</button><button class="btn sec chico" onclick="App.formRetiroViaje(' + v.fila + ')">＋ Efectivo / retiro</button></div></div>';
    }
    // compras con filtro por tarjeta
    var conCompras = fuentes.filter(function (k) { return r.porTarjeta[k]; });
    var lista = r.compras.filter(function (c) { return !VJ.filtro || c.cuenta === VJ.filtro || VJ.filtro === 'p:' + c.persona; });
    h += '<div class="caja sinpad"><div class="fila" style="padding:14px 16px 4px"><h3>Compras (' + r.compras.length + ')</h3></div>';
    if (conCompras.length > 1) {
      var chPer = r.hayFamilia ? ordenPersonas(r).map(function (p) { var k = 'p:' + p.persona; return chipRev(esc(nombrePersona(p.persona)) + ' · ' + p.n, 'App.vjFiltro(\'' + q(k) + '\')', VJ.filtro === k); }).join('') : '';
      h += '<div class="chips desliza" style="padding:0 16px">' + chipRev('Todas · ' + r.compras.length, 'App.vjFiltro(\'\')', !VJ.filtro) + chPer + conCompras.map(function (k) { return chipRev(esc(cortoFuente(k)) + ' · ' + r.porTarjeta[k].n, 'App.vjFiltro(\'' + q(k) + '\')', VJ.filtro === k); }).join('') + '</div>';
      if (VJ.filtro && r.porTarjeta[VJ.filtro]) {
        var porC = {}; r.compras.forEach(function (c) { if (c.cuenta === VJ.filtro) porC[c.categoria] = (porC[c.categoria] || 0) + c.monto; });
        h += '<div class="vj-filtro"><div class="fila"><span style="display:flex;align-items:center;gap:6px">' + plasticoMini(VJ.filtro) + '<b>' + esc(VJ.filtro === 'Efectivo' ? 'Efectivo' : etiquetaCuenta(VJ.filtro)) + '</b></span><b style="font-size:19px">' + din(r.porTarjeta[VJ.filtro].monto, mon) + '</b></div>' +
          '<div class="suave chico">' + Object.keys(porC).sort(function (a, b) { return porC[b] - porC[a]; }).map(function (c) { return c + ' ' + din(porC[c], mon); }).join(' · ') + '</div></div>';
      }
    }
    h += (lista.length ? lista.map(function (c) {
      var m = c.mov;
      return '<button class="item" onclick="App.formCompraViaje(' + m.fila + ')"><span class="ico" style="background:transparent;font-size:18px">' + ICON_CAT[c.categoria] + '</span>' +
        '<span class="cuerpo"><span class="nombre" style="display:block">' + esc(nombreBonito(m.comercio) || 'Compra') + '</span><span class="det" style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">' + esc(fechaCorta(m.fecha).replace(/ \d{4}$/, '') + ' · ' + c.categoria + (c.antes ? ' · antes del viaje' : '') + (m.moneda !== mon ? ' · ' + txt(m.monto, m.moneda) : '')) + ' · ' + plasticoMini(c.cuenta) + esc(c.familia ? infoFamilia(c.cuenta).persona : r.hayFamilia ? miNombre() : cortoFuente(c.cuenta)) + '</span></span>' +
        '<span class="monto"><b style="display:block">' + din(c.monto, mon) + '</b></span></button>';
    }).join('') : '<div class="suave" style="padding:4px 16px 14px">Todavía no hay compras' + (VJ.filtro ? ' con esta tarjeta' : ' en estas fechas') + '.</div>') + '</div>';
    h += '<div class="dos"><button class="btn" onclick="App.formCompraManual(' + v.fila + ')">＋ Anotar compra a mano</button><button class="btn sec" onclick="App.formAgregarViaje(' + v.fila + ')">＋ Sumar una de la app</button></div>';
    h += '<button class="btn ' + (r.estado === 'Terminado' ? '' : 'sec') + '" style="width:100%;margin-top:8px" onclick="App.resumenViaje(' + v.fila + ')">📄 Resumen del viaje</button>';
    h += '<div class="suave chico" style="text-align:center">Las compras de las tarjetas elegidas en estas fechas entran solas' + (Object.keys(familia()).length ? ' (y las de la familia, si el viaje las incluye)' : '') + '. Lo pagado antes (vuelos, hotel) se suma con “Es del viaje”. Te avisamos al 80 % y al 100 %.</div>';
    $('p-viaje').innerHTML = h;
  }
  function vjFiltro(k) { VJ.filtro = k; pintar(); }
  // ---- v2.10.6 · tarjetas de la familia en el viaje: por persona y tarjeta
  function nombrePersona(p) { return p ? p : miNombre(); }
  function iconoPersona(p) { return p ? '👩' : '🙋'; }
  /** Personas del viaje: vos primero, después la familia (de más a menos gastado) */
  function ordenPersonas(r) { return Object.keys(r.porPersona).map(function (k) { return r.porPersona[k]; }).sort(function (a, b) { return (a.persona ? 1 : 0) - (b.persona ? 1 : 0) || b.monto - a.monto; }); }
  function porPersonaViaje(r, fuentes, mon) {
    var per = ordenPersonas(r), mias = per.filter(function (p) { return !p.persona; })[0];
    if (!mias) per.unshift(mias = { persona: '', monto: 0, n: 0, tarjetas: {} });
    fuentes.forEach(function (k) { if (!C.esFamilia({ cuenta: k }) && !mias.tarjetas[k]) mias.tarjetas[k] = { monto: 0, n: 0 }; });
    return '<div class="caja borde-acento" style="gap:4px"><div class="suave chico fuerte">POR PERSONA Y TARJETA</div>' + per.map(function (p, i) {
      var ks = Object.keys(p.tarjetas).sort(function (a, b) { return p.tarjetas[b].monto - p.tarjetas[a].monto; });
      return '<div class="fila vj-per"' + (i ? ' style="margin-top:10px"' : '') + '><b>' + iconoPersona(p.persona) + ' ' + esc(nombrePersona(p.persona)) + '</b><b>' + din(p.monto, mon) + '</b></div>' +
        (r.gastado ? barra(p.monto / r.gastado) : '') +
        ks.map(function (k) { var x = p.tarjetas[k]; return '<div class="fila chico vj-tj"><span style="display:flex;align-items:center;gap:6px;min-width:0">' + plasticoMini(k) + '<span style="overflow:hidden;text-overflow:ellipsis">' + esc(k === 'Efectivo' ? 'Efectivo' : C.esFamilia({ cuenta: k }) ? infoFamilia(k).nombre : etiquetaCuenta(k)) + '</span></span><span>' + din(x.monto, mon) + '</span></div>'; }).join('');
    }).join('') + '</div>';
  }
  /** Compras de antes del viaje que parecen del viaje (aerolínea, hotel, Booking…) */
  function candidatosAntes(v) {
    var ini = new Date(v.desde), lim = new Date(ini.getTime() - 120 * 86400000);
    return D.movimientos.filter(function (m) {
      var f = new Date(m.fecha);
      return m.fecha && (m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero') && f < ini && f >= lim && !m.viaje && /^(Vuelos|Hospedaje|Tours)$/.test(C.categoriaViaje(m)) && m.fila > 0;
    }).sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
  }
  function sugerenciaAntes(v, r) {
    if (r.estado === 'Terminado' || revTiene('vjsug', String(v.id))) return '';
    var c = candidatosAntes(v); if (!c.length) return '';
    return '<div class="caja borde-acento" style="gap:6px"><div style="font-size:14px">🔎 Encontré ' + c.length + ' compra' + (c.length === 1 ? '' : 's') + ' de antes que parece' + (c.length === 1 ? '' : 'n') + ' del viaje: ' +
      c.slice(0, 3).map(function (m) { return '<b>' + esc(nombreBonito(m.comercio)) + ' ' + txt(m.monto, m.moneda) + '</b>'; }).join(', ') + (c.length > 3 ? '…' : '') + '. ¿La' + (c.length === 1 ? '' : 's') + ' sumo?</div>' +
      '<div class="chips">' + chipRev('✓ Sumar ' + (c.length === 1 ? 'la' : 'las ' + c.length), 'App.vjSumarAntes(' + v.fila + ')', true) + chipRev('Elegir…', 'App.formAgregarViaje(' + v.fila + ',1)') + chipRev('No', 'App.vjNoSugerir(' + v.fila + ')') + '</div></div>';
  }
  function vjSumarAntes(fila) {
    var v = viajePorFila(fila), c = candidatosAntes(v);
    c.forEach(function (m) { encolar('marcarMovimiento', [m.fila, 'Viaje', '+' + C.categoriaViaje(m) + '@' + v.id, { monto: m.monto }], 'Del viaje: ' + (m.comercio || 'compra')); });
    pintar(); toast('✈ ' + c.length + ' compra' + (c.length === 1 ? '' : 's') + ' sumada' + (c.length === 1 ? '' : 's') + ' al viaje', 2500);
  }
  function vjNoSugerir(fila) { var v = viajePorFila(fila); if (v) revMarcar('vjsug', [String(v.id)]); pintar(); }
  /** Compra anotada a mano y después llegó la misma por correo → avisar para no duplicar */
  function repetidasViaje(v, r) {
    var manuales = r.compras.filter(function (c) { return c.mov.origen === 'Manual' && c.cuenta !== 'Efectivo' && /@/.test(c.mov.viaje || ''); }), out = '';
    manuales.forEach(function (c) {
      var m = c.mov; if (revTiene('vjdup', kMov(m))) return;
      var otra = D.movimientos.filter(function (x) { return x !== m && x.fila > 0 && x.origen !== 'Manual' && x.cuenta === m.cuenta && x.moneda === m.moneda && Math.abs(x.monto - m.monto) < 0.01 && Math.abs(new Date(x.fecha) - new Date(m.fecha)) < 36 * 3600000; })[0];
      if (!otra) return;
      out += '<div class="caja borde-acento" style="gap:6px"><div style="font-size:14px">¿Es la misma compra? Anotaste a mano <b>' + esc(nombreBonito(m.comercio)) + ' ' + txt(m.monto, m.moneda) + '</b> y llegó por correo <b>' + esc(nombreBonito(otra.comercio)) + '</b> (' + fechaCorta(otra.fecha).replace(/ \d{4}$/, '') + ').</div>' +
        '<div class="chips">' + chipRev('✓ Sí: borrar la de a mano', 'App.vjDupBorrar(' + m.fila + ',' + otra.fila + ')', true) + chipRev('Son distintas', 'App.vjDupNo(' + m.fila + ')') + '</div></div>';
    });
    return out;
  }
  function vjDupBorrar(manual, correo) {
    var m = movPorFila(manual), o = movPorFila(correo); if (!m) return;
    var mk = C.marcaViaje(m);
    borrarMovSilencioso(m, 'Listo: quedó solo la del correo', function () { if (o && mk.id) encolar('marcarMovimiento', [o.fila, 'Viaje', '+' + (mk.cat || C.categoriaViaje(o)) + '@' + mk.id, { monto: o.monto }], 'Del viaje: ' + (o.comercio || 'compra')); });
  }
  function vjDupNo(f) { var m = movPorFila(f); if (m) revMarcar('vjdup', [kMov(m)]); pintar(); }
  /** ＋ Anotar compra a mano (o gasto en efectivo) dentro del viaje */
  var CM2 = null;
  function formCompraManual(fila, fuente) {
    var v = viajePorFila(fila), fuentes = (v.tarjetas || []).filter(function (t) { return t !== C.SIN_FAMILIA; });
    if (fuentes.indexOf('Efectivo') < 0) fuentes.push('Efectivo');
    // v2.10.11: las tarjetas de la familia también (si el aviso no llegó todavía)
    var fam = (v.tarjetas || []).indexOf(C.SIN_FAMILIA) >= 0 ? [] : Object.keys(familia()).map(function (u4) { return 'Familia ••' + u4; });
    CM2 = { fila: fila, cat: 'Comida', fuente: fuente || fuentes[0] };
    var hoyIso = new Date().toISOString(), dentro = new Date() >= new Date(v.desde) && new Date() <= new Date(new Date(v.hasta).getTime() + 86400000);
    abrir('<div class="suave chico">✈ ' + esc(v.nombre) + '</div><h2>' + (fuente === 'Efectivo' ? '＋ Gasto en efectivo' : '＋ Anotar compra a mano') + '</h2>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:8px"><label class="campo compacto"><span>Monto</span><input id="cm-monto" class="monto" data-dinero inputmode="decimal"></label>' +
      '<label class="campo compacto"><span>Moneda</span><select id="cm-moneda"><option value="USD"' + (v.moneda === 'USD' ? ' selected' : '') + '>$</option><option value="CRC"' + (v.moneda === 'CRC' ? ' selected' : '') + '>₡</option></select></label></div>' +
      '<label class="campo compacto"><span>Descripción</span><input id="cm-desc" placeholder="Ej. Taxi al hotel"></label>' +
      '<label class="campo compacto"><span>Fecha</span><input id="cm-fecha" type="date" value="' + localInput(dentro ? hoyIso : v.desde) + '"></label>' +
      '<div class="suave chico fuerte" style="margin-top:8px">CATEGORÍA</div><div class="chips" id="cm-cats">' + C.CATS_VIAJE.map(function (c) { return chipRev(ICON_CAT[c] + ' ' + c, 'App.cmCat(\'' + c + '\')', c === CM2.cat); }).join('') + '</div>' +
      '<label class="campo compacto"><span>Pagado con</span><select id="cm-fuente">' + fuentes.map(function (k) { return '<option value="' + esc(k) + '"' + (k === CM2.fuente ? ' selected' : '') + '>' + esc(etiquetaFuente(k)) + '</option>'; }).join('') +
      fam.map(function (k) { return '<option value="' + esc(k) + '"' + (k === CM2.fuente ? ' selected' : '') + '>👪 ' + esc(etiquetaCuenta(k)) + '</option>'; }).join('') +
      D.cuentas.filter(function (c) { return c.activa && fuentes.indexOf(c.nombre) < 0 && c.tipo !== 'Préstamo' && c.tipo !== 'Inversión'; }).map(function (c) { return '<option value="' + esc(c.nombre) + '">Otra: ' + esc(etiquetaCuenta(c.nombre)) + '</option>'; }).join('') + '</select></label>' +
      '<div class="suave chico">Las compras con tarjeta normalmente llegan solas por correo. Usá esto para lo que no llega (efectivo, una tarjeta sin aviso, algo que pagó otra persona). Si después llega igual, la app te pregunta para no duplicarla.</div>' +
      '<div class="acciones"><button class="btn" id="cm-ok" onclick="App.guardarCompraManual()">Anotar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function cmCat(c) { CM2.cat = c; document.querySelectorAll('#cm-cats .chip').forEach(function (b) { b.classList.toggle('on', b.textContent.indexOf(c) >= 0); }); }
  function guardarCompraManual() {
    var v = viajePorFila(CM2.fila), monto = C.leerNumero(val('cm-monto'));
    if (!(monto > 0)) return toast('Escribí el monto.');
    var fuente = val('cm-fuente'), f = desdeInput(val('cm-fecha')) || new Date().toISOString();
    var fecha = new Date(f); var ahora = new Date(); fecha.setHours(ahora.getHours(), ahora.getMinutes(), 0, 0);
    var cat = CM2.cat, desc = val('cm-desc').trim() || (cat + (fuente === 'Efectivo' ? ' (efectivo)' : ''));
    encolar('guardarMovimiento', [{ fila: null, control: null, fecha: fecha.toISOString(), monto: monto, moneda: val('cm-moneda'), tipo: 'Gasto', comercio: desc, lugar: '', cuenta: fuente,
      categoria: (D.categorias || []).indexOf('Viajes') >= 0 ? 'Viajes' : '', sobre: '', nota: 'Viaje ' + v.nombre + (C.esFamilia({ cuenta: fuente }) ? '. Tarjeta de la familia (solo viajes)' : ''), origen: 'Manual', autorizacion: 'VJ-' + grupoNuevo(), viaje: '+' + cat + '@' + v.id, recordarRegla: false }], 'Viaje ' + v.nombre + ': ' + desc + ' · ' + txt(monto, val('cm-moneda')));
    hecho('✈ Anotado en ' + v.nombre + ': ' + desc);
  }
  /** 🏧 Retiro de cajero → efectivo del viaje (no es gasto) */
  function formRetiroViaje(fila) {
    var v = viajePorFila(fila), ini = new Date(new Date(v.desde).getTime() - 3 * 86400000), fin = new Date(new Date(v.hasta).getTime() + 86400000);
    var cand = D.movimientos.filter(function (m) { var f = new Date(m.fecha); return m.fecha && m.fila > 0 && f >= ini && f < fin && !m.viaje && (m.tipo === 'Gasto' || m.tipo === 'Transferencia') && /RETIRO|CAJERO|ATM|CASH|EFECTIVO/i.test((m.comercio || '') + ' ' + (m.nota || '')); });
    var ctas = cuentasAhorro();
    abrir('<div class="suave chico">✈ ' + esc(v.nombre) + '</div><h2>💵 Efectivo para el viaje</h2><div class="suave">Un retiro de cajero o plata que ya tenés en efectivo. No es un gasto del viaje: lo que gastes en efectivo sí cuenta.</div>' +
      (cand.length ? '<div class="suave chico fuerte" style="margin-top:10px">¿ES UNO DE ESTOS?</div><div class="caja sinpad">' + cand.map(function (m) {
        return '<button class="item" onclick="App.vjUsarRetiro(' + fila + ',' + m.fila + ')"><span class="cuerpo"><span class="nombre" style="display:block">' + esc(nombreBonito(m.comercio) || 'Retiro') + '</span><span class="det" style="display:block">' + esc(fechaCorta(m.fecha) + ' · ' + (etiquetaCuenta(m.cuenta) || '')) + '</span></span><span class="monto"><b>' + din(m.monto, m.moneda) + '</b></span></button>';
      }).join('') + '</div>' : '') +
      '<div class="suave chico fuerte" style="margin-top:10px">' + (cand.length ? 'O ANOTALO A MANO' : 'ANOTALO') + '</div>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:8px"><label class="campo compacto"><span>Monto</span><input id="rt-monto" class="monto" data-dinero inputmode="decimal"></label>' +
      '<label class="campo compacto"><span>Moneda</span><select id="rt-moneda"><option value="USD"' + (v.moneda === 'USD' ? ' selected' : '') + '>$</option><option value="CRC"' + (v.moneda === 'CRC' ? ' selected' : '') + '>₡</option></select></label></div>' +
      '<label class="campo compacto"><span>¿De dónde sale?</span><select id="rt-cuenta">' + ctas.map(function (c) { return '<option' + (c.nombre === cuentaPrincipal() ? ' selected' : '') + '>' + esc(c.nombre) + '</option>'; }).join('') + '<option value="Efectivo">💵 De ninguna cuenta (ya lo tengo en efectivo)</option></select></label>' +
      '<div class="suave chico">Si ya lo tenías en efectivo, no toca tus cuentas ni sobres: solo suma a lo que llevás al viaje.</div>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarRetiroViaje(' + fila + ')">Anotar retiro</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function vjUsarRetiro(fila, mf) {
    var v = viajePorFila(fila), m = movPorFila(mf); if (!m) return;
    encolar('marcarMovimiento', [mf, 'Viaje', 'Efectivo@' + v.id, { monto: m.monto }], 'Retiro para el viaje ' + v.nombre);
    hecho('🏧 Retiro pasado a efectivo del viaje');
  }
  /** v2.10.7: tocar un retiro del viaje → quitarlo del viaje (sigue en tu cuenta) o borrarlo si lo anotaste a mano */
  function formRetiroQuitar(vf, mf) {
    var v = viajePorFila(vf), m = movPorFila(mf); if (!m || !v) return;
    var aMano = /^VJR-/.test(m.autorizacion || '') || C.normNom(m.cuenta || '') === 'efectivo';
    abrir('<div class="suave chico">✈ ' + esc(v.nombre) + ' · efectivo</div><h2>🏧 ' + esc(nombreBonito(m.comercio) || 'Retiro') + '</h2>' +
      '<div class="caja" style="gap:4px"><div class="fila"><span class="suave">Monto</span><b>' + din(m.monto, m.moneda) + '</b></div><div class="fila chico"><span class="suave">Fecha</span><span>' + esc(fechaCorta(m.fecha)) + '</span></div><div class="fila chico"><span class="suave">Cuenta</span><span>' + esc(etiquetaCuenta(m.cuenta) || '—') + '</span></div></div>' +
      '<div class="suave chico" style="margin-top:8px">' + (aMano ? 'Lo anotaste a mano en el viaje. Si no pasó, borralo.' : 'Es un movimiento real de tu cuenta: al quitarlo del viaje sigue igual en tu cuenta y sobres; solo deja de contar como efectivo del viaje.') + '</div>' +
      '<div class="acciones">' + (aMano ? '<button class="btn peligro" onclick="App.retiroBorrar(' + mf + ')">🗑 Borrar</button>' : '') + (C.normNom(m.cuenta || '') === 'efectivo' ? '' : '<button class="btn' + (aMano ? ' sec' : '') + '" onclick="App.retiroQuitar(' + mf + ')">Quitar del viaje</button>') + '<button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function retiroQuitar(mf) { var m = movPorFila(mf); if (!m) return; encolar('marcarMovimiento', [mf, 'Viaje', 'Fuera', { monto: m.monto }], 'Retiro fuera del viaje'); hecho('🏧 Retiro quitado del viaje (sigue en tu cuenta)'); }
  function retiroBorrar(mf) { var m = movPorFila(mf); if (!m) return; cerrar(); borrarMovSilencioso(m, '🗑 Retiro borrado'); }
  function guardarRetiroViaje(fila) {
    var v = viajePorFila(fila), monto = C.leerNumero(val('rt-monto'));
    if (!(monto > 0)) return toast('Escribí el monto.');
    var propio = val('rt-cuenta') === 'Efectivo';
    encolar('guardarMovimiento', [{ fila: null, control: null, fecha: new Date().toISOString(), monto: monto, moneda: val('rt-moneda'), tipo: 'Gasto', comercio: propio ? 'Efectivo que ya tenía' : 'Retiro de cajero (efectivo del viaje)', lugar: '', cuenta: val('rt-cuenta'),
      categoria: '', sobre: '', nota: 'Viaje ' + v.nombre, origen: 'Manual', autorizacion: 'VJR-' + grupoNuevo(), viaje: 'Efectivo@' + v.id, recordarRegla: false }], (propio ? 'Efectivo para el viaje · ' : 'Retiro de cajero · ') + txt(monto, val('rt-moneda')));
    hecho(propio ? '💵 Efectivo anotado para el viaje' : '🏧 Retiro anotado como efectivo del viaje');
  }
  /** 📄 Resumen del viaje (con PDF y compartir) */
  function datosResumenViaje(v) {
    var r = C.viaje(D, v, hoy), mon = r.moneda;
    var prev = (D.viajes || []).filter(function (x) { return x !== v && x.desde && new Date(x.hasta) < new Date(v.desde); }).sort(function (a, b) { return new Date(b.hasta) - new Date(a.hasta); })[0];
    var rp = prev ? C.viaje(D, prev, hoy) : null;
    var cats = C.CATS_VIAJE.filter(function (c) { return r.porCategoria[c] > 0; }).sort(function (a, b) { return r.porCategoria[b] - r.porCategoria[a]; }).map(function (c) { return [c, r.porCategoria[c]]; });
    var tarj = Object.keys(r.porTarjeta).sort(function (a, b) { return r.porTarjeta[b].monto - r.porTarjeta[a].monto; }).map(function (k) { return [k === 'Efectivo' ? 'Efectivo' : etiquetaCuenta(k), r.porTarjeta[k].monto]; });
    var personas = r.hayFamilia ? ordenPersonas(r).map(function (p) {
      return { persona: p.persona, nombre: nombrePersona(p.persona), monto: p.monto, n: p.n, tarjetas: Object.keys(p.tarjetas).sort(function (a, b) { return p.tarjetas[b].monto - p.tarjetas[a].monto; }).map(function (k) {
        return { cuenta: k, nombre: k === 'Efectivo' ? 'Efectivo' : C.esFamilia({ cuenta: k }) ? infoFamilia(k).nombre + ' ••' + infoFamilia(k).u4 : etiquetaCuenta(k), monto: p.tarjetas[k].monto,
          compras: r.compras.filter(function (c) { return c.cuenta === k; }).slice().reverse().map(function (c) { return [fechaCorta(c.mov.fecha), nombreBonito(c.mov.comercio) || 'Compra', c.categoria, c.monto]; }) };
      }) };
    }) : null;
    return { v: v, r: r, mon: mon, cats: cats, tarj: tarj, prev: prev, rp: rp, personas: personas };
  }
  function resumenViaje(fila) {
    var v = viajePorFila(fila), x = datosResumenViaje(v), r = x.r, mon = x.mon;
    var lin = function (a, b, cls) { return '<div class="fila chico"><span>' + a + '</span><b class="' + (cls || '') + '">' + b + '</b></div>'; };
    abrir('<div class="suave chico">' + (r.estado === 'Terminado' ? 'Viaje terminado' : 'Viaje ' + r.estado.toLowerCase()) + ' · ' + fechaCorta(v.desde) + ' al ' + fechaCorta(v.hasta) + '</div><h2>✈ ' + esc(v.nombre) + ' · resumen</h2>' +
      '<div class="caja" style="gap:4px"><div class="fila"><div><div class="suave chico">Costo total · ' + r.diasTotal + ' día' + (r.diasTotal === 1 ? '' : 's') + '</div><b style="font-size:24px">' + din(r.gastado, mon) + '</b></div><div style="text-align:right"><div class="suave chico">límite ' + din(r.limite, mon) + '</div><b class="' + (r.disponible < 0 ? 'rojo' : 'verde-pos') + '">' + (r.disponible < 0 ? din(-r.disponible, mon) + ' arriba' : din(r.disponible, mon) + ' debajo ✓') + '</b></div></div>' +
      lin('Por día', din(r.porDiaTotal, mon)) + (r.antes > 0.004 ? lin('Antes / durante', din(r.antes, mon) + ' / ' + din(r.durante, mon)) : '') + '</div>' +
      (x.cats.length ? '<div class="caja" style="gap:4px"><div class="suave chico fuerte">POR CATEGORÍA</div>' + x.cats.map(function (c) { return lin(ICON_CAT[c[0]] + ' ' + c[0], din(c[1], mon)); }).join('') + '</div>' : '') +
      (x.personas ? '<div class="caja" style="gap:4px"><div class="suave chico fuerte">POR PERSONA Y TARJETA</div>' + x.personas.map(function (p) { return lin('<b>' + iconoPersona(p.persona) + ' ' + esc(p.nombre) + '</b>', din(p.monto, mon)) + p.tarjetas.map(function (t) { return '<div class="fila chico suave" style="padding-left:22px"><span>' + esc(t.nombre) + '</span><span>' + din(t.monto, mon) + '</span></div>'; }).join(''); }).join('') + '</div>' :
      x.tarj.length ? '<div class="caja" style="gap:4px"><div class="suave chico fuerte">POR TARJETA</div>' + x.tarj.map(function (t) { return lin((t[0] === 'Efectivo' ? '💵 ' : '💳 ') + esc(t[0]), din(t[1], mon)); }).join('') + '</div>' : '') +
      (x.prev ? '<div class="caja" style="gap:4px"><div class="suave chico fuerte">COMPARADO CON</div>' + lin(esc(x.prev.nombre) + ' · ' + fechaCorta(x.prev.desde) + ' (' + x.rp.diasTotal + ' días)', din(x.rp.porDiaTotal, x.rp.moneda) + ' por día') + '</div>' : '') +
      '<div class="dos"><button class="btn" id="vr-pdf" onclick="App.pdfViaje(' + fila + ',this)">📄 PDF' + (x.personas ? ' completo' : '') + '</button><button class="btn sec" onclick="App.compartirViaje(' + fila + ')">↗ Compartir</button></div>' +
      (x.personas ? '<div class="chips" style="margin-top:8px;flex-wrap:wrap">' + x.personas.map(function (p, i) { return chipRev('📄 Solo ' + esc(p.nombre), 'App.pdfViaje(' + fila + ',this,' + i + ')'); }).join('') + '</div><div class="suave chico" style="margin-top:4px">El PDF trae el resumen y después una página por tarjeta, para comparar con cada estado de cuenta.</div>' : '') +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function textoViaje(fila) {
    var v = viajePorFila(fila), x = datosResumenViaje(v), r = x.r, mon = x.mon;
    return '✈ ' + v.nombre + ' (' + fechaCorta(v.desde) + ' al ' + fechaCorta(v.hasta) + ')\nCosto total: ' + txt(r.gastado, mon) + ' de ' + txt(r.limite, mon) + ' · ' + txt(r.porDiaTotal, mon) + ' por día' +
      (r.antes > 0.004 ? '\nAntes del viaje ' + txt(r.antes, mon) + ' · durante ' + txt(r.durante, mon) : '') +
      (x.cats.length ? '\n\nPor categoría:\n' + x.cats.map(function (c) { return '• ' + c[0] + ': ' + txt(c[1], mon); }).join('\n') : '') +
      (x.personas ? '\n\nPor persona y tarjeta:\n' + x.personas.map(function (p) { return '• ' + p.nombre + ': ' + txt(p.monto, mon) + '\n' + p.tarjetas.map(function (t) { return '   – ' + t.nombre + ': ' + txt(t.monto, mon); }).join('\n'); }).join('\n') :
      x.tarj.length ? '\n\nPor tarjeta:\n' + x.tarj.map(function (t) { return '• ' + t[0] + ': ' + txt(t[1], mon); }).join('\n') : '');
  }
  function compartirViaje(fila) {
    var t = textoViaje(fila);
    if (navigator.share) navigator.share({ title: 'Resumen del viaje', text: t }).catch(function () { /* cancelado */ });
    else navigator.clipboard.writeText(t).then(function () { toast('📋 Resumen copiado'); }, function () { toast('No se pudo copiar'); });
  }
  function pdfViaje(fila, boton, soloI) {
    var v = viajePorFila(fila), x = datosResumenViaje(v), solo = (soloI !== undefined && x.personas) ? x.personas[soloI] : null;
    if (solo) {   // v2.10.6: PDF de una sola persona (sus tarjetas y sus compras)
      var rs = Object.assign({}, x.r, { gastado: solo.monto, porDiaTotal: solo.monto / x.r.diasTotal, compras: x.r.compras.filter(function (c) { return c.persona === solo.persona; }), presupuesto: null });
      var pc = {}; rs.compras.forEach(function (c) { pc[c.categoria] = (pc[c.categoria] || 0) + c.monto; });
      x = Object.assign({}, x, { r: rs, prev: null, personas: [solo], cats: Object.keys(pc).sort(function (a, b) { return pc[b] - pc[a]; }).map(function (c) { return [c, pc[c]]; }), totalViaje: x.r.gastado });
    }
    if (boton) boton.disabled = true;
    toast('Preparando el PDF…', 6000);
    cargarScript('js/vendor/pdf-lib.min.js').then(function () {
      return PDFViaje.construir(window.PDFLib, {
        nombre: v.nombre, desde: v.desde, hasta: v.hasta, moneda: x.mon, r: x.r, cats: x.cats, tarj: x.tarj, personas: x.personas, solo: solo ? solo.nombre : '', totalViaje: x.totalViaje,
        prev: x.prev ? { nombre: x.prev.nombre, desde: x.prev.desde, dias: x.rp.diasTotal, porDia: x.rp.porDiaTotal, moneda: x.rp.moneda } : null,
        compras: x.r.compras.slice().reverse().map(function (c) { return [fechaCorta(c.mov.fecha), nombreBonito(c.mov.comercio) || 'Compra', c.categoria, c.cuenta === 'Efectivo' ? 'Efectivo' : (x.personas ? (c.familia ? infoFamilia(c.cuenta).persona + ' ••' + c.familia : miNombre() + ' ' + (((cuentaPorNombre(c.cuenta) || {}).ultimos4) ? '••' + cuentaPorNombre(c.cuenta).ultimos4 : c.cuenta)) : plasticoTexto(c.cuenta)), c.monto]; })
      });
    }).then(function (bytes) {
      if (boton) boton.disabled = false;
      return compartirArchivo(bytes, 'Viaje ' + v.nombre.replace(/[\\/:*?"<>|]/g, '') + (solo ? ' - ' + solo.nombre : '') + '.pdf', 'application/pdf', 'Resumen del viaje ' + v.nombre);
    }).catch(function (e) { if (boton) boton.disabled = false; toast('⚠️ No se pudo crear el PDF: ' + (e && e.message ? e.message : e), 6000); });
  }
  /** Dentro de un movimiento: ✈ Es del viaje */
  function bloqueViajeDeMov(m) {
    if (!m || !(D.viajes || []).length) return '';
    var mk = C.marcaViaje(m), ve = mk.efectivo && C.normNom(m.cuenta || '') !== 'efectivo' && (D.viajes || []).filter(function (v) { return v.id === mk.id; })[0];
    if (ve) return '<div class="caja" style="margin-top:14px;background:var(--fondo);gap:6px"><b style="font-size:14px">🏧 Efectivo del viaje ' + esc(ve.nombre) + '</b><span class="suave chico">No cuenta como gasto: es plata que llevaste en efectivo.</span><div class="chips">' + chipRev('Ver viaje', 'App.cerrar();App.verViaje(' + ve.fila + ')') + chipRev('Quitar del viaje', 'App.retiroQuitar(' + m.fila + ')') + '</div></div>';
    if (m.tipo !== 'Gasto' && m.tipo !== 'Compra tasa cero') return '';
    var en = (D.viajes || []).filter(function (v) { return C.enViaje(v, m); })[0];
    if (en) return '<div class="caja" style="margin-top:14px;background:var(--fondo);gap:6px"><b style="font-size:14px">✈ Es del viaje ' + esc(en.nombre) + '</b><div class="chips">' + chipRev('Ver viaje', 'App.cerrar();App.verViaje(' + en.fila + ')') + chipRev('Sacar del viaje', 'App.vjSacar(' + m.fila + ')') + '</div></div>';
    var vs = (D.viajes || []).filter(function (v) { return v.desde && new Date(v.hasta) > new Date(hoy.getTime() - 60 * 86400000); }).sort(function (a, b) { return new Date(a.desde) - new Date(b.desde); });
    if (!vs.length) return '';
    return '<div class="caja" style="margin-top:14px;background:var(--fondo);gap:6px"><b style="font-size:14px">✈ ¿Es de un viaje?</b><span class="suave chico">Sumala aunque sea de antes de las fechas (vuelos, hotel…).</span><div class="chips">' +
      vs.map(function (v) { return chipRev(esc(v.nombre) + ' · ' + fechaCorta(v.desde).replace(/ \d{4}$/, ''), 'App.vjSumar(' + m.fila + ',' + v.fila + ')'); }).join('') + '</div></div>';
  }
  function vjSumar(mf, vf) { var m = movPorFila(mf), v = viajePorFila(vf); if (!m || !v) return; encolar('marcarMovimiento', [mf, 'Viaje', '+' + C.categoriaViaje(m) + '@' + v.id, { monto: m.monto }], 'Del viaje ' + v.nombre + ': ' + (m.comercio || 'compra')); hecho('✈ Sumada al viaje ' + v.nombre); }
  function vjSacar(mf) { var m = movPorFila(mf); if (!m) return; encolar('marcarMovimiento', [mf, 'Viaje', 'Fuera', { monto: m.monto }], 'Fuera del viaje: ' + (m.comercio || 'compra')); hecho('Compra sacada del viaje'); }
  function formViaje(fila) {
    var v = fila ? viajePorFila(fila) : null;
    var hoyIso = new Date().toISOString();
    var tarjetas = D.cuentas.filter(function (c) { return c.activa && c.tipo !== 'Préstamo' && c.tipo !== 'Inversión'; }).map(function (c) { return c.nombre; }).concat(['Efectivo']);
    var sel = v ? v.tarjetas : D.cuentas.filter(function (c) { return c.activa && c.tipo === 'Tarjeta de crédito'; }).slice(0, 1).map(function (c) { return c.nombre; });
    abrir('<h2>' + (v ? 'Editar viaje' : 'Nuevo presupuesto') + '</h2>' +
      '<label class="campo"><span>Nombre</span><input id="vj-nombre" value="' + esc(v ? v.nombre : '') + '" placeholder="Ej. Viaje a Panamá"></label>' +
      '<div class="dos-campos"><label class="campo compacto"><span>Desde</span><input id="vj-desde" type="date" value="' + localInput(v ? v.desde : hoyIso) + '"></label>' +
      '<label class="campo compacto"><span>Hasta</span><input id="vj-hasta" type="date" value="' + localInput(v ? v.hasta : hoyIso) + '"></label></div>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:8px"><label class="campo compacto"><span>Límite</span><input id="vj-limite" data-dinero inputmode="decimal" value="' + (v ? String(v.limite).replace('.', ',') : '') + '" placeholder="2.000"></label>' +
      '<label class="campo compacto"><span>Moneda</span><select id="vj-moneda"><option value="USD"' + (!v || v.moneda === 'USD' ? ' selected' : '') + '>$</option><option value="CRC"' + (v && v.moneda === 'CRC' ? ' selected' : '') + '>₡</option></select></label></div>' +
      '<details class="vj-pres"' + (v && v.presupuesto && Object.keys(v.presupuesto).length ? ' open' : '') + '><summary class="suave chico fuerte">PRESUPUESTO POR CATEGORÍA (OPCIONAL) ›</summary>' +
        C.CATS_VIAJE.map(function (c) { var x = v && v.presupuesto ? v.presupuesto[c] : ''; return '<div class="fila vj-pc"><span>' + ICON_CAT[c] + ' ' + c + '</span><input class="monto pl-in vj-cat" data-cat="' + c + '" data-dinero inputmode="decimal" value="' + (x ? String(x).replace('.', ',') : '') + '" oninput="App.vjSumaPres()"></div>'; }).join('') +
        '<div class="fila" style="padding-top:6px"><b>Suma</b><b id="vj-suma">—</b></div><button type="button" class="btn sec chico" style="margin-top:6px" onclick="App.vjRepartir()">↔ Repartir el límite solo</button>' +
        '<div class="suave chico" style="margin-top:4px">Si no ponés montos, se ve solo el total (como siempre).</div></details>' +
      '<div class="suave chico fuerte" style="margin-top:12px">TARJETAS O CUENTAS DEL VIAJE</div>' +
      tarjetas.map(function (t) { return '<label class="check" style="margin-top:8px"><input type="checkbox" class="vj-t" value="' + esc(t) + '"' + (sel.indexOf(t) >= 0 ? ' checked' : '') + '> ' + esc(t === 'Efectivo' ? 'Efectivo (gastos sin cuenta)' : etiquetaCuenta(t)) + '</label>'; }).join('') +
      (Object.keys(familia()).length ? '<label class="check" style="margin-top:8px"><input type="checkbox" id="vj-fam"' + (sel.indexOf(C.SIN_FAMILIA) < 0 ? ' checked' : '') + '> 👪 Tarjetas de la familia (' + esc(personasFamilia().join(', ')) + ')</label>' : '') +
      (D.fondos && D.fondos.length ? '<label class="campo compacto"><span>Ligado a un fondo (opcional)</span><select id="vj-sub"><option value="">— Ninguno —</option>' + opcionesSubcuenta(v ? v.subcuenta : '') + '</select></label>' : '') +
      (v ? '<label class="check"><input type="checkbox" id="vj-activo"' + (v.activo ? ' checked' : '') + '> Activo (avisos y tarjeta en Inicio)</label>' : '') +
      '<div class="acciones"><button class="btn" id="vj-ok" onclick="App.guardarViaje(' + (fila || 0) + ')">Guardar</button>' +
      (v ? '<button class="btn peligro" id="vj-borrar" onclick="App.borrarViaje(' + fila + ')">Eliminar presupuesto</button>' : '') +
      '<button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    setTimeout(vjSumaPres, 30);
  }
  function guardarViaje(fila) {
    var v0 = fila ? viajePorFila(fila) : null;
    var v = { fila: fila || null, nombre: val('vj-nombre').trim(), desde: desdeInput(val('vj-desde')), hasta: desdeInput(val('vj-hasta')), limite: C.leerNumero(val('vj-limite')),
      moneda: val('vj-moneda'), tarjetas: Array.prototype.slice.call(document.querySelectorAll('.vj-t:checked')).map(function (e) { return e.value; }),
      subcuenta: $('vj-sub') ? val('vj-sub') : '', activo: $('vj-activo') ? $('vj-activo').checked : true, id: v0 ? v0.id : undefined, presupuesto: leerPresViaje() };
    if (!v.nombre) return toast('Falta el nombre.');
    if (!v.limite || v.limite <= 0) return toast('Escribí el límite.');
    if (!v.desde || !v.hasta) return toast('Elegí las fechas.');
    if (!v.tarjetas.length && !($('vj-fam') && $('vj-fam').checked)) return toast('Elegí al menos una tarjeta o cuenta.');
    if ($('vj-fam') && !$('vj-fam').checked) v.tarjetas.push(C.SIN_FAMILIA);
    else if (!$('vj-fam') && v0 && (v0.tarjetas || []).indexOf(C.SIN_FAMILIA) >= 0) v.tarjetas.push(C.SIN_FAMILIA);
    if (v0 && v.limite > v0.limite) v.reiniciarAvisos = true;
    srv('guardarViaje', [v], function (f) { if (!fila) viajeSel = f; listo('✅ Presupuesto guardado'); if (!fila) setTimeout(function () { ir('viaje'); }, 0); }, $('vj-ok'));
  }
  function leerPresViaje() {
    var o = {}; document.querySelectorAll('.vj-cat').forEach(function (e) { var n = C.leerNumero(e.value); if (n > 0) o[e.getAttribute('data-cat')] = n; });
    return o;
  }
  function vjSumaPres() {
    var o = leerPresViaje(), t = 0; Object.keys(o).forEach(function (k) { t += o[k]; });
    var lim = C.leerNumero(val('vj-limite')) || 0, mon = val('vj-moneda') || 'USD', e = $('vj-suma'); if (!e) return;
    if (!t) { e.textContent = '—'; e.className = ''; return; }
    e.textContent = txt(t, mon) + (lim ? (Math.abs(t - lim) < 0.5 ? ' ✓ igual al límite' : t > lim ? ' (más que el límite)' : ' (faltan ' + txt(lim - t, mon) + ')') : '');
    e.className = lim && Math.abs(t - lim) < 0.5 ? 'verde-pos' : 'acento';
  }
  /** Reparte el límite según cómo gastaste en viajes anteriores (o una base: vuelos y hotel 30 %, comida 20 %…) */
  function vjRepartir() {
    var lim = C.leerNumero(val('vj-limite')); if (!(lim > 0)) return toast('Primero poné el límite.');
    var tot = {}, suma = 0;
    (D.viajes || []).forEach(function (v) { var r = C.viaje(D, v, hoy); if (r.estado !== 'Terminado') return; C.CATS_VIAJE.forEach(function (c) { tot[c] = (tot[c] || 0) + r.porCategoria[c]; suma += r.porCategoria[c]; }); });
    var base = suma > 0 ? tot : { Vuelos: 30, Hospedaje: 30, Comida: 20, Transporte: 10, Tours: 5, Compras: 5, Otros: 0 };
    var sb = 0; C.CATS_VIAJE.forEach(function (c) { sb += base[c] || 0; });
    document.querySelectorAll('.vj-cat').forEach(function (e) { var c = e.getAttribute('data-cat'), n = Math.round(lim * (base[c] || 0) / sb); e.value = n ? formatoMonto(String(n)) : ''; });
    vjSumaPres(); toast(suma > 0 ? 'Repartido según tus viajes anteriores' : 'Repartido con una base; ajustalo a tu gusto', 2500);
  }
  function borrarViaje(fila) {
    var b = $('vj-borrar');
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Tocá otra vez'; return; }
    srv('eliminarViaje', [fila], function () { pantalla = 'viajes'; listo('Presupuesto eliminado'); }, b);
  }
  function formLimiteViaje(fila) {
    var v = viajePorFila(fila);
    abrir('<h2>Cambiar límite</h2><label class="campo"><span>Límite (' + (v.moneda === 'USD' ? '$' : '₡') + ')</span><input id="vl-limite" data-dinero inputmode="decimal" value="' + String(v.limite).replace('.', ',') + '"></label>' +
      '<div class="acciones"><button class="btn" id="vl-ok" onclick="App.guardarLimiteViaje(' + fila + ')">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarLimiteViaje(fila) {
    var v = JSON.parse(JSON.stringify(viajePorFila(fila))), n = C.leerNumero(val('vl-limite'));
    if (!n || n <= 0) return toast('Escribí el límite.');
    v.reiniciarAvisos = n > v.limite; v.limite = n;
    srv('guardarViaje', [v], function () { listo('✅ Límite actualizado'); }, $('vl-ok'));
  }
  function formCompraViaje(fila) {
    var m = movPorFila(fila), cat = C.categoriaViaje(m);
    abrir('<div class="suave chico">' + fechaCorta(m.fecha) + ' · ' + esc(etiquetaCuenta(m.cuenta) || 'sin cuenta') + '</div><h2>' + esc(m.comercio || 'Compra') + '</h2>' +
      '<div class="grande" style="font-size:24px;font-weight:800">' + din(m.monto, m.moneda) + '</div>' +
      '<div class="suave chico fuerte" style="margin-top:12px">CATEGORÍA DEL VIAJE</div><div class="chips" style="margin-top:6px">' +
      C.CATS_VIAJE.map(function (c) { var mk = C.marcaViaje(m); return '<button class="chip' + (c === cat ? ' on' : '') + '" onclick="App.marcarViaje(' + fila + ',\'' + (mk.mas ? '+' : '') + c + (mk.id ? '@' + mk.id : '') + '\',this)">' + ICON_CAT[c] + ' ' + c + '</button>'; }).join('') + '</div>' +
      '<div class="acciones"><button class="btn peligro" onclick="App.marcarViaje(' + fila + ',\'Fuera\',this)">Sacar del viaje</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function marcarViaje(fila, valor, boton) {
    var m = movPorFila(fila);
    encolar('marcarMovimiento', [fila, 'Viaje', valor, { monto: m.monto }], 'Viaje: ' + (m.comercio || 'compra') + ' · ' + (valor === 'Fuera' ? 'fuera' : valor.replace('+', '')));
    hecho(valor === 'Fuera' ? 'Compra sacada del viaje' : '✅ ' + valor.replace('+', '').replace(/@.*$/, '') + (valor.charAt(0) === '+' ? ' · agregada al viaje' : ''));
  }
  function formAgregarViaje(fila, soloAntes) {
    var v = viajePorFila(fila);
    var ini = new Date(v.desde), fin = new Date(new Date(v.hasta).getTime() + 86400000), lim = new Date(ini.getTime() - 120 * 86400000);
    var cand = D.movimientos.filter(function (m) {
      var f = new Date(m.fecha);
      return m.fila > 0 && (m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero') && f >= (soloAntes ? lim : lim) && f < (soloAntes ? ini : fin) && !C.enViaje(v, m) && !C.marcaViaje(m).id && !C.marcaViaje(m).efectivo;
    }).sort(function (a, b) { var ca = /^(Vuelos|Hospedaje)$/.test(C.categoriaViaje(a)) ? 0 : 1, cb = /^(Vuelos|Hospedaje)$/.test(C.categoriaViaje(b)) ? 0 : 1; return ca - cb || new Date(b.fecha) - new Date(a.fecha); });
    abrir('<h2>Sumar al viaje</h2><div class="suave">Compras que ya están en la app (también las de antes del viaje: vuelos, hotel…). Tocá una para sumarla.</div>' +
      (cand.length ? '<div class="caja sinpad" style="margin-top:10px">' + cand.slice(0, 50).map(function (m) {
        return '<button class="item" onclick="App.marcarViaje(' + m.fila + ',\'+' + C.categoriaViaje(m) + (new Date(m.fecha) < ini ? '@' + v.id : '') + '\',this)"><span class="cuerpo"><span class="nombre" style="display:block">' + esc(m.comercio || 'Compra') + (new Date(m.fecha) < ini ? ' <span class="pill" style="font-size:10px;padding:1px 6px">antes</span>' : '') + '</span>' +
          '<span class="det" style="display:block">' + esc(fechaCorta(m.fecha) + ' · ' + (etiquetaCuenta(m.cuenta) || 'sin cuenta')) + '</span></span><span class="monto"><b>' + din(m.monto, m.moneda) + '</b></span></button>';
      }).join('') + '</div>' : '<div class="caja vacio" style="margin-top:10px">No hay otras compras en esas fechas.</div>') +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }

  function formSobresEspeciales() {
    var esp = D.sobreEspecial || {};
    var sel = function (id, actual) {
      return '<select id="' + id + '"><option value="">— Ninguno —</option>' + D.sobres.map(function (s) { return '<option value="' + esc(s.nombre) + '"' + (s.nombre === actual ? ' selected' : '') + '>' + esc(nomSobre(s.nombre)) + '</option>'; }).join('') + '</select>';
    };
    abrir('<h2>Sobres especiales</h2><div class="suave">Elegí cuál de tus sobres cumple cada función. Les podés poner el nombre que quieras.</div>' +
      '<label class="campo"><span>Préstamo de casa (los pagos del préstamo salen solos de aquí)</span>' + sel('se-prestamo', esp.prestamo) + '</label>' +
      '<label class="campo"><span>Fondos de inversión (las inversiones de BCR SAFI salen solas de aquí)</span>' + sel('se-fondos', esp.fondos) + '</label>' +
      '<label class="campo"><span>Pago de tarjetas (botón "Todo de…" al asignar un pago)</span>' + sel('se-tarjetas', esp.tarjetas) + '</label>' +
      '<div class="acciones"><button class="btn" id="se-ok" onclick="App.guardarSobresEspeciales()">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarSobresEspeciales() {
    srv('guardarSobresEspeciales', [{ prestamo: val('se-prestamo'), fondos: val('se-fondos'), tarjetas: val('se-tarjetas') }], function () { listo('✅ Sobres especiales guardados'); }, $('se-ok'));
  }
  function formSobresDesde() {
    abrir('<h2>Saldos desde</h2><div class="suave">La fecha de los saldos iniciales de la pestaña Sobres. Los movimientos de antes no cuentan para los sobres.</div>' +
      '<label class="campo"><span>Fecha</span><input id="sd-fecha" type="date" value="' + localInput(D.sobresDesde) + '"></label>' +
      '<div class="acciones"><button class="btn" id="sd-ok" onclick="App.guardarSobresDesde()">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarSobresDesde() { var f = desdeInput(val('sd-fecha')); if (!f) return toast('Elegí una fecha.'); srv('guardarSobresDesde', [f], function () { listo('✅ Fecha guardada'); }, $('sd-ok')); }

  // ------------------------------------------------------------ PRÉSTAMO
  function pPrestamo() {
    var p = D.prestamo;
    var h = '<div class="cab"><div class="atras-cab">' + botonAtras() + '<div><div class="sobretitulo">BCR · Operación ' + esc(p.operacion) + '</div><h1 class="titulo">Préstamo de casa</h1></div></div>' +
      '<button class="btn-icono" aria-label="Simular abonos en la calculadora" onclick="App.usarCasa()">' + ico('flechas') + '</button></div>';
    h += '<div class="hero oscuro"><div class="et" style="font-size:13px;font-weight:600">Saldo pendiente</div><div class="grande">' + din(p.saldo, 'CRC', true) + '</div>' +
      barra(p.pagadoPct) + '<div class="fila chico" style="opacity:.9"><span>Pagado ' + Math.round((p.pagadoPct || 0) * 100) + '% de ' + din(p.saldoInicial, 'CRC') + '</span><span>Faltan ' + p.restantes + ' cuotas</span></div></div>';
    h += '<div class="tres"><div class="mini"><div class="et">Próxima cuota</div><div class="v">' + din(p.estimado.total, 'CRC') + '</div></div>' +
      '<div class="mini"><div class="et">Tasa</div><div class="v">' + C.pct(p.tasa) + '</div></div>' +
      '<div class="mini"><div class="et">Vence</div><div class="v">' + fechaCorta(p.proximoVenc).replace(/ \d{4}$/, '') + '</div></div></div>';
    h += '<div class="caja"><div class="fila"><h3>Próxima cuota (estimado)</h3><span class="pill">TBP ' + C.pct(p.tbp) + ' + 3</span></div>' +
      '<div class="fila chico"><span class="suave">Abono a principal</span><span>' + din(p.estimado.principal, 'CRC', true) + '</span></div>' +
      '<div class="fila chico"><span class="suave">Intereses</span><span>' + din(p.estimado.intereses, 'CRC', true) + '</span></div>' +
      '<div class="fila chico"><span class="suave">Pólizas</span><span>' + din(p.estimado.polizas, 'CRC', true) + '</span></div>' +
      '<div class="fila"><b>Total estimado</b><b>' + din(p.estimado.total, 'CRC', true) + '</b></div>' +
      '<div class="dos"><button class="btn sec chico" style="justify-content:center" onclick="App.formPago()">Registrar pago</button><button class="btn sec chico" style="justify-content:center" onclick="App.formTBP()">Anotar TBP</button></div></div>';

    // saldo por año
    var porAnio = {};
    p.pagos.forEach(function (x) { if (x.fecha && x.saldo !== null) porAnio[new Date(x.fecha).getFullYear()] = x.saldo; });
    var anios = Object.keys(porAnio).sort().slice(-8);
    if (anios.length) {
      var max = Math.max.apply(null, anios.map(function (a) { return porAnio[a]; }));
      var cols = 'grid-template-columns:repeat(' + anios.length + ',minmax(0,1fr))';
      h += plegable('pr-anio', 'Saldo al cierre de cada año', '', '<div class="graf" style="' + cols + '" role="img" aria-label="Saldo del préstamo por año">' +
        anios.map(function (a, i) { return '<i class="' + (i === anios.length - 1 ? 'ult' : '') + '" style="height:' + Math.max(6, porAnio[a] / max * 96) + 'px" title="' + a + ': ' + txt(porAnio[a], 'CRC') + '"></i>'; }).join('') +
        '</div><div class="graf-et" style="' + cols + '">' + anios.map(function (a) { return '<span>' + a + '</span>'; }).join('') + '</div>');
    }

    var hist = p.pagos.slice().reverse();
    var mostrar = verTodoHistorial ? hist : hist.slice(0, 6);
    h += plegable('pr-hist', 'Historial de pagos', p.cuotasPagadas + ' pagos', '<div class="tabla"><span class="h">Fecha</span><span class="h d">Interés</span><span class="h d">Capital</span><span class="h d">Saldo</span>' +
      mostrar.map(function (x) {
        var d = new Date(x.fecha), k = p.pagos.indexOf(x), tq = ' class="toca-pr" onclick="App.verPagoPr(' + k + ')"';   // v2.25.0 (#85): tocar = detalle completo
        return '<span' + tq + '>' + d.getDate() + ' ' + MESES_C[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2) + (Math.round(x.anticipo) > 0 ? '<br><span class="suave chico">' + Math.round(x.anticipo) + (Math.round(x.anticipo) === 1 ? ' día' : ' días') + ' antes</span>' : '') + '</span>' +
          '<span class="d toca-pr" onclick="App.verPagoPr(' + k + ')">' + din(Math.round(x.intereses), 'CRC') + '</span><span class="d toca-pr" onclick="App.verPagoPr(' + k + ')">' + din(Math.round(x.principal), 'CRC') + '</span>' +
          '<span class="d fuerte toca-pr" onclick="App.verPagoPr(' + k + ')"><span class="m">₡' + ((x.saldo || 0) / 1e6).toFixed(2).replace('.', ',') + ' M</span> ›</span>';
      }).join('') + '</div>' +
      (hist.length > 6 ? '<button class="btn sec chico" style="justify-content:center" onclick="App.historial()">' + (verTodoHistorial ? 'Ver menos' : 'Ver todo el historial') + '</button>' : ''));
    h += '<div class="suave chico" style="text-align:center">Intereses pagados en total: ' + din(p.interesesTotal, 'CRC') + '</div>';
    $('p-prestamo').innerHTML = h;
  }

  // ------------------------------------------------------------ PANELES (formularios)
  function abrir(html) { $('panel').innerHTML = '<div class="asa"></div>' + html; $('velo').classList.add('abierto'); formatearMontos(); chipsArreglar($('panel')); calcMini($('panel')); if (CALC.abierta) setTimeout(pintarCalc, 50); }
  function cerrar() { $('velo').classList.remove('abierto'); }
  function val(id) { var e = $(id); return e ? e.value : ''; }
  function listo(msg) {
    cerrar(); toast(msg);
    if (D) { guardarCache(JSON.stringify(D)); pintar(); }   // 1.8.1: la copia del teléfono queda al día en el mismo instante
    cargar();
  }   // se ve al instante; la recarga confirma por detrás
  function local(lista) { D.sobresMov = (D.sobresMov || []).concat(lista.map(function (x) { return Object.assign({ fila: 0 }, x); })); guardarCache(JSON.stringify(D)); }

  function formMovimiento(fila, pre) {
    if (selMov && fila && pantalla === 'movimientos') return alternarSel(fila);   // v2.5.3: modo seleccionar
    if (fila && fila < 0) return toast('Se está guardando en Google; en unos segundos lo podés abrir.');
    var m = fila ? D.movimientos.filter(function (x) { return x.fila === fila; })[0] : null;
    m = m || Object.assign({ tipo: 'Gasto', moneda: 'CRC', fecha: new Date().toISOString(), origen: 'Manual' }, pre || {});
    if (!fila && pre && pre.cuenta && !pre.moneda) { var cpre = cuentaPorNombre(pre.cuenta); if (cpre) m.moneda = cpre.moneda || 'CRC'; }
    var cuentas = D.cuentas.filter(function (c) { return c.activa || c.nombre === m.cuenta; }).map(function (c) { return c.nombre; });
    var sobres = D.sobres.map(function (s) { return s.nombre; });
    var h = '<h2>' + (fila ? 'Movimiento' : 'Nuevo movimiento') + '</h2>';
    if (m.origen === 'Correo') h += '<div class="pill ok" style="display:inline-block">Registrado desde un correo' + (m.autorizacion && m.autorizacion.indexOf('auto-') !== 0 ? ' · aut. ' + esc(m.autorizacion) : '') + '</div>';
    repMv = { fila: fila || 0, cuenta: null, items: [], on: false };
    h += '<label class="campo"><span>Tipo</span><select id="f-tipo" onchange="App.repartoMov();App.pintarQuedaForm()">' + opciones((function (l) { l = l.slice(); if (m.tipo && l.indexOf(m.tipo) < 0) l.push(m.tipo); return l; })(D.tiposMovimiento.length ? D.tiposMovimiento : ['Gasto', 'Ingreso']), m.tipo) + '</select></label>' +
      '<div style="display:flex;gap:8px;align-items:flex-end"><label class="campo" style="flex:1"><span>Monto</span><input id="f-monto" data-dinero class="monto" inputmode="decimal" placeholder="0" oninput="App.repSuma();App.pintarQuedaForm()" value="' + (m.monto ? esc(String(m.monto).replace('.', ',')) : '') + '"></label>' +
      '<label class="campo" style="width:96px"><span>Moneda</span><select id="f-moneda" onchange="App.repartoMov(1);App.pintarQuedaForm()">' + '<option value="CRC"' + (m.moneda === 'CRC' ? ' selected' : '') + '>₡</option><option value="USD"' + (m.moneda === 'USD' ? ' selected' : '') + '>$</option></select></label></div>' +
      '<label class="campo"><span>Comercio o descripción</span><input id="f-comercio" value="' + esc(m.comercio) + '" placeholder="Ej. Automercado"></label>' +
      '<label class="campo"><span>Lugar</span><input id="f-lugar" value="' + esc(m.lugar) + '" placeholder="Opcional"></label>' +
      '<label class="campo"><span>Fecha y hora</span><input id="f-fecha" type="datetime-local" onchange="App.pintarQuedaForm()" value="' + localInput(m.fecha, true) + '"></label>' +
      (function () { var cc = fila ? corteMov(m) : null; return cc ? '<button class="op-corte" style="margin-top:2px" onclick="App.formCorteMov(' + fila + ')"><span style="flex:1"><span class="suave chico" style="display:block">Cuenta en el corte de</span><b>' + mesCorte(cc.fin) + '</b> ' + (cc.flotante ? TAG_FLOT : '') + '</span><span class="enlace">Cambiar ›</span></button>' : ''; })() +   // v2.19 (#70)
      '<label class="campo"><span>Tarjeta o cuenta</span><select id="f-cuenta" onchange="App.monedaDeCuenta();App.repartoMov();App.pintarQuedaForm()">' + opciones(cuentas, m.cuenta, sinCuentaTexto()) + opcionEfectivo(m.cuenta) +
        // v2.17.1: las tarjetas de la familia también se pueden elegir aquí (antes se perdían al tocar "Cambiar ›" en el "+")
        cuentasFamilia().concat(C.esFamilia(m) && cuentasFamilia().indexOf(m.cuenta) < 0 ? [m.cuenta] : []).map(function (k) { return '<option value="' + esc(k) + '"' + (k === m.cuenta ? ' selected' : '') + '>' + esc(etiquetaFamilia(k)) + '</option>'; }).join('') + '</select></label>' +
      '<div id="f-queda">' + lineaQueda(Object.assign({}, m, { fila: fila || null, monto: m.monto || 0 })) + '</div>' +   // v2.19.1 (#68)
      '<div id="f-reparto"></div>' +
      '<label class="campo"><span>Categoría</span><select id="f-categoria">' + opciones(D.categorias, m.categoria, '— Sin categoría —') + '</select></label>' +
      '<label class="campo"><span>Sobre</span><select id="f-sobre">' + opciones(sobres, m.sobre, '— Ninguno —') + '</select></label>' +
      '<label class="campo"><span>Nota</span><input id="f-nota" value="' + esc(m.nota) + '" placeholder="Opcional"></label>' +
      '<label class="check"><input type="checkbox" id="f-regla"> Usar siempre esta categoría y sobre para este comercio</label>' +
      (fila && m.tipo === 'Pago de tarjeta' ? bloqueAbonosDePago(m) : '') +
      (fila ? bloqueSobresDeMov(m) + bloqueViajeDeMov(m) : '') +
      '<div class="acciones"><button class="btn" id="f-guardar" data-fila="' + (fila || 0) + '" onclick="App.guardarMov(' + (fila || 0) + ')">Guardar</button>' +
      (fila && m.tipo === 'Gasto' ? '<button class="btn sec" onclick="App.formTasaCero(' + fila + ')">Pasar a tasa cero</button>' : '') +
      (fila && m.tipo === 'Gasto' && !C.esFamilia(m) ? '<button class="btn sec" onclick="App.formDividir(' + fila + ')">➗ ' + (C.division(m).length ? 'Editar la división' : 'Dividir entre varias personas') + '</button>' : '') +
      (fila && m.tipo === 'Ingreso' && !m.cobro && !C.esFamilia(m) ? '<button class="btn sec" onclick="App.formPagoDeuda(' + fila + ')">💰 Es pago de una deuda</button>' : '') +
      (fila ? '<button class="btn peligro" id="f-borrar" onclick="App.borrarMov(' + fila + ')">Eliminar movimiento</button>' : '') +
      '<button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>';
    abrir(h);
    repartoMov();
  }
  // ---- v2.15 (#62): reparto de un pago de tarjeta entre sus compras tasa cero
  var repMv = { fila: 0, cuenta: null, items: [], on: false };
  /** La cuota que paga un pago hecho en `fecha`: la del plan con fecha más cercana (±40 días). */
  function cuotaQuePaga(t, fecha) {
    var mejor = null, dm = 41;
    C.planTasaCero(t, fecha).filas.forEach(function (f) { if (!f.fecha) return; var d = Math.abs(C.diasEntre(f.fecha, fecha)); if (d < dm) { dm = d; mejor = f; } });
    return mejor ? mejor.cuota : 0;
  }
  function repartoMov(rehacer) {
    var cont = $('f-reparto'); if (!cont) return;
    var cuenta = val('f-cuenta'), mon = val('f-moneda') || 'CRC';
    if (val('f-tipo') !== 'Pago de tarjeta' || !cuenta) { cont.innerHTML = ''; repMv.items = []; repMv.cuenta = null; return; }
    if (rehacer !== 1 && repMv.cuenta === cuenta + '|' + mon && repMv.items.length) return repSumaTC();
    repMv.cuenta = cuenta + '|' + mon;
    var fecha = desdeInput(val('f-fecha'), true); fecha = fecha ? new Date(fecha) : new Date();
    var items = [], hayLig = false;
    D.tasaCero.forEach(function (t) {
      if (t.tarjeta !== cuenta || (t.moneda || 'CRC') !== mon) return;
      var lig = 0;
      (t.abonos || []).forEach(function (a) { if (repMv.fila && C.tipoAbono(a) === 'pago' && a.movimiento === repMv.fila) lig += a.monto; });
      var sug = cuotaQuePaga(t, fecha);
      if (lig > 0) hayLig = true;
      if (lig > 0 || sug > 0.004) items.push({ tcFila: t.fila, compra: t.descripcion, tarjeta: t.tarjeta, moneda: t.moneda || 'CRC', cuota: sug, monto: lig > 0 ? lig : sug, cu: C.cuentaTasaCero(t, hoy) });
    });
    repMv.items = items;
    repMv.on = repMv.fila ? hayLig : items.length > 0;
    if (!items.length) { cont.innerHTML = ''; return; }
    var r2 = function (n) { return String(Math.round(n * 100) / 100).replace('.', ','); };
    cont.innerHTML = '<div class="caja" style="margin-top:10px;background:var(--fondo);gap:4px">' +
      '<label class="check" style="margin:0"><input type="checkbox" id="rp-on"' + (repMv.on ? ' checked' : '') + ' onchange="App.repOn(this.checked)"> <b>¿A qué tasa cero va?</b></label>' +
      '<div id="rp-cuerpo"' + (repMv.on ? '' : ' hidden') + '><div class="suave chico" style="margin-bottom:4px">Viene lleno con la cuota de cada una. Cambiá solo lo que pagaste distinto.</div>' +
      items.map(function (x, i) {
        return '<div style="display:flex;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--borde)"><div style="flex:1;min-width:0"><b style="font-size:14px">' + esc(x.compra) + '</b>' +
          '<div class="suave chico">cuota ' + esc(txt(x.cuota, x.moneda)) + ' <span id="rp-n-' + i + '"></span></div></div>' +
          '<input id="rp-' + i + '" data-dinero class="monto" inputmode="decimal" style="width:110px;text-align:right" value="' + esc(r2(x.monto)) + '" oninput="App.repSuma()"></div>';
      }).join('') + '<div id="rp-sum" style="margin-top:6px"></div></div></div>';
    repSumaTC();
  }
  function repOn(v) { repMv.on = v; $('rp-cuerpo').hidden = !v; repSumaTC(); }
  function repLeer() {
    return repMv.items.map(function (x, i) { var el = $('rp-' + i); return { compra: x.compra, tarjeta: x.tarjeta, monto: el ? (C.leerNumero(el.value) || 0) : 0 }; });
  }
  function repSumaTC() {   // v2.35.0 (#101): antes se llamaba igual que la de Repartir y la tapaba
    if (!$('rp-sum') || !repMv.items.length) return;
    formatearMontos();
    var lista = repLeer(), tot = 0, mon = val('f-moneda') || 'CRC';
    lista.forEach(function (x, i) {
      tot += x.monto;
      var it = repMv.items[i], falta = it.cuota - x.monto, n = $('rp-n-' + i);
      if (n) n.innerHTML = falta > 0.5 && x.monto > 0 ? '· <span class="naranja">faltan ' + esc(txt(falta, mon)) + (it.cu && it.cu.queda > 0 ? ' → del adelanto' : '') + '</span>' : x.monto > it.cuota + 0.5 ? '· <span class="verde-pos">' + esc(txt(x.monto - it.cuota, mon)) + ' de más</span>' : '';
    });
    var monto = C.leerNumero(val('f-monto')) || 0, otras = monto - tot;
    $('rp-sum').innerHTML = '<div class="fila chico"><span>Para tasa cero</span><b>' + din(tot, mon) + '</b></div>' +
      (otras < -0.01 ? '<div class="naranja fuerte chico">Repartiste ' + esc(txt(-otras, mon)) + ' más de lo que pagaste.</div>' : '<div class="fila chico"><span class="suave">Para las otras compras</span><span class="suave">' + din(otras, mon) + '</span></div>');
  }
  function monedaDeCuenta() { var c = cuentaPorNombre(val('f-cuenta')); if (c && !$('f-monto').value) $('f-moneda').value = c.moneda; }

  function guardarMov(fila, seguro) {
    var monto = C.leerNumero(val('f-monto'));
    if (!monto || monto <= 0) return toast('Escribí un monto mayor a cero.');
    var fecha = desdeInput(val('f-fecha'), true);
    if (!fecha) return toast('Revisá la fecha.');
    var orig = fila ? D.movimientos.filter(function (x) { return x.fila === fila; })[0] : null;
    // v2.19.1 (#68): avisar si deja una cuenta en negativo (al editar, solo si cambió algo que mueve la plata)
    var mf = movForm(), cambia = !orig || orig.tipo !== mf.tipo || Math.abs((orig.monto || 0) - mf.monto) > 0.004 || (orig.moneda || 'CRC') !== mf.moneda || C.normNom(orig.cuenta || '') !== C.normNom(mf.cuenta || '');
    if (seguro !== true && cambia) { var q = quedaMov(mf); if (q && q.negativo && preguntaNegativo(q, 'form')) return; }
    var m = {
      fila: fila || null, control: orig ? ctlMov(orig) : null,
      fecha: fecha, monto: monto, moneda: val('f-moneda'), tipo: val('f-tipo'),
      comercio: val('f-comercio').trim(), lugar: val('f-lugar').trim(), cuenta: val('f-cuenta'),
      categoria: val('f-categoria'), sobre: C.esFamilia({ cuenta: val('f-cuenta') }) ? '' : val('f-sobre'), nota: val('f-nota').trim(),
      origen: orig ? orig.origen : 'Manual', autorizacion: orig ? orig.autorizacion : '',
      recordarRegla: $('f-regla').checked
    };
    // v2.15 (#62): reparto entre las compras tasa cero
    var reparto = null;
    if (m.tipo === 'Pago de tarjeta' && repMv.items.length) {
      var habia = fila && D.tasaCero.some(function (t) { return (t.abonos || []).some(function (a) { return C.tipoAbono(a) === 'pago' && a.movimiento === fila; }); });
      if (repMv.on) {
        reparto = repLeer().filter(function (x) { return x.monto > 0; });
        var tot = reparto.reduce(function (s2, x) { return s2 + x.monto; }, 0);
        if (tot > monto + 0.01) return toast('Repartiste más de lo que pagaste (' + txt(monto, m.moneda) + ').');
        if (!reparto.length && !habia) reparto = null;
      } else if (habia) reparto = [];
      if (reparto && !fila && !m.autorizacion) m.autorizacion = 'PAGO-' + Date.now().toString(36).toUpperCase();
    }
    var itMov = encolar('guardarMovimiento', [m], (fila ? 'Editar ' : 'Nuevo: ') + (m.comercio || m.tipo) + ' · ' + txt(monto, m.moneda));
    if (reparto) encolar('guardarRepartoTC', [{ movimiento: fila || null, movTemp: fila ? null : itMov.temp, autorizacion: m.autorizacion, fecha: fecha, moneda: m.moneda, reparto: reparto }],
      'Reparto del pago entre tasa cero · ' + reparto.length + ' compra' + (reparto.length === 1 ? '' : 's'));
    hecho(reparto && reparto.length ? '✅ Pago guardado y repartido entre ' + reparto.length + ' tasa cero' : '✅ Movimiento guardado');
  }
  function borrarMov(fila) {
    var b = $('f-borrar');
    if (!b.dataset.ok) { b.dataset.ok = '1'; b.textContent = 'Tocá otra vez para confirmar'; return; }
    if (fila < 0) { enviarCola(true); return toast('Se está guardando en Google; en unos segundos lo podés borrar.'); }
    var orig = movF(fila); if (!orig) { cerrar(); return; }
    borrarYa(orig, '🗑 Movimiento eliminado');
  }
  /** v2.22.0 (#78 E): control para que Google no toque otra fila si este dispositivo tiene datos viejos (monto + minuto + comercio) */
  function ctlMov(m) { return { monto: m.monto, fecha: m.fecha, comercio: m.comercio || '' }; }
  /** v2.20.0 (#77): borra en el teléfono al instante y deja el borrado en la cola para Google (antes esperaba a Google) */
  function borrarYa(m, msg) {
    encolar('eliminarMovimiento', [m.fila, ctlMov(m)], 'Borrar: ' + (m.comercio || m.tipo) + ' · ' + txt(m.monto, m.moneda));
    cerrar(); toast(msg);
    if (D) { guardarCache(JSON.stringify(D)); pintar(); }
  }

  function formTasaCero(fila, mesesSug) {
    var m = D.movimientos.filter(function (x) { return x.fila === fila; })[0];
    if (!m) return toast('No encontré la compra.');
    var nm = mesesSug || 6;
    var c = cuentaPorNombre(m.cuenta);
    var base = new Date(m.fecha);
    var primera = c && c.diaPago ? C.proximaFecha(c.diaPago, new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1)) : C.sumarMeses(base, 1);
    abrir('<h2>Pasar a tasa cero</h2><div class="suave">' + esc(m.comercio) + ' · ' + din(m.monto, m.moneda) + '</div>' +
      '<label class="campo"><span>¿En cuántos meses?</span><input id="t-meses" type="number" min="1" max="72" inputmode="numeric" value="' + nm + '" oninput="App.cuotaTC(' + m.monto + ',\'' + m.moneda + '\')"></label>' +
      '<div class="suave" id="t-cuota" style="margin-top:6px">Cuota: ' + txt(m.monto / nm, m.moneda) + ' por mes</div>' +
      '<label class="campo"><span>Primera cuota (fecha de pago de la tarjeta)</span><input id="t-primera" type="date" value="' + localInput(primera.toISOString()) + '"></label>' +
      (c && c.diaCorte ? '<div class="suave chico">Cada cuota se carga a la tarjeta en el <b>corte</b> anterior a su fecha de pago (día ' + c.diaCorte + '), como en el estado de cuenta.</div>' : '') +
      '<div class="acciones"><button class="btn" id="t-ok" onclick="App.guardarTC(' + fila + ')">Pasar a tasa cero</button><button class="btn sec" onclick="App.formMovimiento(' + fila + ')">Volver</button></div>');
  }
  // ---- v2.24.0 (#82): el banco ya la pasó a cuotas cero interés (aviso de Credix) → pregunta en Para revisar
  function tcBancoPend() {
    var out = [], usadas = {};
    (D && D.tcSugeridas || []).forEach(function (s) {
      var t = new Date(s.fecha).getTime(), mon = s.moneda === 'USD' ? 'USD' : 'CRC';
      var m = D.movimientos.filter(function (x) {
        return x.fila > 0 && x.tipo === 'Gasto' && !usadas[x.fila] && (x.moneda === 'USD' ? 'USD' : 'CRC') === mon && Math.abs(x.monto - s.monto) < 0.01 && Math.abs(new Date(x.fecha).getTime() - t) <= 3 * 86400000;
      })[0];
      if (m) { usadas[m.fila] = 1; out.push({ s: s, m: m }); }
    });
    return out;
  }
  function rvTCNo(aut) {
    srv('quitarTCSugerida', [aut], function () {
      D.tcSugeridas = (D.tcSugeridas || []).filter(function (x) { return x.aut !== aut; });
      guardarCache(JSON.stringify(D)); pintar(); toast('Listo: queda como compra normal.');
    });
  }
  // ---- v2.24.0 (#82 C): ＋ Compra a tasa cero (sin tener que anotar antes el gasto)
  function formNuevaTC() {
    var tjs = tarjetasActivas(); if (!tjs.length) return toast('Primero agregá una tarjeta de crédito.');
    var def = tjs.filter(function (c) { return /credix|tasa cero/i.test(c.nombre); })[0] || tjs[0];
    abrir('<h2>＋ Compra a tasa cero</h2><div class="suave">Para cuando no llegó el correo. Se anota el gasto en la tarjeta y queda en cuotas.</div>' +
      '<label class="campo"><span>Qué compraste</span><input id="nt-desc" placeholder="Ej. Celular"></label>' +
      '<label class="campo"><span>Tarjeta</span><select id="nt-tj" onchange="App.ntPrimera()">' + tjs.map(function (c) { return '<option' + (c === def ? ' selected' : '') + '>' + esc(c.nombre) + '</option>'; }).join('') + '</select></label>' +
      '<div class="dos"><label class="campo"><span>Monto</span><input id="nt-monto" data-dinero inputmode="decimal" placeholder="0" oninput="App.ntCuota()"></label>' +
      '<label class="campo"><span>Moneda</span><select id="nt-mon" onchange="App.ntCuota()"><option value="CRC">Colones ₡</option><option value="USD">Dólares $</option></select></label></div>' +
      '<div class="dos"><label class="campo"><span>Fecha de compra</span><input id="nt-fecha" type="date" value="' + localInput(hoy.toISOString()) + '" onchange="App.ntPrimera()"></label>' +
      '<label class="campo"><span>Meses</span><input id="nt-meses" type="number" min="1" max="72" inputmode="numeric" value="24" oninput="App.ntCuota()"></label></div>' +
      '<div class="suave" id="nt-cuota"></div>' +
      '<label class="campo"><span>Primera cuota (fecha de pago de la tarjeta)</span><input id="nt-primera" type="date"></label>' +
      '<div class="acciones"><button class="btn" id="nt-ok" onclick="App.guardarNuevaTC()">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    ntPrimera(); ntCuota();
  }
  function ntPrimera() {
    var c = cuentaPorNombre(val('nt-tj')), f = desdeInput(val('nt-fecha')), base = f ? new Date(f) : hoy;
    var p = c && c.diaPago ? C.proximaFecha(c.diaPago, new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1)) : C.sumarMeses(base, 1);
    if ($('nt-primera')) $('nt-primera').value = localInput(p.toISOString());
  }
  function ntCuota() { var m = C.leerNumero(val('nt-monto')), n = parseInt(val('nt-meses'), 10); if ($('nt-cuota')) $('nt-cuota').textContent = m > 0 && n > 0 ? 'Cuota: ' + txt(m / n, val('nt-mon')) + ' por mes' : ''; }
  function guardarNuevaTC() {
    var monto = C.leerNumero(val('nt-monto')), n = parseInt(val('nt-meses'), 10), f = desdeInput(val('nt-fecha')), p = desdeInput(val('nt-primera'));
    var desc = val('nt-desc').trim();
    if (!desc) return toast('Escribí qué compraste.');
    if (!(monto > 0)) return toast('Escribí el monto.');
    if (!(n > 0) || !f || !p) return toast('Revisá los meses y las fechas.');
    var m = { fecha: f, comercio: desc, monto: monto, moneda: val('nt-mon'), cuenta: val('nt-tj') };
    srv('nuevaTasaCero', [m, n, p], function () { listo('✅ ' + desc + ' en ' + n + ' cuotas de ' + txt(monto / n, m.moneda)); }, $('nt-ok'));
  }
  // ---- v2.24.0 (#82): releer los avisos de un banco desde una fecha (para uno que no se anotó o un banco recién agregado)
  function formReleer() {
    var l = (bancosCfg() || []).filter(function (b) { return b.activo && !b.pendiente; }), vistos = {}, nombres = [];
    l.forEach(function (b) { var n = String(b.nombre || '').split(/\s*[·(]/)[0].trim(); if (n && !vistos[n.toLowerCase()]) { vistos[n.toLowerCase()] = 1; nombres.push(n); } });
    if (!nombres.length) return toast('No hay bancos activos.');
    var d = new Date(hoy.getTime() - 3 * 86400000);
    abrir('<h2>↻ Releer correos de un banco</h2><div class="suave">Vuelve a leer los avisos de ese banco desde la fecha que elijás. Lo que ya estaba anotado no se repite.</div>' +
      '<label class="campo"><span>Banco</span><select id="rl-banco">' + nombres.map(function (n) { return '<option' + (/credix/i.test(n) ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>' +
      '<label class="campo"><span>Desde</span><input id="rl-desde" type="date" value="' + localInput(d.toISOString()) + '"></label>' +
      '<div class="acciones"><button class="btn" id="rl-ok" onclick="App.releer()">Releer</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function releer() {
    var f = val('rl-desde'); if (!f) return toast('Elegí la fecha.');
    var desde = new Date(f + 'T00:00:00').toISOString();
    srv('releerCorreos', [val('rl-banco'), desde], function (msg) { cerrar(); toast('✅ ' + msg, 7000); cargar(); }, $('rl-ok'));
  }
  function cuotaTC(monto, moneda) { var n = parseInt(val('t-meses'), 10); $('t-cuota').textContent = n > 0 ? 'Cuota: ' + txt(monto / n, moneda) + ' por mes' : ''; }
  function guardarTC(fila) {
    var n = parseInt(val('t-meses'), 10);
    var f = desdeInput(val('t-primera'));
    if (!(n > 0) || !f) return toast('Revisá los meses y la fecha.');
    var orig = D.movimientos.filter(function (x) { return x.fila === fila; })[0];
    if (esperarGoogle(fila)) return;
    encolar('pasarATasaCero', [fila, { monto: orig.monto }, n, f], 'Tasa cero: ' + (orig.comercio || 'compra'));   // v2.23.0 (#78 D)
    hecho('✅ Ahora se cuenta en cuotas de ' + n + ' meses');
  }

  function formCuenta(fila, pre, movFila) {
    var c = fila ? D.cuentas.filter(function (x) { return x.fila === fila; })[0] : Object.assign({ tipo: 'Tarjeta de crédito', moneda: 'CRC', activa: true }, pre || {});
    var num = function (v) { return v === null || v === undefined ? '' : String(v).replace('.', ','); };
    abrir('<h2>' + (fila ? 'Editar cuenta' : 'Nueva tarjeta o cuenta') + '</h2>' +
      '<label class="campo"><span>Nombre (único)</span><input id="c-nombre" value="' + esc(c.nombre) + '" placeholder="Ej. Visa BCR Oro"></label>' +
      '<label class="campo"><span>Tipo</span><select id="c-tipo">' + opciones(D.tiposCuenta, c.tipo) + '</select></label>' +
      '<div class="dos"><label class="campo"><span>Banco</span><input id="c-banco" value="' + esc(c.banco) + '" placeholder="BCR, Davibank…"></label>' +
      '<label class="campo"><span>Últimos 4 dígitos</span><input id="c-u4" inputmode="numeric" maxlength="4" value="' + esc(c.ultimos4) + '" placeholder="1234"></label></div>' +
      '<label class="campo"><span>Moneda principal</span><select id="c-moneda"><option value="CRC"' + (c.moneda === 'CRC' ? ' selected' : '') + '>Colones ₡</option><option value="USD"' + (c.moneda === 'USD' ? ' selected' : '') + '>Dólares $</option></select></label>' +
      '<div class="dos"><label class="campo"><span>Límite ₡</span><input id="c-limc" data-dinero inputmode="decimal" value="' + num(c.limiteCRC) + '"></label><label class="campo"><span>Límite $</span><input id="c-limu" data-dinero inputmode="decimal" value="' + num(c.limiteUSD) + '"></label></div>' +
      '<div class="dos"><label class="campo"><span>Día de corte</span><input id="c-corte" type="number" min="1" max="31" value="' + (c.diaCorte || '') + '"></label><label class="campo"><span>Día de pago</span><input id="c-pago" type="number" min="1" max="31" value="' + (c.diaPago || '') + '"></label></div>' +
      '<div class="dos"><label class="campo"><span>Saldo actual ₡</span><input id="c-salc" data-dinero inputmode="decimal" value="' + num(c.saldoCRC) + '"></label><label class="campo"><span>Saldo actual $</span><input id="c-salu" data-dinero inputmode="decimal" value="' + num(c.saldoUSD) + '"></label></div>' +
      '<label class="campo"><span>Notas</span><input id="c-notas" value="' + esc(c.notas) + '"></label>' +
      (fila ? '<label class="check"><input type="checkbox" id="c-activa"' + (c.activa ? ' checked' : '') + '> Cuenta activa</label>' : '') +
      (fila && C.esAhorro(c) ? chipsOrigen(c.nombre) : '') +   // v2.14 (#59): antes "Cuentas de dónde salen los pagos"
      (fila && /tarjeta/i.test(c.tipo || '') && c.diaCorte ? '<button class="op-corte" onclick="App.formFlotante(\'' + q(c.nombre) + '\')"><span style="flex:1"><b>↪ Días en flotante: ' + C.diasFlotante(DP(), c.nombre) + '</b><span class="suave chico" style="display:block">Compras de los últimos días antes del corte que el banco cobra en el siguiente</span></span><span class="enlace">Cambiar ›</span></button>' : '') +
      '<div class="suave chico" style="margin-top:10px">Con los últimos 4 dígitos, las compras que lleguen por correo se asignan solas a esta tarjeta. Si es un banco nuevo, agregalo en Ajustes → Bancos que se leen.</div>' +
      '<div class="acciones"><button class="btn" id="c-ok" onclick="App.guardarCta(' + (fila || 0) + (movFila ? ',' + movFila : '') + ')">' + (movFila ? 'Agregar y anotar la compra' : 'Guardar') + '</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarCta(fila, movFila) {
    var u4 = val('c-u4').trim();
    if (u4 && !/^\d{4}$/.test(u4)) return toast('Los últimos 4 dígitos deben ser 4 números.');
    var c = {
      fila: fila || null, nombre: val('c-nombre').trim(), tipo: val('c-tipo'), banco: val('c-banco').trim(), ultimos4: u4,
      moneda: val('c-moneda'), limiteCRC: C.leerNumero(val('c-limc')), limiteUSD: C.leerNumero(val('c-limu')),
      diaCorte: parseInt(val('c-corte'), 10) || null, diaPago: parseInt(val('c-pago'), 10) || null,
      saldoCRC: C.leerNumero(val('c-salc')), saldoUSD: C.leerNumero(val('c-salu')), notas: val('c-notas').trim(),
      saldoCambio: !fila || (function (o) { return !o || (o.saldoCRC || 0) !== (C.leerNumero(val('c-salc')) || 0) || (o.saldoUSD || 0) !== (C.leerNumero(val('c-salu')) || 0); })(D.cuentas.filter(function (x) { return x.fila === fila; })[0]),
      activa: $('c-activa') ? $('c-activa').checked : true
    };
    if (!c.nombre) return toast('Falta el nombre.');
    var viejo = fila ? (D.cuentas.filter(function (x) { return x.fila === fila; })[0] || {}).nombre : '';
    if ($('c-orig')) guardarChipsOrigen(viejo, c.nombre);   // v2.14 (#59)
    srv('guardarCuenta', [c], function () {
      var m = movFila ? movPorFila(movFila) : null;
      if (m) {   // v2.9.0: la compra de la tarjeta nueva queda en ella
        encolar('guardarMovimiento', [{ fila: m.fila, control: ctlMov(m), fecha: m.fecha, monto: m.monto, moneda: m.moneda, tipo: m.tipo, comercio: m.comercio, lugar: m.lugar, cuenta: c.nombre,
          categoria: m.categoria, sobre: m.sobre, nota: String(m.nota || '').replace(/\s*·?\s*Tarjeta\s*(?:••|\*+)?\s*\d{4} no est[aá] en Cuentas\s*·?\s*/i, ' ').trim(), origen: m.origen, autorizacion: m.autorizacion, recordarRegla: false }], 'Compra en ' + c.nombre);
      }
      listo(m ? '✅ Tarjeta agregada y compra anotada en ' + c.nombre : '✅ Cuenta guardada');
    }, $('c-ok'));
  }
  // ------------------------------------------------------------ v2.12.0 · PRESUPUESTO (#53)
  function presu() { return PREFS().presupuesto || {}; }
  function formatoNumero(n) { var x = String(Math.round(n * 100) / 100).split('.'); return x[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (x[1] ? ',' + x[1] : ''); }
  var PR_VERDE = '#3DD68C', PR_ROJO = '#FF7B7B', PR_NARANJA = '#FF8A3D', PR_AZUL = '#5B8DEF';
  function DP() { return Object.assign({}, D, { presupuesto: presu(), familia: familia(), salario: salCfg(), cortes: PREFS().cortes || [], flotante: PREFS().flotante || {} }); }
  function presuCalc(atras) { return C.presupuesto(DP(), hoy, { salario: salCfg(), atras: atras || 0 }); }
  function guardarPresu(parcial, desc) { guardarPrefs({ presupuesto: Object.assign({}, presu(), parcial) }, desc || 'Presupuesto'); }
  function catsPresupuesto() { return (D.categorias || []).filter(function (c) { return !/^(salario|otros ingresos|viajes)$/i.test(c); }); }
  function icoCat(c) { var i = iconoMov({ tipo: 'Gasto', categoria: c, comercio: '' }); return i ? i[0] : '•'; }
  function colorEstado(e) { return e === 'pasado' ? PR_ROJO : e === 'rapido' ? PR_NARANJA : PR_VERDE; }
  function textoEstado(e) { return e === 'pasado' ? 'Te pasaste' : e === 'rapido' ? 'Vas rápido' : 'Vas bien'; }
  function barraPresu(pct, color, hoyPct) {
    return '<div class="pr-barra"><i style="width:' + Math.max(0, Math.min(100, pct * 100)).toFixed(1) + '%;background:' + color + '"></i>' + (hoyPct !== undefined && hoyPct !== null ? '<span style="left:' + Math.max(0, Math.min(100, hoyPct * 100)).toFixed(1) + '%"></span>' : '') + '</div>';
  }
  function nombrePeriodo(per) {
    if (per.modo === 'mes') return nombreMes(per.ini) + ' · día ' + per.dia + ' de ' + per.dias;
    return 'Salario del ' + fechaCorta(per.ini.toISOString()).replace(/ \d{4}$/, '') + ' al ' + fechaCorta(per.fin.toISOString()).replace(/ \d{4}$/, '') + ' · día ' + per.dia + ' de ' + per.dias;
  }
  function pPresupuesto() {
    var p = presuCalc(), per = p.periodo, modo = presu().modo || 'mes';
    var h = cabSimple('Presupuesto', esc(nombrePeriodo(per)), null, botonNuevo('Límites', 'App.formPresupuesto()'));
    var hc = bloqueCortes();
    if (!p.hayLimites && !p.hayMetas) {
      $('p-presupuesto').innerHTML = h + hc + '<div class="vacio-lindo"><div class="dibujo">📊</div><b>Poné un límite a tus gastos</b>' +
        '<span>Elegís cuánto gastar por categoría (súper, restaurantes, gasolina…) y cuánto invertir. La app suma sola cada compra, pagues con tarjeta, cuenta o efectivo, y te avisa al 80% y si te pasás.</span>' +
        '<button class="btn" onclick="App.formPresupuesto()">Poner límites</button></div>';
      return;
    }
    h += '<div class="chips" style="padding:0 16px">' + chipRev('Por mes', 'App.presuModo(\'mes\')', modo !== 'salario') + chipRev('Por salario', 'App.presuModo(\'salario\')', modo === 'salario') + '</div>';
    if (modo === 'salario' && per.modo !== 'salario') h += '<div class="caja suave chico">Para verlo por salario, poné tus fechas de pago en Ajustes → Salario. Mientras tanto se muestra por mes.</div>';
    if (p.inversion.length) {
      h += '<div class="caja pr-inv" style="gap:2px"><div class="suave chico fuerte">📈 PRIMERO, INVERTIR</div>' + p.inversion.map(function (f) {
        var col = f.cumplida ? PR_VERDE : PR_AZUL;
        return '<div class="pr-cat"><div class="fila"><b>' + esc(f.nombre) + '</b><span><b>' + din(f.aportado, f.moneda) + '</b>' + (f.meta ? ' <span class="suave">de ' + din(f.meta, f.moneda) + '</span>' : '') + '</span></div>' +
          (f.meta ? barraPresu(f.pct, col) + '<div class="chico fuerte" style="color:' + col + '">' + (f.cumplida ? '✓ Meta cumplida' + (f.aportado > f.meta + 0.004 ? ' · ' + din(f.aportado - f.meta, f.moneda) + ' de más' : '') : 'Faltan ' + din(f.faltan, f.moneda)) + '</div>' : '<div class="suave chico">sin meta</div>') + '</div>';
      }).join('') + (p.invTotal.meta ? '<div class="fila chico" style="padding-top:6px"><span class="suave">Invertido en el período</span><b style="color:' + PR_VERDE + '">' + din(p.invTotal.aportado, 'CRC') + ' de ' + din(p.invTotal.meta, 'CRC') + ' · ' + Math.round(p.invTotal.pct * 100) + '%</b></div>' : '') + '</div>';
    }
    if (p.hayLimites) {
      var t = p.total, col = colorEstado(t.estado);
      h += '<div class="caja borde-acento" style="gap:2px"><div class="suave chico">Gastado de tu presupuesto</div><div><b style="font-size:26px">' + din(t.gastado, 'CRC') + '</b> <span class="suave">de ' + din(t.limite, 'CRC') + '</span></div>' +
        barraPresu(t.pct, col, per.pct) + '<div class="fila chico"><b style="color:' + col + '">' + (t.estado === 'pasado' ? 'Te pasaste por ' + din(-t.quedan, 'CRC') : t.estado === 'rapido' ? 'Vas un poco rápido' : 'Vas bien') + '</b><span class="suave">▏hoy · ' + Math.round(per.pct * 100) + '% del período</span></div>' +
        (t.quedan > 0 && per.faltan > 0 ? '<div class="suave chico" style="margin-top:4px">Te quedan ' + din(t.quedan, 'CRC') + ' para ' + per.faltan + ' día' + (per.faltan === 1 ? '' : 's') + ': <b style="color:var(--texto)">' + din(t.porDia, 'CRC') + ' por día</b></div>' : '') + '</div>';
      h += '<div class="caja sinpad">' + p.cats.map(function (c) {
        var cc = colorEstado(c.estado);
        return '<button class="pr-cat tocable" onclick="App.verPresuCat(\'' + q(c.cat) + '\')"><div class="fila"><b>' + icoCat(c.cat) + ' ' + esc(c.cat) + '</b><span><b>' + din(c.gastado, 'CRC') + '</b> <span class="suave">de ' + din(c.limite, 'CRC') + '</span></span></div>' +
          barraPresu(c.pct, cc, per.pct) + '<div class="fila chico"><b style="color:' + cc + '">' + textoEstado(c.estado) + '</b><span class="suave">' + (c.quedan < 0 ? 'por ' + din(-c.quedan, 'CRC') : 'te quedan ' + din(c.quedan, 'CRC')) + '</span></div></button>';
      }).join('') + '</div>';
    }
    if (p.sin.monto > 0.004) h += '<button class="caja pr-sin" onclick="App.formPresupuesto()"><div class="fila"><span>Sin presupuesto (otras categorías)</span><b>' + din(p.sin.monto, 'CRC') + '</b></div><span class="suave chico">' + esc(p.sin.cats.slice(0, 4).map(function (c) { return c.cat; }).join(', ')) + (p.sin.cats.length > 4 ? '…' : '') + ' · tocá para ponerles límite</span></button>';
    h += hc;
    var ant = presuCalc(1);
    h += '<div class="dos" style="padding:0 16px;margin-top:4px"><button class="btn sec" onclick="App.formPresupuesto()">✏️ Límites y metas</button><button class="btn sec" onclick="App.cierrePresupuesto()">📋 Cierre de ' + esc(ant.periodo.modo === 'mes' ? nombreMes(ant.periodo.ini).replace(/ \d{4}$/, '').toLowerCase() : 'el período anterior') + '</button></div>';
    if (!cortesCfg().length) h += '<button class="caja pr-sin" onclick="App.formCortes()"><div class="fila"><span>🛒 ¿Una tarjeta que se maneja por corte?</span><span class="flecha">›</span></div><span class="suave chico">Ej. el súper de la casa del 25 al 24: llevala aparte con su propio presupuesto.</span></button>';
    h += '<div class="suave chico" style="padding:10px 18px">Cuenta todo lo que gastás por categoría. No cuentan los viajes, lo comprado para otras personas ni los pagos de tarjeta. Los dólares se pasan a colones al tipo de cambio.</div>';
    $('p-presupuesto').innerHTML = h;
  }
  function presuModo(m) { guardarPresu({ modo: m }, 'Presupuesto por ' + m); pintar(); }
  /** Detalle de una categoría: quién gastó y qué compras la llenaron */
  function verPresuCat(cat) {
    var p = presuCalc(), c = p.cats.concat(p.sin.cats).filter(function (x) { return x.cat === cat; })[0], per = p.periodo;
    if (!c) return;
    var ant = presuCalc(1), ca = ant.cats.concat(ant.sin.cats).filter(function (x) { return x.cat === cat; })[0];
    var col = colorEstado(c.estado || 'bien'), pers = Object.keys(c.porPersona).map(function (k) { return c.porPersona[k]; }).sort(function (a, b) { return b.monto - a.monto; });
    var hayFam = pers.some(function (x) { return x.persona; });
    var quien = (hayFam || pers.length > 1 || (pers[0] && Object.keys(pers[0].tarjetas).length > 1)) ? '<div class="caja" style="gap:2px;margin-top:10px"><div class="suave chico fuerte">QUIÉN GASTÓ</div>' + pers.map(function (x) {
      var ks = Object.keys(x.tarjetas).sort(function (a, b) { return x.tarjetas[b] - x.tarjetas[a]; });
      return '<div class="fila"><b>' + iconoPersona(x.persona) + ' ' + esc(nombrePersona(x.persona)) + '</b><span><b>' + din(x.monto, 'CRC') + '</b> <span class="suave chico">' + (c.gastado ? Math.round(x.monto / c.gastado * 100) : 0) + '%</span></span></div>' +
        ks.map(function (k) { return '<div class="fila chico" style="padding-left:22px"><span style="display:flex;align-items:center;gap:6px">' + plasticoMini(k) + esc(k === 'Efectivo' ? 'Efectivo' : C.esFamilia({ cuenta: k }) ? infoFamilia(k).nombre : etiquetaCuenta(k) || 'Sin cuenta') + '</span><span>' + din(x.tarjetas[k], 'CRC') + '</span></div>'; }).join('');
    }).join('') + '</div>' : '';
    abrir('<div class="suave chico">Presupuesto · ' + esc(nombrePeriodo(per)) + '</div><h2>' + icoCat(cat) + ' ' + esc(cat) + '</h2>' +
      '<div class="caja" style="gap:2px;border:1.5px solid ' + col + '"><div><b style="font-size:24px">' + din(c.gastado, 'CRC') + '</b>' + (c.limite ? ' <span class="suave">de ' + din(c.limite, 'CRC') + '</span>' : ' <span class="suave">· sin límite</span>') + '</div>' +
      (c.limite ? barraPresu(c.pct, col, per.pct) + '<div class="chico fuerte" style="color:' + col + '">' + (c.estado === 'pasado' ? 'Te pasaste por ' + din(-c.quedan, 'CRC') : c.estado === 'rapido' ? 'Vas rápido: llevás ' + Math.round(c.pct * 100) + '% y va ' + Math.round(per.pct * 100) + '% del período' : 'Vas bien: llevás ' + Math.round(c.pct * 100) + '% y va ' + Math.round(per.pct * 100) + '% del período') + '</div>' +
        (c.quedan > 0 ? '<div class="suave chico">Te quedan ' + din(c.quedan, 'CRC') + ' para ' + per.faltan + ' día' + (per.faltan === 1 ? '' : 's') + '</div>' : '') : '') +
      (ca ? '<div class="suave chico">El período pasado gastaste ' + din(ca.gastado, 'CRC') + '</div>' : '') + '</div>' + quien +
      '<div class="caja sinpad" style="margin-top:10px"><div class="suave chico fuerte" style="padding:10px 14px 2px">LO QUE SUMA · ' + c.n + ' COMPRA' + (c.n === 1 ? '' : 'S') + '</div>' +
      (c.compras.length ? c.compras.slice(0, 30).map(function (x) { var m = x.mov; return '<button class="pr-mov" onclick="App.cerrar();App.formMovimiento(' + m.fila + ')"><span><b>' + esc(nombreBonito(m.comercio) || 'Compra') + '</b><span class="suave chico">' + esc(fechaCorta(m.fecha).replace(/ \d{4}$/, '')) + ' · ' + (hayFam ? iconoPersona(x.persona) + ' ' + esc(nombrePersona(x.persona)) + ' · ' : '') + esc(C.esFamilia(m) ? '••' + C.familia4(m) : cortoFuente(m.cuenta || 'Efectivo')) + '</span></span><b>' + din(m.monto, m.moneda) + '</b></button>'; }).join('') : '<div class="suave chico" style="padding:10px 14px">Sin compras en este período.</div>') + '</div>' +
      '<label class="campo" style="margin-top:10px"><span>Límite al mes para ' + esc(cat) + ' (₡)</span><input id="pc-lim" inputmode="decimal" value="' + ((presu().limites || {})[cat] ? formatoNumero((presu().limites || {})[cat]) : '') + '" placeholder="sin límite"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarPresuCat(\'' + q(cat) + '\')">Guardar límite</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function guardarPresuCat(cat) {
    var n = C.leerNumero(val('pc-lim')), l = Object.assign({}, presu().limites || {});
    if (n > 0) l[cat] = n; else delete l[cat];
    guardarPresu({ limites: l }, 'Límite de ' + cat); hecho(n > 0 ? '📊 ' + cat + ': límite ' + C.dinero(n, 'CRC') + ' al mes' : cat + ' quedó sin límite');
  }
  /** Poner límites: lo libre, metas de inversión por fondo y límite por categoría (con el promedio de 3 meses como sugerencia) */
  function formPresupuesto() {
    var d = DP(), pr = C.promediosPresupuesto(d, hoy, 3), lb = C.librePresupuesto(d, hoy), lim = presu().limites || {}, inv = presu().inv || {};
    var red = function (n) { return n >= 20000 ? Math.ceil(n / 5000) * 5000 : Math.ceil(n / 1000) * 1000; };
    var cats = catsPresupuesto(); Object.keys(pr.cats).forEach(function (k) { if (cats.indexOf(k) < 0 && k !== 'Sin categoría') cats.push(k); });
    cats.sort(function (a, b) { return ((lim[b] ? 1e12 : 0) + (pr.cats[b] || 0)) - ((lim[a] ? 1e12 : 0) + (pr.cats[a] || 0)); });
    var famCats = {}; Object.keys(familia()).forEach(function (u) { var x = familia()[u]; if (x.presu && x.presu !== '*') famCats[x.presu] = (famCats[x.presu] ? famCats[x.presu] + ', ' : '') + (x.persona || 'Familia'); });
    var linea = function (a, b, cls) { return '<div class="fila chico"><span class="suave">' + a + '</span><b' + (cls ? ' style="color:' + cls + '"' : '') + '>' + b + '</b></div>'; };
    var fondosL = (D.fondos || []);
    abrir('<h2>📊 Límites y metas</h2><div class="suave">Montos <b>por mes</b>. Si lo ves por salario, la app los reparte según los días del período.</div>' +
      (lb.salario ? '<div class="caja" style="gap:2px;margin-top:10px"><div class="suave chico fuerte">LO QUE TE QUEDA LIBRE AL MES</div>' + linea(lb.comoSalario === 'bisemanal' ? 'Salario (pago × 26 ÷ 12)' : lb.comoSalario === 'semanal' ? 'Salario (pago × 52 ÷ 12)' : lb.comoSalario === 'quincenal' ? 'Salario (2 pagos)' : lb.comoSalario === 'mensual' ? 'Salario' : 'Salario (promedio de 3 meses)', din(lb.salario, 'CRC'), PR_VERDE) +
        (lb.sobres ? linea('− Sobres', '−' + din(lb.sobres, 'CRC')) : '') + (lb.tasaCero ? linea('− Cuotas tasa cero', '−' + din(lb.tasaCero, 'CRC')) : '') + (lb.prestamo ? linea('− Préstamo', '−' + din(lb.prestamo, 'CRC')) : '') +
        (lb.inversion ? linea('− 📈 Inversión (meta)' + (lb.inversionEnSobre ? ' · ya va en un sobre' : ''), lb.inversionEnSobre ? din(lb.inversion, 'CRC') : '−' + din(lb.inversion, 'CRC')) : '') +
        '<div class="fila" style="border-top:1px solid var(--linea);padding-top:6px;margin-top:4px"><span>Libre para gastar</span><b id="pf-libre" data-libre="' + lb.libre + '" style="color:var(--acento)">' + din(Math.max(0, lb.libre), 'CRC') + '</b></div>' +
        (lb.libre <= 0 ? '<div class="suave chico">Tus sobres y metas ya usan todo el salario promedio. Igual podés poner límites para controlar cada categoría.</div>' : '') + '</div>' : '') +
      (fondosL.length ? '<div class="caja sinpad" style="margin-top:10px"><div class="suave chico fuerte" style="padding:10px 14px 2px">📈 META DE INVERSIÓN POR MES</div>' + fondosL.map(function (f, i) {
        var pm = pr.inv[f.nombre] || 0;
        return '<div class="pf-fila"><span class="pf-n"><b>' + esc(f.nombre) + '</b><span class="suave chico">' + (pm > 0 ? 'promedio 3 meses: ' + C.dinero(pm, f.moneda || 'CRC') : 'sin aportes recientes') + '</span></span><input class="pf-in pf-inv" data-k="' + esc(f.nombre) + '" data-prom="' + (pm > 0 ? red(pm) : 0) + '" inputmode="decimal" value="' + (inv[f.nombre] ? formatoNumero(inv[f.nombre]) : '') + '" placeholder="sin meta" aria-label="Meta de ' + esc(f.nombre) + '"></div>';
      }).join('') + '<div class="suave chico" style="padding:8px 14px 10px">Cuenta lo que metés a cada fondo en el mes; los retiros restan.</div></div>' : '') +
      '<div class="caja sinpad" style="margin-top:10px"><div class="suave chico fuerte" style="padding:10px 14px 2px">🛒 LÍMITE POR CATEGORÍA (₡ AL MES)</div>' + cats.map(function (c) {
        var pm = pr.cats[c] || 0;
        return '<div class="pf-fila"><span class="pf-n"><b>' + icoCat(c) + ' ' + esc(c) + '</b><span class="suave chico">' + (pm > 0 ? 'promedio 3 meses: ' + C.dinero(pm, 'CRC') : 'sin gastos recientes') + (famCats[c] ? ' · + tarjeta de ' + esc(famCats[c]) : '') + '</span></span><input class="pf-in pf-cat" data-k="' + esc(c) + '" data-prom="' + (pm > 0 ? red(pm) : 0) + '" inputmode="decimal" oninput="App.presuSuma()" value="' + (lim[c] ? formatoNumero(lim[c]) : '') + '" placeholder="sin límite" aria-label="Límite de ' + esc(c) + '"></div>';
      }).join('') + '<div class="fila chico" style="padding:10px 14px"><span class="suave">Total de límites</span><b id="pf-total"></b></div></div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.presuPromedios()">✨ Usar mis promedios</button><button class="btn" onclick="App.guardarPresupuesto()">Guardar</button></div>' +
      '<div class="acciones" style="margin-top:0"><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    presuSuma();
  }
  function presuSuma() {
    var t = 0; document.querySelectorAll('.pf-cat').forEach(function (i) { t += C.leerNumero(i.value) || 0; });
    var e = $('pf-total'), lb = $('pf-libre'); if (!e) return;
    var libre = lb ? Number(lb.getAttribute('data-libre')) : null;
    e.innerHTML = din(t, 'CRC') + (libre !== null && libre > 0 && t > 0 ? (t <= libre + 0.5 ? ' <span style="color:' + PR_VERDE + '">· caben en lo libre ✓</span>' : ' <span style="color:' + PR_ROJO + '">· ' + C.dinero(t - libre, 'CRC') + ' más que lo libre</span>') : '');
  }
  function presuPromedios() {
    var n = 0; document.querySelectorAll('.pf-in').forEach(function (i) { var p = Number(i.getAttribute('data-prom')); if (!i.value.trim() && p > 0) { i.value = formatoNumero(p); n++; } });
    presuSuma(); toast(n ? '✨ Llené ' + n + ' con tu promedio de 3 meses (redondeado). Ajustá lo que quieras.' : 'No hay promedios nuevos para llenar.', 4000);
  }
  function guardarPresupuesto() {
    var l = {}, iv = {};
    document.querySelectorAll('.pf-cat').forEach(function (i) { var n = C.leerNumero(i.value); if (n > 0) l[i.getAttribute('data-k')] = n; });
    document.querySelectorAll('.pf-inv').forEach(function (i) { var n = C.leerNumero(i.value); if (n > 0) iv[i.getAttribute('data-k')] = n; });
    guardarPresu({ limites: l, inv: iv }, 'Límites del presupuesto');
    cerrar(); ir('presupuesto'); toast('📊 Presupuesto guardado');
  }
  /** Cierre del período anterior: inversión, dónde sobró / se pasó y sugerencia de ajuste */
  function cierrePresupuesto() {
    var p = presuCalc(1), per = p.periodo, t = p.total;
    var nom = per.modo === 'mes' ? nombreMes(per.ini) : 'Salario del ' + fechaCorta(per.ini.toISOString()).replace(/ \d{4}$/, '') + ' al ' + fechaCorta(per.fin.toISOString()).replace(/ \d{4}$/, '');
    var sobro = p.cats.filter(function (c) { return c.quedan > 0.5; }).sort(function (a, b) { return b.quedan - a.quedan; }), paso = p.cats.filter(function (c) { return c.quedan < -0.5; }).sort(function (a, b) { return a.quedan - b.quedan; });
    // categorías pasadas en los últimos 3 períodos → sugerir subir
    var p2 = presuCalc(2), p3 = presuCalc(3), sug = paso.filter(function (c) {
      return [p2, p3].every(function (x) { var y = x.cats.filter(function (z) { return z.cat === c.cat; })[0]; return y && y.quedan < -0.5; });
    }).map(function (c) {
      var gs = [p, p2, p3].map(function (x) { var y = x.cats.filter(function (z) { return z.cat === c.cat; })[0]; return y ? y.gastado / (x.periodo.factor || 1) : 0; });
      var prom = (gs[0] + gs[1] + gs[2]) / 3; return { cat: c.cat, hoy: (presu().limites || {})[c.cat] || 0, nuevo: Math.ceil(prom / 5000) * 5000 };
    }).filter(function (x) { return x.nuevo > x.hoy; });
    var fila = function (c, signo) { return '<div class="fila"><span>' + icoCat(c.cat) + ' ' + esc(c.cat) + '</span><b style="color:' + (signo > 0 ? PR_VERDE : PR_ROJO) + '">' + (signo > 0 ? '+' : '−') + din(Math.abs(c.quedan), 'CRC') + '</b></div>'; };
    abrir('<div class="suave chico">Presupuesto</div><h2>📋 Cierre de ' + esc(nom) + '</h2>' +
      (p.hayMetas ? '<div class="caja" style="gap:2px;border:1.5px solid ' + PR_VERDE + '"><div class="suave chico fuerte">📈 INVERSIÓN</div><div><b style="font-size:22px;color:' + (p.invTotal.aportado >= p.invTotal.meta - 0.5 ? PR_VERDE : 'var(--texto)') + '">' + din(p.invTotal.aportado, 'CRC') + '</b> <span class="suave">de ' + din(p.invTotal.meta, 'CRC') + '</span></div>' +
        barraPresu(p.invTotal.pct, PR_VERDE) + '<div class="chico fuerte" style="color:' + (p.invTotal.aportado >= p.invTotal.meta - 0.5 ? PR_VERDE : PR_NARANJA) + '">' + (p.invTotal.aportado >= p.invTotal.meta - 0.5 ? '✓ Cumpliste tu meta' + (p.invTotal.aportado > p.invTotal.meta + 0.5 ? ' · ' + din(p.invTotal.aportado - p.invTotal.meta, 'CRC') + ' de más' : '') : 'Te faltaron ' + din(p.invTotal.meta - p.invTotal.aportado, 'CRC')) + '</div>' +
        p.inversion.map(function (f) { return '<div class="fila chico"><span class="suave">' + esc(f.nombre) + '</span><span>' + din(f.aportado, f.moneda) + (f.meta ? ' de ' + din(f.meta, f.moneda) : '') + '</span></div>'; }).join('') + '</div>' : '') +
      (p.hayLimites ? '<div class="caja" style="gap:2px;margin-top:10px"><div class="suave chico fuerte">🛒 GASTOS</div><div><b style="font-size:22px">' + din(t.gastado, 'CRC') + '</b> <span class="suave">de ' + din(t.limite, 'CRC') + '</span></div>' + barraPresu(t.pct, t.quedan >= 0 ? PR_VERDE : PR_ROJO) +
        '<div class="chico fuerte" style="color:' + (t.quedan >= 0 ? PR_VERDE : PR_ROJO) + '">' + (t.quedan >= 0 ? '✓ Cerraste ' + din(t.quedan, 'CRC') + ' por debajo' : 'Te pasaste por ' + din(-t.quedan, 'CRC')) + '</div>' +
        (sobro.length ? '<div class="suave chico fuerte" style="margin-top:8px">TE SOBRÓ</div>' + sobro.map(function (c) { return fila(c, 1); }).join('') : '') +
        (paso.length ? '<div class="suave chico fuerte" style="margin-top:8px">TE PASASTE</div>' + paso.map(function (c) { return fila(c, -1); }).join('') : '') + '</div>'
        : '<div class="caja vacio" style="margin-top:10px">En ese período no tenías límites puestos.</div>') +
      sug.map(function (x) { return '<div class="caja" style="gap:6px;margin-top:10px"><div class="suave chico fuerte">PARA EL PRÓXIMO</div><div>Llevás 3 períodos pasándote en <b>' + esc(x.cat) + '</b>. ¿Subir el límite de ' + din(x.hoy, 'CRC') + ' a ' + din(x.nuevo, 'CRC') + '?</div><div class="chips">' + chipRev('Subir a ' + C.dinero(x.nuevo, 'CRC'), 'App.presuSubir(\'' + q(x.cat) + '\',' + x.nuevo + ')', true) + '</div></div>'; }).join('') +
      (p.hayLimites && t.quedan > 0.5 && (D.fondos || []).length ? '<div class="caja" style="gap:6px;margin-top:10px"><div class="suave chico fuerte">¿Y LO QUE SOBRÓ?</div><div>Te sobraron <b>' + din(t.quedan, 'CRC') + '</b> de gastos. Podés pasarlos a un fondo.</div><div class="chips">' + chipRev('📈 Ir a Fondos', 'App.cerrar();App.ir(\'fondos\')', true) + '</div></div>' : '') +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function presuSubir(cat, n) { var l = Object.assign({}, presu().limites || {}); l[cat] = n; guardarPresu({ limites: l }, 'Límite de ' + cat); hecho('📊 ' + cat + ': límite ' + C.dinero(n, 'CRC') + ' al mes'); }
  /** Aviso en la app al 80% y al pasarse (una vez por nivel y período) */
  // ---------------- v2.17 (#66) · presupuesto por corte ----------------
  function cortesCfg() { var l = PREFS().cortes; return Array.isArray(l) ? l : []; }
  function nombreCuentaCorte(k) { return C.esFamilia({ cuenta: k }) ? etiquetaFamilia(k) : (etiquetaCuenta(k) || k); }
  function fechaSinAnio(dt) { return fechaCorta(dt.toISOString()).replace(/ \d{4}$/, ''); }
  function textoPeriodoCorte(per) { return fechaSinAnio(per.ini) + ' – ' + fechaSinAnio(per.fin); }
  function colorCorte(r) { return r.estado === 'pasado' ? PR_ROJO : r.estado === 'alerta' || r.estado === 'rapido' ? PR_NARANJA : PR_VERDE; }
  function bloqueCortes() {
    var d = DP(), l = cortesCfg(), h = '';
    l.forEach(function (cfg, i) {
      if (cfg.on === false || !cfg.cuenta) return;
      var r = C.presupuestoCorte(d, cfg, hoy), per = r.periodo, col = colorCorte(r);
      h += '<button class="caja tocable" style="gap:4px;text-align:left;border:1.5px solid ' + col + '66" onclick="App.verCorte(' + i + ')">' +
        '<div class="fila"><span style="display:flex;gap:10px;align-items:center;min-width:0"><span style="font-size:22px">🛒</span><span style="min-width:0"><b style="font-size:16px">' + esc(cfg.nombre || 'Presupuesto por corte') + '</b>' +
        '<span class="suave chico" style="display:block">Corte ' + esc(textoPeriodoCorte(per)) + ' · ' + (per.faltan ? 'faltan <b style="color:var(--texto)">' + per.faltan + ' día' + (per.faltan === 1 ? '' : 's') + '</b>' : '<b style="color:var(--texto)">hoy corta</b>') + '</span></span></span><span class="flecha">›</span></div>' +
        '<div class="fila chico" style="margin-top:6px"><span class="suave">Gastado</span><span class="suave">' + (r.quedan < 0 ? 'Se pasaron' : 'Queda') + '</span></div>' +
        '<div class="fila"><b style="font-size:20px">' + din(r.gastado, 'CRC') + '</b><b style="font-size:20px;color:' + col + '">' + din(Math.abs(r.quedan), 'CRC') + '</b></div>' +
        barraPresu(r.pct, col, per.dia / per.dias) +
        (function () { var sg = C.presupuestoCorte(d, cfg, hoy, -1); return sg.n ? '<div class="chico" style="margin-top:4px"><i class="flot">↪ ' + sg.n + ' en flotante</i> <span class="suave">' + din(sg.gastado, 'CRC') + ' ya cuentan en el corte que empieza el ' + esc(fechaSinAnio(sg.periodo.ini)) + '</span></div>' : ''; })() +
        (r.quedan > 0 && per.faltan > 0 ? '<div class="chico" style="margin-top:4px;background:var(--fondo);border-radius:10px;padding:8px 10px">Pueden gastar <b>' + din(r.porDia, 'CRC') + ' por día</b> hasta el ' + per.fin.getDate() + ' para no pasarse.</div>' : '') + '</button>';
    });
    return h ? '<div class="suave chico fuerte" style="padding:12px 18px 4px;letter-spacing:.5px">APARTE · POR CORTE</div>' + h : '';
  }
  /** Ritmo del corte: lo gastado (acumulado) contra la línea ideal */
  function svgRitmo(r) {
    var W = 300, H = 70, n = r.periodo.dias, max = Math.max(r.monto, r.gastado, 1);
    var x = function (i) { return (i / Math.max(1, n - 1)) * W; }, y = function (v) { return H - 2 - (v / max) * (H - 6); };
    var pts = r.serie.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
    var u = r.serie.length - 1, col = r.ritmo >= 0 ? PR_VERDE : PR_NARANJA;
    return '<svg width="100%" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="display:block;margin-top:6px"><line x1="0" y1="' + y(0) + '" x2="' + W + '" y2="' + y(r.monto) + '" stroke="#5a5f68" stroke-dasharray="4 4" stroke-width="1.5"/>' +
      (u >= 0 ? '<polyline fill="none" stroke="var(--acento)" stroke-width="2.5" points="' + pts + '"/><circle cx="' + x(u).toFixed(1) + '" cy="' + y(r.serie[u]).toFixed(1) + '" r="4" fill="var(--acento)"/>' : '') + '</svg>' +
      '<div class="suave" style="font-size:11px;display:flex;justify-content:space-between"><span>' + esc(fechaSinAnio(r.periodo.ini)) + '</span><span>- - ideal</span><span>' + esc(fechaSinAnio(r.periodo.fin)) + '</span></div>' +
      '<div class="chico" style="margin-top:6px">Van <b style="color:' + col + '">' + din(Math.abs(r.ritmo), 'CRC') + (r.ritmo >= 0 ? ' por debajo' : ' por encima') + '</b> del ritmo ideal.</div>';
  }
  function verCorte(i, atras) {
    var cfg = cortesCfg()[i]; if (!cfg) return;
    atras = atras || 0;
    var d = DP(), r = C.presupuestoCorte(d, cfg, hoy, atras), per = r.periodo, col = colorCorte(r);
    var ln = function (a, b, st) { return '<div class="fila" style="font-size:14px"><span' + (st ? ' style="' + st + '"' : '') + '>' + a + '</span><b' + (st ? ' style="' + st + '"' : '') + '>' + b + '</b></div>'; };
    var nav = '<div class="chips" style="margin:6px 0 4px">' + chipRev('‹ Anterior', 'App.verCorte(' + i + ',' + (atras + 1) + ')', false) + (atras ? chipRev('Siguiente ›', 'App.verCorte(' + i + ',' + (atras - 1) + ')', false) : '') + chipRev(esc(textoPeriodoCorte(per)), '', true) + '</div>';
    var h = '<div class="suave chico">Presupuesto por corte · ' + esc(nombreCuentaCorte(cfg.cuenta)) + '</div><h2>🛒 ' + esc(cfg.nombre || 'Presupuesto por corte') + '</h2>' + nav +
      '<div class="caja" style="gap:2px;border:1.5px solid ' + col + '"><div class="fila" style="align-items:flex-end"><div><div class="suave chico">Gastado</div><b style="font-size:24px">' + din(r.gastado, 'CRC') + '</b></div>' +
      '<div style="text-align:right"><div class="suave chico">de ' + din(r.monto, 'CRC') + '</div><b style="font-size:24px;color:' + col + '">' + (r.quedan < 0 ? '−' : '') + din(Math.abs(r.quedan), 'CRC') + '</b></div></div>' +
      barraPresu(r.pct, col, atras ? null : per.dia / per.dias) +
      (atras ? ln(r.quedan >= 0 ? 'Sobraron' : 'Se pasaron', din(Math.abs(r.quedan), 'CRC'), 'color:' + col) : ln('Días del corte', per.dia + ' de ' + per.dias)) +
      ln('Promedio por día', din(r.promedio, 'CRC')) +
      (!atras && per.faltan > 0 && r.quedan > 0 ? ln('Para no pasarse', din(r.porDia, 'CRC') + ' por día', 'color:' + PR_VERDE) : '') +
      (r.devoluciones > 0.004 || r.estimado > 0.004 ? ln('Compras', din(r.brutas, 'CRC')) : '') +
      (r.devoluciones > 0.004 ? ln('Devoluciones', '−' + din(r.devoluciones, 'CRC'), 'color:' + PR_VERDE) : '') +
      (r.estimado > 0.004 ? ln('Incluye por confirmar', '≈ ' + din(r.estimado, 'CRC'), 'color:' + PR_NARANJA) : '') +
      ln('Movimientos', String(r.n)) + '</div>';
    if (!atras && r.monto > 0) h += '<div class="caja" style="gap:2px;margin-top:10px"><div class="suave chico fuerte">RITMO DEL CORTE</div>' + svgRitmo(r) + '</div>';
    if (!atras) {   // v2.19 (#70): las de los últimos días ya cuentan en el corte siguiente
      var sg = C.presupuestoCorte(d, cfg, hoy, -1);
      if (sg.n) h += '<div class="flot-caja" style="margin-top:10px"><div class="fila"><span class="flot-t">↪ ' + sg.n + ' compra' + (sg.n === 1 ? '' : 's') + ' en flotante · corte que empieza el ' + esc(fechaSinAnio(sg.periodo.ini)) + '</span><b class="flot-t">' + din(sg.gastado, 'CRC') + '</b></div>' +
        sg.compras.map(function (x) { var m = x.mov; return '<button class="flot-fila" onclick="App.formCorteMov(' + m.fila + ')"><span><b>' + esc(nombreBonito(m.comercio) || 'Compra') + '</b><span class="suave chico" style="display:block">' + esc(fechaSinAnio(new Date(m.fecha))) + '</span></span><b>' + (x.devolucion ? '−' : '') + din(m.monto, m.moneda) + '</b></button>'; }).join('') +
        '<div class="suave chico">El banco las cobra en el corte siguiente: no cuentan en este. Tocá una para cambiarla.</div></div>';
    }
    h += '<div class="caja sinpad" style="margin-top:10px"><div class="fila" style="padding:10px 14px 2px"><span class="suave chico fuerte">COMPRAS DEL CORTE · ' + r.n + '</span>' + (atras ? '' : '<button class="chip" onclick="App.cerrar();App.formRapido(\'Gasto\',\'' + q(cfg.cuenta) + '\')">＋ Compra</button>') + '</div>' +
      (r.compras.length ? r.compras.slice(0, 40).map(function (x) {
        var m = x.mov, est = porConfirmar(m);
        return '<button class="pr-mov"' + (est ? ' style="border:1px dashed ' + PR_NARANJA + ';border-radius:10px"' : '') + ' onclick="App.cerrar();App.formMovimiento(' + m.fila + ')"><span><b>' + esc((nombreBonito(m.comercio) || 'Compra') + (x.devolucion ? ' · devolución' : '')) + '</b><span class="suave chico">' + (x.flotante ? TAG_FLOT + ' ' : '') + esc(fechaSinAnio(new Date(m.fecha)) + (m.categoria ? ' · ' + m.categoria : '') + ' · ' + quienAnoto(m)) + '</span></span>' +
          '<span style="text-align:right"><b' + (x.devolucion ? ' style="color:' + PR_VERDE + '"' : '') + '>' + (x.devolucion ? '−' : est ? '≈ ' : '') + din(m.monto, m.moneda) + '</b>' + (est ? '<span class="chico" style="display:block;color:' + PR_NARANJA + '">por confirmar</span>' : '') + '</span></button>';
      }).join('') : '<div class="suave chico" style="padding:10px 14px">Sin compras en este corte.</div>') + '</div>';
    var hist = C.historialCorte(d, cfg, hoy, 6), conDatos = hist.filter(function (x) { return x.n > 0; });
    while (hist.length && !hist[hist.length - 1].n) hist.pop();   // los cortes de antes de que hubiera compras no se muestran
    if (!atras && conDatos.length) {
      var prom = conDatos.reduce(function (a, x) { return a + x.gastado; }, 0) / conDatos.length, dif = hist[0].n ? r.gastado - hist[0].gastado : null;
      h += '<div class="caja" style="gap:2px;margin-top:10px"><div class="suave chico fuerte">CORTES ANTERIORES</div>' +
        '<div class="fila chico"><span class="suave">Promedio por corte</span><b>' + din(Math.round(prom), 'CRC') + '</b></div>' +
        hist.map(function (x) {
          var c2 = x.monto && x.gastado > x.monto + 0.001 ? PR_ROJO : PR_VERDE;
          return '<button class="pr-mov" style="display:block;text-align:left;padding:8px 0" onclick="App.verCorte(' + i + ',' + x.atras + ')"><div class="fila"><b>' + esc(textoPeriodoCorte(x.periodo)) + '</b><b style="color:' + c2 + '">' + din(x.gastado, 'CRC') + '</b></div>' +
            (x.monto ? barraPresu(x.pct, c2) + '<div class="suave chico">' + (x.gastado > x.monto + 0.001 ? 'Se pasaron ' + din(x.gastado - x.monto, 'CRC') : 'Sobraron ' + din(x.monto - x.gastado, 'CRC')) + ' · ' + x.n + ' compra' + (x.n === 1 ? '' : 's') + '</div>' : '') + '</button>';
        }).join('') + '</div>';
      if (dif !== null) h += '<div class="suave chico" style="text-align:center;margin-top:6px">' + (dif <= 0 ? 'Llevan ' + din(-dif, 'CRC') + ' menos que en todo el corte anterior.' : 'Ya gastaron ' + din(dif, 'CRC') + ' más que en todo el corte anterior.') + '</div>';
    }
    h += '<div class="acciones"><button class="btn sec" onclick="App.formCasa(' + i + ')">📲 App para ' + esc(C.esFamilia({ cuenta: cfg.cuenta }) ? infoFamilia(cfg.cuenta).persona : 'la casa') + '</button><button class="btn sec" onclick="App.formCorte(' + i + ')">⚙ Ajustar</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>';
    abrir(h);
  }

  // ---------------- v2.19 (#70) · Compras en flotante al cierre del corte
  // La fecha de compra no cambia: solo el corte en que cuenta (Por pagar, avisos, súper de la casa). Deuda y disponible la cuentan ya.
  function flotPrefs() { return PREFS().flotante || {}; }
  /** Día de corte de una cuenta: el de la tarjeta o el de su presupuesto por corte (tarjetas de la familia) */
  function diaCorteDe(cuenta) {
    if (!cuenta) return 0;
    var c = cuentaPorNombre(cuenta); if (c && c.diaCorte) return Number(c.diaCorte);
    var k = cortesCfg().filter(function (x) { return x && x.cuenta === cuenta && x.on !== false; })[0]; if (k && k.dia) return Number(k.dia);
    var u4 = (String(cuenta).match(/(\d{4})\s*$/) || [])[1], f = u4 && familia()[u4]; return f && f.diaCorte ? Number(f.diaCorte) : 0;
  }
  function corteMov(m) {
    if (!m || !m.fecha || !m.cuenta || (m.tipo !== 'Gasto' && m.tipo !== 'Ingreso')) return null;
    var c = cuentaPorNombre(m.cuenta); if (c && !/tarjeta/i.test(c.tipo || '')) return null;
    var dia = diaCorteDe(m.cuenta); return dia ? C.corteCompra(DP(), m.cuenta, dia, m) : null;
  }
  function mesCorte(fin) { return MESES_C[fin.getMonth()]; }
  function rangoCorteTxt(fin, dia) { var a = new Date(fin.getFullYear(), fin.getMonth() - 1, Math.min(dia, new Date(fin.getFullYear(), fin.getMonth(), 0).getDate()) + 1); return fechaSinAnio(a) + ' – ' + fechaSinAnio(fin); }
  var TAG_FLOT = '<i class="flot">↪ flotante</i>';
  /** Guarda en qué corte cuenta una compra ('n' = el de su fecha, 's' = el siguiente). Varias a la vez con una lista de filas. */
  /** v2.26.0 (#89): "Listo" confirma el corte que está marcado (así la compra sale del bloque azul) */
  function flotListo(fila) {
    var m = D.movimientos.filter(function (x) { return x.fila === fila; })[0], cc = corteMov(m);
    if (!cc || cc.forzado) return cerrar();
    flotElegir([fila], cc.flotante ? 's' : 'n', 'listo');
  }
  function flotElegir(filas, cual, volver) {
    filas = [].concat(filas);
    var fz = Object.assign({}, flotPrefs().forzar || {}), n = 0, lim = C.isoDia(new Date(hoy.getFullYear(), hoy.getMonth() - 8, 1));
    Object.keys(fz).forEach(function (k) { if (String(fz[k]) < lim) delete fz[k]; });   // limpia lo viejo
    filas.forEach(function (f) {
      var m = D.movimientos.filter(function (x) { return x.fila === f; })[0], cc = corteMov(m); if (!cc) return;
      fz[C.claveFlot(m)] = C.isoDia(cual === 'n' ? cc.natural : cc.siguiente); n++;
    });
    if (!n) return;
    guardarPrefs({ flotante: Object.assign({}, flotPrefs(), { forzar: fz }) }, 'Corte de ' + n + ' compra' + (n === 1 ? '' : 's'));
    toast(cual === 'n' ? '✓ Cuenta en el corte de su fecha' : '↪ Va en el corte siguiente', 1800);
    if (volver === 'rev') { pintar(); return; }
    if (volver === 'mov') { formCorteMov(filas[0]); pintar(); return; }
    cerrar(); pintar();
  }
  /** ¿En qué corte la cobra el banco? (tocar una compra en flotante o "Corte" en el movimiento) */
  function formCorteMov(fila) {
    var m = D.movimientos.filter(function (x) { return x.fila === fila; })[0], cc = corteMov(m);
    if (!cc) return formMovimiento(fila);
    var dia = diaCorteDe(m.cuenta), pago = (cuentaPorNombre(m.cuenta) || {}).diaPago;
    var vence = function (fin) { if (!pago) return ''; var v = new Date(fin.getFullYear(), fin.getMonth() + (pago <= fin.getDate() ? 1 : 0), pago); return ' · se paga el ' + fechaSinAnio(v); };
    var op = function (fin, cual, on, tag) {
      return '<button class="op-corte' + (on ? ' on' : '') + '" onclick="App.flotElegir(' + fila + ',\'' + cual + '\',\'mov\')"><span class="rd"></span><span style="flex:1"><b>Corte de ' + mesCorte(fin) + '</b> ' + (tag ? TAG_FLOT : '') +
        '<span class="suave chico" style="display:block">' + esc(rangoCorteTxt(fin, dia) + vence(fin)) + '</span></span></button>';
    };
    var falta = Math.round((cc.natural - new Date(new Date(m.fecha).getFullYear(), new Date(m.fecha).getMonth(), new Date(m.fecha).getDate())) / 86400000);
    abrir('<div class="fila" style="align-items:flex-start"><div><h2 style="margin:0">' + esc(nombreBonito(m.comercio) || 'Compra') + '</h2><div class="suave">Compra del ' + esc(DIAS_L[new Date(m.fecha).getDay()] + ' ' + fechaSinAnio(new Date(m.fecha)) + (hora(m.fecha) ? ' · ' + hora(m.fecha) : '')) + ' · ' + esc(etiquetaCuenta(m.cuenta) || m.cuenta) + '</div></div><b style="font-size:20px;white-space:nowrap">' + din(m.monto, m.moneda) + '</b></div>' +
      '<div class="suave chico fuerte" style="margin-top:14px;letter-spacing:.5px">¿EN QUÉ CORTE LA COBRA EL BANCO?</div>' +
      op(cc.natural, 'n', !cc.flotante, false) + op(cc.siguiente, 's', cc.flotante, true) +
      '<div class="suave chico" style="margin-top:10px">' + (cc.forzado ? 'Lo elegiste vos.' : cc.auto ? 'La app la pasó sola porque fue ' + (falta === 0 ? 'el mismo día del corte' : falta + ' día' + (falta === 1 ? '' : 's') + ' antes del corte') + ' (días en flotante: ' + cc.dias + ').' : 'Va en el corte de su fecha.') +
      ' La fecha de compra no cambia: presupuesto del mes y viajes siguen igual.</div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.formMovimiento(' + fila + ')">Ver movimiento</button><button class="btn" onclick="App.flotListo(' + fila + ')">Listo</button></div>');
  }
  /** Bloque azul dentro de la tarjeta abierta: Por pagar del estado que cierra + compras en flotante */
  function bloqueFlotTarjeta(c, linea, dosMon) {
    if (!c.diaCorte) return '';
    var d = DP(), pp = C.porPagarTarjeta(d, c, hoy), h = '';
    var fl = C.flotantesTarjeta(d, c.nombre, c.diaCorte, hoy).filter(function (x) { return !x.corte.forzado; });   // v2.26.0 (#89): las confirmadas ya no salen aquí
    var corteHoy = pp.corte && pp.corte.toDateString() === hoy.toDateString();
    if (pp.corte) h += '<div class="suave chico fuerte" style="margin-top:6px">' + (corteHoy ? 'ESTADO DE CUENTA QUE CIERRA HOY' : 'ÚLTIMO ESTADO DE CUENTA · ' + esc(fechaSinAnio(pp.corte).toUpperCase())) + '</div>' +
      linea('Por pagar', dosMon({ CRC: pp.CRC, USD: pp.USD })) + (pp.flotante.n ? '<div class="suave chico">Sin ' + pp.flotante.n + ' compra' + (pp.flotante.n === 1 ? '' : 's') + ' en flotante (van al corte siguiente).</div>' : '');
    if (fl.length) {
      var t = { CRC: 0, USD: 0 }; fl.forEach(function (x) { t[x.mov.moneda === 'USD' ? 'USD' : 'CRC'] += (x.mov.tipo === 'Ingreso' ? -1 : 1) * x.mov.monto; });
      h += '<div class="flot-caja"><div class="fila"><span class="flot-t">↪ En flotante · van al corte de ' + mesCorte(fl[0].corte.siguiente) + '</span><b class="flot-t">' + dosMon(t) + '</b></div>' +
        fl.map(function (x) { var m = x.mov; return '<button class="flot-fila" onclick="App.formCorteMov(' + m.fila + ')"><span><b>' + esc(nombreBonito(m.comercio) || 'Compra') + '</b><span class="suave chico" style="display:block">' + esc(DIAS_L[new Date(m.fecha).getDay()] + ' ' + fechaSinAnio(new Date(m.fecha)) + (hora(m.fecha) ? ' · ' + hora(m.fecha) : '')) + '</span></span><b>' + (m.tipo === 'Ingreso' ? '−' : '') + din(m.monto, m.moneda) + '</b></button>'; }).join('') +
        '<div class="suave chico">Compras de los últimos ' + C.diasFlotante(d, c.nombre) + ' días antes del corte · tocá una para cambiarla</div></div>';
    }
    return h;
  }
  /** Ajuste por tarjeta: días en flotante */
  var FLT = { cuenta: '', n: 3, preg: true };
  function formFlotante(cuenta) {
    var d = DP(); FLT = { cuenta: cuenta, n: C.diasFlotante(d, cuenta), preg: flotPrefs().preguntar !== false };
    pintarFlotante();
  }
  function pintarFlotante() {
    var dia = diaCorteDe(FLT.cuenta) || 24, cel = '';
    for (var i = 6; i >= 0; i--) { var dd = dia - i; if (dd < 1) { cel += '<span></span>'; continue; } cel += '<span class="' + (i === 0 ? 'c' : i < FLT.n ? 'f' : '') + '">' + dd + '</span>'; }
    var dias = []; for (var j = FLT.n - 1; j >= 0; j--) if (dia - j >= 1) dias.push(dia - j);
    abrir('<div class="suave chico">' + esc(etiquetaCuenta(FLT.cuenta) || etiquetaFamilia(FLT.cuenta) || FLT.cuenta) + ' · corta el ' + dia + '</div><h2>↪ Días en flotante</h2>' +
      '<div class="suave">Las compras de estos días antes del corte (incluido el día del corte) se van solas al corte siguiente, como hace el banco. Deuda y disponible las cuentan desde que llegan.</div>' +
      '<div class="fila" style="margin-top:12px"><span class="paso-n"><button onclick="App.flotPaso(-1)" aria-label="Menos">−</button><b>' + FLT.n + '</b><button onclick="App.flotPaso(1)" aria-label="Más">+</button></span><span class="suave chico" style="text-align:right">0 = apagado<br>máx. 5</span></div>' +
      '<div class="cal-flot">' + cel + '</div>' +
      '<div class="suave chico" style="margin-top:6px">' + (FLT.n ? '<span style="color:var(--flot)">■</span> pasan al corte siguiente: ' + dias.join(', ') + ' &nbsp; ' : 'Apagado: todo cuenta en el corte de su fecha. ') + '<span class="acento">■</span> día de corte</div>' +
      '<div class="fila" style="margin-top:12px"><span><b>Preguntarme en Para revisar</b><span class="suave chico" style="display:block">Después del corte, para confirmar con el estado de cuenta</span></span>' + interruptor('fl-preg', FLT.preg, 'App.flotPreg(this.checked)', 'Preguntarme') + '</div>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarFlotante(0)">Guardar</button><button class="btn sec" onclick="App.guardarFlotante(1)">Usar ' + FLT.n + ' días en todas mis tarjetas</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function flotPaso(k) { FLT.n = Math.max(0, Math.min(5, FLT.n + k)); pintarFlotante(); }
  function flotPreg(v) { FLT.preg = !!v; }
  function guardarFlotante(todas) {
    var fp = flotPrefs(), dias = Object.assign({}, fp.dias || {});
    if (todas) { dias = {}; } else dias[C.normNom(FLT.cuenta)] = FLT.n;
    var nuevo = Object.assign({}, fp, { dias: dias, preguntar: FLT.preg });
    if (todas) nuevo.todas = FLT.n;
    guardarPrefs({ flotante: nuevo }, 'Días en flotante');
    hecho('↪ ' + (todas ? 'Todas tus tarjetas: ' : '') + (FLT.n ? FLT.n + ' día' + (FLT.n === 1 ? '' : 's') + ' en flotante' : 'flotante apagado'));
  }
  /** Para revisar: compras que pasaron solas al corte siguiente, ya cerrado el corte de su fecha (para confirmar con el estado de cuenta) */
  function flotantesRevisar() {
    if (flotPrefs().preguntar === false) return [];
    var d = DP(), vistas = {}, out = [], lim = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 40);
    var ctas = D.cuentas.filter(function (c) { return c.activa && /tarjeta/i.test(c.tipo || '') && c.diaCorte; }).map(function (c) { return [c.nombre, Number(c.diaCorte)]; })
      .concat(cortesCfg().filter(function (x) { return x && x.cuenta && x.on !== false && !cuentaPorNombre(x.cuenta); }).map(function (x) { return [x.cuenta, Number(x.dia) || 1]; }));
    ctas.forEach(function (cd) {
      if (vistas[cd[0]]) return; vistas[cd[0]] = 1;
      var h0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()), ult = C.finCorteDe(cd[1], h0);
      if (ult.getTime() >= h0.getTime()) ult = C.finCorteDe(cd[1], new Date(ult.getFullYear(), ult.getMonth() - 1, Math.min(cd[1], 28)));   // el último corte ya cerrado (antes de hoy)
      var l = [];
      D.movimientos.forEach(function (m) {
        if (!(m.fila > 0) || !m.fecha || (m.tipo !== 'Gasto' && m.tipo !== 'Ingreso') || C.normNom(m.cuenta) !== C.normNom(cd[0])) return;
        var cc = C.corteCompra(d, cd[0], cd[1], m);
        if (cc.auto && !cc.forzado && cc.flotante && cc.natural.getTime() === ult.getTime() && ult >= lim) l.push({ mov: m, corte: cc });   // solo el corte que acaba de cerrar
      });
      if (l.length) out.push({ cuenta: cd[0], l: l.sort(function (a, b) { return new Date(a.mov.fecha) - new Date(b.mov.fecha); }) });
    });
    return out;
  }
  function htmlFlotRevisar(g) {
    var nat = g.l[0].corte.natural, sig = g.l[0].corte.siguiente, filas = g.l.map(function (x) { return x.mov.fila; });
    return '<div class="caja rev-it"><div class="fila"><b>↪ Compras en flotante</b><span class="flot">' + esc(etiquetaCuenta(g.cuenta) || etiquetaFamilia(g.cuenta) || g.cuenta) + '</span></div>' +
      '<div class="suave chico">Las pasé al corte de ' + mesCorte(sig) + '. Fijate si salen en el estado de cuenta del ' + esc(fechaSinAnio(nat)) + ':</div>' +
      g.l.map(function (x) {
        var m = x.mov;
        return '<div class="flot-fila" style="cursor:default"><span><b>' + esc(nombreBonito(m.comercio) || 'Compra') + '</b><span class="suave chico" style="display:block">' + esc(fechaSinAnio(new Date(m.fecha))) + ' · ' + (m.tipo === 'Ingreso' ? '−' : '') + din(m.monto, m.moneda) + '</span></span></div>' +
          '<div class="chips">' + chipRev('✓ Va en ' + mesCorte(x.corte.siguiente), 'App.flotElegir(' + m.fila + ',\'s\',\'rev\')') + chipRev('✗ Salió en ' + mesCorte(x.corte.natural), 'App.flotElegir(' + m.fila + ',\'n\',\'rev\')') + '</div>';
      }).join('') +
      (g.l.length > 1 ? '<button class="btn" style="width:100%;margin-top:8px" onclick="App.flotElegir([' + filas.join(',') + '],\'s\',\'rev\')">✓ Todas van en ' + mesCorte(sig) + '</button>' : '') +
      '<div class="suave chico" style="margin-top:6px">Si no respondés, se quedan en ' + mesCorte(sig) + ' (lo más común).</div></div>';
  }
  // ---------------- v2.18 · App de la casa: un link para que otra persona vea y anote SOLO este presupuesto por corte
  var CASA = { i: -1, e: null };
  function linkCasa(e) { return location.href.split(/[?#]/)[0].replace(/[^/]*$/, '') + 'casa.html#s=' + encodeURIComponent(e.implementacion) + '&k=' + encodeURIComponent(e.token); }
  function haceIso(iso) { if (!iso) return 'todavía no'; var s2 = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000); return s2 < 120 ? 'hace un momento' : s2 < 3600 ? 'hace ' + Math.round(s2 / 60) + ' min' : s2 < 86400 ? 'hace ' + Math.round(s2 / 3600) + ' h' : fechaCorta(iso); }
  function formCasa(i) {
    var cfg = cortesCfg()[i]; if (!cfg) return;
    CASA.i = i;
    abrir('<h2>📲 App para ' + esc(C.esFamilia({ cuenta: cfg.cuenta }) ? infoFamilia(cfg.cuenta).persona : 'la casa') + '</h2><div class="suave">Revisando…</div>');
    srv('casaEstado', [cfg.cuenta], function (e) { CASA.e = e; pintarCasa(); }, null, function () { cerrar(); });
  }
  function pintarCasa() {
    var cfg = cortesCfg()[CASA.i], e = CASA.e || {}; if (!cfg) return;
    var per = C.esFamilia({ cuenta: cfg.cuenta }) ? infoFamilia(cfg.cuenta).persona : '';
    var h = '<h2>📲 App para ' + esc(e.persona || per || 'la casa') + '</h2><div class="suave">Una app aparte con su propio ícono, solo con <b>' + esc(cfg.nombre || 'el súper') + '</b>: gastado, lo que queda, por día, las compras y los cortes anteriores. A su teléfono <b>no llega nada más</b>: ni tus cuentas, ni sobres, ni tu presupuesto.</div>';
    if (!e.activo) {
      h += '<label class="campo"><span>¿Para quién es?</span><input id="cs-per" value="' + esc(per) + '" placeholder="Nombre"></label>' +
        '<div class="acciones"><button class="btn" onclick="App.casaCrear(this)">Crear el link</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>';
      return abrir(h);
    }
    var link = linkCasa(e), msg = '🛒 ' + (cfg.nombre || 'Súper de la casa') + ': abrí este link y, en Chrome, tocá ⋮ → «Agregar a la pantalla principal» para tenerla como app. ' + link;
    h += '<div class="caja" style="margin-top:10px;gap:4px"><div class="fila"><b>🔗 Link activo</b><span class="suave chico">entró ' + esc(haceIso(e.ultima)) + '</span></div>' +
      '<div style="font-family:monospace;font-size:12px;background:var(--fondo);border-radius:8px;padding:8px;word-break:break-all">' + esc(link.replace(/k=.*/, 'k=••••••••')) + '</div>' +
      '<div class="dos" style="margin-top:6px"><a class="btn" style="background:#25D366;color:#111;text-align:center;text-decoration:none" href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">WhatsApp</a><button class="btn sec" onclick="App.casaCopiar()">Copiar</button></div></div>' +
      '<div class="caja" style="margin-top:10px;gap:2px"><div class="suave chico fuerte">QUÉ PUEDE HACER</div>' +
      '<div class="fila"><span>👀 Ver el súper</span><b class="verde">siempre</b></div>' +
      '<div class="fila"><span>➕ Anotar compras y devoluciones</span>' + interruptor('cs-anotar', e.anotar, 'App.casaPermiso(\'anotar\',this.checked)', 'Anotar') + '</div>' +
      '<div class="fila"><span>✏️ Corregir o borrar lo que anotó</span>' + interruptor('cs-corregir', e.corregir, 'App.casaPermiso(\'corregir\',this.checked)', 'Corregir') + '</div></div>' +
      '<div class="suave chico" style="margin-top:8px">Lo que anota entra a la tarjeta de la casa con la nota «app de la casa». Si después llega el correo del banco con el mismo monto, se une sola.</div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.casaNuevo(this)">⟲ Link nuevo</button><button class="btn peligro" onclick="App.casaApagar(this)">Apagar el link</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>';
    abrir(h);
  }
  function casaCrear(b) { var cfg = cortesCfg()[CASA.i]; srv('casaLink', [cfg.cuenta, { persona: val('cs-per').trim() }], function (e) { CASA.e = e; pintarCasa(); toast('🔗 Link listo: mandáselo por WhatsApp'); }, b); }
  function casaNuevo(b) { if (!confirm('¿Hacer un link nuevo? El anterior deja de funcionar y hay que mandarle el nuevo.')) return; var cfg = cortesCfg()[CASA.i]; srv('casaLink', [cfg.cuenta, { nuevo: true }], function (e) { CASA.e = e; pintarCasa(); toast('⟲ Link nuevo: el anterior ya no sirve'); }, b); }
  function casaApagar(b) { if (!confirm('¿Apagar el link? La app de ella deja de funcionar al instante.')) return; var cfg = cortesCfg()[CASA.i]; srv('casaApagar', [cfg.cuenta], function () { CASA.e = { activo: false }; pintarCasa(); toast('Link apagado'); }, b); }
  function casaPermiso(k, v) { var cfg = cortesCfg()[CASA.i], p = {}; p[k] = !!v; srv('casaPermisos', [cfg.cuenta, p], function (e) { CASA.e = e; toast(v ? 'Listo: puede ' + (k === 'anotar' ? 'anotar' : 'corregir') : 'Listo: ya no puede ' + (k === 'anotar' ? 'anotar' : 'corregir')); }); }
  function casaCopiar() { var t = linkCasa(CASA.e); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('📋 Link copiado'); }, function () { toast('No se pudo copiar'); }); }
  /** v2.18: quién anotó un movimiento: el correo del banco, vos, o ella desde la app de la casa */
  function quienAnoto(m) {
    var x = String(m.nota || '').match(/app de la casa(?: · ([^·]+))?/i);
    if (x) return 'anotó ' + (x[1] ? x[1].trim() : 'ella');
    if (/^IVA-/.test(m.autorizacion || '') && porConfirmar(m)) return 'estimado';
    return m.origen === 'Correo' ? 'correo' : m.origen === 'Manual' ? 'a mano' : (m.origen || '').toLowerCase();
  }
  function formCortes() {
    var l = cortesCfg();
    abrir('<h2>🛒 Presupuesto por corte</h2><div class="suave">Para una tarjeta que se maneja por corte (ej. el súper de la casa, del 25 al 24). Va aparte de tu presupuesto del mes.</div>' +
      '<div class="caja sinpad" style="margin-top:10px">' + (l.length ? l.map(function (c, i) {
        return '<button class="item" onclick="App.formCorte(' + i + ')"><span class="ico">🛒</span><span class="cuerpo"><span class="nombre" style="display:block">' + esc(c.nombre || 'Presupuesto por corte') + (c.on === false ? ' · pausado' : '') + '</span><span class="det" style="display:block">' + esc(nombreCuentaCorte(c.cuenta) + ' · corta el ' + c.dia) + '</span></span><span class="monto"><b>' + din(c.monto || 0, 'CRC') + '</b></span></button>';
      }).join('') : '<div class="suave chico" style="padding:12px 14px">Todavía no tenés ninguno.</div>') + '</div>' +
      '<div class="acciones"><button class="btn" onclick="App.formCorte(-1)">＋ Nuevo</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function formCorte(i) {
    var c = i >= 0 ? cortesCfg()[i] : null;
    var tarjetas = D.cuentas.filter(function (x) { return x.activa && /tarjeta/i.test(x.tipo || ''); }).map(function (x) { return [x.nombre, etiquetaCuenta(x.nombre) || x.nombre, x.diaCorte || '']; })
      .concat(Object.keys(familia()).map(function (k) { return ['Familia ••' + k, etiquetaFamilia('Familia ••' + k), familia()[k].diaCorte || '']; }));
    var sel = c ? c.cuenta : (tarjetas.filter(function (t) { return C.esFamilia({ cuenta: t[0] }); })[0] || tarjetas[0] || [''])[0];
    var diaDe = function (k) { var t = tarjetas.filter(function (x) { return x[0] === k; })[0]; return t && t[2] ? t[2] : ''; };
    abrir('<h2>🛒 ' + (c ? esc(c.nombre || 'Presupuesto por corte') : 'Presupuesto por corte') + '</h2><div class="suave">Las compras de esta tarjeta se cuentan del día después del corte hasta el día del corte. Cada corte nuevo empieza en cero.</div>' +
      (c ? '<div class="fila" style="margin-top:10px"><b>Llevar presupuesto por corte</b>' + interruptor('co-on', c.on !== false, '', 'Activo') + '</div>' : '') +
      '<label class="campo"><span>Tarjeta</span><select id="co-cta" onchange="App.corteCuenta()">' + tarjetas.map(function (t) { return '<option value="' + esc(t[0]) + '" data-dia="' + esc(String(t[2])) + '"' + (t[0] === sel ? ' selected' : '') + '>' + esc(t[1]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="campo"><span>Nombre</span><input id="co-nom" value="' + esc(c ? c.nombre : 'Súper de la casa') + '"></label>' +
      '<div class="dos-campos"><label class="campo compacto"><span>Monto por corte (₡)</span><input id="co-monto" data-dinero inputmode="decimal" value="' + (c && c.monto ? formatoNumero(c.monto) : '') + '" placeholder="300.000"></label>' +
      '<label class="campo compacto" style="max-width:120px"><span>Corta el día</span><input id="co-dia" inputmode="numeric" maxlength="2" oninput="App.corteNota()" value="' + esc(String(c ? c.dia : diaDe(sel) || '')) + '" placeholder="24"></label></div>' +
      '<div class="suave chico" id="co-nota"></div>' +
      '<label class="check"><input type="checkbox" id="co-mes"' + (c && c.enMes ? ' checked' : '') + '> Contar estas compras en mi presupuesto del mes</label>' +
      '<label class="check"><input type="checkbox" id="co-av"' + (!c || c.aviso !== false ? ' checked' : '') + '> Avisar al llegar al 80% y si se pasan</label>' +
      (c ? '<button class="op-corte" onclick="App.formFlotante(\'' + q(c.cuenta) + '\')"><span style="flex:1"><b>↪ Días en flotante: ' + C.diasFlotante(DP(), c.cuenta) + '</b><span class="suave chico" style="display:block">Compras de los últimos días antes del corte que cuentan en el siguiente</span></span><span class="enlace">Cambiar ›</span></button>' : '') +
      '<div class="acciones"><button class="btn" onclick="App.guardarCorte(' + i + ')">Guardar</button>' + (c ? '<button class="btn peligro" onclick="App.quitarCorte(' + i + ')">Quitar</button>' : '') + '<button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    corteNota();
  }
  function corteNota() {
    var d = parseInt(val('co-dia'), 10), n = $('co-nota'); if (!n) return;
    if (!(d >= 1 && d <= 31)) { n.textContent = 'Poné el día en que corta la tarjeta.'; return; }
    var per = C.periodoCorte(d, hoy, 0);
    n.textContent = 'Corte que corre: ' + textoPeriodoCorte(per) + '. El siguiente empieza el ' + fechaSinAnio(new Date(per.fin.getFullYear(), per.fin.getMonth(), per.fin.getDate() + 1)) + '.';
  }
  function corteCuenta() { var o = $('co-cta').selectedOptions[0]; if (o && o.dataset.dia) $('co-dia').value = o.dataset.dia; corteNota(); }
  function guardarCorte(i) {
    var dia = parseInt(val('co-dia'), 10), monto = C.leerNumero(val('co-monto')), cta = val('co-cta'), nom = val('co-nom').trim() || 'Presupuesto por corte';
    if (!cta) return toast('Elegí la tarjeta.');
    if (!(dia >= 1 && dia <= 31)) return toast('Poné el día en que corta la tarjeta (1 a 31).');
    if (!(monto > 0)) return toast('Escribí el monto por corte.');
    var l = cortesCfg().slice(), c = { cuenta: cta, nombre: nom, monto: monto, dia: dia, enMes: $('co-mes').checked, aviso: $('co-av').checked, on: $('co-on') ? $('co-on').checked : true };
    if (l.some(function (x, k) { return k !== i && x.cuenta === cta; })) return toast('Esa tarjeta ya tiene presupuesto por corte.');
    if (i >= 0) l[i] = c; else l.push(c);
    guardarPrefs({ cortes: l }, 'Presupuesto por corte: ' + nom);
    hecho('🛒 ' + nom + ': ' + C.dinero(monto, 'CRC') + ' por corte');
  }
  function quitarCorte(i) {
    var l = cortesCfg().slice(), c = l[i]; if (!c) return;
    if (!confirm('¿Quitar el presupuesto por corte "' + (c.nombre || '') + '"? Las compras no se borran; vuelven a contar como antes.')) return;
    l.splice(i, 1); guardarPrefs({ cortes: l }, 'Quitar presupuesto por corte'); hecho('Presupuesto por corte quitado');
  }
  function avisosCortes() {
    if (!D || avCfg().tipos.presupuesto === false) return;
    var d = DP(), ya = leerJSONSeguro('mf-corte-av') || {}, msgs = [];
    cortesCfg().forEach(function (cfg) {
      if (cfg.on === false || cfg.aviso === false || !(cfg.monto > 0)) return;
      var r = C.presupuestoCorte(d, cfg, hoy), k = cfg.cuenta + '@' + r.periodo.ini.toISOString().slice(0, 10), niv = r.pct > 1.0001 ? 100 : r.pct >= 0.8 ? 80 : 0;
      if (niv && (ya[k] || 0) < niv) { ya[k] = niv; msgs.push((cfg.nombre || 'Súper') + (niv === 100 ? ': se pasaron por ' + C.dinero(-r.quedan, 'CRC') : ' al ' + Math.round(r.pct * 100) + '% · quedan ' + C.dinero(r.quedan, 'CRC') + ' para ' + r.periodo.faltan + ' día' + (r.periodo.faltan === 1 ? '' : 's'))); }
    });
    guardar('mf-corte-av', JSON.stringify(ya));
    if (msgs.length) setTimeout(function () { toast('🛒 ' + msgs.join(' · '), 5000); }, 3200);
  }
  function avisosPresupuesto() {
    avisosCortes();
    if (!D || avCfg().tipos.presupuesto === false) return;
    var p = presuCalc(); if (!p.hayLimites) return;
    var ya = leerJSONSeguro('mf-presu-av') || {}, clave = p.periodo.ini.toISOString().slice(0, 10), msgs = [];
    if (ya.p !== clave) ya = { p: clave };
    p.cats.forEach(function (c) {
      var niv = c.pct > 1.0001 ? 100 : c.pct >= 0.8 ? 80 : 0;
      if (niv && (ya[c.cat] || 0) < niv) { ya[c.cat] = niv; msgs.push(niv === 100 ? c.cat + ': te pasaste por ' + C.dinero(-c.quedan, 'CRC') : c.cat + ' al ' + Math.round(c.pct * 100) + '%'); }
    });
    guardar('mf-presu-av', JSON.stringify(ya));
    if (msgs.length) setTimeout(function () { toast('📊 Presupuesto · ' + msgs.join(' · '), 5000); }, 1500);
  }
  // ------------------------------------------------------------ v2.13.0 · TODO DESDE LA APP (#58)
  // ---- 58a · categorías
  var CATQ = { q: '' };
  function usoCategoria(c) { var n = 0; D.movimientos.forEach(function (m) { if (m.categoria === c) n++; }); return n; }
  function formCategorias() {
    var lim = (presu().limites || {}), q = C.normNom(CATQ.q || '');
    var l = (D.categorias || []).filter(function (c) { return !q || C.normNom(c).indexOf(q) >= 0; });
    abrir('<h2>🏷 Categorías</h2><div class="suave">Las que usás para tus gastos e ingresos. Tocá una para renombrarla o quitarla.</div>' +
      '<label class="campo"><input id="cat-q" placeholder="🔍 Buscar categoría" value="' + esc(CATQ.q || '') + '" oninput="App.catBuscar(this.value)"></label>' +
      '<div class="caja sinpad" id="cat-lista">' + (l.length ? l.map(function (c) {
        var n = usoCategoria(c);
        return '<button class="pr-mov" onclick="App.formCategoria(\'' + q2(c) + '\')"><span><b>' + icoCat(c) + ' ' + esc(c) + '</b><span class="suave chico">' + n + ' movimiento' + (n === 1 ? '' : 's') + (lim[c] ? ' · 📊 límite ' + C.dinero(lim[c], 'CRC') : '') + '</span></span><span class="flecha" style="color:var(--acento)">›</span></button>';
      }).join('') : '<div class="suave chico" style="padding:12px 14px">No hay con ese nombre.</div>') + '</div>' +
      '<div class="dos" style="margin-top:10px;align-items:end"><label class="campo compacto"><span>Nueva categoría</span><input id="cat-nueva" placeholder="Ej. Mascotas"></label><button class="btn" onclick="App.categoriaNueva(this)">＋ Agregar</button></div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
    var i = $('cat-q'); if (i && CATQ.q) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  }
  function q2(t) { return q(t); }
  var tCatQ = null;
  function catBuscar(v) { CATQ.q = v; clearTimeout(tCatQ); tCatQ = setTimeout(formCategorias, 250); }
  function categoriaNueva(btn) {
    var n = val('cat-nueva').trim(); if (!n) return toast('Escribí el nombre.');
    if ((D.categorias || []).some(function (c) { return C.normNom(c) === C.normNom(n); })) return toast('"' + n + '" ya existe.');
    var l = (D.categorias || []).concat([n]);
    srv('guardarCategorias', [l], function () { D.categorias = l; CATQ.q = ''; formCategorias(); toast('🏷 "' + n + '" agregada'); }, btn);
  }
  function formCategoria(c) {
    var n = usoCategoria(c), nr = (D.reglas || []).filter(function (r) { return r.categoria === c; }).length, lim = (presu().limites || {})[c];
    abrir('<div class="suave chico">Categoría</div><h2>' + icoCat(c) + ' ' + esc(c) + '</h2>' +
      '<label class="campo"><span>Nombre</span><input id="cat-nom" value="' + esc(c) + '"></label>' +
      (n || nr || lim ? '<label class="check"><input type="checkbox" id="cat-mover" checked> Pasar también ' + [n ? 'los ' + n + ' movimiento' + (n === 1 ? '' : 's') : '', nr ? nr + ' regla' + (nr === 1 ? '' : 's') : '', lim ? 'el límite del presupuesto' : ''].filter(String).join(', ') + ' al nombre nuevo</label>' : '') +
      '<div class="acciones"><button class="btn" onclick="App.categoriaRenombrar(\'' + q(c) + '\',this)">Guardar</button><button class="btn sec" onclick="App.formCategorias()">Cancelar</button></div>' +
      '<div class="acciones" style="margin-top:0"><button class="btn sec" style="color:var(--rojo)" onclick="App.categoriaQuitar(\'' + q(c) + '\')">🗑 Quitar</button></div>' +
      (n ? '<div class="suave chico">Si la quitás, sus ' + n + ' movimiento' + (n === 1 ? '' : 's') + ' viejo' + (n === 1 ? '' : 's') + ' se quedan con ese nombre; solo deja de salir en las listas.</div>' : ''));
  }
  function categoriaRenombrar(viejo, btn) {
    var nuevo = val('cat-nom').trim(), mover = $('cat-mover') ? $('cat-mover').checked : false;
    if (!nuevo) return toast('Escribí el nombre.');
    if (nuevo === viejo) return formCategorias();
    if ((D.categorias || []).some(function (c) { return c !== viejo && C.normNom(c) === C.normNom(nuevo); }) && !confirm('"' + nuevo + '" ya existe. ¿Juntar las dos?')) return;
    srv('renombrarCategoria', [viejo, nuevo, mover], function (r) {
      D.categorias = (D.categorias || []).map(function (c) { return c === viejo ? nuevo : c; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
      if (mover) {
        D.movimientos.forEach(function (m) { if (m.categoria === viejo) m.categoria = nuevo; });
        (D.reglas || []).forEach(function (x) { if (x.categoria === viejo) x.categoria = nuevo; });
        var l = Object.assign({}, presu().limites || {}); if (l[viejo]) { l[nuevo] = (l[nuevo] || 0) + l[viejo]; delete l[viejo]; guardarPresu({ limites: l }, 'Límite de ' + nuevo); }
        var f = Object.assign({}, familia()), cf = false; Object.keys(f).forEach(function (k) { if (f[k].presu === viejo) { f[k] = Object.assign({}, f[k], { presu: nuevo }); cf = true; } }); if (cf) guardarPrefs({ familia: f }, 'Familia: ' + nuevo);
      }
      guardarCache(JSON.stringify(D)); formCategorias(); pintar();
      toast('🏷 "' + viejo + '" → "' + nuevo + '"' + (mover && r ? ' · ' + (r.movimientos || 0) + ' movimiento' + (r.movimientos === 1 ? '' : 's') + (r.reglas ? ' y ' + r.reglas + ' regla' + (r.reglas === 1 ? '' : 's') : '') : ''), 4000);
    }, btn);
  }
  function categoriaQuitar(c) {
    if (!confirm('¿Quitar la categoría "' + c + '"?')) return;
    var l = (D.categorias || []).filter(function (x) { return x !== c; });
    srv('guardarCategorias', [l], function () { D.categorias = l; guardarCache(JSON.stringify(D)); formCategorias(); pintar(); toast('Quitada'); });
  }
  // ---- 58b · reglas automáticas
  var RGL = { q: '', filtro: '' };
  function usoRegla(r) { var p = String(r.patron || '').toUpperCase(), n = 0; if (!p) return 0; D.movimientos.forEach(function (m) { if (String(m.comercio || '').toUpperCase().indexOf(p) >= 0) n++; }); return n; }
  function formReglas(filtro) {
    if (filtro !== undefined) RGL.filtro = filtro;
    var todas = (D.reglas || []).map(function (r) { return Object.assign({ uso: usoRegla(r) }, r); });
    var con = todas.filter(function (r) { return r.sobre; }).length, sin = todas.filter(function (r) { return !r.uso; }).length, q = String(RGL.q || '').toUpperCase();
    var l = todas.filter(function (r) { return (!RGL.filtro || (RGL.filtro === 'sobre' ? r.sobre : !r.uso)) && (!q || r.patron.toUpperCase().indexOf(q) >= 0 || C.normNom(r.categoria).indexOf(C.normNom(q)) >= 0); })
      .sort(function (a, b) { return b.uso - a.uso || a.patron.localeCompare(b.patron); });
    abrir('<h2>🪄 Reglas automáticas</h2><div class="suave">Lo que la app aprendió cuando tocaste "Recordar": si el comercio contiene ese texto, le pone esa categoría (y sobre).</div>' +
      '<label class="campo"><input id="rg-q" placeholder="🔍 Buscar comercio o categoría" value="' + esc(RGL.q || '') + '" oninput="App.reglaBuscar(this.value)"></label>' +
      '<div class="chips">' + chipRev('Todas · ' + todas.length, 'App.formReglas(\'\')', !RGL.filtro) + chipRev('Con sobre · ' + con, 'App.formReglas(\'sobre\')', RGL.filtro === 'sobre') + chipRev('Sin usar · ' + sin, 'App.formReglas(\'sin\')', RGL.filtro === 'sin') + '</div>' +
      '<div class="caja sinpad" style="margin-top:8px">' + (l.length ? l.slice(0, 200).map(function (r) {
        return '<button class="pr-mov" onclick="App.formRegla(' + r.fila + ')"><span><b>' + esc(r.patron) + '</b><span class="chico">→ ' + (r.categoria ? icoCat(r.categoria) + ' ' + esc(r.categoria) : '<span class="suave">sin categoría</span>') + (r.sobre ? ' <span class="suave">· ✉ ' + esc(nombreSobreBonito(r.sobre)) + '</span>' : '') + '</span><span class="suave chico">' + (r.uso ? 'usada ' + r.uso + ' ve' + (r.uso === 1 ? 'z' : 'ces') : 'sin usar en tus movimientos') + '</span></span><span class="flecha" style="color:var(--acento)">›</span></button>';
      }).join('') : '<div class="suave chico" style="padding:12px 14px">' + (todas.length ? 'No hay con ese filtro.' : 'Todavía no hay reglas. Se crean cuando tocás "Recordar" al ponerle categoría o sobre a un movimiento.') + '</div>') + '</div>' +
      '<div class="acciones"><button class="btn" onclick="App.formRegla(0)">＋ Nueva regla</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
    var i = $('rg-q'); if (i && RGL.q) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  }
  function nombreSobreBonito(n) { return nomSobre(n); }
  var tRgQ = null;
  function reglaBuscar(v) { RGL.q = v; clearTimeout(tRgQ); tRgQ = setTimeout(function () { formReglas(); }, 250); }
  function formRegla(fila) {
    var r = fila ? (D.reglas || []).filter(function (x) { return x.fila === fila; })[0] : { patron: '', categoria: '', sobre: '' };
    if (!r) return formReglas();
    var sob = D.sobres.map(function (s) { return s.nombre; });
    abrir('<h2>🪄 ' + (fila ? 'Regla: ' + esc(r.patron) : 'Nueva regla') + '</h2>' +
      '<label class="campo"><span>Cuando el comercio diga</span><input id="rg-p" value="' + esc(r.patron) + '" placeholder="Ej. UBER" style="text-transform:uppercase"></label>' +
      '<label class="campo"><span>Categoría</span><select id="rg-c"><option value="">— ninguna —</option>' + (D.categorias || []).map(function (c) { return '<option' + (c === r.categoria ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label class="campo"><span>Sobre</span><select id="rg-s"><option value="">— ninguno —</option>' + sob.map(function (c) { return '<option value="' + esc(c) + '"' + (c === r.sobre ? ' selected' : '') + '>' + esc(nombreSobreBonito(c)) + '</option>'; }).join('') + '</select></label>' +
      (fila ? '<div class="suave chico">Usada ' + usoRegla(r) + ' veces en tus movimientos. Cambiarla afecta los correos que lleguen de ahora en adelante.</div>' : '') +
      '<div class="acciones"><button class="btn" onclick="App.guardarRegla(' + (fila || 0) + ',this)">Guardar</button><button class="btn sec" onclick="App.formReglas()">Cancelar</button></div>' +
      (fila ? '<div class="acciones" style="margin-top:0"><button class="btn sec" style="color:var(--rojo)" onclick="App.borrarRegla(' + fila + ',this)">🗑 Borrar regla</button></div>' : ''));
  }
  function guardarRegla(fila, btn) {
    var n = { patron: val('rg-p').trim().toUpperCase(), categoria: val('rg-c'), sobre: val('rg-s') };
    if (!n.patron) return toast('Escribí el texto del comercio.');
    if (!n.categoria && !n.sobre) return toast('Elegí una categoría o un sobre.');
    var r = fila ? (D.reglas || []).filter(function (x) { return x.fila === fila; })[0] : null;
    var hecho1 = function () { toast('🪄 Regla guardada: ' + n.patron); cargar(); formReglas(); };
    if (r) srv('editarRegla', [fila, n, r.patron], function () { Object.assign(r, n); hecho1(); }, btn);
    else srv('guardarRegla', [n.patron, n.categoria, n.sobre], function () { D.reglas = (D.reglas || []).concat([Object.assign({ fila: -1 }, n)]); hecho1(); }, btn);
  }
  function borrarRegla(fila, btn) {
    var r = (D.reglas || []).filter(function (x) { return x.fila === fila; })[0]; if (!r) return;
    if (!confirm('¿Borrar la regla "' + r.patron + '"? Los movimientos que ya tienen categoría no cambian.')) return;
    srv('eliminarRegla', [fila, r.patron], function () {
      D.reglas = (D.reglas || []).filter(function (x) { return x.fila !== fila; }).map(function (x) { if (x.fila > fila) x.fila--; return x; });
      toast('Regla borrada'); formReglas();
    }, btn);
  }
  // ---- 58c / #54 · editar o quitar una compra tasa cero
  function formEditarTC(fila) {
    var t = tcPorFila(fila); if (!t) return;
    var tjs = D.cuentas.filter(function (c) { return c.tipo === 'Tarjeta de crédito' && (c.activa || c.nombre === t.tarjeta); });
    var nCu = D.movimientos.filter(function (m) { return m.tipo === 'Cuota tasa cero' && String(m.autorizacion || '').indexOf('TC-' + t.fila + '-') === 0; }).length, nAb = (t.abonos || []).length;
    abrir('<div class="suave chico">Tasa cero</div><h2>✏️ ' + esc(t.descripcion) + '</h2>' +
      '<label class="campo"><span>Descripción</span><input id="et-desc" value="' + esc(t.descripcion) + '"></label>' +
      '<div class="dos"><label class="campo"><span>Monto total (' + (t.moneda === 'USD' ? '$' : '₡') + ')</span><input id="et-monto" inputmode="decimal" data-dinero value="' + formatoNumero(t.monto) + '"></label><label class="campo"><span>Meses</span><input id="et-meses" inputmode="numeric" value="' + t.meses + '"></label></div>' +
      '<label class="campo"><span>Tarjeta</span><select id="et-tj" onchange="App.etAviso()">' + tjs.map(function (c) { return '<option value="' + esc(c.nombre) + '"' + (c.nombre === t.tarjeta ? ' selected' : '') + '>' + esc(etiquetaCuenta(c.nombre)) + '</option>'; }).join('') + '</select></label>' +
      '<div id="et-aviso" class="chico" style="color:var(--naranja);display:none" data-antes="' + esc(t.tarjeta) + '" data-n="' + nAb + '|' + nCu + '"></div>' +
      '<label class="campo"><span>Primera cuota (fecha de pago de la tarjeta)</span><input id="et-primera" type="date" value="' + (t.primeraCuota ? localInput(t.primeraCuota).slice(0, 10) : '') + '"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarEditarTC(' + fila + ',this)">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>' +
      '<div class="caja" style="margin-top:12px;gap:6px"><b style="color:var(--rojo)">🗑 Quitar de tasa cero</b><span class="suave chico">La compra vuelve a ser un gasto normal de la tarjeta. ' + (nAb ? 'Se borran sus ' + nAb + ' abono' + (nAb === 1 ? '' : 's') + '. ' : '') + (nCu ? 'Se borran las ' + nCu + ' cuota' + (nCu === 1 ? '' : 's') + ' ya cargada' + (nCu === 1 ? '' : 's') + '.' : '') + '</span><button class="btn sec" style="color:var(--rojo)" onclick="App.quitarTC(' + fila + ',this)">Quitar de tasa cero</button></div>');
  }
  function etAviso() {
    var a = $('et-aviso'); if (!a) return; var antes = a.getAttribute('data-antes'), n = a.getAttribute('data-n').split('|'), now = val('et-tj');
    if (now === antes) { a.style.display = 'none'; return; }
    a.style.display = 'block'; a.textContent = 'Antes: ' + etiquetaCuenta(antes) + ' · se mueven la compra' + (+n[0] ? ', ' + n[0] + ' abono' + (+n[0] === 1 ? '' : 's') : '') + (+n[1] ? ' y ' + n[1] + ' cuota' + (+n[1] === 1 ? '' : 's') + ' ya cargada' + (+n[1] === 1 ? '' : 's') : '') + ' a la tarjeta nueva.';
  }
  function guardarEditarTC(fila, btn) {
    var t = tcPorFila(fila); if (!t) return;
    var d = { descripcion: val('et-desc').trim(), monto: C.leerNumero(val('et-monto')), meses: parseInt(val('et-meses'), 10), tarjeta: val('et-tj'), primeraCuota: val('et-primera') ? new Date(val('et-primera') + 'T12:00:00').toISOString() : '' };
    if (!d.descripcion) return toast('Escribí la descripción.');
    if (!(d.monto > 0)) return toast('Revisá el monto.');
    if (!(d.meses >= 1 && d.meses <= 72)) return toast('Revisá los meses (1 a 72).');
    if (esperarGoogle(fila)) return;
    var r = movsDeTC(fila, t, t); r = { cuotas: r.cuotas.length, abonos: (t.abonos || []).length };   // v2.23.0 (#78 D): al instante
    var antes = { descripcion: t.descripcion, tarjeta: t.tarjeta };
    encolar('editarTasaCero', [fila, d, antes], 'Editar tasa cero: ' + d.descripcion);
    t = antes;
    (function () {
      cerrar(); toast('✏️ Guardado' + (r && d.tarjeta !== t.tarjeta ? ' · pasó a ' + etiquetaCuenta(d.tarjeta) + (r.cuotas ? ' con ' + r.cuotas + ' cuota' + (r.cuotas === 1 ? '' : 's') : '') + (r.abonos ? ' y ' + r.abonos + ' abono' + (r.abonos === 1 ? '' : 's') : '') : ''), 4000);
      if (D) pintar();
    })();
  }
  function quitarTC(fila, btn) {
    var t = tcPorFila(fila); if (!t) return;
    if (!confirm('¿Quitar "' + t.descripcion + '" de tasa cero? Vuelve a ser un gasto normal de ' + t.tarjeta + '.')) return;
    if (esperarGoogle(fila)) return;
    encolar('quitarTasaCero', [fila, { descripcion: t.descripcion, tarjeta: t.tarjeta }], 'Quitar tasa cero: ' + t.descripcion);   // v2.23.0 (#78 D)
    cerrar(); toast('Quitada de tasa cero'); ir('tasacero');
  }
  // ---- v2.11.0 · activar / desactivar tarjetas y cuentas desde Ajustes (#52)
  var CL = { filtro: '' };
  function resumenActivas() { var a = D.cuentas.filter(function (c) { return c.activa; }).length, n = D.cuentas.length - a; return a + ' activa' + (a === 1 ? '' : 's') + (n ? ' · ' + n + ' desactivada' + (n === 1 ? '' : 's') : '') + ' · activalas con un toque'; }
  function plasticoInact(c) { return '<span class="vj-pl" style="background:' + colorBanco(c.banco) + ';filter:grayscale(1);opacity:.5">' + esc(c.ultimos4 || '') + '</span>'; }
  function icoCuenta(c) {
    if (c.tipo === 'Tarjeta de crédito') return '<span class="vj-pl" style="background:' + colorBanco(c.banco) + (c.activa ? '' : ';filter:grayscale(1);opacity:.5') + '">' + esc(c.ultimos4 || '') + '</span>';
    return '<span style="width:30px;text-align:center;font-size:19px;flex-shrink:0' + (c.activa ? '' : ';opacity:.5') + '">' + (c.tipo === 'Préstamo' ? '🏠' : c.tipo === 'Inversión' ? '📈' : '🏦') + '</span>';
  }
  function subCuenta(c) {
    if (!c.activa) return esc((c.ultimos4 ? '••' + c.ultimos4 + ' · ' : '') + 'desactivada');
    if (c.tipo === 'Tarjeta de crédito') { var dt = C.deudaTarjeta(D, c), d = dosMon({ CRC: Math.max(0, dt.CRC), USD: Math.max(0, dt.USD) }); return esc(c.ultimos4 ? '••' + c.ultimos4 + ' · ' : '') + (dt.CRC > 0.004 || dt.USD > 0.004 ? 'debés ' + d : 'sin deuda'); }
    return esc((c.nombre === cuentaPrincipal() ? 'principal · ' : '') + c.tipo);
  }
  function formCuentasLista(filtro) {
    if (filtro !== undefined) CL.filtro = filtro;
    var todas = D.cuentas.slice(), act = todas.filter(function (c) { return c.activa; }).length;
    var vis = todas.filter(function (c) { return !CL.filtro || (CL.filtro === 'on' ? c.activa : !c.activa); });
    var grupos = [['TARJETAS DE CRÉDITO', function (c) { return c.tipo === 'Tarjeta de crédito'; }], ['CUENTAS', function (c) { return c.tipo !== 'Tarjeta de crédito' && c.tipo !== 'Préstamo' && c.tipo !== 'Inversión'; }], ['PRÉSTAMOS E INVERSIONES', function (c) { return c.tipo === 'Préstamo' || c.tipo === 'Inversión'; }]];
    var fila = function (c) {
      return '<div class="cl-fila' + (c.activa ? '' : ' off') + '">' + icoCuenta(c) + '<button class="cl-nom" onclick="App.formCuenta(' + c.fila + ')"><b>' + esc(c.nombre) + '</b><span class="suave chico">' + subCuenta(c) + '</span></button>' +
        interruptor('cl-' + c.fila, c.activa, 'App.ctaActiva(' + c.fila + ',this.checked)', (c.activa ? 'Desactivar ' : 'Activar ') + c.nombre) + '</div>';
    };
    abrir('<h2>💳 Mis tarjetas y cuentas</h2><div class="suave">Las desactivadas no salen en Tarjetas ni en la deuda total ni en los avisos de pago. Sus compras se siguen anotando. Nada se borra.</div>' +
      '<div class="chips" style="margin-top:10px">' + chipRev('Todas · ' + todas.length, 'App.formCuentasLista(\'\')', !CL.filtro) + chipRev('Activas · ' + act, 'App.formCuentasLista(\'on\')', CL.filtro === 'on') + chipRev('Desactivadas · ' + (todas.length - act), 'App.formCuentasLista(\'off\')', CL.filtro === 'off') + '</div>' +
      grupos.map(function (g) { var l = vis.filter(g[1]); return l.length ? '<div class="caja sinpad" style="margin-top:10px"><div class="suave chico fuerte" style="padding:10px 14px 2px">' + g[0] + '</div>' + l.map(fila).join('') + '</div>' : ''; }).join('') +
      (vis.length ? '' : '<div class="caja vacio" style="margin-top:10px">' + (CL.filtro === 'off' ? 'Todas están activas.' : 'No hay.') + '</div>') +
      '<button class="punteado" style="margin-top:10px" onclick="App.formCuenta()">＋ Agregar tarjeta o cuenta</button>' +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function ctaActiva(fila, on, seguro) {
    var c = D.cuentas.filter(function (x) { return x.fila === fila; })[0]; if (!c) return;
    if (!on && !seguro && c.tipo === 'Tarjeta de crédito') {
      var dt = C.deudaTarjeta(D, c);
      if (dt.CRC > 0.004 || dt.USD > 0.004) {
        var x = C.porPagarTarjeta(DP(), c, hoy), prox = c.diaPago ? C.proximaFecha(c.diaPago, hoy) : null;
        return abrir('<h2>¿Desactivar ' + esc(c.nombre) + '?</h2><div>Todavía debés <b>' + dosMon({ CRC: Math.max(0, dt.CRC), USD: Math.max(0, dt.USD) }) + '</b>' + (prox ? ' (pago el ' + fechaCorta(prox.toISOString()).replace(/ \d{4}$/, '') + ')' : '') + '. Si la desactivás:</div>' +
          '<div class="suave" style="line-height:1.7;margin-top:8px">• No sale en Tarjetas ni en la deuda total<br>• No te avisa la fecha de pago<br>• Sus compras se siguen anotando (te pregunta si activarla)<br>• Nada se borra: la activás cuando quieras</div>' +
          '<div class="acciones"><button class="btn" onclick="App.ctaActiva(' + fila + ',false,true)">Desactivar igual</button><button class="btn sec" onclick="App.formCuentasLista()">Dejarla activa</button></div>');
      }
    }
    var o = { fila: c.fila, nombre: c.nombre, tipo: c.tipo, banco: c.banco || '', ultimos4: c.ultimos4 || '', moneda: c.moneda || 'CRC', limiteCRC: c.limiteCRC === undefined ? null : c.limiteCRC, limiteUSD: c.limiteUSD === undefined ? null : c.limiteUSD,
      diaCorte: c.diaCorte || null, diaPago: c.diaPago || null, saldoCRC: c.saldoCRC === undefined ? null : c.saldoCRC, saldoUSD: c.saldoUSD === undefined ? null : c.saldoUSD, notas: c.notas || '', saldoCambio: false, activa: !!on };
    var antes = c.activa; c.activa = !!on;
    if (pantalla === 'tarjetas' || pantalla === 'ajustes' || pantalla === 'revisar') pintar();
    if (document.querySelector('.cl-fila') || seguro) formCuentasLista();
    srv('guardarCuenta', [o], function () { toast(on ? '✅ ' + c.nombre + ' activada · ya sale en Tarjetas' : c.nombre + ' desactivada', 3000); },
      null, function () { c.activa = antes; pintar(); if (document.querySelector('.cl-fila')) formCuentasLista(); });
  }
  // ---- v2.11.0 · ¿cobro repetido? (#49): misma cuenta, monto y moneda, comercio parecido, hasta 2 h, autorizaciones distintas
  var REP_HORAS = 2;
  function comercioParecido(a, b) {
    var x = C.normNom(a || '').replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/), y = C.normNom(b || '').replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/);
    if (!x[0] || !y[0]) return true;
    return x[0] === y[0] || x.join('').indexOf(y.join('').slice(0, 6)) >= 0 || y.join('').indexOf(x.join('').slice(0, 6)) >= 0;
  }
  function cobrosRepetidos() {
    if (!D) return [];
    var lim = hoy.getTime() - DIAS_REV * 86400000, out = [], usados = {};
    var c = D.movimientos.filter(function (m) { return m.fila > 0 && m.fecha && new Date(m.fecha).getTime() >= lim && (m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero') && m.origen !== 'Manual' && m.cuenta && !/^IVA-/.test(m.autorizacion || ''); })
      .sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); });
    for (var i = 0; i < c.length; i++) {
      var a = c[i]; if (usados[a.fila]) continue;
      for (var j = i + 1; j < c.length; j++) {
        var b = c[j];
        if (new Date(b.fecha) - new Date(a.fecha) > REP_HORAS * 3600000) break;
        if (usados[b.fila] || b.cuenta !== a.cuenta || b.moneda !== a.moneda || Math.abs(b.monto - a.monto) > 0.004) continue;
        if (a.autorizacion && b.autorizacion && a.autorizacion === b.autorizacion) continue;
        if (!comercioParecido(a.comercio, b.comercio) || revTiene('rep', hk(claveMov(a) + '~' + claveMov(b)))) continue;
        usados[a.fila] = usados[b.fila] = 1; out.push({ a: a, b: b }); break;
      }
    }
    return out;
  }
  function htmlRepetido(a, b, enRevisar) {
    var min = Math.round((new Date(b.fecha) - new Date(a.fecha)) / 60000);
    var caja1 = function (m, t, rojo) { return '<div class="rep-c' + (rojo ? ' rojo' : '') + '"><span class="rep-t">' + t + '</span><b class="rep-h">' + hora(m.fecha) + '</b><span class="rep-n">' + esc(nombreBonito(m.comercio) || 'Compra') + '</span><span class="suave chico">' + esc((m.origen || 'Correo') + (m.autorizacion ? ' · aut. ' + String(m.autorizacion).slice(-8) : '')) + '</span><b>−' + din(m.monto, m.moneda) + '</b></div>'; };
    var botones = '<button class="btn" onclick="App.repBorrar(' + a.fila + ')">🗑 Borrar el 1ro (fue un intento rechazado)</button><button class="btn sec" onclick="App.repNo(' + a.fila + ',' + b.fila + ')">Son dos compras distintas</button>';
    if (!enRevisar) return '<div class="caja borde-acento" style="gap:6px"><div style="font-size:14px"><b>⚠️ ¿Cobro repetido?</b> ' + esc(nombreBonito(a.comercio)) + ' <b>' + din(a.monto, a.moneda) + '</b> aparece 2 veces (' + hora(a.fecha) + ' y ' + hora(b.fecha) + ') en la ' + plasticoMini(a.cuenta) + esc(cortoFuente(a.cuenta)) + '.</div>' +
      '<div class="chips">' + chipRev('🗑 Borrar el 1ro', 'App.repBorrar(' + a.fila + ')', true) + chipRev('Son distintas', 'App.repNo(' + a.fila + ',' + b.fila + ')') + '</div></div>';
    return '<div class="caja rev-it borde-acento"><b style="font-size:15.5px">⚠️ ¿Cobro repetido?</b><div class="rev-q">Llegaron <b>dos compras iguales</b> con la ' + plasticoMini(a.cuenta) + '<b>' + esc(etiquetaCuenta(a.cuenta)) + '</b>, con <b>' + (min < 1 ? 'menos de 1 minuto' : min + ' minuto' + (min === 1 ? '' : 's')) + '</b> de diferencia.</div>' +
      '<div class="rep-par">' + caja1(a, '1er cobro', true) + caja1(b, '2do cobro') + '</div><div class="rep-bot">' + botones + '</div><div class="suave chico">Antes de tocar, mirá la app del banco: si ves un solo cargo, borrá el 1ro.</div></div>';
  }
  function repBorrar(fa) { var m = movPorFila(fa); if (!m) return; borrarMovSilencioso(m, '🗑 Listo: quedó un solo cobro'); }
  function repNo(fa, fb) { var A = movPorFila(fa), B = movPorFila(fb); if (A && B) revMarcar('rep', [hk(claveMov(A) + '~' + claveMov(B))]); pintar(); toast('Listo: son dos compras distintas'); }
  // compras que llegan a una tarjeta desactivada → "¿Activarla?"
  function tarjetaInactiva(m) { var c = m && m.cuenta ? cuentaPorNombre(m.cuenta) : null; return !!(c && !c.activa && c.tipo === 'Tarjeta de crédito'); }
  function rvInactiva(fila, activar) {
    var m = movPorFila(fila); if (!m) return;
    var c = cuentaPorNombre(m.cuenta);
    if (activar && c) return ctaActiva(c.fila, true);
    revMarcar('inact', [kMov(m)]);
    pintar(); toast('Anotada en ' + m.cuenta + ' (sigue desactivada)');
  }
  // ---- v2.9.0 · tarjetas que no son mías
  function ajenas() { return PREFS().ajenas || {}; }
  function rvAjena(fila, que) {
    var m = movPorFila(fila); if (!m) return;
    var u4 = C.tarjetaDesconocida(D, m);
    if (que === 'si') {
      var tipos = D.tiposCuenta || [], deb = tipos.filter(function (t) { return /d[eé]bito/i.test(t); })[0] || tipos.filter(function (t) { return /ahorro/i.test(t); })[0] || tipos[0] || 'Cuenta';
      return formCuenta(0, { nombre: 'Tarjeta ••' + u4, tipo: deb, ultimos4: u4, moneda: m.moneda === 'USD' ? 'USD' : 'CRC' }, fila);
    }
    borrarMovSilencioso(m, que === 'no' ? '🚫 Listo: la tarjeta ••' + u4 + ' queda ignorada y se borró la compra' : 'Compra borrada', function () {
      if (que !== 'no' || !u4) return;
      var o = Object.assign({}, ajenas()); o[u4] = { nombre: (o[u4] && o[u4].nombre) || '', desde: new Date().toISOString().slice(0, 10) };
      guardarPrefs({ ajenas: o }, 'Tarjeta ••' + u4 + ' no es mía');
    });
  }
  /** Borra un movimiento sin el formulario (al instante, v2.20.0); `despues` corre enseguida y lo suyo va a la cola detrás del borrado */
  function borrarMovSilencioso(m, msg, despues) {
    if (m.fila < 0) { enviarCola(true); return toast('Se está guardando en Google; probá en unos segundos.'); }
    borrarYa(m, msg);   // v2.20.0 (#77): al instante, sin esperar a Google
    if (despues) despues();   // lo que sigue va a la cola detrás del borrado (con los números de fila ya corridos)
  }
  var AJF = { filtro: '' };
  function formAjenas(filtro) {
    if (filtro !== undefined) AJF.filtro = filtro;
    var o = ajenas(), ks = Object.keys(o), cont = (AJ && AJ.ajenasSaltadas) || {}, off = ks.filter(function (k) { return o[k].off; }).length;
    var vis = ks.filter(function (k) { return !AJF.filtro || (AJF.filtro === 'on' ? !o[k].off : !!o[k].off); });
    var tot = 0; ks.forEach(function (k) { tot += cont[k] || 0; });
    abrir('<h2>🚫 Tarjetas que no son mías</h2><div class="suave">Los correos de estas tarjetas te llegan a vos (por ejemplo, la tarjeta de un hijo), pero la app no los anota.</div>' +
      (ks.length ? '<div class="chips" style="margin-top:10px">' + chipRev('Todas · ' + ks.length, 'App.formAjenas(\'\')', !AJF.filtro) + chipRev('Ignoradas · ' + (ks.length - off), 'App.formAjenas(\'on\')', AJF.filtro === 'on') + chipRev('Sin ignorar · ' + off, 'App.formAjenas(\'off\')', AJF.filtro === 'off') + '</div>' +
        (vis.length ? '<div class="caja sinpad" style="margin-top:10px">' + vis.map(function (k) {
          var x = o[k] || {}, n = cont[k] || 0;
          return '<div class="cl-fila' + (x.off ? ' off' : '') + '"><span class="mini-plastico" style="background:var(--linea);color:var(--texto);flex-shrink:0">' + esc(k) + '</span>' +
            '<button class="cl-nom" onclick="App.formAjenaEditar(\'' + q(k) + '\')"><b>' + esc((x.nombre ? x.nombre + ' · ' : '') + '••' + k) + '</b><span class="suave chico">' + (x.off ? 'sin ignorar · la app vuelve a preguntar' : 'ignorada · ' + n + ' aviso' + (n === 1 ? '' : 's') + ' saltado' + (n === 1 ? '' : 's')) + '</span></button>' +
            interruptor('aj-sw-' + k, !x.off, 'App.ajenaIgnorar(\'' + q(k) + '\',this.checked)', (x.off ? 'Ignorar ' : 'Dejar de ignorar ') + k) + '</div>';
        }).join('') + '</div>' : '<div class="caja vacio" style="margin-top:10px">No hay en este filtro.</div>') +
        (tot ? '<div class="caja suave chico" style="margin-top:10px">Avisos saltados en total: <b style="color:var(--texto)">' + tot + '</b></div>' : '')
        : '<div class="caja vacio" style="margin-top:10px">Ninguna todavía. Cuando llegue una compra de una tarjeta que no conocés, Para revisar te pregunta.</div>') +
      '<div class="dos" style="margin-top:10px;align-items:end"><label class="campo compacto"><span>Últimos 4</span><input id="aj-u4" inputmode="numeric" maxlength="4" placeholder="1234"></label><label class="campo compacto"><span>Nombre (opcional)</span><input id="aj-nom" placeholder="Ej. Hija"></label></div>' +
      '<div class="suave chico" style="margin-top:8px"><b>Encendido:</b> sus compras no se anotan. <b>Apagado:</b> la próxima compra vuelve a Para revisar con "¿Es tuya?". Tocá el nombre para cambiarlo o quitarla.</div>' +
      '<div class="acciones"><button class="btn" onclick="App.ajenaAgregar()">＋ Agregar tarjeta</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function ajenaIgnorar(k, on) {
    var o = Object.assign({}, ajenas()); if (!o[k]) return;
    o[k] = Object.assign({}, o[k]); if (on) delete o[k].off; else o[k].off = true;
    guardarPrefs({ ajenas: o }, on ? 'Ignorar ••' + k : 'Dejar de ignorar ••' + k); formAjenas(); pintar();
    toast(on ? '🚫 ••' + k + ' ignorada' : '••' + k + ': la próxima compra te va a preguntar "¿Es tuya?"', 3500);
  }
  function formAjenaEditar(k) {
    var x = ajenas()[k] || {};
    abrir('<h2>🚫 Tarjeta ••' + esc(k) + '</h2><label class="campo"><span>Nombre</span><input id="ae-nom" value="' + esc(x.nombre || '') + '" placeholder="Ej. Hija"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarAjenaEditar(\'' + q(k) + '\')">Guardar</button><button class="btn sec" onclick="App.formAjenas()">Cancelar</button></div>' +
      '<div class="acciones" style="margin-top:0"><button class="btn sec" style="color:var(--rojo)" onclick="App.ajenaQuitar(\'' + q(k) + '\')">🗑 Quitar de la lista</button></div>');
  }
  function guardarAjenaEditar(k) { var o = Object.assign({}, ajenas()); o[k] = Object.assign({}, o[k] || {}, { nombre: val('ae-nom').trim() }); guardarPrefs({ ajenas: o }, 'Nombre de la tarjeta ••' + k); formAjenas(); pintar(); }
  function ajenaAgregar() {
    var u4 = val('aj-u4').trim(); if (!/^\d{4}$/.test(u4)) return toast('Poné los últimos 4 números de la tarjeta.');
    if (D.cuentas.some(function (c) { return String(c.ultimos4 || '') === u4; })) return toast('••' + u4 + ' ya está en tus Cuentas.');
    var o = Object.assign({}, ajenas()); o[u4] = { nombre: val('aj-nom').trim(), desde: new Date().toISOString().slice(0, 10) };
    guardarPrefs({ ajenas: o }, 'Tarjeta ••' + u4 + ' no es mía'); formAjenas(); pintar();
  }
  function ajenaNombre(el) { var o = Object.assign({}, ajenas()), k = el.getAttribute('data-u4'); o[k] = Object.assign({}, o[k] || {}, { nombre: el.value.trim() }); guardarPrefs({ ajenas: o }, 'Nombre de la tarjeta ••' + k); }
  // ---- v2.10.6 · tarjetas de la familia (solo cuentan en viajes)
  function familia() { return PREFS().familia || {}; }
  function personasFamilia() { var o = familia(), v = []; Object.keys(o).forEach(function (k) { var p = (o[k].persona || 'Familia').trim(); if (v.indexOf(p) < 0) v.push(p); }); return v; }
  function bancoDeNombre(n) { var t = String(n || '').toLowerCase(); return /bac|credomatic/.test(t) ? 'BAC' : /davi/.test(t) ? 'Davibank' : /bcr/.test(t) ? 'BCR' : /promerica/.test(t) ? 'Promerica' : /\bbn\b|nacional/.test(t) ? 'BN' : n || ''; }
  function infoFamilia(k) { var u4 = C.familia4({ cuenta: k }), x = familia()[u4] || {}; return { u4: u4, persona: (x.persona || 'Familia').trim(), nombre: x.nombre || 'Tarjeta', banco: bancoDeNombre(x.nombre) }; }
  function plasticoTexto(k) { if (C.esFamilia({ cuenta: k })) { var fx = infoFamilia(k); return fx.nombre + ' ••' + fx.u4; } return etiquetaCuenta(k); }
  function movsFamilia(u4) { return D.movimientos.filter(function (m) { return C.familia4(m) === u4; }).length; }
  /** "¿De quién es la ••1234?" (desde Para revisar o desde Ajustes) */
  function formFamiliaTarjeta(u4, fila) {
    var m = fila ? movPorFila(fila) : null, x = familia()[u4] || {};
    var banco = m && /^BAC-/.test(m.autorizacion || '') ? 'BAC Credomatic' : m && /davibank/i.test(m.nota || '') ? 'Davibank' : '';
    var pers = personasFamilia();
    abrir('<h2>👪 ¿De quién es la ••' + esc(u4) + '?</h2><div class="suave">Sus compras van a contar <b>solo en los viajes</b>, separadas por persona y tarjeta. No tocan tus cuentas, deudas, sobres ni reportes.</div>' +
      '<label class="campo"><span>Nombre de la persona</span><input id="fm-per" list="fm-pers" value="' + esc(x.persona || pers[0] || '') + '" placeholder="Ej. Ana"><datalist id="fm-pers">' + pers.map(function (p) { return '<option value="' + esc(p) + '">'; }).join('') + '</datalist></label>' +
      '<label class="campo"><span>Nombre de la tarjeta</span><input id="fm-nom" value="' + esc(x.nombre || banco) + '" placeholder="Ej. Visa BAC, Mastercard Davibank"></label>' +
      '<label class="campo"><span>📊 En el presupuesto, sus compras (fuera de los viajes) suman en…</span><select id="fm-presu"><option value=""' + (!x.presu ? ' selected' : '') + '>No cuentan en el presupuesto</option><option value="*"' + (x.presu === '*' ? ' selected' : '') + '>Según la categoría de cada compra</option>' +
        catsPresupuesto().map(function (c) { return '<option value="' + esc(c) + '"' + (x.presu === c ? ' selected' : '') + '>Todo en ' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<div class="suave chico">Ej. si con esa tarjeta hacen el súper, elegí "Todo en Supermercado". En un viaje cuentan solo en el viaje.</div>' +
      '<div class="acciones"><button class="btn" id="fm-ok" onclick="App.guardarFamiliaTarjeta(\'' + q(u4) + '\',' + (fila || 0) + ')">Guardar</button><button class="btn sec" onclick="App.' + (fila ? 'cerrar' : 'formFamilia') + '()">Cancelar</button></div>' +
      (familia()[u4] && !fila ? '<div class="acciones" style="margin-top:0"><button class="btn sec" style="color:var(--rojo)" onclick="App.familiaQuitar(\'' + q(u4) + '\')">🗑 Quitar de la familia</button></div>' : ''));
  }
  function guardarFamiliaTarjeta(u4, fila) {
    var per = val('fm-per').trim(), nom = val('fm-nom').trim();
    if (!per) return toast('Escribí de quién es la tarjeta.');
    if (!/^\d{4}$/.test(u4)) return toast('Poné los últimos 4 números.');
    if (D.cuentas.some(function (c) { return String(c.ultimos4 || '') === u4; })) return toast('••' + u4 + ' ya está en tus Cuentas.');
    var o = Object.assign({}, familia()), nuevo = !o[u4]; o[u4] = { persona: per, nombre: nom || 'Tarjeta', desde: (o[u4] && o[u4].desde) || new Date().toISOString().slice(0, 10), pausada: !!(o[u4] && o[u4].pausada), presu: $('fm-presu') ? val('fm-presu') : ((o[u4] && o[u4].presu) || '') };
    var parcial = { familia: o }; if (ajenas()[u4]) { var aj = Object.assign({}, ajenas()); delete aj[u4]; parcial.ajenas = aj; }
    guardarPrefs(parcial, 'Tarjeta ••' + u4 + ' de ' + per);
    // las compras que ya llegaron de esa tarjeta pasan a "Familia ••1234"
    var pasadas = D.movimientos.filter(function (m) { return m.fila > 0 && C.tarjetaDesconocida(D, m) === u4; });
    pasadas.forEach(function (m) {
      var nota = String(m.nota || '').replace(/\.?\s*Tarjeta\s*(?:••|\*+)?\s*\d{4} no est[aá] en Cuentas/i, '').replace(/^\.\s*/, '');
      nota = (nota ? nota + '. ' : '') + 'Tarjeta de la familia (solo viajes)';
      encolar('guardarMovimiento', [{ fila: m.fila, control: ctlMov(m), fecha: m.fecha, monto: m.monto, moneda: m.moneda, tipo: m.tipo, comercio: m.comercio, lugar: m.lugar, cuenta: 'Familia ••' + u4,
        categoria: m.categoria, sobre: '', nota: nota, origen: m.origen, autorizacion: m.autorizacion, recordarRegla: false }], 'Compra de ' + per + ': ' + (m.comercio || ''));
    });
    if (pasadas.length) marcarVistos(pasadas);
    if (fila) hecho('👪 Listo: ••' + u4 + ' es de ' + per + (pasadas.length ? ' · ' + pasadas.length + ' compra' + (pasadas.length === 1 ? '' : 's') + ' pasada' + (pasadas.length === 1 ? '' : 's') : '') + '. Solo cuenta en viajes.');
    else { formFamilia(); pintar(); toast(nuevo ? '👪 Tarjeta agregada' : 'Guardado'); }
  }
  var FAM = { filtro: '' };
  function formFamilia(filtro) {
    if (filtro !== undefined) FAM.filtro = filtro;
    var o = familia(), pers = personasFamilia(), todas = Object.keys(o), pau = todas.filter(function (k) { return o[k].pausada; }).length, cont = (AJ && AJ.ajenasSaltadas) || {};
    var vis = function (k) { return !FAM.filtro || (FAM.filtro === 'on' ? !o[k].pausada : !!o[k].pausada); };
    abrir('<h2>👪 Tarjetas de la familia</h2><div class="suave">Cuentan en los viajes (y en el presupuesto si así lo elegís). No suman a tus cuentas, deudas ni sobres.</div>' +
      (todas.length ? '<div class="chips" style="margin-top:10px">' + chipRev('Todas · ' + todas.length, 'App.formFamilia(\'\')', !FAM.filtro) + chipRev('Activas · ' + (todas.length - pau), 'App.formFamilia(\'on\')', FAM.filtro === 'on') + chipRev('Pausadas · ' + pau, 'App.formFamilia(\'off\')', FAM.filtro === 'off') + '</div>' : '') +
      (pers.length ? pers.map(function (p) {
        var ks = todas.filter(function (k) { return (o[k].persona || 'Familia').trim() === p && vis(k); });
        if (!ks.length) return '';
        return '<div class="caja sinpad" style="margin-top:10px"><div class="suave chico fuerte" style="padding:10px 14px 0">👩 ' + esc(p.toUpperCase()) + '</div>' + ks.map(function (k) {
          var x = o[k], n = movsFamilia(k), sal = cont['f' + k] || 0;
          var sub = x.pausada ? 'pausada · sus compras no se anotan' + (sal ? ' · ' + sal + ' saltada' + (sal === 1 ? '' : 's') : '') : n + ' compra' + (n === 1 ? '' : 's') + ' · ' + (x.presu ? '📊 ' + (x.presu === '*' ? 'presupuesto por categoría' : x.presu) : 'solo viajes');
          return '<div class="cl-fila' + (x.pausada ? ' off' : '') + '"><span class="vj-pl" style="background:' + colorBanco(bancoDeNombre(x.nombre)) + ';flex-shrink:0' + (x.pausada ? ';filter:grayscale(1);opacity:.5' : '') + '">' + esc(k) + '</span>' +
            '<button class="cl-nom" onclick="App.formFamiliaTarjeta(\'' + q(k) + '\')"><b>' + esc(x.nombre || 'Tarjeta') + ' ••' + esc(k) + '</b><span class="suave chico">' + esc(sub) + '</span></button>' +
            interruptor('fm-sw-' + k, !x.pausada, 'App.familiaActiva(\'' + q(k) + '\',this.checked)', (x.pausada ? 'Activar ' : 'Pausar ') + (x.nombre || 'tarjeta') + ' ' + k) + '</div>';
        }).join('') + '</div>';
      }).join('') + (todas.filter(vis).length ? '' : '<div class="caja vacio" style="margin-top:10px">' + (FAM.filtro === 'off' ? 'Ninguna pausada.' : 'Ninguna activa.') + '</div>') : '<div class="caja vacio" style="margin-top:10px">Ninguna todavía. Cuando llegue una compra de una tarjeta que no conocés, Para revisar te pregunta; o agregala acá.</div>') +
      '<div class="dos" style="margin-top:10px;align-items:end"><label class="campo compacto"><span>Últimos 4</span><input id="fm-u4" inputmode="numeric" maxlength="4" placeholder="1234"></label><button class="btn" onclick="App.familiaAgregar()">＋ Agregar tarjeta</button></div>' +
      '<div class="suave chico" style="margin-top:8px"><b>Activa:</b> sus compras se anotan. <b>Pausada:</b> si llega un aviso de esa tarjeta, la app lo salta sin preguntar; lo ya anotado se queda. Tocá el nombre para editarla o quitarla.</div>' +
      '<div class="caja" style="margin-top:10px;background:var(--fondo);gap:4px"><b style="font-size:14px">📧 Cómo llegan sus compras</b><span class="suave chico">Ella reenvía a tu Gmail los avisos de compra de sus bancos (con un filtro de Gmail). La app los lee igual que los tuyos. Si un viaje no debe incluirlas, desmarcalo en Editar viaje.</span></div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  /** v2.13.0 (#57): activar / pausar una tarjeta de la familia */
  function familiaActiva(k, on, seguro) {
    var o = Object.assign({}, familia()), x = o[k]; if (!x) return;
    var n = movsFamilia(k);
    if (!on && !seguro && n) return abrir('<h2>¿Pausar ' + esc(x.nombre || 'la tarjeta') + ' ••' + esc(k) + '?</h2><div>Ya tiene <b>' + n + ' compra' + (n === 1 ? '' : 's') + '</b> anotada' + (n === 1 ? '' : 's') + ': se quedan. Las nuevas no se anotan hasta que la actives.</div>' +
      '<div class="acciones"><button class="btn" onclick="App.familiaActiva(\'' + q(k) + '\',false,true)">Pausar</button><button class="btn sec" onclick="App.formFamilia()">Dejarla activa</button></div>');
    o[k] = Object.assign({}, x, { pausada: !on });
    guardarPrefs({ familia: o }, (on ? 'Tarjeta ••' + k + ' activa' : 'Tarjeta ••' + k + ' pausada'));
    formFamilia(); pintar(); toast(on ? '✅ ••' + k + ' activa: sus compras se anotan' : '⏸ ••' + k + ' pausada');
  }
  function familiaAgregar() { var u4 = val('fm-u4').trim(); if (!/^\d{4}$/.test(u4)) return toast('Poné los últimos 4 números de la tarjeta.'); formFamiliaTarjeta(u4, 0); }
  function familiaQuitar(k) {
    var o = Object.assign({}, familia()); delete o[k];
    guardarPrefs({ familia: o }, 'Tarjeta ••' + k + ' ya no es de la familia'); formFamilia(); pintar();
    toast('Quitada. Las compras que ya estaban siguen contando solo en viajes.', 4000);
  }
  function ajenaQuitar(k) { var o = Object.assign({}, ajenas()); delete o[k]; guardarPrefs({ ajenas: o }, 'Tarjeta ••' + k + ' vuelve a anotarse'); formAjenas(); pintar(); }

  function formPago() {
    var e = D.prestamo.estimado;
    var r = function (n) { return n === null || n === undefined ? '' : (Math.round(n * 100) / 100).toFixed(2).replace('.', ','); };
    abrir('<h2>Registrar pago del préstamo</h2><div class="suave">Normalmente se registra solo con el correo del banco. Usá esto solo si no llegó.</div>' +
      '<label class="campo"><span>Fecha de pago</span><input id="p-fecha" type="date" value="' + localInput() + '"></label>' +
      '<label class="campo"><span>N° de comprobante</span><input id="p-comp" inputmode="numeric"></label>' +
      '<label class="campo"><span>Abono a principal</span><input id="p-prin" data-dinero inputmode="decimal" value="' + r(e.principal) + '"></label>' +
      '<label class="campo"><span>Intereses</span><input id="p-int" data-dinero inputmode="decimal" value="' + r(e.intereses) + '"></label>' +
      '<label class="campo"><span>Pólizas</span><input id="p-pol" data-dinero inputmode="decimal" value="' + r(e.polizas) + '"></label>' +
      '<div class="suave chico" style="margin-top:8px">Los montos vienen del estimado: cambialos por los reales del comprobante.</div>' +
      '<div class="acciones"><button class="btn" id="p-ok" onclick="App.guardarPago()">Registrar pago</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarPago() {
    var p = { fecha: desdeInput(val('p-fecha')), comprobante: val('p-comp').trim(), principal: C.leerNumero(val('p-prin')), intereses: C.leerNumero(val('p-int')), polizas: C.leerNumero(val('p-pol')) || 0 };
    if (!p.fecha || !p.principal || !p.intereses) return toast('Revisá la fecha, el principal y los intereses.');
    if (p.comprobante && (D.prestamo.pagos || []).some(function (x) { return String(x.comprobante) === p.comprobante; })) return toast('Ese comprobante ya estaba registrado');
    encolar('registrarPagoPrestamo', [p], 'Pago del préstamo');   // v2.23.0 (#78 D)
    hecho('✅ Pago registrado');
  }

  // ---- v2.25.0 (#85): un pago del historial del préstamo, completo y con decimales
  function verPagoPr(i) {
    var P = D.prestamo, l = (P && P.pagos) || [], x = l[i]; if (!x) return;
    var ant = i > 0 ? l[i - 1] : null, n2 = function (v) { return din(v || 0, 'CRC', true); };
    var antes = ant && typeof ant.saldo === 'number' ? ant.saldo : (typeof x.saldo === 'number' ? Math.round((x.saldo + (x.principal || 0)) * 100) / 100 : null);
    var tot = x.total || ((x.principal || 0) + (x.intereses || 0) + (x.polizas || 0)), d = new Date(x.fecha);
    var fila = function (a, b, extra) { return '<div class="fila" style="padding:7px 0;border-bottom:1px solid var(--linea)"><span class="suave">' + a + '</span><span style="text-align:right">' + b + (extra ? '<span class="suave chico" style="display:block">' + extra + '</span>' : '') + '</span></div>'; };
    var pc = function (v) { return tot ? Math.round(v / tot * 1000) / 10 : 0; };
    var dif = function (a, b, buenoSiBaja) {
      if (!ant || typeof a !== 'number' || typeof b !== 'number') return '';
      var df = Math.round((a - b) * 100) / 100; if (Math.abs(df) < 0.005) return 'igual que el pago anterior';
      var bueno = buenoSiBaja ? df < 0 : df > 0;
      return '<span class="' + (bueno ? 'verde' : 'naranja') + '">' + (df > 0 ? '↑ ' : '↓ ') + txt(Math.abs(df), 'CRC', true) + '</span> vs. el anterior';
    };
    var cap = pc(x.principal || 0), int = pc(x.intereses || 0), pol = Math.max(0, Math.round((100 - cap - int) * 10) / 10);
    var h = '<div class="suave chico">Préstamo · pago ' + (i + 1) + ' de ' + l.length + '</div>' +
      '<div class="fila" style="align-items:center"><button class="btn-icono" aria-label="Pago anterior" onclick="App.verPagoPr(' + (i - 1) + ')"' + (i > 0 ? '' : ' disabled') + '>' + ico('atras') + '</button>' +
      '<h2 style="margin:0;text-align:center;flex:1">' + d.getDate() + ' ' + MESES_C[d.getMonth()] + ' ' + d.getFullYear() + '</h2>' +
      '<button class="btn-icono" aria-label="Pago siguiente" onclick="App.verPagoPr(' + (i + 1) + ')"' + (i < l.length - 1 ? '' : ' disabled') + '>' + ico('adelante') + '</button></div>' +
      '<div style="text-align:center;margin:6px 0 2px"><span class="suave chico">Total pagado</span><div style="font-size:28px;font-weight:800">' + n2(tot) + '</div>' + (ant ? '<span class="chico">' + dif(tot, ant.total, true) + '</span>' : '') + '</div>' +
      '<div class="barra-pr" title="Capital / intereses / pólizas"><i style="width:' + cap + '%;background:#3DD68C"></i><i style="width:' + int + '%;background:#F08A4B"></i><i style="width:' + pol + '%;background:#8A93A0"></i></div>' +
      '<div class="suave chico" style="text-align:center"><b style="color:#3DD68C">■</b> Capital ' + String(cap).replace('.', ',') + '% · <b style="color:#F08A4B">■</b> Intereses ' + String(int).replace('.', ',') + '% · <b style="color:#8A93A0">■</b> Pólizas ' + String(pol).replace('.', ',') + '%</div>' +
      '<div class="caja" style="gap:0;margin-top:10px">' +
      fila('Abono a capital', '<b>' + n2(x.principal) + '</b>', dif(x.principal, ant && ant.principal, false)) +
      fila('Intereses', '<b>' + n2(x.intereses) + '</b>', dif(x.intereses, ant && ant.intereses, true)) +
      (typeof x.polVida === 'number' || typeof x.polBCR === 'number'
        ? (x.polVida ? fila('Pólizas', n2(x.polVida)) : '') + (x.polBCR ? fila('Pólizas BCR', n2(x.polBCR)) : '') + fila('Pólizas en total', n2(x.polizas))
        : fila('Pólizas', n2(x.polizas))) +
      (x.ajuste ? fila('Ajuste', n2(x.ajuste)) : '') +
      fila('Saldo antes', antes === null ? '—' : n2(antes)) + fila('Saldo después', typeof x.saldo === 'number' ? '<b>' + n2(x.saldo) + '</b>' : '—') + '</div>' +
      '<div class="caja" style="gap:0;margin-top:8px">' +
      (x.cuota ? fila('Cuota #', String(x.cuota) + (P.plazo ? ' de ' + P.plazo : '')) : '') +
      fila('Fecha y hora', fechaCorta(x.fecha) + (hora(x.fecha) ? ' ' + hora(x.fecha) : '')) +
      (x.comprobante ? fila('Comprobante', esc(x.comprobante)) : '') +
      (x.vence ? fila('Vencía', fechaCorta(x.vence)) : '') +
      (typeof x.anticipo === 'number' ? fila('Días de anticipo', String(Math.round(x.anticipo * 100) / 100).replace('.', ',')) : '') +
      (typeof x.tbp === 'number' ? fila('TBP', C.pct(x.tbp)) : '') + (typeof x.tasa === 'number' ? fila('Tasa del préstamo', C.pct(x.tasa)) : '') + '</div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.copiarPagoPr(' + i + ')">📋 Copiar</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>';
    abrir(h);
  }
  function copiarPagoPr(i) {
    var x = ((D.prestamo || {}).pagos || [])[i]; if (!x) return;
    var t = ['Pago del préstamo · ' + fechaCorta(x.fecha), 'Total: ' + txt(x.total, 'CRC', true), 'Capital: ' + txt(x.principal, 'CRC', true), 'Intereses: ' + txt(x.intereses, 'CRC', true),
      'Pólizas: ' + txt(x.polizas, 'CRC', true), 'Saldo: ' + (typeof x.saldo === 'number' ? txt(x.saldo, 'CRC', true) : '—'), x.comprobante ? 'Comprobante: ' + x.comprobante : ''].filter(String).join('\n');
    try { navigator.clipboard.writeText(t).then(function () { toast('📋 Copiado'); }, function () { toast('No se pudo copiar.'); }); } catch (e) { toast('No se pudo copiar.'); }
  }

  function formTBP() {
    var f = new Date(hoy.getFullYear(), hoy.getMonth(), 7);
    abrir('<h2>Anotar la TBP</h2><div class="suave">La TBP del día 7 se usa en la cuota que vence el 7 del mes siguiente.</div>' +
      '<label class="campo"><span>Fecha (día 7)</span><input id="b-fecha" type="date" value="' + localInput(f.toISOString()) + '"></label>' +
      '<label class="campo"><span>TBP (%)</span><input id="b-tbp" inputmode="decimal" placeholder="3,56"></label>' +
      '<div class="acciones"><button class="btn" id="b-ok" onclick="App.guardarTBP()">Guardar</button>' +
      '<button class="btn sec" id="b-bccr" onclick="App.traerTBP()">⬇ Traer del Banco Central</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>' +
      '<div class="suave chico">Del 7 al 12 de cada mes el servidor la trae solo (con tu token del BCCR).</div>');
  }
  /** v2.24.0 (#81): la TBP del día 7 desde el API del BCCR */
  function traerTBP() {
    var f = desdeInput(val('b-fecha')) || new Date().toISOString();
    srv('traerTBP', [f], function (r) { listo('✅ TBP del ' + fechaCorta(r.fecha) + ': ' + C.pct(r.tbp) + ' · tasa ' + C.pct(r.tbp + 0.03)); }, $('b-bccr'));
  }
  function guardarTBP() {
    var t = C.leerNumero(val('b-tbp')), f = desdeInput(val('b-fecha'));
    if (!t || !f) return toast('Revisá la fecha y la TBP.');
    if (t > 1) t = t / 100;     // "3,56" → 0.0356
    srv('registrarTBP', [f, t], function () { listo('✅ TBP guardada: tasa ' + C.pct(t + 0.03)); }, $('b-ok'));
  }

  function revisarCorreos(boton) {
    toast('Revisando el correo…', 10000);
    srv('revisarCorreosAhora', [], function (msg) { toast(msg, 5000); cargar(); }, boton);
  }

  // ------------------------------------------------------------ EL + (v2.0): teclado rápido, frecuentes, pegar del banco y más acciones
  var rap = null;
  function frecuentes(tipo) {
    var limite = new Date(hoy.getTime() - 180 * 86400000), grupos = {}, orden = [];
    var porMov = sinServidorSobres() ? {} : SB().porMov;
    D.movimientos.slice().sort(function (x, y) { return new Date(y.fecha) - new Date(x.fecha); }).forEach(function (m) {
      if (m.tipo !== tipo || !m.comercio || m.fila < 0 || new Date(m.fecha) < limite) return;
      var k = nombreBonito(m.comercio).toLowerCase().trim();
      if (!grupos[k]) {
        var sob = m.sobre || ((porMov[m.fila] || []).filter(function (x) { return x.sobre; })[0] || {}).sobre || '';
        grupos[k] = { nombre: nombreBonito(m.comercio), comercio: m.comercio, categoria: m.categoria || '', sobre: sob, cuenta: m.cuenta || '', moneda: m.moneda || 'CRC', monto: m.monto, n: 0 };
        orden.push(k);
      }
      grupos[k].n++;
    });
    var sal = tipo === 'Ingreso' ? salCfg() : null;
    if (sal && sal.monto) { var ks = orden.filter(function (k) { return /^salario/.test(k); })[0]; if (ks) grupos[ks].n += 999; else { grupos.__sal = { nombre: '💰 Salario', comercio: 'Salario', categoria: '', sobre: '', cuenta: sal.cuenta || '', moneda: sal.moneda || 'CRC', monto: sal.monto, n: 999 }; orden.unshift('__sal'); } }
    return orden.map(function (k) { return grupos[k]; }).sort(function (x, y) { return y.n - x.n; }).slice(0, 8);
  }
  /** v2.16 (#65): nombre corto para las sugerencias: sin PENDING, .COM, país, INC… (ej. "IVA · UBR* PENDING.UBER.COM SAN FRANCISCO Estados Unidos de" → "IVA · Uber San Francisco") */
  function nombreSug(n) {
    var s = String(n || '').replace(/\bPENDING\b\.?/gi, ' ').replace(/\.?\b(COM|NET)\b/gi, ' ').replace(/[*_]/g, ' ')
      .replace(/\b(Estados Unidos( de( Am[eé]rica)?)?|United States|Costa Rica|USA|CRI|INC|LLC|LTDA|S\.A)\b\.?/gi, ' ')
      .replace(/\bWWW\b\.?/gi, ' ').replace(/\bUBR\b/gi, 'UBER').replace(/\s+de\s*$/i, '');
    var vistos = {}, out = [];
    s.split(/[\s.]+/).forEach(function (w) {
      if (!w) return; var k = w.toLowerCase(); if (vistos[k] && w !== '·') return; vistos[k] = 1;
      out.push(w.length >= 3 && !/^(IVA|BCR|BAC|BNCR|KFC|ICE|INS|CCSS|SINPE)$/.test(w) && w === w.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(w) ? w.charAt(0) + w.slice(1).toLowerCase() : w);
    });
    var r = out.join(' ').trim();
    return r.length > 28 ? r.slice(0, 27).trim() + '…' : (r || String(n || ''));
  }
  /** v2.17 (#67): tarjetas de la familia activas como cuentas para anotar a mano ("Familia ••1234") */
  /** v2.17.1 (#68): lo que pasa con un movimiento sin cuenta, dicho claro (se toma de la cuenta principal) */
  function sinCuentaTexto() { var p = ORIG().principal; return p ? 'Sin cuenta · sale de ' + p : 'Sin cuenta'; }
  // ---- v2.19.1 (#68): aviso si un gasto deja una cuenta de ahorros en negativo
  /** Opción "💵 Efectivo" (no sale de ninguna cuenta), salvo que ya exista una cuenta con ese nombre */
  function opcionEfectivo(sel) {
    if (D.cuentas.some(function (c) { return C.normNom(c.nombre) === 'efectivo'; })) return '';
    return '<option value="Efectivo"' + (sel === 'Efectivo' ? ' selected' : '') + '>💵 Efectivo · no sale de ninguna cuenta</option>';
  }
  /** Cómo queda la cuenta de ahorros con este gasto (en la principal, el DISPONIBLE como en la app del banco) */
  function quedaMov(m) {
    try {
      return C.quedaEnCuenta(D, ORIG(), m, function (c, mon) {
        if (mon !== 'CRC' || ORIG().principal !== c.nombre || sinServidorSobres() || c.moneda === 'USD') return null;
        var sb = C.saldosSobres(D, hoy, hoy); return sb.total.CRC + (sb.reservadoTotal || 0);
      });
    } catch (e) { return null; }
  }
  /** Línea en vivo debajo de la cuenta: "Sale de … · te queda ₡X" (roja si baja de cero) */
  function lineaQueda(m) {
    var q = quedaMov(m); if (!q) return '';
    var que = q.disponible ? 'disponible' : 'saldo', nom = '<b>' + esc(q.cuenta) + '</b>';
    if (!(m.monto > 0)) return '<div class="queda suave">🏦 ' + nom + ' · ' + que + ' ' + din(q.antes, q.moneda) + '</div>';
    if (q.negativo) return '<div class="queda neg">⚠ ' + nom + ' queda en ' + din(q.despues, q.moneda) + ' <span class="suave">(' + que + ' hoy ' + din(q.antes, q.moneda) + ')</span></div>';
    return '<div class="queda">🏦 Sale de ' + nom + ' · te queda ' + din(q.despues, q.moneda) + '</div>';
  }
  /** Pregunta antes de guardar (dentro del mismo formulario, para no perder lo escrito) */
  function preguntaNegativo(q, donde) {
    var cont = $(donde === 'rap' ? 'rp-queda' : 'f-queda'); if (!cont) return false;
    cont.innerHTML = '<div class="neg-preg"><div>⚠ Con este gasto <b>' + esc(q.cuenta) + '</b> queda en <b class="rojo">' + din(q.despues, q.moneda) + '</b>.</div>' +
      '<div class="suave chico">' + (q.disponible ? 'Disponible' : 'Saldo') + ' en la app hoy: ' + din(q.antes, q.moneda) + '. Si el banco tiene más, puede que falte anotar algo que entró.</div>' +
      '<div class="neg-bts"><button class="btn sec" onclick="App.negCambiar(\'' + donde + '\')">Cambiar cuenta</button>' +
      '<button class="btn sec" onclick="App.negEfectivo(\'' + donde + '\')">💵 Fue en efectivo</button>' +
      '<button class="btn" onclick="App.negIgual(\'' + donde + '\')">Guardar igual</button></div></div>';
    try { cont.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { }
    return true;
  }
  function negCambiar(donde) {
    if (donde === 'rap') { var eq = $('rp-queda'); if (eq) eq.innerHTML = lineaQueda(movRapido()); }
    else { var fq = $('f-queda'); if (fq) fq.innerHTML = lineaQueda(movForm()); }
    var s = $(donde === 'rap' ? 'rp-cuenta' : 'f-cuenta'); if (!s) return;
    try { (s._btn || s).scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { }
    if (s._btn) abrirElegir(s); else { try { s.focus(); if (s.showPicker) s.showPicker(); } catch (e) { } }
  }
  function negEfectivo(donde) {
    if (donde === 'rap') { rap.cuenta = 'Efectivo'; rapGuardar(true); }
    else { var s = $('f-cuenta'); if (s) s.value = 'Efectivo'; guardarMov(Number((($('f-guardar') || {}).dataset || {}).fila) || 0, true); }
  }
  function negIgual(donde) { if (donde === 'rap') rapGuardar(true); else guardarMov(Number((($('f-guardar') || {}).dataset || {}).fila) || 0, true); }
  function movRapido() { return { tipo: rap.tipo, monto: montoRapido(), moneda: rap.moneda, cuenta: rap.cuenta, fecha: new Date().toISOString() }; }
  function movForm() {
    var fila = Number((($('f-guardar') || {}).dataset || {}).fila) || 0;
    return { tipo: val('f-tipo'), monto: C.leerNumero(val('f-monto')) || 0, moneda: val('f-moneda') || 'CRC', cuenta: val('f-cuenta'), fecha: desdeInput(val('f-fecha'), true) || new Date().toISOString(), fila: fila || null };
  }
  function pintarQuedaForm() { var fq = $('f-queda'); if (fq) fq.innerHTML = lineaQueda(movForm()); }
  function cuentasFamilia() { var o = familia(); return Object.keys(o).filter(function (k) { return !o[k].pausada; }).map(function (k) { return 'Familia ••' + k; }); }
  function cuentaValida(n) { return !!n && (!!cuentaPorNombre(n) || cuentasFamilia().indexOf(n) >= 0); }
  function etiquetaFamilia(k) { var x = infoFamilia(k); return '👪 ' + x.persona + ' · ' + x.nombre + ' ••' + x.u4; }
  function formRapido(tipo, cuentaFija) {
    var ultCuenta = cuentaFija || guardado('mf-rap-cuenta', '');
    if (ultCuenta && !cuentaValida(ultCuenta)) ultCuenta = '';
    rap = { tipo: tipo || 'Gasto', monto: '', moneda: ultCuenta && cuentaPorNombre(ultCuenta) ? (cuentaPorNombre(ultCuenta).moneda || 'CRC') : 'CRC', cuenta: ultCuenta, comercio: '', categoria: '', sobre: '', frec: -1 };
    pintarRapido();
  }
  function montoRapido() { return C.leerNumero(rap.monto.replace(',', '.').replace(/^\./, '0.')) || 0; }
  function textoMontoRapido() {
    var s = rap.monto || '0', p = s.split(','), ent = Number(p[0] || 0).toLocaleString('es-CR').replace(/\s| /g, '.').replace(/,/g, '.');
    return (rap.moneda === 'USD' ? '$' : '₡') + ent + (p.length > 1 ? ',' + p[1] : '');
  }
  function pintarRapido() {
    var fr = frecuentes(rap.tipo);
    var cuentas = D.cuentas.filter(function (c) { return c.activa; }).map(function (c) { return c.nombre; });
    var ic = iconoMov({ tipo: rap.tipo, categoria: rap.categoria || (rap.tipo === 'Gasto' ? '' : 'x') });
    var devF = C.esFamilia({ cuenta: rap.cuenta }) && rap.tipo === 'Ingreso';
    if (devF) fr = [];   // v2.18: en una devolución de la tarjeta de la casa no sirven los ingresos frecuentes (salario, SINPE…)
    var resumen = rap.tipo === 'Gasto' && !rap.categoria ? '<span class="naranja">Sin categoría</span>' : esc(devF ? '↩ Devolución' : rap.categoria || rap.tipo);
    resumen = (rap.comercio ? '<b>' + esc(nombreBonito(rap.comercio)) + '</b> · ' : '') + resumen + (rap.sobre ? ' · ✉ ' + esc(rap.sobre) : '') + ' · hoy';
    var fam = C.esFamilia({ cuenta: rap.cuenta }), dev = fam && rap.tipo === 'Ingreso';
    abrir('<div class="rap">' +
      '<div class="chips rap-tipos">' + (fam ? [['Gasto', 'Compra'], ['Ingreso', '↩ Devolución']] : [['Gasto', 'Gasto'], ['Ingreso', 'Ingreso']]).map(function (t) {   // v2.18: con la tarjeta de la familia, "Ingreso" es una devolución / crédito
        return '<button class="chip' + (rap.tipo === t[0] ? ' on' : '') + '" onclick="App.rapTipo(\'' + t[0] + '\')">' + t[1] + '</button>';
      }).join('') + (sinServidorSobres() ? '' : '<button class="chip" onclick="App.formMover()">Mover</button>') + '<button class="chip" onclick="App.formAcciones()">Otros ⋯</button></div>' +
      (rap.servicio ? '<div class="sv-banner">🧾 Pago de <b>' + esc(rap.comercio) + '</b> · se marca pagado al guardar' + (rap.servicio.antes ? '<span class="suave chico"> · mes pasado ' + din(rap.servicio.antes.monto, rap.servicio.antes.moneda || 'CRC') + '</span>' : '') + '</div>' :   // v2.21.0 (#73)
      '<button class="rap-pegar" onclick="App.rapPegar()">📋 <span>Pegar mensaje del banco</span></button>') +
      '<div class="rap-fila"><button class="chip" onclick="App.rapMoneda()" aria-label="Cambiar moneda">₡ ⇄ $</button>' +
      '<select id="rp-cuenta" class="rap-cuenta" onchange="App.rapCuenta(this.value)" aria-label="Tarjeta o cuenta">' + opciones(cuentas, rap.cuenta, sinCuentaTexto()) +
        (rap.tipo === 'Gasto' || fam ? cuentasFamilia().map(function (k) { return '<option value="' + esc(k) + '"' + (k === rap.cuenta ? ' selected' : '') + '>' + esc(etiquetaFamilia(k)) + '</option>'; }).join('') : '') +
        (rap.tipo === 'Gasto' && !fam ? opcionEfectivo(rap.cuenta) : '') + '</select></div>' +
      '<div id="rp-queda">' + lineaQueda(movRapido()) + '</div>' +   // v2.19.1 (#68)
      '<div class="rap-monto-w"><div class="rap-monto" id="rp-monto"' + (dev ? ' style="color:var(--positivo)"' : '') + '>' + textoMontoRapido() + '<i></i></div></div>' +
      (fam ? '<div id="rp-corte">' + textoCorteRapido() + '</div>' : '') +
      (fr.length ? '<div class="chips rap-frec">' + fr.map(function (f, i) {
        return '<button class="chip' + (rap.frec === i ? ' on' : '') + '" onclick="App.rapFrecuente(' + i + ')">' + (f.categoria ? iconoMov({ tipo: rap.tipo, categoria: f.categoria })[0] : '•') + ' ' + esc(nombreSug(f.nombre)) + '</button>';
      }).join('') + '</div>' : devF ? '' : '<div class="suave chico">Cuando registres algunos, aquí te salen los frecuentes para llenarlos de un toque.</div>') +
      '<button class="rap-resumen" onclick="App.rapDetalles()"><span class="ico-cat" style="width:30px;height:30px;font-size:14px;background:color-mix(in srgb, ' + ic[1] + ' 18%, transparent);color:' + ic[1] + '">' + ic[0] + '</span><span class="li-t">' + resumen + '</span><span class="enlace">Cambiar ›</span></button>' +
      '<div class="teclado">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map(function (k) {
        return '<button onclick="App.rapTecla(\'' + k + '\')"' + (k === '⌫' ? ' aria-label="Borrar"' : '') + '>' + k + '</button>';
      }).join('') + '</div>' +
      '<button class="btn" id="rp-ok" style="width:100%;margin-top:10px" onclick="App.rapGuardar()">Guardar</button></div>');
  }
  function rapTecla(k) {
    var s = rap.monto;
    if (k === '⌫') s = s.slice(0, -1);
    else if (k === ',') { if (s.indexOf(',') < 0) s = (s || '0') + ','; }
    else {
      if (s.indexOf(',') >= 0 && s.split(',')[1].length >= 2) return;
      if (s.replace(',', '').length >= 11) return;
      s = s === '0' ? k : s + k;
    }
    rap.monto = s;
    var e = $('rp-monto'); if (e) e.innerHTML = textoMontoRapido() + '<i></i>'; var ec = $('rp-corte'); if (ec) ec.innerHTML = textoCorteRapido();
    var eq = $('rp-queda'); if (eq) eq.innerHTML = lineaQueda(movRapido());   // v2.19.1 (#68)
  }
  function rapTipo(t) { rap.tipo = t; rap.frec = -1; rap.comercio = rap.categoria = rap.sobre = ''; pintarRapido(); }
  /** v2.18: con la tarjeta de la familia, cómo queda el presupuesto por corte con este monto */
  function textoCorteRapido() {
    var co = C.corteDe(DP(), { cuenta: rap.cuenta }); if (!co || co.on === false) return '';
    var r = C.presupuestoCorte(DP(), co, hoy), v = montoRapido() || 0, dev = rap.tipo === 'Ingreso';
    if (!v) return '<div class="suave chico" style="text-align:center">' + (dev ? 'Se resta' : 'Se suma') + ' a ' + esc(co.nombre || 'Súper') + ' · quedan ' + din(r.quedan, 'CRC') + '</div>';
    var q2 = r.quedan + (dev ? v : -v);
    return '<div class="chico" style="margin:4px 0;background:color-mix(in srgb, ' + (dev ? 'var(--positivo)' : 'var(--acento)') + ' 12%, transparent);border-radius:10px;padding:7px 10px">' + (dev ? 'Se resta de lo gastado en ' : 'Entra a ') + '<b>' + esc(co.nombre || 'Súper') + '</b>: quedan <b' + (q2 < 0 ? ' class="rojo"' : '') + '>' + din(q2, 'CRC') + '</b> en vez de ' + din(r.quedan, 'CRC') + '.</div>';
  }
  function rapMoneda() { rap.moneda = rap.moneda === 'USD' ? 'CRC' : 'USD'; pintarRapido(); }
  function rapCuenta(v) { rap.cuenta = v; var c = cuentaPorNombre(v); if (c && !rap.monto) rap.moneda = c.moneda || rap.moneda; if (C.esFamilia({ cuenta: v })) rap.sobre = ''; pintarRapido(); }
  function rapFrecuente(i) {
    var f = frecuentes(rap.tipo)[i]; if (!f) return;
    if (rap.frec === i) { rap.frec = -1; rap.comercio = rap.categoria = rap.sobre = ''; return pintarRapido(); }
    rap.frec = i; rap.comercio = f.comercio; rap.categoria = f.categoria; rap.sobre = f.sobre;
    if (f.cuenta && cuentaValida(f.cuenta)) rap.cuenta = f.cuenta;
    rap.moneda = f.moneda;
    if (!rap.monto) rap.monto = String(Math.round(f.monto * 100) / 100).replace('.', ',');
    pintarRapido();
  }
  function rapDetalles() {
    formMovimiento(0, { tipo: rap.tipo, monto: montoRapido() || null, moneda: rap.moneda, cuenta: rap.cuenta, comercio: rap.comercio, categoria: rap.categoria, sobre: rap.sobre });
  }
  function rapGuardar(seguro) {
    var monto = montoRapido();
    if (!(monto > 0)) return toast('Escribí el monto.');
    if (seguro !== true) { var q = quedaMov(movRapido()); if (q && q.negativo && preguntaNegativo(q, 'rap')) return; }   // v2.19.1 (#68)
    var m = { fila: null, control: null, fecha: new Date().toISOString(), monto: monto, moneda: rap.moneda, tipo: rap.tipo, comercio: rap.comercio || '', lugar: '',
      cuenta: rap.cuenta, categoria: rap.categoria, sobre: C.esFamilia({ cuenta: rap.cuenta }) ? '' : rap.sobre, nota: '', origen: 'Manual', autorizacion: '', recordarRegla: false };
    if (C.esFamilia(m)) m.nota = m.tipo === 'Ingreso' ? 'Devolución / crédito · anotada a mano' : 'Tarjeta de la familia · anotada a mano';
    if (C.esFamilia(m) && m.tipo === 'Ingreso' && !m.comercio) m.comercio = 'Devolución';
    guardar('mf-rap-cuenta', rap.cuenta === 'Efectivo' ? '' : rap.cuenta || '');
    encolar('guardarMovimiento', [m], 'Nuevo: ' + (nombreBonito(m.comercio) || m.categoria || m.tipo) + ' · ' + txt(monto, m.moneda));
    if (rap.servicio) svMarcar(rap.servicio.id, rap.servicio.ciclo, { f: m.fecha, monto: monto, moneda: m.moneda }, rap.comercio);   // v2.21.0 (#73)
    hecho('✅ ' + (m.tipo === 'Ingreso' ? 'Ingreso' : 'Gasto') + ' de ' + txt(monto, m.moneda) + ' guardado');
  }
  /** Lee el SMS o correo del banco que la persona copió y llena el monto, comercio y tarjeta */
  function leerMensajeBanco(t) {
    t = String(t || '').replace(/\s+/g, ' ');
    var r = {}, m;
    if ((m = t.match(/(?:US\$|USD|\$|d[oó]lares)\s*([\d][\d.,]*\d|\d)/i))) { r.moneda = 'USD'; r.monto = C.leerNumero(m[1]); }
    if ((m = t.match(/(?:₡|¢|CRC|colones)\s*([\d][\d.,]*\d|\d)/i)) || (m = t.match(/([\d][\d.,]*\d)\s*(?:CRC|colones)/i))) { r.moneda = 'CRC'; r.monto = C.leerNumero(m[1]); }
    if (!r.monto && (m = t.match(/([\d][\d.,]*\d)\s*(?:USD|d[oó]lares)/i))) { r.moneda = 'USD'; r.monto = C.leerNumero(m[1]); }
    if ((m = t.match(/(?:comercio|establecimiento|lugar)\s*:?\s*([A-Za-z0-9][\w .&*'\/-]{2,40}?)(?=\s+(?:el|con|por|fecha|a las|tarjeta|monto)\b|[.,;\n]|$)/i)) ||
      (m = t.match(/\ben\s+([A-Z0-9][A-Z0-9 .&*'\/-]{2,40}?)(?=\s+(?:el|con|por|fecha|a las|tarjeta|monto)\b|[.,;\n]|$)/))) r.comercio = m[1].trim();
    (t.match(/\b\d{4}\b/g) || []).forEach(function (u) { var c = D.cuentas.filter(function (x) { return x.activa && x.ultimos4 === u; })[0]; if (c) r.cuenta = c.nombre; });
    if (/dep[oó]sito|recibi|recibid|transferencia recibida|acredit/i.test(t)) r.tipo = 'Ingreso';
    return r;
  }
  /** v2.19 (#72): ¿lo copiado es solo un número? ("25055", "25.055", "₡25.055,50") → el número; si no, null */
  function numeroSolo(t) {
    t = String(t || '').trim().replace(/^[₡¢$]\s*/, '').replace(/\s*(CRC|USD|colones)$/i, '');
    if (!/^\d[\d.,\s]*$/.test(t)) return null;
    var n = C.leerNumero(t.replace(/\s/g, ''));
    return n > 0 ? Math.round(n * 100) / 100 : null;
  }
  /** Número → texto del teclado del "+" ("25055,5"), con el mismo tope del teclado */
  function montoTeclado(n) { var s = String(Math.round(n * 100) / 100).replace('.', ','); return s.replace(',', '').length > 11 ? s.slice(0, 11) : s; }
  function rapPegar() {
    if (!navigator.clipboard || !navigator.clipboard.readText) return toast('Este navegador no deja leer lo copiado. Escribí el monto con el teclado.', 4500);
    navigator.clipboard.readText().then(function (t) {
      var solo = numeroSolo(t);   // v2.19 (#72): lo que copia la calculadora ("25055") se pega como monto
      if (solo !== null) { rap.monto = montoTeclado(solo); pintarRapido(); toast('📋 Pegué ' + txt(solo, rap.moneda), 2200); return; }
      var r = leerMensajeBanco(t);
      if (!r.monto) return toast('No encontré un monto en lo que copiaste.', 4000);
      if (r.tipo && r.tipo !== rap.tipo) { rap.tipo = r.tipo; rap.frec = -1; rap.categoria = rap.sobre = ''; }
      rap.monto = String(r.monto).replace('.', ','); rap.moneda = r.moneda || rap.moneda;
      if (r.cuenta) rap.cuenta = r.cuenta;
      if (r.comercio) {
        rap.comercio = r.comercio;
        var fr = frecuentes(rap.tipo), k = nombreBonito(r.comercio).toLowerCase();
        fr.forEach(function (f, i) { if (f.nombre.toLowerCase() === k) { rap.frec = i; rap.categoria = f.categoria; rap.sobre = f.sobre; } });
      }
      pintarRapido();
      toast('Leí ' + txt(r.monto, rap.moneda) + (r.comercio ? ' en ' + nombreBonito(r.comercio) : '') + '. Revisá y guardá.', 4000);
    }, function () { toast('Para pegar, permití que la app lea lo copiado.', 4500); });
  }
  // ------------------------------------------------------------ v2.3: leer fotos de comprobantes y PDF de fondos (dentro del teléfono)
  function elegirArchivo(tipo) {
    var i = document.createElement('input');
    i.type = 'file'; i.accept = tipo === 'pdf' ? 'application/pdf,.pdf' : 'image/*';
    i.onchange = function () { if (i.files && i.files[0]) procesarArchivo(i.files[0]); };
    i.click();
  }
  function procesarArchivo(f) {
    if (!D) return toast('Esperá a que carguen tus datos.');
    if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name || '')) return leerEstadoFondosPdf(f);
    if (/^image\//i.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name || '')) return leerFotoComprobante(f);
    toast('Ese archivo no es una foto ni un PDF.');
  }
  function revisarCompartido() {
    if (!/compartido=1/.test(location.search) || !('caches' in window)) return;
    try { history.replaceState(history.state, '', location.pathname); } catch (e) { /* nada */ }
    caches.open('mf-compartido').then(function (c) {
      return c.match('./__compartido').then(function (r) {
        if (!r) return toast('No llegó ningún archivo.');
        return r.blob().then(function (b) {
          c.delete('./__compartido');
          var nombre = decodeURIComponent(r.headers.get('X-Nombre') || 'archivo');
          procesarArchivo(new File([b], nombre, { type: b.type || r.headers.get('Content-Type') || '' }));
        });
      });
    });
  }
  function cargando(titulo, sub) {
    abrir('<div style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 8px;text-align:center"><div class="spinner"></div><b>' + titulo + '</b><span class="suave chico">' + sub + '</span></div>');
  }
  var compLeido = null;
  function leerFotoComprobante(f) {
    var primera = !guardado('mf-ocr-listo', '');
    cargando('Leyendo el comprobante…', primera ? 'La primera vez descarga el lector (unos 8 MB) y queda guardado. La foto no sale del teléfono.' : 'La foto no sale del teléfono.');
    Lector.leerImagen(f).then(function (texto) {
      guardar('mf-ocr-listo', '1');
      compLeido = Lector.leerComprobante(texto, D.cuentas);
      compLeido.miniatura = URL.createObjectURL(f);
      formComprobante();
    }, function (e) { cerrar(); toast('⚠️ No pude leer la foto: ' + e.message, 6000); });
  }
  function formComprobante() {
    var r = compLeido; if (!r) return;
    var tipos = D.tiposMovimiento && D.tiposMovimiento.length ? D.tiposMovimiento : ['Gasto', 'Ingreso', 'Pago de tarjeta', 'Transferencia'];
    if (tipos.indexOf(r.tipo) < 0) tipos = tipos.concat([r.tipo]);
    var cuentas = D.cuentas.filter(function (c) { return c.activa; }).map(function (c) { return c.nombre; });
    var aut = r.documento ? 'DOC-' + r.documento : '';
    var dup = aut && D.movimientos.some(function (m) { return m.autorizacion === aut; });
    var ok = function (v) { return v ? ' <span class="verde-pos">✓</span>' : ' <span class="naranja">revisá</span>'; };
    abrir('<div style="display:flex;gap:12px;align-items:center"><img src="' + r.miniatura + '" alt="" style="width:58px;height:74px;object-fit:cover;border-radius:8px;border:1px solid var(--borde)">' +
      '<div><div class="verde-pos fuerte chico">📷 Leí el comprobante</div><h2 style="margin:2px 0">' + esc(r.tipo) + '</h2><div class="suave chico">Revisá y guardá. Podés cambiar cualquier dato.</div></div></div>' +
      (dup ? '<div class="aviso-tasa">⚠️ Ese documento (' + esc(r.documento) + ') ya está registrado. Si lo guardás, queda dos veces.</div>' : '') +
      '<label class="campo compacto"><span>Tipo' + ok(r.tipo) + '</span><select id="cp-tipo">' + opciones(tipos, r.tipo) + '</select></label>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:8px"><label class="campo compacto"><span>Monto' + ok(r.monto && !r.montoDudoso) + '</span><input id="cp-monto" data-dinero inputmode="decimal" value="' + (r.monto ? String(r.monto).replace('.', ',') : '') + '"></label>' +
      '<label class="campo compacto"><span>Moneda</span><select id="cp-moneda"><option value="CRC"' + (r.moneda === 'CRC' ? ' selected' : '') + '>₡</option><option value="USD"' + (r.moneda === 'USD' ? ' selected' : '') + '>$</option></select></label></div>' +
      '<label class="campo compacto"><span>' + (r.tipo === 'Pago de tarjeta' ? 'Tarjeta pagada' : 'Cuenta') + ok(r.cuenta) + '</span><select id="cp-cuenta">' + opciones(cuentas, r.cuenta, '— Elegí —') + '</select></label>' +
      '<label class="campo compacto"><span>Fecha y hora' + ok(r.fecha) + '</span><input id="cp-fecha" type="datetime-local" value="' + localInput((r.fecha || new Date()).toISOString(), true) + '"></label>' +
      '<label class="campo compacto"><span>Descripción</span><input id="cp-comercio" value="' + esc(r.comercio) + '"></label>' +
      '<label class="campo compacto"><span>Nota</span><input id="cp-nota" value="' + esc(r.nota) + '"></label>' +
      '<details class="pleg" style="margin-top:10px"><summary><span class="pl-t">Texto que leí de la foto</span><span class="flecha">›</span></summary><div class="pl-c"><pre class="texto-leido">' + esc((r.lineas || []).join('\n')) + '</pre></div></details>' +
      '<div class="acciones"><button class="btn" id="cp-ok" onclick="App.guardarComprobante()">' + (r.tipo === 'Pago de tarjeta' ? 'Registrar pago' : 'Registrar') + '</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarComprobante() {
    var monto = C.leerNumero(val('cp-monto'));
    if (!(monto > 0)) return toast('Revisá el monto.');
    var fecha = desdeInput(val('cp-fecha'), true); if (!fecha) return toast('Revisá la fecha.');
    var m = { fila: null, control: null, fecha: fecha, monto: monto, moneda: val('cp-moneda'), tipo: val('cp-tipo'), comercio: val('cp-comercio').trim(), lugar: '', cuenta: val('cp-cuenta'),
      categoria: '', sobre: '', nota: val('cp-nota').trim(), origen: 'Manual', autorizacion: compLeido && compLeido.documento ? 'DOC-' + compLeido.documento : '', recordarRegla: false };
    if (m.tipo === 'Pago de tarjeta' && !m.cuenta) return toast('Elegí la tarjeta que pagaste.');
    encolar('guardarMovimiento', [m], 'Desde foto: ' + (m.comercio || m.tipo) + ' · ' + txt(monto, m.moneda));
    compLeido = null;
    hecho(m.tipo === 'Pago de tarjeta' ? '✅ Pago registrado. La deuda de la tarjeta baja sola.' : '✅ Registrado desde la foto');
  }
  var estadoLeido = null;
  function leerEstadoFondosPdf(f) {
    if (sinServidorV17() || !D.fondos || !D.fondos.length) return toast('Primero agregá tus subcuentas en Fondos (＋ Subcuenta).', 5000);
    cargando('Leyendo el estado de cuenta…', 'El PDF no sale del teléfono.');
    Lector.leerPdf(f, function () { return prompt('Este PDF tiene contraseña. Escribila:') || ''; }).then(function (lineas) {
      if (!lineas.length) { cerrar(); return toast('Ese PDF no trae texto (parece una imagen). Mandame uno para revisarlo.', 6000); }
      estadoLeido = Lector.leerEstadoFondos(lineas, FD().lista);
      formEstadoFondos();
    }, function (e) { cerrar(); toast('⚠️ No pude leer el PDF: ' + e.message, 6000); });
  }
  function formEstadoFondos() {
    var e = estadoLeido; if (!e) return;
    var encontrados = e.subcuentas.filter(function (s) { return s.propuesto !== null; }).length;
    abrir('<div class="verde-pos fuerte chico">📄 Leí el estado de cuenta' + (e.corte ? ' al ' + fechaCorta(e.corte.toISOString()) : '') + '</div><h2 style="margin:2px 0 4px">Actualizar fondos</h2>' +
      '<div class="suave chico">Encontré ' + encontrados + ' de ' + e.subcuentas.length + ' subcuentas. Revisá cada saldo; lo que cambie respecto a hoy se anota como intereses.</div>' +
      e.subcuentas.map(function (s, i) {
        var f = s.fondo;
        return '<div class="ef-fila"><div class="fila"><b>' + esc(f.nombre) + '</b><span class="suave chico">hoy ' + din(f.saldo, f.moneda) + '</span></div>' +
          '<input id="ef-' + i + '" data-dinero inputmode="decimal" placeholder="' + (s.propuesto === null ? 'No lo encontré · escribilo' : '') + '" value="' + (s.propuesto !== null ? String(s.propuesto).replace('.', ',') : '') + '" oninput="App.difFondo(' + i + ')">' +
          '<div class="suave chico" id="ef-d-' + i + '">' + difTexto(s.propuesto, f) + '</div>' +
          (s.safi ? '<div class="suave chico">En el informe: «' + esc(s.safi.nombre) + '» · rendimientos acumulados ' + txt(s.safi.rendimientos, f.moneda) + '</div>' : '') + '</div>';
      }).join('') +
      ((e.sobran || []).length ? '<div class="seccion" style="margin-top:12px">En el informe pero no en la app</div>' + e.sobran.map(function (x, j) {
        return '<div class="ef-fila"><div class="fila"><b>' + esc(x.nombre) + '</b><b>' + txt(x.saldo, /d[oó]lar/i.test(x.fondo) ? 'USD' : 'CRC') + '</b></div><div class="suave chico">' + esc(x.fondo) + '</div>' +
          '<button class="btn sec chico" onclick="App.agregarSubSAFI(' + j + ')">＋ Agregar como subcuenta</button></div>';
      }).join('') : '') +
      (e.montos.length ? '<details class="pleg" style="margin-top:10px"><summary><span class="pl-t">Montos que aparecen en el PDF</span><span class="flecha">›</span></summary><div class="pl-c"><div class="chips" style="padding:8px 12px;flex-wrap:wrap">' +
      e.montos.map(function (n) { return '<span class="chip" style="cursor:default">' + txt(n, 'CRC') + '</span>'; }).join('') + '</div></div></details>' : '') +
      '<details class="pleg" style="margin-top:8px"><summary><span class="pl-t">Texto del PDF</span><span class="flecha">›</span></summary><div class="pl-c"><pre class="texto-leido">' + esc(e.lineas.join('\n')) + '</pre></div></details>' +
      '<div class="acciones"><button class="btn" id="ef-ok" onclick="App.guardarEstadoFondos()">Guardar saldos</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function agregarSubSAFI(j) {
    var x = estadoLeido.sobran[j]; if (!x) return;
    var nombre = prompt('Nombre para esta subcuenta en la app:', x.nombre.charAt(0) + x.nombre.slice(1).toLowerCase());
    if (!nombre) return;
    srv('guardarFondo', [{ fila: null, nombre: nombre.trim(), fondo: x.fondo, moneda: /d[oó]lar/i.test(x.fondo) ? 'USD' : 'CRC', saldo: x.saldo, meta: '' }], function () {
      estadoLeido.sobran.splice(j, 1); toast('✅ Subcuenta agregada'); cargar(); formEstadoFondos();
    });
  }
  function difTexto(n, f) {
    if (n === null || n === undefined || isNaN(n)) return '';
    var d = n - f.saldo;
    return Math.abs(d) < 0.005 ? 'sin cambios' : (d > 0 ? '+' : '−') + txt(Math.abs(d), f.moneda) + ' respecto a la app' + (d > 0 ? ' (se anota como intereses)' : '');
  }
  function difFondo(i) { var s = estadoLeido.subcuentas[i], e = $('ef-d-' + i); if (e) e.textContent = difTexto(C.leerNumero(val('ef-' + i)), s.fondo); }
  function guardarEstadoFondos() {
    var cambios = [];
    estadoLeido.subcuentas.forEach(function (s, i) {
      var n = C.leerNumero(val('ef-' + i));
      if (n !== null && Math.abs(n - s.fondo.saldo) >= 0.005) cambios.push({ f: s.fondo, n: n });
    });
    if (!cambios.length) { cerrar(); return toast('No hubo cambios de saldo.'); }
    cambios.forEach(function (c) { encolar('actualizarSaldoFondo', [c.f.fila, c.n, c.n - c.f.saldo], 'Saldo de ' + c.f.nombre); });   // v2.23.0 (#78 D)
    estadoLeido = null; hecho('✅ ' + cambios.length + ' subcuenta' + (cambios.length === 1 ? '' : 's') + ' actualizada' + (cambios.length === 1 ? '' : 's'));
  }

  function formAcciones() {
    var v = D.viajes ? viajeActual() : null;
    var acc = [
      ['📝', 'Gasto con detalles', 'App.formMovimiento()'],
      ['↓', 'Ingreso', "App.formMovimiento(0,{tipo:'Ingreso'})"],
      ['⇄', 'SINPE o transferencia', "App.formMovimiento(0,{tipo:'Transferencia'})"],
      ['💳', 'Pago de tarjeta', "App.formMovimiento(0,{tipo:'Pago de tarjeta'})"]
    ];
    if (!sinServidorSobres()) acc.push(['✉', 'Mover entre sobres', 'App.formMover()']);
    if (D.tasaCero.length) acc.push(['◷', 'Abono tasa cero', "App.cerrar();App.ir('tasacero')"]);
    if (D.prestamo && D.prestamo.estimado) acc.push(['🏠', 'Cuota de la casa', 'App.formPago()']);
    if (v) acc.push(['✈', 'Ver el viaje', 'App.cerrar();App.verViaje(' + v.fila + ')']);
    acc.push(['📷', 'Leer comprobante (foto)', "App.cerrar();App.elegirArchivo('foto')"]);
    if (D.fondos && D.fondos.length) acc.push(['📄', 'Estado de cuenta de fondos (PDF)', "App.cerrar();App.elegirArchivo('pdf')"]);
    acc.push(['↻', 'Revisar correos', 'App.cerrar();App.revisarCorreos()']);
    acc.push(['⌨', 'Volver al teclado', 'App.formRapido()']);
    abrir('<h2>¿Qué querés registrar?</h2><div class="acciones-grid">' + acc.map(function (x) {
      return '<button onclick="' + x[2] + '"><span class="ac-ic">' + x[0] + '</span><span>' + x[1] + '</span></button>';
    }).join('') + '</div><div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }

  // ------------------------------------------------------------ CONFIGURACIÓN
  function interruptor(id, on, accion, etiqueta) {
    return '<span class="interruptor"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(etiqueta) + '" onchange="' + accion + '"><i></i></span>';
  }
  function opcion(icono, nombre, det, derecha, accion) {
    var tag = accion ? 'button' : 'div';
    return '<' + tag + ' class="opcion"' + (accion ? ' onclick="' + accion + '"' : '') + '><span class="ico" style="width:36px;height:36px;border-radius:10px;background:var(--verde-claro);color:var(--verde);display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
      ico(icono, ' style="width:18px;height:18px"') + '</span><span class="cuerpo"><span class="nombre" style="display:block">' + nombre + '</span>' +
      (det ? '<span class="det" style="display:block">' + det + '</span>' : '') + '</span>' + (derecha || '') + '</' + tag + '>';
  }
  var grupoAj = {};
  // v2.5: cada ícono de Ajustes se anima a su manera al tocarlo
  var ANIM_GRUPO = { ap: 'menear', se: 'saltar', so: 'brincar', co: 'brincar', re: 'sonar', av: 'sonar', go: 'girar', ca: 'crecer', ac: 'subir', cu: 'voltear', in: 'crecer' };
  function animarAjuste(el) { if (!el) return; el.classList.remove('anim'); void el.offsetWidth; el.classList.add('anim'); setTimeout(function () { el.classList.remove('anim'); }, 900); }
  document.addEventListener('click', function (e) {
    var s = e.target.closest && e.target.closest('#p-ajustes summary, #p-ajustes .opcion');
    if (s) animarAjuste(s.tagName === 'SUMMARY' ? s.parentNode : s);
  }, true);
  function grupo(id, icono, color, nombre, resumen, cuerpo, derecha) {
    return '<details class="grupo-aj" data-g="' + id + '" data-anim="' + (ANIM_GRUPO[id] || 'crecer') + '"' + (grupoAj[id] ? ' open' : '') + ' ontoggle="App.grupoAj(\'' + id + '\',this.open)"><summary><span class="ico-cat" style="width:36px;height:36px;font-size:16px;background:color-mix(in srgb, ' + color + ' 18%, transparent)">' + icono + '</span>' +
      '<span class="cuerpo"><span class="nombre">' + nombre + '</span><span class="det">' + resumen + '</span></span>' + (derecha || '') + '<span class="flecha">›</span></summary><div class="grupo-c">' + cuerpo + '</div></details>';
  }
  /** v2.34.0 (#100): lo que anda mal → [{ t: título corto, d: qué hacer }] (vacío = todo bien) */
  function problemasApp() {
    var ult = AJ.ultimaRevision ? Number(AJ.ultimaRevision) + 10 * 60000 : null, r = [];
    if (cola.length && ultimoErrorCola) r.push({ t: cola.length + ' cambio' + (cola.length === 1 ? '' : 's') + ' sin enviar', d: 'Se mandan solos al volver el internet. Último intento: ' + ultimoErrorCola });
    if (rechazados.length) r.push({ t: rechazados.length + (rechazados.length === 1 ? ' cambio no se guardó' : ' cambios no se guardaron'), d: 'Tocá «Cambios por enviar» para ver el motivo y reintentar.' });
    if (ult === null || Date.now() - ult > 48 * 3600000) r.push({ t: 'Los correos no se revisan solos hace rato', d: 'Tocá «Correos revisados» para revisarlos ahora.' });
    if (cmpVer(AJ.version || '0', SERVIDOR_MIN) < 0) r.push({ t: 'El servidor tiene una versión vieja', d: 'Tocá Actualizaciones → Buscar actualizaciones.' });
    return r;
  }
  function grupoEstado(pr) {
    var ult = AJ.ultimaRevision ? new Date(Number(AJ.ultimaRevision) + 10 * 60000) : null, horas = ult ? (Date.now() - ult.getTime()) / 3600000 : null;
    var rev = ult ? (horas < 1 ? 'hace ' + Math.max(1, Math.round(horas * 60)) + ' min' : horas < 48 ? 'hace ' + Math.round(horas) + ' h' : fechaCorta(ult.toISOString())) : 'todavía no';
    var fila = function (a, b, accion) { return '<' + (accion ? 'button onclick="' + accion + '"' : 'div') + ' class="est-fila"><span class="suave">' + a + '</span><b>' + b + '</b></' + (accion ? 'button' : 'div') + '>'; };
    return grupo('es', '📊', pr.length ? '#FF8A3D' : '#3DD68C', 'Estado de la app', pr.length ? esc(pr[0].t) + (pr.length > 1 ? ' · y ' + (pr.length - 1) + ' más' : '') : (cola.length ? cola.length + ' por enviar' : 'Todo enviado') + ' · correos ' + rev,
      '<div class="estado">' + fila('Cambios por enviar', cola.length || rechazados.length ? (cola.length + rechazados.length) + ' ›' : '0 ✓', 'App.formCola()') + fila('Correos revisados', rev + ' ↻', 'App.revisarCorreos()') +
      fila('Servidor', esc(AJ.version) + (cmpVer(AJ.version || '0', SERVIDOR_MIN) < 0 ? ' ⚠' : ' ✓')) + fila('Tipo de cambio', txt(D.tipoCambio, 'CRC', true) + ' ›', 'App.formTipoCambio()') +
      pr.map(function (p) { return '<div class="est-aviso">⚠️ <b>' + esc(p.t) + '.</b> ' + esc(p.d) + '</div>'; }).join('') + '</div>',
      pr.length ? '<span class="pill alerta">● Revisar</span>' : '<span class="pill ok">● Todo bien</span>');
  }
  function verEstado() {
    grupoAj.es = true;
    var g = document.querySelector('#p-ajustes details[data-g="es"]'); if (!g) return;
    g.open = true; g.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function pAjustes() {
    var cab = '<div class="cab"><div><div class="sobretitulo">Finanzas ' + VERSION_WEB.replace(/\.0$/, '') + '</div><h1 class="titulo">Ajustes</h1></div></div>';
    if (!AJ && D.ajustes) AJ = D.ajustes;
    if (!AJ) AJ = leerJSONSeguro('mf-aj');
    if (!AJ) {
      $('p-ajustes').innerHTML = cab + '<div class="caja vacio"><div class="spinner" style="margin:0 auto 10px"></div>Cargando…</div>';
      srv('obtenerAjustes', [], function (x) { AJ = x; pinActivo = x.pinActivo; if (pantalla === 'ajustes') pintar(); });
      return;
    }
    var tema = guardado('mf-tema', 'dorado'), resuelto = temaResuelto(), letra = guardado('mf-letra', 'normal');
    var privado = oculto(), huella = !!huellaLocal();
    var nomTema = function (t) { return (TEMAS.filter(function (x) { return x[0] === t; })[0] || [0, t])[1]; };
    // v2.34.0 (#100): Buscar arriba; la barra de botones se quitó (cada cosa está en su apartado) y el estado va al fondo
    var pr = problemasApp();
    var h = cab + '<label class="buscador">' + ico('buscar', ' style="width:18px;height:18px;color:var(--suave)"') + '<input type="search" id="aj-q" placeholder="Buscar ajuste… (ej. huella)" oninput="App.buscarAjuste(this.value)"></label>';
    if (pr.length) h += '<button class="aj-alerta" onclick="App.verEstado()"><span>⚠️</span><span class="cuerpo"><b>' + esc(pr[0].t) + (pr.length > 1 ? ' · y ' + (pr.length - 1) + ' más' : '') + '</b><small>' + esc(pr[0].d) + '</small></span><u>Ver ›</u></button>';

    var temasHtml = '<div class="temas">' + TEMAS.concat([['auto', 'Automático', '']]).map(function (t) {
      var mu = MUESTRA[t[0]] || ['linear-gradient(135deg,#F6F1E9 50%,#121417 50%)', '#F5B82E'];
      return '<button class="tema-op' + (tema === t[0] ? ' on' : '') + '" onclick="App.tema(\'' + t[0] + '\')"><span class="sw" style="background:' + mu[0] + '"><i style="background:' + mu[1] + '"></i></span>' + t[1] + '</button>';
    }).join('') + '</div>';
    if (tema === 'auto') {
      var sel = function (cual, tipo, actual) {
        return '<select onchange="App.temaAuto(\'' + cual + '\',this.value)">' + TEMAS.filter(function (t) { return t[2] === tipo; }).map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === actual ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>';
      };
      temasHtml += '<div class="dos" style="padding:0 16px 12px"><label class="campo"><span>De día</span>' + sel('claro', 'c', guardado('mf-tema-claro', 'crema')) + '</label><label class="campo"><span>De noche</span>' + sel('oscuro', 'o', guardado('mf-tema-oscuro', 'dorado')) + '</label></div>';
    }
    h += grupo('ap', '🎨', '#F5B82E', 'Apariencia', esc(tema === 'auto' ? 'Automático (' + nomTema(resuelto) + ')' : nomTema(tema)) + ' · letra ' + { peq: 'pequeña', normal: 'normal', grande: 'grande', xg: 'más grande' }[letra] + (privado ? ' · montos ocultos' : ''),
      opcion('luna', 'Tema', 'Cambia los colores de toda la app', '') + temasHtml +
      opcion('lapiz', 'Tamaño de letra', 'Para leer sin forzar la vista', '') +
      '<div class="chips" style="padding:0 16px 14px">' + [['peq', 'Pequeña'], ['normal', 'Normal'], ['grande', 'Grande'], ['xg', 'Más grande']].map(function (l) {
        return '<button class="chip' + (letra === l[0] ? ' on' : '') + '" onclick="App.letra(\'' + l[0] + '\')">' + l[1] + '</button>';
      }).join('') + '</div>' +
      opcion('inicio', 'Editar Inicio', 'También manteniendo presionado cualquier widget en Inicio', '<span class="flecha">›</span>', 'App.editarInicio()') +
      opcion('ojo', 'Ocultar montos', 'Muestra ****** en vez de las cantidades', interruptor('aj-priv', privado, 'App.privado(this.checked)', 'Ocultar montos')));

    h += grupo('se', '🔒', '#E5484D', 'Seguridad', AJ.pinActivo ? 'PIN activo' + (huella ? ' · huella activa' : '') : 'Sin PIN',
      opcion('candado', 'PIN de acceso', AJ.pinActivo ? 'Activado · se pide al abrir y tras ' + MINUTOS_BLOQUEO + ' min fuera de la app' : 'Desactivado',
        '<span class="pill' + (AJ.pinActivo ? ' ok' : '') + '">' + (AJ.pinActivo ? 'Activo' : 'Activar') + '</span>', 'App.formPIN(\'' + (AJ.pinActivo ? 'menu' : 'activar') + '\')') +
      (AJ.pinActivo ? opcion('huella', 'Entrar con huella', huella ? 'Activada en este teléfono' : (huellaSoportada === false ? 'Este teléfono o navegador no lo permite' : 'Usá el lector de huellas en vez del PIN'),
        interruptor('aj-huella', huella, 'App.alternarHuella(this)', 'Entrar con huella')) : '') +
      '<div class="suave chico" style="padding:0 16px 14px">La app solo abre con tu cuenta de Google (' + esc(AJ.correo) + '). El PIN agrega una segunda capa por si alguien toma tu teléfono desbloqueado.</div>');

    if (D.sobresDesde) {
      var esp = D.sobreEspecial || {}, nom = function (x) { return x ? esc(x) : 'ninguno'; };
      h += grupo('so', '✉', '#3DD68C', 'Sobres', SB().lista.length + ' activos · desde ' + fechaCorta(D.sobresDesde),
        opcion('sobre', 'Mis sobres', SB().lista.length + ' activos' + ((D.sobresArch || []).length ? ' · ' + D.sobresArch.length + ' archivados' : '') + ' · saldo inicial y archivar', '<span class="flecha">›</span>', 'App.formMisSobres(false)') +
        opcion('calendario', 'Saldos desde', fechaCorta(D.sobresDesde) + ' · desde ese día se cuentan los saldos', '<span class="flecha">›</span>', 'App.formSobresDesde()') +
        opcion('ajustes', 'Sobres especiales', 'Préstamo: ' + nom(esp.prestamo) + ' · Fondos: ' + nom(esp.fondos) + ' · Pago de tarjetas: ' + nom(esp.tarjetas), '', 'App.formSobresEspeciales()'));
    }
    // v2.14 (#59): "Cuentas" se parte en dos y "de dónde salen los pagos" pasa adentro de cada cuenta
    h += grupo('cu', '🏦', '#5B8DEF', 'Cuentas y tarjetas', resumenActivas(),
      opcion('tarjeta', 'Mis tarjetas y cuentas', resumenActivas() + (cuentasAhorro().length ? ' · de cuál pagás tarjetas, préstamo y fondos' : ''), '<span class="flecha">›</span>', 'App.formCuentasLista()') +
        opcion('tarjeta', 'Tarjetas de la familia', Object.keys(familia()).length ? personasFamilia().map(function (p) { var ks = Object.keys(familia()).filter(function (k) { return (familia()[k].persona || 'Familia') === p; }), pa = ks.filter(function (k) { return familia()[k].pausada; }).length; return p + ' (' + (ks.length - pa) + ' activa' + (ks.length - pa === 1 ? '' : 's') + (pa ? ' · ' + pa + ' pausada' + (pa === 1 ? '' : 's') : '') + ')'; }).join(', ') : 'Ninguna · esposa, hijos… (viajes y presupuesto)', '<span class="flecha">›</span>', 'App.formFamilia()') +
        opcion('calendario', 'Presupuesto por corte', cortesCfg().length ? cortesCfg().map(function (c) { return c.nombre + ' · ' + C.dinero(c.monto || 0, 'CRC') + ' · corta el ' + c.dia; }).join(' · ') : 'Ej. la tarjeta del súper de la casa, del 25 al 24', '<span class="flecha">›</span>', 'App.formCortes()') +
        opcion('tarjeta', 'Tarjetas que no son mías', Object.keys(ajenas()).length ? (function () { var ks = Object.keys(ajenas()), off = ks.filter(function (k) { return ajenas()[k].off; }).length; return (ks.length - off) + ' ignorada' + (ks.length - off === 1 ? '' : 's') + (off ? ' · ' + off + ' sin ignorar' : ''); })() : 'Ninguna · la app no anota sus correos', '<span class="flecha">›</span>', 'App.formAjenas()'));
    h += grupo('mv', '🏷', '#F5B82E', 'Movimientos', (D.categorias || []).length + ' categorías · ' + (D.reglas || []).length + ' reglas',
      opcion('hoja', 'Categorías', (D.categorias || []).length + ' · agregar, renombrar o quitar', '<span class="flecha">›</span>', 'App.formCategorias()') +
      opcion('hoja', 'Reglas automáticas', (D.reglas || []).length + ' · lo que la app aprendió con "Recordar"', '<span class="flecha">›</span>', 'App.formReglas()') +
      opcion('hoja', 'Cobros con IVA aparte', Object.keys(ivaPrefs()).filter(function (k) { return ivaPrefs()[k]; }).join(', ') || 'Ninguno todavía', '<span class="flecha">›</span>', 'App.formIVA()') +
      opcion('recargar', 'Recurrentes', D.recurrentes ? D.recurrentes.filter(function (r) { return r.activo; }).length + ' activos · cobros fijos que no llegan por correo' : 'Cobros fijos que no llegan por correo', '<span class="flecha">›</span>', 'App.formRecurrentes()'));
    var ult = AJ.ultimaRevision ? new Date(Number(AJ.ultimaRevision) + 10 * 60000) : null;
    h += grupo('co', '📧', '#5B8DEF', 'Correos de los bancos', esc(AJ.bancos.join(', ') || 'Ninguno') + ' + SINPE',
      opcion('recargar', 'Revisar correos ahora', ult ? 'Última revisión: ' + fechaCorta(ult.toISOString()) + ' ' + hora(ult.toISOString()) : 'Todavía no se ha revisado', '', 'App.revisarCorreos(this)') +
      opcion('recargar', 'Revisar correos cada', (AJ.minutosCorreos || 15) + ' minutos · además revisa cada vez que abrís la app', '<span class="flecha">›</span>', 'App.formMinutosCorreos()') +   // v2.20.0 (#76)
      opcion('recargar', 'Releer correos de un banco', 'Para un aviso que no se anotó (ej. un banco recién agregado)', '<span class="flecha">›</span>', 'App.formReleer()') +   // v2.24.0 (#82)
      opcion('sobre', 'Bancos que se leen', (bancosCfg() ? bancosCfg().length + ' banco' + (bancosCfg().length === 1 ? '' : 's') + ' · ' : '') + esc(AJ.bancos.join(', ') || 'Ninguno') + ' · agregar y pausar', '<span class="flecha">›</span>', 'App.formBancos()') +
      opcion('correo', 'Sacar de la bandeja lo que la app ya leyó', 'Quedan leídos en Gmail → Finanzas › Procesado. Los que no entiende siguen en la bandeja.', interruptor('aj-bandeja', PREFS().bandejaLimpia !== false, 'App.bandejaLimpia(this.checked)', 'Sacar de la bandeja lo leído')));
    h += grupo('sa', '💰', '#3DD68C', 'Salario', resumenSalario(), opcion('sobre', 'Tu salario', 'Monto, cuenta y fechas de pago (bisemanal, quincenal…)', '<span class="flecha">›</span>', 'App.formSalario()'));
    h += grupoAvisos();
    var cx = conexion();
    h += grupo('go', '☁', '#B794F6', 'Google y datos', 'Servidor ' + esc(AJ.version) + ' · ' + (cola.length ? cola.length + ' por enviar' : 'todo enviado'),
      opcion('recargar', cola.length ? cola.length + ' cambio' + (cola.length === 1 ? '' : 's') + ' por enviar a Google' : 'Todo está en Google ✓',
        cola.length ? 'Ya se ven en el teléfono; se envían solos' + (ultimoErrorCola ? ' · último intento: ' + esc(ultimoErrorCola) : '') : 'Lo que guardás se ve al instante y se envía por detrás', '', 'App.formCola()') +
      '<a class="opcion" style="text-decoration:none;color:inherit" href="' + esc(AJ.urlHoja) + '" target="_blank" rel="noopener">' +
      '<span class="ico" style="width:36px;height:36px;border-radius:10px;background:var(--verde-claro);color:var(--verde);display:flex;align-items:center;justify-content:center;flex-shrink:0">' + ico('hoja', ' style="width:18px;height:18px"') + '</span>' +
      '<span class="cuerpo"><span class="nombre" style="display:block">Abrir mi hoja de Google</span><span class="det" style="display:block">' + esc(AJ.nombreHoja) + '</span></span>' + ico('adelante', ' style="width:18px;height:18px"') + '</a>' +
      opcion('flechas', 'Tipo de cambio', txt(D.tipoCambio, 'CRC', true) + ' por $1 · tocá para cambiarlo', '<span class="flecha">›</span>', 'App.formTipoCambio()') +
      opcion('recargar', 'Recargar datos', 'Trae lo último (otro teléfono o la hoja)', '', 'App.recargar()') +
      opcion('candado', 'Conexión con Google', esc(urlCorta(cx.url)) + ' · cambiar URL o clave', '<span class="flecha">›</span>', 'App.formConexionGoogle()'));
    h += grupoActualizaciones();
    h += grupoEstado(pr);
    h += '<div class="suave chico" style="text-align:center;margin-top:6px">Finanzas · app ' + VERSION_WEB + ' · servidor ' + esc(AJ.version) + '</div>';
    $('p-ajustes').innerHTML = h;
  }
  function buscarAjuste(q) {
    q = String(q || '').trim().toLowerCase();
    document.querySelectorAll('#p-ajustes details.grupo-aj').forEach(function (g) {
      var hay = false;
      g.querySelectorAll('.grupo-c > .opcion, .grupo-c > a.opcion, .est-fila').forEach(function (o) {
        var si = !q || o.textContent.toLowerCase().indexOf(q) >= 0 || g.querySelector('summary').textContent.toLowerCase().indexOf(q) >= 0;
        o.style.display = si ? '' : 'none'; if (si && q) hay = true;
      });
      if (!q) { g.style.display = ''; g.open = !!grupoAj[g.dataset.g]; }
      else { g.style.display = hay ? '' : 'none'; g.open = hay; }
    });
  }

  // ---- v2.0: temas, letra y automático día/noche
  var TEMAS = [['dorado', 'Negro y amarillo', 'o'], ['azul', 'Azul noche', 'o'], ['oscuro', 'Verde bosque', 'o'], ['morado', 'Morado suave', 'o'],
    ['crema', 'Claro crema', 'c'], ['celeste', 'Claro azul', 'c'], ['claro', 'Claro verde', 'c']];
  var MUESTRA = { dorado: ['#121417', '#F5B82E'], azul: ['#0F1626', '#5B8DEF'], oscuro: ['#0E1512', '#3DD68C'], morado: ['#15121F', '#B794F6'], crema: ['#F6F1E9', '#C8862B'], celeste: ['#EEF3FA', '#2F6FEB'], claro: ['#F3F5F4', '#0F6B54'] };
  function temaResuelto() {
    var t = guardado('mf-tema', 'dorado');
    if (t !== 'auto') return t;
    var noche = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return noche ? guardado('mf-tema-oscuro', 'dorado') : guardado('mf-tema-claro', 'crema');
  }
  function aplicarTema() {
    var t = temaResuelto();
    document.documentElement.setAttribute('data-tema', t);
    document.documentElement.setAttribute('data-letra', guardado('mf-letra', 'normal'));
    var m = document.querySelector('meta[name="theme-color"]'); if (m && MUESTRA[t]) m.setAttribute('content', MUESTRA[t][0]);
  }
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (guardado('mf-tema', '') === 'auto') { aplicarTema(); if (D) pintar(); } }); } catch (e) { /* navegador viejo */ }
  function setTema(t) { guardar('mf-tema', t); aplicarTema(); pintar(); }
  function setTemaAuto(cual, t) { guardar(cual === 'claro' ? 'mf-tema-claro' : 'mf-tema-oscuro', t); aplicarTema(); pintar(); }
  function setLetra(l) { guardar('mf-letra', l); aplicarTema(); pintar(); }
  function setPrivado(on) { guardar('mf-privado', on ? 'si' : 'no'); pintar(); }
  function campoPIN(id, etiqueta) {
    return '<label class="campo"><span>' + etiqueta + '</span><input id="' + id + '" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label>';
  }
  function formPIN(modo) {
    if (modo === 'menu') {
      return abrir('<h2>PIN de acceso</h2><div class="acciones"><button class="btn" onclick="App.formPIN(\'cambiar\')">Cambiar PIN</button><button class="btn peligro" onclick="App.formPIN(\'quitar\')">Quitar PIN</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>' +
        '<div class="suave chico" style="margin-top:12px">¿Lo olvidaste? En Apps Script ejecutá la función <b>borrarPINOlvidado</b>.</div>');
    }
    var h = '<h2>' + { activar: 'Crear PIN', cambiar: 'Cambiar PIN', quitar: 'Quitar PIN' }[modo] + '</h2>';
    if (modo !== 'activar') h += campoPIN('pin-actual', 'PIN actual');
    if (modo !== 'quitar') h += campoPIN('pin-nuevo', 'PIN nuevo (4 a 6 números)') + campoPIN('pin-conf', 'Repetí el PIN nuevo');
    h += '<div class="acciones"><button class="btn" id="pin-ok" onclick="App.guardarPIN(\'' + modo + '\')">' + (modo === 'quitar' ? 'Quitar PIN' : 'Guardar') + '</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>';
    abrir(h);
  }
  function guardarPIN(modo) {
    var actual = val('pin-actual'), nuevo = val('pin-nuevo'), conf = val('pin-conf');
    if (modo === 'quitar') {
      return srv('quitarPIN', [actual], function () { pinActivo = false; AJ.pinActivo = false; olvidarHuella(); cerrar(); toast('PIN quitado'); pintar(); }, $('pin-ok'));
    }
    if (!/^\d{4,6}$/.test(nuevo)) return toast('El PIN debe tener de 4 a 6 números.');
    if (nuevo !== conf) return toast('Los dos PIN no coinciden.');
    srv('guardarPIN', [nuevo, actual], function (tok) {
      token = tok; guardar('mf-ses', tok, sessionStorage);
      pinActivo = true; AJ.pinActivo = true; recordarLargo(nuevo.length);
      var habiaHuella = !!huellaLocal(); olvidarHuella();
      cerrar(); toast(habiaHuella ? '✅ PIN guardado. Activá la huella de nuevo en Seguridad.' : '✅ PIN guardado', 5000); pintar();
    }, $('pin-ok'));
  }

  // ------------------------------------------------------------ BLOQUEO CON PIN Y HUELLA
  var pinEscrito = '';
  function recordarLargo(n) { pinLargo = Number(n) || null; guardar('mf-pinlen', pinLargo ? String(pinLargo) : null); }
  function bloquear() {
    pinEscrito = '';
    cerrar();
    $('cargando').style.display = 'none';
    $('bloqueo').classList.add('ver');
    $('logoPin').innerHTML = LOGO;
    $('pinMsg').textContent = '';
    var hay = !!huellaLocal();
    $('pinTitulo').textContent = hay ? 'Usá tu huella o escribí tu PIN' : 'Escribí tu PIN';
    var teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'izq', '0', 'borrar'];
    $('teclado').innerHTML = teclas.map(function (t) {
      if (t === 'borrar') return '<button class="sin" onclick="App.tecla(\'b\')" aria-label="Borrar">Borrar</button>';
      if (t === 'izq') {
        if (hay) return '<button class="huella" onclick="App.usarHuella()" aria-label="Entrar con huella">' + ico('huella') + '</button>';
        if (!pinLargo) return '<button class="sin" style="color:var(--acento);font-weight:700" onclick="App.tecla(\'e\')">Entrar</button>';
        return '<span></span>';
      }
      return '<button onclick="App.tecla(\'' + t + '\')">' + t + '</button>';
    }).join('');
    $('pinExtra').innerHTML = hay && !pinLargo ? '<button class="btn sec chico" onclick="App.tecla(\'e\')">Entrar con PIN</button>' : '';
    pintarPuntos();
    if (hay) setTimeout(usarHuella, 350);   // la ventanita de la huella sale sola
  }
  function pintarPuntos() {
    var n = pinLargo || Math.max(4, pinEscrito.length);
    var h = '';
    for (var i = 0; i < n; i++) h += '<i class="' + (i < pinEscrito.length ? 'lleno' : '') + '"></i>';
    $('puntos').innerHTML = h;
  }
  var verificando = false;
  function tecla(t) {
    if (verificando) return;
    $('pinMsg').textContent = '';
    if (t === 'b') pinEscrito = pinEscrito.slice(0, -1);
    else if (t === 'e') return entrarPIN();
    else if (pinEscrito.length < (pinLargo || 6)) pinEscrito += t;
    pintarPuntos();
    if (pinLargo && pinEscrito.length === pinLargo) setTimeout(entrarPIN, 120);   // entra sola al completar
  }
  function desbloqueado(tok) {
    token = tok; guardar('mf-ses', tok, sessionStorage);
    $('bloqueo').classList.remove('ver');
    if (!D) D = leerCache();
    if (D) { $('cargando').style.display = 'none'; pintar(); cargar(); } else { $('cargando').style.display = 'flex'; cargar(); }
  }
  function entrarPIN() {
    if (pinEscrito.length < 4) { $('pinMsg').textContent = 'El PIN tiene al menos 4 números'; return; }
    $('pinMsg').textContent = 'Verificando…';
    verificando = true;
    var largo = pinEscrito.length;
    var pinPrueba = pinEscrito;
    llamar('verificarPIN', [pinEscrito]).then(function (tok) {
      verificando = false;
      recordarPinLocal(pinPrueba);
      recordarLargo(largo);
      desbloqueado(tok);
    }, function (e) {
      verificando = false;
      pinEscrito = ''; pintarPuntos();
      $('pinMsg').textContent = e && e.message ? e.message : 'PIN incorrecto';
      if (navigator.vibrate) { try { navigator.vibrate([60, 40, 60]); } catch (x) { /* nada */ } }
    });
  }

  // Huella: la verifica el teléfono (WebAuthn). El servidor solo recibe la llave de este teléfono.
  var huellaSoportada = null;
  function revisarSoporteHuella() {
    if (!window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) { huellaSoportada = false; return; }
    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function (s) { huellaSoportada = !!s; }, function () { huellaSoportada = false; });
  }
  function huellaLocal() { try { var h = JSON.parse(guardado('mf-huella', 'null')); return h && h.id && h.llave && h.cred ? h : null; } catch (e) { return null; } }
  function olvidarHuella() { guardar('mf-huella', null); }
  function aleatorio(n) { var b = new Uint8Array(n); crypto.getRandomValues(b); return b; }
  function aB64(buf) { var s = ''; new Uint8Array(buf).forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s); }
  function deB64(t) { var s = atob(t), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }

  function alternarHuella(caja, seguro) {
    if (!caja.checked && !seguro) {   // v2.34.0 (#100): apagarla pide confirmar
      caja.checked = true;
      return abrir('<h2>¿Apagar la huella?</h2><div class="suave">Vas a entrar solo con el PIN en este teléfono. Para volver a ponerla hay que escribir el PIN.</div>' +
        '<div class="acciones"><button class="btn peligro" onclick="App.cerrar();App.alternarHuella({checked:false},true)">Sí, apagarla</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    }
    if (!caja.checked) {
      var h = huellaLocal();
      olvidarHuella(); pintar(); toast('Huella desactivada en este teléfono');
      if (h) srv('quitarHuella', [h.id], function () {});
      return;
    }
    caja.checked = false;
    if (huellaSoportada === false) return toast('Este teléfono o navegador no permite usar la huella aquí.', 5000);
    abrir('<h2>Entrar con huella</h2><div class="suave">Escribí tu PIN una vez. Después el teléfono te pedirá la huella para confirmarla.</div>' +
      campoPIN('hu-pin', 'Tu PIN') +
      '<div class="acciones"><button class="btn" id="hu-ok" onclick="App.activarHuella()">Activar huella</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>' +
      '<div class="suave chico" style="margin-top:12px">Tu huella nunca sale del teléfono. Si cambiás el PIN, hay que activarla otra vez.</div>');
    setTimeout(function () { var e = $('hu-pin'); if (e) e.focus(); }, 200);
  }
  function activarHuella() {
    var pin = val('hu-pin');
    if (!/^\d{4,6}$/.test(pin)) return toast('Escribí tu PIN (4 a 6 números).');
    var b = $('hu-ok'); b.disabled = true;
    navigator.credentials.create({ publicKey: {
      challenge: aleatorio(32),
      rp: { name: 'Finanzas', id: location.hostname },
      user: { id: aleatorio(16), name: 'Finanzas', displayName: 'Finanzas' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000, attestation: 'none'
    } }).then(function (cred) {
      return llamar('activarHuella', [pin, 'Teléfono ' + new Date().toLocaleDateString('es-CR')]).then(function (r) {
        guardar('mf-huella', JSON.stringify({ id: r.id, llave: r.llave, cred: aB64(cred.rawId) }));
        token = r.sesion; guardar('mf-ses', r.sesion, sessionStorage);
        recordarLargo(pin.length);
        cerrar(); toast('✅ Huella activada. La próxima vez entrás con el dedo.', 5000); pintar();
      });
    }).catch(function (e) {
      b.disabled = false;
      var m = e && e.message ? e.message : String(e);
      if (e && e.name === 'NotAllowedError') m = 'Se canceló o no se confirmó la huella.';
      if (m.indexOf('desconocida') >= 0) m = 'Falta actualizar el código del servidor (Apps Script) a la versión 1.3.';
      toast('⚠️ ' + m, 6000);
    });
  }
  var pidiendoHuella = false;
  function usarHuella() {
    var h = huellaLocal();
    if (!h || pidiendoHuella || !$('bloqueo').classList.contains('ver')) return;
    pidiendoHuella = true;
    navigator.credentials.get({ publicKey: {
      challenge: aleatorio(32), rpId: location.hostname, timeout: 60000, userVerification: 'required',
      allowCredentials: [{ type: 'public-key', id: deB64(h.cred), transports: ['internal', 'hybrid'] }]
    } }).then(function () {
      $('pinMsg').textContent = 'Entrando…';
      return llamar('entrarConHuella', [h.id, h.llave]).then(function (tok) { pidiendoHuella = false; desbloqueado(tok); });
    }).catch(function (e) {
      pidiendoHuella = false;
      var m = e && e.message ? e.message : String(e);
      if (m.indexOf('HUELLA_INVALIDA') >= 0) {
        olvidarHuella(); bloquear();
        $('pinMsg').textContent = 'La huella se desactivó (¿cambiaste el PIN?). Entrá con el PIN y activala de nuevo.';
      } else if (e && e.name === 'NotAllowedError') {
        $('pinMsg').textContent = '';
      } else $('pinMsg').textContent = m;
    });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { ocultoDesde = Date.now(); return; }
    var fuera = ocultoDesde ? Date.now() - ocultoDesde : 0;
    if (pinActivo && ocultoDesde && fuera > MINUTOS_BLOQUEO * 60000) {
      token = null; guardar('mf-ses', null, sessionStorage); bloquear();
    }
    ocultoDesde = null;
    unirPushPendientes();   // v2.22.0 (#78 A)
    // v2.14 (#61): al volver a la app (después de 20 s afuera) se pone al día sola
    if (fuera > 20000 && D && conexion().url && !$('bloqueo').classList.contains('ver')) sincronizarApertura(false, true);
  });

  // ------------------------------------------------------------ arranque

  // ------------------------------------------------------------ MONTOS CON SEPARADOR DE MILES (mientras se escribe)
  /** "1250000,5" → "1.250.000,5". La coma es el decimal (máximo 2). */
  function formatoMonto(v) {
    v = String(v || '');
    var i = v.indexOf(',');
    var ent = (i < 0 ? v : v.slice(0, i)).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    var dec = i < 0 ? null : v.slice(i + 1).replace(/\D/g, '').slice(0, 2);
    if (!ent && dec !== null) ent = '0';
    return ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec !== null ? ',' + dec : '');
  }
  function alEscribirMonto(e) {
    var c = e.target;
    if (!c.hasAttribute || !c.hasAttribute('data-dinero')) return;
    if (esOperacion(c.value)) return pistaCalc(c);   // v2.10.0: "10.000+5.000-329" se calcula al salir del campo
    var v = c.value, pos = c.selectionStart === null ? v.length : c.selectionStart;
    // el punto del teclado se toma como coma decimal (si todavía no hay una)
    if (e.data === '.' && v.charAt(pos - 1) === '.') {
      var yaHayComa = v.indexOf(',') >= 0;
      v = v.slice(0, pos - 1) + (yaHayComa ? '' : ',') + v.slice(pos);
      if (yaHayComa) pos--;
    }
    var antes = v.slice(0, pos).replace(/[^\d,]/g, '').length;   // cifras antes del cursor
    var nuevo = formatoMonto(v);
    if (nuevo === c.value) return;
    c.value = nuevo;
    var k = 0, n = 0;
    while (k < nuevo.length && n < antes) { if (/[\d,]/.test(nuevo.charAt(k))) n++; k++; }
    try { c.setSelectionRange(k, k); } catch (x) { /* nada */ }
  }
  function formatearMontos() {
    document.querySelectorAll('input[data-dinero]').forEach(function (c) { if (c.value) c.value = formatoMonto(String(c.value).replace(/\.(?=\d{1,2}$)/, ',')); });
  }
  document.addEventListener('input', alEscribirMonto, true);

  // ------------------------------------------------------------ CONEXIÓN (URL /exec + clave)
  function mostrarConexion(msg) {
    var c = conexion();
    $('cargando').style.display = 'none';
    $('bloqueo').classList.remove('ver');
    $('conexion').innerHTML =
      '<div class="logo">' + LOGO + '</div>' +
      '<div style="text-align:center"><div style="font-size:22px;font-weight:800">Conectar con tu hoja</div>' +
      '<div class="suave" style="margin-top:6px">Se hace una sola vez en cada teléfono.</div></div>' +
      '<div style="width:100%;max-width:420px">' +
      '<label class="campo"><span>URL del servidor (termina en /exec)</span><input id="cx-url" type="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="' + (c.url ? esc(urlCorta(c.url)) + ' (guardada · dejala vacía para no cambiarla)' : 'https://script.google.com/macros/s/…/exec') + '" value=""></label>' +
      '<label class="campo"><span>Clave de la app</span><input id="cx-clave" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="' + (c.clave ? '•••••• (guardada · dejala vacía para no cambiarla)' : 'La que muestra verClaveApp') + '" value=""></label>' +
      (c.url ? '<button class="btn sec chico" style="margin-top:8px" onclick="App.mostrarDatosCx()">👁 Mostrar lo guardado (pide PIN)</button>' : '') +
      '<div class="suave chico" id="cx-msg" style="margin-top:10px;min-height:18px">' + esc(msg || '') + '</div>' +
      '<div class="acciones"><button class="btn" id="cx-ok" onclick="App.conectar()">Conectar</button></div></div>';
    $('conexion').classList.add('ver');
  }
  function conectar() {
    var g = conexion(), c = { url: val('cx-url').trim() || g.url, clave: val('cx-clave').trim() || g.clave };
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(c.url)) { $('cx-msg').textContent = 'La URL debe empezar con https://script.google.com/ y terminar en /exec.'; return; }
    if (!c.clave) { $('cx-msg').textContent = 'Falta la clave.'; return; }
    var b = $('cx-ok'); b.disabled = true; $('cx-msg').textContent = 'Probando la conexión…';
    llamar('ping', [], c).then(function (r) {
      guardar('mf-url', c.url); guardar('mf-clave', c.clave);
      $('conexion').classList.remove('ver');
      toast('✅ ' + r);
      $('cargando').style.display = 'flex';
      arrancar();
    }, function (e) {
      b.disabled = false;
      var m = e.message || String(e);
      $('cx-msg').textContent = m.indexOf('CLAVE_INVALIDA') >= 0 ? 'La clave no es correcta.' : m;
    });
  }
  function cambiarConexion() { protegerConexion(function () { mostrarConexion(''); }); }
  function mostrarDatosCx() {
    pedirPinSeguro('Mostrar la URL y la clave', function () {
      var c = conexion(); $('cx-url').value = c.url; $('cx-clave').value = c.clave; $('cx-clave').type = 'text';
    });
  }
  // ---- v2.5: la conexión (URL /exec y clave) solo se cambia con PIN o huella; funciona aunque el servidor no responda
  function protegerConexion(seguir) {
    var c = conexion();
    if (!c.url) return seguir();   // primera vez en este teléfono: no hay nada que proteger
    var hayPin = (AJ && AJ.pinActivo) || guardado('mf-pinactivo', 'no') === 'si';
    if (!hayPin) {
      return capaSegura('<h2>🔒 Protegé la conexión</h2><div class="suave">Para cambiar la URL o la clave hace falta un PIN. Creá uno primero y después volvé aquí.</div>' +
        '<div class="acciones"><button class="btn" onclick="App.cerrarCapaSegura();App.formPIN(\'activar\')">Crear PIN</button><button class="btn sec" onclick="App.cerrarCapaSegura()">Cancelar</button></div>');
    }
    pedirPinSeguro('Cambiar URL o clave', seguir);
  }
  function capaSegura(html) {
    var c = $('capa-segura');
    if (!c) { c = document.createElement('div'); c.id = 'capa-segura'; c.className = 'capa-segura'; document.body.appendChild(c); }
    c.innerHTML = '<div class="panel">' + html + '</div>'; c.classList.add('ver');
  }
  function cerrarCapaSegura() { var c = $('capa-segura'); if (c) { c.classList.remove('ver'); c.innerHTML = ''; } }
  var pinSeguroOk = null;
  function bloqueoPin() { var b = leerJSONSeguro('mf-pinint') || {}; return b.hasta && b.hasta > Date.now() ? b.hasta : 0; }
  function pedirPinSeguro(motivo, ok) {
    pinSeguroOk = ok;
    var hasta = bloqueoPin();
    capaSegura('<h2>🔒 ' + esc(motivo) + '</h2><div class="suave">Escribí tu PIN' + (huellaLocal() ? ' o usá tu huella' : '') + '.</div>' +
      '<label class="campo"><span>PIN</span><input id="ps-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"' + (hasta ? ' disabled' : '') + ' onkeydown="if(event.key===\'Enter\')App.verificarPinSeguro()"></label>' +
      '<div class="suave chico" id="ps-msg" style="min-height:18px;margin-top:8px">' + (hasta ? 'Demasiados intentos. Esperá hasta las ' + hora(new Date(hasta).toISOString()) + '.' : '') + '</div>' +
      '<div class="acciones"><button class="btn" id="ps-ok" onclick="App.verificarPinSeguro()"' + (hasta ? ' disabled' : '') + '>Continuar</button>' +
      (huellaLocal() ? '<button class="btn sec" onclick="App.huellaSegura()">☝ Usar huella</button>' : '') +
      '<button class="btn sec" onclick="App.cerrarCapaSegura()">Cancelar</button></div>');
    setTimeout(function () { var i = $('ps-pin'); if (i && !hasta) i.focus(); }, 80);
  }
  function pinSeguroBien() { guardar('mf-pinint', null); var f = pinSeguroOk; pinSeguroOk = null; cerrarCapaSegura(); if (f) f(); }
  function pinSeguroMal(msg) {
    var b = leerJSONSeguro('mf-pinint') || { n: 0 }; b.n = (b.n || 0) + 1;
    if (b.n >= 5) { b.hasta = Date.now() + 5 * 60000; b.n = 0; }
    guardar('mf-pinint', JSON.stringify(b));
    var hasta = bloqueoPin();
    $('ps-msg').textContent = hasta ? 'Demasiados intentos. Esperá 5 minutos.' : (msg || 'PIN incorrecto');
    if (hasta) { $('ps-pin').disabled = true; $('ps-ok').disabled = true; }
    $('ps-pin').value = '';
  }
  function verificarPinSeguro() {
    if (bloqueoPin()) return;
    var pin = val('ps-pin');
    if (!/^\d{4,6}$/.test(pin)) { $('ps-msg').textContent = 'El PIN tiene de 4 a 6 números.'; return; }
    var b = $('ps-ok'); b.disabled = true; $('ps-msg').textContent = 'Verificando…';
    llamar('verificarPIN', [pin]).then(function (tok) {
      token = tok; guardar('mf-ses', tok, sessionStorage); recordarPinLocal(pin); b.disabled = false; pinSeguroBien();
    }, function (e) {
      b.disabled = false;
      if (e && e.red || /conexi|Google tard|Respuesta inesperada|CLAVE_INVALIDA/.test(e && e.message || '')) {   // sin servidor: se revisa con la copia cifrada del teléfono
        return verificarPinLocal(pin).then(function (si) { if (si) pinSeguroBien(); else pinSeguroMal(guardado('mf-pinloc', '') ? 'PIN incorrecto' : 'Sin conexión y este teléfono todavía no tiene el PIN guardado. Usá la huella o probá con internet.'); });
      }
      pinSeguroMal(e && e.message);
    });
  }
  function huellaSegura() {
    var h = huellaLocal(); if (!h) return;
    navigator.credentials.get({ publicKey: {
      challenge: aleatorio(32), rpId: location.hostname, timeout: 60000, userVerification: 'required',
      allowCredentials: [{ type: 'public-key', id: deB64(h.cred), transports: ['internal', 'hybrid'] }]
    } }).then(function () { pinSeguroBien(); }, function (e) { if (e && e.name !== 'NotAllowedError') $('ps-msg').textContent = e.message || String(e); });
  }
  // El PIN nunca se guarda: solo una huella digital (PBKDF2 con sal) para poder revisarlo sin internet
  function derivarPin(pin, sal) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('sin crypto'));
    return crypto.subtle.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: sal, iterations: 150000, hash: 'SHA-256' }, k, 256);
    }).then(function (bits) { return aB64(bits); });
  }
  function recordarPinLocal(pin) {
    var sal = aleatorio(16);
    derivarPin(pin, sal).then(function (h) { guardar('mf-pinloc', JSON.stringify({ s: aB64(sal), h: h })); }, function () { /* sin crypto: no se guarda */ });
  }
  function verificarPinLocal(pin) {
    var x = leerJSONSeguro('mf-pinloc');
    if (!x || !x.s || !x.h) return Promise.resolve(false);
    return derivarPin(pin, deB64(x.s)).then(function (h) { return h === x.h; }, function () { return false; });
  }

  // ------------------------------------------------------------ arranque
  // ==================================================================== v2.14 (#58d) BANCOS QUE SE LEEN
  function bancosCfg() { return (AJ && AJ.bancosCfg) || null; }
  function correosBancoMes(nombre) {
    var n = sinTildes(String(nombre || '')).toLowerCase(), m0 = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    return D.movimientos.filter(function (m) {
      if (m.origen !== 'Correo' || new Date(m.fecha) < m0) return false;
      var c = cuentaPorNombre(m.cuenta), b = sinTildes(String(c && c.banco || m.cuenta || '')).toLowerCase();
      return b && (b.indexOf(n) >= 0 || n.indexOf(b) >= 0);
    }).length;
  }
  function formBancos() {
    var l = bancosCfg();
    if (!l) return toast('Para esto hay que actualizar el servidor (Codigo.gs) a la versión 2.14.', 5000);
    abrir('<h2>🏦 Bancos que se leen</h2><div class="suave">La app lee los avisos de compra que te mandan estos correos. Apagá uno para pausarlo sin borrarlo.</div>' +
      (l.length ? '<div class="caja sinpad" style="margin-top:10px">' + l.map(function (b) {
        var n = correosBancoMes(b.nombre);
        return '<div class="cl-fila' + (b.activo ? '' : ' off') + '"><span class="ico-cat" style="width:34px;height:34px;font-size:16px;background:var(--linea);flex-shrink:0">🏦</span>' +
          '<button class="cl-nom" onclick="App.formBanco(' + b.fila + ')"><b>' + esc(b.nombre || 'Banco') + '</b><span class="suave chico">' + (b.pendiente ? '<span class="naranja">falta el correo · tocá para ponerlo</span>' : esc(b.correo) + ' · ' + (b.activo ? n + ' este mes' : 'pausado')) + '</span></button>' +
          (b.pendiente ? '' : interruptor('bk-sw-' + b.fila, b.activo, 'App.bancoActivo(' + b.fila + ',this.checked,this)', (b.activo ? 'Pausar ' : 'Activar ') + b.nombre)) + '</div>';
      }).join('') + '</div>' : '<div class="caja vacio" style="margin-top:10px">Ningún banco todavía.</div>') +
      '<div class="caja" style="margin-top:10px;gap:4px"><b class="suave chico fuerte">SIEMPRE SE LEEN</b><span class="chico">SINPE Móvil BCR · recibos del préstamo · fondos BCR SAFI · BAC (solo tarjetas de la familia)</span></div>' +
      '<div class="acciones"><button class="btn" onclick="App.formBanco(0)">＋ Agregar banco</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function formBanco(fila) {
    var b = fila ? (bancosCfg() || []).filter(function (x) { return x.fila === fila; })[0] : { nombre: '', correo: '', activo: true };
    if (!b) return formBancos();
    abrir('<h2>' + (fila ? '🏦 ' + esc(b.nombre) : '＋ Agregar banco') + '</h2>' +
      '<label class="campo"><span>Nombre</span><input id="bk-nom" value="' + esc(b.nombre) + '" placeholder="Ej. Banco Nacional"></label>' +
      '<label class="campo"><span>Correo que manda los avisos</span><input id="bk-cor" type="email" inputmode="email" autocapitalize="off" value="' + esc(b.correo) + '" placeholder="alertas@banco.com"></label>' +
      '<div class="suave chico">Lo ves en el remitente de cualquier aviso de compra de ese banco.</div>' +
      '<label class="check"><input type="checkbox" id="bk-act"' + (b.activo !== false || !fila ? ' checked' : '') + '> Leer sus correos</label>' +
      '<div class="acciones"><button class="btn" id="bk-ok" onclick="App.guardarBancoApp(' + (fila || 0) + ')">' + (fila ? 'Guardar' : 'Agregar') + '</button><button class="btn sec" onclick="App.formBancos()">Cancelar</button></div>' +
      (fila ? '<div class="acciones" style="margin-top:0"><button class="btn sec" style="color:var(--rojo)" id="bk-del" onclick="App.quitarBancoApp(' + fila + ')">🗑 Quitar de la lista</button></div>' : ''));
  }
  function guardarBancoApp(fila) {
    var b = { fila: fila || null, nombre: val('bk-nom').trim(), correo: val('bk-cor').trim(), activo: $('bk-act').checked };
    if (!b.nombre) return toast('Falta el nombre del banco.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.correo)) return toast('Revisá el correo (ej. alertas@banco.com).');
    srv('guardarBanco', [b], function (l) { AJ.bancosCfg = l; AJ.bancos = l.filter(function (x) { return x.activo; }).map(function (x) { return x.nombre; }); guardar('mf-aj', JSON.stringify(AJ)); formBancos(); pintar(); toast('✅ ' + b.nombre + (fila ? ' guardado' : ' agregado: desde la próxima revisión se leen sus correos'), 4000); }, $('bk-ok'));
  }
  function bancoActivo(fila, on, el) {
    var b = (bancosCfg() || []).filter(function (x) { return x.fila === fila; })[0]; if (!b) return;
    if (el) el.disabled = true;
    srv('guardarBanco', [{ fila: fila, nombre: b.nombre, correo: b.correo, activo: on }], function (l) { AJ.bancosCfg = l; AJ.bancos = l.filter(function (x) { return x.activo; }).map(function (x) { return x.nombre; }); guardar('mf-aj', JSON.stringify(AJ)); formBancos(); pintar(); toast(on ? '✅ Se leen otra vez los correos de ' + b.nombre : '⏸ ' + b.nombre + ' pausado', 3000); },
      null, function () { if (el) { el.disabled = false; el.checked = !on; } });
  }
  function quitarBancoApp(fila) {
    var b = (bancosCfg() || []).filter(function (x) { return x.fila === fila; })[0]; if (!b) return;
    if (!confirm('¿Quitar ' + b.nombre + ' de la lista? La app deja de leer sus correos (lo ya anotado no cambia).')) return;
    srv('quitarBanco', [fila, { nombre: b.nombre }], function (l) { AJ.bancosCfg = l; AJ.bancos = l.filter(function (x) { return x.activo; }).map(function (x) { return x.nombre; }); guardar('mf-aj', JSON.stringify(AJ)); formBancos(); pintar(); toast('Quitado', 2500); }, $('bk-del'));
  }

  // ==================================================================== v2.14 (#58e) RECURRENTES
  function claveRec(r, f) { return 'REC-' + f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + r.fila; }
  function recAnotada(r) { var k = claveRec(r, hoy); return D.movimientos.some(function (m) { return m.autorizacion === k; }); }
  function recProxima(r) {
    var d = function (y, m) { return new Date(y, m, Math.min(r.dia, new Date(y, m + 1, 0).getDate())); };
    var este = d(hoy.getFullYear(), hoy.getMonth());
    return recAnotada(r) || este < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) ? d(hoy.getFullYear(), hoy.getMonth() + 1) : este;
  }
  function formRecurrentes() {
    if (!D.recurrentes) return toast('Para esto hay que actualizar el servidor (Codigo.gs) a la versión 2.14.', 5000);
    var l = D.recurrentes.slice().sort(function (a, b) { return (b.activo - a.activo) || a.dia - b.dia; });
    abrir('<h2>🔁 Recurrentes</h2><div class="suave">Cobros fijos que no llegan por correo: la app los anota sola el día que toca (a las 6 a.m.).</div>' +
      (l.length ? '<div class="caja sinpad" style="margin-top:10px">' + l.map(function (r) {
        var c = r.cuenta ? etiquetaCuenta(r.cuenta) : '';
        return '<div class="cl-fila' + (r.activo ? '' : ' off') + '"><span class="ico-cat" style="width:34px;height:34px;font-size:16px;background:var(--linea);flex-shrink:0">' + iconoSobre(r.descripcion + ' ' + r.categoria) + '</span>' +
          '<button class="cl-nom" onclick="App.formRecurrente(' + r.fila + ')"><b>' + esc(r.descripcion) + '</b><span class="suave chico">' + din(r.monto, r.moneda) + ' · día ' + r.dia + (c ? ' · ' + esc(c) : '') + (r.activo ? (recAnotada(r) ? ' · ✓ ' + MESES[hoy.getMonth()] : '') : ' · pausado') + '</span></button>' +
          interruptor('rc-sw-' + r.fila, r.activo, 'App.recurrenteActivo(' + r.fila + ',this.checked)', (r.activo ? 'Pausar ' : 'Activar ') + r.descripcion) + '</div>';
      }).join('') + '</div>' : '<div class="caja vacio" style="margin-top:10px">Ninguno todavía. Ej. alquiler, colegio, una suscripción que se paga sin aviso del banco.</div>') +
      '<div class="acciones"><button class="btn" onclick="App.formRecurrente(0)">＋ Nuevo recurrente</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function formRecurrente(fila) {
    var r = fila ? (D.recurrentes || []).filter(function (x) { return x.fila === fila; })[0] : { descripcion: '', monto: '', moneda: 'CRC', cuenta: '', dia: hoy.getDate(), categoria: '', sobre: '', activo: true };
    if (!r) return formRecurrentes();
    var ctas = D.cuentas.filter(function (c) { return c.activa || c.nombre === r.cuenta; }).map(function (c) { return c.nombre; });
    var sobres = (D.sobres || []).map(function (x) { return x.nombre; });
    var prox = fila && r.activo ? recProxima(r) : null;
    abrir('<h2>🔁 ' + (fila ? esc(r.descripcion) : 'Nuevo recurrente') + '</h2>' +
      '<label class="campo"><span>Descripción</span><input id="rc-des" value="' + esc(r.descripcion) + '" placeholder="Ej. Alquiler bodega"></label>' +
      '<div class="dos"><label class="campo"><span>Monto</span><input id="rc-mon" data-dinero inputmode="decimal" value="' + (r.monto === '' ? '' : String(r.monto).replace('.', ',')) + '"></label>' +
      '<label class="campo"><span>Moneda</span><select id="rc-mo"><option value="CRC"' + (r.moneda !== 'USD' ? ' selected' : '') + '>₡</option><option value="USD"' + (r.moneda === 'USD' ? ' selected' : '') + '>$</option></select></label></div>' +
      '<div class="dos"><label class="campo"><span>Día del mes</span><input id="rc-dia" type="number" min="1" max="31" value="' + r.dia + '"></label>' +
      '<label class="campo"><span>Tarjeta / cuenta</span><select id="rc-cta"><option value="">—</option>' + opciones(ctas, r.cuenta) + '</select></label></div>' +
      '<div class="dos"><label class="campo"><span>Categoría</span><select id="rc-cat"><option value="">—</option>' + opciones(D.categorias || [], r.categoria) + '</select></label>' +
      '<label class="campo"><span>Sobre</span><select id="rc-sob"><option value="">ninguno</option>' + opciones(sobres, r.sobre) + '</select></label></div>' +
      '<label class="check"><input type="checkbox" id="rc-act"' + (r.activo ? ' checked' : '') + '> Activo (se anota solo cada mes)</label>' +
      '<div class="suave chico" style="margin-top:6px">' + (prox ? (!recAnotada(r) && r.dia < hoy.getDate() ? 'La de ' + MESES[hoy.getMonth()] + ' se anota mañana a las 6 a.m.' : 'Próxima: ' + fechaCorta(prox.toISOString()) + (recAnotada(r) ? ' · ya se anotó la de ' + MESES[hoy.getMonth()] + ' ✓' : '')) : 'Si el día ya pasó este mes, se anota mañana a las 6 a.m.') + '</div>' +
      '<div class="acciones"><button class="btn" id="rc-ok" onclick="App.guardarRecurrenteApp(' + (fila || 0) + ')">Guardar</button><button class="btn sec" onclick="App.formRecurrentes()">Cancelar</button></div>' +
      (fila ? '<div class="acciones" style="margin-top:0"><button class="btn sec" style="color:var(--rojo)" id="rc-del" onclick="App.borrarRecurrenteApp(' + fila + ')">🗑 Borrar</button></div>' : ''));
  }
  function guardarRecurrenteApp(fila) {
    var r = { fila: fila || null, descripcion: val('rc-des').trim(), monto: C.leerNumero(val('rc-mon')), moneda: val('rc-mo'), dia: parseInt(val('rc-dia'), 10) || 0,
      cuenta: val('rc-cta'), categoria: val('rc-cat'), sobre: val('rc-sob'), activo: $('rc-act').checked };
    if (!r.descripcion) return toast('Falta la descripción.');
    if (!(r.monto > 0)) return toast('Falta el monto.');
    if (r.dia < 1 || r.dia > 31) return toast('El día del mes va de 1 a 31.');
    srv('guardarRecurrente', [r], function (f) {
      r.fila = f; D.recurrentes = (D.recurrentes || []).filter(function (x) { return x.fila !== f; }).concat([r]);
      guardarCache(JSON.stringify(D)); formRecurrentes(); pintar(); toast('✅ ' + r.descripcion + ' guardado', 2500);
    }, $('rc-ok'));
  }
  function recurrenteActivo(fila, on) {
    var r = (D.recurrentes || []).filter(function (x) { return x.fila === fila; })[0]; if (!r) return;
    var n = Object.assign({}, r, { activo: on });
    srv('guardarRecurrente', [n], function () { r.activo = on; guardarCache(JSON.stringify(D)); formRecurrentes(); toast(on ? '✅ ' + r.descripcion + ' activo' : '⏸ ' + r.descripcion + ' pausado', 2500); }, null, function () { formRecurrentes(); });
  }
  function borrarRecurrenteApp(fila) {
    var r = (D.recurrentes || []).filter(function (x) { return x.fila === fila; })[0]; if (!r) return;
    if (!confirm('¿Borrar "' + r.descripcion + '"? Lo que ya se anotó en Movimientos se queda.')) return;
    srv('eliminarRecurrente', [fila, { descripcion: r.descripcion }], function () { D.recurrentes = D.recurrentes.filter(function (x) { return x.fila !== fila; }); guardarCache(JSON.stringify(D)); formRecurrentes(); toast('Borrado', 2500); }, $('rc-del'));
  }

  // ==================================================================== v2.14 (#58f) MIS SOBRES: saldo inicial y archivar
  var MSF = { arch: false };
  function cero(n) { return Math.abs(Number(n) || 0) < 0.5; }
  function formMisSobres(arch) {
    if (arch !== undefined) MSF.arch = !!arch;
    var act = SB().lista, ar = D.sobresArch || [];
    abrir('<h2>✉ Mis sobres</h2><div class="suave">Tocá un sobre para cambiar su saldo inicial, reparto o meta. Los que ya no usás se archivan (con saldo en ₡0); los que nunca se usaron se pueden eliminar.</div>' +
      '<div class="chips" style="margin-top:10px">' + chipRev('Activos · ' + act.length, 'App.formMisSobres(false)', !MSF.arch) + chipRev('Archivados · ' + ar.length, 'App.formMisSobres(true)', MSF.arch) + '</div>' +
      (MSF.arch ? (ar.length ? '<div class="caja sinpad" style="margin-top:10px">' + ar.map(function (s) {
        return '<div class="cl-fila off"><span class="ico-cat" style="width:34px;height:34px;font-size:16px;background:var(--linea);flex-shrink:0">' + iconoSobre(s.nombre) + '</span><span class="cl-nom" style="cursor:default"><b>' + esc(nomSobre(s.nombre)) + '</b><span class="suave chico">archivado · saldo ' + din(0, s.moneda) + '</span></span>' +
          '<button class="btn sec chico" style="width:auto;padding:8px 12px" id="ms-ar-' + s.fila + '" onclick="App.archivarSobreApp(' + s.fila + ',false)">Activar</button>' +
          (porQueNoEliminar(s) ? '' : '<button class="btn sec peligro chico" style="width:auto;padding:8px 12px" aria-label="Eliminar" onclick="App.eliminarSobreApp(' + s.fila + ',this)">🗑</button>') + '</div>';
      }).join('') + '</div>' : '<div class="caja vacio" style="margin-top:10px">Ninguno archivado.</div>')
        : '<div class="caja sinpad" style="margin-top:10px">' + act.map(function (s, i) {
          return '<div class="cl-fila"><span class="ico-cat" style="width:34px;height:34px;font-size:16px;background:var(--linea);flex-shrink:0">' + iconoSobre(s.nombre) + '</span>' +
            '<button class="cl-nom" onclick="App.formSobre(' + i + ',true)"><b>' + esc(nomSobre(s.nombre)) + '</b><span class="suave chico">saldo ' + din(s.saldo, s.moneda) + (s.asignado ? ' · ' + din(s.asignado, s.moneda) + ' al mes' : '') + (s.saldoInicial ? ' · inicial ' + din(s.saldoInicial, s.moneda) : '') + '</span></button><span class="flecha">›</span></div>';
        }).join('') + '</div>') +
      '<div class="acciones"><button class="btn" onclick="App.formSobre()">＋ Nuevo sobre</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function archivarSobreApp(fila, si) {
    var s = si ? SB().lista.filter(function (x) { return x.fila === fila; })[0] : (D.sobresArch || []).filter(function (x) { return x.fila === fila; })[0];
    if (!s) return;
    if (si && !cero(s.saldo)) return toast('Para archivarlo, el saldo tiene que estar en ' + din(0, s.moneda) + ' (pasalo a otro sobre primero).', 5000);
    if (si && !confirm('¿Archivar ' + nomSobre(s.nombre) + '? Deja de salir en el reparto y en las listas. Se puede volver a activar.')) return;
    srv('archivarSobre', [fila, si], function () {
      var x = (D.sobres || []).concat(D.sobresArch || []).filter(function (z) { return z.fila === fila; })[0];
      if (x) { x.archivado = si; if (si) x.asignado = 0; }
      limpiarD(D); sbMemo = null; guardarCache(JSON.stringify(D));
      formMisSobres(!si ? false : MSF.arch); pintar(); toast(si ? '📦 ' + nomSobre(s.nombre) + ' archivado' : '✅ ' + nomSobre(s.nombre) + ' activo otra vez (poné su reparto)', 3500);
    }, $(si ? 'ms-arch' : 'ms-ar-' + fila));
  }

  // ==================================================================== v2.14 (#58g) SUBCUENTAS DE FONDOS: archivar
  function archivarFondoApp(fila, si) {
    var f = si ? FD().lista.filter(function (x) { return x.fila === fila; })[0] : (D.fondosArch || []).filter(function (x) { return x.fila === fila; })[0];
    if (!f) return;
    if (si && !cero(f.saldo)) return toast('Para archivarla, el saldo tiene que estar en ' + din(0, f.moneda) + ' (retirala o pasala a otra primero).', 5000);
    if (si && !confirm('¿Archivar "' + f.nombre + '"? Se quita de Fondos, del presupuesto y de la lista para aportar. Sus aportes viejos se quedan en el historial.')) return;
    srv('archivarFondo', [fila, si], function () {
      var x = (D.fondos || []).concat(D.fondosArch || []).filter(function (z) { return z.fila === fila; })[0];
      if (x) x.archivada = si;
      limpiarD(D); guardarCache(JSON.stringify(D)); cerrar(); pintar(); toast(si ? '📦 ' + f.nombre + ' archivada' : '✅ ' + f.nombre + ' activa otra vez', 3000);
    }, $(si ? 'fo-arch' : 'fo-ar-' + fila));
  }

  // ==================================================================== v2.14 (#59) AJUSTES ORDENADO
  function formTipoCambio() {
    abrir('<h2>💱 Tipo de cambio de referencia</h2><label class="campo"><span>Colones por $1</span><input id="tc-n" data-dinero inputmode="decimal" value="' + String(D.tipoCambio || '').replace('.', ',') + '"></label>' +
      '<div class="suave chico">Se usa para sumar dólares y colones en Inicio y en el presupuesto. Se guarda en la hoja por vos.</div>' +
      '<div class="acciones"><button class="btn" id="tc-ok" onclick="App.guardarTipoCambioApp()">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarTipoCambioApp() {
    var n = C.leerNumero(val('tc-n'));
    if (!(n >= 100 && n <= 2000)) return toast('Escribí cuántos colones vale $1 (ej. 505).');
    srv('guardarTipoCambio', [n], function (x) { D.tipoCambio = x; guardarCache(JSON.stringify(D)); hecho('✅ Tipo de cambio: ' + din(x, 'CRC') + ' por $1'); }, $('tc-ok'));
  }
  function urlCorta(u) { u = String(u || '').replace(/^https:\/\/script\.google\.com\/macros\/s\/(.{6}).*(.{6})\/exec$/, '…$1…$2/exec'); return u.length > 34 ? '…' + u.slice(-26) : u; }
  function formConexionGoogle() {
    var cx = conexion();
    abrir('<h2>🔗 Conexión con Google</h2><div class="caja" style="gap:4px;margin-top:6px"><span class="suave chico">Servidor (Apps Script) · versión ' + esc(AJ.version) + '</span><b style="font-size:13px;word-break:break-all">' + esc(urlCorta(cx.url)) + '</b></div>' +
      '<div class="suave chico" style="margin-top:8px">Cambiala solo si publicaste el servidor de nuevo (URL nueva) o cambiaste la clave.</div>' +
      '<div class="acciones"><button class="btn" onclick="App.cambiarConexion()">Cambiar URL o clave</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  /** Chips "De aquí salen los pagos de…" en el formulario de una cuenta de ahorros. */
  function chipsOrigen(nombre) {
    var o = ORIG(), roles = [['principal', '⭐ Principal'], ['tarjetas', '💳 Tarjetas'], ['prestamo', '🏠 Préstamo'], ['fondos', '📈 Fondos']];
    return '<div class="caja" style="background:var(--fondo);gap:6px;margin-top:10px"><b class="suave chico fuerte">DE AQUÍ SALEN LOS PAGOS DE</b><div class="chips" id="c-orig">' + roles.map(function (r) {
      return '<button type="button" class="chip' + (o[r[0]] === nombre ? ' on' : '') + '" data-rol="' + r[0] + '" onclick="this.classList.toggle(\'on\')">' + r[1] + '</button>';
    }).join('') + '</div><span class="suave chico">Solo una cuenta puede tener cada uno. Principal: salario, SINPE y lo que no tiene cuenta. <a href="#" onclick="App.formOrigenes();return false" style="color:var(--acento)">Cada tarjeta por separado ›</a></span></div>';
  }
  function guardarChipsOrigen(nombreViejo, nombre) {
    var cont = $('c-orig'); if (!cont) return;
    var o = ORIG(), act = PREFS().origenes || {}, nuevo = Object.assign({ principal: o.principal, tarjetas: o.tarjetas, prestamo: o.prestamo, fondos: o.fondos }, act), cambio = false;   // porTarjeta: solo lo que ya estaba guardado
    Array.prototype.forEach.call(cont.querySelectorAll('[data-rol]'), function (b) {
      var rol = b.getAttribute('data-rol'), on = b.classList.contains('on'), era = o[rol] === nombreViejo;
      if (on && (!era || nombreViejo !== nombre)) { nuevo[rol] = nombre; cambio = true; }
      else if (!on && era) toast('Para quitarle "' + rol + '" a esta cuenta, marcalo en otra cuenta.', 4000);
    });
    if (cambio) guardarPrefs({ origenes: nuevo }, 'De dónde salen los pagos');
  }

  // ==================================================================== v2.14 (#61) AL ABRIR: TODO AL DÍA SOLO
  // Al abrir o volver a la app: se ven al instante los datos guardados (un poco grises) y por detrás, en paralelo:
  //  1) abrirApp: ¿hay PIN? + datos (o "sin cambios" si nada cambió) en UNA llamada
  //  2) revisarAlAbrir: los correos nuevos del banco (si pasaron más de 2 min desde la última revisión)
  var MAX_EDAD_DATOS = 6 * 3600000;   // datos de más de 6 h: se traen completos aunque la marca sea la misma
  var NUEVAS = {}, nuevasHasta = 0, sincAbierta = false, revLocal = 0;
  function marcaLocal() {
    if (!D || !D.marca || cola.length) return '';
    return Date.now() - Number(guardado('mf-cache-t', '0')) < MAX_EDAD_DATOS ? D.marca : '';
  }
  /** v2.31.0 (#95): versión de los ajustes que tiene este aparato (si en Google es otra, abrirApp los manda) */
  function ajVerLocal() { var a = ajYa(); return a && a.ver ? String(a.ver) : ''; }
  function ponerAjustes(aj) {
    if (!aj) return;
    AJ = aj; pinActivo = AJ.pinActivo;
    if (D) D.ajustes = AJ;
    cola.forEach(function (it) { if (it.accion === 'guardarPreferencias' || it.accion === 'guardarServicios') { try { APLICAR[it.accion](it.args, it); } catch (e) { /* nada */ } } });   // lo que todavía no llegó a Google
    guardar('mf-aj', JSON.stringify(AJ)); if (D) guardarCache(JSON.stringify(D));
    sbMemo = null;
  }
  function esNueva(m) { return !!(m && m.fila && NUEVAS[m.fila] && Date.now() < nuevasHasta); }
  /** Compara los datos de antes con los que llegaron: lo que entró por correo (o recurrente) se marca NUEVA. */
  var nuevasSinc = [];
  function marcarNuevas(previo, d) {
    if (!previo || !previo.movimientos || !d || !d.movimientos) return;
    var habia = {}, max = 0;
    previo.movimientos.forEach(function (m) { if (m.fila) { habia[m.fila] = true; if (m.fila > max) max = m.fila; } });
    var nuevas = d.movimientos.filter(function (m) { return m.fila && !habia[m.fila] && m.fila > max - 50 && /^(Correo|Recurrente)$/.test(m.origen || ''); });
    if (!nuevas.length) return;
    if (Date.now() >= nuevasHasta) NUEVAS = {};
    nuevas.forEach(function (m) { NUEVAS[m.fila] = 1; });
    nuevasHasta = Date.now() + 30 * 60000;   // la etiqueta NUEVA se ve 30 min
    nuevasSinc = nuevasSinc.concat(nuevas);
    avisoNuevas(nuevasSinc);
  }
  function avisoNuevas(lista) {
    var e = $('aviso-nuevas'); if (!e) { e = document.createElement('div'); e.id = 'aviso-nuevas'; e.className = 'aviso-nuevas'; document.body.appendChild(e); }
    var n = lista.length, compras = lista.filter(function (m) { return m.tipo !== 'Ingreso'; }).length === n;
    var det = lista.slice(0, 2).map(function (m) { return esc(nombreBonito(m.comercio) || m.tipo) + ' ' + din(m.monto, m.moneda); }).join(' · ') + (n > 2 ? ' · y ' + (n - 2) + ' más' : '');
    e.innerHTML = '<span class="an-ico">📬</span><span class="an-c"><b>' + n + ' ' + (compras ? (n === 1 ? 'compra nueva' : 'compras nuevas') : (n === 1 ? 'movimiento nuevo' : 'movimientos nuevos')) + ' del banco</b><span>' + det + '</span></span>' +
      '<button class="an-ver" onclick="App.verNuevas()">Ver</button><button class="an-x" aria-label="Cerrar" onclick="App.cerrarNuevas()">✕</button>';
    e.classList.add('ver');
    clearTimeout(avisoNuevas._t); avisoNuevas._t = setTimeout(cerrarNuevas, 8000);
  }
  function cerrarNuevas() { var e = $('aviso-nuevas'); if (e) e.classList.remove('ver'); }
  function verNuevas() { cerrarNuevas(); cerrar(); ir('movimientos'); }
  /** Píldora de arriba: 'rev' (girando) · 'ok' · 'nuevas' · 'off'. Se esconde sola. */
  function pildora(tipo, texto, ms) {
    var e = $('pildora'); if (!e) { e = document.createElement('div'); e.id = 'pildora'; e.className = 'pildora'; e.setAttribute('role', 'status'); document.body.appendChild(e); }
    clearTimeout(pildora._t);
    if (!tipo) { e.classList.remove('ver'); return; }
    e.className = 'pildora ver p-' + tipo; e.textContent = texto;
    if (ms) pildora._t = setTimeout(function () { e.classList.remove('ver'); }, ms);
  }
  function edadDatos() { var t = Number(guardado('mf-cache-t', '0')); return t ? hace(new Date(t).toISOString()) : 'antes'; }

  function sincronizarApertura(inicial, mostrado) {
    if (sincAbierta) return; sincAbierta = true;
    var n0 = envios, falla = null, pendientes = 2, nuevosServidor = 0, termino = false;
    nuevasSinc = [];
    var revisar = Date.now() - revLocal > 2 * 60000;
    if (revisar) revLocal = Date.now();
    if (D) document.body.classList.add('datos-viejos');
    if (D) pildora('rev', revisar ? 'Revisando correos…' : 'Actualizando…');
    function listo() {
      if (--pendientes > 0 || termino) return;
      termino = true; sincAbierta = false;
      document.body.classList.remove('datos-viejos');
      if (falla) { if (D) pildora('off', '⚠ Sin conexión · datos de ' + edadDatos(), 5000); return; }
      if (nuevasSinc.length) pildora('nuevas', '✓ ' + nuevasSinc.length + ' ' + (nuevasSinc.length === 1 ? 'compra nueva' : 'compras nuevas'), 3000);
      else pildora('ok', '✓ Al día · hace un momento', 2000);
    }
    function traerDatos(marca, despues) {
      return llamar('abrirApp', [marca, ajVerLocal()]).then(function (r) {
        pinActivo = r.acceso.pinActivo; guardar('mf-pinactivo', pinActivo ? 'si' : 'no');
        if (r.acceso.pinLargo) recordarLargo(r.acceso.pinLargo);
        if (r.bloqueado) { termino = true; sincAbierta = false; document.body.classList.remove('datos-viejos'); pildora(null); if (!$('bloqueo').classList.contains('ver')) bloquear(); return 'bloqueado'; }
        if (r.ultimaRevision) { AJ.ultimaRevision = r.ultimaRevision; guardar('mf-aj', JSON.stringify(AJ)); }
        if (r.sinCambios) {
          if (r.ajustes) ponerAjustes(r.ajustes);   // v2.31.0 (#95): otro aparato cambió ajustes o lo revisado
          if (D) { D.hoy = r.hoy; hoy = new Date(r.hoy); guardarCache(JSON.stringify(D)); guardar('mf-cache-t', String(Date.now())); }
          $('cargando').style.display = 'none';
          if (escribiendo()) pintarPendiente = true; else pintar();
        } else if (!(n0 !== envios && D)) aplicarDatos(r.datos);
        if (despues) despues();
      });
    }
    traerDatos(marcaLocal()).then(function (x) { if (x !== 'bloqueado') listo(); }, function (e) {
      var m = e.message || String(e);
      if (/Acción desconocida/.test(m)) { termino = true; sincAbierta = false; document.body.classList.remove('datos-viejos'); pildora(null); return arranqueViejo(mostrado); }   // servidor viejo
      termino = true; sincAbierta = false; document.body.classList.remove('datos-viejos');
      if (m.indexOf('CLAVE_INVALIDA') >= 0) { pildora(null); return mostrarConexion('La clave no es correcta.'); }
      if (D) { pildora('off', '⚠ Sin conexión · datos de ' + edadDatos(), 6000); return; }
      sinConexionInicio(m);
    });
    if (!revisar) { listo(); return; }
    llamarDirecto('revisarAlAbrir', []).then(function (x) {
      nuevosServidor = (x && (x.compras || 0) + (x.pagos || 0) + (x.revisar || 0)) || 0;
      if (!nuevosServidor || termino) return listo();
      // entraron compras: cuando termine la primera llamada, se traen los datos otra vez (con la marca vieja → vienen completos)
      var esperar = function () {
        if (pendientes > 1) return setTimeout(esperar, 200);
        if (termino || !token && pinActivo) return listo();
        traerDatos(D && D.marca || '').then(function () { listo(); }, function () { listo(); });
      };
      esperar();
    }, function () { listo(); });
  }
  // ==================================================================== v2.22.0 (#78 A + E) AVISOS AL INSTANTE Y VARIOS DISPOSITIVOS
  // A) El servidor manda cada compra del correo por Firebase Cloud Messaging; sw.js la guarda (caché mf-cfg → ./__push)
  //    y aquí se une a los datos al abrir (o en vivo si la app está abierta): se ve sin esperar a Google.
  var FB_CFG = { apiKey: 'AIzaSyCMxSVEcTd24pPul5zwOR8ZhsLEa9LDcPs', authDomain: 'mis-finanzas-516512.firebaseapp.com', projectId: 'mis-finanzas-516512',
    storageBucket: 'mis-finanzas-516512.firebasestorage.app', messagingSenderId: '236494239035', appId: '1:236494239035:web:2c984f02dfb75ff840f31e' };
  var FB_VAPID = 'BOM4d2xJYlXkMFuAV6ndgGSv_kOnWR5i4ikW3yrhhT1BiRjQUfVTN0F7Tclebo-3nhnyQM80_1irsvBQZHvBTlY';
  var FB_SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  function fbMensajeria() {
    if (window.firebase && window.firebase.messaging) return Promise.resolve(window.firebase.messaging());
    return cargarScript(FB_SDK + 'firebase-app-compat.js').then(function () { return cargarScript(FB_SDK + 'firebase-messaging-compat.js'); })
      .then(function () { if (!window.firebase.apps.length) window.firebase.initializeApp(FB_CFG); return window.firebase.messaging(); });
  }
  function idDispositivo() { var id = guardado('mf-disp-id', ''); if (!id) { id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); guardar('mf-disp-id', id); } return id; }
  function nombreDispositivo() {
    var u = navigator.userAgent || '';
    if (/SM-F9\d\d/.test(u)) return 'Samsung Fold'; if (/Android/.test(u)) return Math.min(screen.width, screen.height) < 700 || /Mobile/.test(u) ? 'Teléfono Android' : 'Tablet Android';
    if (/iPhone/.test(u)) return 'iPhone'; if (/iPad/.test(u)) return 'iPad'; if (/Windows/.test(u)) return 'Compu Windows'; if (/Mac OS/.test(u)) return 'Mac'; return 'Compu';
  }
  function pushSoportado() { return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window; }
  function pushActivo() { return guardado('mf-push', '') === 'si' && pushSoportado() && Notification.permission === 'granted'; }
  function pedirTokenPush() {
    return navigator.serviceWorker.ready.then(function (reg) {
      return fbMensajeria().then(function (m) { return m.getToken({ vapidKey: FB_VAPID, serviceWorkerRegistration: reg }); });
    }).then(function (tok) { if (!tok) throw new Error('Firebase no dio el código de este dispositivo.'); return tok; });
  }
  function activarPush(b) {
    if (!pushSoportado()) return toast('Este navegador no permite avisos al instante.', 4000);
    if (b) b.disabled = true;
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') throw new Error('No diste permiso de notificaciones. Activalo en el candado 🔒 de la barra de direcciones → Notificaciones → Permitir.');
      return pedirTokenPush();
    }).then(function (tok) {
      guardar('mf-push-token', tok); guardar('mf-push-t', String(Date.now()));
      return llamar('registrarDispositivo', [{ id: idDispositivo(), token: tok, nombre: nombreDispositivo(), sonido: true }]);
    }).then(function (l) {
      guardar('mf-push', 'si'); if (ajYa()) { AJ.dispositivos = l; guardar('mf-aj', JSON.stringify(AJ)); }
      toast('✅ Avisos al instante activados en este dispositivo', 3000); formPush();
    }).catch(function (e) { if (b) b.disabled = false; toast('⚠ ' + (e.message || e), 7000); });
  }
  /** Una vez al día: si Firebase cambió el código de este dispositivo, se vuelve a registrar */
  function refrescarTokenPush() {
    if (!pushActivo() || Date.now() - Number(guardado('mf-push-t', '0')) < 86400000) return;
    guardar('mf-push-t', String(Date.now()));
    pedirTokenPush().then(function (tok) {
      if (tok === guardado('mf-push-token', '')) return;
      guardar('mf-push-token', tok);
      return llamar('registrarDispositivo', [{ id: idDispositivo(), token: tok, nombre: nombreDispositivo(), sonido: miDispositivo().sonido !== false }]);
    }).catch(function () { /* la próxima vez */ });
  }
  function miDispositivo() { return ((ajYa() && AJ.dispositivos) || []).filter(function (d) { return d.id === idDispositivo(); })[0] || {}; }
  function desactivarPush(b) {
    srv('quitarDispositivo', [idDispositivo()], function (l) {
      guardar('mf-push', null); guardar('mf-push-token', null); if (ajYa()) { AJ.dispositivos = l; guardar('mf-aj', JSON.stringify(AJ)); }
      try { if (window.firebase && window.firebase.messaging) window.firebase.messaging().deleteToken(); } catch (e) { }
      toast('Avisos al instante apagados en este dispositivo', 3000); formPush();
    }, b);
  }
  function quitarOtroDispositivo(id, b) { srv('quitarDispositivo', [id], function (l) { if (ajYa()) { AJ.dispositivos = l; guardar('mf-aj', JSON.stringify(AJ)); } formPush(); }, b); }
  function sonidoPush(on) { srv('sonidoDispositivo', [idDispositivo(), !!on], function (l) { if (ajYa()) { AJ.dispositivos = l; guardar('mf-aj', JSON.stringify(AJ)); } toast(on ? '🔔 Con sonido' : '🔕 Silencioso: llega sin sonido', 2000); }); }
  function probarPush(b) { srv('probarPush', [idDispositivo()], function () { toast('Listo: en unos segundos te tiene que llegar “Aviso de prueba ₡1.234”', 5000); }, b); }
  function formPush() {
    var act = pushActivo(), yo = miDispositivo(), lista = (ajYa() && AJ.dispositivos) || [];
    var perm = pushSoportado() ? Notification.permission : 'no';
    abrir('<h2>📲 Avisos al instante</h2><div class="suave">Cuando llega el correo del banco, el servidor te manda la compra a este dispositivo: te avisa en la barra y al abrir la app ya está, sin esperar.</div>' +
      (act ? '<div class="caja" style="margin-top:12px"><div class="fila"><b>✅ Activados en este ' + esc(yo.nombre || nombreDispositivo()) + '</b></div>' +
          '<div class="opcion" style="padding:6px 0"><span class="cuerpo"><span class="nombre" style="display:block">Con sonido</span><span class="det" style="display:block">Apagalo en la compu si no querés que suene en las dos</span></span>' + interruptor('push-son', yo.sonido !== false, 'App.sonidoPush(this.checked)', 'Con sonido') + '</div>' +
          '<div class="dos"><button class="btn sec" onclick="App.probarPush(this)">Probar aviso</button><button class="btn sec" style="color:var(--rojo)" onclick="App.desactivarPush(this)">Apagar aquí</button></div></div>'
        : perm === 'denied' ? '<div class="caja" style="margin-top:12px"><b>🔕 Este navegador tiene bloqueadas las notificaciones de la app.</b><div class="suave chico">Tocá el candado 🔒 de la barra de direcciones (o Ajustes del sitio en Chrome) → Notificaciones → Permitir, y volvé aquí.</div></div>'
        : perm === 'no' ? '<div class="caja" style="margin-top:12px">Este navegador no permite avisos al instante.</div>'
        : '<button class="btn" style="margin-top:12px;width:100%" onclick="App.activarPush(this)">Activar en este dispositivo</button><div class="suave chico" style="margin-top:6px">Te va a preguntar si permitís notificaciones: tocá Permitir.</div>') +
      (lista.length ? '<h3 style="margin-top:16px">Dispositivos con avisos</h3><div class="caja sinpad">' + lista.map(function (d) {
        var yoMismo = d.id === idDispositivo();
        return '<div class="opcion"><span class="cuerpo"><span class="nombre" style="display:block">' + esc(d.nombre) + (yoMismo ? ' · este' : '') + '</span><span class="det" style="display:block">' + (d.sonido !== false ? 'con sonido' : 'silencioso') + ' · desde ' + fechaCorta(d.fecha) + '</span></span>' +
          (yoMismo ? '' : '<button class="btn sec chico" onclick="App.quitarOtroDispositivo(\'' + esc(d.id) + '\',this)">Quitar</button>') + '</div>';
      }).join('') + '</div>' : '') +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  /** Une a los datos las compras que llegaron por aviso push (guardadas por sw.js) */
  var uniendoPush = false;
  function unirPushPendientes() {
    if (uniendoPush || !D || !window.caches) return;
    uniendoPush = true;
    caches.open('mf-cfg').then(function (c) {
      return c.match('./__push').then(function (r) { return r ? r.json() : []; }).then(function (lista) {
        if (!lista || !lista.length) return;
        var nuevas = unirMovsPush(lista);
        return c.delete('./__push').then(function () { if (nuevas.length) avisoNuevas(nuevas); });
      });
    }).catch(function () { }).then(function () { uniendoPush = false; });
  }
  function unirMovsPush(lista) {
    var nuevas = [];
    lista.forEach(function (m) {
      if (!m || !(m.fila > 0) || Date.now() - (m._llego || 0) > 3 * 86400000) return;
      var ya = D.movimientos.some(function (x) { return (m.autorizacion && x.autorizacion === m.autorizacion && Math.abs(x.monto - m.monto) < 0.01) || (x.fila === m.fila && Math.abs(x.monto - m.monto) < 0.01 && x.comercio === m.comercio); });
      if (ya) return;
      var o = Object.assign({}, m); delete o._llego;
      // si en este teléfono esa fila ya la usa otro movimiento (datos viejos), queda como "guardándose" hasta la próxima sincronización
      if (D.movimientos.some(function (x) { return x.fila === o.fila; })) o.fila = -Date.now() - nuevas.length;
      D.movimientos.push(o); nuevas.push(o);
      if (o.fila > 0) NUEVAS[o.fila] = 1;
    });
    if (nuevas.length) {
      nuevasHasta = Date.now() + 30 * 60000;
      guardarCache(JSON.stringify(D));
      if (escribiendo()) pintarPendiente = true; else pintar();
    }
    return nuevas;
  }
  // E) Varios dispositivos: con la app abierta al lado de otra ventana (compu), se pone al día al volver a la ventana y cada 2 min.
  var ultimoRefresco = 0;
  function refrescoLiviano() {
    if (!D || sincAbierta || cola.length || document.hidden || escribiendo() || !conexion().url || $('bloqueo').classList.contains('ver') || navigator.onLine === false) return;
    if ($('velo') && $('velo').classList.contains('abierto')) return;   // con una ventana abierta, después
    if (Date.now() - ultimoRefresco < 60000) return;
    ultimoRefresco = Date.now();
    llamar('abrirApp', [marcaLocal(), ajVerLocal()]).then(function (r) {
      if (!r || r.bloqueado || cola.length) return;
      if (r.sinCambios) { guardar('mf-cache-t', String(Date.now())); if (r.ajustes) { ponerAjustes(r.ajustes); if (escribiendo()) pintarPendiente = true; else pintar(); } return; }
      if (r.datos) aplicarDatos(r.datos);
    }, function () { });
  }
  window.addEventListener('focus', function () { unirPushPendientes(); refrescoLiviano(); });
  setInterval(refrescoLiviano, 120000);
  function sinConexionInicio(m) {
    $('cargando').style.display = 'none';
    $('conexion').innerHTML = '<div class="logo">' + LOGO + '</div><div style="text-align:center;max-width:360px"><b>No se pudo conectar</b><div class="suave" style="margin-top:8px">' + esc(m) + '</div></div>' +
      '<div class="acciones" style="width:100%;max-width:360px"><button class="btn" onclick="location.reload()">Reintentar</button><button class="btn sec" onclick="App.cambiarConexion()">Revisar la conexión</button></div>';
    $('conexion').classList.add('ver');
  }

  function arrancar() {
    // 1) al instante: lo guardado en el teléfono (si hay PIN, primero se pide)
    var cache = leerCache(), pinCache = guardado('mf-pinactivo', 'no') === 'si';
    var mostrado = false;
    if (pinCache && !token) { pinActivo = true; bloquear(); }
    else if (cache) { D = cache; hoy = new Date(); $('cargando').style.display = 'none'; pintar(); mostrado = true; setTimeout(revisarCompartido, 300); unirPushPendientes(); }
    // 2) por detrás: acceso + datos nuevos + correos del banco (v2.14: en paralelo, una llamada para los datos)
    if (pinCache && !token) { revLocal = Date.now(); llamarDirecto('revisarAlAbrir', []).then(function () {}, function () {}); }   // mientras escribís el PIN, Google ya revisa los correos
    sincronizarApertura(true, mostrado);
    setTimeout(refrescarTokenPush, 5000);   // v2.22.0 (#78 A)
  }
  /** Servidor anterior a 2.14: acceso y después los datos. */
  function arranqueViejo(mostrado) {
    llamar('estadoAcceso').then(function (e) {
      pinActivo = e.pinActivo;
      guardar('mf-pinactivo', pinActivo ? 'si' : 'no');
      if (e.pinLargo) recordarLargo(e.pinLargo);
      if (pinActivo && !token) { if (!$('bloqueo').classList.contains('ver')) bloquear(); return; }
      cargar();
    }, function (e) {
      var m = e.message || String(e);
      if (m.indexOf('CLAVE_INVALIDA') >= 0) return mostrarConexion('La clave no es correcta.');
      if (mostrado) return toast('⚠️ Sin conexión: estás viendo los datos guardados en el teléfono.', 6000);
      sinConexionInicio(m);
    });
  }

  // ---- v2.14 · al tocar: la onda nace en el dedo y se queda DENTRO del botón o fila tocada.
  // Color: el acento del tema; si el botón ya está pintado (lleno de color) → claro u oscuro según su letra.
  function rgbDe(c) { var m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; var p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function colorOnda(el) {
    var cs = getComputedStyle(el), bg = rgbDe(cs.backgroundColor);
    if (bg && bg.a > 0.5) {
      var mx = Math.max(bg.r, bg.g, bg.b), mn = Math.min(bg.r, bg.g, bg.b);
      if (mx > 60 && (mx - mn) / mx > 0.35) {   // botón lleno de color
        var t = rgbDe(cs.color) || { r: 0, g: 0, b: 0 };
        var claro = (0.299 * t.r + 0.587 * t.g + 0.114 * t.b) > 150;
        return claro ? 'radial-gradient(circle, rgba(0,0,0,.30) 0%, rgba(0,0,0,.16) 55%, rgba(0,0,0,0) 72%)' : 'radial-gradient(circle, rgba(255,255,255,.75) 0%, rgba(255,255,255,.38) 55%, rgba(255,255,255,0) 72%)';
      }
    }
    var ac = getComputedStyle(document.documentElement).getPropertyValue('--acento').trim() || '#F5B82E';
    return 'radial-gradient(circle, color-mix(in srgb, ' + ac + ' 45%, transparent) 0%, color-mix(in srgb, ' + ac + ' 22%, transparent) 55%, transparent 72%)';
  }
  document.addEventListener('pointerdown', function (ev) {
    var el = ev.target.closest && ev.target.closest('button, a, summary, .item, .tile, label.op, label.check, .chip, select, [role=button]');
    if (!el || el.disabled) return;
    el.classList.add('tocado');
    setTimeout(function () { el.classList.remove('tocado'); }, 220);
    if (el.tagName === 'SELECT' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
    var k = el.offsetWidth / r.width || 1;   // tamaño de letra (zoom) o botones encogidos: pasar del dedo a medidas del botón
    var x = (ev.clientX - r.left) * k, y = (ev.clientY - r.top) * k, w = el.offsetWidth, h = el.offsetHeight;
    var d = 2 * Math.sqrt(Math.pow(Math.max(x, w - x), 2) + Math.pow(Math.max(y, h - y), 2));
    var o = document.createElement('span');
    o.className = 'onda';
    o.style.cssText = 'left:' + (x - d / 2) + 'px;top:' + (y - d / 2) + 'px;width:' + d + 'px;height:' + d + 'px;background:' + colorOnda(el);
    if (getComputedStyle(el).position === 'static') el.classList.add('ond-rel');
    el.classList.add('ondeando');
    el.insertBefore(o, el.firstChild);
    clearTimeout(el._onda);
    el._onda = setTimeout(function () { el.querySelectorAll(':scope > .onda').forEach(function (n) { n.remove(); }); el.classList.remove('ondeando', 'ond-rel'); }, 520);
  }, { passive: true });

  function iniciar() {
    $('logoCarga').innerHTML = LOGO;
    aplicarTema();
    try { history.replaceState({ mf: 0 }, ''); } catch (e) { /* nada */ }
    armar();
    revisarSoporteHuella();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js');
      navigator.serviceWorker.addEventListener('message', function (ev) {
        if (ev.data && ev.data.tipo === 'actualizada') { toast('App actualizada a la versión ' + ev.data.version); setTimeout(function () { location.reload(); }, 1500); }
        if (ev.data && ev.data.tipo === 'push-movs') unirPushPendientes();   // v2.22.0 (#78 A): llegó una compra con la app abierta
      });
    }
    var c = conexion();
    if (!c.url || !c.clave) return mostrarConexion('');
    arrancar();
  }

  // ==================================================================== v2.5
  var SERVIDOR_MIN = '2.33.0';
  function cmpVer(a, b) { var x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number); for (var i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; }
  function PREFS() { return (AJ && AJ.prefs) || (D && D.ajustes && D.ajustes.prefs) || leerJSONSeguro('mf-prefs') || {}; }
  C.usarPrefs(PREFS);   // v2.28.1 (#92): la deuda de las tarjetas lee la foto del día de aquí
  function guardarPrefs(parcial, desc) {
    var p = Object.assign({}, PREFS(), parcial);
    if (AJ) AJ.prefs = p;
    if (D && D.ajustes) D.ajustes.prefs = p;
    guardar('mf-prefs', JSON.stringify(p));
    encolar('guardarPreferencias', [parcial], desc || 'Guardar ajustes');
    cfgSW();
  }
  function miNombre() { var n = (PREFS().miNombre || '') || guardado('mf-mi-nombre', ''); if (n) return n; var c = (AJ && AJ.correo) || ''; c = c.split('@')[0].replace(/[._\d]+/g, ' ').trim().split(' ')[0] || 'Yo'; return c.charAt(0).toUpperCase() + c.slice(1); }

  // ---------------------------------------------------------------- SALARIO
  var FREC = [['bisemanal', 'Cada 2 semanas'], ['semanal', 'Cada semana'], ['quincenal', 'Quincenal (2 días del mes)'], ['mensual', 'Mensual']];
  function salCfg() { return PREFS().salario || null; }
  function proximosSalarios(n) {
    var c = salCfg(); if (!c || !c.activo) return [];
    var h0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    return C.fechasSalario(c, h0, new Date(h0.getTime() + 120 * 86400000)).slice(0, n || 4);
  }
  function salarioPendiente() {
    var c = salCfg(); if (!c || !c.activo || !D) return null;
    var h0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    var f = C.fechasSalario(c, new Date(h0.getTime() - 3 * 86400000), h0).pop();
    if (!f) return null;
    var desde = new Date(f.getTime() - 3 * 86400000);
    if (D.movimientos.some(function (m) { return C.esSalario(m) && new Date(m.fecha) >= desde; })) return null;
    var pos = leerJSONSeguro('mf-sal-pos');
    if (pos && pos.f === f.toDateString() && pos.hasta > Date.now()) return null;
    return { fecha: f, monto: Number(c.monto) || 0, cuenta: c.cuenta || '', moneda: c.moneda || 'CRC' };
  }
  function tarjetaSalario() {
    var s = salarioPendiente(); if (!s) return '';
    return '<div class="aviso-sal"><div style="display:flex;gap:12px;align-items:center;text-align:left"><span style="font-size:28px">💰</span><div style="flex:1;min-width:0"><b>Hoy es día de salario</b><div class="suave chico">Normalmente entran ' + din(s.monto, s.moneda) + (s.cuenta ? ' a ' + esc(etiquetaCuenta(s.cuenta)) : '') + '</div></div></div>' +
      '<div class="dos" style="margin-top:10px"><button class="btn" onclick="App.salarioLlego()">✓ Sí, llegó</button><button class="btn sec" onclick="App.formSalarioOtro()">Otro monto</button></div>' +
      '<button class="enlace-editar" style="margin:6px auto 0" onclick="App.salarioManana()">Todavía no · recordarme mañana</button></div>';
  }
  // ---- v2.21.0 (#73): recordatorios de pago de servicios (teléfonos, luz, agua…). Se guardan en el servidor (propiedad SERVICIOS).
  var SV_ICOS = ['📱', '🌐', '💡', '🚰', '🗑', '📺', '🔥', '🏠', '🛡', '🎓', '🚗', '🧾'];
  function ajYa() { if (!AJ && D && D.ajustes) AJ = D.ajustes; if (!AJ) AJ = leerJSONSeguro('mf-aj'); return AJ; }
  function svRaw() { return ajYa() ? AJ.servicios : undefined; }
  function svCfg() { return C.serviciosConfig(svRaw(), new Date()); }
  function svGuardar(cfg, desc) { encolar('guardarServicios', [cfg], desc); }
  var svIniciado = false;
  /** La primera vez (el servidor no tiene lista) guarda la lista de base, para que la fecha de inicio quede fija */
  function svAsegurar() { if (!svIniciado && AJ && AJ.servicios === null && D) { svIniciado = true; svGuardar(svCfg(), 'Servicios por pagar: lista inicial'); } }
  function svCuando(s) {
    if (s.dias === null) return ['g', 'ya se puede pagar'];
    if (s.dias < 0) return ['r', 'venció hace ' + (-s.dias) + ' día' + (s.dias === -1 ? '' : 's')];
    if (s.dias === 0) return ['r', 'vence HOY'];
    if (s.dias === 1) return ['r', 'vence mañana'];
    if (s.dias <= 3) return ['n', 'vence en ' + s.dias + ' días'];
    return ['g', 'vence el ' + s.vence.getDate() + ' ' + MESES_C[s.vence.getMonth()]];
  }
  function tarjetaServicios() {
    if (!ajYa() || AJ.servicios === undefined) return '';   // servidor viejo: no se muestra
    svAsegurar();
    var e = C.serviciosEstado(svRaw(), new Date()); if (!e.pendientes.length) return '';
    return '<div class="caja sv-caja"><div class="fila"><b style="font-size:15px">🧾 Servicios por pagar</b><span class="sv-cuenta">' + e.pendientes.length + ' de ' + e.lista.length + '</span></div>' +
      e.pendientes.map(function (s) {
        var q = svCuando(s);
        return '<div class="sv-fila"><span class="sv-ico">' + esc(s.ico) + '</span><span class="sv-n"><b>' + esc(s.nombre) + '</b><span class="suave chico">desde el ' + s.inicio.getDate() + ' ' + MESES_C[s.inicio.getMonth()] + (s.vence ? ' · vence el ' + s.vence.getDate() : '') + '</span>' +
          '<span class="sv-tag ' + q[0] + '">' + q[1] + '</span></span><button class="sv-pago" onclick="App.svPague(\'' + s.id + '\')">✓ Pagué</button></div>';
      }).join('') +
      (e.pagados.length ? '<div class="suave chico sv-pagados">Ya pagados: ' + e.pagados.map(function (s) { return '<button class="enlace-editar" onclick="App.svPague(\'' + s.id + '\')">' + esc(s.ico + ' ' + s.nombre) + ' ✓</button>'; }).join(' ') + '</div>' : '') +
      '<div class="suave chico" style="text-align:center">Te aviso cada ' + e.cadaDias + ' día' + (e.cadaDias === 1 ? '' : 's') + ' hasta que lo marqués · <button class="enlace-editar" onclick="App.formServicios()">Editar</button></div></div>';
  }
  function svBuscar(id) { return C.serviciosEstado(svRaw(), new Date()).lista.filter(function (x) { return x.id === id; })[0]; }
  function svPague(id) {
    var s = svBuscar(id); if (!s) return;
    var mes = MESES[s.inicio.getMonth()];
    if (s.estado === 'pagado') {
      return abrir('<h2>' + esc(s.ico + ' ' + s.nombre) + '</h2><div class="suave">Ya está pagado el de ' + mes + (s.pago && s.pago.monto ? ': ' + din(s.pago.monto, s.pago.moneda || 'CRC') : '') + (s.pago && s.pago.f ? ' · ' + fechaCorta(s.pago.f) : '') + '.</div>' +
        '<div class="acciones"><button class="btn sec" onclick="App.svDesmarcar(\'' + id + '\')">Marcar como NO pagado</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
    }
    abrir('<h2>' + esc(s.ico + ' ' + s.nombre) + '</h2><div class="suave">El de ' + mes + (s.vence ? ' · vence el ' + s.vence.getDate() + ' ' + MESES_C[s.vence.getMonth()] : '') + (s.anterior && s.anterior.monto ? ' · mes pasado ' + din(s.anterior.monto, s.anterior.moneda || 'CRC') : '') + '</div>' +
      '<div class="acciones"><button class="btn" onclick="App.svAnotar(\'' + id + '\')">Anotar el pago</button><button class="btn sec" onclick="App.svSoloMarcar(\'' + id + '\')">Solo marcar pagado</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>' +
      '<div class="suave chico" style="margin-top:8px">“Solo marcar” sirve si ya lo anotaste, lo pagó otra persona o llegó por correo.</div>');
  }
  function svAnotar(id) {
    var s = svBuscar(id); if (!s) return;
    formRapido('Gasto', s.cuenta && cuentaValida(s.cuenta) ? s.cuenta : '');
    rap.comercio = s.nombre;
    rap.categoria = (D.categorias || []).indexOf(s.categoria) >= 0 ? s.categoria : ((D.categorias || []).filter(function (c) { return /servicio/i.test(c); })[0] || '');
    rap.servicio = { id: s.id, ciclo: s.ciclo, antes: s.anterior && s.anterior.monto ? s.anterior : null };
    pintarRapido();
  }
  function svMarcar(id, ciclo, pago, nombre) { svGuardar(C.serviciosMarcar(svRaw(), id, ciclo, pago, new Date()), (pago ? '✓ Pagado: ' : 'No pagado: ') + (nombre || id)); }
  function svSoloMarcar(id) { var s = svBuscar(id); if (!s) return; svMarcar(id, s.ciclo, { f: new Date().toISOString() }, s.nombre); cerrar(); toast('✓ ' + s.nombre + ' quedó pagado'); pintar(); }
  function svDesmarcar(id) { var s = svBuscar(id); if (!s) return; svMarcar(id, s.ciclo, null, s.nombre); cerrar(); toast(s.nombre + ' vuelve a estar por pagar'); pintar(); }
  // Ajustes → Avisos → Servicios por pagar
  function formServicios() {
    var c = svCfg();
    abrir('<h2>🧾 Servicios por pagar</h2><div class="suave">Te aviso desde el día en que se puede pagar hasta que lo marqués pagado. Tocá uno para editarlo; el interruptor lo pausa.</div>' +
      '<div class="caja sinpad" style="margin-top:10px">' + c.lista.map(function (s) {
        return '<div class="opcion"><span class="ico" style="width:36px;height:36px;border-radius:10px;background:var(--fondo);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:18px">' + esc(s.ico || '🧾') + '</span>' +
          '<span class="cuerpo" style="cursor:pointer" onclick="App.formServicio(\'' + s.id + '\')"><span class="nombre" style="display:block">' + esc(s.nombre) + '</span><span class="det" style="display:block">desde el ' + s.desde + (s.vence ? ' · vence el ' + s.vence : ' · sin vencimiento') + (s.cuenta ? ' · ' + esc(etiquetaCuenta(s.cuenta)) : '') + '</span></span>' +
          interruptor('sv-on-' + s.id, s.activo !== false, 'App.svActivo(\'' + s.id + '\',this.checked)', s.nombre) + '</div>';
      }).join('') + '</div>' +
      '<button class="btn sec" style="margin-top:10px" onclick="App.formServicio()">＋ Agregar servicio</button>' +
      '<label class="campo"><span>Avisar cada</span><select id="sv-cada" onchange="App.svCada(this.value)">' + [1, 2, 3, 4, 5, 7].map(function (n) { return '<option value="' + n + '"' + (n === c.cadaDias ? ' selected' : '') + '>' + n + ' día' + (n === 1 ? '' : 's') + '</option>'; }).join('') + '</select></label>' +
      '<div class="suave chico">Además siempre te aviso el día antes y el día que vence. Los avisos se encienden o apagan en Ajustes → Avisos → “Servicios por pagar”.</div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function svCambiarLista(fn, desc) { var c = svCfg(); c.lista = c.lista.map(function (x) { return Object.assign({}, x); }); fn(c); svGuardar(c, desc); }
  function svActivo(id, on) { svCambiarLista(function (c) { c.lista.forEach(function (x) { if (x.id === id) x.activo = !!on; }); }, (on ? 'Activar' : 'Pausar') + ' servicio'); toast(on ? 'Servicio activo' : 'Servicio pausado: no te aviso', 2000); }
  function svCada(n) { svCambiarLista(function (c) { c.cadaDias = Number(n) || 2; }, 'Servicios: avisar cada ' + n + ' días'); toast('Te aviso cada ' + n + ' día' + (Number(n) === 1 ? '' : 's'), 2000); }
  function formServicio(id) {
    var s = id ? svCfg().lista.filter(function (x) { return x.id === id; })[0] : null;
    s = s || { nombre: '', ico: '🧾', desde: '', vence: '', cuenta: '', categoria: (D.categorias || []).filter(function (c) { return /servicio/i.test(c); })[0] || '' };
    var cuentas = D.cuentas.filter(function (c) { return c.activa; }).map(function (c) { return c.nombre; });
    abrir('<h2>' + (id ? 'Editar servicio' : 'Nuevo servicio') + '</h2>' +
      '<label class="campo"><span>Nombre</span><input id="sv-nombre" maxlength="40" placeholder="Ej.: Luz" value="' + esc(s.nombre) + '"></label>' +
      '<input type="hidden" id="sv-ico" value="' + esc(s.ico || '🧾') + '"><div class="chips sv-icos">' + SV_ICOS.map(function (i) { return '<button class="chip' + (i === (s.ico || '🧾') ? ' on' : '') + '" onclick="App.svIco(this,\'' + i + '\')">' + i + '</button>'; }).join('') + '</div>' +
      '<div class="dos"><label class="campo"><span>Se puede pagar desde el día</span><input id="sv-desde" type="number" min="1" max="31" inputmode="numeric" value="' + esc(String(s.desde || '')) + '"></label>' +
      '<label class="campo"><span>Vence el día (opcional)</span><input id="sv-vence" type="number" min="1" max="31" inputmode="numeric" value="' + esc(String(s.vence || '')) + '"></label></div>' +
      '<label class="campo"><span>Lo pago con (opcional)</span><select id="sv-cuenta">' + opciones(cuentas, s.cuenta, 'Sin elegir') + '</select></label>' +
      '<label class="campo"><span>Categoría</span><select id="sv-cat">' + opciones(D.categorias || [], s.categoria, 'Sin categoría') + '</select></label>' +
      '<div class="acciones"><button class="btn" onclick="App.svGuardarUno(\'' + (id || '') + '\')">Guardar</button>' +
      (id ? '<button class="btn sec" id="sv-quitar" style="color:var(--rojo)" onclick="App.svQuitar(\'' + id + '\')">Quitar servicio</button>' : '') +
      '<button class="btn sec" onclick="App.formServicios()">Volver</button></div>');
  }
  function svIco(b, i) { $('sv-ico').value = i; b.parentNode.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === b); }); }
  function svGuardarUno(id) {
    var nombre = val('sv-nombre').trim(), desde = parseInt(val('sv-desde'), 10), vt = val('sv-vence').trim(), vence = vt ? parseInt(vt, 10) : null;
    if (!nombre) return toast('Escribí el nombre.');
    if (!(desde >= 1 && desde <= 31)) return toast('El día desde tiene que ser del 1 al 31.');
    if (vt && !(vence >= 1 && vence <= 31)) return toast('El día que vence tiene que ser del 1 al 31 (o dejalo vacío).');
    var datos = { nombre: nombre, ico: val('sv-ico') || '🧾', desde: desde, vence: vence, cuenta: val('sv-cuenta'), categoria: val('sv-cat') };
    svCambiarLista(function (c) {
      if (id) c.lista.forEach(function (x) { if (x.id === id) Object.assign(x, datos); });
      else c.lista.push(Object.assign({ id: 's' + Date.now().toString(36), activo: true, inicio: C.isoDia(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 7)) }, datos));
    }, (id ? 'Editar' : 'Nuevo') + ' servicio: ' + nombre);
    toast('✓ ' + nombre + ' guardado', 2000); formServicios(); if (pantalla === 'inicio') pintar();
  }
  function svQuitar(id) {
    var b = $('sv-quitar'); if (!b.dataset.ok) { b.dataset.ok = '1'; b.textContent = 'Tocá otra vez para quitarlo'; return; }
    svCambiarLista(function (c) { c.lista = c.lista.filter(function (x) { return x.id !== id; }); }, 'Quitar servicio');
    toast('Servicio quitado', 2000); formServicios();
  }
  function salarioManana() { var s = salarioPendiente(); if (!s) return; guardar('mf-sal-pos', JSON.stringify({ f: s.fecha.toDateString(), hasta: new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1).getTime() })); pintar(); toast('Te lo recuerdo mañana'); }
  function formSalarioOtro() {
    var s = salarioPendiente() || { monto: (salCfg() || {}).monto || 0, moneda: 'CRC' };
    abrir('<h2>💰 ¿Cuánto entró?</h2><label class="campo"><span>Monto</span><input id="sl-monto" class="monto" data-dinero inputmode="decimal" value="' + esc(String(s.monto || '').replace('.', ',')) + '"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.salarioLlego(true)">Guardar y repartir</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function salarioLlego(otro) {
    var c = salCfg() || {}, monto = otro ? C.leerNumero(val('sl-monto')) : Number(c.monto);
    if (!monto || monto <= 0) return toast('Escribí el monto.');
    var cat = (D.categorias || []).filter(function (x) { return /salario/i.test(x); })[0] || '';
    var m = { fecha: new Date().toISOString(), comercio: 'Salario', lugar: '', monto: monto, moneda: c.moneda || 'CRC', tipo: 'Ingreso', cuenta: c.cuenta || '', categoria: cat, sobre: '', origen: 'Manual', autorizacion: 'SAL-' + Date.now(), nota: '' };
    encolar('guardarMovimiento', [m], 'Salario · ' + txt(monto, m.moneda));
    guardar('mf-sal-reparto', m.autorizacion);
    if (otro) cerrar();
    pintar(); toast('💰 Salario anotado. El reparto se abre solo apenas Google lo guarde.', 4000);
  }
  function intentarRepartoSalario() {
    var aut = guardado('mf-sal-reparto', ''); if (!aut || !D) return;
    var m = D.movimientos.filter(function (x) { return x.autorizacion === aut && x.fila > 0; })[0];
    if (!m) return;
    guardar('mf-sal-reparto', null);
    if (SB().pendientes.some(function (p) { return p.mov.fila === m.fila; })) irReparto(m.fila);
  }
  function resumenSalario() {
    var c = salCfg(); if (!c || !c.activo) return 'Sin configurar';
    var p = proximosSalarios(1)[0];
    return (FREC.filter(function (x) { return x[0] === c.frecuencia; })[0] || [0, ''])[1] + (p ? ' · próximo ' + fechaCorta(p.toISOString()) : '');
  }
  function formSalario() {
    var c = salCfg() || { activo: true, frecuencia: 'bisemanal', finde: 'antes', moneda: 'CRC' };
    var cuentas = D.cuentas.filter(function (x) { return x.activa && x.tipo !== 'Tarjeta de crédito' && x.tipo !== 'Préstamo'; }).map(function (x) { return x.nombre; });
    abrir('<h2>💰 Tu salario</h2><div class="suave">Para avisarte el día de pago y repartirlo completo en tus sobres.</div>' +
      '<label class="campo"><span>Monto normal</span><input id="sa-monto" data-dinero inputmode="decimal" value="' + esc(String(c.monto || '').replace('.', ',')) + '"></label>' +
      '<label class="campo"><span>Cuenta donde entra</span><select id="sa-cuenta">' + opciones(cuentas, c.cuenta, '— Elegí —') + '</select></label>' +
      '<label class="campo"><span>¿Cada cuánto te pagan?</span><select id="sa-frec" onchange="App.salPrev()">' + FREC.map(function (f) { return '<option value="' + f[0] + '"' + (c.frecuencia === f[0] ? ' selected' : '') + '>' + f[1] + '</option>'; }).join('') + '</select></label>' +
      '<div id="sa-b"><label class="campo"><span>Fecha de un pago que ya recibiste</span><input id="sa-fecha" type="date" value="' + esc(c.fecha || '') + '" onchange="App.salPrev()"></label></div>' +
      '<div id="sa-q" class="dos"><label class="campo"><span>Primer día</span><input id="sa-d1" type="number" min="1" max="31" inputmode="numeric" value="' + esc(String((c.dias || [15])[0] || '')) + '" oninput="App.salPrev()"></label><label class="campo"><span>Segundo día</span><input id="sa-d2" type="number" min="1" max="31" inputmode="numeric" value="' + esc(String((c.dias || [15, 30])[1] || '')) + '" oninput="App.salPrev()"></label></div>' +
      '<div id="sa-m"><label class="campo"><span>Día del mes</span><input id="sa-dia" type="number" min="1" max="31" inputmode="numeric" value="' + esc(String(c.dia || '')) + '" oninput="App.salPrev()"></label></div>' +
      '<label class="campo"><span>Si cae sábado o domingo</span><select id="sa-finde" onchange="App.salPrev()"><option value="antes"' + (c.finde === 'antes' ? ' selected' : '') + '>Se paga el viernes antes</option><option value="despues"' + (c.finde === 'despues' ? ' selected' : '') + '>Se paga el lunes después</option><option value="igual"' + (c.finde === 'igual' ? ' selected' : '') + '>Ese mismo día</option></select></label>' +
      '<div class="caja" style="margin-top:12px;gap:4px"><b style="font-size:14px">Próximos pagos</b><div id="sa-prev" class="suave chico"></div></div>' +
      '<label class="check"><input type="checkbox" id="sa-activo"' + (c.activo !== false ? ' checked' : '') + '> Avisarme el día de pago en Inicio</label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarSalario()">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    salPrev();
  }
  function leerSalForm() {
    var f = val('sa-frec');
    return { activo: $('sa-activo') ? $('sa-activo').checked : true, monto: C.leerNumero(val('sa-monto')) || 0, cuenta: val('sa-cuenta'), moneda: 'CRC', frecuencia: f,
      fecha: val('sa-fecha'), dias: [Number(val('sa-d1')) || 0, Number(val('sa-d2')) || 0], dia: Number(val('sa-dia')) || 0, finde: val('sa-finde') };
  }
  function salPrev() {
    var c = leerSalForm();
    $('sa-b').style.display = c.frecuencia === 'bisemanal' || c.frecuencia === 'semanal' ? '' : 'none';
    $('sa-q').style.display = c.frecuencia === 'quincenal' ? '' : 'none';
    $('sa-m').style.display = c.frecuencia === 'mensual' ? '' : 'none';
    var h0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    var l = C.fechasSalario(c, h0, new Date(h0.getTime() + 100 * 86400000)).slice(0, 5);
    var dias = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
    $('sa-prev').innerHTML = l.length ? l.map(function (d) { return dias[d.getDay()] + ' ' + fechaCorta(d.toISOString()); }).join(' · ') : 'Completá los datos para ver las fechas.';
  }
  function guardarSalario() {
    var c = leerSalForm();
    if (!c.monto) return toast('Escribí el monto.');
    if ((c.frecuencia === 'bisemanal' || c.frecuencia === 'semanal') && !c.fecha) return toast('Poné la fecha de un pago que ya recibiste.');
    if (c.frecuencia === 'quincenal' && (!c.dias[0] || !c.dias[1])) return toast('Poné los dos días del mes.');
    if (c.frecuencia === 'mensual' && !c.dia) return toast('Poné el día del mes.');
    guardarPrefs({ salario: c }, 'Salario: ' + (FREC.filter(function (x) { return x[0] === c.frecuencia; })[0] || [0, ''])[1]);
    cerrar(); pintar(); toast('✅ Salario guardado');
  }
  /** Reparto del salario: empieza con lo que repartiste la vez anterior */
  function repartoAnteriorSalario(m) {
    var sb = SB(), prev = D.movimientos.filter(function (x) { return C.esSalario(x) && x.fila > 0 && x.fila !== m.fila && (sb.porMov[x.fila] || []).some(function (f) { return f.sobre && f.monto > 0; }); })
      .sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); })[0];
    if (!prev) return null;
    var por = {}; (sb.porMov[prev.fila] || []).forEach(function (f) { if (f.sobre && f.monto > 0) por[f.sobre] = (por[f.sobre] || 0) + f.monto; });
    return { fecha: prev.fecha, por: por };
  }

  // ---------------------------------------------------------------- AVISOS (A + C)
  var TIPOS_AVISO = [['asignar', '✉', 'Por asignar a sobres', ''], ['revisar', '⚠', 'Por revisar', 'sin categoría'], ['salario', '💰', 'Día de salario', 'según tus fechas de pago'],
    ['tarjeta', '💳', 'Pago de tarjeta', ''], ['negativo', '🔴', 'Sobre en negativo', ''], ['viaje', '✈', 'Viajes', 'resumen de cada día mientras dura el viaje'], ['presupuesto', '📊', 'Presupuesto', 'al 80% y cuando te pasás'], ['super', '🛒', 'Super y Otros', '“¿este sirve?” y cambios en tus listas'], ['servicios', '🧾', 'Servicios por pagar', 'teléfonos, luz, agua… hasta que los marqués pagados'], ['version', '⬆', 'Versión nueva de la app', '']];
  function avCfg() { var a = PREFS().avisos || {}; a.tipos = a.tipos || {}; a.silencio = a.silencio || { d: 22, h: 7 }; a.correo = a.correo || { activo: false, hora: 20, siempre: false }; return a; }
  function avisosTel() { return guardado('mf-avisos-tel', 'no') === 'si' && typeof Notification !== 'undefined' && Notification.permission === 'granted'; }
  function grupoAvisos() {
    var a = avCfg(), tel = avisosTel();
    var horas = function (id, v, fn) { var h = '<select id="' + id + '" onchange="' + fn + '">'; for (var i = 0; i < 24; i++) h += '<option value="' + i + '"' + (Number(v) === i ? ' selected' : '') + '>' + (i === 0 ? '12 a.m.' : i < 12 ? i + ' a.m.' : i === 12 ? '12 p.m.' : (i - 12) + ' p.m.') + '</option>'; return h + '</select>'; };
    return grupo('av', '🔔', '#FF8A3D', 'Avisos', (tel ? 'En el teléfono' : 'Teléfono apagado') + ' · ' + (a.correo.activo ? 'correo ' + (a.correo.hora > 12 ? a.correo.hora - 12 + ' p.m.' : a.correo.hora + ' a.m.') : 'sin correo'),
      opcion('campana', 'Avisos en el teléfono', 'Chrome revisa sola 1 o 2 veces al día y te avisa en la barra', interruptor('av-tel', tel, 'App.avisosTelefono(this.checked)', 'Avisos en el teléfono')) +
      (AJ && AJ.dispositivos !== undefined ? opcion('campana', 'Avisos al instante', (pushActivo() ? '✅ Activados en este dispositivo' : 'Apagados en este dispositivo') + ' · las compras del correo te llegan al momento', '<span class="flecha">›</span>', 'App.formPush()') : '') +   // v2.22.0 (#78 A)
      (AJ && AJ.servicios !== undefined ? opcion('calendario', 'Servicios por pagar', (function () { var c = svCfg(), n = c.lista.filter(function (x) { return x.activo !== false; }).length; return n + ' servicio' + (n === 1 ? '' : 's') + ' · aviso cada ' + c.cadaDias + ' día' + (c.cadaDias === 1 ? '' : 's') + ' · agregar y editar'; })(), '<span class="flecha">›</span>', 'App.formServicios()') : '') +   // v2.21.0 (#73)
      TIPOS_AVISO.map(function (t) {
        if (t[0] === 'tarjeta') t = t.slice(0, 3).concat([textoDiasPago(a.diasPago) + ', con el monto · el correo trae la semana']);
        var extra = t[0] === 'tarjeta' && a.tipos.tarjeta !== false ? '<div style="padding:0 16px 10px 64px"><label class="campo compacto"><span>Avisar</span><select id="av-dp" onchange="App.avisoDiasPago()">' +
          DIAS_PAGO_OP.map(function (o) { return '<option value="' + o.join(',') + '"' + (o.join(',') === (a.diasPago || [3, 1, 0]).join(',') ? ' selected' : '') + '>' + textoDiasPago(o) + '</option>'; }).join('') + '</select></label></div>' : '';
        return (function (fila) { return fila + extra; })('<div class="opcion"><span class="ico" style="width:36px;height:36px;border-radius:10px;background:var(--fondo);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:17px">' + t[1] + '</span><span class="cuerpo"><span class="nombre" style="display:block">' + t[2] + '</span>' + (t[3] ? '<span class="det" style="display:block">' + t[3] + '</span>' : '') + '</span>' +
          interruptor('av-' + t[0], a.tipos[t[0]] !== false, 'App.avisoTipo(\'' + t[0] + '\',this.checked)', t[2]) + '</div>');
      }).join('') +
      '<div class="dos" style="padding:4px 16px 12px"><label class="campo compacto"><span>Silencio desde</span>' + horas('av-sd', a.silencio.d, 'App.avisoSilencio()') + '</label><label class="campo compacto"><span>hasta</span>' + horas('av-sh', a.silencio.h, 'App.avisoSilencio()') + '</label></div>' +
      opcion('correo', 'Resumen por correo', 'A ' + esc(AJ.correo) + ', a la hora que elijás', interruptor('av-correo', a.correo.activo, 'App.avisoCorreo(this.checked)', 'Resumen por correo')) +
      (a.correo.activo ? '<div class="dos" style="padding:0 16px 12px"><label class="campo compacto"><span>Hora</span>' + horas('av-hora', a.correo.hora, 'App.avisoCorreoHora()') + '</label>' +
        '<label class="campo compacto"><span>Cuándo</span><select id="av-siempre" onchange="App.avisoCorreoHora()"><option value="algo"' + (!a.correo.siempre ? ' selected' : '') + '>Solo si hay algo</option><option value="siempre"' + (a.correo.siempre ? ' selected' : '') + '>Todos los días</option></select></label></div>' : '') +
      opcion('campana', 'Probar un aviso ahora', 'En la barra del teléfono' + (a.correo.activo ? ' y por correo' : ''), '', 'App.probarAviso(this)'));
  }
  function avisoTipo(k, on) { var a = avCfg(); a.tipos[k] = !!on; guardarPrefs({ avisos: a }, 'Avisos: ' + k + (on ? ' encendido' : ' apagado')); if (k === 'tarjeta') pintar(); }
  // v2.9.0: cuántos días antes avisar el pago de tarjeta
  var DIAS_PAGO_OP = [[3, 1, 0], [5, 3, 1, 0], [2, 0], [1, 0], [0]];
  function textoDiasPago(o) {
    o = o && o.length ? o : [3, 1, 0];
    var l = o.map(function (n) { return n === 0 ? 'el mismo día' : n === 1 ? '1 día antes' : n + ' días antes'; });
    var t = l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0];
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  // v2.20.0 (#76): cada cuántos minutos revisa el servidor los correos de los bancos
  function formMinutosCorreos() {
    var act = (AJ && AJ.minutosCorreos) || 15;
    abrir('<h2>⏱ Revisar correos cada…</h2><div class="suave">Cada cuánto el servidor de Google mira si llegaron compras nuevas. La app también revisa cada vez que la abrís.</div>' +
      '<div class="btns" style="margin-top:12px">' + [5, 10, 15, 30].map(function (n) {
        return '<button class="btn' + (n === act ? '' : ' sec') + '" onclick="App.minutosCorreos(' + n + ', this)">' + n + ' min</button>';
      }).join('') + '</div>' +
      '<div class="suave chico" style="margin-top:10px">No hay "cada minuto": Google le da al servidor unos 90 minutos de trabajo al día y revisando cada minuto se pasaría. Con 5 minutos sobra.</div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function minutosCorreos(n, b) {
    srv('fijarMinutosCorreos', [n], function () {
      if (AJ) { AJ.minutosCorreos = n; guardar('mf-aj', JSON.stringify(AJ)); }
      cerrar(); toast('✅ Ahora se revisan los correos cada ' + n + ' minutos'); if (pantalla === 'ajustes') pintar();
    }, b);
  }
  function bandejaLimpia(on) { guardarPrefs({ bandejaLimpia: !!on }, on ? 'Bandeja limpia: encendida' : 'Bandeja limpia: apagada'); toast(on ? '📥 Lo que la app lea sale de la bandeja de entrada' : 'Los correos leídos se quedan en la bandeja', 2500); }
  function avisoDiasPago() { var a = avCfg(); a.diasPago = val('av-dp').split(',').map(Number); guardarPrefs({ avisos: a }, 'Aviso de pago: ' + textoDiasPago(a.diasPago)); pintar(); }
  function avisoSilencio() { var a = avCfg(); a.silencio = { d: Number(val('av-sd')), h: Number(val('av-sh')) }; guardarPrefs({ avisos: a }, 'Avisos: horas de silencio'); }
  function avisoCorreo(on) { var a = avCfg(); a.correo.activo = !!on; a.urlApp = location.href.split(/[?#]/)[0]; guardarPrefs({ avisos: a }, 'Resumen por correo ' + (on ? 'encendido' : 'apagado')); pintar(); }
  function avisoCorreoHora() { var a = avCfg(); a.correo.hora = Number(val('av-hora')); a.correo.siempre = val('av-siempre') === 'siempre'; guardarPrefs({ avisos: a }, 'Resumen por correo a las ' + a.correo.hora + ' h'); }
  function avisosTelefono(on) {
    if (!on) { guardar('mf-avisos-tel', 'no'); cfgSW(); toast('Avisos del teléfono apagados'); return pintar(); }
    if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) { toast('Este navegador no permite avisos. Usá el resumen por correo.', 5000); return pintar(); }
    Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { toast('Sin permiso para avisar. Activalo en Ajustes del teléfono → Apps → Chrome → Notificaciones.', 6000); return pintar(); }
      llamar('activarAvisosTelefono').then(function (llave) {
        guardar('mf-avisos-llave', llave); guardar('mf-avisos-tel', 'si'); cfgSW();
        return navigator.serviceWorker.ready.then(function (reg) {
          if (!reg.periodicSync) return 'no';
          return navigator.permissions.query({ name: 'periodic-background-sync' }).then(function (st) {
            if (st.state !== 'granted') return 'no';
            return reg.periodicSync.register('mf-avisos', { minInterval: 6 * 3600 * 1000 }).then(function () { return 'si'; });
          });
        }).catch(function () { return 'no'; });
      }).then(function (auto) {
        toast(auto === 'si' ? '🔔 Listo: te aviso en la barra' : '🔔 Avisos activados. Para la revisión automática, instalá la app (Agregar a pantalla de inicio).', 6000);
        pintar();
      }, function (e) { toast('⚠️ ' + (e.message || e)); pintar(); });
    });
  }
  /** El service worker no puede leer localStorage: le dejamos lo necesario en una caché propia. */
  function cfgSW() {
    if (!('caches' in window)) return;
    var a = avCfg();
    var cfg = { url: conexion().url, llave: guardado('mf-avisos-llave', ''), tel: guardado('mf-avisos-tel', 'no') === 'si', tipos: a.tipos, silencio: a.silencio, version: VERSION_WEB };
    caches.open('mf-cfg').then(function (c) { return c.put('./__cfg', new Response(JSON.stringify(cfg), { headers: { 'Content-Type': 'application/json' } })); }).catch(function () { /* nada */ });
  }
  function probarAviso(b) {
    var a = avCfg();
    if (a.correo.activo) srv('probarResumenCorreo', [], function (m) { toast(m); }, b);
    if (avisosTel()) navigator.serviceWorker.ready.then(function (reg) {
      // v2.9.0: la prueba muestra el próximo pago de tarjeta real (o un ejemplo)
      var px = C.pagosProximos(DP(), hoy, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31], 31).filter(function (p) { return p.debe; })[0];
      var tit = px ? '💳 ' + px.nombre + ' · ' + (px.dias === 0 ? 'vence HOY' : px.dias === 1 ? 'vence mañana' : 'pagar en ' + px.dias + ' días') : '✉ Así se ven los avisos';
      var cuerpo = px ? [px.CRC > 0.004 ? txt(px.CRC, 'CRC') : '', px.USD > 0.004 ? txt(px.USD, 'USD') : ''].filter(String).join(' + ') + ' · vence el ' + fechaCorta(px.fecha).replace(/ \d{4}$/, '') + ' (prueba)' : 'Por ejemplo: 3 movimientos por asignar a sobres';
      reg.showNotification(tit, { body: cuerpo, icon: 'icons/icono-192.png', badge: 'icons/icono-192.png', tag: 'prueba', data: { url: px ? './?ir=tarjetas' : './?ir=porasignar' }, actions: [{ action: 'abrir', title: 'Abrir' }] });
    });
    else if (!a.correo.activo) toast('Encendé “Avisos en el teléfono” o el resumen por correo.');
  }

  // ---------------------------------------------------------------- VERSIÓN NUEVA y ACTUALIZACIONES
  var verNueva = null;
  function revisarVersion() {
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
      if (!v) return;
      var antes = verNueva; verNueva = v;
      if ((cmpVer(v.web, VERSION_WEB) > 0) !== (antes && cmpVer(antes.web, VERSION_WEB) > 0) && pantalla === 'inicio') pintar();
    }).catch(function () { /* sin internet */ });
  }
  function tarjetasVersion() {
    var h = '';
    if (verNueva && cmpVer(verNueva.web, VERSION_WEB) > 0) h += '<div class="aviso-ver"><span style="font-size:24px">⬆</span><div style="flex:1;min-width:0"><b>Versión ' + esc(verNueva.web) + ' lista</b><div class="suave chico">' + esc(verNueva.novedades || '') + '</div></div><button class="btn chico" onclick="App.formActualizar()">Actualizar</button></div>';
    if (AJ && AJ.version && cmpVer(AJ.version, SERVIDOR_MIN) < 0) h += '<div class="aviso-srv"><span style="font-size:22px">⚙</span><div style="flex:1;min-width:0"><b>Falta actualizar el servidor</b><div class="suave chico">Esta versión necesita el Codigo.gs ' + SERVIDOR_MIN + ' (tenés ' + esc(AJ.version) + '). Ajustes → Actualizaciones.</div></div></div>';
    return h;
  }
  function actualizarApp() {
    if (!('serviceWorker' in navigator)) return location.reload();
    toast('Actualizando la app…');
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) return location.reload();
      return reg.update().then(function () { setTimeout(function () { location.reload(); }, 2500); });
    }).catch(function () { location.reload(); });
  }
  function grupoActualizaciones() {
    var srvNuevo = verNueva && AJ && cmpVer(verNueva.servidor, AJ.version) > 0, webNuevo = verNueva && cmpVer(verNueva.web, VERSION_WEB) > 0;
    return grupo('ac', '⬆', '#F5B82E', 'Actualizaciones', (webNuevo || srvNuevo ? 'Hay versión nueva' : 'App ' + VERSION_WEB + ' · servidor ' + esc(AJ.version)),
      '<div class="vers-ac"><div><small>App</small><b class="' + (webNuevo ? 'acento' : '') + '">' + VERSION_WEB + (webNuevo ? ' → ' + esc(verNueva.web) : '') + '</b></div><div><small>Servidor</small><b class="' + (srvNuevo ? 'acento' : '') + '">' + esc(AJ.version) + (srvNuevo ? ' → ' + esc(verNueva.servidor) : '') + '</b></div></div>' +
      (verNueva && verNueva.novedades && (webNuevo || srvNuevo) ? '<div class="suave chico" style="padding:0 16px 8px">Novedades: ' + esc(verNueva.novedades) + '</div>' : '') +
      opcion('recargar', 'Buscar actualizaciones', 'Actualiza la app y el servidor con un toque', '', 'App.formActualizar()') +
      (AJ.actualizacion && AJ.actualizacion.anterior ? opcion('flechas', 'Volver a la versión anterior del servidor', 'Por si algo falló después de actualizar', '', 'App.volverAnterior(this)') : ''));
  }
  var PASOS_AC = ['Buscar versión nueva', 'Guardar cuál versión del servidor estaba', 'Instalar el servidor nuevo', 'Descargar la app nueva', 'Recargar la app'];
  function formActualizar() {
    abrir('<h2>⬆ Actualizaciones</h2><div class="pasos-ac" id="ac-pasos">' + PASOS_AC.map(function (p, i) { return '<div class="p" id="ac-p' + i + '"><span class="b"></span>' + p + '</div>'; }).join('') + '</div>' +
      '<div class="barra" style="margin-top:10px"><i id="ac-barra" style="width:0%"></i></div><div class="suave chico" id="ac-msg" style="margin-top:10px;min-height:18px"></div><div id="ac-extra"></div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
    correrActualizacion();
  }
  function pasoAc(i, estado) {
    var e = $('ac-p' + i); if (!e) return;
    e.className = 'p ' + estado;
    var b = $('ac-barra'); if (b) b.style.width = Math.round(((estado === 'hecho' ? i + 1 : i) / PASOS_AC.length) * 100) + '%';
  }
  function msgAc(t) { var e = $('ac-msg'); if (e) e.innerHTML = t; }
  function correrActualizacion() {
    pasoAc(0, 'act');
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('No encuentro version.json en tu página.'); return r.json(); }).then(function (v) {
      verNueva = v; pasoAc(0, 'hecho');
      var srvNuevo = cmpVer(v.servidor, AJ.version) > 0, webNuevo = cmpVer(v.web, VERSION_WEB) > 0;
      if (!srvNuevo && !webNuevo) { [1, 2, 3, 4].forEach(function (i) { pasoAc(i, 'hecho'); }); msgAc('<b class="verde">Todo al día ✓</b> · app ' + VERSION_WEB + ' · servidor ' + esc(AJ.version)); return; }
      var srvPaso = srvNuevo ? servidorAuto() : Promise.resolve('nada');
      return srvPaso.then(function (res) {
        if (res === 'guiado') return;   // se queda en los pasos guiados
        if (webNuevo) { pasoAc(3, 'act'); msgAc('Descargando la app ' + esc(v.web) + '…'); setTimeout(function () { pasoAc(3, 'hecho'); pasoAc(4, 'act'); actualizarApp(); }, 900); }
        else { pasoAc(3, 'hecho'); pasoAc(4, 'hecho'); msgAc('<b class="verde">Servidor actualizado ✓</b>'); llamar('obtenerAjustes').then(function (x) { AJ = x; pintar(); }); }
      });
    }).catch(function (e) { msgAc('⚠️ ' + esc(e.message || e)); });
  }
  function servidorAuto() {
    if (guardado('mf-srv-manual', '') === '1') { pasoAc(1, 'hecho'); pasoAc(2, 'mal'); servidorGuiado('MANUAL'); return Promise.resolve('guiado'); }   // v2.5.8: este servidor se actualiza a mano
    pasoAc(1, 'act');
    var base = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '');
    var fijar = AJ.actualizacion && AJ.actualizacion.base ? Promise.resolve() : llamar('fijarUrlActualizacion', [base]);
    return fijar.then(function () { pasoAc(1, 'hecho'); pasoAc(2, 'act'); msgAc('Instalando el servidor ' + esc(verNueva.servidor) + '… (puede tardar un minuto)'); return instalarConReintento(0); })
      .then(function (r) { pasoAc(2, 'hecho'); AJ.version = r.version; if (AJ.actualizacion) AJ.actualizacion.anterior = r.anterior; return 'ok'; })
      .catch(function (e) { var m = e.message || String(e); if (/API_DESACTIVADA/.test(m)) { guardar('mf-srv-manual', '1'); m = 'MANUAL'; } pasoAc(2, 'mal'); servidorGuiado(m); return 'guiado'; });
  }
  /** v2.30.0: si el servidor está ocupado (leyendo correos), espera y vuelve a intentar solo, hasta 3 veces */
  function instalarConReintento(n) {
    return llamar('actualizarServidor').catch(function (e) {
      var m = (e && e.message) || String(e);
      if (n >= 3 || !/candado|lock|ocupado|timed out|tiempo de espera/i.test(m)) throw e;
      msgAc('El servidor está ocupado revisando correos. Vuelvo a intentar en 20 segundos… (' + (n + 1) + ' de 3)');
      return new Promise(function (r) { setTimeout(r, 20000); }).then(function () { msgAc('Instalando el servidor ' + esc(verNueva.servidor) + '…'); return instalarConReintento(n + 1); });
    });
  }
  function servidorGuiado(motivo) {
    if (motivo === 'MANUAL') {
      msgAc('Hay servidor nuevo (<b>' + esc(verNueva.servidor) + '</b>). Tu servidor se actualiza a mano, desde la PC:');
      $('ac-extra').innerHTML = '<ol class="suave chico" style="margin:8px 0 0 18px;line-height:1.6"><li>Tocá “Copiar código nuevo” (o usá el Codigo.gs que te mandaron).</li><li>En Apps Script: <b>Código</b> → borrar todo → pegar → Guardar.</li><li>Implementar → Gestionar implementaciones → ✏ → Versión: <b>Nueva</b> → Implementar.</li></ol>' +
        '<div class="dos" style="margin-top:10px"><button class="btn" onclick="App.copiarCodigo(this)">📋 Copiar código nuevo</button><a class="btn sec" href="https://script.google.com/home" target="_blank" rel="noopener">Abrir Apps Script ↗</a></div>' +
        (cmpVer(verNueva.web, VERSION_WEB) > 0 ? '<button class="btn sec" style="margin-top:8px;width:100%" onclick="App.actualizarApp()">Actualizar la app ahora (' + esc(verNueva.web) + ')</button>' : '');
      return;
    }
    var porque = /API_DESACTIVADA/.test(motivo) ? 'Falta activar la <b>API de Google Apps Script</b> (una sola vez).' : /PERMISO_FALTA|UrlFetchApp|external_request|autorizaci/i.test(motivo) ? 'Falta darle a Google el permiso para conectarse a internet (una sola vez): en Apps Script elegí la función <b>autorizarActualizaciones</b>, tocá ▶ Ejecutar y en la ventana de Google marcá <b>Seleccionar todo</b> → Continuar.' : 'No se pudo instalar solo: ' + esc(motivo);
    msgAc(porque + ' Mientras tanto, actualizalo a mano:');
    $('ac-extra').innerHTML = '<ol class="suave chico" style="margin:8px 0 0 18px;line-height:1.6">' +
      (/API_DESACTIVADA/.test(motivo) ? '<li>Abrí <a href="https://script.google.com/home/usersettings" target="_blank" rel="noopener" class="enlace">script.google.com/home/usersettings</a> y encendé “API de Google Apps Script”. Después tocá Buscar actualizaciones otra vez.</li>' : '') +
      '<li>Tocá “Copiar código nuevo”.</li><li>Abrí Apps Script, borrá todo en <b>Código</b> y pegá.</li><li>Guardar → Implementar → Gestionar implementaciones → ✏ → Versión: <b>Nueva</b> → Implementar.</li>' + (/PERMISO_FALTA|UrlFetchApp|external_request|autorizaci/i.test(motivo) ? '<li>Arriba, junto a ▶ Ejecutar, elegí <b>autorizarActualizaciones</b> → ▶ Ejecutar → en la ventana de Google marcá <b>Seleccionar todo</b> → Continuar. Así la próxima vez se instala solo.</li>' : '') + '<li>Volvé aquí: la app lo detecta sola.</li></ol>' +
      '<div class="dos" style="margin-top:10px"><button class="btn" onclick="App.copiarCodigo(this)">📋 Copiar código nuevo</button><a class="btn sec" href="https://script.google.com/home" target="_blank" rel="noopener">Abrir Apps Script ↗</a></div>';
  }
  function copiarCodigo(b) {
    ocupar(b);
    fetch('servidor/Codigo.gs?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      return navigator.clipboard.writeText(t).then(function () { liberar(b, true); toast('📋 Código copiado (' + Math.round(t.length / 1024) + ' KB). Pegalo en Apps Script.', 5000); });
    }).catch(function (e) { liberar(b, false); toast('⚠️ No se pudo copiar: ' + (e.message || e)); });
  }
  function volverAnterior(b) {
    if (!confirmarDoble(b)) return;
    srv('volverVersionAnterior', [], function () { toast('✅ El servidor volvió a la versión anterior'); llamar('obtenerAjustes').then(function (x) { AJ = x; pintar(); }); }, b);
  }
  function confirmarDoble(b) { if (b.dataset.seguro === '1') return true; b.dataset.seguro = '1'; var n = b.querySelector('.nombre'); if (n) n.textContent = '¿Seguro? Tocá otra vez'; setTimeout(function () { b.dataset.seguro = ''; }, 4000); return false; }

  // ---------------------------------------------------------------- SUPER Y OTROS
  var PASILLOS = ['Frutas y verduras', 'Carnes', 'Lácteos y huevos', 'Granos y abarrotes', 'Panadería', 'Congelados', 'Bebidas', 'Limpieza', 'Cuidado personal', 'Bebé', 'Mascotas', 'Farmacia', 'Otros'];
  var IC_PASILLO = { 'Frutas y verduras': '🥑', 'Carnes': '🥩', 'Lácteos y huevos': '🥛', 'Granos y abarrotes': '🍚', 'Panadería': '🍞', 'Congelados': '🧊', 'Bebidas': '🧃', 'Limpieza': '🧻', 'Cuidado personal': '🧴', 'Bebé': '🍼', 'Mascotas': '🐾', 'Farmacia': '💊', 'Otros': '🛒' };
  var LISTA_BASE = [
    ['Frutas y verduras', ['Bananos', 'Tomates', 'Cebolla', 'Papas', 'Zanahoria', 'Chile dulce', 'Culantro', 'Limones', 'Aguacate', 'Manzanas', 'Papaya']],
    ['Carnes', ['Pollo', 'Carne molida', 'Bistec de res', 'Chuleta de cerdo', 'Pescado']],
    ['Lácteos y huevos', ['Leche', 'Huevos', 'Queso tierno', 'Natilla', 'Mantequilla', 'Yogurt']],
    ['Granos y abarrotes', ['Arroz', 'Frijoles', 'Azúcar', 'Sal', 'Aceite', 'Café', 'Salsa Lizano', 'Pasta', 'Atún', 'Avena', 'Harina', 'Salsa de tomate']],
    ['Panadería', ['Pan cuadrado', 'Tortillas']],
    ['Bebidas', ['Agua', 'Jugo', 'Refresco']],
    ['Limpieza', ['Papel higiénico', 'Jabón de platos', 'Detergente', 'Cloro', 'Bolsas de basura', 'Toallas de papel']],
    ['Cuidado personal', ['Pasta de dientes', 'Champú', 'Jabón de baño', 'Desodorante']],
    ['Mascotas', ['Alimento para mascota']]
  ];
  var REGLAS_PASILLO = [[/banano|tomate|cebolla|papa\b|papas|zanahoria|chile|culantro|lim[oó]n|aguacate|manzana|papaya|fruta|verdura|lechuga|pepino|ayote|pi[ñn]a|naranja|fresa|mango|uva|apio|ajo|br[oó]coli|elote/, 'Frutas y verduras'],
    [/pollo|carne|res\b|bistec|cerdo|chuleta|pescado|salchicha|jam[oó]n|tocineta|chorizo|camar[oó]n/, 'Carnes'], [/leche|huevo|queso|natilla|mantequilla|yogurt|yogur|crema/, 'Lácteos y huevos'],
    [/arroz|frijol|az[uú]car|sal\b|aceite|caf[eé]|lizano|pasta\b|espagueti|at[uú]n|avena|harina|salsa|cereal|galleta|sardina|maicena|gelatina|consom/, 'Granos y abarrotes'], [/pan\b|pan |tortilla|queque|bollo/, 'Panadería'],
    [/helado|congelad|hielo/, 'Congelados'], [/agua|jugo|refresco|gaseosa|cerveza|vino|soda/, 'Bebidas'], [/papel|jab[oó]n de platos|detergente|cloro|bolsa|toalla|desinfect|suavizante|escoba|esponja|limpia/, 'Limpieza'],
    [/pasta de dientes|cepillo|champ[uú]|jab[oó]n|desodorante|crema dental|toallas? sanitaria|rasuradora|acondicionador/, 'Cuidado personal'], [/pa[ñn]al|beb[eé]|toallitas/, 'Bebé'],
    [/mascota|perro|gato|arena/, 'Mascotas'], [/acetaminof|pastilla|medicina|vitamina|curita|alcohol/, 'Farmacia']];
  function pasilloDe(n) { var s = sinTildes(n); for (var i = 0; i < REGLAS_PASILLO.length; i++) if (REGLAS_PASILLO[i][0].test(s)) return REGLAS_PASILLO[i][1]; return 'Otros'; }
  var UNIDADES = ['u', 'kg', 'g', 'lb', 'L', 'ml', 'paq', 'docena'];
  function leerTextoItem(t) {
    t = String(t || '').trim(); if (!t) return null;
    var U = '(kg|kilos?|g|gr|gramos?|lb|libras?|l|lt|litros?|ml|u|und|unidades?|paq|paquetes?|docenas?)';
    var norm = function (u) { u = (u || '').toLowerCase(); return /^k/.test(u) ? 'kg' : /^(g|gr|gram)/.test(u) ? 'g' : /^(lb|lib)/.test(u) ? 'lb' : /^ml/.test(u) ? 'ml' : /^(l|lt|lit)/.test(u) ? 'L' : /^paq/.test(u) ? 'paq' : /^doc/.test(u) ? 'docena' : u ? 'u' : ''; };
    var m = t.match(new RegExp('^(\\d+(?:[.,]\\d+)?)\\s*' + U + '?\\.?\\s+(?:de\\s+)?(.+)$', 'i')) || null, q = '', u = '', n = t;
    if (m) { q = Number(m[1].replace(',', '.')); u = norm(m[2]) || 'u'; n = m[3]; }
    else { m = t.match(new RegExp('^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*' + U + '?\\.?$', 'i')); if (m) { n = m[1]; q = Number(m[2].replace(',', '.')); u = norm(m[3]) || 'u'; } }
    n = n.trim(); n = n.charAt(0).toUpperCase() + n.slice(1);
    return { n: n, q: q, u: u, p: pasilloDe(n) };
  }
  var LISTAS = leerJSONSeguro('mf-listas') || null, LISTA = null, listaModo = 'super', listaTimer = null, fotosMem = {}, listaCola = leerJSONSeguro('mf-lista-cola') || [];
  function cargarListas(cb) {
    llamar('listas').then(function (l) { LISTAS = l; guardar('mf-listas', JSON.stringify(l)); if (pantalla === 'super') pintar(); if (cb) cb(); }, function (e) { if (pantalla === 'super' && !LISTAS) { LISTAS = []; pintar(); } toast('⚠️ ' + (e.message || e)); });
  }
  function pSuper() {
    var h = cabSimple('Super y Otros', 'Listas de compras que podés compartir', null, botonNuevo('Nueva lista', 'App.formNuevaLista()'));
    if (!LISTAS) { h += '<div class="caja vacio"><div class="spinner" style="margin:0 auto 10px"></div>Cargando tus listas…</div>'; $('p-super').innerHTML = h; return cargarListas(); }
    if (!LISTAS.length) h += '<div class="vacio-lindo"><div style="font-size:46px">🛒</div><b>Todavía no tenés listas</b><div class="suave">Hacé tu lista del super con cantidades, marcala mientras comprás y compartila con quien quieras.</div><button class="btn" style="margin-top:12px" onclick="App.formNuevaLista()">Crear mi primera lista</button></div>';
    else h += LISTAS.map(function (l) {
      return '<button class="item lista-card" onclick="App.abrirLista(\'' + l.id + '\')"><span class="av-lista">' + esc(l.icono) + '</span><span class="cuerpo" style="flex:1;min-width:0"><b>' + esc(l.nombre) + '</b><span class="suave chico" style="display:block">' + l.total + ' cosa' + (l.total === 1 ? '' : 's') + (l.marcados ? ' · ' + l.marcados + ' en el carrito' : '') + '</span>' +
        (l.compartida ? '<span class="verde chico fuerte" style="display:block">👥 Compartida</span>' : '') + (l.consultas ? '<span class="acento chico fuerte" style="display:block">📷 ' + l.consultas + ' “¿este sirve?”</span>' : '') + '</span><span class="flecha">›</span></button>';
    }).join('');
    $('p-super').innerHTML = h;
    if (!pSuper.refrescado) { pSuper.refrescado = true; cargarListas(); }
  }
  var NL = { tipo: 'super' };
  function formNuevaLista(tipo) {
    var primera = !LISTAS || !LISTAS.length; NL.tipo = tipo || NL.tipo || 'super';
    var tienda = NL.tipo === 'tiendas', ics = tienda ? ['🛍', '👟', '👕', '🎒', '🎁', '🧳', '💄'] : ['🛒', '🥑', '💊', '🏠', '🎁', '🐾', '🧴'];
    var nom = $('nl-nombre') ? val('nl-nombre') : (primera ? 'Super semanal' : '');
    if (tienda && /^super semanal$/i.test(nom)) nom = '';
    var tarjeta = function (t, ic, n, d) { return '<button type="button" class="nl-tipo' + (NL.tipo === t ? ' on' : '') + '" onclick="App.formNuevaLista(\'' + t + '\')"><span style="font-size:26px">' + ic + '</span><b>' + n + '</b><span class="suave chico">' + d + '</span></button>'; };
    abrir('<h2>Nueva lista</h2><label class="campo"><span>Nombre</span><input id="nl-nombre" placeholder="' + (tienda ? 'Ej. Compras del viaje' : 'Ej. Super semanal') + '" value="' + esc(nom) + '"></label>' +
      '<div class="suave chico" style="margin-top:10px">Tipo de lista</div><div class="nl-tipos">' + tarjeta('super', '🛒', 'Super', 'por pasillos, cantidades') + tarjeta('tiendas', '🛍', 'Tiendas y mall', 'ropa, zapatos, tallas, para quién') + '</div>' +
      '<div class="suave chico" style="margin-top:12px">Ícono</div><div class="chips" id="nl-ic" style="margin-top:6px">' + ics.map(function (x, i) { return '<button class="chip' + (i ? '' : ' on') + '" onclick="App.nlIcono(this)">' + x + '</button>'; }).join('') + '</div>' +
      (tienda ? '<label class="campo"><span>¿Para quiénes? (separados por coma)</span><input id="nl-personas" placeholder="Ej. Fernando, Ana, Sofía" value="' + esc(miNombre()) + '"></label>' : '') +
      '<label class="check"><input type="checkbox" id="nl-base"' + (primera || tienda ? ' checked' : '') + '> ' + (tienda ? 'Empezar con una lista base de tiendas (ropa, calzado, medias, ropa interior, abrigos, perfumería…; antes de crearla quitás lo que no ocupás)' : 'Empezar con una lista base de super (unas 50 cosas típicas; antes de crearla quitás las que no usás)') + '</label>' +
      '<div class="acciones"><button class="btn" onclick="App.crearListaNueva(this)">Crear</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function nlIcono(b) { Array.prototype.forEach.call(document.querySelectorAll('#nl-ic .chip'), function (c) { c.classList.toggle('on', c === b); }); }
  function crearListaNueva(b) {
    var tienda = NL.tipo === 'tiendas', nombre = val('nl-nombre').trim() || (tienda ? 'Compras' : 'Lista'), ic = (document.querySelector('#nl-ic .chip.on') || {}).textContent || (tienda ? '🛍' : '🛒');
    var opc = { tipo: NL.tipo, personas: tienda ? val('nl-personas').split(',').map(function (x) { return x.trim(); }).filter(String) : [] };
    if ($('nl-base').checked) return elegirBase(nombre, ic, opc);
    srv('crearLista', [nombre, ic, [], opc], function (l) { cerrar(); LISTA = l; listaModo = 'editar'; cargarListas(); ir('lista'); }, b);
  }
  var baseTmp = null;
  function elegirBase(nombre, ic, opc) {
    baseTmp = { nombre: nombre, ic: ic, opc: opc || { tipo: 'super' } };
    var tienda = baseTmp.opc.tipo === 'tiendas', base = tienda ? TIENDAS.BASE : LISTA_BASE, icg = tienda ? TIENDAS.IC : IC_PASILLO;
    abrir('<h2>Lista base</h2><div class="suave">' + (tienda ? 'Marcá lo que quieren comprar (empieza todo desmarcado). Después le ponés talla, color y para quién.' : 'Desmarcá lo que no comprás. Después la editás como querás.') + '</div>' + base.map(function (g) {
      return '<div class="seccion-t fila" style="margin-top:14px"><span>' + icg[g[0]] + ' ' + g[0] + '</span><button type="button" class="enlace-mini" onclick="App.baseSeccion(this)">todas</button></div>' + g[1].map(function (n) { return '<label class="check" style="margin-top:8px"><input type="checkbox" class="lb-it" data-p="' + esc(g[0]) + '" value="' + esc(n) + '"' + (tienda ? '' : ' checked') + '> ' + esc(n) + '</label>'; }).join('');
    }).join('') + '<div class="acciones"><button class="btn" onclick="App.crearConBase(this)">Crear lista</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function baseSeccion(b) {
    var cajas = [], e = b.parentNode.nextElementSibling;
    while (e && !e.classList.contains('seccion-t')) { var c = e.querySelector && e.querySelector('input.lb-it'); if (c) cajas.push(c); e = e.nextElementSibling; }
    var todas = cajas.every(function (c) { return c.checked; }); cajas.forEach(function (c) { c.checked = !todas; }); b.textContent = todas ? 'todas' : 'ninguna';
  }
  function crearConBase(b) {
    var items = Array.prototype.filter.call(document.querySelectorAll('.lb-it'), function (x) { return x.checked; }).map(function (x) { return { n: x.value, q: '', u: '', p: x.dataset.p }; });
    srv('crearLista', [baseTmp.nombre, baseTmp.ic, items, baseTmp.opc], function (l) { cerrar(); LISTA = l; listaModo = 'editar'; cargarListas(); ir('lista'); toast('✅ Lista creada con ' + items.length + ' cosas'); }, b);
  }
  function abrirLista(id) {
    var cache = leerJSONSeguro('mf-lista-' + id);
    LISTA = cache || { id: id, nombre: '…', icono: '🛒', items: [], v: 0, cargando: true };
    listaModo = guardado('mf-lista-modo', 'super');
    ir('lista');
    refrescarLista(true);
  }
  function reaplicarListaCola(l) { listaCola.filter(function (x) { return x.id === l.id; }).forEach(function (x) { aplicarOpLocal(l, x.op); }); return l; }
  function refrescarLista(forzar) {
    if (!LISTA) return;
    var id = LISTA.id;
    llamar('obtenerLista', [id, forzar ? 0 : LISTA.v]).then(function (r) {
      if (!LISTA || LISTA.id !== id || r.sinCambios) return;
      var antes = LISTA.cambio;
      LISTA = reaplicarListaCola(r); guardar('mf-lista-' + id, JSON.stringify(r));
      if (r.cambio && antes && r.cambio.cuando !== antes.cuando && r.cambio.txt.indexOf(miNombre() + ' ') !== 0 && avCfg().tipos.super !== false) toast('🛒 ' + r.cambio.txt, 4000);
      if (pantalla === 'lista' && !escribiendoLista()) pintar();
    }, function () { /* sin señal: se ve lo guardado */ });
    enviarListaCola();
  }
  function escribiendoLista() { var e = document.activeElement; return e && /INPUT|TEXTAREA/.test(e.tagName); }
  function cicloLista() {
    clearTimeout(listaTimer);
    listaTimer = setTimeout(function () { if (pantalla === 'lista' && !document.hidden) refrescarLista(false); if (pantalla === 'lista') cicloLista(); }, 4000);
  }
  function aplicarOpLocal(l, op) {
    var it = op.item ? (l.items || []).filter(function (x) { return x.id === op.item; })[0] : null, yo = miNombre();
    if (op.t === 'marcar' && it) { it.on = !!op.on; it.por = op.on ? yo : ''; if (op.on) it.estado = ''; if (!op.on) it.pagado = ''; }
    else if (op.t === 'pagado' && it) { it.pagado = Number(op.monto) > 0 ? Number(op.monto) : ''; if (op.medio !== undefined) it.medio = op.medio; if (it.pagado) { it.on = true; it.por = yo; } }
    else if (op.t === 'encargante' && op.datos) {
      l.encargantes = l.encargantes || []; var e0 = l.encargantes.filter(function (e) { return e.n === (op.antes || op.datos.n); })[0];
      if (e0) { if (op.antes && op.antes !== op.datos.n) l.items.forEach(function (x) { if (x.enc === op.antes) x.enc = op.datos.n; }); Object.assign(e0, op.datos); } else l.encargantes.push(Object.assign({ adelanto: 0, moneda: 'USD', estado: '' }, op.datos));
    }
    else if (op.t === 'quitarEncargante') { l.encargantes = (l.encargantes || []).filter(function (e) { return e.n !== op.n; }); l.items = l.items.filter(function (x) { return x.enc !== op.n; }); }
    else if (op.t === 'personas') l.personas = op.personas || [];
    else if (op.t === 'nohay' && it) { it.estado = 'nohay'; it.on = false; it.por = yo; }
    else if (op.t === 'agregar' && op.datos) { if (!l.items.some(function (x) { return x.id === op.datos.id; })) l.items.push(Object.assign({ on: false, estado: '', foto: '', nota: '' }, op.datos)); }
    else if (op.t === 'editar' && it) Object.assign(it, op.datos);
    else if (op.t === 'quitar' && it) l.items.splice(l.items.indexOf(it), 1);
    else if (op.t === 'consulta' && it) it.consulta = { foto: op.foto, msg: op.msg, por: yo, cuando: new Date().toISOString(), resp: null };
    else if (op.t === 'responder' && it && it.consulta) { it.consulta.resp = { si: !!op.si, msg: op.msg || '', por: yo }; if (op.si) it.on = true; }
    else if (op.t === 'editable') l.editable = !!op.on;
    else if (op.t === 'renombrar' && op.nombre) l.nombre = op.nombre;
    else if (op.t === 'terminar') {
      if (op.pendientes === 'borrar' || op.pendientes === 'mover') l.items = l.items.filter(function (x) { return x.on || x.enc; });
      l.items.forEach(function (x) { if (x.enc) return; x.on = false; x.por = ''; x.estado = ''; x.consulta = null; x.pagado = ''; });
    }
  }
  function listaOp(op, desc) {
    if (!LISTA) return;
    if (op.t === 'agregar' && op.datos && !op.datos.id) op.datos.id = 'n' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    aplicarOpLocal(LISTA, op);
    listaCola.push({ id: LISTA.id, op: op, desc: desc || '' }); guardar('mf-lista-cola', JSON.stringify(listaCola));
    guardar('mf-lista-' + LISTA.id, JSON.stringify(LISTA));
    pintar(); enviarListaCola();
  }
  var enviandoLista = false;
  function enviarListaCola() {
    if (enviandoLista || !listaCola.length) return;
    enviandoLista = true;
    var x = listaCola[0];
    llamar('cambiarLista', [x.id, x.op, miNombre()]).then(function (r) {
      listaCola.shift(); guardar('mf-lista-cola', JSON.stringify(listaCola)); enviandoLista = false;
      if (LISTA && LISTA.id === r.id) { LISTA = reaplicarListaCola(r); guardar('mf-lista-' + r.id, JSON.stringify(r)); if (pantalla === 'lista' && !escribiendoLista()) pintar(); }
      if (listaCola.length) enviarListaCola();
    }, function (e) {
      enviandoLista = false;
      if (!e.red) { listaCola.shift(); guardar('mf-lista-cola', JSON.stringify(listaCola)); toast('⚠️ ' + (e.message || e)); refrescarLista(true); }
    });
  }
  function fotoSrc(fid, img) {
    if (!fid) return;
    if (fotosMem[fid]) { if (img) img.src = fotosMem[fid]; return; }
    try { var s = sessionStorage.getItem('mf-foto-' + fid); if (s) { fotosMem[fid] = s; if (img) img.src = s; return; } } catch (e) { /* nada */ }
    llamar('fotoLista', [fid]).then(function (d) { if (!d) return; fotosMem[fid] = d; try { sessionStorage.setItem('mf-foto-' + fid, d); } catch (e) { /* lleno */ } pintarFotos(); });
  }
  function pintarFotos() { Array.prototype.forEach.call(document.querySelectorAll('img[data-foto]'), function (i) { var f = i.getAttribute('data-foto'); if (fotosMem[f]) i.src = fotosMem[f]; else fotoSrc(f); }); }
  function miniFoto(it, accion) {
    return it.foto ? '<button class="mini-foto" onclick="' + accion + '"><img data-foto="' + esc(it.foto) + '" alt=""></button>'
      : '<button class="mini-foto vacia" onclick="' + accion + '" aria-label="Agregar foto">📷</button>';
  }
  function qtyTxt(it) { return it.q !== '' && it.q !== null && it.q !== undefined ? String(it.q).replace('.', ',') + ' ' + (it.u || 'u') : ''; }
  function grupos(items) {
    var g = {}; items.forEach(function (it) { var p = it.p || pasilloDe(it.n); (g[p] = g[p] || []).push(it); });
    return PASILLOS.filter(function (p) { return g[p]; }).map(function (p) { return [p, g[p]]; });
  }
  function pLista() {
    if (!LISTA) return ir('super');
    if (LISTA.tipo === 'tiendas') return pListaTienda();
    var L = LISTA, it = L.items || [], marc = it.filter(function (x) { return x.on; }).length;
    var h = cabSimple(esc(L.icono) + ' ' + esc(L.nombre), it.length + ' cosa' + (it.length === 1 ? '' : 's') + (L.token ? ' · 👥 compartida' : ''), 'App.ir(\'super\')');
    h += '<div class="chips desliza" style="margin:-6px 0 12px"><button class="chip' + (listaModo === 'super' ? ' on' : '') + '" onclick="App.modoLista(\'super\')">🛒 En el super</button><button class="chip' + (listaModo === 'editar' ? ' on' : '') + '" onclick="App.modoLista(\'editar\')">✏ Editar</button><button class="chip" onclick="App.compartirLista()">👥 Compartir</button><button class="chip" onclick="App.menuLista()">⋯</button></div>';
    if (L.cargando && !it.length) h += '<div class="caja vacio"><div class="spinner" style="margin:0 auto 10px"></div>Cargando…</div>';
    if (L.cambio && L.cambio.txt) h += '<div class="suave chico" style="margin:-4px 0 10px">● ' + esc(L.cambio.txt) + ' · ' + hace(L.cambio.cuando) + '</div>';
    // preguntas "¿este sirve?" que me toca responder (o que esperan respuesta)
    it.filter(function (x) { return x.consulta && !x.consulta.resp; }).forEach(function (x) {
      var mia = x.consulta.por === miNombre();
      h += '<div class="consulta-card"><div class="fila"><b>📷 ' + (mia ? 'Preguntaste' : esc(x.consulta.por) + ' pregunta') + ': ¿este sirve?</b><span class="suave chico">' + hace(x.consulta.cuando) + '</span></div><div class="suave chico">' + esc(x.n) + (qtyTxt(x) ? ' · ' + esc(qtyTxt(x)) : '') + '</div>' +
        '<div class="dos" style="margin-top:8px"><div><div class="suave chico">EL QUE PEDISTE</div>' + (x.foto ? '<img class="foto-c" data-foto="' + esc(x.foto) + '" alt="">' : '<div class="foto-c vacia">sin foto</div>') + '</div><div><div class="suave chico">EL QUE HAY</div>' + (x.consulta.foto ? '<img class="foto-c" data-foto="' + esc(x.consulta.foto) + '" alt="">' : '<div class="foto-c vacia">sin foto</div>') + '</div></div>' +
        (x.consulta.msg ? '<div class="msg-c">' + esc(x.consulta.por) + ': “' + esc(x.consulta.msg) + '”</div>' : '') +
        (mia ? '<div class="suave chico" style="margin-top:8px">⏳ Esperando respuesta…</div>' : '<div class="dos" style="margin-top:10px"><button class="btn" onclick="App.responderConsulta(\'' + x.id + '\',true)">✓ Sí, llevalo</button><button class="btn sec" onclick="App.responderConsulta(\'' + x.id + '\',false)">✗ No, dejalo</button></div>') + '</div>';
    });
    if (listaModo === 'editar') {
      h += '<div class="agregar-it"><input id="li-nuevo" placeholder="＋ Agregar… (ej. “2 kg arroz”)" autocomplete="off" onkeydown="if(event.key===\'Enter\')App.agregarItem()"><button class="btn chico" onclick="App.agregarItem()">Agregar</button></div>';
      if (!it.length && !L.cargando) h += '<div class="caja vacio">Escribí arriba lo que necesitás comprar.<br><button class="btn sec chico" style="margin-top:10px" onclick="App.agregarBasicos()">⭐ Agregar básicos</button></div>';
      grupos(it).forEach(function (g) {
        h += '<div class="seccion-t">' + IC_PASILLO[g[0]] + ' ' + esc(g[0]) + '</div><div class="caja sinpad">' + g[1].map(function (x) {
          return '<div class="it-ed">' + miniFoto(x, 'App.formItem(\'' + x.id + '\')') + '<button class="it-nom" onclick="App.formItem(\'' + x.id + '\')"><b>' + esc(x.n) + '</b>' + (x.nota ? '<span class="suave chico">' + esc(x.nota) + '</span>' : '') + '</button>' +
            '<span class="stepper"><button onclick="App.cantItem(\'' + x.id + '\',-1)" aria-label="Menos">−</button><b>' + (esc(qtyTxt(x)) || '—') + '</b><button class="mas" onclick="App.cantItem(\'' + x.id + '\',1)" aria-label="Más">+</button></span></div>';
        }).join('') + '</div>';
      });
      if (it.length) h += '<div class="chips" style="margin-top:12px;flex-wrap:wrap"><button class="chip" onclick="App.agregarBasicos()">⭐ Agregar básicos</button><button class="chip" onclick="App.loDeSiempre()">🔁 Lo de siempre</button></div>';
    } else {
      var pend = it.filter(function (x) { return !x.on; }), en = it.filter(function (x) { return x.on; });
      h += '<div class="caja" style="padding:12px 14px"><div class="fila" style="font-size:14px"><b>' + marc + ' de ' + it.length + ' en el carrito</b><span class="suave">' + (it.length - marc ? 'faltan ' + (it.length - marc) : 'listo ✓') + '</span></div>' + barra(it.length ? marc / it.length : 0, false) + '</div>';
      grupos(pend).forEach(function (g) {
        h += '<div class="seccion-t">' + IC_PASILLO[g[0]] + ' ' + esc(g[0]) + '</div><div class="caja sinpad">' + g[1].map(filaSuper).join('') + '</div>';
      });
      if (en.length) h += plegable('carrito', '✓ En el carrito (' + en.length + ')', '', '<div class="caja sinpad">' + en.map(filaSuper).join('') + '</div>');
      if (it.length) h += '<button class="btn" style="margin-top:14px;width:100%;justify-content:center" onclick="App.formTerminar()">Terminar compra</button>';
    }
    $('p-lista').innerHTML = h;
    pintarFotos(); cicloLista();
    if (listaModo === 'super') pantallaEncendida(true);
  }
  function filaSuper(x) {
    return '<div class="it-su' + (x.on ? ' on' : '') + '"><label class="it-check"><input type="checkbox"' + (x.on ? ' checked' : '') + ' onchange="App.marcarItem(\'' + x.id + '\',this.checked)" aria-label="' + esc(x.n) + '"></label>' +
      miniFoto(x, 'App.verItem(\'' + x.id + '\')') + '<button class="it-nom" onclick="App.verItem(\'' + x.id + '\')"><b>' + esc(x.n) + '</b>' +
      '<span class="suave chico">' + [x.nota ? esc(x.nota) : '', x.estado === 'nohay' ? '<span class="rojo">✗ ' + esc(x.por || '') + ': no hay</span>' : '', x.on && x.por && x.por !== miNombre() ? esc(x.por) + ' lo marcó' : ''].filter(String).join(' · ') + '</span></button>' +
      '<b class="it-q">' + esc(qtyTxt(x)) + '</b></div>';
  }
  function hace(iso) { var s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000); return s < 60 ? 'hace ' + Math.round(s) + ' s' : s < 3600 ? 'hace ' + Math.round(s / 60) + ' min' : s < 86400 ? 'hace ' + Math.round(s / 3600) + ' h' : fechaCorta(iso); }
  var wakeLock = null;
  function pantallaEncendida(on) {
    try {
      if (on && !wakeLock && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; w.addEventListener('release', function () { wakeLock = null; }); }).catch(function () { /* nada */ });
      if (!on && wakeLock) { wakeLock.release(); wakeLock = null; }
    } catch (e) { /* nada */ }
  }
  function modoLista(m) { listaModo = m; guardar('mf-lista-modo', m); if (m !== 'super') pantallaEncendida(false); pintar(); }
  function itemPor(id) { return (LISTA.items || []).filter(function (x) { return x.id === id; })[0]; }
  function marcarItem(id, on) { if (navigator.vibrate && on) { try { navigator.vibrate(15); } catch (e) { /* nada */ } } listaOp({ t: 'marcar', item: id, on: !!on }); }
  function agregarItem() {
    var d = LISTA.tipo === 'tiendas' ? TIENDAS.leer(val('li-nuevo'), LISTA.personas) : leerTextoItem(val('li-nuevo')); if (!d) return;
    var ya = (LISTA.items || []).filter(function (x) { return sinTildes(x.n) === sinTildes(d.n) && (x.para || '') === (d.para || ''); })[0];
    if (ya) { toast(d.n + ' ya está en la lista'); return; }
    listaOp({ t: 'agregar', datos: d }, 'Agregar ' + d.n);
    setTimeout(function () { var i = $('li-nuevo'); if (i) { i.value = ''; i.focus(); } }, 50);
  }
  function cantItem(id, d) {
    var x = itemPor(id); if (!x) return;
    var paso = x.u === 'kg' || x.u === 'L' ? 0.5 : x.u === 'g' || x.u === 'ml' ? 100 : 1;
    var q = Math.max(0, Math.round(((Number(x.q) || 0) + d * paso) * 100) / 100);
    listaOp({ t: 'editar', item: id, datos: { q: q || '', u: x.u || (q ? 'u' : '') } });
  }
  function formItem(id) {
    if (LISTA.tipo === 'tiendas') return formItemTienda(id);
    var x = id ? itemPor(id) : { n: '', q: '', u: 'u', p: 'Otros', nota: '', foto: '' };
    if (!x) return;
    abrir('<h2>' + (id ? esc(x.n) : 'Nueva cosa') + '</h2>' +
      '<div class="caja" style="flex-direction:row;gap:14px;align-items:center"><div class="foto-g' + (x.foto ? '' : ' vacia') + '" id="fi-prev">' + (x.foto ? '<img data-foto="' + esc(x.foto) + '" alt="">' : '📷') + '</div>' +
      '<div style="flex:1"><b>Foto (opcional)</b><div class="suave chico">Para no confundir marcas o tamaños</div><div class="chips" style="margin-top:8px;flex-wrap:wrap"><button class="chip" onclick="App.fotoItem(\'' + (id || '') + '\',true)">📷 Cámara</button><button class="chip" onclick="App.fotoItem(\'' + (id || '') + '\',false)">🖼 Galería</button>' + (x.foto ? '<button class="chip" onclick="App.quitarFotoItem(\'' + id + '\')">Quitar</button>' : '') + '</div></div></div>' +
      '<label class="campo"><span>Nombre</span><input id="fi-n" value="' + esc(x.n) + '"></label>' +
      '<div class="dos"><label class="campo"><span>Cantidad</span><input id="fi-q" inputmode="decimal" value="' + esc(String(x.q === '' || x.q === undefined ? '' : x.q).replace('.', ',')) + '"></label><label class="campo"><span>Unidad</span><select id="fi-u">' + UNIDADES.map(function (u) { return '<option' + ((x.u || 'u') === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></label></div>' +
      '<label class="campo"><span>Pasillo</span><select id="fi-p">' + PASILLOS.map(function (p) { return '<option' + ((x.p || pasilloDe(x.n)) === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></label>' +
      '<label class="campo"><span>Nota</span><input id="fi-nota" placeholder="Ej. El de fresa, botella de 1 L" value="' + esc(x.nota || '') + '"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarItem(\'' + (id || '') + '\')">Guardar</button>' + (id ? '<button class="btn sec peligro" id="fi-borrar" onclick="App.quitarItem(\'' + id + '\')">Quitar de la lista</button>' : '') + '<button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    pintarFotos();
  }
  function guardarItem(id) {
    var n = val('fi-n').trim(); if (!n) return toast('Escribí el nombre.');
    var d = LISTA.tipo === 'tiendas' ? datosItemTienda() : { n: n, q: C.leerNumero(val('fi-q')) || '', u: val('fi-u'), p: val('fi-p'), nota: val('fi-nota').trim() };
    if (id) listaOp({ t: 'editar', item: id, datos: d }, 'Cambiar ' + n); else listaOp({ t: 'agregar', datos: d }, 'Agregar ' + n);
    cerrar();
  }
  function quitarItem(id) { var b = $('fi-borrar'); if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Tocá otra vez'; return; } var x = itemPor(id); listaOp({ t: 'quitar', item: id }, 'Quitar ' + (x ? x.n : '')); cerrar(); }
  /** Foto: se achica en el teléfono (≈ 25–45 KB) y se guarda en tu hoja */
  function elegirFoto(camara) {
    return new Promise(function (ok, mal) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (camara) inp.setAttribute('capture', 'environment');
      inp.onchange = function () { var f = inp.files && inp.files[0]; if (!f) return mal(new Error('sin foto')); achicarFoto(f).then(ok, mal); };
      inp.click();
    });
  }
  function achicarFoto(f) {
    return new Promise(function (ok, mal) {
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        var lado = 520, q = 0.72, intento = 0, d;
        do {
          var e = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          d = c.toDataURL('image/jpeg', q); lado = Math.round(lado * 0.85); q = Math.max(0.45, q - 0.07); intento++;
        } while (d.length > 45000 && intento < 8);
        URL.revokeObjectURL(url);
        d.length > 47000 ? mal(new Error('La foto quedó muy grande.')) : ok(d);
      };
      img.onerror = function () { URL.revokeObjectURL(url); mal(new Error('No se pudo leer la foto.')); };
      img.src = url;
    });
  }
  function fotoItem(id, camara) {
    elegirFoto(camara).then(function (d) {
      var p = $('fi-prev'); if (p) { p.className = 'foto-g'; p.innerHTML = '<img src="' + d + '" alt="">'; }
      toast('Subiendo la foto…');
      return llamar('subirFotoLista', [LISTA.id, d]).then(function (fid) {
        fotosMem[fid] = d;
        if (id) listaOp({ t: 'editar', item: id, datos: { foto: fid } }, 'Foto de ' + (itemPor(id) || {}).n);
        else { var dn = LISTA.tipo === 'tiendas' ? datosItemTienda() : { n: val('fi-n').trim() || 'Producto', q: C.leerNumero(val('fi-q')) || '', u: val('fi-u'), p: val('fi-p'), nota: val('fi-nota').trim() }; dn.n = dn.n || 'Producto'; dn.foto = fid; listaOp({ t: 'agregar', datos: dn }, 'Agregar ' + dn.n); cerrar(); }
        toast('✅ Foto guardada');
      });
    }).catch(function (e) { if (e && e.message !== 'sin foto') toast('⚠️ ' + e.message); });
  }
  function quitarFotoItem(id) { listaOp({ t: 'editar', item: id, datos: { foto: '' } }, 'Quitar foto'); cerrar(); }
  function verItem(id) {
    var x = itemPor(id); if (!x) return;
    var tienda = LISTA.tipo === 'tiendas';
    abrir('<div class="fila"><h2 style="margin:0">' + esc(x.n) + '</h2><b>' + (tienda ? (x.max ? '≤ ' + numTexto(Number(x.max)) : '') : esc(qtyTxt(x))) + '</b></div>' + (tienda && TIENDAS.etiquetas(x).length ? '<div class="tgs" style="margin:6px 0">' + TIENDAS.etiquetas(x).map(function (t) { return '<span class="tg">' + esc(t) + '</span>'; }).join('') + '</div>' : '') + (x.nota ? '<div class="suave">“' + esc(x.nota) + '”</div>' : '') +
      (x.foto ? '<img class="foto-grande" data-foto="' + esc(x.foto) + '" alt="">' : '<div class="foto-grande vacia" onclick="App.cerrar();App.formItem(\'' + id + '\')">📷<span class="suave chico">Sin foto · tocá para agregar una</span></div>') +
      '<div class="acciones"><button class="btn" style="background:var(--positivo);border-color:var(--positivo);color:#111" onclick="App.cerrar();App.' + (x.enc ? 'marcarEnc' : 'marcarItem') + '(\'' + id + '\',true)">' + (tienda ? '✓ Lo compré' : '✓ Este es, va al carrito') + '</button>' +
      '<button class="btn sec" onclick="App.preguntarItem(\'' + id + '\')">📷 No está igual · ¿este sirve?</button><button class="btn sec" onclick="App.cerrar();App.noHayItem(\'' + id + '\')">✗ No hay</button></div>');
    pintarFotos();
  }
  function noHayItem(id) { listaOp({ t: 'nohay', item: id }, 'No hay'); }
  function preguntarItem(id) {
    elegirFoto(true).then(function (d) {
      abrir('<h2>📷 ¿Este sirve?</h2><img class="foto-grande" src="' + d + '" alt=""><label class="campo"><span>Mensaje corto (opcional)</span><input id="pq-msg" placeholder="Ej. No hay de fresa, ¿llevo de mora?"></label>' +
        '<div class="acciones"><button class="btn" id="pq-ok" onclick="App.enviarPregunta(\'' + id + '\')">Preguntar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
      preguntarItem.foto = d;
    }).catch(function (e) { if (e && e.message !== 'sin foto') toast('⚠️ ' + e.message); });
  }
  function enviarPregunta(id) {
    var d = preguntarItem.foto, b = $('pq-ok'); ocupar(b);
    llamar('subirFotoLista', [LISTA.id, d]).then(function (fid) { fotosMem[fid] = d; liberar(b, true); cerrar(); listaOp({ t: 'consulta', item: id, foto: fid, msg: val('pq-msg') }, '¿Este sirve?'); toast('📷 Pregunta enviada'); },
      function (e) { liberar(b, false); toast('⚠️ ' + (e.message || e)); });
  }
  function responderConsulta(id, si) { listaOp({ t: 'responder', item: id, si: !!si }, si ? 'Sí, llevalo' : 'No, dejalo'); }
  function agregarBasicos() {
    var ya = {}; (LISTA.items || []).forEach(function (x) { ya[sinTildes(x.n)] = 1; });
    var tienda = LISTA.tipo === 'tiendas', base = tienda ? TIENDAS.BASE : LISTA_BASE, icg = tienda ? TIENDAS.IC : IC_PASILLO;
    abrir('<h2>⭐ ' + (tienda ? 'Lo más común en tiendas' : 'Agregar básicos') + '</h2><div class="suave">Marcá lo que querés sumar a esta lista.</div>' + base.map(function (g) {
      var f = g[1].filter(function (n) { return !ya[sinTildes(n)]; });
      return f.length ? '<div class="seccion-t" style="margin-top:12px">' + icg[g[0]] + ' ' + g[0] + '</div>' + f.map(function (n) { return '<label class="check" style="margin-top:8px"><input type="checkbox" class="ab-it" data-p="' + esc(g[0]) + '" value="' + esc(n) + '"> ' + esc(n) + '</label>'; }).join('') : '';
    }).join('') + '<div class="acciones"><button class="btn" onclick="App.guardarBasicos()">Agregar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarBasicos() {
    var l = Array.prototype.filter.call(document.querySelectorAll('.ab-it'), function (x) { return x.checked; });
    l.forEach(function (x) { listaOp({ t: 'agregar', datos: { n: x.value, q: '', u: '', p: x.dataset.p } }, 'Agregar ' + x.value); });
    cerrar(); if (l.length) toast('✅ ' + l.length + ' agregadas');
  }
  function loDeSiempre() { toast('Lo de siempre: al terminar cada compra, la lista se conserva con sus cantidades. Solo se limpian las marcas.', 6000); }
  function compartirLista() {
    var L = LISTA;
    var pintarC = function (tok, impl) {
      var link = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '') + 'lista.html#s=' + encodeURIComponent(impl) + '&k=' + encodeURIComponent(tok);
      compartirLista.link = link;
      abrir('<h2>👥 Compartir “' + esc(L.nombre) + '”</h2><div class="suave">Quien tenga el link ve y marca <b>solo esta lista</b>. No ve tus cuentas, sobres ni montos. No necesita instalar nada.</div>' +
        '<div class="caja" style="margin-top:12px;font-size:13px;word-break:break-all" class="suave">' + esc(link.replace(/k=(.{6}).*/, 'k=$1…')) + '</div>' +
        '<div class="dos"><button class="btn" onclick="App.enviarLink()">📤 Enviar</button><button class="btn sec" onclick="App.copiarLink()">Copiar</button></div>' +
        '<label class="check"><input type="checkbox"' + (L.editable !== false ? ' checked' : '') + ' onchange="App.listaEditable(this.checked)"> Pueden agregar, cambiar y quitar cosas</label>' +
        '<div class="acciones"><button class="btn sec" onclick="App.nuevoLink(this)">⟲ Cambiar link (el viejo deja de servir)</button><button class="btn sec peligro" onclick="App.dejarCompartir(this)">Dejar de compartir</button><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
    };
    abrir('<h2>👥 Compartir</h2><div class="caja vacio"><div class="spinner" style="margin:0 auto 10px"></div>Preparando el link…</div>');
    llamar('linkLista', [L.id, false]).then(function (r) { L.token = r.token; pintarC(r.token, r.implementacion); }, function (e) { cerrar(); toast('⚠️ ' + (e.message || e)); });
  }
  function enviarLink() {
    var url = compartirLista.link;
    if (navigator.share) navigator.share({ title: LISTA.nombre, text: '🛒 ' + LISTA.nombre + ': abrí la lista y marcá lo que vas metiendo al carrito', url: url }).catch(function () { /* cancelado */ });
    else copiarLink();
  }
  function copiarLink() { navigator.clipboard.writeText(compartirLista.link).then(function () { toast('📋 Link copiado'); }, function () { toast('No se pudo copiar'); }); }
  function listaEditable(on) { listaOp({ t: 'editable', on: !!on }, on ? 'Pueden editar' : 'Solo marcar'); }
  function nuevoLink(b) { ocupar(b); llamar('linkLista', [LISTA.id, true]).then(function (r) { liberar(b, true); LISTA.token = r.token; compartirLista(); toast('⟲ Link nuevo: el anterior ya no sirve'); }, function (e) { liberar(b, false); toast('⚠️ ' + (e.message || e)); }); }
  function dejarCompartir(b) { if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Tocá otra vez'; return; } srv('quitarLinkLista', [LISTA.id], function () { LISTA.token = ''; cerrar(); pintar(); toast('La lista ya no está compartida'); }, b); }
  function menuLista() {
    abrir('<h2>' + esc(LISTA.icono) + ' ' + esc(LISTA.nombre) + '</h2><label class="campo"><span>Nombre</span><input id="ml-n" value="' + esc(LISTA.nombre) + '"></label>' +
      '<label class="campo"><span>Tu nombre en las listas</span><input id="ml-yo" value="' + esc(miNombre()) + '"></label>' +
      (LISTA.tipo === 'tiendas' ? '<label class="campo"><span>Personas de la lista (separadas por coma)</span><input id="ml-personas" value="' + esc((LISTA.personas || []).join(', ')) + '"></label>' : '') +
      '<div class="acciones"><button class="btn" onclick="App.guardarMenuLista()">Guardar</button><button class="btn sec peligro" id="ml-borrar" onclick="App.borrarLista(this)">Borrar esta lista</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarMenuLista() {
    var n = val('ml-n').trim(), yo = val('ml-yo').trim();
    if (yo) { guardar('mf-mi-nombre', yo.slice(0, 30)); if (yo !== PREFS().miNombre) guardarPrefs({ miNombre: yo.slice(0, 30) }, 'Tu nombre'); }
    if (n && n !== LISTA.nombre) { LISTA.nombre = n; listaOp({ t: 'renombrar', nombre: n }, 'Renombrar lista'); }
    if ($('ml-personas')) { var ps = val('ml-personas').split(',').map(function (x) { return x.trim(); }).filter(String); if (ps.join('|') !== (LISTA.personas || []).join('|')) listaOp({ t: 'personas', personas: ps }, 'Personas de la lista'); }
    cerrar(); pintar();
  }
  function borrarLista(b) { if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Se borra para todos'; return; } srv('eliminarLista', [LISTA.id], function () { cerrar(); LISTA = null; LISTAS = null; ir('super'); toast('Lista borrada'); }, b); }
  // ---- v2.10.4 · listas de Tiendas y mall
  var vistaTienda = guardado('mf-lista-vista', 'persona');
  function gruposTienda(items, por) {
    var g = {}, orden = [];
    items.forEach(function (x) { var k = por === 'persona' ? (x.para || 'Sin asignar') : por === 'tienda' ? (x.tienda || 'Sin tienda') : (x.p || TIENDAS.seccionDe(x.n)); if (!g[k]) { g[k] = []; orden.push(k); } g[k].push(x); });
    if (por === 'seccion') orden = TIENDAS.SECCIONES.filter(function (k) { return g[k]; }).concat(orden.filter(function (k) { return TIENDAS.SECCIONES.indexOf(k) < 0; }));
    else if (por === 'persona') { var ps = (LISTA.personas || []).concat(['Todos']); orden.sort(function (a, b) { var ia = ps.indexOf(a), ib = ps.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); }); }
    else orden.sort(function (a, b) { return (a === 'Sin tienda') - (b === 'Sin tienda') || a.localeCompare(b, 'es'); });
    return orden.map(function (k) { return [k, g[k]]; });
  }
  function icGrupo(k, por) { return por === 'persona' ? (k === 'Todos' ? '👪' : k === 'Sin asignar' ? '•' : '👤') : por === 'tienda' ? '🏬' : (TIENDAS.IC[k] || '🛍'); }
  function pListaTienda() {
    var L = LISTA, todos = L.items || [], editar = listaModo === 'editar';
    var nEnc = todos.filter(function (x) { return x.enc; }).length, it = todos.filter(function (x) { return !x.enc; }), marc = it.filter(function (x) { return x.on; }).length;
    autoEncargos();
    var h = cabSimple(esc(L.icono) + ' ' + esc(L.nombre), '🛍 Tiendas y mall · ' + todos.length + ' cosa' + (todos.length === 1 ? '' : 's') + (L.token ? ' · 👥 compartida' : ''), 'App.ir(\'super\')');
    h += '<div class="tabs-lista"><button class="' + (tabTienda !== 'enc' ? 'on' : '') + '" onclick="App.tabLista(\'nuestras\')">🛍 Nuestras · ' + it.length + '</button><button class="' + (tabTienda === 'enc' ? 'on' : '') + '" onclick="App.tabLista(\'enc\')">📦 Encargos · ' + nEnc + '</button></div>';
    if (tabTienda === 'enc') { $('p-lista').innerHTML = h + htmlEncargos(editar); pintarFotos(); cicloLista(); return; }
    h += '<div class="chips desliza" style="margin:-6px 0 8px"><button class="chip' + (!editar ? ' on' : '') + '" onclick="App.modoLista(\'super\')">🛍 Comprando</button><button class="chip' + (editar ? ' on' : '') + '" onclick="App.modoLista(\'editar\')">✏ Editar</button><button class="chip" onclick="App.compartirLista()">👥 Compartir</button><button class="chip" onclick="App.menuLista()">⋯</button></div>';
    h += '<div class="chips" style="margin:0 0 10px">' + [['persona', 'Por persona'], ['seccion', 'Por sección'], ['tienda', 'Por tienda']].map(function (v) { return '<button class="chip' + (vistaTienda === v[0] ? ' on' : '') + '" onclick="App.vistaLista(\'' + v[0] + '\')">' + v[1] + '</button>'; }).join('') + '</div>';
    if (L.cargando && !it.length) h += '<div class="caja vacio"><div class="spinner" style="margin:0 auto 10px"></div>Cargando…</div>';
    if (L.cambio && L.cambio.txt) h += '<div class="suave chico" style="margin:-4px 0 10px">● ' + esc(L.cambio.txt) + ' · ' + hace(L.cambio.cuando) + '</div>';
    it.filter(function (x) { return x.consulta && !x.consulta.resp; }).forEach(function (x) {
      var mia = x.consulta.por === miNombre();
      h += '<div class="consulta-card"><div class="fila"><b>📷 ' + (mia ? 'Preguntaste' : esc(x.consulta.por) + ' pregunta') + ': ¿este sirve?</b><span class="suave chico">' + hace(x.consulta.cuando) + '</span></div><div class="suave chico">' + esc(x.n) + (TIENDAS.etiquetas(x).length ? ' · ' + esc(TIENDAS.etiquetas(x).join(' · ')) : '') + '</div>' +
        '<div class="dos" style="margin-top:8px"><div><div class="suave chico">EL QUE SE PIDIÓ</div>' + (x.foto ? '<img class="foto-c" data-foto="' + esc(x.foto) + '" alt="">' : '<div class="foto-c vacia">sin foto</div>') + '</div><div><div class="suave chico">EL QUE HAY</div>' + (x.consulta.foto ? '<img class="foto-c" data-foto="' + esc(x.consulta.foto) + '" alt="">' : '<div class="foto-c vacia">sin foto</div>') + '</div></div>' +
        (x.consulta.msg ? '<div class="msg-c">' + esc(x.consulta.por) + ': “' + esc(x.consulta.msg) + '”</div>' : '') +
        (mia ? '<div class="suave chico" style="margin-top:8px">⏳ Esperando respuesta…</div>' : '<div class="dos" style="margin-top:10px"><button class="btn" onclick="App.responderConsulta(\'' + x.id + '\',true)">✓ Sí, llevalo</button><button class="btn sec" onclick="App.responderConsulta(\'' + x.id + '\',false)">✗ No, dejalo</button></div>') + '</div>';
    });
    if (editar) {
      h += '<div class="agregar-it"><input id="li-nuevo" placeholder="＋ Agregar… (ej. “tenis talla 9 negros para ' + esc((L.personas || [])[0] || 'Ana') + '”)" autocomplete="off" onkeydown="if(event.key===\'Enter\')App.agregarItem()"><button class="btn chico" onclick="App.agregarItem()">Agregar</button></div>';
      if (!it.length && !L.cargando) h += '<div class="caja vacio">Escribí arriba lo que quieren comprar.<br><button class="btn sec chico" style="margin-top:10px" onclick="App.agregarBasicos()">⭐ Lo más común en tiendas</button></div>';
    } else {
      var gastado = it.reduce(function (a, x) { return a + (x.on && x.pagado ? Number(x.pagado) : 0); }, 0);
      h += '<div class="caja" style="padding:12px 14px"><div class="fila" style="font-size:14px"><b>✓ ' + marc + ' de ' + it.length + ' comprado' + (marc === 1 ? '' : 's') + '</b><span class="suave">' + (it.length - marc ? 'faltan ' + (it.length - marc) : 'listo ✓') + '</span></div>' + barra(it.length ? marc / it.length : 0, false) +
        (gastado ? '<div class="fila" style="font-size:14px;margin-top:6px"><span>Gastado hasta ahora</span><b>' + numTexto(gastado) + '</b></div>' : '') + '</div>';
    }
    var pend = editar ? it : it.filter(function (x) { return !x.on; }), en = editar ? [] : it.filter(function (x) { return x.on; });
    gruposTienda(pend, vistaTienda).forEach(function (g) {
      h += '<div class="seccion-t">' + icGrupo(g[0], vistaTienda) + ' ' + esc(g[0]).toUpperCase() + ' · ' + g[1].length + '</div><div class="caja sinpad">' + g[1].map(function (x) { return filaTienda(x, editar); }).join('') + '</div>';
    });
    if (en.length) h += plegable('carrito', '✓ Comprado (' + en.length + ')', '', '<div class="caja sinpad">' + en.map(function (x) { return filaTienda(x, false); }).join('') + '</div>');
    if (editar && it.length) h += '<div class="chips" style="margin-top:12px;flex-wrap:wrap"><button class="chip" onclick="App.agregarBasicos()">⭐ Lo más común en tiendas</button><button class="chip" onclick="App.formItem()">＋ Con detalles</button></div>';
    if (!editar && it.length) h += '<button class="btn" style="margin-top:14px;width:100%;justify-content:center" onclick="App.formTerminar()">Terminar compras</button>';
    $('p-lista').innerHTML = h;
    pintarFotos(); cicloLista();
    if (!editar) pantallaEncendida(true);
  }
  function filaTienda(x, editar) {
    var tags = TIENDAS.etiquetas(x, vistaTienda === 'persona').map(function (t) { return '<span class="tg">' + esc(t) + '</span>'; });
    if (vistaTienda !== 'seccion') tags.unshift('<span class="tg">' + (TIENDAS.IC[x.p] || '🛍') + ' ' + esc(x.p || TIENDAS.seccionDe(x.n)) + '</span>');
    var der = x.on && x.pagado ? '<b class="it-q verde-pos">' + numTexto(Number(x.pagado)) + '</b>' : x.on && !editar ? '<button class="mini-btn" onclick="App.formPagado(\'' + x.id + '\')">＋ $</button>' : x.max ? '<b class="it-q">≤ ' + numTexto(Number(x.max)) + '</b>' : '';
    var det = [x.nota ? esc(x.nota) : '', x.estado === 'nohay' ? '<span class="rojo">✗ ' + esc(x.por || '') + ': no hay</span>' : '', x.on && x.por && x.por !== miNombre() ? esc(x.por) + ' lo compró' : ''].filter(String).join(' · ');
    return '<div class="it-su' + (x.on ? ' on' : '') + '">' + (editar ? '' : '<label class="it-check"><input type="checkbox"' + (x.on ? ' checked' : '') + ' onchange="App.marcarItem(\'' + x.id + '\',this.checked)" aria-label="' + esc(x.n) + '"></label>') +
      miniFoto(x, editar ? 'App.formItem(\'' + x.id + '\')' : 'App.verItem(\'' + x.id + '\')') + '<button class="it-nom" onclick="App.' + (editar ? 'formItem' : 'verItem') + '(\'' + x.id + '\')"><b>' + esc(x.n) + '</b><span class="tgs">' + tags.join('') + '</span>' + (det ? '<span class="suave chico">' + det + '</span>' : '') + '</button>' + der + '</div>';
  }
  function vistaLista(v) { vistaTienda = v; guardar('mf-lista-vista', v); pintar(); }
  // ---- v2.10.5 · 📦 Encargos
  var tabTienda = guardado('mf-lista-tab', 'nuestras'), vistaEnc = guardado('mf-enc-vista', 'persona');
  function tabLista(t) { tabTienda = t; guardar('mf-lista-tab', t); pintar(); }
  function vistaEncargos(v) { vistaEnc = v; guardar('mf-enc-vista', v); pintar(); }
  function encargante(n) { return (LISTA.encargantes || []).filter(function (e) { return e.n === n; })[0] || { n: n, adelanto: 0, moneda: 'USD', estado: '' }; }
  function cuentaEnc(n) {
    var e = encargante(n), its = (LISTA.items || []).filter(function (x) { return x.enc === n; });
    var gastado = its.reduce(function (a, x) { return a + (x.on && x.pagado ? Number(x.pagado) : 0); }, 0), saldo = (e.adelanto || 0) - gastado;
    return { e: e, its: its, gastado: Math.round(gastado * 100) / 100, saldo: Math.round(saldo * 100) / 100, mon: e.moneda || 'USD' };
  }
  function plataL(n, mon) { return txt(n, mon || 'USD'); }
  var EST_ENC = { '': '', entregado: 'Entregado', cobrado: 'Cobrado ✓', medeben: 'En Me deben' };
  function chipEstado(t) { var c = { Pendiente: 'pend', Comprado: 'comp', 'No había': 'nohay', Entregado: 'entr', 'Cobrado ✓': 'cobr', 'En Me deben': 'entr' }[t] || 'pend'; return '<span class="est-enc ' + c + '">' + t + '</span>'; }
  function estadoItem(x) { return x.on ? 'Comprado' : x.estado === 'nohay' ? 'No había' : 'Pendiente'; }
  function htmlEncargos(editar) {
    var L = LISTA, its = (L.items || []).filter(function (x) { return x.enc; }), h = '';
    h += '<div class="chips desliza" style="margin:0 0 8px"><button class="chip' + (!editar ? ' on' : '') + '" onclick="App.modoLista(\'super\')">🛍 Comprando</button><button class="chip' + (editar ? ' on' : '') + '" onclick="App.modoLista(\'editar\')">✏ Editar</button><button class="chip" onclick="App.cuentasEncargos()">🧾 Cuentas</button><button class="chip" onclick="App.compartirLista()">👥 Compartir</button></div>';
    h += '<div class="chips" style="margin:0 0 10px">' + [['persona', 'Por persona'], ['tienda', 'Por tienda'], ['estado', 'Por estado']].map(function (v) { return '<button class="chip' + (vistaEnc === v[0] ? ' on' : '') + '" onclick="App.vistaEncargos(\'' + v[0] + '\')">' + v[1] + '</button>'; }).join('') + '</div>';
    if (!its.length && !(L.encargantes || []).length) h += '<div class="vacio-lindo"><div style="font-size:42px">📦</div><b>Encargos de otras personas</b><span>Anotá lo que te piden traer, con su adelanto. Al volver, la app te arma la cuenta de cada quien.</span></div>';
    if (vistaEnc === 'persona') {
      var nombres = (L.encargantes || []).map(function (e) { return e.n; }); its.forEach(function (x) { if (nombres.indexOf(x.enc) < 0) nombres.push(x.enc); });
      nombres.forEach(function (n) {
        var c = cuentaEnc(n), e = c.e;
        var der = e.adelanto ? (c.saldo >= 0 ? '<div style="text-align:right"><div class="suave" style="font-size:11px">quedan del adelanto</div><b class="verde-pos">' + plataL(c.saldo, c.mon) + '</b></div>' : '<div style="text-align:right"><div class="suave" style="font-size:11px">te debe</div><b class="acento">' + plataL(-c.saldo, c.mon) + '</b></div>')
          : c.gastado ? '<div style="text-align:right"><div class="suave" style="font-size:11px">te debe</div><b class="acento">' + plataL(c.gastado, c.mon) + '</b></div>' : '';
        h += '<div class="caja enc-card"><div class="fila" style="align-items:center"><button class="enc-nom" onclick="App.formEncargante(\'' + q(n) + '\')"><b>📦 ' + esc(n) + '</b><span class="suave chico">' + c.its.length + ' cosa' + (c.its.length === 1 ? '' : 's') + ' · ' + (e.adelanto ? 'adelantó ' + plataL(e.adelanto, c.mon) : 'sin adelanto') + (EST_ENC[e.estado] ? ' · ' + EST_ENC[e.estado] : '') + '</span></button>' + der + '</div>' +
          c.its.map(function (x) { return filaEnc(x, editar, true); }).join('') +
          '<button class="enlace-mini" style="margin-top:6px" onclick="App.formEncargo(\'\',\'' + q(n) + '\')">＋ Otro encargo de ' + esc(n) + '</button></div>';
      });
    } else {
      var g = {}, orden = [];
      its.forEach(function (x) { var k = vistaEnc === 'tienda' ? (x.tienda || 'Sin tienda') : estadoItem(x); if (!g[k]) { g[k] = []; orden.push(k); } g[k].push(x); });
      if (vistaEnc === 'estado') orden = ['Pendiente', 'Comprado', 'No había'].filter(function (k) { return g[k]; });
      orden.forEach(function (k) { h += '<div class="seccion-t">' + (vistaEnc === 'tienda' ? '🏬 ' : '') + esc(k).toUpperCase() + ' · ' + g[k].length + '</div><div class="caja sinpad">' + g[k].map(function (x) { return filaEnc(x, editar, false); }).join('') + '</div>'; });
    }
    h += '<button class="btn-dash" onclick="App.formEncargo()">＋ Nuevo encargo</button>';
    return h;
  }
  function filaEnc(x, editar, enCard) {
    var tags = [(TIENDAS.IC[x.p] || '🛍') + ' ' + (x.p || TIENDAS.seccionDe(x.n))].concat(enCard ? [] : ['📦 ' + x.enc]).concat(TIENDAS.etiquetas(x, true)).map(function (t) { return '<span class="tg">' + esc(t) + '</span>'; });
    tags.push(chipEstado(estadoItem(x)));
    if (x.mov) tags.push('<span class="tg">👛 ligado</span>');
    var mon = encargante(x.enc).moneda;
    var der = x.on && x.pagado ? '<b class="it-q verde-pos">' + plataL(Number(x.pagado), mon) + '</b>' : x.on ? '<button class="mini-btn" onclick="App.formPagadoEnc(\'' + x.id + '\')">＋ $</button>' : x.max ? '<b class="it-q">≤ ' + plataL(Number(x.max), mon) + '</b>' : '';
    return '<div class="it-su' + (x.on ? ' on' : '') + (enCard ? ' en-card' : '') + '">' + (editar ? '' : '<label class="it-check"><input type="checkbox"' + (x.on ? ' checked' : '') + ' onchange="App.marcarEnc(\'' + x.id + '\',this.checked)" aria-label="' + esc(x.n) + '"></label>') +
      miniFoto(x, editar ? 'App.formEncargo(\'' + x.id + '\')' : 'App.verItem(\'' + x.id + '\')') + '<button class="it-nom" onclick="App.' + (editar ? 'formEncargo' : 'verItem') + '(\'' + x.id + '\')"><b>' + esc(x.n) + '</b><span class="tgs">' + tags.join('') + '</span>' + (x.nota ? '<span class="suave chico">' + esc(x.nota) + '</span>' : '') + '</button>' + der + '</div>';
  }
  /** Marcar un encargo: pide el costo y con qué se pagó */
  function marcarEnc(id, on) { if (!on) return listaOp({ t: 'marcar', item: id, on: false }); formPagadoEnc(id); }
  function mediosPago() { return D ? D.cuentas.filter(function (c) { return c.activa && (c.tipo === 'Tarjeta de crédito' || C.esAhorro(c)); }).map(function (c) { return c.nombre; }) : []; }
  function formPagadoEnc(id) {
    var x = itemPor(id); if (!x) return;
    var e = encargante(x.enc), medios = mediosPago(), sel = x.medio || guardado('mf-enc-medio', '') || 'Efectivo';
    abrir('<div class="suave chico">📦 ' + esc(x.enc) + '</div><h2>✓ ' + esc(x.n) + '</h2><div class="suave">¿Cuánto costó?</div>' +
      '<label class="campo"><span>Pagado (' + (e.moneda === 'CRC' ? '₡' : '$') + ')</span><input id="pe-m" class="monto" data-dinero inputmode="decimal" value="' + (x.pagado ? String(x.pagado).replace('.', ',') : '') + '"></label>' +
      '<div class="suave chico">¿Con qué pagaste?</div><div class="chips" id="pe-medios" style="margin-top:6px">' + medios.concat(['Efectivo']).map(function (m) { return '<button type="button" class="chip' + (m === sel ? ' on' : '') + '" data-v="' + esc(m) + '" onclick="App.peMedio(this)">' + (m === 'Efectivo' ? '💵 Efectivo' : '💳 ' + esc(etiquetaCuenta(m))) + '</button>'; }).join('') + '</div>' +
      '<div class="suave chico" style="margin-top:6px">Si es con tarjeta, cuando llegue el correo del banco la compra se marca sola “para ' + esc(x.enc) + '” en Me deben.</div>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarPagadoEnc(\'' + id + '\')">Guardar</button><button class="btn sec" onclick="App.cerrar();App.noHayItem(\'' + id + '\')">✗ No lo encontré</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    PE.medio = sel;
    setTimeout(function () { var i = $('pe-m'); if (i) i.focus(); }, 120);
  }
  var PE = { medio: '' };
  function peMedio(b) { PE.medio = b.dataset.v; Array.prototype.forEach.call(b.parentNode.children, function (c) { c.classList.toggle('on', c === b); }); }
  function guardarPagadoEnc(id) {
    var m = C.leerNumero(val('pe-m')) || 0;
    guardar('mf-enc-medio', PE.medio);
    listaOp({ t: 'pagado', item: id, monto: m, medio: PE.medio }, 'Encargo pagado');
    if (!m) listaOp({ t: 'marcar', item: id, on: true });
    cerrar();
  }
  var FE = null;
  function formEncargo(id, de) {
    var x = id ? itemPor(id) : { n: '', p: '', enc: de || (LISTA.encargantes || []).slice(-1).map(function (e) { return e.n; })[0] || '', talla: '', color: '', q: '', max: '', tienda: '', nota: '', foto: '' };
    if (!x) return;
    FE = { p: x.p || 'Otros', enc: x.enc, nueva: !(LISTA.encargantes || []).length, manual: !!id };
    var ens = (LISTA.encargantes || []).map(function (e) { return e.n; });
    abrir('<h2>' + (id ? esc(x.n) : 'Nuevo encargo') + '</h2>' +
      '<div class="suave chico">¿De parte de quién?</div><div class="chips" id="fe-de" style="margin:6px 0">' + ens.map(function (n) { return '<button type="button" class="chip' + (n === FE.enc && !FE.nueva ? ' on' : '') + '" data-v="' + esc(n) + '" onclick="App.feDe(this)">📦 ' + esc(n) + '</button>'; }).join('') + '<button type="button" class="chip' + (FE.nueva ? ' on' : '') + '" data-v="" onclick="App.feDe(this)">＋ Otra persona</button></div>' +
      '<div id="fe-nueva" style="' + (FE.nueva ? '' : 'display:none') + '"><div class="caja" style="gap:6px"><b>Persona nueva</b><label class="campo compacto"><span>Nombre</span><input id="fe-nom" placeholder="Ej. Tía Marta"></label>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:8px"><label class="campo compacto"><span>Adelanto que te dio (opcional)</span><input id="fe-ad" class="monto" data-dinero inputmode="decimal"></label><label class="campo compacto"><span>Moneda</span><select id="fe-mon"><option value="USD">$</option><option value="CRC">₡</option></select></label></div></div></div>' +
      '<div class="caja" style="flex-direction:row;gap:14px;align-items:center"><div class="foto-g' + (x.foto ? '' : ' vacia') + '" id="fi-prev">' + (x.foto ? '<img data-foto="' + esc(x.foto) + '" alt="">' : '📷') + '</div>' +
      '<div style="flex:1"><b>Foto o captura</b><div class="suave chico">La que te mandó la persona</div><div class="chips" style="margin-top:8px;flex-wrap:wrap"><button class="chip" onclick="App.fotoEncargo(\'' + (id || '') + '\',true)">📷 Cámara</button><button class="chip" onclick="App.fotoEncargo(\'' + (id || '') + '\',false)">🖼 Galería</button></div></div></div>' +
      '<label class="campo"><span>Qué</span><input id="fi-n" value="' + esc(x.n) + '" placeholder="Ej. Audífonos inalámbricos" oninput="App.feAuto(this.value)"></label>' +
      '<div class="suave chico">Sección</div><div class="chips" id="fe-secs" style="margin:6px 0 4px">' + TIENDAS.SECCIONES.map(function (sx) { return '<button type="button" class="chip' + (FE.p === sx ? ' on' : '') + '" data-v="' + esc(sx) + '" onclick="App.feSec(this)">' + TIENDAS.IC[sx] + ' ' + sx + '</button>'; }).join('') + '</div>' +
      '<div class="dos"><label class="campo compacto"><span>Talla / modelo</span><input id="fi-talla" value="' + esc(x.talla || '') + '"></label><label class="campo compacto"><span>Color</span><input id="fi-color" value="' + esc(x.color || '') + '"></label></div>' +
      '<div class="dos"><label class="campo compacto"><span>Cantidad</span><input id="fi-q" inputmode="numeric" value="' + esc(x.q === '' || x.q === undefined ? '' : String(x.q)) + '" placeholder="1"></label><label class="campo compacto"><span>Precio máximo</span><input id="fi-max" class="monto" data-dinero inputmode="decimal" value="' + (x.max ? String(x.max).replace('.', ',') : '') + '"></label></div>' +
      '<label class="campo compacto"><span>Tienda (opcional)</span><input id="fi-tienda" value="' + esc(x.tienda || '') + '"></label>' +
      '<label class="campo compacto"><span>Nota</span><input id="fi-nota" value="' + esc(x.nota || '') + '" placeholder="Ej. Si no hay negro, blanco está bien"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarEncargo(\'' + (id || '') + '\')">' + (id ? 'Guardar' : 'Agregar encargo') + '</button>' + (id ? '<button class="btn sec peligro" id="fi-borrar" onclick="App.quitarItem(\'' + id + '\')">Quitar encargo</button>' : '') + '<button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    pintarFotos();
  }
  function feDe(b) { FE.enc = b.dataset.v; FE.nueva = !b.dataset.v; Array.prototype.forEach.call(b.parentNode.children, function (c) { c.classList.toggle('on', c === b); }); $('fe-nueva').style.display = FE.nueva ? '' : 'none'; }
  function feSec(b) { FE.p = b.dataset.v; FE.manual = true; Array.prototype.forEach.call(b.parentNode.children, function (c) { c.classList.toggle('on', c === b); }); }
  function feAuto(v) { if (FE.manual) return; FE.p = TIENDAS.seccionDe(v); var c = $('fe-secs'); if (c) Array.prototype.forEach.call(c.children, function (x) { x.classList.toggle('on', x.dataset.v === FE.p); }); }
  function datosEncargo() {
    return { n: val('fi-n').trim(), q: Number(val('fi-q')) || '', u: Number(val('fi-q')) ? 'u' : '', p: FE.p || 'Otros', enc: FE.enc, talla: val('fi-talla').trim(), color: val('fi-color').trim(), max: C.leerNumero(val('fi-max')) || '', tienda: val('fi-tienda').trim(), nota: val('fi-nota').trim() };
  }
  /** Si es persona nueva, la crea; devuelve false si falta el nombre */
  function asegurarEncargante() {
    if (!FE.nueva) return !!FE.enc || (toast('Elegí de parte de quién.'), false);
    var n = val('fe-nom').trim(); if (!n) { toast('Escribí el nombre de la persona.'); return false; }
    if (!(LISTA.encargantes || []).some(function (e) { return e.n === n; })) listaOp({ t: 'encargante', datos: { n: n, adelanto: C.leerNumero(val('fe-ad')) || 0, moneda: val('fe-mon') } }, 'Encargos de ' + n);
    FE.enc = n; FE.nueva = false; return true;
  }
  function guardarEncargo(id) {
    if (!val('fi-n').trim()) return toast('Escribí qué hay que traer.');
    if (!asegurarEncargante()) return;
    var d = datosEncargo();
    if (id) listaOp({ t: 'editar', item: id, datos: d }, 'Cambiar ' + d.n); else listaOp({ t: 'agregar', datos: d }, 'Encargo de ' + d.enc + ': ' + d.n);
    cerrar(); if (tabTienda !== 'enc') tabLista('enc');
  }
  function fotoEncargo(id, camara) {
    if (!id && !val('fi-n').trim()) return toast('Primero escribí qué hay que traer.');
    if (!id && !asegurarEncargante()) return;
    elegirFoto(camara).then(function (d) {
      var p = $('fi-prev'); if (p) { p.className = 'foto-g'; p.innerHTML = '<img src="' + d + '" alt="">'; }
      toast('Subiendo la foto…');
      return llamar('subirFotoLista', [LISTA.id, d]).then(function (fid) {
        fotosMem[fid] = d;
        if (id) listaOp({ t: 'editar', item: id, datos: { foto: fid } }, 'Foto del encargo');
        else { var dn = datosEncargo(); dn.foto = fid; listaOp({ t: 'agregar', datos: dn }, 'Encargo de ' + dn.enc + ': ' + dn.n); cerrar(); }
        toast('✅ Foto guardada');
      });
    }).catch(function (e) { if (e && e.message !== 'sin foto') toast('⚠️ ' + e.message); });
  }
  function formEncargante(n) {
    var e = encargante(n);
    abrir('<h2>📦 ' + esc(n) + '</h2><label class="campo"><span>Nombre</span><input id="fen-n" value="' + esc(n) + '"></label>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:8px"><label class="campo compacto"><span>Adelanto que te dio</span><input id="fen-ad" class="monto" data-dinero inputmode="decimal" value="' + (e.adelanto ? String(e.adelanto).replace('.', ',') : '') + '"></label><label class="campo compacto"><span>Moneda</span><select id="fen-mon"><option value="USD"' + (e.moneda !== 'CRC' ? ' selected' : '') + '>$</option><option value="CRC"' + (e.moneda === 'CRC' ? ' selected' : '') + '>₡</option></select></label></div>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarEncargante(\'' + q(n) + '\')">Guardar</button><button class="btn sec peligro" id="fen-borrar" onclick="App.quitarEncargante(\'' + q(n) + '\')">Quitar a ' + esc(n) + ' y sus encargos</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarEncargante(antes) {
    var e = encargante(antes), n = val('fen-n').trim() || antes;
    listaOp({ t: 'encargante', antes: antes, datos: { n: n, adelanto: C.leerNumero(val('fen-ad')) || 0, moneda: val('fen-mon'), estado: e.estado || '' } }, 'Encargos de ' + n); cerrar();
  }
  function quitarEncargante(n) { var b = $('fen-borrar'); if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Se borran sus encargos'; return; } listaOp({ t: 'quitarEncargante', n: n }, 'Quitar encargos de ' + n); cerrar(); }
  /** 🧾 Cuentas por persona */
  function cuentasEncargos() {
    var nombres = (LISTA.encargantes || []).map(function (e) { return e.n; });
    (LISTA.items || []).forEach(function (x) { if (x.enc && nombres.indexOf(x.enc) < 0) nombres.push(x.enc); });
    if (!nombres.length) return toast('Todavía no hay encargos.');
    var tc = D && D.tipoCambio;
    abrir('<h2>🧾 Cuentas por persona</h2>' + nombres.map(function (n) {
      var c = cuentaEnc(n), e = c.e, total = c.gastado;
      var lin = function (a, b, cls) { return '<div class="fila chico"><span>' + a + '</span><span class="' + (cls || '') + '">' + b + '</span></div>'; };
      var debe = e.adelanto ? -c.saldo : total, enColones = c.mon === 'USD' && tc ? ' · ' + txt(Math.abs(debe) * tc, 'CRC') : '';
      return '<div class="caja" style="gap:3px;margin-top:10px"><div class="fila"><b>📦 ' + esc(n) + '</b>' + (EST_ENC[e.estado] ? chipEstado(EST_ENC[e.estado]) : '') + '</div>' +
        c.its.map(function (x) { return x.on ? lin(esc(x.n) + (x.q > 1 ? ' (' + x.q + ')' : ''), x.pagado ? plataL(Number(x.pagado), c.mon) : '<span class="acento">falta el precio</span>') : lin('<span class="suave">' + esc(x.n) + ' · ' + (x.estado === 'nohay' ? 'no lo encontré' : 'pendiente') + '</span>', '<span class="suave">—</span>'); }).join('') +
        '<div style="border-top:1px solid var(--linea);margin-top:4px;padding-top:4px">' + lin('Total', '<b>' + plataL(total, c.mon) + '</b>') + lin('Adelanto', e.adelanto ? '−' + plataL(e.adelanto, c.mon) : plataL(0, c.mon)) +
        (debe > 0.004 ? lin('<b>Te debe</b>', '<b class="acento">' + plataL(debe, c.mon) + enColones + '</b>') : debe < -0.004 ? lin('<b>Le sobran</b>', '<b class="verde-pos">' + plataL(-debe, c.mon) + enColones + '</b>') : lin('<b>Quedan a mano</b>', '<b class="verde-pos">✓</b>')) + '</div>' +
        '<div class="chips" style="margin-top:6px">' + chipRev('↗ Mandar cuenta', 'App.mandarCuentaEnc(\'' + q(n) + '\')') + chipRev(e.estado === 'entregado' ? '✓ Entregado' : '📦 Entregado', 'App.estadoEnc(\'' + q(n) + '\',\'entregado\')', e.estado === 'entregado') +
        (debe > 0.004 ? chipRev('👛 Pasar a Me deben', 'App.pasarMeDeben(\'' + q(n) + '\')', e.estado === 'medeben') : '') + chipRev('✓ Cerrar cuenta', 'App.estadoEnc(\'' + q(n) + '\',\'cobrado\')', e.estado === 'cobrado') + '</div></div>';
    }).join('') + '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function textoCuentaEnc(n) {
    var c = cuentaEnc(n), e = c.e, tc = D && D.tipoCambio, debe = e.adelanto ? -c.saldo : c.gastado;
    var comprados = c.its.filter(function (x) { return x.on; }), faltaron = c.its.filter(function (x) { return !x.on; });
    return 'Hola ' + n.split(' ')[0] + ' 👋 Te traje: ' + comprados.map(function (x) { return x.n + (x.pagado ? ' ' + plataL(Number(x.pagado), c.mon) : ''); }).join(' · ') + '.' +
      (faltaron.length ? ' No encontré: ' + faltaron.map(function (x) { return x.n; }).join(', ') + '.' : '') +
      ' Total ' + plataL(c.gastado, c.mon) + (e.adelanto ? ', me diste ' + plataL(e.adelanto, c.mon) : '') + '. ' +
      (debe > 0.004 ? 'Quedan ' + plataL(debe, c.mon) + (c.mon === 'USD' && tc ? ' (' + txt(debe * tc, 'CRC') + ' al tipo de cambio de hoy)' : '') + '.' : debe < -0.004 ? 'Te sobran ' + plataL(-debe, c.mon) + '.' : 'Quedamos a mano 👍');
  }
  function mandarCuentaEnc(n) {
    var t = textoCuentaEnc(n);
    if (navigator.share) navigator.share({ title: 'Encargos de ' + n, text: t }).catch(function () { /* cancelado */ });
    else navigator.clipboard.writeText(t).then(function () { toast('📋 Cuenta copiada'); }, function () { toast('No se pudo copiar'); });
  }
  function estadoEnc(n, est) { var e = encargante(n); listaOp({ t: 'encargante', antes: n, datos: { n: n, adelanto: e.adelanto || 0, moneda: e.moneda || 'USD', estado: e.estado === est ? '' : est } }, 'Encargos de ' + n); cuentasEncargos(); }
  /** Busca en tus movimientos la compra con tarjeta de un encargo (mismo monto, últimos 45 días) */
  function movDeEncargo(x, usados) {
    if (!D || !x.on || !x.pagado || !x.medio || x.medio === 'Efectivo') return null;
    var mon = encargante(x.enc).moneda, lim = new Date(hoy.getTime() - 45 * 86400000), p = Number(x.pagado);
    var cand = D.movimientos.filter(function (m) {
      if (m.fila <= 0 || m.tipo !== 'Gasto' || m.para || usados[m.fila] || C.normNom(m.cuenta) !== C.normNom(x.medio) || !m.fecha || new Date(m.fecha) < lim) return false;
      var orig = (m.nota || '').match(/cobro original \$([\d.,]+)/i), mo = orig ? C.leerNumero(orig[1]) : null;
      if (mon === 'USD' && mo !== null) return Math.abs(mo - p) <= Math.max(0.5, p * 0.02);
      return m.moneda === mon && Math.abs(m.monto - p) <= Math.max(0.5, p * 0.02);
    }).sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
    return cand[0] || null;
  }
  /** Llegó el correo de una compra de encargo → queda "para otra persona" (Me deben) y ligada */
  function autoEncargos() {
    if (!LISTA || LISTA.tipo !== 'tiendas' || !D) return 0;
    var usados = {}, n = 0;
    (LISTA.items || []).forEach(function (x) { if (x.mov) usados[x.mov] = 1; });
    (LISTA.items || []).forEach(function (x) {
      if (!x.enc || x.mov) return;
      var m = movDeEncargo(x, usados); if (!m) return;
      usados[m.fila] = 1; n++;
      encolar('marcarMovimiento', [m.fila, 'Para otra persona', x.enc, { monto: m.monto }], 'Para ' + x.enc + ': ' + (m.comercio || 'compra'));
      setTimeout(function () { listaOp({ t: 'editar', item: x.id, datos: { mov: m.fila } }, 'Encargo ligado'); }, 0);
    });
    if (n) toast('👛 ' + n + ' compra' + (n === 1 ? '' : 's') + ' de encargos marcada' + (n === 1 ? '' : 's') + ' en Me deben', 3500);
    return n;
  }
  function pasarMeDeben(n) {
    var hechos = autoEncargos(), c = cuentaEnc(n), sin = c.its.filter(function (x) { return x.on && !x.mov && !(x.mov === '' && false); }).filter(function (x) { return !x.mov; });
    var e = encargante(n);
    listaOp({ t: 'encargante', antes: n, datos: { n: n, adelanto: e.adelanto || 0, moneda: e.moneda || 'USD', estado: 'medeben' } }, 'Me deben: ' + n);
    var conTarjeta = c.its.filter(function (x) { return x.on && x.mov; }).length;
    cerrar();
    toast(conTarjeta ? '👛 ' + n + ': ' + conTarjeta + ' compra' + (conTarjeta === 1 ? '' : 's') + ' en Me deben' + (sin.length ? '. ' + sin.length + ' sin correo del banco (efectivo o todavía no llegó)' : '') : 'Todavía no llegó el correo de esas compras (o fueron en efectivo). Cuando llegue, quedan solas en Me deben.', 6000);
  }

  function formPagado(id) {
    var x = itemPor(id); if (!x) return;
    abrir('<h2>¿Cuánto pagaste?</h2><div class="suave">' + esc(x.n) + ' · opcional, para ver lo gastado en estas compras</div><label class="campo"><span>Monto</span><input id="pg-m" class="monto" data-dinero inputmode="decimal" value="' + (x.pagado ? String(x.pagado).replace('.', ',') : '') + '"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarPagado(\'' + id + '\')">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    setTimeout(function () { var e = $('pg-m'); if (e) e.focus(); }, 120);
  }
  function guardarPagado(id) { var m = C.leerNumero(val('pg-m')) || 0; listaOp({ t: 'pagado', item: id, monto: m }, 'Pagado'); cerrar(); }
  var FI = null;
  function formItemTienda(id) {
    var x = id ? itemPor(id) : { n: '', q: '', p: '', para: vistaTienda === 'persona' && (LISTA.personas || []).length === 1 ? LISTA.personas[0] : '', talla: '', color: '', tienda: '', max: '', nota: '', foto: '' };
    if (!x) return;
    FI = { p: x.p || (x.n ? TIENDAS.seccionDe(x.n) : 'Otros'), para: x.para || '' };
    var personas = (LISTA.personas || []).concat(['Todos']);
    abrir('<h2>' + (id ? esc(x.n) : 'Agregar cosa') + '</h2>' +
      '<div class="caja" style="flex-direction:row;gap:14px;align-items:center"><div class="foto-g' + (x.foto ? '' : ' vacia') + '" id="fi-prev">' + (x.foto ? '<img data-foto="' + esc(x.foto) + '" alt="">' : '📷') + '</div>' +
      '<div style="flex:1"><b>Foto (opcional)</b><div class="suave chico">El modelo, la marca o una captura</div><div class="chips" style="margin-top:8px;flex-wrap:wrap"><button class="chip" onclick="App.fotoItem(\'' + (id || '') + '\',true)">📷 Cámara</button><button class="chip" onclick="App.fotoItem(\'' + (id || '') + '\',false)">🖼 Galería</button>' + (x.foto ? '<button class="chip" onclick="App.quitarFotoItem(\'' + id + '\')">Quitar</button>' : '') + '</div></div></div>' +
      '<label class="campo"><span>Qué</span><input id="fi-n" value="' + esc(x.n) + '" placeholder="Ej. Tenis para correr" oninput="App.fiAuto(this.value)"></label>' +
      '<div class="suave chico">Sección</div><div class="chips" id="fi-secs" style="margin:6px 0 4px">' + TIENDAS.SECCIONES.map(function (sx) { return '<button type="button" class="chip' + (FI.p === sx ? ' on' : '') + '" data-v="' + esc(sx) + '" onclick="App.fiSel(\'p\',this)">' + TIENDAS.IC[sx] + ' ' + sx + '</button>'; }).join('') + '</div>' +
      '<div class="suave chico">Para quién</div><div class="chips" id="fi-paras" style="margin:6px 0 4px">' + personas.map(function (px) { return '<button type="button" class="chip' + (FI.para === px ? ' on' : '') + '" data-v="' + esc(px) + '" onclick="App.fiSel(\'para\',this)">' + (px === 'Todos' ? '👪 ' : '👤 ') + esc(px) + '</button>'; }).join('') + '</div>' +
      '<div class="dos"><label class="campo compacto"><span>Talla</span><input id="fi-talla" value="' + esc(x.talla || '') + '" placeholder="Ej. M, 9, 32"></label><label class="campo compacto"><span>Color</span><input id="fi-color" value="' + esc(x.color || '') + '" placeholder="Ej. Negro"></label></div>' +
      '<div class="dos"><label class="campo compacto"><span>Cantidad</span><input id="fi-q" inputmode="numeric" value="' + esc(x.q === '' || x.q === undefined ? '' : String(x.q)) + '" placeholder="1"></label><label class="campo compacto"><span>Precio máximo</span><input id="fi-max" class="monto" data-dinero inputmode="decimal" value="' + (x.max ? String(x.max).replace('.', ',') : '') + '"></label></div>' +
      '<label class="campo compacto"><span>Tienda (opcional)</span><input id="fi-tienda" value="' + esc(x.tienda || '') + '" placeholder="Ej. Albrook, Nike, Multiplaza"></label>' +
      '<label class="campo compacto"><span>Nota</span><input id="fi-nota" placeholder="Marca, modelo, link…" value="' + esc(x.nota || '') + '"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarItem(\'' + (id || '') + '\')">' + (id ? 'Guardar' : 'Agregar') + '</button>' + (id ? '<button class="btn sec peligro" id="fi-borrar" onclick="App.quitarItem(\'' + id + '\')">Quitar de la lista</button>' : '') + '<button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    pintarFotos();
  }
  function fiSel(campo, b) { FI[campo] = FI[campo] === b.dataset.v && campo === 'para' ? '' : b.dataset.v; Array.prototype.forEach.call(b.parentNode.children, function (c) { c.classList.toggle('on', c.dataset.v === FI[campo]); }); FI.manual = FI.manual || campo === 'p'; }
  function fiAuto(v) { if (FI.manual) return; FI.p = TIENDAS.seccionDe(v); var c = $('fi-secs'); if (c) Array.prototype.forEach.call(c.children, function (x) { x.classList.toggle('on', x.dataset.v === FI.p); }); }
  function datosItemTienda() {
    return { n: val('fi-n').trim(), q: Number(val('fi-q')) || '', u: Number(val('fi-q')) ? 'u' : '', p: FI.p || 'Otros', para: FI.para || '', talla: val('fi-talla').trim(), color: val('fi-color').trim(),
      max: C.leerNumero(val('fi-max')) || '', tienda: val('fi-tienda').trim(), nota: val('fi-nota').trim() };
  }
  function formTerminar() {
    var propios = (LISTA.items || []).filter(function (x) { return !x.enc; }), pend = propios.filter(function (x) { return !x.on; }), otras = (LISTAS || []).filter(function (l) { return l.id !== LISTA.id; });
    abrir('<h2>Terminar compra' + (LISTA.tipo === 'tiendas' ? 's' : '') + '</h2>' + ((LISTA.items || []).some(function (x) { return x.enc; }) ? '<div class="suave chico">Los encargos se quedan hasta que cierres la cuenta de cada persona (📦 Encargos → 🧾 Cuentas).</div>' : '') + '<div class="caja" style="gap:4px"><b>' + (propios.length - pend.length) + ' de ' + propios.length + (LISTA.tipo === 'tiendas' ? ' comprados ✓' : ' en el carrito ✓') + '</b>' +
      (pend.length ? '<div class="suave chico">Quedaron pendientes: ' + pend.map(function (x) { return esc(x.n); }).join(', ') + '</div>' : '<div class="verde chico fuerte">¡No quedó nada pendiente!</div>') + '</div>' +
      (pend.length ? '<div class="suave chico fuerte" style="margin-top:10px">¿QUÉ HACEMOS CON LOS PENDIENTES?</div>' +
        '<label class="op on"><input type="radio" name="tp" value="dejar" checked> Dejarlos para la próxima</label>' +
        (otras.length ? '<label class="op"><input type="radio" name="tp" value="mover"> Pasarlos a <select id="tp-dest" onclick="event.stopPropagation()">' + otras.map(function (l) { return '<option value="' + l.id + '">' + esc(l.icono + ' ' + l.nombre) + '</option>'; }).join('') + '</select></label>' : '') +
        '<label class="op"><input type="radio" name="tp" value="borrar"> Borrarlos de la lista</label>' : '') +
      '<div class="caja" style="margin-top:12px;gap:6px"><b>¿El gasto?</b><div class="suave chico">' + (LISTA.tipo === 'tiendas' ? 'Lo que pagaste con tarjeta lo anota solo el correo del banco (y si estás de viaje, entra al viaje). En efectivo, anotalo a mano.' : 'Si pagaste con tarjeta o SINPE, el correo del banco lo anota solo: asignalo a tu sobre de super desde Por asignar. Si pagaste en efectivo, anotalo a mano.') + '</div>' +
      '<div class="dos"><button class="btn sec chico" onclick="App.terminarCompra(\'asignar\')">Ir a Por asignar</button><button class="btn sec chico" onclick="App.terminarCompra(\'mano\')">Anotar a mano</button></div></div>' +
      '<div class="acciones"><button class="btn" onclick="App.terminarCompra(\'\')">Terminar y limpiar marcas</button><button class="btn sec" onclick="App.cerrar()">Seguir comprando</button></div>');
  }
  function terminarCompra(luego) {
    var r = document.querySelector('input[name=tp]:checked'), modo = r ? r.value : 'dejar';
    listaOp({ t: 'terminar', pendientes: modo, destino: modo === 'mover' ? val('tp-dest') : '' }, 'Terminar compra');
    cerrar(); pantallaEncendida(false); toast('✅ Compra terminada');
    if (luego === 'asignar') ir('porasignar');
    else if (luego === 'mano') formRapido('Gasto');
    else pintar();
  }

  // ==================================================================== v2.5.3: PLANEADOR DE PAGOS DE TARJETA
  var PL = null;
  function tarjetasActivas() { return D.cuentas.filter(function (c) { return c.activa && c.tipo === 'Tarjeta de crédito'; }); }
  function abrirPlan(nombre) {
    var ts = tarjetasActivas();
    if (!nombre && ts.length === 1) nombre = ts[0].nombre;
    if (!nombre) {
      if (!ts.length) return toast('No tenés tarjetas de crédito activas.');
      return abrir('<h2>📋 Planear pago</h2><div class="suave">¿De cuál tarjeta?</div><div class="caja sinpad" style="margin-top:10px">' + ts.map(function (c) {
        var t = totalSinPagar(c.nombre);
        return '<button class="opcion" onclick="App.cerrar();App.abrirPlan(\'' + esc(c.nombre).replace(/'/g, "\\'") + '\')"><span class="cuerpo"><span class="nombre" style="display:block">' + esc(etiquetaCuenta(c.nombre)) + '</span><span class="det" style="display:block">' + txt(t, 'CRC') + ' sin pagar</span></span><span class="flecha">›</span></button>';
      }).join('') + '</div>');
    }
    // v2.10.0: planeador "espejo del banco": cuánto pagar → de qué sobres sale → solo se anotan las sacadas
    var c0 = cuentaPorNombre(nombre), pp = C.porPagarTarjeta(DP(), c0, hoy);
    var mon0 = pp.CRC > 0.004 || !(pp.USD > 0.004) ? 'CRC' : 'USD';
    PL = { esp: true, cuenta: nombre, paso: 1, modo: 'estado', moneda: mon0, monto: Math.max(0, pp[mon0]), pp: pp, sobres: {}, sinCorreo: false,
      origen: (ORIG().porTarjeta || {})[nombre] || ORIG().tarjetas || cuentaPrincipal() };
    ir('plan');
  }
  /** Compras (y devoluciones) de la tarjeta que todavía no se marcaron como pagadas */
  function movsSinPagar(nombre) {
    var sb = sinServidorSobres() ? null : SB(), lim = new Date(hoy.getTime() - 120 * 86400000);
    if (D.sobresDesde && new Date(D.sobresDesde) > lim) lim = new Date(D.sobresDesde);
    // lo de antes del último pago ya se pagó: se cuenta desde el corte que cubrió ese pago (o desde el pago, si no hay día de corte)
    var ultPago = D.movimientos.filter(function (m) { return m.cuenta === nombre && m.tipo === 'Pago de tarjeta' && m.fecha; }).map(function (m) { return new Date(m.fecha); }).sort(function (a, b) { return b - a; })[0];
    if (ultPago) {
      var cta = cuentaPorNombre(nombre), desde = ultPago;
      if (cta && cta.diaCorte) { var y = ultPago.getFullYear(), mo = ultPago.getMonth(), u = function (yy, mm) { return new Date(yy, mm + 1, 0).getDate(); }, fc = new Date(y, mo, Math.min(cta.diaCorte, u(y, mo)), 23, 59, 59); if (fc > ultPago) { mo--; if (mo < 0) { mo = 11; y--; } fc = new Date(y, mo, Math.min(cta.diaCorte, u(y, mo)), 23, 59, 59); } desde = fc; }
      if (desde > lim) lim = new Date(desde.getTime() + 1000);
    }
    var pend = {}; if (sb) sb.pendientes.forEach(function (p) { pend[p.mov.fila] = p; });
    return D.movimientos.filter(function (m) {
      return m.cuenta === nombre && m.fila > 0 && !m.cobro && !m.para && (m.tipo === 'Gasto' || m.tipo === 'Ingreso') && m.fecha && new Date(m.fecha) >= lim;
    }).sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); }).map(function (m) {
      var filas = sb ? (sb.porMov[m.fila] || []) : [], conSobre = filas.filter(function (f) { return f.sobre; })[0];
      var ya = conSobre ? conSobre.sobre : (m.sobre || '');
      var g = {}; if (!ya) filas.forEach(function (f) { if (f.grupo) g[f.grupo] = 1; });
      return { m: m, cred: m.tipo === 'Ingreso', ya: ya, sobre: !ya && m.tipo === 'Gasto' ? sugerirSobre(m) : '', grupos: Object.keys(g), pend: !!pend[m.fila], sel: false };
    });
  }
  function totalSinPagar(nombre) { return movsSinPagar(nombre).reduce(function (a, x) { return a + (x.cred ? -x.m.monto : x.m.monto); }, 0); }
  function ultimoCorte(c) {
    if (!c || !c.diaCorte) return null;
    var y = hoy.getFullYear(), mo = hoy.getMonth(), ult = function (yy, mm) { return new Date(yy, mm + 1, 0).getDate(); };
    var f = new Date(y, mo, Math.min(c.diaCorte, ult(y, mo)), 23, 59, 59);
    if (f > hoy) { mo--; if (mo < 0) { mo = 11; y--; } f = new Date(y, mo, Math.min(c.diaCorte, ult(y, mo)), 23, 59, 59); }
    return f;
  }
  function planPreset(p, silencio) {
    var c = cuentaPorNombre(PL.cuenta), corte = ultimoCorte(c);
    PL.preset = p;
    PL.items.forEach(function (x) {
      x.sel = p === 'todo' ? true : p === 'ninguna' ? false : p === 'sinsobre' ? (!x.ya && !x.cred) : p === 'corte' ? (!corte || new Date(x.m.fecha) <= corte) : x.sel;
    });
    if (!silencio) pintar();
  }
  function planTotales() {
    var t = 0, n = 0, nc = 0, cred = 0, por = {}, sin = 0, faltan = [];
    PL.items.forEach(function (x) {
      if (!x.sel) return;
      if (x.cred) { cred += x.m.monto; nc++; return; }
      n++; t += x.m.monto;
      var s = x.ya || x.sobre;
      if (s === '__sin') sin += x.m.monto;
      else if (s) por[s] = (por[s] || 0) + x.m.monto;
      else { faltan.push(x); sin += 0; }
    });
    return { total: Math.round((t - cred) * 100) / 100, compras: n, devs: nc, cred: cred, por: por, sin: sin, faltan: faltan };
  }
  function pPlan() {
    if (!PL) return ir('tarjetas');
    if (PL.esp) return pPlanEsp();
    var c = cuentaPorNombre(PL.cuenta), corte = ultimoCorte(c), T = planTotales();
    var h = cabSimple('📋 Planear pago', esc(etiquetaCuenta(PL.cuenta)), 'App.ir(\'tarjetas\')');
    var chip = function (k, n) { return '<button class="chip' + (PL.preset === k ? ' on' : '') + '" onclick="App.planPreset(\'' + k + '\')">' + n + '</button>'; };
    h += '<div class="chips desliza" style="margin:-6px 0 10px">' + (corte ? chip('corte', 'Hasta el corte (' + fechaCorta(corte.toISOString()) + ')') : '') + chip('todo', 'Todo sin pagar') + chip('sinsobre', 'Solo sin sobre') + chip('ninguna', 'Ninguna') + '</div>';
    if (!PL.items.length) h += '<div class="caja vacio">No hay compras sin pagar en esta tarjeta.<br><span class="suave chico">Las compras se marcan como pagadas cuando las pagás desde aquí.</span></div>';
    else {
      h += '<div class="caja sinpad">' + PL.items.map(function (x, i) {
        var m = x.m, sob = x.cred ? '<span class="verde chico">↩ devolución</span>' : x.ya ? '<span class="acento chico fuerte">✉ ' + esc(nomSobre(x.ya)) + '</span>' :
          '<select class="sel-mini' + (x.sobre ? '' : ' falta') + '" data-titulo="Sobre para ' + esc(nombreBonito(m.comercio) || 'la compra') + '" onchange="App.planSobre(' + i + ',this.value)"><option value="">Elegí sobre</option>' + opcionesSobre(m.moneda, x.sobre, true) + '<option value="__sin"' + (x.sobre === '__sin' ? ' selected' : '') + '>💳 Sin sobre</option></select>';
        return '<div class="it-su' + (x.sel ? '' : ' apagado') + '"><label class="it-check"><input type="checkbox"' + (x.sel ? ' checked' : '') + ' onchange="App.planMarcar(' + i + ',this.checked)"></label>' +
          '<div class="it-nom" style="cursor:default"><b>' + esc(nombreBonito(m.comercio) || m.tipo) + '</b><span class="suave chico">' + fechaCorta(m.fecha) + '</span>' + sob + '</div>' +
          '<b class="it-q' + (x.cred ? ' verde' : '') + '">' + (x.cred ? '+' : '') + din(m.monto, m.moneda) + '</b></div>';
      }).join('') + '</div>';
      var sinElegir = PL.items.filter(function (x) { return x.sel && !x.cred && !x.ya && !x.sobre; }).length;
      if (PL.items.some(function (x) { return x.sel && !x.cred && !x.ya; })) h += '<div class="chips" style="margin-top:10px;flex-wrap:wrap">' + (sinElegir ? '<button class="chip" onclick="App.planSugerir()">✨ Sugerir sobres</button>' : '') +
        '<select class="sel-mini" data-titulo="Todo de un sobre" onchange="App.planTodo(this.value)"><option value="">Todo de un sobre…</option>' + opcionesSobre(c ? (c.moneda || 'CRC') : 'CRC', null, true) + '<option value="__sin">💳 Sin sobre</option></select></div>';
      var lineas = Object.keys(T.por).sort(function (a, b) { return T.por[b] - T.por[a]; }).map(function (s) { return '<div class="fila chico"><span>' + iconoSobre(s) + ' ' + esc(nomSobre(s)) + '</span><b>' + din(T.por[s], 'CRC') + '</b></div>'; });
      if (T.sin) lineas.push('<div class="fila chico"><span>💳 Sin sobre</span><b>' + din(T.sin, 'CRC') + '</b></div>');
      if (T.faltan.length) lineas.push('<div class="fila chico"><span class="acento">⚠ Falta elegir sobre (' + T.faltan.length + ')</span><b class="acento">' + din(T.faltan.reduce(function (a, x) { return a + x.m.monto; }, 0), 'CRC') + '</b></div>');
      if (T.cred) lineas.push('<div class="fila chico"><span class="verde">↩ Devoluciones</span><b class="verde">−' + din(T.cred, 'CRC') + '</b></div>');
      if (lineas.length) h += '<div class="caja" style="margin-top:12px;gap:4px"><div class="suave chico fuerte">SACÁ DE TUS SOBRES</div>' + lineas.join('') + '<div class="suave chico" style="margin-top:4px">Lo de compras que ya tenían sobre ya está apartado: no tenés que moverlo otra vez.</div></div>';
      h += '<div style="height:96px"></div><div class="barra-plan"><div><div class="suave chico">' + T.compras + ' compra' + (T.compras === 1 ? '' : 's') + (T.devs ? ' − ' + T.devs + ' devolución' + (T.devs === 1 ? '' : 'es') : '') + '</div><b class="grande-plan">' + din(T.total, 'CRC') + '</b></div>' +
        '<button class="btn" onclick="App.formPagarPlan()"' + (T.total > 0 ? '' : ' disabled') + '>Pagar ›</button></div>';
    }
    $('p-plan').innerHTML = h;
  }
  // ---- v2.10.0 · Planeador espejo
  function plMontoModo() {
    var pp = PL.pp, mon = PL.moneda;
    if (PL.modo === 'estado') return Math.max(0, pp[mon]);
    if (PL.modo === 'hoy') return Math.max(0, pp.deuda[mon]);
    return PL.monto;
  }
  function plSobresTotal() { var t = 0; Object.keys(PL.sobres).forEach(function (k) { t += PL.sobres[k] || 0; }); return Math.round(t * 100) / 100; }
  function pPlanEsp() {
    var c = cuentaPorNombre(PL.cuenta), pp = PL.pp, mon = PL.moneda, h;
    var f = c && c.diaPago ? C.proximaFecha(c.diaPago, hoy) : null;
    var dosMon = pp.deuda.USD > 0.004 || pp.USD > 0.004 || (c && c.limiteUSD);
    if (PL.paso === 1) {
      h = cabSimple('Planear pago', esc(etiquetaCuenta(PL.cuenta)), 'App.ir(\'tarjetas\')');
      h += '<div class="caja" style="gap:4px"><div class="suave chico">Por pagar' + (f ? ' · vence ' + DIAS_L[f.getDay()] + ' ' + f.getDate() : '') + '</div><div class="fuerte" style="font-size:26px">' + [pp.CRC > 0.004 || !(pp.USD > 0.004) ? din(Math.max(0, pp.CRC), 'CRC') : '', pp.USD > 0.004 ? din(pp.USD, 'USD') : ''].filter(String).join(' + ') + '</div>' +
        '<div class="fila chico"><span class="suave">Deuda hoy</span><span>' + [din(pp.deuda.CRC, 'CRC'), pp.deuda.USD ? din(pp.deuda.USD, 'USD') : ''].filter(String).join(' + ') + '</span></div>' +
        (pp.nuevas.CRC || pp.nuevas.USD ? '<div class="fila chico"><span class="suave">Compras después del corte (van al próximo)</span><span class="suave">−' + [pp.nuevas.CRC ? din(pp.nuevas.CRC, 'CRC') : '', pp.nuevas.USD ? din(pp.nuevas.USD, 'USD') : ''].filter(String).join(' + ') + '</span></div>' : '') + '</div>';
      h += '<div class="caja" style="gap:6px"><div class="suave chico">¿Cuánto vas a pagar?</div><div class="chips">' + chipRev('Todo lo del estado', 'App.plModo(\'estado\')', PL.modo === 'estado') + chipRev('Todo lo de hoy', 'App.plModo(\'hoy\')', PL.modo === 'hoy') + chipRev('Otro monto', 'App.plModo(\'otro\')', PL.modo === 'otro') + '</div>' +
        (PL.modo === 'otro' ? '<label class="campo compacto"><span>Monto</span><input id="pl-monto" class="monto" data-dinero inputmode="decimal" value="' + (PL.monto ? String(PL.monto).replace('.', ',') : '') + '" oninput="App.plMonto(this.value)"></label>' : '<div class="fuerte" style="font-size:18px">' + din(plMontoModo(), mon) + '</div>') +
        (dosMon ? '<div class="suave chico" style="margin-top:6px">Moneda del pago</div><div class="chips">' + chipRev('₡ Colones', 'App.plMoneda(\'CRC\')', mon === 'CRC') + chipRev('$ Dólares', 'App.plMoneda(\'USD\')', mon === 'USD') + '</div>' : '') + '</div>';
      h += '<div class="suave chico" style="margin:0 2px 10px">Solo lo que toca pagar (sin las compras nuevas). ' + (dosMon ? 'El pago en $ baja los dólares; el pago en ₡, los colones.' : '') + '</div>';
      h += '<button class="btn" style="width:100%" onclick="App.plPaso(2)"' + (plMontoModo() > 0.004 ? '' : ' disabled') + '>Siguiente ›</button>';
    } else if (PL.paso === 2) {
      var total = plMontoModo(), enS = plSobresTotal(), disp = Math.round((total - enS) * 100) / 100;
      var sbs = sinServidorSobres() ? [] : SB().lista.filter(function (s) { return (s.moneda === 'USD' ? 'USD' : 'CRC') === mon; });
      var cpri = cuentaPorNombre(cuentaPrincipal()), dp = cpri ? disponibleDe(cpri) : null;
      h = cabSimple('¿De dónde sale?', 'Planear pago · ' + txt(total, mon), 'App.plPaso(1)');
      h += '<div class="caja sinpad"><div class="suave chico" style="padding:12px 16px 2px">Sobres del BCR</div>' + (sbs.length ? sbs.map(function (s) {
        var on = PL.sobres[s.nombre] !== undefined;
        return '<div class="pl-sob' + (on ? ' on' : '') + '"><label class="it-check"><input type="checkbox"' + (on ? ' checked' : '') + ' onchange="App.plSobre(\'' + q(s.nombre) + '\',this.checked)"></label><div class="it-nom"><b>' + esc(nomSobre(s.nombre)) + '</b><span class="suave chico">tiene ' + txt(s.saldo, mon) + '</span></div>' +
          (on ? '<input class="monto pl-in" data-dinero inputmode="decimal" value="' + (PL.sobres[s.nombre] ? String(PL.sobres[s.nombre]).replace('.', ',') : '') + '" onchange="App.plSobreMonto(\'' + q(s.nombre) + '\',this.value)">' : '<span class="suave">—</span>') + '</div>';
      }).join('') : '<div class="suave chico" style="padding:4px 16px 10px">No hay sobres en esta moneda.</div>') +
        '<div class="pl-sob"><span style="font-size:18px;width:22px;text-align:center">🪙</span><div class="it-nom"><b>Del disponible</b><span class="suave chico">' + (dp && mon === 'CRC' ? 'tiene ' + txt(dp.disponible, 'CRC') : 'lo que no sale de sobres') + '</span></div><b class="' + (disp < -0.004 ? 'rojo' : '') + '">' + din(Math.max(0, disp), mon) + '</b></div>' +
        '<div class="fila" style="padding:10px 16px;border-top:1px solid var(--linea)"><b>Total</b><b class="' + (disp < -0.004 ? 'rojo' : 'verde-pos') + '">' + (disp < -0.004 ? 'Te pasaste ' + txt(-disp, mon) : din(total, mon) + ' ✓') + '</b></div></div>';
      var ctas = cuentasAhorro().filter(function (x) { return (x.moneda === 'USD' ? 'USD' : 'CRC') === mon; });
      h += '<div class="caja"><label class="campo compacto"><span>Sale de</span><select id="pl-origen" onchange="App.plOrigen(this.value)">' + ctas.map(function (x) { return '<option' + (x.nombre === PL.origen ? ' selected' : '') + '>' + esc(x.nombre) + '</option>'; }).join('') + '</select></label></div>';
      h += '<div class="suave chico" style="margin:0 2px 10px">Igual que en la app del banco: marcás los sobres y cuánto de cada uno. El resto, del disponible.</div>';
      h += '<button class="btn" style="width:100%" onclick="App.plSacar()"' + (disp < -0.004 ? ' disabled' : '') + '>' + (enS > 0.004 ? '📤 Sacar de los sobres' : '✓ Listo (todo del disponible)') + '</button>';
    } else {
      var r = PL.hecho;
      h = cabSimple('Listo para pagar', esc(etiquetaCuenta(PL.cuenta)), 'App.ir(\'tarjetas\')');
      h += '<div class="caja" style="gap:4px"><b>✓ Anotado en la app</b>' + r.sacadas.map(function (x) { return '<div class="fila chico"><span>📤 ' + esc(nomSobre(x.sobre)) + ' → disponible</span><b>' + din(x.monto, r.moneda) + '</b></div>'; }).join('') +
        (r.disp > 0.004 ? '<div class="fila chico"><span>🪙 Del disponible</span><b>' + din(r.disp, r.moneda) + '</b></div>' : '') +
        (r.sacadas.length ? '<div class="suave chico">Cada sacada queda como fila en Movimientos: “Sobre → disponible · para pagar ' + esc(etiquetaCuenta(PL.cuenta)) + '”.</div>' : '') + '</div>';
      h += '<div class="caja borde-acento" style="gap:6px"><div><b>Ahora pagá en tu banco</b> ' + din(r.total, r.moneda) + ' a la tarjeta' + (c && c.ultimos4 ? ' ••' + esc(c.ultimos4) : '') + '. Cuando llegue el correo del pago, se une solo con esto (no se descuenta dos veces).</div><button class="btn sec chico" style="align-self:flex-start" onclick="App.plCopiar()">📋 Copiar monto</button></div>';
      h += '<div class="caja">' + opcion('correo', 'Este pago no llega por correo', r.anotado ? 'Pago anotado ✓' : 'Anotar el pago ya (sin esperar el correo)', interruptor('pl-sincorreo', !!r.anotado, 'App.plSinCorreo(this.checked)', 'Este pago no llega por correo')) + '</div>';
      h += '<button class="btn sec" style="width:100%" onclick="App.ir(\'tarjetas\')">Volver a Tarjetas</button>';
    }
    $('p-plan').innerHTML = h;
  }
  var DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function plModo(m) { PL.modo = m; if (m === 'otro' && !PL.monto) PL.monto = Math.max(0, PL.pp[PL.moneda]); pintar(); }
  function plMonto(v) { PL.monto = C.leerNumero(v) || 0; }
  function plMoneda(m) { PL.moneda = m; PL.sobres = {}; if (PL.modo === 'otro') PL.monto = Math.max(0, PL.pp[m]); var ctas = cuentasAhorro().filter(function (x) { return (x.moneda === 'USD' ? 'USD' : 'CRC') === m; }); if (ctas.length && !ctas.some(function (x) { return x.nombre === PL.origen; })) PL.origen = ctas[0].nombre; pintar(); }
  function plPaso(n) { if (n === 2 && PL.modo === 'otro' && $('pl-monto')) PL.monto = C.leerNumero(val('pl-monto')) || 0; PL.paso = n; pintar(); window.scrollTo(0, 0); }
  function plSobre(n, on) {
    if (!on) delete PL.sobres[n];
    else { var falta = Math.max(0, plMontoModo() - plSobresTotal()), s = sobreInfo(n); PL.sobres[n] = Math.round(Math.min(falta, s ? Math.max(0, s.saldo) : falta) * 100) / 100; }
    pintar();
  }
  function plSobreMonto(n, v) { PL.sobres[n] = C.leerNumero(v) || 0; pintar(); }
  function plOrigen(v) { PL.origen = v; }
  function plCopiar() { var t = PL.hecho.total; navigator.clipboard.writeText(String(t).replace('.', ',')).then(function () { toast('📋 Copiado: ' + txt(t, PL.hecho.moneda)); }, function () { toast('No se pudo copiar'); }); }
  function plSacar() {
    var total = plMontoModo(), mon = PL.moneda, id = Date.now().toString(36), sacadas = [], auts = [];
    if (cola.length > 20) return toast('Esperá a que se envíen los cambios pendientes.');
    Object.keys(PL.sobres).forEach(function (n, i) {
      var m = Math.round((PL.sobres[n] || 0) * 100) / 100; if (!(m > 0.004)) return;
      var s = filaSobre(C.TIPO_SACAR, n, m, 'Sacado del sobre ' + nomSobre(n) + ' · para pagar ' + etiquetaCuenta(PL.cuenta), null, 'SAC-PL' + id + '-' + i, '', mon);
      sacadas.push({ sobre: n, monto: m }); auts.push(s.autorizacion);
    });
    var disp = Math.round((total - plSobresTotal()) * 100) / 100;
    var planes = (PREFS().planesEsp || []).filter(function (x) { return new Date(x.creado) > new Date(hoy.getTime() - 20 * 86400000); });
    planes.push({ id: id, cuenta: PL.cuenta, monto: total, moneda: mon, auts: auts, disp: disp, creado: new Date().toISOString() });
    guardarPrefs({ planesEsp: planes }, 'Plan de pago ' + etiquetaCuenta(PL.cuenta) + ' · ' + txt(total, mon));
    PL.hecho = { id: id, total: total, moneda: mon, sacadas: sacadas, disp: disp, anotado: false };
    PL.paso = 3; sbMemo = null; pintar(); window.scrollTo(0, 0);
    toast(sacadas.length ? '📤 Sacado de ' + sacadas.length + ' sobre' + (sacadas.length === 1 ? '' : 's') : '✓ Listo', 2500);
  }
  function plSinCorreo(on) {
    var r = PL.hecho; if (!r || r.anotado || !on) return;
    var c = cuentaPorNombre(PL.cuenta);
    encolar('guardarMovimiento', [{ fila: null, control: null, fecha: new Date().toISOString(), comercio: 'Pago de tarjeta' + (c && c.ultimos4 ? ' ••' + c.ultimos4 : ''), lugar: '', monto: r.total, moneda: r.moneda, tipo: 'Pago de tarjeta', cuenta: PL.cuenta,
      categoria: '', sobre: '', origen: 'Manual', autorizacion: 'PLAN-' + r.id, nota: 'Planeador de pagos', recordarRegla: false }], 'Pago de ' + etiquetaCuenta(PL.cuenta) + ' · ' + txt(r.total, r.moneda));
    r.anotado = true; pintar(); toast('✅ Pago anotado', 2000);
  }
  /** Llegó un pago (o la salida de plata) que coincide con un plan del planeador → se une con sus sacadas y lo del disponible */
  function autoPlanEsp() {
    var planes = PREFS().planesEsp || []; if (!planes.length || !D || sinServidorSobres()) return;
    var usados = sacadasUsadas(), quedan = planes.slice(), n = 0;
    SB().pendientes.forEach(function (p) {
      if (p.sentido !== 'sale' || p.mov.fila <= 0) return;
      var m = p.mov, pl = quedan.filter(function (x) {
        return Math.abs(x.monto - p.falta) < 1 && (m.moneda === 'USD' ? 'USD' : 'CRC') === x.moneda && new Date(m.fecha) >= new Date(new Date(x.creado).getTime() - 86400000) &&
          (m.tipo !== 'Pago de tarjeta' || normNomL(m.cuenta) === normNomL(x.cuenta));
      })[0];
      if (!pl) return;
      var sacs = pl.auts.map(function (au) { return D.movimientos.filter(function (x) { return x.autorizacion === au && x.fila > 0; })[0]; }).filter(Boolean);
      if (sacs.length !== pl.auts.length || sacs.some(function (x) { return usados[x.autorizacion]; })) return;   // todavía no llegaron a Google
      unirSacadas(p, sacs, pl.disp > 0.004 ? 'disponible' : null); n++;
      quedan = quedan.filter(function (x) { return x !== pl; });
    });
    if (n) { guardarPrefs({ planesEsp: quedan }, 'Plan de pago usado'); sbMemo = null; pintar(); toast('✓ Pago unido con lo que planeaste', 3000); }
  }
  function normNomL(s) { return C.normNom(s); }
  function planMarcar(i, on) { PL.items[i].sel = !!on; PL.preset = ''; pintar(); }
  function planSobre(i, v) { PL.items[i].sobre = v; if (v && !PL.items[i].sel) PL.items[i].sel = true; pintar(); }
  function planSugerir() { var sin = []; PL.items.forEach(function (x) { if (x.sel && !x.cred && !x.ya && !x.sobre) { x.sobre = sugerirSobre(x.m); if (!x.sobre) sin.push(nombreBonito(x.m.comercio)); } }); pintar(); if (sin.length) toast('No encontré sobre para ' + sin.join(', ') + '. Elegilo vos.'); }
  function planTodo(v) { if (!v) return; PL.items.forEach(function (x) { if (x.sel && !x.cred && !x.ya) x.sobre = v; }); pintar(); }
  function formPagarPlan() {
    var T = planTotales();
    if (T.faltan.length) return toast('Elegí el sobre de ' + nombreBonito(T.faltan[0].m.comercio) + ' (o “Sin sobre”).');
    abrir('<h2>Pagar ' + din(T.total, 'CRC') + '</h2>' +
      '<div class="caja" style="gap:6px"><b>1 · Pagá en tu banco</b><div class="suave chico">' + din(T.total, 'CRC') + ' a la ' + esc(etiquetaCuenta(PL.cuenta)) + '</div><button class="btn sec chico" style="align-self:flex-start" onclick="App.copiarMontoPlan()">📋 Copiar monto</button></div>' +
      '<div class="caja" style="gap:8px;margin-top:10px"><b>2 · ¿Ya lo hiciste?</b>' +
      '<button class="btn" onclick="App.yaPague()">✓ Ya pagué: anotar y repartir</button>' +
      '<button class="btn sec" onclick="App.guardarPlan()">⏳ Guardar plan y pagar después</button>' +
      '<div class="suave chico">Si tu banco te manda correo del pago (o lo subís con la foto del comprobante), usá <b>Guardar plan</b>: cuando llegue, la app lo reconoce y reparte con un toque. Así no queda el pago repetido.</div></div>' +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Seguir revisando</button></div>');
  }
  function copiarMontoPlan() { var t = planTotales().total; navigator.clipboard.writeText(String(t).replace('.', ',')).then(function () { toast('📋 Copiado: ' + txt(t, 'CRC')); }, function () { toast('No se pudo copiar'); }); }
  /** Reparte en los sobres las compras marcadas (y las devoluciones) y las marca como pagadas. filaPago: si ya existe el pago. */
  function repartirPlan(items, filaPago, autPago, total) {
    var g = grupoNuevo(), lista = [], sin = 0, cred = 0, hoyTxt = fechaCorta(new Date().toISOString());
    items.forEach(function (x) {
      var m = x.m;
      if (x.cred) { cred += m.monto; if (x.pend) lista.push({ fecha: fechaSobre(m), sobre: '', monto: m.monto, tipo: 'Sin sobre', movimiento: m.fila, grupo: g, nota: 'Devolución (pago de tarjeta)' }); return; }
      if (x.ya) return;
      x.grupos.forEach(function (gr) { encolar('eliminarGrupoSobres', [gr], 'Quitar «sin sobre» de ' + (m.comercio || 'compra')); });
      if (x.sobre === '__sin') { sin += m.monto; lista.push({ fecha: fechaSobre(m), sobre: '', monto: -m.monto, tipo: 'Sin sobre', movimiento: m.fila, grupo: g, nota: m.comercio || '' }); }
      else lista.push({ fecha: fechaSobre(m), sobre: x.sobre, monto: -m.monto, tipo: 'Compra con tarjeta', movimiento: m.fila, grupo: g, nota: m.comercio || '' });
    });
    if (lista.length) encolar('guardarSobresMov', [lista], 'Plan de pago: ' + lista.length + ' compra' + (lista.length === 1 ? '' : 's') + ' a sus sobres');
    // cada compra ya salió de su sobre: lo que el pago no cubra con lo apartado se cierra "sin sobre" (no se descuenta dos veces)
    if (filaPago) cerrarPagoPlan(filaPago);
    else guardar('mf-plan-fin', JSON.stringify({ aut: autPago }));
    items.forEach(function (x) { encolar('marcarMovimiento', [x.m.fila, 'Cobro', 'Pagada ' + hoyTxt + ' · plan', { monto: x.m.monto }], 'Pagada: ' + (x.m.comercio || 'compra')); });
  }
  function yaPague() {
    var T = planTotales(), sel = PL.items.filter(function (x) { return x.sel; }), c = cuentaPorNombre(PL.cuenta);
    var aut = 'PLAN-' + Date.now();
    var pago = { fecha: new Date().toISOString(), comercio: 'Pago de tarjeta' + (c && c.ultimos4 ? ' ••' + c.ultimos4 : ''), lugar: '', monto: T.total, moneda: 'CRC', tipo: 'Pago de tarjeta', cuenta: PL.cuenta, categoria: '', sobre: '', origen: 'Manual', autorizacion: aut, nota: 'Plan de pago: ' + sel.length + ' movimientos' };
    encolar('guardarMovimiento', [pago], 'Pago de ' + etiquetaCuenta(PL.cuenta) + ' · ' + txt(T.total, 'CRC'));
    repartirPlan(sel, null, aut, T.total);
    cerrar(); PL = null; ir('tarjetas'); toast('✅ Pago anotado y repartido en tus sobres', 4000);
  }
  function cerrarPagoPlan(fila) {
    sbMemo = null;
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0]; if (!p || p.falta < 0.01) return;
    encolar('guardarSobresMov', [[{ fecha: p.mov.fecha, sobre: '', monto: -Math.round(p.falta * 100) / 100, tipo: 'Pago tarjeta', movimiento: fila, grupo: grupoNuevo(), nota: 'Plan de pago: ya salió de los sobres en cada compra' }]], 'Pago: cerrar ' + txt(p.falta, 'CRC') + ' (ya apartado)');
  }
  function finPlanPendiente() {
    var p = leerJSONSeguro('mf-plan-fin'); if (!p || !D || cola.length) return;   // espera a que todo lo del plan llegue a Google
    var m = D.movimientos.filter(function (x) { return x.autorizacion === p.aut && x.fila > 0; })[0]; if (!m) return;
    guardar('mf-plan-fin', null);
    cerrarPagoPlan(m.fila);
  }
  function guardarPlan() {
    var T = planTotales(), sel = PL.items.filter(function (x) { return x.sel; });
    var planes = (PREFS().planes || []).filter(function (p) { return p.cuenta !== PL.cuenta; });
    planes.push({ id: 'p' + Date.now().toString(36), cuenta: PL.cuenta, total: T.total, creado: new Date().toISOString(), items: sel.map(function (x) { return { f: x.m.fila, s: x.cred ? '' : (x.ya ? '' : x.sobre), c: x.cred ? 1 : 0 }; }) });
    guardarPrefs({ planes: planes }, 'Plan de pago ' + etiquetaCuenta(PL.cuenta) + ' · ' + txt(T.total, 'CRC'));
    cerrar(); PL = null; ir('tarjetas'); toast('⏳ Plan guardado. Cuando llegue el pago por ' + txt(T.total, 'CRC') + ', te pregunto si es este.', 5000);
  }
  /** ¿Llegó un pago de tarjeta que coincide con un plan guardado? */
  function planesPorUsar() {
    if (!D || sinServidorSobres()) return [];
    var planes = PREFS().planes || [], out = [];
    SB().pendientes.forEach(function (p) {
      var m = p.mov; if (m.tipo !== 'Pago de tarjeta' || m.fila < 0 || revTiene('plan', kMov(m))) return;
      var pl = planes.filter(function (x) { return x.cuenta === m.cuenta && Math.abs(x.total - m.monto) < 1 && new Date(m.fecha) >= new Date(new Date(x.creado).getTime() - 86400000); })[0];
      if (pl) out.push({ plan: pl, mov: m });
    });
    return out;
  }
  function tarjetaPlanes() {
    return planesPorUsar().map(function (x) {
      return '<div class="aviso-sal"><b>📋 Llegó el pago de la ' + esc(etiquetaCuenta(x.mov.cuenta)) + ' · ' + din(x.mov.monto, x.mov.moneda) + '</b><div class="suave chico">¿Es el plan que guardaste el ' + fechaCorta(x.plan.creado) + '? Se reparte solo en tus sobres.</div>' +
        '<div class="dos" style="margin-top:10px"><button class="btn" onclick="App.usarPlan(\'' + x.plan.id + '\',' + x.mov.fila + ')">Sí, repartir</button><button class="btn sec" onclick="App.noPlan(' + x.mov.fila + ')">No</button></div></div>';
    }).join('');
  }
  function usarPlan(id, fila) {
    var pl = (PREFS().planes || []).filter(function (x) { return x.id === id; })[0]; if (!pl) return;
    var todos = movsSinPagar(pl.cuenta), items = [];
    pl.items.forEach(function (it) { var x = todos.filter(function (y) { return y.m.fila === it.f; })[0]; if (x) { if (!x.ya && !x.cred) x.sobre = it.s || x.sobre || '__sin'; items.push(x); } });
    repartirPlan(items, fila, null, pl.total);
    guardarPrefs({ planes: (PREFS().planes || []).filter(function (x) { return x.id !== id; }) }, 'Plan de pago usado');
    if (pantalla !== 'inicio') cerrar();
    pintar(); toast('✅ Pago repartido según tu plan', 4000);
  }
  function noPlan(fila) { var m = movPorFila(fila); if (m) revMarcar('plan', [kMov(m)]); pintar(); }

  // ==================================================================== v2.5.3: SELECCIONAR EN MOVIMIENTOS (sumar como en Excel)
  var selMov = null;
  function filaDeItem(el) { var m = (el.getAttribute('onclick') || '').match(/formMovimiento\((\d+)\)/); return m ? Number(m[1]) : 0; }
  document.addEventListener('pointerdown', function (e) {
    if (pantalla !== 'movimientos' || !e.target.closest) return;
    var it = e.target.closest('#p-movimientos .item.mov'); if (!it) return;
    var fila = filaDeItem(it); if (!fila || selMov) return;
    var x0 = e.clientX, y0 = e.clientY;
    var tm = setTimeout(function () {
      selMov = {}; selMov[fila] = 1; suprimirClick = true; vibrar(); pintar();
      var fin = function () { document.removeEventListener('pointerup', fin); document.removeEventListener('pointercancel', fin); setTimeout(function () { suprimirClick = false; }, 80); };
      document.addEventListener('pointerup', fin); document.addEventListener('pointercancel', fin);
    }, 520);
    var cancelar = function (ev) { if (ev.type !== 'pointermove' || Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 12) { clearTimeout(tm); quitar(); } };
    var quitar = function () { ['pointermove', 'pointerup', 'pointercancel'].forEach(function (t2) { document.removeEventListener(t2, cancelar); }); };
    ['pointermove', 'pointerup', 'pointercancel'].forEach(function (t2) { document.addEventListener(t2, cancelar); });
  });
  function alternarSel(fila) { if (selMov[fila]) delete selMov[fila]; else selMov[fila] = 1; if (!Object.keys(selMov).length) selMov = null; pintar(); }
  function salirSel() { selMov = null; pintar(); }
  function barraSel() {
    if (!selMov) return '';
    var sb = sinServidorSobres() ? null : SB(), g = 0, ing = 0, por = {}, n = 0;
    Object.keys(selMov).forEach(function (f) {
      var m = movPorFila(Number(f)); if (!m) return; n++;
      if (m.tipo === 'Ingreso' || m.tipo === 'Retiro de fondo') { ing += m.monto; return; }
      g += m.monto;
      var s = (sb && ((sb.porMov[m.fila] || []).filter(function (x) { return x.sobre; })[0] || {}).sobre) || m.sobre || '';
      por[s] = (por[s] || 0) + m.monto;
    });
    var des = Object.keys(por).map(function (s) { return (s ? iconoSobre(s) + ' ' + esc(nomSobre(s)) : '💳 sin sobre') + ' ' + txt(por[s], 'CRC'); }).join(' · ');
    return '<div style="height:150px"></div><div class="barra-plan sel"><div style="flex:1;min-width:0"><div class="fila"><b>' + n + ' seleccionado' + (n === 1 ? '' : 's') + '</b><button class="chip" onclick="App.salirSel()">✕</button></div>' +
      '<div class="fila" style="margin-top:4px"><span class="suave chico">Gastos</span><b class="grande-plan" style="font-size:22px">' + din(g, 'CRC') + '</b></div>' + (ing ? '<div class="fila"><span class="suave chico">Ingresos</span><b class="verde">+' + din(ing, 'CRC') + '</b></div>' : '') +
      (des ? '<div class="suave chico" style="margin-top:4px">' + des + '</div>' : '') +
      '<div class="chips" style="margin-top:8px;flex-wrap:wrap"><button class="chip" onclick="App.copiarSel()">📋 Copiar</button><button class="chip" onclick="App.asignarSel()">Asignar a un sobre</button><button class="chip on" onclick="App.formDivSel()">➗ Dividir con un grupo</button></div></div></div>';
  }
  function copiarSel() {
    var g = 0; Object.keys(selMov || {}).forEach(function (f) { var m = movPorFila(Number(f)); if (m && m.tipo !== 'Ingreso' && m.tipo !== 'Retiro de fondo') g += m.monto; });
    navigator.clipboard.writeText(String(Math.round(g * 100) / 100).replace('.', ',')).then(function () { toast('📋 Copiado: ' + txt(g, 'CRC')); }, function () { toast('No se pudo copiar'); });
  }
  function asignarSel() {
    var pend = sinServidorSobres() ? [] : SB().pendientes.filter(function (p) { return selMov[p.mov.fila] && p.sentido === 'sale'; });
    if (!pend.length) return toast('Ninguno de los seleccionados está por asignar.');
    var tot = pend.reduce(function (a, p) { return a + p.falta; }, 0);
    abrir('<h2>Asignar ' + pend.length + ' a un sobre</h2><div class="suave">' + txt(tot, 'CRC') + ' en total (solo los que están por asignar).</div>' +
      '<label class="campo"><span>Sobre</span><select id="as-sel-sobre">' + opcionesSobre('CRC', null, true) + '<option value="">💳 Sin sobre</option></select></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarAsignarSel()">Asignar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarAsignarSel() {
    var s = val('as-sel-sobre'), g = grupoNuevo(), lista = [];
    SB().pendientes.filter(function (p) { return selMov[p.mov.fila] && p.sentido === 'sale'; }).forEach(function (p) {
      lista.push({ fecha: fechaSobre(p.mov), sobre: s, monto: -p.falta, tipo: !s ? 'Sin sobre' : p.tarjeta ? 'Compra con tarjeta' : 'Gasto', movimiento: p.mov.fila, grupo: g, nota: p.mov.comercio || '' });
    });
    if (lista.length) encolar('guardarSobresMov', [lista], 'Asignar ' + lista.length + ' movimientos → ' + (s || 'sin sobre'));
    cerrar(); selMov = null; pintar(); toast('✅ Asignados' + (s ? ' a ' + nomSobre(s) : ' sin sobre'));
  }

  // ==================================================================== v2.5.5
  // ---- cuentas de ahorro con saldo vivo
  function ORIG() { return C.origenes(D, PREFS().origenes); }
  function cuentasAhorro() { return D.cuentas.filter(function (c) { return c.activa && C.esAhorro(c); }); }
  function dosMon(o, mon) { return [o.CRC || mon !== 'USD' && !o.USD ? din(o.CRC, 'CRC') : '', o.USD ? din(o.USD, 'USD') : ''].filter(String).join(' + '); }
  function iconos(lista) {
    return '<div class="iconos' + (lista.length > 4 ? ' seis' : '') + '">' + lista.map(function (b) {
      return '<button class="ic-b' + (b[3] ? ' on' : '') + '" onclick="' + b[2] + '"><span class="ic-c">' + b[0] + '</span><span class="ic-n">' + b[1] + '</span></button>';
    }).join('') + '</div>';
  }
  function filaAhorro(c) {
    var o = ORIG(), sc = C.saldoCuenta(D, c, o), mon = c.moneda === 'USD' ? 'USD' : 'CRC', ab = tarjetaAbierta === c.fila;
    var principal = o.principal === c.nombre;
    var dp = disponibleDe(c, sc);   // v2.7.0: la principal muestra el DISPONIBLE (como la app del banco)
    var sub = sc.vivo ? (dp ? 'Disponible · total con sobres ' + txt(dp.total, 'CRC') : 'Saldo hoy · desde ' + fechaCorta(sc.fecha).replace(/ \d{4}$/, '')) : 'Sin saldo anotado';
    var h = '<button class="tj" onclick="App.alternarTarjeta(' + c.fila + ')" aria-expanded="' + ab + '"><span class="ico-cat tj-ic" style="background:var(--linea)">' + (mon === 'USD' ? '💵' : '🏦') + '</span>' +
      '<span class="tj-nom">' + esc(c.nombre) + '</span><span class="tj-sub suave chico">' + sub + (principal && !dp ? ' · principal' : '') + '</span>' +
      '<span class="monto"><b class="' + (dp && dp.disponible < -0.005 ? 'rojo' : '') + '">' + (dp ? din(dp.disponible, 'CRC') : dosMon(sc, mon)) + '</b></span></button>';
    if (!ab) return '<div class="tj-fila">' + h + '</div>';
    var linea = function (a, b, cls) { return '<div class="fila chico"><span class="suave">' + a + '</span><span class="fuerte ' + (cls || '') + '">' + b + '</span></div>'; };
    h += '<div class="tj-det">';
    if (sc.vivo) {
      h += linea('Saldo al ' + fechaCorta(sc.fecha) + ' (anotado)', dosMon(sc.base, mon)) +
        linea('+ Entradas (' + sc.nEntra + ')' + (principal ? ' · salario, SINPE recibidos' : ''), '+' + dosMon(sc.entra, mon), 'verde-pos') +
        linea('− Salidas (' + sc.nSale + ') · gastos, SINPE enviados', '−' + dosMon(sc.sale, mon), 'rojo') +
        linea('− Pagos de tarjeta, préstamo y fondos (' + sc.nPagos + ')', '−' + dosMon(sc.pagos, mon)) +
        (sc.nTransf ? linea('⇄ Entre tus cuentas (' + sc.nTransf + ')', (sc.transf.CRC + sc.transf.USD >= 0 ? '+' : '−') + dosMon({ CRC: Math.abs(sc.transf.CRC), USD: Math.abs(sc.transf.USD) }, mon), sc.transf.CRC + sc.transf.USD >= 0 ? 'verde-pos' : '') : '') +
        '<div style="border-top:1px solid var(--linea);margin:2px 0"></div>' + linea(dp ? 'Total en la cuenta (con sobres)' : 'Saldo hoy', dosMon(sc, mon));
    } else h += '<div class="aviso-tasa" style="margin:0 0 4px">Tocá <b>↻ Cuadrar con el banco</b> y poné lo que dice el banco hoy: desde ahí la app suma lo que entra y resta lo que sale.</div>';
    if (principal && D.sobresDesde && mon === 'CRC') {
      var sbH = C.saldosSobres(D, hoy, hoy), enS = sbH.total.CRC, res = sbH.reservadoTotal || 0, libre = sc.CRC - enS - res;
      h += '<div class="caja-int"><div class="sec-int">COMO EN LA APP DEL BANCO</div>' + linea('Total en la cuenta', din(sc.CRC, 'CRC')) + linea('✉ En tus sobres', din(-enS, 'CRC')) +
        (res > 0.005 ? linea('💳 En sobres para pagar tarjetas', din(-res, 'CRC')) : '') +
        '<div style="border-top:1px solid var(--linea);margin:2px 0"></div>' + linea('🪙 Disponible', din(libre, 'CRC'), libre < -0.005 ? 'rojo' : 'verde-pos') +
        '<div class="suave chico">' + (libre < -0.005 ? '⚠ Los sobres dicen tener más plata de la que hay. Cuadrá con el disponible del banco o revisá lo que falta asignar.' : 'Meter plata a un sobre la saca del disponible; pagar desde un sobre no lo cambia. Para cuadrar, usá el disponible que ves en el banco.') + '</div></div>';
    }
    if (principal) h += '<div class="suave chico">Cuenta principal: aquí entran el salario y los SINPE, y se toman los movimientos sin cuenta.</div>';
    var n = esc(c.nombre).replace(/'/g, "\\'");
    h += iconos([['↻', 'Cuadrar con el banco', 'App.formCuadrar(' + c.fila + ')', true], ['🧾', 'Movimientos', 'App.verCuentaMov(\'' + n + '\')'],
      ['🏦', 'Origen de pagos', 'App.formOrigenes()'], ['✏️', 'Editar', 'App.formCuenta(' + c.fila + ')']]) + '</div>';
    return '<div class="tj-fila abierta">' + h + '</div>';
  }
  /** v2.7.0: en la cuenta principal, lo que está en sobres (y lo reservado para tarjetas) no está en el disponible del banco */
  function enSobresDe(c) {
    if (!c || ORIG().principal !== c.nombre || sinServidorSobres() || c.moneda === 'USD') return null;
    var sbH = C.saldosSobres(D, hoy, hoy); return (sbH.total.CRC || 0) + (sbH.reservadoTotal || 0);
  }
  function formCuadrar(fila) {
    var c = D.cuentas.filter(function (x) { return x.fila === fila; })[0]; if (!c) return;
    var mon = c.moneda === 'USD' ? 'USD' : 'CRC', es = enSobresDe(c);
    abrir('<h2>↻ Cuadrar ' + esc(c.nombre) + '</h2><div class="suave">' + (es !== null ? 'Poné el <b>disponible</b> que ves en la app del banco (lo que no está en sobres).' : 'Poné lo que dice la app del banco hoy.') + '</div>' +
      '<label class="campo"><span>' + (es !== null ? 'Disponible en el banco' : 'Saldo en el banco') + ' (' + (mon === 'USD' ? '$' : '₡') + ')</span><input id="cq-banco" class="monto" data-dinero inputmode="decimal" placeholder="0" oninput="App.cuadrarVista(' + fila + ')"></label>' +
      '<div id="cq-vista"></div>');
    cuadrarVista(fila);
    setTimeout(function () { var e = $('cq-banco'); if (e) e.focus(); }, 80);
  }
  function cuadrarVista(fila) {
    var c = D.cuentas.filter(function (x) { return x.fila === fila; })[0]; if (!c) return;
    var mon = c.moneda === 'USD' ? 'USD' : 'CRC', sc = C.saldoCuenta(D, c, ORIG()), banco = C.leerNumero(val('cq-banco')), es = enSobresDe(c);
    var h = '';
    if (sc.vivo) {
      var app = sc[mon] - (es || 0);
      var dif = banco === null ? null : banco - app;
      h += '<div class="caja" style="gap:6px;margin-top:10px"><div class="fila"><span>La app calcula' + (es !== null ? ' (disponible)' : '') + '</span><b>' + din(app, mon) + '</b></div>' +
        '<div class="fila"><span>El banco dice</span><b>' + (banco === null ? '—' : din(banco, mon)) + '</b></div>' +
        '<div class="fila"><span>Diferencia</span><b class="' + (dif === null || Math.abs(dif) < 0.005 ? 'verde-pos' : 'acento') + '">' + (dif === null ? '—' : Math.abs(dif) < 0.005 ? '✓ cuadra' : (dif > 0 ? '+' : '−') + din(Math.abs(dif), mon)) + '</b></div></div>';
      h += '<div class="sec-int" style="margin-top:14px">¿QUÉ HAGO CON LA DIFERENCIA?</div>' +
        '<button class="op-g on" onclick="App.guardarCuadrar(' + fila + ')"><b>Ajustar y seguir desde hoy</b><span>El saldo queda igual al banco (comisiones, intereses, centavos…) y desde ahora se mueve solo.</span></button>' +
        '<button class="op-g" onclick="App.cerrar();App.verCuentaMov(\'' + esc(c.nombre).replace(/'/g, "\\'") + '\',\'saldo\')"><b>Buscar qué falta</b><span>Te muestro lo que la app contó desde el ' + fechaCorta(sc.fecha) + ' para compararlo con el banco.</span></button>';
    } else {
      h += '<div class="suave chico" style="margin-top:8px">Desde ahora la app suma lo que entra (salario, SINPE recibidos, retiros de fondos) y resta lo que sale (gastos, SINPE enviados, pagos de tarjeta, préstamo y fondos).</div>' +
        '<div class="acciones"><button class="btn" onclick="App.guardarCuadrar(' + fila + ')">Guardar saldo de hoy</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>';
    }
    $('cq-vista').innerHTML = h;
    formatearMontos();
  }
  function guardarCuadrar(fila) {
    var c = D.cuentas.filter(function (x) { return x.fila === fila; })[0]; if (!c) return;
    var banco = C.leerNumero(val('cq-banco'));
    if (banco === null) return toast('Escribí el saldo que dice el banco.');
    var mon = c.moneda === 'USD' ? 'USD' : 'CRC', sc = C.saldoCuenta(D, c, ORIG()), es = enSobresDe(c);
    // v2.26.0 (#88): foto de lo anotado hoy en esta cuenta y en los sobres: lo que se anote después (aunque sea hoy) sí cuenta
    var foto = C.fotoCuadre(D, c, ORIG(), new Date()), ci = {}; ci[c.nombre] = foto;
    var org = Object.assign({}, PREFS().origenes || {}, { cuadreInc: Object.assign({}, (PREFS().origenes || {}).cuadreInc || {}, ci) });
    if (es !== null) {   // v2.8.0: la principal guarda el DISPONIBLE; el total se calcula con los sobres de ese día
      var da = {}; da[c.nombre] = foto.dia;
      org.dispAnotado = Object.assign({}, (PREFS().origenes || {}).dispAnotado || {}, da);
      guardarPrefs({ origenes: org }, 'Disponible de ' + c.nombre);
      encolar('actualizarSaldoCuenta', [fila, Math.round(banco * 100) / 100, Math.round((sc.vivo ? sc.USD : c.saldoUSD || 0) * 100) / 100, desdeInput(localInput())], 'Disponible de ' + c.nombre + ' · ' + txt(banco, mon));
      return hecho('✅ Cuadrado: disponible ' + txt(banco, mon) + ' (igual que en el banco). Desde ahora se mueve solo.');
    }
    es = 0;
    guardarPrefs({ origenes: org }, 'Cuadre de ' + c.nombre);
    var crc = mon === 'CRC' ? banco + es : (sc.vivo ? sc.CRC : c.saldoCRC || 0), usd = mon === 'USD' ? banco : (sc.vivo ? sc.USD : c.saldoUSD || 0);
    encolar('actualizarSaldoCuenta', [fila, Math.round(crc * 100) / 100, Math.round(usd * 100) / 100, desdeInput(localInput())], 'Saldo de ' + c.nombre + ' · ' + txt(banco, mon));
    hecho('✅ Cuadrado con el banco' + (es ? ' (disponible ' + txt(banco, mon) + ' + sobres ' + txt(es, 'CRC') + ')' : '') + '. Desde ahora se mueve solo.');
  }
  function formOrigenes() {
    var ah = cuentasAhorro().map(function (c) { return c.nombre; });
    if (!ah.length) return toast('Primero agregá tu cuenta de ahorros: Tarjetas → Agregar tarjeta o cuenta (tipo ahorro).', 5000);
    var o = ORIG(), sel = function (id, v) { return '<select id="' + id + '">' + opciones(ah, v) + '</select>'; };
    abrir('<h2>🏦 Cuentas de dónde salen los pagos</h2><div class="suave">Los pagos de tarjeta y del préstamo se anotan en la tarjeta o el préstamo, pero la plata sale de tu cuenta. Elegí de cuál:</div>' +
      '<label class="campo"><span>Cuenta principal (salario, SINPE y movimientos sin cuenta)</span>' + sel('or-pr', o.principal) + '</label>' +
      '<label class="campo"><span>Pagos de tarjetas salen de (por defecto)</span>' + sel('or-tj', o.tarjetas) + '</label>' +
      (Object.keys(o.porTarjeta).length ? '<div class="caja" style="background:var(--fondo);gap:2px;margin-top:10px"><b style="font-size:14px">Cada tarjeta se paga desde</b><span class="suave chico">Se usa cuando el pago no tiene al lado un débito de cuenta por el mismo monto. Por defecto, la cuenta del mismo banco.</span>' +
        Object.keys(o.porTarjeta).map(function (n, i) { return '<label class="campo compacto"><span>' + esc(etiquetaCuenta(n)) + '</span><select id="or-pt' + i + '" data-tarjeta="' + esc(n) + '">' + opciones(ah, o.porTarjeta[n]) + '</select></label>'; }).join('') + '</div>' : '') +
      '<label class="campo"><span>Cuota del préstamo sale de</span>' + sel('or-pt', o.prestamo) + '</label>' +
      '<label class="campo"><span>Aportes a fondos salen de (y los retiros entran a)</span>' + sel('or-fo', o.fondos) + '</label>' +
      '<div class="caja" style="background:var(--fondo);gap:4px;margin-top:12px;font-size:13.5px"><b>Qué suma y qué resta</b>' +
      '<span><b>Suma:</b> ingresos a esa cuenta (salario, SINPE recibidos, retiros de fondos).</span><span><b>Resta:</b> gastos y SINPE enviados desde esa cuenta, pagos de tarjeta, cuota del préstamo y aportes a fondos.</span>' +
      '<span class="suave">Igual que las tarjetas: cuenta desde el día siguiente a la fecha del saldo.</span></div>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarOrigenes()">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function guardarOrigenes() {
    var pt = {}; Array.prototype.forEach.call(document.querySelectorAll('select[data-tarjeta]'), function (s) { pt[s.getAttribute('data-tarjeta')] = s.value; });
    guardarPrefs({ origenes: { principal: val('or-pr'), tarjetas: val('or-tj'), prestamo: val('or-pt'), fondos: val('or-fo'), porTarjeta: pt } }, 'Cuentas de dónde salen los pagos');
    hecho('✅ Guardado');
  }

  // ---- movimientos de una tarjeta o cuenta (pantalla propia)
  var CM = { cuenta: '', f: 'mes', desde: null, hasta: null };
  function verCuentaMov(n, f) {
    var c = cuentaPorNombre(n); if (!c) return;
    var tj = c.tipo === 'Tarjeta de crédito';
    CM = { cuenta: n, f: f || (tj && c.diaCorte ? 'corte' : 'mes'), desde: null, hasta: null };   // v2.9.0: las cuentas abren en "Este mes"
    ir('ctamov');
  }
  function cmFiltro(f) { if (f === 'rango') return formRango('cta'); CM.f = f; pintar(); }
  function rangoCM(c) {
    var dia = function (d) { return d ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) : null; };
    if (CM.f === 'corte') { var u = C.ultimoCorte(c, hoy); return [u ? new Date(u.getFullYear(), u.getMonth() - 1, u.getDate() - 6) : null, null]; }   // v2.19: "Por corte" (agrupa por corte; el filtro fino va abajo)
    if (CM.f === 'saldo') { var fs = c.fechaSaldo ? new Date(c.fechaSaldo) : null; return [fs && !isNaN(fs) ? dia(fs) : null, null]; }
    if (CM.f === 'rango') return [CM.desde, CM.hasta];
    if (CM.f === 'todo') return [null, null];
    return C.rangoPeriodo(CM.f, hoy);
  }
  function textoRango(a, b) {
    if (!a) return '';
    var fin = b ? new Date(b.getTime() - 86400000) : null, f = function (d) { return d.getDate() + ' ' + MESES_C[d.getMonth()]; };
    return !fin || fin.toDateString() === a.toDateString() ? f(a) : f(a) + ' → ' + f(fin);
  }
  function pCtaMov() {
    var c = cuentaPorNombre(CM.cuenta);
    if (!c) { $('p-ctamov').innerHTML = cabSimple('Movimientos') + '<div class="caja vacio">No encontré esa cuenta.</div>'; return; }
    var tj = c.tipo === 'Tarjeta de crédito', o = ORIG();
    var items = tj ? D.movimientos.filter(function (m) { return m.cuenta === c.nombre && m.fecha; }).map(function (m) {
      var sale = m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero' || m.tipo === 'Cuota tasa cero';
      return { fecha: m.fecha, mov: m, moneda: m.moneda === 'USD' ? 'USD' : 'CRC', monto: (sale ? -1 : 1) * m.monto, grupo: sale ? 'sale' : 'entra' };
    }).sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); }) : C.movsCuenta(D, c, o);
    if (!tj && o.principal === c.nombre) {   // v2.8.0: sacar / meter de sobres (como en la app del banco)
      items = items.concat(D.movimientos.filter(function (m) { return C.esSacarMeter(m) && m.fecha; }).map(function (m) {
        return { fecha: m.fecha, mov: m, moneda: 'CRC', monto: (m.tipo === C.TIPO_SACAR ? 1 : -1) * m.monto, grupo: 'sobre' };
      })).sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
    }
    var r = rangoCM(c);
    var lista = items.filter(function (x) { var f = new Date(x.fecha); return (!r[0] || f >= r[0]) && (!r[1] || f < r[1]); });
    var porCorte = tj && c.diaCorte && CM.f === 'corte', ultC = porCorte ? C.ultimoCorte(c, hoy) : null;
    if (porCorte) {   // v2.19 (#70): el corte que corre y el que acaba de cerrar, cada compra en el corte que le toca
      var dP = DP();
      lista.forEach(function (x) { var m = x.mov, cc = m && (m.tipo === 'Gasto' || m.tipo === 'Ingreso') ? C.corteCompra(dP, c.nombre, c.diaCorte, m) : null; x.fin = cc ? cc.fin : C.finCorteDe(c.diaCorte, new Date(x.fecha)); x.flot = cc && cc.flotante; });
      lista = lista.filter(function (x) { return x.fin >= ultC; });
    }
    var sum = { e: { CRC: 0, USD: 0 }, s: { CRC: 0, USD: 0 } };
    lista.forEach(function (x) { if (x.grupo !== 'sobre') sum[x.monto >= 0 ? 'e' : 's'][x.moneda] += Math.abs(x.monto); });
    var h = cabSimple('Movimientos', esc(c.nombre));
    var hoyV = tj ? C.deudaTarjeta(D, c) : C.saldoCuenta(D, c, o), mon = c.moneda === 'USD' && !tj ? 'USD' : 'CRC';
    var col = function (t, v, cls) { return '<div><span>' + t + '</span><b class="' + (cls || '') + '">' + v + '</b></div>'; };
    h += '<div class="resumen-mov">' + (tj ? col('Compras', dosMon(sum.s)) + col('Pagos', dosMon(sum.e), 'verde-pos') + col('Deuda hoy', dosMon(hoyV))
      : col('Entró', dosMon(sum.e, mon), 'verde-pos') + col('Salió', dosMon(sum.s, mon), 'rojo') + (function () { var dp = disponibleDe(c, hoyV); return dp ? col('Disponible', din(dp.disponible, 'CRC') + '<small>total ' + txt(dp.total, 'CRC') + '</small>', dp.disponible < -0.005 ? 'rojo' : '') : col(hoyV.vivo ? 'Saldo hoy' : 'Saldo', hoyV.vivo ? dosMon(hoyV, mon) : '—'); })()) + '</div>';
    // v2.9.0: sin "Desde el saldo" en el menú (solo lo usa "Cuadrar → Buscar qué falta", y ahí se muestra como aviso)
    var chips = (tj && c.diaCorte ? [['corte', 'Por corte']] : [])
      .concat([['mes', 'Este mes'], ['pasado', 'Mes pasado'], ['todo', 'Todo'], ['rango', CM.f === 'rango' && CM.desde ? '📅 ' + textoRango(CM.desde, CM.hasta) : '📅 Rango…']]);
    if (CM.f === 'saldo' && r[0]) h += '<div class="suave chico" style="margin:0 2px 8px">Mostrando desde la fecha del saldo (' + textoRango(r[0]) + ') · <button class="enlace" onclick="App.cmFiltro(\'mes\')">ver este mes</button></div>';
    h += '<div class="chips desliza">' + chips.map(function (x) { return '<button class="chip' + (CM.f === x[0] ? ' on' : '') + '" onclick="App.cmFiltro(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
    if (!lista.length) h += '<div class="caja vacio">No hay movimientos en ese período.</div>';
    else if (porCorte) {
      var cortes = [], porC = {};
      lista.forEach(function (x) { var k = x.fin.getTime(); if (!porC[k]) { porC[k] = { fin: x.fin, l: [], t: { CRC: 0, USD: 0 } }; cortes.push(k); } porC[k].l.push(x); porC[k].t[x.moneda] += x.monto; });
      cortes.sort(function (a, b) { return b - a; });
      h += cortes.map(function (k) {
        var g = porC[k], t = [Math.abs(g.t.CRC) > 0.004 ? (g.t.CRC > 0 ? '+' : '−') + txt(Math.abs(g.t.CRC), 'CRC') : '', Math.abs(g.t.USD) > 0.004 ? (g.t.USD > 0 ? '+' : '−') + txt(Math.abs(g.t.USD), 'USD') : ''].filter(String).join(' · ');
        return '<div class="dia"><span>CORTE ' + esc(rangoCorteTxt(g.fin, c.diaCorte).toUpperCase()) + (g.fin > hoy ? ' · CORRE' : '') + '</span><span class="m">' + (oculto() ? '' : t) + '</span></div>' +
          '<div class="caja sinpad">' + g.l.map(function (x) { return filaBanco(x, tj); }).join('') + '</div>';
      }).join('');
    } else {
      var meses = [], por = {};
      lista.forEach(function (x) { var d = new Date(x.fecha), k = d.getFullYear() + '-' + d.getMonth(); if (!por[k]) { por[k] = { d: d, l: [], t: { CRC: 0, USD: 0 } }; meses.push(k); } por[k].l.push(x); por[k].t[x.moneda] += x.monto; });
      h += meses.map(function (k) {
        var g = por[k], t = [Math.abs(g.t.CRC) > 0.004 ? (g.t.CRC > 0 ? '+' : '−') + txt(Math.abs(g.t.CRC), 'CRC') : '', Math.abs(g.t.USD) > 0.004 ? (g.t.USD > 0 ? '+' : '−') + txt(Math.abs(g.t.USD), 'USD') : ''].filter(String).join(' · ');
        return '<div class="dia"><span>' + MESES[g.d.getMonth()].toUpperCase() + (g.d.getFullYear() !== hoy.getFullYear() ? ' ' + g.d.getFullYear() : '') + '</span><span class="m">' + (oculto() ? '' : t) + '</span></div>' +
          '<div class="caja sinpad">' + g.l.map(function (x) { return filaBanco(x, tj); }).join('') + '</div>';
      }).join('');
    }
    h += '<div class="suave chico" style="text-align:center">' + lista.length + ' movimiento' + (lista.length === 1 ? '' : 's') + ' · solo ' + (tj ? 'esta tarjeta' : 'esta cuenta') + ' · tocá uno para abrirlo</div>';
    $('p-ctamov').innerHTML = h;
  }
  function filaBanco(x, tj) {
    var m = x.mov, entra = x.monto >= 0, d = new Date(x.fecha);
    var nombre = x.texto || (m ? (m.tipo === 'Pago de tarjeta' && !tj ? 'Pago de ' + etiquetaCuenta(m.cuenta) : nombreBonito(m.comercio) || m.tipo) : 'Cuota del préstamo');
    var det = d.getDate() + ' ' + MESES_C[d.getMonth()] + (m && hora(m.fecha) ? ' · ' + hora(m.fecha) : '');
    if (m && !tj && (m.tipo === 'Inversión' || m.tipo === 'Retiro de fondo' || m.tipo === 'Transferencia')) det += ' · ' + esc(m.tipo === 'Transferencia' ? 'entre tus cuentas' : m.tipo);
    else if (m && m.tipo === 'Gasto' && m.categoria) det += ' · ' + esc(m.categoria);
    var et = m && (m.tipo === 'Gasto' || C.esSacarMeter(m)) ? etiquetaSobre(m) : '';
    if (x.grupo === 'sobre') det += ' · ' + (m.tipo === C.TIPO_SACAR ? 'del sobre al disponible' : 'del disponible al sobre');
    return '<button class="item fb" onclick="' + (m ? 'App.formMovimiento(' + m.fila + ')' : 'App.ir(\'prestamo\')') + '"><span class="punto ' + (entra ? 'v' : 'r') + '"></span>' +
      '<span class="cuerpo"><span class="nombre" style="display:block">' + esc(nombre) + '</span><span class="det" style="display:block">' + (x.flot ? TAG_FLOT + ' ' : '') + det + (et ? ' ' + et : '') + '</span></span>' +
      '<span class="monto"><b class="' + (entra ? 'verde-pos' : '') + '">' + (entra ? '+' : '−') + din(Math.abs(x.monto), x.moneda) + '</b></span></button>';
  }

  // ---- calendario de rango (Movimientos y cuentas)
  var RG = null;
  function formRango(destino) {
    var a = destino === 'cta' ? CM.desde : filtro.desde, b = destino === 'cta' ? CM.hasta : filtro.hasta;
    RG = { dest: destino, a: a, b: b ? new Date(b.getTime() - 86400000) : null, ver: new Date((a || hoy).getFullYear(), (a || hoy).getMonth(), 1) };
    pintarRango();
  }
  function pintarRango() {
    var v = RG.ver, y = v.getFullYear(), mo = v.getMonth(), dias = new Date(y, mo + 1, 0).getDate(), off = (new Date(y, mo, 1).getDay() + 6) % 7;
    var cel = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (x) { return '<span class="cal-h">' + x + '</span>'; }).join('');
    for (var i = 0; i < off; i++) cel += '<span></span>';
    var hoy0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    for (var dd = 1; dd <= dias; dd++) {
      var f = new Date(y, mo, dd), t = f.getTime();
      var cls = (RG.a && t === RG.a.getTime()) || (RG.b && t === RG.b.getTime()) ? ' on' : RG.a && RG.b && t > RG.a.getTime() && t < RG.b.getTime() ? ' entre' : '';
      cel += '<button class="cal-d' + cls + (t === hoy0.getTime() ? ' hoy' : '') + '" onclick="App.rgDia(' + y + ',' + mo + ',' + dd + ')">' + dd + '</button>';
    }
    var tx = RG.a ? textoRango(RG.a, RG.b ? new Date(RG.b.getTime() + 86400000) : null) + (RG.b ? '' : ' · tocá el último día') : 'Tocá el primer día';
    abrir('<h2>📅 Rango de fechas</h2><div class="cal-nav"><button class="btn-icono" aria-label="Mes anterior" onclick="App.rgMes(-1)">' + ico('atras') + '</button><b>' + nombreMes(v) + '</b>' +
      '<button class="btn-icono" aria-label="Mes siguiente" onclick="App.rgMes(1)">' + ico('adelante') + '</button></div><div class="cal">' + cel + '</div>' +
      '<div class="fila" style="margin-top:10px"><span class="fuerte">' + tx + '</span></div>' +
      '<div class="acciones"><button class="btn" onclick="App.rgAplicar()"' + (RG.a ? '' : ' disabled') + '>Aplicar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function rgMes(d) { RG.ver = new Date(RG.ver.getFullYear(), RG.ver.getMonth() + d, 1); pintarRango(); }
  function rgDia(y, mo, d) {
    var f = new Date(y, mo, d);
    if (!RG.a || RG.b) { RG.a = f; RG.b = null; }
    else if (f < RG.a) { RG.b = RG.a; RG.a = f; }
    else RG.b = f;
    pintarRango();
  }
  function rgAplicar() {
    if (!RG || !RG.a) return;
    var b = RG.b || RG.a, hasta = new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1);
    if (RG.dest === 'cta') { CM.f = 'rango'; CM.desde = RG.a; CM.hasta = hasta; }
    else { filtro.per = 'rango'; filtro.desde = RG.a; filtro.hasta = hasta; }
    cerrar(); pintar();
  }
  function movPer(p) { if (p === 'rango') return formRango('mov'); filtro.per = p; filtro.desde = filtro.hasta = null; pintar(); }

  // ---- pantalla de cada sobre
  var SOB = { nombre: '', f: 'mes', vista: [] };
  function verSobre(i) { var s = SB().lista[i]; if (!s) return; SOB = { nombre: s.nombre, f: 'mes', vista: [] }; ir('sobre'); }
  function sobreFiltro(f) { SOB.f = f; pintar(); }
  function descSobre(e) {
    var m = e.movimiento ? movPorFila(e.movimiento) : null, mt;
    if (e.tipo === 'Mover') { mt = /^De (.+) a (.+)$/.exec(e.nota || ''); return mt ? (e.monto >= 0 ? 'Movido desde ' + nomSobre(mt[1]) : 'Movido a ' + nomSobre(mt[2])) : (e.nota || 'Movido entre sobres'); }
    if (e.tipo === 'Limpiar') return e.monto >= 0 ? 'Limpieza: llegó lo que sobró' : 'Limpieza: lo que sobró se fue';
    if (e.tipo === 'Préstamo') return 'Cuota del préstamo';
    if (e.tipo === 'Cargar' || e.tipo === 'Descargar') return e.nota || (e.monto >= 0 ? 'Desde lo libre de la cuenta' : 'A lo libre de la cuenta');
    if (e.tipo === 'Sacar' || e.tipo === 'Meter') return (e.nota || (e.tipo === 'Sacar' ? 'Sacado al disponible' : 'Metido desde el disponible')).replace(/^(Sacado del sobre|Metido al sobre) [^·]+· ?/, function (x, y) { return y === 'Sacado del sobre' ? 'Sacado · ' : 'Metido · '; });
    if (m) {
      if (m.tipo === 'Ingreso') return (e.tipo === 'Reparto' ? (C.esSalario(m) ? 'Reparto del salario' : 'Reparto · ' + (nombreBonito(m.comercio) || 'ingreso')) : (nombreBonito(m.comercio) || 'Ingreso'));
      if (m.tipo === 'Pago de tarjeta') return 'Pago de ' + etiquetaCuenta(m.cuenta);
      if (m.tipo === 'Inversión') return 'Aporte a fondos';
      if (m.tipo === 'Retiro de fondo') return 'Retiro de fondo';
      return 'Compra · ' + (nombreBonito(m.comercio) || m.categoria || 'gasto');
    }
    return e.nota || e.tipo || 'Movimiento';
  }
  function pSobre() {
    var hs = C.historialSobre(D, SOB.nombre), s = hs.sobre;
    if (!s || sinServidorSobres()) { $('p-sobre').innerHTML = cabSimple('Sobre', 'Sobres') + '<div class="caja vacio">Ese sobre ya no existe.</div>'; return; }
    var mon = s.moneda === 'USD' ? 'USD' : 'CRC', neg = hs.saldo < -0.005;
    var h = cabSimple(esc(nomSobre(s.nombre)), 'Sobres');
    var meta = s.meta || 0, pm = meta ? hs.saldo / meta : null;
    h += '<div class="sb-card"><div class="sb-top"><span class="sb-ic">' + iconoSobre(s.nombre) + '</span><div class="sb-tt"><b>' + esc(nomSobre(s.nombre)) + '</b><span>' + esc(s.tipo || 'Variable') +
      (meta ? ' · meta ' + din(meta, mon) : '') + (s.asignado ? ' · ' + din(s.asignado, mon) + '/mes' : '') + '</span></div></div>' +
      '<div class="sb-et">Saldo del sobre</div><div class="cifra-g' + (neg ? ' rojo' : '') + '">' + din(hs.saldo, mon) + '</div>' +
      (meta ? barra(pm) + '<div class="sb-et">' + Math.max(0, Math.round(pm * 100)) + '% de la meta' + (pm < 1 ? ' · faltan ' + din(meta - hs.saldo, mon) : ' · ¡lograda!') + '</div>' : '') +
      iconos([['📥', 'Meter', 'App.formSacarMeter(1)', true], ['📤', 'Sacar', 'App.formSacarMeter(-1)'], ['⚖', 'Igualar al BCR', 'App.formIgualar()'], ['✏️', 'Editar', 'App.editarSobre()']]) + '</div>';
    // período
    var r = SOB.f === 'mes' ? C.rangoPeriodo('mes', hoy) : SOB.f === 'pasado' ? C.rangoPeriodo('pasado', hoy) : [null, null];
    var en = hs.lista.filter(function (e) { var f = new Date(e.fecha); return (!r[0] || f >= r[0]) && (!r[1] || f < r[1]) && (SOB.f !== 'cargas' || e.monto >= 0) && (SOB.f !== 'descargas' || e.monto < 0); });
    var venia = hs.inicial; if (r[0]) hs.lista.forEach(function (e) { if (new Date(e.fecha) < r[0]) venia = e.despues; });
    var entro = 0, salio = 0; en.forEach(function (e) { if (e.monto >= 0) entro += e.monto; else salio -= e.monto; });
    var serie = C.saldosMensualesSobre(hs, hoy, 8), mx = Math.max.apply(null, serie.map(function (x) { return Math.abs(x.saldo || 0); }).concat([1]));
    h += '<div class="caja" style="gap:10px"><div class="tres-c"><div><span>' + (r[0] ? 'Venía (' + r[0].getDate() + ' ' + MESES_C[r[0].getMonth()] + ')' : 'Inicial') + '</span><b>' + din(venia, mon) + '</b></div>' +
      '<div><span>Entró</span><b class="verde-pos">+' + din(entro, mon) + '</b></div><div><span>Salió</span><b class="rojo">−' + din(salio, mon) + '</b></div></div>' +
      '<div class="mini-graf" aria-label="Saldo al final de cada mes">' + serie.map(function (x, i) {
        if (x.saldo === null) return '<i class="nada" title="' + esc(nombreMes(x.mes)) + ': todavía no usabas sobres"></i>';
        return '<i class="' + (i === serie.length - 1 ? 'ult' : '') + (x.saldo < 0 ? ' neg' : '') + '" style="height:' + Math.max(4, Math.abs(x.saldo) / mx * 100).toFixed(0) + '%" title="' + esc(nombreMes(x.mes)) + ': ' + esc(txt(x.saldo, mon)) + '"></i>';
      }).join('') + '</div><div class="fila suave" style="font-size:11.5px"><span>' + MESES_C[serie[0].mes.getMonth()] + '</span><span>saldo al final de cada mes</span><span>' + MESES_C[serie[serie.length - 1].mes.getMonth()] + '</span></div></div>';
    h += '<div class="chips desliza" id="sb-filtros">' + [['mes', 'Este mes'], ['pasado', 'Mes pasado'], ['todo', 'Todo'], ['cargas', 'Cargas'], ['descargas', 'Descargas']].map(function (x) {
      return '<button class="chip' + (SOB.f === x[0] ? ' on' : '') + '" onclick="App.sobreFiltro(\'' + x[0] + '\')">' + x[1] + '</button>';
    }).join('') + '</div>';
    SOB.vista = en.slice().reverse().slice(0, 200);
    if (!SOB.vista.length) h += '<div class="caja vacio">Sin movimientos en este período.</div>';
    else {
      var meses = [], por = {};
      SOB.vista.forEach(function (e, i) { var d = new Date(e.fecha), k = d.getFullYear() + '-' + d.getMonth(); if (!por[k]) { por[k] = { d: d, l: [], t: 0 }; meses.push(k); } por[k].l.push([e, i]); por[k].t += e.monto; });
      h += meses.map(function (k) {
        var g = por[k];
        return '<div class="dia"><span>' + MESES[g.d.getMonth()].toUpperCase() + (g.d.getFullYear() !== hoy.getFullYear() ? ' ' + g.d.getFullYear() : '') + '</span><span class="m">' + (oculto() ? '' : (g.t >= 0 ? '+' : '−') + txt(Math.abs(g.t), mon)) + '</span></div>' +
          '<div class="caja sinpad">' + g.l.map(function (p) {
            var e = p[0], carga = e.monto >= 0, d = new Date(e.fecha);
            return '<button class="item fb" onclick="App.verSobreMov(' + p[1] + ')"><span class="punto ' + (carga ? 'v' : 'r') + '"></span><span class="cuerpo"><span class="sbm-t ' + (carga ? 'verde-pos' : 'rojo') + '">' + (carga ? 'Carga' : 'Descarga') + '</span>' +
              '<span class="nombre" style="display:block">' + esc(descSobre(e)) + '</span><span class="det" style="display:block">Saldo final ' + din(e.despues, mon) + '</span></span>' +
              '<span class="monto"><b class="' + (carga ? 'verde-pos' : 'rojo') + '" style="display:block">' + (carga ? '+' : '−') + din(Math.abs(e.monto), mon) + '</b><span class="origen">' + d.getDate() + ' ' + MESES_C[d.getMonth()] + (hora(e.fecha) ? ' · ' + hora(e.fecha) : '') + '</span></span></button>';
          }).join('') + '</div>';
      }).join('');
    }
    $('p-sobre').innerHTML = h;
  }
  // ---- v2.10.0 · Igualar los sobres al saldo del BCR
  var IG = null;
  function saldoHoySobre(n) { return C.historialSobre(D, n).saldo; }
  function dispFijo() { var pri = cuentaPrincipal(); return !!(pri && (ORIG().dispAnotado || {})[pri]); }
  function formIgualar(nombre) {
    nombre = nombre || SOB.nombre;
    var s = sobreInfo(nombre); if (!s) return;
    var mon = s.moneda === 'USD' ? 'USD' : 'CRC';
    IG = { nombre: nombre, app: Math.round(saldoHoySobre(nombre) * 100) / 100, modo: 'si', mon: mon };
    abrir('<div class="suave chico">' + esc(nomSobre(nombre)) + '</div><h2>⚖ Igualar al BCR</h2>' +
      '<div class="caja" style="gap:6px"><div class="fila"><span class="suave">En la app</span><b>' + din(IG.app, mon) + '</b></div>' +
      '<label class="campo compacto"><span>Lo que dice el BCR</span><input id="ig-bcr" class="monto" data-dinero inputmode="decimal" oninput="App.igCalc()"></label>' +
      '<div class="fila" style="border-top:1px solid var(--linea);padding-top:8px"><b>Diferencia</b><b id="ig-dif">—</b></div></div>' +
      '<div class="caja" style="gap:8px"><div class="suave chico">¿Por qué no coincide?</div><div class="ajena-op" id="ig-ops"></div></div>' +
      '<div class="acciones"><button class="btn" id="ig-ok" onclick="App.guardarIgualar()" disabled>Igualar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    igCalc();
    setTimeout(function () { var e = $('ig-bcr'); if (e) e.focus(); }, 150);
  }
  function igCalc() {
    if (!IG) return;
    var v = C.leerNumero(val('ig-bcr')), dif = v === null ? null : Math.round((v - IG.app) * 100) / 100;
    IG.dif = dif;
    var e = $('ig-dif'); if (e) { e.textContent = dif === null ? '—' : Math.abs(dif) < 0.005 ? '✓ igual' : (dif > 0 ? '+' : '−') + txt(Math.abs(dif), IG.mon); e.className = dif === null ? '' : Math.abs(dif) < 0.005 ? 'verde-pos' : dif > 0 ? 'verde-pos' : 'rojo'; }
    var d = dif || 0, fijo = dispFijo();
    var ops = $('ig-ops');
    if (ops) ops.innerHTML = chipRev('✓ Corregir el sobre' + (fijo ? ' (el disponible no cambia)' : '') + '<br><span class="chico" style="font-weight:400;opacity:.8">Para cuando faltó anotar algo o el saldo inicial estaba mal</span>', 'App.igModo(\'si\')', IG.modo === 'si') +
      chipRev((d >= 0 ? '📥 Lo metí desde el disponible' : '📤 Lo saqué al disponible') + '<br><span class="chico" style="font-weight:400;opacity:.8">El disponible ' + (d >= 0 ? 'baja' : 'sube') + ' ' + txt(Math.abs(d), IG.mon) + '</span>', 'App.igModo(\'disp\')', IG.modo === 'disp');
    var ok = $('ig-ok'); if (ok) ok.disabled = !(dif !== null && Math.abs(dif) >= 0.005);
  }
  function igModo(m) { IG.modo = m; igCalc(); }
  /** Aplica la diferencia a un sobre: corrigiendo su saldo inicial o con una fila Meter/Sacar */
  function aplicarIgualar(nombre, dif, modo, listo2) {
    var s = sobreInfo(nombre); if (!s || Math.abs(dif) < 0.005) return listo2 && listo2();
    if (modo === 'disp') {
      filaSobre(dif > 0 ? C.TIPO_METER : C.TIPO_SACAR, nombre, Math.abs(dif), (dif > 0 ? 'Metido al sobre ' : 'Sacado del sobre ') + nomSobre(nombre) + ' · igualar al BCR', null, null, '', s.moneda === 'USD' ? 'USD' : 'CRC');
      return listo2 && listo2();
    }
    var nuevo = Math.round(((s.saldoInicial || 0) + dif) * 100) / 100;
    srv('guardarSobre', [{ fila: s.fila, asignado: s.asignado || 0, saldoInicial: nuevo, meta: s.meta || '', tipo: s.tipo || 'Variable' }], function () { if (listo2) listo2(); });
  }
  function guardarIgualar() {
    if (!IG || IG.dif === null || Math.abs(IG.dif) < 0.005) return;
    var b = $('ig-ok'); if (b) b.disabled = true;
    var n = IG.nombre, d = IG.dif;
    aplicarIgualar(n, d, IG.modo, function () { listo('⚖ ' + nomSobre(n) + ' igualado al BCR (' + (d > 0 ? '+' : '−') + txt(Math.abs(d), IG.mon) + ')'); });
  }
  function formIgualarTodos() {
    var lista = SB().lista.map(function (s) { return Object.assign({}, s, { saldo: saldoHoySobre(s.nombre) }); });
    IG = { todos: true, modo: 'si', lista: lista };
    var cpri = cuentaPorNombre(cuentaPrincipal()), dp = cpri ? disponibleDe(cpri) : null;
    abrir('<h2>⚖ Igualar todos al BCR</h2><div class="suave">Abrí la app del BCR y copiá el saldo de cada sobre. Dejá en blanco los que ya están iguales.</div>' +
      '<div class="caja sinpad" style="margin-top:10px"><div class="ig-fila suave chico" style="padding-top:10px"><span>Sobre</span><span>BCR</span><span style="text-align:right">Dif.</span></div>' +
      lista.map(function (s, i) {
        var mon = s.moneda === 'USD' ? 'USD' : 'CRC';
        return '<div class="ig-fila"><span><b>' + esc(nomSobre(s.nombre)) + '</b><span class="suave chico" style="display:block">app ' + txt(s.saldo, mon) + '</span></span>' +
          '<input class="monto pl-in" id="igt-' + i + '" data-dinero inputmode="decimal" placeholder="' + esc(numTexto(Math.round(s.saldo * 100) / 100)) + '" oninput="App.igTodosCalc()"><b class="chico" id="igd-' + i + '" style="text-align:right">—</b></div>';
      }).join('') + '</div>' +
      (dp ? '<div class="caja"><div class="ig-fila" style="padding:0;border:0"><span><b>Disponible</b><span class="suave chico" style="display:block">app ' + txt(dp.disponible, 'CRC') + '</span></span><input class="monto pl-in" id="igt-disp" data-dinero inputmode="decimal" oninput="App.igTodosCalc()"><b class="chico" id="igd-disp" style="text-align:right">—</b></div>' +
        '<div class="suave chico" id="ig-disp-nota"></div></div>' : '') +
      '<div class="caja" style="gap:6px"><div class="suave chico">Las diferencias de los sobres:</div><div class="chips">' + chipRev('✓ Corregir los sobres', 'App.igTodosModo(\'si\')', true) + chipRev('🪙 Meter/sacar del disponible', 'App.igTodosModo(\'disp\')') + '</div></div>' +
      '<div class="acciones"><button class="btn" id="igt-ok" onclick="App.guardarIgualarTodos()" disabled>Igualar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function igTodosModo(m) { IG.modo = m; document.querySelectorAll('#panel .chips .chip').forEach(function (c) { c.classList.toggle('on', /Corregir/.test(c.textContent) === (m === 'si')); }); }
  function igTodosCalc() {
    var lista = IG.lista, n = 0;
    lista.forEach(function (s, i) {
      var v = C.leerNumero(val('igt-' + i)), e = $('igd-' + i), mon = s.moneda === 'USD' ? 'USD' : 'CRC';
      if (v === null) { e.textContent = '—'; e.className = 'chico'; return; }
      var d = Math.round((v - s.saldo) * 100) / 100;
      if (Math.abs(d) < 0.005) { e.textContent = '✓'; e.className = 'chico verde-pos'; return; }
      n++; e.textContent = (d > 0 ? '+' : '−') + txt(Math.abs(d), mon); e.className = 'chico ' + (d > 0 ? 'verde-pos' : 'rojo');
    });
    var cpri = cuentaPorNombre(cuentaPrincipal()), dp = cpri ? disponibleDe(cpri) : null;
    if (dp && $('igt-disp')) {
      var v2 = C.leerNumero(val('igt-disp')), e2 = $('igd-disp'), nt = $('ig-disp-nota');
      if (v2 === null) { e2.textContent = '—'; nt.textContent = ''; }
      else { var d2 = Math.round((v2 - dp.disponible) * 100) / 100; e2.textContent = Math.abs(d2) < 0.005 ? '✓ igual' : (d2 > 0 ? '+' : '−') + txt(Math.abs(d2), 'CRC'); e2.className = 'chico ' + (Math.abs(d2) < 0.005 ? 'verde-pos' : 'rojo'); nt.textContent = Math.abs(d2) < 0.005 ? '' : 'Después de igualar los sobres, si el disponible sigue distinto usá Cuadrar en la cuenta.'; }
    }
    var ok = $('igt-ok'); if (ok) { ok.disabled = !n; ok.textContent = n ? 'Igualar ' + n + ' sobre' + (n === 1 ? '' : 's') : 'Igualar'; }
  }
  function guardarIgualarTodos() {
    var lista = IG.lista, cambios = [];
    lista.forEach(function (s, i) { var v = C.leerNumero(val('igt-' + i)); if (v !== null && Math.abs(v - s.saldo) >= 0.005) cambios.push([s.nombre, Math.round((v - s.saldo) * 100) / 100]); });
    if (!cambios.length) return;
    var b = $('igt-ok'); if (b) b.disabled = true;
    var modo = IG.modo, k = 0;
    (function sig() {
      if (k >= cambios.length) return listo('⚖ ' + cambios.length + ' sobre' + (cambios.length === 1 ? '' : 's') + ' igualado' + (cambios.length === 1 ? '' : 's') + ' al BCR');
      var c = cambios[k++]; aplicarIgualar(c[0], c[1], modo, sig);
    })();
  }
  function irListaSobre() { if (SOB.f !== 'todo') { SOB.f = 'todo'; pintar(); } var e = $('sb-filtros'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function editarSobre() { var i = -1; SB().lista.forEach(function (s, k) { if (s.nombre === SOB.nombre) i = k; }); if (i >= 0) formSobre(i, true); }
  function verSobreMov(k) {
    var e = SOB.vista[k]; if (!e) return;
    var mon = (sobreInfo(SOB.nombre) || {}).moneda === 'USD' ? 'USD' : 'CRC', carga = e.monto >= 0, m = e.movimiento ? movPorFila(e.movimiento) : null;
    var otros = e.grupo ? (D.sobresMov || []).filter(function (x) { return x.grupo === e.grupo && x.sobre && x.sobre !== SOB.nombre; }).length : 0;
    var d = new Date(e.fecha);
    var linea = function (a, b) { return '<div class="fila"><span class="suave">' + a + '</span><b style="text-align:right">' + b + '</b></div>'; };
    abrir('<div class="sbm-t ' + (carga ? 'verde-pos' : 'rojo') + '" style="font-size:12px;letter-spacing:.6px">' + (carga ? 'CARGA' : 'DESCARGA') + '</div><h2>' + esc(descSobre(e)) + '</h2>' +
      '<div class="cifra-g ' + (carga ? 'verde-pos' : 'rojo') + '">' + (carga ? '+' : '−') + din(Math.abs(e.monto), mon) + '</div>' +
      '<div class="caja" style="gap:8px;margin-top:10px;background:var(--fondo)">' + linea('Fecha', fechaCorta(e.fecha) + (hora(e.fecha) ? ' · ' + hora(e.fecha) : '')) +
      linea('Sobre', iconoSobre(SOB.nombre) + ' ' + esc(nomSobre(SOB.nombre))) + linea('Saldo antes', din(e.antes, mon)) + linea('Saldo después', din(e.despues, mon)) +
      (m ? linea('Movimiento', esc(nombreBonito(m.comercio) || m.tipo) + (m.cuenta ? ' · ' + esc(etiquetaCuenta(m.cuenta)) : '') + ' · ' + din(m.monto, m.moneda)) : '') +
      (otros ? linea('Junto con', otros + ' sobre' + (otros === 1 ? '' : 's') + ' más (mismo ' + (e.tipo === 'Mover' ? 'movimiento' : 'reparto') + ')') : '') +
      (e.nota && !m ? linea('Nota', esc(e.nota)) : '') + '</div>' +
      '<div class="acciones">' + (m ? '<button class="btn sec" onclick="App.cerrar();App.formMovimiento(' + m.fila + ')">Ver el movimiento</button>' : '') +
      (e.grupo ? '<button class="btn sec peligro" id="sbm-desh" onclick="App.deshacerSobreMov(' + k + ')">Deshacer ' + (otros && e.tipo !== 'Mover' ? 'este reparto' : 'esto') + '</button>' : '') +
      '<button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>' +
      (e.grupo ? '' : '<div class="suave chico" style="margin-top:8px">Esto sale solo (préstamo o regla del correo); para cambiarlo, abrí el movimiento.</div>'));
  }
  function deshacerSobreMov(k) {
    var e = SOB.vista[k], b = $('sbm-desh'); if (!e || !e.grupo) return;
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Tocá otra vez'; return; }
    encolar('eliminarGrupoSobres', [e.grupo], 'Deshacer en ' + nomSobre(SOB.nombre) + ': ' + descSobre(e));
    hecho('Deshecho.' + (e.movimiento ? ' Ese movimiento quedó por asignar.' : ''));
  }
  // Cargar (dir 1) / Descargar (dir -1)
  var CG = null;
  function formCargarSobre(dir, op) {
    var s = sobreInfo(SOB.nombre); if (!s) return;
    var montoPrev = $('cg-monto') && CG ? val('cg-monto') : '';
    CG = { dir: dir, op: op || (CG && CG.dir === dir ? CG.op : 'sobre') };
    var mon = s.moneda === 'USD' ? 'USD' : 'CRC', sb = SB();
    var pend = sb.pendientes.filter(function (p) { return (p.mov.moneda === 'USD' ? 'USD' : 'CRC') === mon && (dir > 0 ? p.sentido === 'entra' : p.sentido === 'sale' && p.mov.tipo !== 'Pago de tarjeta'); });
    var o = ORIG(), cp = cuentaPorNombre(o.principal), libre = null;
    if (cp && mon === 'CRC') { var sc = C.saldoCuenta(D, cp, o); if (sc.vivo) { var sbH = C.saldosSobres(D, hoy, hoy); libre = sc.CRC - sbH.total.CRC - (sbH.reservadoTotal || 0); } }
    var otrosS = sb.lista.filter(function (x) { return x.nombre !== s.nombre && x.moneda === s.moneda; });
    var op1 = function (k, tit, det, extra, deshab) {
      return '<div class="op-g' + (CG.op === k ? ' on' : '') + (deshab ? ' apagado' : '') + '" role="button" tabindex="0" onclick="' + (deshab ? '' : 'App.formCargarSobre(' + dir + ',\'' + k + '\')') + '"><b>' + tit + '</b><span>' + det + '</span>' + (CG.op === k && extra ? '<div class="op-x" onclick="event.stopPropagation()">' + extra + '</div>' : '') + '</div>';
    };
    var selS = '<select id="cg-sobre">' + otrosS.map(function (x) { return '<option value="' + esc(x.nombre) + '">' + esc(nomSobre(x.nombre)) + ' · ' + txt(x.saldo, x.moneda) + '</option>'; }).join('') + '</select>';
    var selM = '<select id="cg-mov" onchange="App.cgMov()">' + pend.map(function (p) { return '<option value="' + p.mov.fila + '">' + esc((nombreBonito(p.mov.comercio) || p.mov.tipo) + ' · ' + fechaCorta(p.mov.fecha).replace(/ \d{4}$/, '') + ' · falta ' + txt(p.falta, mon)) + '</option>'; }).join('') + '</select>';
    var h = '<h2>' + (dir > 0 ? '📥 Cargar' : '📤 Descargar') + ' «' + esc(nomSobre(s.nombre)) + '»</h2><div class="suave">' + (dir > 0 ? '¿De dónde viene la plata?' : '¿A dónde va la plata?') + '</div>' +
      op1('sobre', dir > 0 ? '⇄ Desde otro sobre' : '⇄ A otro sobre', dir > 0 ? 'Mover de un sobre a este' : 'Mover de este sobre a otro', selS, !otrosS.length) +
      (dir > 0 ? op1('mov', '💰 De un ingreso por asignar', pend.length ? pend.length + ' por asignar · SINPE recibido, salario…' : 'No hay ingresos por asignar', selM, !pend.length)
        : op1('mov', '🧾 A un gasto sin sobre', pend.length ? pend.length + ' gasto' + (pend.length === 1 ? '' : 's') + ' sin sobre' : 'No hay gastos sin sobre', selM, !pend.length)) +
      op1('libre', dir > 0 ? '🪙 De lo libre en la cuenta' : '🪙 A lo libre en la cuenta', dir > 0 ? 'Plata de la cuenta que no está en ningún sobre' + (libre !== null ? ' (' + txt(libre, 'CRC') + ')' : '') : 'Sale del sobre y queda libre en la cuenta', '') +
      '<label class="campo"><span>Monto</span><input id="cg-monto" class="monto" data-dinero inputmode="decimal" placeholder="0" value="' + esc(montoPrev) + '" oninput="App.cgBoton()"></label>' +
      '<div class="acciones"><button class="btn" id="cg-ok" onclick="App.guardarCargar()">' + (dir > 0 ? 'Cargar' : 'Descargar') + '</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>';
    abrir(h);
    if (CG.op === 'mov' && !montoPrev) cgMov(); else cgBoton();
  }
  function cgPend() { var f = Number(val('cg-mov')); return SB().pendientes.filter(function (p) { return p.mov.fila === f; })[0]; }
  function cgMov() { var p = cgPend(); if (p && $('cg-monto')) { $('cg-monto').value = String(Math.round(p.falta * 100) / 100).replace('.', ','); } cgBoton(); }
  function cgBoton() { var b = $('cg-ok'), v = C.leerNumero(val('cg-monto')); if (b && CG) b.textContent = (CG.dir > 0 ? 'Cargar ' : 'Descargar ') + (v ? txt(v, (sobreInfo(SOB.nombre) || {}).moneda || 'CRC') : ''); }
  function guardarCargar() {
    var s = sobreInfo(SOB.nombre), dir = CG.dir, monto = C.leerNumero(val('cg-monto'));
    if (!monto || monto <= 0) return toast('Escribí el monto.');
    var g = grupoNuevo(), f = new Date().toISOString(), yo = s.nombre, lista, desc, mon = s.moneda;
    if (CG.op === 'sobre') {
      var otro = val('cg-sobre'); if (!otro || otro === yo) return toast('Elegí otro sobre.');
      var de = dir > 0 ? otro : yo, a = dir > 0 ? yo : otro, nota = 'De ' + de + ' a ' + a;
      lista = [{ fecha: f, sobre: de, monto: -monto, tipo: 'Mover', grupo: g, nota: nota }, { fecha: f, sobre: a, monto: monto, tipo: 'Mover', grupo: g, nota: nota }];
      desc = 'Mover ' + de + ' → ' + a + ' · ' + txt(monto, mon);
    } else if (CG.op === 'mov') {
      var p = cgPend(); if (!p) return toast('Elegí el movimiento.');
      if (monto > p.falta + 0.005) return toast('A ese movimiento solo le faltan ' + txt(p.falta, mon) + '.');
      lista = [{ fecha: fechaSobre(p.mov), sobre: yo, monto: dir * monto, tipo: dir > 0 ? 'Ingreso' : p.tarjeta ? 'Compra con tarjeta' : 'Gasto', movimiento: p.mov.fila, grupo: g, nota: p.mov.comercio || '' }];
      desc = 'Asignar ' + (p.mov.comercio || p.mov.tipo) + ' → ' + yo + ' · ' + txt(monto, mon);
    } else {
      lista = [{ fecha: f, sobre: yo, monto: dir * monto, tipo: dir > 0 ? 'Cargar' : 'Descargar', grupo: g, nota: dir > 0 ? 'Desde lo libre de la cuenta' : 'A lo libre de la cuenta' }];
      desc = (dir > 0 ? 'Cargar ' : 'Descargar ') + yo + ' · ' + txt(monto, mon);
    }
    encolar('guardarSobresMov', [lista], desc);
    hecho('✅ ' + (dir > 0 ? 'Cargado ' : 'Descargado ') + txt(monto, mon) + (dir > 0 ? ' a ' : ' de ') + nomSobre(yo));
  }

  // ---- v2.5.7: ¿de dónde vino esta plata? (entradas a una cuenta que la app no puede explicar sola)
  function sinOrigen() {
    if (!D) return [];
    var ef = C.efectosCuentas(D, ORIG()), lim = new Date(hoy.getTime() - 60 * 86400000);
    return (ef.sinOrigen || []).filter(function (x) {
      var c = cuentaPorNombre(x.cuenta), desde = c && c.fechaSaldo ? new Date(c.fechaSaldo) : null;
      var f = new Date(x.mov.fecha);
      return f >= lim && (!desde || f > desde) && x.mov.fila > 0;
    }).sort(function (a, b) { return new Date(b.mov.fecha) - new Date(a.mov.fecha); });
  }
  var OP = null;
  function formOrigenPlata(fila, op) {
    var m = movPorFila(fila); if (!m) return;
    var x = sinOrigen().filter(function (y) { return y.mov.fila === fila; })[0], dest = x ? x.cuenta : m.cuenta;
    var otras = cuentasAhorro().map(function (c) { return c.nombre; }).filter(function (n) { return n !== dest; });
    if (!OP || OP.fila !== fila) OP = { fila: fila, op: otras.length ? 'cuenta' : 'ingreso', cuenta: otras.indexOf(ORIG().principal) >= 0 ? ORIG().principal : otras[0], sobre: '' };
    if ($('op-cuenta')) OP.cuenta = val('op-cuenta');
    if ($('op-sobre')) OP.sobre = val('op-sobre');
    if (op) OP.op = op;
    var mon = m.moneda === 'USD' ? 'USD' : 'CRC';
    var bloque = function (k, tit, det, extra, apagado) {
      return '<div class="op-g' + (OP.op === k ? ' on' : '') + (apagado ? ' apagado' : '') + '" role="button" tabindex="0" onclick="' + (apagado ? '' : 'App.formOrigenPlata(' + fila + ',\'' + k + '\')') + '"><b>' + tit + '</b><span>' + det + '</span>' + (OP.op === k && extra ? '<div class="op-x" onclick="event.stopPropagation()">' + extra + '</div>' : '') + '</div>';
    };
    var selC = '<select id="op-cuenta">' + opciones(otras, OP.cuenta) + '</select>';
    var selS = true ? '' : '<label class="campo compacto" style="margin-top:8px"><span>¿Era plata de un sobre?</span><select id="op-sobre"><option value="__sin">No, era plata libre</option>' + opcionesSobre(mon, OP.sobre, true) + '</select></label>' +
      '<div class="suave chico" style="margin-top:6px">✓ Si elegís un sobre, cuando llegue el pago de la tarjeta por este monto se descuenta de ese sobre solo.</div>';
    abrir('<div class="suave chico">' + esc(etiquetaCuenta(dest)) + ' · ' + fechaCorta(m.fecha) + (hora(m.fecha) ? ' ' + hora(m.fecha) : '') + '</div><h2>¿De dónde vino esta plata?</h2>' +
      '<div class="cifra-g verde-pos">+' + din(m.monto, mon) + '</div>' +
      bloque('cuenta', '🏦 De mi cuenta' + (otras.length === 1 ? ' ' + esc(otras[0]) : ''), otras.length ? 'La resto de esa cuenta.' : 'No tenés otra cuenta de ahorro en la app.', (otras.length > 1 ? selC : '') + selS, !otras.length) +
      bloque('ingreso', '💰 Me pagaron (venta, me devolvieron…)', 'Es ingreso: la repartís en sobres como cualquier entrada.') +
      bloque('fuera', '🔁 De otra cuenta mía que no está en la app', 'Suma en ' + esc(dest) + ' sin restar de ninguna cuenta.') +
      '<div class="acciones"><button class="btn" id="op-ok" onclick="App.guardarOrigenPlata(' + fila + ')">Listo</button><button class="btn sec" onclick="App.cerrar()">Ahora no</button></div>');
    if (OP.sobre && $('op-sobre')) $('op-sobre').value = OP.sobre;
  }
  function guardarOrigenPlata(fila) {
    var m = movPorFila(fila); if (!m || !OP) return;
    if ($('op-cuenta')) OP.cuenta = val('op-cuenta');
    if ($('op-sobre')) OP.sobre = val('op-sobre');
    var sobre = OP.sobre && OP.sobre.indexOf('__') !== 0 ? OP.sobre : '';
    if (OP.op === 'cuenta') {
      if (!OP.cuenta) return toast('Elegí la cuenta.');
      encolar('marcarMovimiento', [fila, 'Desde', 'Cuenta: ' + OP.cuenta + (sobre ? ' | Sobre: ' + sobre : ''), { monto: m.monto }], 'De dónde vino: ' + OP.cuenta + (sobre ? ' · sobre ' + sobre : ''));
      OP = null; hecho('✅ Listo: la plata salió de ' + OP_cuentaTxt(m, fila) + (sobre ? '. El pago de la tarjeta se descuenta de ' + nomSobre(sobre) + ' solo.' : '.'));
      autoSobreDesde();
    } else if (OP.op === 'fuera') {
      encolar('marcarMovimiento', [fila, 'Desde', 'Fuera de la app', { monto: m.monto }], 'De dónde vino: otra cuenta fuera de la app');
      OP = null; hecho('✅ Listo: suma en la cuenta sin restar de ninguna otra.');
    } else {
      var nm = { fila: fila, control: ctlMov(m), fecha: m.fecha, monto: m.monto, moneda: m.moneda, tipo: 'Ingreso', comercio: /^entr[oó] a/i.test(m.comercio || '') ? 'Me pagaron (' + (m.cuenta || 'cuenta') + ')' : m.comercio,
        lugar: m.lugar, cuenta: m.cuenta, categoria: m.categoria, sobre: '', nota: m.nota, origen: m.origen, autorizacion: m.autorizacion };
      encolar('guardarMovimiento', [nm], 'Ingreso: ' + (nm.comercio || 'me pagaron') + ' · ' + txt(m.monto, m.moneda));
      OP = null; cerrar(); pintar(); toast('💰 Es ingreso. Ahora repartilo en sobres.', 3500);
      setTimeout(function () { formAsignar(fila); }, 350);
    }
  }
  function OP_cuentaTxt(m, fila) { var d = C.leerDesde(movPorFila(fila) || {}); return d && d.cuenta ? d.cuenta : 'tu cuenta'; }
  /** Pago de tarjeta pendiente de sobre que se pagó con plata pasada desde un sobre → se asigna solo a ese sobre. */
  function autoSobreDesde() {
    return;   // v2.8.0: ya no se usa (el sobre se elige al sacar la plata)
    if (!D || sinServidorSobres()) return;
    var hechos = leerJSONSeguro('mf-auto-sobre') || [], cambios = 0;
    D.movimientos.forEach(function (t) {
      var de = t.tipo === 'Transferencia' ? C.leerDesde(t) : null;
      if (!de || !de.sobre || t.fila < 0) return;
      var p = SB().pendientes.filter(function (x) {
        return x.mov.tipo === 'Pago de tarjeta' && x.mov.fila > 0 && x.falta > 0.005 && Math.abs(x.mov.monto - t.monto) < 0.01 && (x.mov.moneda || 'CRC') === (t.moneda || 'CRC') &&
          Math.abs(new Date(x.mov.fecha) - new Date(t.fecha)) <= 3 * 86400000 && hechos.indexOf(x.mov.fila + '|' + t.fila) < 0;
      })[0];
      if (!p) return;
      hechos.push(p.mov.fila + '|' + t.fila); cambios++;
      encolar('guardarSobresMov', [[{ fecha: fechaSobre(p.mov), sobre: de.sobre, monto: -Math.round(p.falta * 100) / 100, tipo: 'Pago tarjeta', movimiento: p.mov.fila, grupo: grupoNuevo(), nota: 'Plata pasada desde ' + de.cuenta }]],
        'Pago de ' + etiquetaCuenta(p.mov.cuenta) + ' → sobre ' + de.sobre + ' (solo)');
      sbMemo = null;
    });
    if (cambios) { guardar('mf-auto-sobre', JSON.stringify(hechos.slice(-200))); toast('✉ Pago de tarjeta descontado solo del sobre elegido.', 3500); if (D) pintar(); }
  }

  // ==================================================================== v2.6.0 · PARA REVISAR + TODO AL DÍA
  // ==================================================================== v2.31.0 (#95) LO REVISADO, IGUAL EN TODOS LOS APARATOS
  // Antes se guardaba solo en este teléfono (mf-vistos, mf-rep-no…): en la compu volvían a salir cosas ya resueltas.
  // Ahora va a Google (marcarRevision) y cada aparato lo trae con los ajustes. Nunca se quita nada: lo que un aparato
  // resolvió queda resuelto en todos. Las claves no usan el número de fila (cambia al borrar filas).
  function claveMovViejo(m) { return m.autorizacion ? 'a:' + m.autorizacion : 'f:' + m.fila + '|' + m.monto + '|' + String(m.fecha || '').slice(0, 10); }
  function claveMov(m) {
    var a = String(m.autorizacion || '').trim();
    return a ? 'a:' + a.replace(/^0+(?=\w)/, '') : 'f:' + String(m.fecha || '').slice(0, 16) + '|' + (Math.round((Number(m.monto) || 0) * 100) / 100) + '|' + (m.tipo || '');
  }
  /** Clave corta (8 letras) para no llenar las propiedades del servidor */
  function hk(s) {
    s = String(s); var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36).slice(-8);
  }
  function kMov(m) { return hk(claveMov(m)); }
  var revPend = leerJSONSeguro('mf-rev-pend') || {}, revEnviando = false, revTimer = null, revFallos = 0;
  function revServidor() { var a = ajYa(); return a && a.revision && a.revision.g ? a.revision.g : null; }
  function revTiene(g, k) { var sv = revServidor(); return !!((sv && sv[g] && sv[g][k] !== undefined) || (revPend[g] && revPend[g][k])); }
  function revMarcar(g, claves) {
    var n = 0; revPend[g] = revPend[g] || {};
    (claves || []).forEach(function (k) { if (k && !revTiene(g, k)) { revPend[g][k] = 1; n++; } });
    if (!n) return;
    guardar('mf-rev-pend', JSON.stringify(revPend));
    clearTimeout(revTimer); revTimer = setTimeout(revEnviar, 1200);
  }
  function revHayPend() { return Object.keys(revPend).some(function (g) { return Object.keys(revPend[g] || {}).length; }); }
  function revEnviar() {
    if (revEnviando || !revHayPend() || !conexion().url || navigator.onLine === false) return;
    var a = ajYa(); if (a && a.version && cmpVer(a.version, '2.31.0') < 0) return;   // servidor viejo: se queda en el teléfono hasta actualizarlo
    var lote = {}; Object.keys(revPend).forEach(function (g) { var l = Object.keys(revPend[g] || {}); if (l.length) lote[g] = l; });
    revEnviando = true;
    llamarDirecto('marcarRevision', [lote]).then(function (r) {
      revEnviando = false; revFallos = 0;
      var aj = ajYa();
      if (aj && r && r.revision) { aj.revision = r.revision; if (D && D.ajustes && D.ajustes !== aj) D.ajustes.revision = r.revision; guardar('mf-aj', JSON.stringify(aj)); }
      Object.keys(lote).forEach(function (g) { lote[g].forEach(function (k) { if (revPend[g]) delete revPend[g][k]; }); if (revPend[g] && !Object.keys(revPend[g]).length) delete revPend[g]; });
      guardar('mf-rev-pend', JSON.stringify(revPend));
      if (revHayPend()) { clearTimeout(revTimer); revTimer = setTimeout(revEnviar, 1500); }
    }, function (e) {
      revEnviando = false; revFallos++;
      if (/Acción desconocida/.test(e && e.message || '')) return;   // servidor viejo
      clearTimeout(revTimer); revTimer = setTimeout(revEnviar, Math.min(600000, 20000 * Math.pow(2, revFallos - 1)));
    });
  }
  window.addEventListener('online', function () { revEnviar(); });
  setInterval(revEnviar, 45000);
  /** Una sola vez por aparato: lo que este teléfono ya había resuelto (guardado solo aquí) se manda a Google */
  function revMigrar() {
    if (!D || guardado('mf-rev-mig', '') === '1') return;
    var a = ajYa() || {};   // con servidor viejo igual se pasa a «por enviar» (sale cuando el servidor sea 2.31.0)
    var porFila = {}; D.movimientos.forEach(function (m) { if (m.fila > 0) porFila[m.fila] = m; });
    var viejos = leerJSONSeguro('mf-vistos'), v = [];
    if (viejos) D.movimientos.forEach(function (m) { if (viejos[claveMovViejo(m)]) v.push(kMov(m)); });
    else if (!(a.revision && Object.keys((a.revision.g || {}).v || {}).length)) {   // aparato y servidor nuevos: lo de más de 2 días se da por visto
      var lim0 = hoy.getTime() - 2 * 86400000;
      D.movimientos.forEach(function (m) { if (m.fecha && new Date(m.fecha).getTime() < lim0) v.push(kMov(m)); });
    }
    revMarcar('v', v);
    revMarcar('rep', (leerJSONSeguro('mf-rep-no') || []).map(function (x) { var p = String(x).split('-'), A = porFila[p[0]], B = porFila[p[1]]; return A && B ? hk(claveMov(A) + '~' + claveMov(B)) : ''; }));
    revMarcar('inact', (leerJSONSeguro('mf-inact-no') || []).map(function (f) { return porFila[f] ? kMov(porFila[f]) : ''; }));
    revMarcar('md', (leerJSONSeguro('mf-md-no') || []).map(function (x) { var i = String(x).indexOf('|'), m = porFila[String(x).slice(0, i)]; return m ? hk(claveMov(m) + '|' + String(x).slice(i + 1)) : ''; }));
    revMarcar('iva', leerJSONSeguro('mf-iva-hechos') || []);
    revMarcar('tc', leerJSONSeguro('mf-tc-hechos') || []);
    var dup = [], sug = [], plan = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '', mm;
        if ((mm = k.match(/^mf-vj-dup-(\d+)$/)) && porFila[mm[1]]) dup.push(kMov(porFila[mm[1]]));
        else if ((mm = k.match(/^mf-vj-sug-(.+)$/))) sug.push(mm[1]);
        else if ((mm = k.match(/^mf-plan-no-(\d+)$/)) && porFila[mm[1]]) plan.push(kMov(porFila[mm[1]]));
      }
    } catch (e) { /* nada */ }
    revMarcar('vjdup', dup); revMarcar('vjsug', sug); revMarcar('plan', plan);
    guardar('mf-rev-mig', '1'); legadoV = null;
    revEnviar();
  }
  var DIAS_REV = 30;
  var legadoV;   // hasta que corra revMigrar, lo visto de antes (solo de este aparato) también cuenta
  function visto(m) {
    if (revTiene('v', kMov(m))) return true;
    if (legadoV === undefined) {
      legadoV = guardado('mf-rev-mig', '') === '1' ? null : leerJSONSeguro('mf-vistos');
      if (!legadoV && guardado('mf-rev-mig', '') !== '1' && !revServidor() && D) {   // todavía sin nada de Google: lo de más de 2 días se da por visto (como antes)
        legadoV = {}; var lim0 = hoy.getTime() - 2 * 86400000;
        D.movimientos.forEach(function (x) { if (x.fecha && new Date(x.fecha).getTime() < lim0) legadoV[claveMovViejo(x)] = 1; });
      }
    }
    return !!(legadoV && legadoV[claveMovViejo(m)]);
  }
  function marcarVistos(lista) { revMarcar('v', (lista || []).filter(Boolean).map(kMov)); }
  function revisarData() {
    var vacio = { accion: [], listos: [], nuevos: [], confirmar: [], flot: [] };
    if (!D) return vacio;
    var lim = hoy.getTime() - DIAS_REV * 86400000;
    var sb = sinServidorSobres() ? null : SB(), pendFila = {}, accion = [], listos = [];
    if (sb) sb.pendientes.forEach(function (p) { if (p.mov.fila > 0) { pendFila[p.mov.fila] = p; accion.push({ tipo: p.sentido === 'entra' ? 'entra' : 'sobre', mov: p.mov, p: p }); } });
    var ajFila = {};   // v2.9.0: compras de tarjetas que no están en Cuentas → "¿Es tuya?"
    D.movimientos.forEach(function (m) { if (m.fila > 0 && m.fecha && new Date(m.fecha).getTime() >= lim - 30 * 86400000 && C.tarjetaDesconocida(D, m)) { ajFila[m.fila] = 1; accion.push({ tipo: 'ajena', mov: m, u4: C.tarjetaDesconocida(D, m) }); } });
    var so = sinOrigen().filter(function (x) { return !ajFila[x.mov.fila]; }), soFila = {};
    so.forEach(function (x) { soFila[x.mov.fila] = 1; accion.push({ tipo: 'origen', mov: x.mov, cuenta: x.cuenta }); });
    var nuevos = D.movimientos.filter(function (m) { return m.fila > 0 && m.fecha && new Date(m.fecha).getTime() >= lim && !visto(m); });
    // v2.11.0 (#52): compras de tarjetas desactivadas → "¿Activarla?"
    var inFila = {}, inCta = {};
    D.movimientos.forEach(function (m) { if (m.fila > 0 && m.fecha && new Date(m.fecha).getTime() >= lim && tarjetaInactiva(m) && !revTiene('inact', kMov(m)) && !inCta[m.cuenta] && !ajFila[m.fila]) { inCta[m.cuenta] = 1; inFila[m.fila] = 1; accion.push({ tipo: 'inactiva', mov: m }); } });
    // v2.11.0 (#49): dos cobros iguales seguidos → "¿Cobro repetido?"
    var repFila = {};
    cobrosRepetidos().forEach(function (p) { if (ajFila[p.a.fila] || ajFila[p.b.fila]) return; repFila[p.a.fila] = repFila[p.b.fila] = 1; accion.push({ tipo: 'repetido', mov: p.b, a: p.a }); });
    var cobFila = {}; sugerenciasCobro().forEach(function (s) { var g = s.ingreso; if (cobFila[g.fila] || ajFila[g.fila] || !g.fecha || new Date(g.fecha).getTime() < lim) return; cobFila[g.fila] = 1; accion.push({ tipo: 'cobro', mov: g, s: s }); });   // v2.27.0
    var ivaFila = {}; preguntasIVA().forEach(function (m) { if (ajFila[m.fila]) return; ivaFila[m.fila] = 1; accion.push({ tipo: 'iva', mov: m }); });
    var tcFila = {}; tcBancoPend().forEach(function (x) { if (ajFila[x.m.fila] || ivaFila[x.m.fila]) return; tcFila[x.m.fila] = 1; accion.push({ tipo: 'tcbanco', mov: x.m, s: x.s }); });   // v2.24.0 (#82)
    var confirmar = D.movimientos.filter(function (m) { return m.fila > 0 && m.fecha && new Date(m.fecha).getTime() >= lim && porConfirmar(m); });
    var confFila = {}; confirmar.forEach(function (m) { confFila[m.fila] = 1; });
    nuevos.forEach(function (m) {
      if (pendFila[m.fila] || soFila[m.fila] || ivaFila[m.fila] || ajFila[m.fila] || inFila[m.fila] || repFila[m.fila] || tcFila[m.fila]) return;
      if (transferenciaDudosa(m)) accion.push({ tipo: 'direccion', mov: m });
      else if (m.tipo === 'Gasto' && !m.categoria && !m.para && !C.esFamilia(m) && !/@/.test(m.viaje || '')) accion.push({ tipo: 'categoria', mov: m });
      else if (!confFila[m.fila]) listos.push(m);
    });
    var porFecha = function (a, b) { return new Date((b.mov || b).fecha) - new Date((a.mov || a).fecha); };
    accion.sort(porFecha); listos.sort(porFecha);
    confirmar.sort(porFecha);
    var flot = []; try { flot = flotantesRevisar(); } catch (e) { console.log(e); }   // v2.19 (#70)
    return { accion: accion, listos: listos, nuevos: nuevos, confirmar: confirmar, flot: flot };
  }
  /** Lo que la app hizo sola con un movimiento (una línea) */
  function queHizo(m, ef) {
    var sb = sinServidorSobres() ? null : SB();
    var mios = ef.filter(function (e) { return e.mov === m; });
    if (m.tipo === 'Pago de tarjeta') {
      var de = mios.filter(function (e) { return e.grupo === 'pagos'; })[0];
      var sc0 = sb ? (sb.porMov[m.fila] || []).filter(function (x) { return /Con lo sacado de /.test(x.nota || ''); }) : [];
      return 'Pago de la tarjeta' + (sc0.length ? ' con lo sacado de ' + sc0.map(textoSacado).join(' + ') : '') + (de ? ' · sale de ' + de.cuenta : '');
    }
    if (m.tipo === 'Transferencia') {
      var pago = D.movimientos.filter(function (p) { return p.tipo === 'Pago de tarjeta' && Math.abs(p.monto - m.monto) < 0.01 && Math.abs(new Date(p.fecha) - new Date(m.fecha)) < 2 * 86400000; })[0];
      if (!C.entraTransferencia(m) && pago && !mios.length) return 'Es el pago de ' + etiquetaCuenta(pago.cuenta);
      var d = C.leerDesde(m);
      return 'Entre tus cuentas' + (d && d.cuenta ? ' · vino de ' + d.cuenta : d && d.tipo === 'fuera' ? ' · de fuera de la app' : '');
    }
    if (m.para) return '🤝 Para ' + m.para + ' (Me deben)';
    if (m.tipo === 'Cuota tasa cero') return '◷ Cuota tasa cero cargada al corte · no pide sobre';
    var coF = C.esFamilia(m) && C.corteDe(DP(), m);
    if (coF && coF.on !== false) return '🛒 ' + (coF.nombre || 'Presupuesto por corte') + (m.tipo === 'Ingreso' ? ' · devolución: se resta del corte' : ' · cuenta en el corte');
    if (C.esFamilia(m)) return '👪 Tarjeta de ' + infoFamilia(m.cuenta).persona + ' · solo cuenta en viajes';
    if (C.esCompraTarjeta(D, m)) return 'Suma a la deuda de ' + etiquetaCuenta(m.cuenta) + (m.categoria ? ' · ' + m.categoria : '');
    if (C.esSacarMeter(m)) return (m.tipo === C.TIPO_SACAR ? '📤 Sale del sobre ' : '📥 Entra al sobre ') + nomSobre(m.sobre) + (m.tipo === C.TIPO_SACAR ? ' → disponible' : ' ← disponible');
    var fs0 = sb ? (sb.porMov[m.fila] || []) : [];
    var sac = fs0.filter(function (x) { return /Con lo sacado de /.test(x.nota || ''); });
    if (sac.length) return '✓ Con lo sacado de ' + sac.map(textoSacado).join(' + ');
    if (fs0.length && fs0.every(function (x) { return !x.sobre; })) return '🪙 ' + (fs0[0].monto > 0 ? 'Quedó en el disponible' : 'Salió del disponible');
    var filas = sb ? (sb.porMov[m.fila] || []).filter(function (x) { return x.sobre; }) : [];
    var nombres = []; filas.forEach(function (x) { if (nombres.indexOf(x.sobre) < 0) nombres.push(x.sobre); });
    if (nombres.length) return '✉ ' + nombres.map(nomSobre).join(', ');
    if (m.sobre) return '✉ ' + nomSobre(m.sobre) + ' (recordado)';
    if (sb && sb.cubierto[m.fila]) return 'Cubierto con lo reservado';
    return (m.categoria ? m.categoria + ' · ' : '') + (m.cuenta ? etiquetaCuenta(m.cuenta) : 'sin cuenta');
  }
  /** "Con lo sacado de A + B · SAC-1 SAC-2" → "A ₡10.000 + B ₡5.000" (los montos salen de las sacadas) */
  function textoSacado(x) {
    var auts = ((x.nota || '').split(' · ')[1] || '').split(' ').filter(String);
    var sacs = auts.map(function (au) { return D.movimientos.filter(function (m) { return m.autorizacion === au && m.tipo === C.TIPO_SACAR; })[0]; }).filter(Boolean);
    if (sacs.length) return sacs.map(function (m) { return nomSobre(m.sobre) + ' ' + txt(m.monto, 'CRC'); }).join(' + ');
    return (x.nota || '').replace(/^Con lo sacado de /, '').replace(/ · .*$/, '').split(' + ').map(nomSobre).join(' + ');
  }
  /** Sobres sugeridos para un movimiento: regla, el último usado con ese comercio, uno con el nombre de la categoría */
  function sugerirSobres(m, sentido) {
    var nombres = SB().lista.map(function (s) { return s.nombre; }), out = [];
    var add = function (n) { if (n && nombres.indexOf(n) >= 0 && out.indexOf(n) < 0) out.push(n); };
    if (m.tipo === 'Pago de tarjeta') add(sobreTarjetas());
    add(m.sobre);
    var com = sinTildes(m.comercio || '').slice(0, 14);
    if (com) {
      var porFila = {}; D.movimientos.forEach(function (x) { porFila[x.fila] = x; });
      (D.sobresMov || []).slice().reverse().forEach(function (x) {
        var mm = x.movimiento ? porFila[x.movimiento] : null;
        if (mm && mm !== m && x.sobre && sinTildes(mm.comercio || '').slice(0, 14) === com && (sentido === 'entra') === (x.monto > 0)) add(x.sobre);
      });
    }
    var cat = sinTildes(m.categoria || '');
    if (cat) nombres.forEach(function (n) { var s = sinTildes(nomSobre(n)); if (s.indexOf(cat.slice(0, 5)) >= 0 || (/servic/.test(cat) && /servic|luz|agua|internet/.test(s))) add(n); });
    if (out.length < 2) SB().lista.filter(function (s) { return s.moneda === (m.moneda === 'USD' ? 'USD' : 'CRC') && (sentido === 'entra' || s.saldo > 0.005); })   // v2.8.0: si no hay pista, los sobres con más plata
      .sort(function (a, b) { return b.saldo - a.saldo; }).forEach(function (s) { add(s.nombre); });
    return out.slice(0, sentido === 'entra' ? 2 : 3);
  }
  function sugerirCategorias(m) {
    var out = [], cats = D.categorias || [], cuenta = {};
    var com = sinTildes(m.comercio || '').slice(0, 10);
    D.movimientos.forEach(function (x) { if (x !== m && x.categoria && x.tipo === 'Gasto') { cuenta[x.categoria] = (cuenta[x.categoria] || 0) + 1; if (com && sinTildes(x.comercio || '').slice(0, 10) === com && out.indexOf(x.categoria) < 0) out.push(x.categoria); } });
    Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a]; }).forEach(function (c) { if (out.indexOf(c) < 0) out.push(c); });
    if (!out.length) out = cats.slice();
    return out.slice(0, 3);
  }
  function tarjetaRevisar(res) {
    var r = revisarData(), n = r.accion.length, l = r.listos.length, cf = r.confirmar.length, fl = r.flot.reduce(function (a, g) { return a + g.l.length; }, 0);
    if (!n && !l && !cf && !fl) return '';
    var nuevos = r.nuevos.length;
    return '<button class="caja rev-ini' + (n ? ' borde-acento' : '') + '" onclick="App.ir(\'revisar\')"><span class="av-rev">📥</span><span class="cuerpo"><b>' +
      (nuevos ? 'Llegaron ' + nuevos + ' movimiento' + (nuevos === 1 ? '' : 's') : 'Para revisar') + '</b><span class="chico">' +
      (l ? '<span class="verde-pos">' + l + ' listo' + (l === 1 ? '' : 's') + ' ✓</span>' : '') + (l && n ? ' · ' : '') +
      (n ? '<span class="acento">' + n + ' necesita' + (n === 1 ? '' : 'n') + ' un toque</span>' : '') + ((l || n) && cf ? ' · ' : '') + (cf ? '<span class="suave">' + cf + ' por confirmar</span>' : '') + ((l || n || cf) && fl ? ' · ' : '') + (fl ? '<span style="color:var(--flot)">↪ ' + fl + ' en flotante</span>' : '') + '</span></span><span class="flecha acento">›</span></button>';
  }
  function chipRev(txt, accion, on) { return '<button class="chip' + (on ? ' on' : '') + '" onclick="' + accion + '">' + txt + '</button>'; }
  function q(s) { return esc(s).replace(/'/g, "\\'"); }
  function pRevisar() {
    var r = revisarData(), ef = C.efectosCuentas(D, ORIG());
    var h = cabSimple('Para revisar', 'Lo que llegó');
    if (!r.accion.length && !r.listos.length && !r.confirmar.length && !r.flot.length) {
      h += '<div class="caja" style="text-align:center;gap:6px;padding:22px"><div style="font-size:36px">✅</div><b style="font-size:17px">Todo al día</b><span class="suave chico">No llegó nada nuevo y no hay nada pendiente.</span>' +
        (leerJSONSeguro('mf-ultimo-lote') ? '<button class="btn sec" style="margin-top:10px" onclick="App.ir(\'aldia\')">Ver cómo quedó lo último</button>' : '') + '</div>';
      $('p-revisar').innerHTML = h; return;
    }
    var cab = function (m, x) {
      var ic = iconoMov(m), entra = m.tipo === 'Ingreso' || m.tipo === 'Retiro de fondo' || (m.tipo === 'Transferencia' && C.entraTransferencia(m));
      return '<div class="rev-cab" onclick="App.formMovimiento(' + m.fila + ')"><span class="ico-cat" style="background:color-mix(in srgb, ' + ic[1] + ' 18%, transparent);color:' + ic[1] + '">' + ic[0] + '</span>' +
        '<span class="cuerpo"><span class="nombre" style="display:block">' + esc(x || nombreBonito(m.comercio) || m.tipo) + '</span><span class="det" style="display:block">' +
        fechaCorta(m.fecha).replace(/ \d{4}$/, '') + (hora(m.fecha) ? ' ' + hora(m.fecha) : '') + (m.cuenta ? ' · ' + esc(etiquetaCuenta(m.cuenta)) : '') + '</span></span>' +
        '<span class="monto"><b class="' + (entra ? 'verde-pos' : '') + '">' + (entra ? '+' : m.tipo === 'Gasto' ? '−' : '') + din(m.monto, m.moneda).replace('−', '') + '</b></span></div>';
    };
    if (r.accion.length) {
      h += '<div class="seccion-t">NECESITAN UN TOQUE · ' + r.accion.length + '</div>';
      h += r.accion.map(function (a) {
        var m = a.mov, f = m.fila, cuerpo = '';
        if (a.tipo === 'ajena') {
          cuerpo = '<div class="rev-q">Llegó una compra con la tarjeta <b>••' + esc(a.u4) + '</b>, que no está en tus cuentas. <b>¿Es tuya?</b></div><div class="ajena-op">' +
            chipRev('➕ Sí, agregarla a mis cuentas', 'App.rvAjena(' + f + ',\'si\')') + chipRev('👪 De mi familia · solo para viajes', 'App.formFamiliaTarjeta(\'' + q(a.u4) + '\',' + f + ')', true) + chipRev('🚫 No es mía · ignorar esta tarjeta', 'App.rvAjena(' + f + ',\'no\')') +
            chipRev('1️⃣ Solo esta vez (borrar esta compra)', 'App.rvAjena(' + f + ',\'una\')') + '</div><div class="suave chico" style="margin-top:8px">No se anota en ninguna cuenta ni sobre hasta que respondás.</div>';
        } else if (a.tipo === 'sobre' && !sacadasNo[f] && (a.sac = infoSacadas(a.p, null, true))) {
          if (m.tipo === 'Gasto' && !m.categoria) cuerpo += '<div class="rev-q">¿Qué categoría?</div><div class="chips">' + sugerirCategorias(m).map(function (c) { return chipRev(iconoMov({ tipo: 'Gasto', categoria: c })[0] + ' ' + esc(c), 'App.rvCategoria(' + f + ',\'' + q(c) + '\',1)', false); }).join('') + chipRev('Otra…', 'App.formMovimiento(' + f + ')') + '</div>';
          cuerpo += bloqueSacadas(a, a.sac);
        } else if (a.tipo === 'sobre') {
          var sug = sugerirSobres(m, 'sale');
          if (m.tipo === 'Gasto' && !m.categoria) cuerpo += '<div class="rev-q">¿Qué categoría?</div><div class="chips">' + sugerirCategorias(m).map(function (c) { return chipRev(iconoMov({ tipo: 'Gasto', categoria: c })[0] + ' ' + esc(c), 'App.rvCategoria(' + f + ',\'' + q(c) + '\',1)', false); }).join('') + chipRev('Otra…', 'App.formMovimiento(' + f + ')') + '</div>';
          cuerpo += '<div class="rev-q">Salió de ' + esc(cuentaPrincipal() || 'la cuenta') + '. ¿La sacaste de un sobre?' + (a.p.asignado > 0.005 ? ' (faltan ' + txt(a.p.falta, m.moneda) + ')' : '') + '</div><div class="chips">' +
            sug.map(function (s, i) { return chipRev('✉ ' + esc(nomSobre(s)), 'App.rvSacar(' + f + ',\'' + q(s) + '\')', i === 0); }).join('') +
            chipRev('✉ Varios sobres…', 'App.formVariosSale(' + f + ')') + chipRev(sug.length ? 'Otro sobre…' : 'Elegir sobre…', 'App.formAsignar(' + f + ')') + chipRev('🪙 No, del disponible', 'App.rvDisponible(' + f + ')') + '</div>';
        } else if (a.tipo === 'entra' && !revTiene('met', kMov(m)) && (a.met = infoMetidas(a.p))) {   // v2.31.0 (#94)
          cuerpo = bloqueMetidas(a, a.met);
        } else if (a.tipo === 'entra') {
          var sug2 = sugerirSobres(m, 'entra');
          cuerpo = '<div class="rev-q">Entró a ' + esc(cuentaPrincipal() || 'la cuenta') + '. ¿La metiste a un sobre?' + (a.p.asignado > 0.005 ? ' (faltan ' + txt(a.p.falta, m.moneda) + ')' : '') + '</div><div class="chips">' +
            (C.esSalario(m) || m.monto >= 100000 ? chipRev('↔ Repartir como siempre', 'App.rvRepartir(' + f + ')', true) : '') +
            sug2.map(function (s, i) { return chipRev('✉ ' + esc(nomSobre(s)), 'App.rvMeter(' + f + ',\'' + q(s) + '\')', i === 0 && !(C.esSalario(m) || m.monto >= 100000)); }).join('') +
            chipRev('Otro sobre…', 'App.formAsignar(' + f + ')') + chipRev('🪙 Dejarla disponible', 'App.rvDisponible(' + f + ')') + '</div>';
        } else if (a.tipo === 'origen') {
          var monA = m.moneda === 'USD' ? 'USD' : 'CRC';
          var otras = cuentasAhorro().filter(function (c) { return (c.moneda === 'USD' ? 'USD' : 'CRC') === monA; }).map(function (c) { return c.nombre; }).filter(function (n) { return n !== a.cuenta; });
          var pri = ORIG().principal; otras.sort(function (x, y) { return (y === pri) - (x === pri); });
          cuerpo = '<div class="rev-q">¿De dónde vino esta plata?</div><div class="chips">' +
            otras.slice(0, 2).map(function (n, i) { return chipRev('🏦 ' + esc(n), 'App.rvOrigen(' + f + ',\'cuenta\',\'' + q(n) + '\')', i === 0); }).join('') +
            chipRev('💰 Me pagaron', 'App.rvOrigen(' + f + ',\'ingreso\')') + chipRev('🔁 Otra cuenta mía', 'App.rvOrigen(' + f + ',\'fuera\')') + '</div>';
          return '<div class="caja rev-it borde-acento">' + cab(m, 'Entró a ' + a.cuenta) + cuerpo + '</div>';
        } else if (a.tipo === 'inactiva') {
          cuerpo = '<div class="rev-q">Llegó una compra con la <b>' + esc(etiquetaCuenta(m.cuenta)) + '</b>, que está <b>desactivada</b>.</div><div class="chips" style="flex-direction:column;align-items:stretch">' +
            chipRev('✅ Activarla (vuelve a Tarjetas)', 'App.rvInactiva(' + f + ',1)', true) + chipRev('Anotar sin activarla', 'App.rvInactiva(' + f + ',0)') + '</div><div class="suave chico">La compra ya quedó en su tarjeta, para que la deuda esté bien.</div>';
        } else if (a.tipo === 'repetido') {
          return htmlRepetido(a.a, m, true);
        } else if (a.tipo === 'iva') {
          cuerpo = '<div class="rev-q">' + (esCobroDolares(m) ? 'Llegó en dólares' + (/cobro original/i.test(m.nota || '') ? ' (lo pasé a colones)' : '') + '. ' : 'Es un servicio del exterior. ') + '¿El banco le cobra el IVA aparte?</div><div class="chips">' +
            chipRev('🧾 Sí, IVA 13% aparte', 'App.rvIVA(' + f + ',1)', false) + chipRev('No', 'App.rvIVA(' + f + ',0)', false) + '</div><div class="suave chico">Se recuerda para «' + esc(nombreBonito(m.comercio)) + '».</div>';
        } else if (a.tipo === 'cobro') {   // v2.27.0
          cuerpo = htmlCobroRev(a, '');
        } else if (a.tipo === 'tcbanco') {   // v2.24.0 (#82)
          cuerpo = '<div class="rev-q">' + esc(a.s.banco || 'El banco') + ' la pasó a <b>' + a.s.meses + ' cuotas cero interés</b>. ¿La paso a tasa cero?</div><div class="chips">' +
            chipRev('💳 Sí, a ' + a.s.meses + ' meses', 'App.formTasaCero(' + f + ',' + a.s.meses + ')', true) + chipRev('No, es una compra normal', 'App.rvTCNo(\'' + q(a.s.aut) + '\')') + '</div>' +
            '<div class="suave chico">Cuota de ' + txt(m.monto / a.s.meses, m.moneda) + ' por mes. Revisá la fecha de la primera cuota con tu estado de cuenta.</div>';
        } else if (a.tipo === 'direccion') {
          cuerpo = '<div class="rev-q">¿Esta plata entró o salió de ' + esc(m.cuenta || 'la cuenta') + '?</div><div class="chips">' +
            chipRev('↓ Entró', 'App.rvDireccion(' + f + ',1)', false) + chipRev('↑ Salió', 'App.rvDireccion(' + f + ',0)', false) + chipRev('Era otra cosa…', 'App.formMovimiento(' + f + ')') + '</div>';
        } else {
          cuerpo = '<div class="rev-q">¿Qué categoría?</div><div class="chips">' + sugerirCategorias(m).map(function (c, i) { return chipRev(iconoMov({ tipo: 'Gasto', categoria: c })[0] + ' ' + esc(c), 'App.rvCategoria(' + f + ',\'' + q(c) + '\')', i === 0); }).join('') +
            chipRev('Otra…', 'App.formMovimiento(' + f + ')') + '</div>';
        }
        return '<div class="caja rev-it borde-acento">' + cab(m) + cuerpo + '</div>';
      }).join('');
    }
    if (r.flot.length) h += '<div class="seccion-t">COMPRAS EN FLOTANTE · ' + r.flot.reduce(function (a, g) { return a + g.l.length; }, 0) + '</div>' + r.flot.map(htmlFlotRevisar).join('');   // v2.19 (#70)
    if (r.confirmar.length) {
      h += '<div class="seccion-t">POR CONFIRMAR · ' + r.confirmar.length + '</div>' + r.confirmar.map(function (m) {
        return '<div class="caja rev-it">' + cab(m) + '<div class="rev-q">≈ ' + (esIVA(m) ? 'IVA estimado' : 'Monto estimado') + ': confirmalo cuando el banco lo aplique.</div><div class="chips">' +
          chipRev('✓ Confirmar monto', 'App.formConfirmar(' + m.fila + ')', true) + '</div></div>';
      }).join('');
    }
    if (r.listos.length) {
      h += '<div class="seccion-t">LISTOS SOLOS · ' + r.listos.length + '</div>' + r.listos.map(function (m) {
        return '<div class="caja rev-it">' + cab(m) + '<div class="rev-ok">✓ ' + esc(queHizo(m, ef)) + '</div></div>';
      }).join('');
    }
    h += '<div class="rev-barra"><button class="btn" onclick="App.rvTodoBien()">' + (r.accion.length ? 'Listo por ahora ✓' : 'Todo bien ✓') + '</button>' +
      '<button class="btn sec" onclick="App.rvRaro()">Algo está raro</button></div>' +
      (r.accion.length ? '<div class="suave chico" style="text-align:center">Lo que necesita un toque se queda aquí hasta que lo resolvás.</div>' : '');
    $('p-revisar').innerHTML = h;
  }
  function rvSobre(fila, sobre) {
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0]; if (!p) return pintar();
    var m = p.mov, entra = p.sentido === 'entra';
    var lista = [{ fecha: fechaSobre(m), sobre: sobre, monto: (entra ? 1 : -1) * Math.round(p.falta * 100) / 100, tipo: entra ? 'Ingreso' : m.tipo === 'Pago de tarjeta' ? 'Pago tarjeta' : p.tarjeta ? 'Compra con tarjeta' : 'Gasto', movimiento: fila, grupo: grupoNuevo(), nota: m.comercio || '' }];
    encolar('guardarSobresMov', [lista], 'Asignar ' + (m.comercio || m.tipo) + ' → ' + sobre + ' · ' + txt(p.falta, m.moneda));
    var rec = $('rv-rec-' + fila);
    if (rec && rec.checked && m.comercio) encolar('guardarReglaSobre', [m.comercio, sobre], 'Recordar ' + m.comercio + ' → ' + sobre);
    marcarVistos([m]); sbMemo = null; pintar();
    toast('✉ ' + nomSobre(sobre) + (rec && rec.checked ? ' · la próxima vez se asigna solo' : ''), 2500);
  }
  function rvRepartir(fila) { marcarVistos([movPorFila(fila)].filter(Boolean)); irReparto(fila); }
  function rvOrigen(fila, op, cuenta) { OP = { fila: fila, op: op, cuenta: cuenta || '', sobre: '' }; marcarVistos([movPorFila(fila)].filter(Boolean)); guardarOrigenPlata(fila); }
  function rvCategoria(fila, cat, seguir) {
    var m = movPorFila(fila); if (!m) return;
    var nm = { fila: fila, control: ctlMov(m), fecha: m.fecha, monto: m.monto, moneda: m.moneda, tipo: m.tipo, comercio: m.comercio, lugar: m.lugar, cuenta: m.cuenta,
      categoria: cat, sobre: m.sobre, nota: m.nota, origen: m.origen, autorizacion: m.autorizacion, recordarRegla: !!m.comercio };
    encolar('guardarMovimiento', [nm], 'Categoría ' + cat + ' · ' + (m.comercio || m.tipo));
    if (!seguir) marcarVistos([m]); pintar(); toast('✓ ' + cat + (m.comercio ? ' · la próxima vez se pone sola' : ''), 2500);
  }
  function rvTodoBien() {
    var r = revisarData();
    var lote = r.listos.concat(r.accion.map(function (a) { return a.mov; })).concat(r.nuevos);
    var filas = []; lote.forEach(function (m) { if (filas.indexOf(m.fila) < 0) filas.push(m.fila); });
    if (filas.length) guardar('mf-ultimo-lote', JSON.stringify({ filas: filas, fecha: new Date().toISOString() }));
    marcarVistos(r.nuevos.concat(r.listos));
    ir('aldia');
  }
  function rvRaro() { toast('Tocá el movimiento que está mal: se abre aquí para corregirlo (tipo, cuenta, fecha…). No hace falta entrar a la hoja.', 6000); }
  function rvCubrir(nombre) { SOB = { nombre: nombre, f: 'mes', vista: [] }; formSacarMeter(1); }
  function pAlDia() {
    var lote = leerJSONSeguro('mf-ultimo-lote') || { filas: [] }, set = {};
    lote.filas.forEach(function (f) { set[f] = 1; });
    var movs = D.movimientos.filter(function (m) { return set[m.fila]; });
    var pend = revisarData().accion.length;
    var h = cabSimple(pend ? 'Casi al día' : 'Todo al día ✓', lote.fecha ? 'Revisado ' + fechaCorta(lote.fecha).replace(/ \d{4}$/, '') + (hora(lote.fecha) ? ' ' + hora(lote.fecha) : '') : 'Hoy');
    h += pend ? '<button class="caja borde-acento rev-ini" onclick="App.ir(\'revisar\')"><span class="av-rev">⚠</span><span class="cuerpo"><b>Quedan ' + pend + ' por resolver</b><span class="chico suave">Tocá para terminarlos</span></span><span class="flecha acento">›</span></button>'
      : '<div class="caja" style="text-align:center;gap:4px;padding:18px"><div style="font-size:34px">✅</div><b style="font-size:17px">Listo, no hay nada pendiente</b><span class="suave chico">Así quedaron tus cuentas con lo que revisaste</span></div>';
    var fila = function (a, b, cls, d, accion) {
      return '<div class="ad-fila"' + (accion ? ' onclick="' + accion + '"' : '') + '><span class="ad-n">' + a + '</span><span class="ad-v"><b class="' + (cls || '') + '">' + b + '</b>' + (d ? '<span class="suave">' + d + '</span>' : '') + '</span></div>';
    };
    var sumas = function (lista, fn) { var o = { CRC: 0, USD: 0 }; lista.forEach(function (m) { if (fn(m)) o[m.moneda === 'USD' ? 'USD' : 'CRC'] += m.monto; }); return o; };
    var tm = function (o) { return [o.CRC ? txt(o.CRC, 'CRC') : '', o.USD ? txt(o.USD, 'USD') : ''].filter(String).join(' + '); };
    // tarjetas
    var tjs = D.cuentas.filter(function (c) { return c.activa && c.tipo === 'Tarjeta de crédito'; });
    var tjH = tjs.map(function (c) {
      var mm = movs.filter(function (m) { return m.cuenta === c.nombre; });
      var dt = C.deudaTarjeta(D, c), comp = sumas(mm, function (m) { return m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero'; }), pag = sumas(mm, function (m) { return m.tipo === 'Pago de tarjeta' || m.tipo === 'Ingreso'; });
      var d = mm.length ? [comp.CRC || comp.USD ? '+' + tm(comp) + ' compras' : '', pag.CRC || pag.USD ? '−' + tm(pag) + ' pagos' : ''].filter(String).join(' · ') : 'sin cambios';
      return { cambio: mm.length > 0, h: fila(esc(c.nombre), dosMon(dt), mm.length ? 'acento' : '', d, 'App.verCuentaMov(\'' + q(c.nombre) + '\')') };
    });
    tjH.sort(function (a, b) { return b.cambio - a.cambio; });
    if (tjH.length) h += '<div class="seccion-t">TARJETAS</div><div class="caja ad-caja">' + tjH.map(function (x) { return x.h; }).join('') + '</div>';
    // cuentas
    var o = ORIG(), ef = C.efectosCuentas(D, o);
    var ctH = cuentasAhorro().map(function (c) {
      var e = ef.filter(function (x) { return x.cuenta === c.nombre && ((x.mov && set[x.mov.fila]) || (x.pago && false)); });
      var ent = 0, sal = 0, mon = c.moneda === 'USD' ? 'USD' : 'CRC';
      e.forEach(function (x) { if (x.moneda !== mon) return; if (x.signo > 0) ent += x.monto; else sal += x.monto; });
      var sc = C.saldoCuenta(D, c, o);
      var d = e.length ? [ent ? '+' + txt(ent, mon) : '', sal ? '−' + txt(sal, mon) : ''].filter(String).join(' · ') : 'sin cambios';
      var dp = disponibleDe(c, sc);
      return { cambio: e.length > 0, h: fila(esc(c.nombre), dp ? din(dp.disponible, 'CRC') : sc.vivo ? dosMon(sc, mon) : '—', dp && dp.disponible < -0.005 ? 'rojo' : '', (dp ? 'disponible · ' : '') + d + (sc.vivo ? '' : ' · sin saldo anotado'), 'App.verCuentaMov(\'' + q(c.nombre) + '\')') };
    });
    ctH.sort(function (a, b) { return b.cambio - a.cambio; });
    if (ctH.length) h += '<div class="seccion-t">CUENTAS</div><div class="caja ad-caja">' + ctH.map(function (x) { return x.h; }).join('') + '</div>';
    // sobres que cambiaron
    if (!sinServidorSobres()) {
      var sbh = C.saldosSobres(D, hoy, hoy), tocados = {};
      (D.sobresMov || []).forEach(function (x) { if (x.movimiento && set[x.movimiento] && x.sobre) tocados[x.sobre] = 1; });
      movs.forEach(function (m) { if (m.sobre) tocados[m.sobre] = 1; });
      var neg = sbh.lista.filter(function (s) { return s.saldo < -0.005 && tocados[s.nombre]; });
      var lista = sbh.lista.filter(function (s) { return tocados[s.nombre]; });
      if (lista.length) {
        h += '<div class="seccion-t">SOBRES QUE CAMBIARON</div><div class="caja ad-caja">' + lista.map(function (s) {
          var i = SB().lista.map(function (x) { return x.nombre; }).indexOf(s.nombre);
          return fila(iconoSobre(s.nombre) + ' ' + esc(nomSobre(s.nombre)), din(s.saldo, s.moneda), s.saldo < -0.005 ? 'rojo' : '', s.saldo < -0.005 ? 'falta cubrir' : '', i >= 0 ? 'App.verSobre(' + i + ')' : '');
        }).join('') + '</div>';
        neg.slice(0, 2).forEach(function (s) { h += '<button class="btn" onclick="App.rvCubrir(\'' + q(s.nombre) + '\')">Cubrir ' + esc(nomSobre(s.nombre)) + ' (' + txt(-s.saldo, s.moneda) + ')</button>'; });
      }
    }
    h += '<button class="btn sec" onclick="App.ir(\'inicio\')">Volver a Inicio</button>';
    $('p-aldia').innerHTML = h;
  }

  // ==================================================================== v2.7.0 · IVA aparte, montos por confirmar, entró/salió, disponible
  var IVA_TASA = 0.13;
  function claveIVA(m) { return C.normNom(m.comercio || '').replace(/[^a-z0-9 ]/g, '').split(' ').slice(0, 2).join(' '); }
  function esCobroDolares(m) { return m.tipo === 'Gasto' && (/cobro original \$/i.test(m.nota || '') || (m.moneda === 'USD' && C.esTarjeta(D, m.cuenta))); }
  /** v2.18: servicios digitales del exterior: el banco suele cobrar el IVA aparte aunque el cobro llegue en colones (ej. Google One en la tarjeta de la casa) */
  var SERVICIO_DIGITAL = /google|netflix|spotify|apple\.com|itunes|icloud|disney|hbo|\bmax\b|prime video|amazon prime|youtube|microsoft|xbox|playstation|openai|chatgpt|dropbox|adobe|canva|crunchyroll|paramount|deezer|duolingo|anthropic|claude\.ai/i;
  function esCobroConIVA(m) { return esCobroDolares(m) || (m.tipo === 'Gasto' && SERVICIO_DIGITAL.test(m.comercio || '') && (C.esTarjeta(D, m.cuenta) || C.esFamilia(m))); }
  function ivaPrefs() { return PREFS().iva || {}; }
  function esIVA(m) { return /^IVA · /.test(m.comercio || ''); }
  function porConfirmar(m) { return /monto estimado|IVA estimado/i.test(m.nota || ''); }
  /** Cobros en dólares que todavía no tienen respuesta de "¿trae IVA aparte?" */
  function preguntasIVA() {
    var p = ivaPrefs(), lim = hoy.getTime() - DIAS_REV * 86400000, vistas = {};
    return D.movimientos.filter(function (m) {
      if (m.fila <= 0 || !m.fecha || new Date(m.fecha).getTime() < lim || !esCobroConIVA(m) || esIVA(m)) return false;
      var k = claveIVA(m); if (!k || p[k] !== undefined || vistas[k]) return false;
      vistas[k] = 1; return true;
    });
  }
  /** Crea la línea "IVA · X" (estimada) para los cobros de comercios marcados con IVA aparte */
  function autoIVA() {
    if (!D) return;
    var p = ivaPrefs(), lim = hoy.getTime() - DIAS_REV * 86400000, hechos = {}, n = 0, ya = [];
    var sv = (revServidor() || {}).iva || {}; Object.keys(sv).concat(Object.keys(revPend.iva || {}), leerJSONSeguro('mf-iva-hechos') || []).forEach(function (k) { hechos[k] = 1; });   // v2.31.0: si borrás un IVA, no se vuelve a crear en ningún aparato
    D.movimientos.forEach(function (m) { if (/^IVA-/.test(m.autorizacion || '')) hechos[m.autorizacion] = 1; });
    D.movimientos.forEach(function (m) {
      if (m.fila <= 0 || !m.fecha || new Date(m.fecha).getTime() < lim || !esCobroConIVA(m) || esIVA(m) || p[claveIVA(m)] !== true) return;
      var aut = 'IVA-' + (m.autorizacion || m.fila);
      if (hechos[aut]) return;
      hechos[aut] = 1; n++; ya.push(aut);
      var sb = sinServidorSobres() ? [] : (SB().porMov[m.fila] || []).filter(function (x) { return x.sobre; });
      var monto = Math.round(m.monto * IVA_TASA * 100) / 100;
      encolar('guardarMovimiento', [{ fila: null, control: null, fecha: new Date(new Date(m.fecha).getTime() + 60000).toISOString(), monto: monto, moneda: m.moneda, tipo: 'Gasto',
        comercio: 'IVA · ' + (nombreSug(nombreBonito(m.comercio)) || 'cobro'), lugar: '', cuenta: m.cuenta, categoria: m.categoria || '', sobre: C.esFamilia(m) ? '' : (sb[0] && sb[0].sobre) || m.sobre || '',
        nota: 'IVA estimado (13%) · se confirma cuando el banco lo aplique', origen: 'Manual', autorizacion: aut, recordarRegla: false }], 'IVA · ' + (m.comercio || 'cobro') + ' · ' + txt(monto, m.moneda));
    });
    if (n) revMarcar('iva', ya);
    if (n) toast('🧾 Anoté ' + n + ' IVA estimado' + (n === 1 ? '' : 's') + '. Confirmalo cuando el banco lo aplique.', 4000);
  }
  /** v2.11.0 (#51): el día del corte, cada compra tasa cero carga su cuota a la tarjeta (fila "Cuota tasa cero") */
  function autoCuotasTC() {
    if (!D || !(D.tasaCero || []).length) return;
    var ya = [], hechos = {}, nuevas = 0, porTj = {};
    var sv = (revServidor() || {}).tc || {}; Object.keys(sv).concat(Object.keys(revPend.tc || {}), leerJSONSeguro('mf-tc-hechos') || []).forEach(function (k) { hechos[k] = 1; });   // v2.31.0: igual en todos los aparatos
    D.movimientos.forEach(function (m) { if (/^TC-/.test(m.autorizacion || '')) hechos[m.autorizacion] = 1; });
    D.cuentas.forEach(function (c) {
      if (c.tipo !== 'Tarjeta de crédito' || !c.diaCorte) return;
      var lim = new Date(hoy.getTime() - 120 * 86400000), fs = c.fechaSaldo ? new Date(c.fechaSaldo) : null;
      var desde = fs && !isNaN(fs) ? (fs > lim ? fs : lim) : new Date(hoy.getTime() - 40 * 86400000);
      C.cuotasAlCorte(D, c, desde, hoy).forEach(function (x) {
        if (hechos[x.aut]) return;
        hechos[x.aut] = 1; ya.push(x.aut); nuevas++;
        var k = c.nombre; porTj[k] = porTj[k] || { n: 0, CRC: 0, USD: 0, corte: x.corte }; porTj[k].n++; porTj[k][x.moneda === 'USD' ? 'USD' : 'CRC'] += x.cuota;
        var f = new Date(x.corte.getFullYear(), x.corte.getMonth(), x.corte.getDate(), 12, 0, 0);
        encolar('guardarMovimiento', [{ fila: null, control: null, fecha: f.toISOString(), monto: x.cuota, moneda: x.moneda, tipo: 'Cuota tasa cero',
          comercio: 'Cuota ' + (x.t.descripcion || 'tasa cero') + ' · ' + x.n + ' de ' + x.meses, lugar: '', cuenta: c.nombre, categoria: '', sobre: '',
          nota: 'Cuota tasa cero cargada al corte (automático)', origen: 'Manual', autorizacion: x.aut, recordarRegla: false }], 'Cuota tasa cero · ' + (x.t.descripcion || '') + ' ' + x.n + '/' + x.meses);
      });
    });
    if (nuevas) {
      revMarcar('tc', ya);
      toast('◷ ' + Object.keys(porTj).map(function (k) { var o = porTj[k]; return 'Corte ' + k + ': ' + o.n + ' cuota' + (o.n === 1 ? '' : 's') + ' tasa cero · ' + dosMon(o); }).join(' · '), 5000);
    }
  }
  function esCuotaTC(m) { return m && m.tipo === 'Cuota tasa cero'; }
  function rvIVA(fila, si) {
    var m = movPorFila(fila); if (!m) return;
    var o = {}; o[claveIVA(m)] = !!si;
    guardarPrefs({ iva: Object.assign({}, ivaPrefs(), o) }, (si ? 'Con IVA aparte: ' : 'Sin IVA aparte: ') + (m.comercio || ''));
    if (si) autoIVA();
    pintar(); toast(si ? '🧾 Listo: a ' + nombreBonito(m.comercio) + ' se le agrega el IVA solo' : 'Listo: ' + nombreBonito(m.comercio) + ' sin IVA aparte', 3000);
  }
  function formIVA() {
    var p = ivaPrefs(), ks = Object.keys(p);
    abrir('<h2>🧾 Cobros con IVA aparte</h2><div class="suave">Servicios del exterior (Netflix, Disney+…) a los que el banco les cobra el IVA en un movimiento aparte. La app anota el IVA estimado sola y vos lo confirmás.</div>' +
      (ks.length ? '<div class="caja sinpad" style="margin-top:10px">' + ks.map(function (k) {
        return '<div class="fila-rep" style="padding:10px 14px"><span>' + esc(k) + '</span><span class="chips" style="flex-wrap:nowrap">' + chipRev('Sí', 'App.ivaCambiar(\'' + q(k) + '\',1)', p[k]) + chipRev('No', 'App.ivaCambiar(\'' + q(k) + '\',0)', !p[k]) + '</span></div>';
      }).join('') + '</div>' : '<div class="caja vacio" style="margin-top:10px">Todavía no hay. La app te pregunta la primera vez que llega un cobro en dólares o de un servicio del exterior (Google, Netflix…).</div>') +
      '<div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cerrar</button></div>');
  }
  function ivaCambiar(k, si) { var o = Object.assign({}, ivaPrefs()); o[k] = !!si; guardarPrefs({ iva: o }, 'IVA aparte: ' + k); formIVA(); }
  // ---- confirmar el monto real (cobro convertido o IVA estimado)
  function formConfirmar(fila) {
    var m = movPorFila(fila); if (!m) return;
    var orig = (m.nota || '').match(/cobro original \$([\d.,]+)/i);
    abrir('<div class="suave chico">' + esc(etiquetaCuenta(m.cuenta)) + ' · ' + fechaCorta(m.fecha) + '</div><h2>Confirmar monto · ' + esc(nombreBonito(m.comercio)) + '</h2>' +
      '<div class="suave">' + (esIVA(m) ? 'Poné el IVA que aparece aplicado en el banco.' : 'Poné el monto en colones que aparece aplicado en el banco' + (orig ? ' (el cobro fue de $' + esc(orig[1]) + ')' : '') + '.') + '</div>' +
      '<label class="campo"><span>Monto real (' + (m.moneda === 'USD' ? '$' : '₡') + ')</span><input id="cf-monto" class="monto" data-dinero inputmode="decimal" value="' + String(m.monto).replace('.', ',') + '"></label>' +
      '<div class="acciones"><button class="btn" onclick="App.guardarConfirmar(' + fila + ')">Confirmar</button><button class="btn sec" onclick="App.cerrar()">Todavía no</button></div>');
  }
  function guardarConfirmar(fila) {
    var m = movPorFila(fila); if (!m) return;
    var nuevo = C.leerNumero(val('cf-monto')); if (!(nuevo > 0)) return toast('Escribí el monto.');
    var nota = String(m.nota || '').replace(/monto estimado/i, 'monto confirmado').replace(/IVA estimado \(13%\) · se confirma cuando el banco lo aplique/i, 'IVA confirmado').replace(/IVA estimado/i, 'IVA confirmado');
    var viejo = m.monto;
    encolar('guardarMovimiento', [{ fila: fila, control: { monto: viejo, fecha: m.fecha, comercio: m.comercio || '' }, fecha: m.fecha, monto: nuevo, moneda: m.moneda, tipo: m.tipo, comercio: m.comercio, lugar: m.lugar, cuenta: m.cuenta,
      categoria: m.categoria, sobre: m.sobre, nota: nota, origen: m.origen, autorizacion: m.autorizacion, recordarRegla: false }], 'Confirmar ' + (m.comercio || '') + ' · ' + txt(nuevo, m.moneda));
    // el sobre: si estaba asignado completo a un solo sobre, se reasigna con el monto real
    if (!sinServidorSobres() && Math.abs(nuevo - viejo) > 0.004) {
      var filas = (SB().porMov[fila] || []), grupos = {}, sobres = {};
      filas.forEach(function (x) { if (x.grupo) grupos[x.grupo] = 1; sobres[x.sobre || ''] = 1; });
      var gs = Object.keys(grupos), ss = Object.keys(sobres);
      if (gs.length === 1 && ss.length === 1 && filas.length === 1) {
        var x0 = filas[0];
        encolar('eliminarGrupoSobres', [gs[0]], 'Ajustar sobre de ' + (m.comercio || ''));
        encolar('guardarSobresMov', [[{ fecha: x0.fecha || fechaSobre(m), sobre: x0.sobre, monto: (x0.monto < 0 ? -1 : 1) * nuevo, tipo: x0.tipo || 'Gasto', movimiento: fila, grupo: grupoNuevo(), nota: m.comercio || '' }]], 'Sobre de ' + (m.comercio || '') + ' con el monto real');
      }
    }
    hecho('✅ Monto confirmado: ' + txt(nuevo, m.moneda));
  }
  // ---- transferencia sin saber si entró o salió
  function transferenciaDudosa(m) {
    if (m.tipo !== 'Transferencia' || C.entraTransferencia(m)) return false;
    if (/^\s*(sali[oó]|sinpe a|d[eé]bito|transferencia a|env[ií]o|pas[oó] a|a\s)/i.test(m.comercio || '')) return false;
    return !!m.cuenta || true;
  }
  function rvDireccion(fila, entra) {
    var m = movPorFila(fila); if (!m) return;
    var base = String(m.comercio || 'Transferencia').replace(/^\s*(entr[oó]|sali[oó])\s*:?\s*/i, '');
    encolar('guardarMovimiento', [{ fila: fila, control: ctlMov(m), fecha: m.fecha, monto: m.monto, moneda: m.moneda, tipo: m.tipo, comercio: (entra ? 'Entró: ' : 'Salió: ') + base, lugar: m.lugar, cuenta: m.cuenta,
      categoria: m.categoria, sobre: m.sobre, nota: m.nota, origen: m.origen, autorizacion: m.autorizacion, recordarRegla: false }], (entra ? 'Entró: ' : 'Salió: ') + base);
    marcarVistos([m]); pintar();
  }
  // ---- disponible de la cuenta principal (como en la app del banco: lo que no está en sobres)
  function disponibleDe(c, sc) {
    sc = sc || C.saldoCuenta(D, c, ORIG());
    if (!sc.vivo || ORIG().principal !== c.nombre || sinServidorSobres() || c.moneda === 'USD') return null;
    var sbH = C.saldosSobres(D, hoy, hoy), enS = sbH.total.CRC, res = sbH.reservadoTotal || 0;
    return { disponible: sc.CRC - enS - res, enSobres: enS, reservado: res, total: sc.CRC };
  }

  // ==================================================================== v2.8.0 · ESPEJO DEL BANCO (sobres como en el BCR)
  function cuentaPrincipal() { return ORIG().principal || ''; }
  /** Una sola vez: quitar las asignaciones viejas de compras con tarjeta (grupos que solo tienen compras con tarjeta) */
  function migrarEspejo() {
    if (!D || sinServidorSobres() || guardado('mf-mig-espejo', '') === '1') return;
    var porFila = {}; D.movimientos.forEach(function (m) { porFila[m.fila] = m; });
    var grupos = {};
    (D.sobresMov || []).forEach(function (x) {
      if (!x.grupo) return;
      var g = grupos[x.grupo] = grupos[x.grupo] || { todas: true, n: 0 };
      var mm = x.movimiento ? porFila[x.movimiento] : null;
      g.n++; if (!(mm && C.esCompraTarjeta(D, mm))) g.todas = false;
    });
    var borrar = Object.keys(grupos).filter(function (k) { return grupos[k].todas; });
    borrar.forEach(function (g) { encolar('eliminarGrupoSobres', [g], 'Quitar asignación vieja de compra con tarjeta'); });
    guardar('mf-mig-espejo', '1');
    if (borrar.length) toast('✉ Quité ' + borrar.length + ' asignación' + (borrar.length === 1 ? '' : 'es') + ' vieja' + (borrar.length === 1 ? '' : 's') + ' de compras con tarjeta. Los sobres ahora son como en el banco.', 6000);
  }
  /** Fila nueva en Movimientos: sacar de un sobre (→ disponible) o meter (← disponible) */
  function filaSobre(tipo, sobre, monto, comercio, fecha, aut, nota, moneda) {
    var m = { fila: null, control: null, fecha: fecha || new Date().toISOString(), monto: Math.round(monto * 100) / 100, moneda: moneda || 'CRC', tipo: tipo, comercio: comercio, lugar: '',
      cuenta: cuentaPrincipal(), categoria: '', sobre: sobre, nota: nota || '', origen: 'Manual', autorizacion: aut || ('SOB-' + grupoNuevo()), recordarRegla: false };
    encolar('guardarMovimiento', [m], comercio + ' · ' + txt(monto, 'CRC'));
    marcarVistos([m]);
    return m;
  }
  function descMov(m) { return m.tipo === 'Pago de tarjeta' ? 'pagar ' + etiquetaCuenta(m.cuenta) : m.tipo === 'Transferencia' ? (nombreBonito(m.comercio) || 'transferencia').replace(/^entr[oó] (a|desde) /i, 'pasar a ') : (nombreBonito(m.comercio) || m.tipo); }
  /** "¿La sacaste de un sobre?" → sacar del sobre + la salida queda pagada con eso */
  function rvSacar(fila, sobre) {
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0]; if (!p) return pintar();
    var m = p.mov, f = new Date(new Date(m.fecha).getTime() - 60000).toISOString();
    var s = filaSobre(C.TIPO_SACAR, sobre, p.falta, 'Sacado del sobre ' + nomSobre(sobre) + ' · para ' + descMov(m), f, 'SAC-' + (m.autorizacion || m.fila));
    encolar('guardarSobresMov', [[{ fecha: fechaSobre(m), sobre: '', monto: -Math.round(p.falta * 100) / 100, tipo: 'Del disponible', movimiento: fila, grupo: grupoNuevo(), nota: 'Con lo sacado de ' + sobre + ' · ' + s.autorizacion }]], 'Salió con lo sacado de ' + sobre);
    marcarVistos([m]); sbMemo = null; pintar(); toast('📤 Sacado de ' + nomSobre(sobre) + ' y anotado el pago', 2500);
  }
  function rvDisponible(fila) {
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0]; if (!p) return pintar();
    var m = p.mov, entra = p.sentido === 'entra';
    encolar('guardarSobresMov', [[{ fecha: fechaSobre(m), sobre: '', monto: (entra ? 1 : -1) * Math.round(p.falta * 100) / 100, tipo: entra ? 'Queda disponible' : 'Del disponible', movimiento: fila, grupo: grupoNuevo(), nota: m.comercio || '' }]], (entra ? 'Queda disponible: ' : 'Del disponible: ') + (m.comercio || m.tipo));
    marcarVistos([m]); sbMemo = null; pintar(); toast(entra ? '🪙 Queda en el disponible' : '🪙 Salió del disponible', 2000);
  }
  /** "¿La metiste a un sobre?" → meter al sobre (fila en Movimientos) + el ingreso queda resuelto */
  function rvMeter(fila, sobre) {
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0]; if (!p) return pintar();
    var m = p.mov, f = new Date(new Date(m.fecha).getTime() + 60000).toISOString();
    var s = filaSobre(C.TIPO_METER, sobre, p.falta, 'Metido al sobre ' + nomSobre(sobre) + ' · de ' + (nombreBonito(m.comercio) || 'ingreso'), f, 'MET-' + (m.autorizacion || m.fila));
    encolar('guardarSobresMov', [[{ fecha: fechaSobre(m), sobre: '', monto: Math.round(p.falta * 100) / 100, tipo: 'Al sobre', movimiento: fila, grupo: grupoNuevo(), nota: 'Metido a ' + sobre + ' · ' + s.autorizacion }]], 'Ingreso metido a ' + sobre);
    marcarVistos([m]); sbMemo = null; pintar(); toast('📥 Metido a ' + nomSobre(sobre), 2000);
  }
  /** Si ya sacaste de un sobre (📤 Sacar) y después sale esa plata, se une sola.
   *  v2.10.0: también con varias sacadas (de varios sobres) que sumen el pago. */
  function sacadasUsadas() {
    var usados = {};
    (D.sobresMov || []).forEach(function (x) { var re = /(SOB-[\w-]+|SAC-[\w-]+)/g, mm; while ((mm = re.exec(x.nota || ''))) usados[mm[1]] = 1; });
    return usados;
  }
  function sacadasLibres(usados, todas) {
    usados = usados || sacadasUsadas();
    return D.movimientos.filter(function (m) { return m.tipo === C.TIPO_SACAR && m.fila > 0 && m.autorizacion && !usados[m.autorizacion] && (todas || /para (pagar|pasar)/i.test(m.comercio || '')); });
  }
  /** Sacadas que pueden ser de este pago: { lista (candidatas), exacta (subconjunto que suma justo) , usar (lo que se propone), suma, falta } */
  function infoSacadas(p, libres, despues) {
    if (!p || p.sentido !== 'sale' || p.mov.fila <= 0) return null;
    var t = new Date(p.mov.fecha).getTime(), mon = p.mov.moneda === 'USD' ? 'USD' : 'CRC';
    // las más cercanas al pago primero (si hay varias combinaciones, gana la de lo sacado justo antes)
    // v2.32.0 (#98): con «despues», también lo sacado hasta 2 días después del pago (cualquier sacada sin usar; solo se sugiere, nunca se une sola)
    var cand = (libres || sacadasLibres(null, despues)).filter(function (x) {
      var tx = new Date(x.fecha).getTime();
      if ((x.moneda === 'USD' ? 'USD' : 'CRC') !== mon) return false;
      var antes = tx <= t + 3600000 && tx >= t - 4 * 86400000 && /para (pagar|pasar)/i.test(x.comercio || '');
      return antes || (despues && tx > t + 3600000 && tx <= t + 2 * 86400000);
    })
      .sort(function (a, b) { return Math.abs(new Date(a.fecha).getTime() - t) - Math.abs(new Date(b.fecha).getTime() - t); });
    if (!cand.length) return null;
    var objetivo = Math.round(p.falta * 100), exactas = [];
    var lim = Math.min(cand.length, 8);
    (function buscar(i, elegidas, suma) {
      if (exactas.length > 1) return;
      if (suma === objetivo && elegidas.length) { exactas.push(elegidas.slice()); return; }
      if (i >= lim || suma > objetivo || elegidas.length >= 4) return;
      elegidas.push(cand[i]); buscar(i + 1, elegidas, suma + Math.round(cand[i].monto * 100)); elegidas.pop();
      buscar(i + 1, elegidas, suma);
    })(0, [], 0);
    var usar;
    if (exactas.length) usar = exactas[0];
    else {   // lo que alcance, de la más grande a la más chica, sin pasarse
      usar = []; var acum = 0;
      cand.slice().sort(function (a, b) { return b.monto - a.monto; }).forEach(function (x) { if (acum + x.monto <= p.falta + 0.004) { usar.push(x); acum += x.monto; } });
      usar.sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); });
    }
    var suma = usar.reduce(function (a, x) { return a + x.monto; }, 0);
    if (!usar.length) return null;
    return { lista: cand, exacta: exactas.length ? exactas[0] : null, unica: exactas.length === 1, usar: usar, suma: Math.round(suma * 100) / 100, falta: Math.round((p.falta - suma) * 100) / 100,
      despues: usar.some(function (x) { return new Date(x.fecha).getTime() > t + 3600000; }) };
  }
  /** Une el pago con esas sacadas; si sobra algo por cubrir: del disponible o de otro sobre */
  function unirSacadas(p, usar, resto) {
    var m = p.mov, suma = usar.reduce(function (a, x) { return a + x.monto; }, 0);
    usar = usar.slice().sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); });
    if (usar.length) {
      var nombres = usar.map(function (x) { return x.sobre; }).join(' + '), auts = usar.map(function (x) { return x.autorizacion; }).join(' ');
      encolar('guardarSobresMov', [[{ fecha: fechaSobre(m), sobre: '', monto: -Math.round(suma * 100) / 100, tipo: 'Del disponible', movimiento: m.fila, grupo: grupoNuevo(), nota: 'Con lo sacado de ' + nombres + ' · ' + auts }]], 'Salió con lo sacado de ' + nombres);
    }
    var falta = Math.round((p.falta - suma) * 100) / 100;
    if (falta > 0.004 && resto) {
      if (resto === 'disponible') encolar('guardarSobresMov', [[{ fecha: fechaSobre(m), sobre: '', monto: -falta, tipo: 'Del disponible', movimiento: m.fila, grupo: grupoNuevo(), nota: m.comercio || '' }]], 'Del disponible: ' + (m.comercio || m.tipo));
      else {
        var s = filaSobre(C.TIPO_SACAR, resto, falta, 'Sacado del sobre ' + nomSobre(resto) + ' · para ' + descMov(m), new Date(new Date(m.fecha).getTime() - 60000).toISOString(), 'SAC-' + (m.autorizacion || m.fila) + '-r');
        encolar('guardarSobresMov', [[{ fecha: fechaSobre(m), sobre: '', monto: -falta, tipo: 'Del disponible', movimiento: m.fila, grupo: grupoNuevo(), nota: 'Con lo sacado de ' + resto + ' · ' + s.autorizacion }]], 'Salió con lo sacado de ' + resto);
      }
    }
    marcarVistos([m]);
  }
  function autoSacado() {
    if (!D || sinServidorSobres()) return;
    var usados = sacadasUsadas(), libres = sacadasLibres(usados);
    if (!libres.length) return;
    var n = 0, pend = SB().pendientes.filter(function (p) { return p.sentido === 'sale' && p.mov.fila > 0; });
    pend.forEach(function (p) {
      var info = infoSacadas(p, libres.filter(function (x) { return !usados[x.autorizacion]; }));
      if (!info || !info.exacta || !info.unica) return;
      // dudas: otro pago pendiente parecido (mismo monto en esos días) → se pregunta en Para revisar
      var t = new Date(p.mov.fecha).getTime();
      if (pend.some(function (q) { return q !== p && Math.abs(q.falta - p.falta) < 0.01 && Math.abs(new Date(q.mov.fecha).getTime() - t) < 4 * 86400000; })) return;
      info.exacta.forEach(function (x) { usados[x.autorizacion] = 1; });
      unirSacadas(p, info.exacta, null); n++;
    });
    if (n) { sbMemo = null; toast('✓ ' + n + ' pago' + (n === 1 ? '' : 's') + ' unido' + (n === 1 ? '' : 's') + ' con lo que sacaste de los sobres', 3500); pintar(); }
  }
  // ---- v2.31.0 (#94): ingreso que ya metiste a un sobre con 📥 Meter (desde el disponible) → se une solo
  function metidasLibres(usados) {
    usados = usados || sacadasUsadas();
    return D.movimientos.filter(function (m) { return m.tipo === C.TIPO_METER && m.fila > 0 && m.autorizacion && !usados[m.autorizacion] && /desde el disponible/i.test(m.comercio || ''); });
  }
  /** Metidas que pueden ser de este ingreso: hechas desde el día antes hasta 4 días después, misma moneda */
  function infoMetidas(p, libres) {
    if (!p || p.sentido !== 'entra' || p.mov.fila <= 0) return null;
    var dia0 = new Date(p.mov.fecha); dia0 = new Date(dia0.getFullYear(), dia0.getMonth(), dia0.getDate() - 1).getTime();
    var t = new Date(p.mov.fecha).getTime(), mon = p.mov.moneda === 'USD' ? 'USD' : 'CRC';
    var cand = (libres || metidasLibres()).filter(function (x) { var tx = new Date(x.fecha).getTime(); return (x.moneda === 'USD' ? 'USD' : 'CRC') === mon && tx >= dia0 && tx <= t + 4 * 86400000; })
      .sort(function (a, b) { return Math.abs(new Date(a.fecha).getTime() - t) - Math.abs(new Date(b.fecha).getTime() - t); });
    if (!cand.length) return null;
    var objetivo = Math.round(p.falta * 100), exactas = [], lim = Math.min(cand.length, 8);
    (function buscar(i, elegidas, suma) {
      if (exactas.length > 1) return;
      if (suma === objetivo && elegidas.length) { exactas.push(elegidas.slice()); return; }
      if (i >= lim || suma > objetivo || elegidas.length >= 4) return;
      elegidas.push(cand[i]); buscar(i + 1, elegidas, suma + Math.round(cand[i].monto * 100)); elegidas.pop();
      buscar(i + 1, elegidas, suma);
    })(0, [], 0);
    var usar;
    if (exactas.length) usar = exactas[0];
    else { usar = []; var acum = 0; cand.slice().sort(function (a, b) { return b.monto - a.monto; }).forEach(function (x) { if (acum + x.monto <= p.falta + 0.004) { usar.push(x); acum += x.monto; } }); }
    if (!usar.length) return null;
    usar.sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); });
    var suma = usar.reduce(function (a, x) { return a + x.monto; }, 0);
    return { exacta: exactas.length ? exactas[0] : null, unica: exactas.length === 1, usar: usar, suma: Math.round(suma * 100) / 100, falta: Math.round((p.falta - suma) * 100) / 100 };
  }
  function unirMetidas(p, usar) {
    var m = p.mov, suma = usar.reduce(function (a, x) { return a + x.monto; }, 0);
    var nombres = usar.map(function (x) { return x.sobre; }).join(' + '), auts = usar.map(function (x) { return x.autorizacion; }).join(' ');
    encolar('guardarSobresMov', [[{ fecha: fechaSobre(m), sobre: '', monto: Math.round(suma * 100) / 100, tipo: 'Al sobre', movimiento: m.fila, grupo: grupoNuevo(), nota: 'Metido a ' + nombres + ' · ' + auts }]], 'Ingreso ya metido a ' + nombres);
    if (Math.round((p.falta - suma) * 100) <= 0) marcarVistos([m]);
    sbMemo = null;
  }
  function autoMetido() {
    if (!D || sinServidorSobres()) return;
    var usados = sacadasUsadas(), libres = metidasLibres(usados);
    if (!libres.length) return;
    var n = 0, pend = SB().pendientes.filter(function (p) { return p.sentido === 'entra' && p.mov.fila > 0; });
    pend.forEach(function (p) {
      var info = infoMetidas(p, libres.filter(function (x) { return !usados[x.autorizacion]; }));
      if (!info || !info.exacta || !info.unica) return;
      var t = new Date(p.mov.fecha).getTime();   // dudas: otro ingreso igual esos días → se pregunta en Para revisar
      if (pend.some(function (q2) { return q2 !== p && Math.abs(q2.falta - p.falta) < 0.01 && Math.abs(new Date(q2.mov.fecha).getTime() - t) < 4 * 86400000; })) return;
      info.exacta.forEach(function (x) { usados[x.autorizacion] = 1; });
      unirMetidas(p, info.exacta); n++;
    });
    if (n) { toast('✓ ' + (n === 1 ? 'Un ingreso ya estaba' : n + ' ingresos ya estaban') + ' en un sobre: lo uní con lo que metiste', 3500); pintar(); }
  }
  function rvMetidas(fila, si) {
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0]; if (!p) return pintar();
    if (!si) { revMarcar('met', [kMov(p.mov)]); return pintar(); }
    var info = infoMetidas(p); if (!info) return pintar();
    unirMetidas(p, info.usar); pintar();
    toast(info.falta > 0.004 ? '✓ Unido. Quedan ' + txt(info.falta, p.mov.moneda) + ' por asignar' : '✓ Listo: ya estaba en ' + info.usar.map(function (x) { return nomSobre(x.sobre); }).join(' + '), 3000);
  }
  function bloqueMetidas(a, info) {
    var f = a.mov.fila;
    return '<div class="rev-q">Después metiste <b>' + txt(info.suma, a.mov.moneda) + '</b> a ' + info.usar.map(function (x) { return '<b>' + esc(nomSobre(x.sobre)) + '</b>'; }).join(' + ') + ' desde el disponible. ¿Era esta plata?' +
      (info.falta > 0.004 ? ' (quedarían ' + txt(info.falta, a.mov.moneda) + ' por asignar)' : '') + '</div><div class="chips">' +
      chipRev('✓ Sí, es eso', 'App.rvMetidas(' + f + ',1)', true) + chipRev('No', 'App.rvMetidas(' + f + ',0)') + '</div>';
  }
  /** Para revisar: respuestas a "Antes sacaste ₡X de N sobres" */
  function rvSacadas(fila, que, resto) {
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0]; if (!p) return pintar();
    var info = infoSacadas(p, null, true);
    if (que === 'no') return rvDisponible(fila);
    if (!info) return pintar();
    if (que === 'si') {
      if (info.falta > 0.004 && !resto) return toast('Elegí de dónde salen los ' + txt(info.falta, 'CRC') + ' que faltan.');
      if (resto === 'otro') return formRestoSacadas(fila);
      unirSacadas(p, info.usar, resto || null);
      sbMemo = null; pintar(); toast('✓ Unido con lo que sacaste de ' + info.usar.map(function (x) { return nomSobre(x.sobre); }).join(' + '), 2500);
    }
  }
  function formRestoSacadas(fila) {
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0]; if (!p) return;
    var info = infoSacadas(p, null, true);
    var sbs = SB().lista.filter(function (s) { return s.moneda !== 'USD' && s.saldo > 0.005; });
    abrir('<h2>¿De qué sobre salen los ' + txt(info.falta, 'CRC') + '?</h2><div class="suave">El resto del pago (' + esc(nombreBonito(p.mov.comercio) || p.mov.tipo) + ').</div><div class="caja sinpad" style="margin-top:10px">' +
      sbs.map(function (s) { return '<button class="item" onclick="App.cerrar();App.rvSacadas(' + fila + ',\'si\',\'' + q(s.nombre) + '\')"><span class="cuerpo"><span class="nombre" style="display:block">✉ ' + esc(nomSobre(s.nombre)) + '</span><span class="det" style="display:block">tiene ' + txt(s.saldo, 'CRC') + '</span></span></button>'; }).join('') +
      '</div><div class="acciones"><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
  }
  function bloqueSacadas(a, info) {
    var m = a.mov, f = m.fila, n = info.usar.length, sb = {};
    var lista = '<div class="sac-lista">' + info.usar.map(function (x) { return '<div class="fila chico"><span>📤 ' + esc(nomSobre(x.sobre)) + ' <span class="suave">· ' + fechaCorta(x.fecha).replace(/ \d{4}$/, '') + (hora(x.fecha) ? ' ' + hora(x.fecha) : '') + '</span></span><b>' + txt(x.monto, 'CRC') + '</b></div>'; }).join('') +
      '<div class="fila chico sac-tot"><span>' + (info.falta > 0.004 ? 'Sacado' : 'Total sacado') + '</span><b>' + txt(info.suma, 'CRC') + '</b></div>' +
      (info.falta > 0.004 ? '<div class="fila chico acento"><span>Falta</span><b>' + txt(info.falta, 'CRC') + '</b></div>' : '') + '</div>';
    if (info.falta > 0.004) return '<div class="rev-q">Sacaste <b>' + txt(info.suma, 'CRC') + ' de ' + n + ' sobre' + (n === 1 ? '' : 's') + '</b>; el pago fue de ' + txt(a.p.falta, m.moneda) + '.</div>' + lista +
      '<div class="suave chico">¿Y los ' + txt(info.falta, 'CRC') + ' que faltan?</div><div class="chips">' + chipRev('🪙 Del disponible', 'App.rvSacadas(' + f + ',\'si\',\'disponible\')', true) + chipRev('📤 De otro sobre…', 'App.rvSacadas(' + f + ',\'si\',\'otro\')') + chipRev('No era para este pago', 'App.rvSacadasNo(' + f + ')') + '</div>';
    return '<div class="rev-q">' + (info.despues ? 'Después sacaste' : 'Antes sacaste') + ' <b>' + txt(info.suma, 'CRC') + ' de ' + n + ' sobre' + (n === 1 ? '' : 's') + '</b>. ¿Es para este pago?</div>' + lista +
      '<div class="chips">' + chipRev('✓ Sí, es eso', 'App.rvSacadas(' + f + ',\'si\')', true) + chipRev('✉ Varios sobres…', 'App.formVariosSale(' + f + ')') + chipRev('No era para este pago', 'App.rvSacadasNo(' + f + ')') + chipRev('🪙 No, del disponible', 'App.rvSacadas(' + f + ',\'no\')') + '</div>';
  }
  // ---- v2.32.0 (#98 A): una salida (SINPE, pago…) que sacaste de VARIOS sobres
  var VS = null;
  function formVariosSale(fila) {
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === fila; })[0]; if (!p) return pintar();
    var m = p.mov, mon = m.moneda === 'USD' ? 'USD' : 'CRC', sug = sugerirSobres(m, 'sale');
    var sbs = SB().lista.filter(function (s) { return (s.moneda === 'USD' ? 'USD' : 'CRC') === mon; })
      .sort(function (a, b) { var ia = sug.indexOf(a.nombre), ib = sug.indexOf(b.nombre); if (ia < 0) ia = 99; if (ib < 0) ib = 99; return ia - ib || b.saldo - a.saldo; });
    VS = { fila: fila, falta: p.falta, mon: mon, sobres: sbs.map(function (s) { return s.nombre; }) };
    abrir('<h2>¿De qué sobres salió?</h2><div class="suave">' + esc(nombreBonito(m.comercio) || m.tipo) + ' · ' + txt(p.falta, mon) + '. Poné cuánto sacaste de cada sobre; lo que falte sale del disponible.</div>' +
      '<div id="vs-barra" class="caja" style="margin:10px 0;padding:10px 12px"></div>' +
      '<div class="caja sinpad">' + sbs.map(function (s, i) {
        return '<div class="item" style="gap:10px"><span class="cuerpo"><span class="nombre" style="display:block">✉ ' + esc(nomSobre(s.nombre)) + '</span><span class="det" style="display:block">tiene ' + txt(s.saldo, mon) + '</span></span>' +
          '<input id="vs-' + i + '" data-dinero class="monto" inputmode="decimal" placeholder="0" style="width:120px;text-align:right" oninput="App.vsSuma()" onfocus="App.vsFoco(' + i + ')"></div>';
      }).join('') + '</div>' +
      '<div class="acciones"><button class="btn" id="vs-ok" onclick="App.guardarVariosSale()">Guardar</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>');
    vsSuma();
  }
  function vsMontos() { return VS.sobres.map(function (n, i) { var e = $('vs-' + i); return e ? Math.max(0, C.leerNumero(e.value) || 0) : 0; }); }
  /** Al tocar un sobre vacío: se llena solo con lo que falta (la «última» se completa sola) */
  function vsFoco(i) {
    var e = $('vs-' + i); if (!e || String(e.value).trim()) return;
    var ms = vsMontos(), suma = ms.reduce(function (a, x) { return a + x; }, 0), resto = Math.round((VS.falta - suma) * 100) / 100;
    if (resto > 0.004 && suma > 0) { e.value = String(resto).replace('.', ','); e.dispatchEvent(new Event('input', { bubbles: true })); vsSuma(); }
  }
  function vsSuma() {
    if (!VS) return;
    var ms = vsMontos(), suma = Math.round(ms.reduce(function (a, x) { return a + x; }, 0) * 100) / 100, resto = Math.round((VS.falta - suma) * 100) / 100, b = $('vs-barra');
    if (!b) return;
    var pct = Math.max(0, Math.min(100, VS.falta ? suma / VS.falta * 100 : 0));
    b.innerHTML = '<div class="fila chico"><span>De los sobres</span><b>' + txt(suma, VS.mon) + ' de ' + txt(VS.falta, VS.mon) + '</b></div><div class="barra" style="margin:6px 0"><i style="width:' + pct + '%"></i></div>' +
      (resto < -0.004 ? '<div class="chico rojo">Te pasaste por ' + txt(-resto, VS.mon) + '</div>' : resto > 0.004 ? '<div class="chico suave">' + txt(resto, VS.mon) + ' salen del disponible</div>' : '<div class="chico verde">Listo ✓ todo sale de los sobres</div>');
    var ok = $('vs-ok'); if (ok) ok.disabled = resto < -0.004 || suma < 0.005;
  }
  function guardarVariosSale() {
    if (!VS) return;
    var p = SB().pendientes.filter(function (x) { return x.mov.fila === VS.fila; })[0]; if (!p) { cerrar(); return pintar(); }
    var m = p.mov, ms = vsMontos(), suma = Math.round(ms.reduce(function (a, x) { return a + x; }, 0) * 100) / 100;
    if (suma < 0.005) return toast('Poné cuánto sacaste de al menos un sobre.');
    if (suma > p.falta + 0.004) return toast('Te pasaste por ' + txt(suma - p.falta, VS.mon) + '.');
    var f = new Date(new Date(m.fecha).getTime() - 60000).toISOString(), usar = [];
    VS.sobres.forEach(function (n, i) {
      if (ms[i] < 0.005) return;
      usar.push(filaSobre(C.TIPO_SACAR, n, ms[i], 'Sacado del sobre ' + nomSobre(n) + ' · para ' + descMov(m), f, 'SAC-' + (m.autorizacion || m.fila) + '-v' + i, '', VS.mon));
    });
    unirSacadas(p, usar, suma < p.falta - 0.004 ? 'disponible' : null);
    cerrar(); sbMemo = null; pintar();
    toast('📤 Sacado de ' + usar.map(function (x) { return nomSobre(x.sobre); }).join(' + ') + (suma < p.falta - 0.004 ? ' · el resto del disponible' : ''), 3000);
    VS = null;
  }
  /** "No era para este pago": vuelve a la pregunta normal de sobres */
  var sacadasNo = {};
  function rvSacadasNo(fila) { sacadasNo[fila] = 1; pintar(); }
  // ---- Sacar / Meter desde la pantalla del sobre
  var SM = null;
  function formSacarMeter(dir, op, para) {
    var s = sobreInfo(SOB.nombre); if (!s) return;
    var montoPrev = (op || para !== undefined) && $('sm-monto') ? val('sm-monto') : '';   // v2.16 (#63): al abrir de nuevo empieza en cero
    if (!SM || SM.dir !== dir) SM = { dir: dir, op: dir < 0 ? 'disponible' : 'disponible', para: '' };
    if (op) SM.op = op; if (para !== undefined) SM.para = para;
    var mon = s.moneda === 'USD' ? 'USD' : 'CRC', sb = SB();
    var otrosS = sb.lista.filter(function (x) { return x.nombre !== s.nombre && x.moneda === s.moneda; });
    var tjs = D.cuentas.filter(function (c) { return c.activa && c.tipo === 'Tarjeta de crédito'; }).map(function (c) { return c.nombre; });
    var ctas = cuentasAhorro().filter(function (c) { return (c.moneda === 'USD' ? 'USD' : 'CRC') === mon; }).map(function (c) { return c.nombre; }).filter(function (n) { return n !== cuentaPrincipal(); });
    var pend = sb.pendientes.filter(function (p) { return p.sentido === 'entra' && (p.mov.moneda === 'USD' ? 'USD' : 'CRC') === mon; });
    var bloque = function (k, tit, det, extra, apagado) {
      return '<div class="op-g' + (SM.op === k ? ' on' : '') + (apagado ? ' apagado' : '') + '" role="button" tabindex="0" onclick="' + (apagado ? '' : 'App.formSacarMeter(' + dir + ',\'' + k + '\')') + '"><b>' + tit + '</b><span>' + det + '</span>' + (SM.op === k && extra ? '<div class="op-x" onclick="event.stopPropagation()">' + extra + '</div>' : '') + '</div>';
    };
    var chipsPara = '<div class="chips" style="flex-wrap:wrap;gap:6px">' + tjs.map(function (n) { return chipRev('💳 Pagar ' + esc(n), 'App.formSacarMeter(-1,\'disponible\',\'pagar ' + q(n) + '\')', SM.para === 'pagar ' + n); }).join('') +
      ctas.map(function (n) { return chipRev('🏦 Pasar a ' + esc(n), 'App.formSacarMeter(-1,\'disponible\',\'pasar a ' + q(n) + '\')', SM.para === 'pasar a ' + n); }).join('') +
      chipRev('Solo dejarlo disponible', 'App.formSacarMeter(-1,\'disponible\',\'\')', !SM.para) + '</div>';
    var selS = '<select id="sm-sobre">' + otrosS.map(function (x) { return '<option value="' + esc(x.nombre) + '">' + esc(nomSobre(x.nombre)) + ' · ' + txt(x.saldo, x.moneda) + '</option>'; }).join('') + '</select>';
    var selM = '<select id="sm-mov" onchange="App.smMov()">' + pend.map(function (p) { return '<option value="' + p.mov.fila + '">' + esc((nombreBonito(p.mov.comercio) || p.mov.tipo) + ' · ' + fechaCorta(p.mov.fecha).replace(/ \d{4}$/, '') + ' · ' + txt(p.falta, mon)) + '</option>'; }).join('') + '</select>';
    var h = '<h2>' + (dir < 0 ? '📤 Sacar de' : '📥 Meter a') + ' «' + esc(nomSobre(s.nombre)) + '»</h2>' + lineaDisponible(s, dir < 0 ? 'App.smTodo()' : '') + '<div class="suave">' + (dir < 0 ? 'Igual que en la app del banco: sale del sobre y queda disponible en ' + esc(cuentaPrincipal() || 'la cuenta') + '.' : 'Igual que en la app del banco: sale del disponible y queda en el sobre.') + '</div>' +
      '<label class="campo"><span>Monto</span><input id="sm-monto" class="monto" data-dinero inputmode="decimal" placeholder="0" value="' + esc(montoPrev) + '" oninput="App.smBoton()"></label>' +
      (dir < 0 ? bloque('disponible', '🪙 Al disponible', '¿Para qué es? (opcional: así se une solo cuando llegue el pago o la transferencia)', chipsPara) +
          bloque('sobre', '⇄ A otro sobre', 'Mover de este sobre a otro', selS, !otrosS.length)
        : bloque('disponible', '🪙 Desde el disponible', 'Plata que ya está en la cuenta', '') +
          bloque('mov', '💰 De un ingreso por asignar', pend.length ? pend.length + ' por asignar' : 'No hay ingresos por asignar', selM, !pend.length) +
          bloque('sobre', '⇄ Desde otro sobre', 'Mover de otro sobre a este', selS, !otrosS.length)) +
      '<div class="acciones"><button class="btn" id="sm-ok" onclick="App.guardarSacarMeter()">' + (dir < 0 ? 'Sacar' : 'Meter') + '</button><button class="btn sec" onclick="App.cerrar()">Cancelar</button></div>';
    abrir(h); smBoton();
  }
  function smMov() { var f = Number(val('sm-mov')), p = SB().pendientes.filter(function (x) { return x.mov.fila === f; })[0]; if (p && $('sm-monto')) $('sm-monto').value = String(Math.round(p.falta * 100) / 100).replace('.', ','); smBoton(); }
  function smBoton() { var b = $('sm-ok'), v = C.leerNumero(val('sm-monto')); if (b && SM) b.textContent = (SM.dir < 0 ? 'Sacar ' : 'Meter ') + (v ? txt(v, (sobreInfo(SOB.nombre) || {}).moneda || 'CRC') : ''); }
  function guardarSacarMeter() {
    var s = sobreInfo(SOB.nombre), monto = C.leerNumero(val('sm-monto'));
    if (!s) return; if (!monto || monto <= 0) return toast('Escribí el monto.');
    var yo = s.nombre, g = grupoNuevo(), f = new Date().toISOString();
    if (SM.op === 'sobre') {
      var otro = val('sm-sobre'); if (!otro || otro === yo) return toast('Elegí otro sobre.');
      var de = SM.dir < 0 ? yo : otro, a = SM.dir < 0 ? otro : yo, nota = 'De ' + de + ' a ' + a;
      encolar('guardarSobresMov', [[{ fecha: f, sobre: de, monto: -monto, tipo: 'Mover', grupo: g, nota: nota }, { fecha: f, sobre: a, monto: monto, tipo: 'Mover', grupo: g, nota: nota }]], 'Mover ' + de + ' → ' + a + ' · ' + txt(monto, s.moneda));
      return hecho('⇄ Movido ' + txt(monto, s.moneda) + (SM.dir < 0 ? ' a ' + nomSobre(otro) : ' desde ' + nomSobre(otro)));
    }
    if (SM.op === 'mov') {
      var fl = Number(val('sm-mov')), p = SB().pendientes.filter(function (x) { return x.mov.fila === fl; })[0];
      if (!p) return toast('Elegí el ingreso.');
      if (monto > p.falta + 0.005) return toast('A ese ingreso solo le faltan ' + txt(p.falta, s.moneda) + '.');
      encolar('guardarSobresMov', [[{ fecha: fechaSobre(p.mov), sobre: yo, monto: monto, tipo: 'Ingreso', movimiento: fl, grupo: g, nota: p.mov.comercio || '' }]], 'Ingreso → ' + yo + ' · ' + txt(monto, s.moneda));
      return hecho('📥 ' + txt(monto, s.moneda) + ' a ' + nomSobre(yo));
    }
    if (SM.dir < 0) filaSobre(C.TIPO_SACAR, yo, monto, 'Sacado del sobre ' + nomSobre(yo) + (SM.para ? ' · para ' + SM.para : ''), f);
    else filaSobre(C.TIPO_METER, yo, monto, 'Metido al sobre ' + nomSobre(yo) + ' · desde el disponible', f);
    hecho(SM.dir < 0 ? '📤 Sacaste ' + txt(monto, 'CRC') + ' de ' + nomSobre(yo) + (SM.para ? '. Cuando llegue el movimiento de ' + SM.para + ', se une solo.' : '. Queda disponible.') : '📥 Metiste ' + txt(monto, 'CRC') + ' a ' + nomSobre(yo));
  }

  // ==================================================================== v2.10.0 · CALCULADORA RÁPIDA (flotante)
  /** ¿El texto es una operación? (un signo + − × ÷ * / x después del primer número) */
  function esOperacion(t) { return /\d\s*[+\-−×x*÷\/]\s*[\d(]/i.test(String(t || '').replace(/^\s*[-−]/, '')); }
  /** Calcula "10.000+5.000−329", "13,99*505", "1500/3", "20000-10%" sin eval. Devuelve número o null. */
  function calcular(expr) {
    var t = String(expr || '').replace(/−/g, '-').replace(/[×x*]/gi, '*').replace(/[÷\/]/g, '/').replace(/\s+/g, '');
    if (!t) return null;
    var toks = [], re = /(\d[\d.,]*%?)|([+\-*/])/g, m, ult = 0;
    while ((m = re.exec(t))) { if (m.index !== ult) return null; ult = re.lastIndex; toks.push(m[1] ? { n: m[1] } : { o: m[2] }); }
    if (ult !== t.length || !toks.length) return null;
    // números (con % = porcentaje del resultado anterior en + y −, o /100 en * y /)
    var vals = [], ops = [], neg = false, acum = null;
    for (var i = 0; i < toks.length; i++) {
      var k = toks[i];
      if (k.o) { if (!vals.length && k.o === '-' && !neg) { neg = true; continue; } if (vals.length === ops.length) return null; ops.push(k.o); continue; }
      var pct = /%$/.test(k.n), v = C.leerNumero(k.n.replace('%', ''));
      if (v === null) return null;
      if (neg) { v = -v; neg = false; }
      if (pct) { var op = ops[ops.length - 1]; v = (op === '+' || op === '-') && vals.length ? evaluar(vals.slice(), ops.slice(0, -1)) * v / 100 : v / 100; }
      vals.push(v);
    }
    if (vals.length !== ops.length + 1) return null;
    var r = evaluar(vals, ops);
    return isFinite(r) ? Math.round(r * 100) / 100 : null;
  }
  function evaluar(vals, ops) {
    vals = vals.slice(); ops = ops.slice();
    for (var i = 0; i < ops.length; i++) if (ops[i] === '*' || ops[i] === '/') { vals.splice(i, 2, ops[i] === '*' ? vals[i] * vals[i + 1] : vals[i] / vals[i + 1]); ops.splice(i, 1); i--; }
    var r = vals[0]; for (var j = 0; j < ops.length; j++) r = ops[j] === '+' ? r + vals[j + 1] : r - vals[j + 1];
    return r;
  }
  function numTexto(n) { var neg = n < 0; n = Math.abs(n); var e = Math.floor(n), d = Math.round((n - e) * 100); if (d === 100) { e++; d = 0; } return (neg ? '−' : '') + String(e).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + ('0' + d).slice(-2) : ''); }
  function pistaCalc(c) {
    var r = calcular(c.value), p = c.parentNode && c.parentNode.querySelector('.calc-pista');
    if (!p && c.parentNode) { p = document.createElement('span'); p.className = 'calc-pista'; c.parentNode.appendChild(p); }
    if (p) p.textContent = r === null ? '' : '= ' + numTexto(r);
  }
  document.addEventListener('focusout', function (e) {
    var c = e.target; if (!c || !c.hasAttribute || !c.hasAttribute('data-dinero') || !esOperacion(c.value)) return;
    var r = calcular(c.value), p = c.parentNode && c.parentNode.querySelector('.calc-pista');
    if (r !== null) { c.value = formatoMonto(String(r).replace('.', ',')); c.dispatchEvent(new Event('change', { bubbles: true })); try { c.dispatchEvent(new Event('input', { bubbles: true })); } catch (x) { /* nada */ } toast('🧮 = ' + numTexto(r), 1800); }
    if (p) p.remove();
  }, true);
  // ---- botón flotante + panel
  var CALC = { expr: '', hist: [], ultMonto: null, abierta: false };
  try { CALC.hist = JSON.parse(guardado('mf-calc-hist', '[]')) || []; CALC.expr = guardado('mf-calc-expr', '') || ''; } catch (e) { CALC.hist = []; }
  document.addEventListener('focusin', function (e) { var c = e.target; if (c && c.hasAttribute && c.hasAttribute('data-dinero')) CALC.ultMonto = c; });
  // v2.34.0 (#100): la 🧮 ya no va en el encabezado; queda solo la chiquita al lado de cada monto en las ventanas (y en el «+»).
  function montarCalc() {
    var b = document.getElementById('calc-btn'); if (b) b.remove();
    if (!D) { cerrarCalc(); return; }
  }
  /** 🧮 chiquita al lado de cada monto de una ventana (y del monto del "+") */
  function calcMini(raiz) {
    if (!raiz) return;
    Array.prototype.forEach.call(raiz.querySelectorAll('label.campo > input[data-dinero]:not([readonly])'), function (inp) {
      if (inp.nextElementSibling && inp.nextElementSibling.classList.contains('calc-mini')) return;
      inp.classList.add('con-calc');
      inp.insertAdjacentHTML('afterend', '<button type="button" class="calc-mini" aria-label="Calculadora para este monto" onclick="App.calcPara(this,event)">' + ICO_CALC + '</button>');
      if (inp.parentElement) inp.parentElement.classList.add('calc-rel');
    });
    var rm = raiz.querySelector('#rp-monto');
    if (rm && !raiz.querySelector('.calc-mini.rap')) rm.insertAdjacentHTML('afterend', '<button type="button" class="calc-mini rap" aria-label="Calculadora para el monto" onclick="App.calcPara(this,event)">' + ICO_CALC + '</button>');
  }
  function calcPara(b, e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    var c = b.classList.contains('rap') ? document.getElementById('rp-monto') : b.previousElementSibling;
    if (c) CALC.ultMonto = c;
    var v = c && c.id === 'rp-monto' ? montoRapido() : c ? C.leerNumero(c.value) : 0;
    if (v && !CALC.abierta) { CALC.expr = String(v).replace('.', ','); guardar('mf-calc-expr', CALC.expr); }
    abrirCalc();
  }
  var tDormir = null;
  function dormirCalc() { clearTimeout(tDormir); }
  function alternarCalc() { if (CALC.abierta) cerrarCalc(); else abrirCalc(); }
  function abrirCalc() {
    CALC.abierta = true; document.body.classList.add('calc-abierta');
    var p = document.getElementById('calc-panel');
    if (!p) { p = document.createElement('div'); p.id = 'calc-panel'; document.body.appendChild(p); }
    pintarCalc();
  }
  function cerrarCalc() { CALC.abierta = false; document.body.classList.remove('calc-abierta'); var p = document.getElementById('calc-panel'); if (p) p.remove(); dormirCalc(); }
  function montoVisible() {
    var vis = function (c) { return c && document.body.contains(c) && c.offsetParent !== null; };
    if (vis(CALC.ultMonto)) return CALC.ultMonto;
    var rm = document.getElementById('rp-monto');   // v2.19 (#72): el monto del "+" (no es un campo de texto: es el visor de su teclado)
    return vis(rm) && $('velo').classList.contains('abierto') ? rm : null;
  }
  function nombreCampo(c) {
    if (c.id === 'rp-monto') return 'Monto';
    var l = c.closest('label'), sp = l && l.querySelector('span');
    if (!sp && c.parentElement) sp = c.parentElement.querySelector('span');   // filas del reparto: el nombre del sobre
    var t = sp ? sp.textContent.replace(/\s*\(.*\)$/, '').replace(/AJUSTE$/, '').trim() : '';
    return t || 'Monto';
  }
  function pintarCalc() {
    var p = document.getElementById('calc-panel'); if (!p) return;
    var r = calcular(CALC.expr), campo = montoVisible();
    var teclas = [['C', 'calc-c'], ['⌫', 'calc-op'], ['%', 'calc-op'], ['÷', 'calc-op'], ['7'], ['8'], ['9'], ['×', 'calc-op'], ['4'], ['5'], ['6'], ['−', 'calc-op'], ['1'], ['2'], ['3'], ['+', 'calc-op'], ['00'], ['0'], [','], ['=', 'calc-eq']];
    p.innerHTML = '<button class="calc-asa" onclick="App.cerrarCalc()" aria-label="Bajar la calculadora"><i></i></button><div class="calc-cab"><span class="calc-tit">' + ICO_CALC + ' Calculadora</span><span><button onclick="App.calcHist()" aria-label="Historial">↺</button><button onclick="App.cerrarCalc()" aria-label="Cerrar">✕</button></span></div>' +
      '<div class="calc-expr">' + esc(CALC.expr.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−') || ' ') + '</div><div class="calc-res">' + (r === null ? (CALC.expr ? '…' : '0') : numTexto(r)) + '</div>' +
      (CALC.verHist ? '<div class="calc-hist">' + (CALC.hist.length ? CALC.hist.map(function (h, i) { return '<button onclick="App.calcUsarHist(' + i + ')"><span>' + esc(h.e) + '</span><b>' + numTexto(h.r) + '</b></button>'; }).join('') : '<div class="suave chico">Todavía no hay cuentas.</div>') + '</div>' :
        '<div class="calc-teclas">' + teclas.map(function (t) { return '<button class="' + (t[1] || '') + '" onclick="App.calcTecla(\'' + t[0] + '\')">' + t[0] + '</button>'; }).join('') + '</div>') +
      (campo && r !== null ? '<button class="calc-usar" onclick="App.calcUsar()">Usar ' + numTexto(r) + ' en “' + esc(nombreCampo(campo)) + '”</button>' :
        '<div class="calc-pie"><button onclick="App.calcCopiar()">📋 Copiar</button><button onclick="App.calcHist()">↺ Historial</button></div>');
  }
  function calcTecla(k) {
    var e = CALC.expr;
    if (k === 'C') e = '';
    else if (k === '⌫') e = e.slice(0, -1);
    else if (k === '=') { var r = calcular(e); if (r !== null) { CALC.hist.unshift({ e: e.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−'), r: r }); CALC.hist = CALC.hist.slice(0, 10); guardar('mf-calc-hist', JSON.stringify(CALC.hist)); e = String(r).replace('.', ','); } }
    else if ('+−×÷'.indexOf(k) >= 0) { var o = { '+': '+', '−': '-', '×': '*', '÷': '/' }[k]; e = /[+\-*/]$/.test(e) ? e.slice(0, -1) + o : (e || (k === '−' ? '' : '0')) + o; }
    else if (k === '%') { if (/\d$/.test(e)) e += '%'; }
    else if (k === ',') { var ult = e.split(/[+\-*/]/).pop(); if (ult.indexOf(',') < 0) e += (/\d$/.test(e) ? '' : '0') + ','; }
    else e += k;
    CALC.expr = e; CALC.verHist = false; guardar('mf-calc-expr', e); pintarCalc();
  }
  function calcUsar() {
    var c = montoVisible(), r = calcular(CALC.expr); if (!c || r === null) return;
    if (c.id === 'rp-monto') {   // v2.19 (#72): el monto del "+"
      rap.monto = montoTeclado(Math.abs(r)); pintarRapido();
      toast('✓ ' + numTexto(Math.abs(r)) + ' en Monto', 1800); cerrarCalc(); return;
    }
    c.value = formatoMonto(String(Math.abs(r)).replace('.', ','));
    c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true }));
    toast('✓ ' + numTexto(Math.abs(r)) + ' en ' + nombreCampo(c), 1800); cerrarCalc();
  }
  function calcCopiar() { var r = calcular(CALC.expr); if (r === null) return; navigator.clipboard.writeText(String(r).replace('.', ',')).then(function () { toast('📋 Copiado: ' + numTexto(r), 1500); }, function () { toast('No se pudo copiar'); }); }
  function calcHist() { CALC.verHist = !CALC.verHist; pintarCalc(); }
  function calcUsarHist(i) { var h = CALC.hist[i]; if (!h) return; CALC.expr = String(h.r).replace('.', ','); CALC.verHist = false; pintarCalc(); }

  return {
    rvSacar: rvSacar, rvDisponible: rvDisponible, rvMetidas: rvMetidas, formVariosSale: formVariosSale, vsSuma: vsSuma, vsFoco: vsFoco, guardarVariosSale: guardarVariosSale, rvMeter: rvMeter, formSacarMeter: formSacarMeter, smMov: smMov, smBoton: smBoton, guardarSacarMeter: guardarSacarMeter,
    rvIVA: rvIVA, formIVA: formIVA, ivaCambiar: ivaCambiar, formConfirmar: formConfirmar, guardarConfirmar: guardarConfirmar, rvDireccion: rvDireccion,
    rvSobre: rvSobre, rvRepartir: rvRepartir, rvOrigen: rvOrigen, rvCategoria: rvCategoria, rvTodoBien: rvTodoBien, rvRaro: rvRaro, rvCubrir: rvCubrir,
    formOrigenPlata: formOrigenPlata, guardarOrigenPlata: guardarOrigenPlata,
    verSobre: verSobre, sobreFiltro: sobreFiltro, irListaSobre: irListaSobre, editarSobre: editarSobre, verSobreMov: verSobreMov, deshacerSobreMov: deshacerSobreMov, formCargarSobre: formCargarSobre, cgMov: cgMov, cgBoton: cgBoton, guardarCargar: guardarCargar,
    formCuadrar: formCuadrar, cuadrarVista: cuadrarVista, guardarCuadrar: guardarCuadrar, formOrigenes: formOrigenes, guardarOrigenes: guardarOrigenes, verCuentaMov: verCuentaMov, cmFiltro: cmFiltro, rgMes: rgMes, rgDia: rgDia, rgAplicar: rgAplicar, movPer: movPer,
    iniciar: iniciar, ir: ir, cambiarMes: cambiarMes, cerrar: cerrar,
    buscar: function (v) { filtro.q = v; pintarLista(); },
    chip: function (c) { filtro.chip = c; pintar(); },
    historial: function () { verTodoHistorial = !verTodoHistorial; pintar(); },
    formMovimiento: formMovimiento, monedaDeCuenta: monedaDeCuenta, guardarMov: guardarMov, borrarMov: borrarMov, negCambiar: negCambiar, negEfectivo: negEfectivo, negIgual: negIgual, pintarQuedaForm: pintarQuedaForm,
    formTasaCero: formTasaCero, cuotaTC: cuotaTC, guardarTC: guardarTC,
    formCuenta: formCuenta, guardarCta: guardarCta, formSobre: formSobre, guardarSob: guardarSob,
    formPago: formPago, guardarPago: guardarPago, formTBP: formTBP, guardarTBP: guardarTBP, traerTBP: traerTBP, flotListo: flotListo, verPagoPr: verPagoPr, copiarPagoPr: copiarPagoPr, icoGrid: icoGrid, icoElegir: icoElegir, icoBuscar: icoBuscar, icoOtro: icoOtro,   // v2.25.0
   
    smTodo: smTodo, mvDisp: mvDisp, mvTodo: mvTodo, rvTCNo: rvTCNo, formNuevaTC: formNuevaTC, ntPrimera: ntPrimera, ntCuota: ntCuota, guardarNuevaTC: guardarNuevaTC, formReleer: formReleer, releer: releer,   // v2.24.0
    revisarCorreos: revisarCorreos,
    verNuevas: verNuevas, cerrarNuevas: cerrarNuevas,
    formBancos: formBancos, formBanco: formBanco, guardarBancoApp: guardarBancoApp, bancoActivo: bancoActivo, quitarBancoApp: quitarBancoApp,
    formRecurrentes: formRecurrentes, formRecurrente: formRecurrente, guardarRecurrenteApp: guardarRecurrenteApp, recurrenteActivo: recurrenteActivo, borrarRecurrenteApp: borrarRecurrenteApp,
    formMisSobres: formMisSobres, archivarSobreApp: archivarSobreApp, eliminarSobreApp: eliminarSobreApp, avisoSobreIgual: avisoSobreIgual, archivarFondoApp: archivarFondoApp,
    formTipoCambio: formTipoCambio, guardarTipoCambioApp: guardarTipoCambioApp, formConexionGoogle: formConexionGoogle,
    tema: setTema, temaAuto: setTemaAuto, letra: setLetra, privado: setPrivado,
    formRapido: formRapido, rapTecla: rapTecla, rapTipo: rapTipo, rapMoneda: rapMoneda, rapCuenta: rapCuenta, rapFrecuente: rapFrecuente, rapDetalles: rapDetalles, rapGuardar: rapGuardar, rapPegar: rapPegar,
    leerMensajeBanco: leerMensajeBanco, formAcciones: formAcciones, formInicio: formInicio, moverWidget: moverWidget, alternarWidget: alternarWidget, restaurarInicio: restaurarInicio,
    vistaTC: setVistaTC, agregarSubSAFI: agregarSubSAFI, elegirArchivo: elegirArchivo, guardarComprobante: guardarComprobante, difFondo: difFondo, guardarEstadoFondos: guardarEstadoFondos, formSaldoTarjeta: formSaldoTarjeta, guardarSaldoTarjeta: guardarSaldoTarjeta, cobrar: cobrar, noCobro: noCobro, formDeuda: formDeuda, formPagoDeuda: formPagoDeuda, pdElegir: pdElegir, pdAplicar: pdAplicar, waCobro: waCobro, waCobroTodos: waCobroTodos, copiarCobro: copiarCobro, formAbono: formAbono, formAbonoPersona: formAbonoPersona, abMoneda: abMoneda, guardarAbono: guardarAbono, formDividir: formDividir, formCuentaG: formCuentaG, formImagenSuelta: formImagenSuelta, imgYo: imgYo, formCobrarCuenta: formCobrarCuenta, waCuenta: waCuenta, copiarCuenta: copiarCuenta, formImagenCuenta: formImagenCuenta, imgQuien: imgQuien, imgOp: imgOp, imgCompartir: imgCompartir, formDivSel: formDivSel, dgGrupo: dgGrupo, dgGuardar: dgGuardar, formSumarCuenta: formSumarCuenta, smMarcar: smMarcar, smGuardar: smGuardar, dvT: dvT, dvYo: dvYo, dvModo: dvModo, dvQuien: dvQuien, dvOtro: dvOtro, dvAgregar: dvAgregar, dvMonto: dvMonto, dvMio: dvMio, dvCompletar: dvCompletar, dvGrupo: dvGrupo, dvQuitarGrupo: dvQuitarGrupo, dvGuardarGrupo: dvGuardarGrupo, dvGuardar: dvGuardar, dvDeshacer: dvDeshacer, deudaPagada: deudaPagada, deudaEraMia: deudaEraMia, limpiarCalc: function () { limpiarCalc(); calcVista = 'datos'; window.scrollTo(0, 0); pintar(); toast('Calculadora limpia'); }, claseCalc: claseCalc, alEscribirTasa: alEscribirTasa, buscarAjuste: buscarAjuste, pleg: function (id, abierto) { plegAbierto[id] = abierto; }, grupoAj: function (id, abierto) { grupoAj[id] = abierto; },
    alternarBuscar: alternarBuscar, formFiltros: formFiltros, aplicarFiltros: aplicarFiltros, limpiarFiltros: limpiarFiltros, verComprasDe: verComprasDe, alternarTarjeta: alternarTarjeta, 
    verEstado: verEstado, formPIN: formPIN, guardarPIN: guardarPIN, tecla: tecla,
    usarHuella: usarHuella, alternarHuella: alternarHuella, activarHuella: activarHuella,
    recargar: function () { cargar(function () { toast('Datos actualizados'); }); },
    conectar: conectar, cambiarConexion: cambiarConexion,
    salarioLlego: salarioLlego, formSalarioOtro: formSalarioOtro, salarioManana: salarioManana, formSalario: formSalario, salPrev: salPrev, guardarSalario: guardarSalario, repCero: repCero,
    rvAjena: rvAjena, formCategorias: formCategorias, catBuscar: catBuscar, categoriaNueva: categoriaNueva, formCategoria: formCategoria, categoriaRenombrar: categoriaRenombrar, categoriaQuitar: categoriaQuitar, formReglas: formReglas, reglaBuscar: reglaBuscar, formRegla: formRegla, guardarRegla: guardarRegla, borrarRegla: borrarRegla, formEditarTC: formEditarTC, etAviso: etAviso, guardarEditarTC: guardarEditarTC, quitarTC: quitarTC, familiaActiva: familiaActiva, ajenaIgnorar: ajenaIgnorar, formAjenaEditar: formAjenaEditar, guardarAjenaEditar: guardarAjenaEditar, presuModo: presuModo, verPresuCat: verPresuCat, guardarPresuCat: guardarPresuCat, formPresupuesto: formPresupuesto, presuSuma: presuSuma, presuPromedios: presuPromedios, guardarPresupuesto: guardarPresupuesto, cierrePresupuesto: cierrePresupuesto, presuSubir: presuSubir, repBorrar: repBorrar, repNo: repNo, formCuentasLista: formCuentasLista, ctaActiva: ctaActiva, rvInactiva: rvInactiva, formRetiroQuitar: formRetiroQuitar, retiroQuitar: retiroQuitar, retiroBorrar: retiroBorrar, formFamilia: formFamilia, formFamiliaTarjeta: formFamiliaTarjeta, guardarFamiliaTarjeta: guardarFamiliaTarjeta, familiaAgregar: familiaAgregar, familiaQuitar: familiaQuitar, tabLista: tabLista, vistaEncargos: vistaEncargos, marcarEnc: marcarEnc, formPagadoEnc: formPagadoEnc, peMedio: peMedio, guardarPagadoEnc: guardarPagadoEnc, formEncargo: formEncargo, feDe: feDe, feSec: feSec, feAuto: feAuto, guardarEncargo: guardarEncargo, fotoEncargo: fotoEncargo, formEncargante: formEncargante, guardarEncargante: guardarEncargante, quitarEncargante: quitarEncargante, cuentasEncargos: cuentasEncargos, mandarCuentaEnc: mandarCuentaEnc, estadoEnc: estadoEnc, pasarMeDeben: pasarMeDeben, baseSeccion: baseSeccion, vistaLista: vistaLista, formPagado: formPagado, guardarPagado: guardarPagado, fiSel: fiSel, fiAuto: fiAuto, bandejaLimpia: bandejaLimpia, formPush: formPush, activarPush: activarPush, desactivarPush: desactivarPush, quitarOtroDispositivo: quitarOtroDispositivo, sonidoPush: sonidoPush, probarPush: probarPush, svPague: svPague, svAnotar: svAnotar, svSoloMarcar: svSoloMarcar, svDesmarcar: svDesmarcar, formServicios: formServicios, formServicio: formServicio, svActivo: svActivo, svCada: svCada, svIco: svIco, svGuardarUno: svGuardarUno, svQuitar: svQuitar, formMinutosCorreos: formMinutosCorreos, minutosCorreos: minutosCorreos, vjSumaPres: vjSumaPres, vjRepartir: vjRepartir, vjFiltro: vjFiltro, vjSumarAntes: vjSumarAntes, vjNoSugerir: vjNoSugerir, vjDupBorrar: vjDupBorrar, vjDupNo: vjDupNo, formCompraManual: formCompraManual, cmCat: cmCat, guardarCompraManual: guardarCompraManual, formRetiroViaje: formRetiroViaje, vjUsarRetiro: vjUsarRetiro, guardarRetiroViaje: guardarRetiroViaje, resumenViaje: resumenViaje, compartirViaje: compartirViaje, pdfViaje: pdfViaje, vjSumar: vjSumar, vjSacar: vjSacar, cerrarCalc: cerrarCalc, alternarCalc: alternarCalc, calcTecla: calcTecla, calcUsar: calcUsar, calcCopiar: calcCopiar, calcHist: calcHist, calcUsarHist: calcUsarHist, formIgualar: formIgualar, igCalc: igCalc, igModo: igModo, guardarIgualar: guardarIgualar, formIgualarTodos: formIgualarTodos, igTodosModo: igTodosModo, igTodosCalc: igTodosCalc, guardarIgualarTodos: guardarIgualarTodos, plModo: plModo, plMonto: plMonto, plMoneda: plMoneda, plPaso: plPaso, plSobre: plSobre, plSobreMonto: plSobreMonto, plOrigen: plOrigen, plCopiar: plCopiar, plSacar: plSacar, plSinCorreo: plSinCorreo, rvSacadas: rvSacadas, rvSacadasNo: rvSacadasNo, formAjenas: formAjenas, ajenaAgregar: ajenaAgregar, ajenaNombre: ajenaNombre, ajenaQuitar: ajenaQuitar, avisoTipo: avisoTipo, avisoDiasPago: avisoDiasPago, avisoSilencio: avisoSilencio, avisoCorreo: avisoCorreo, avisoCorreoHora: avisoCorreoHora, avisosTelefono: avisosTelefono, probarAviso: probarAviso,
    formActualizar: formActualizar, copiarCodigo: copiarCodigo, volverAnterior: volverAnterior, actualizarApp: actualizarApp,
    formNuevaLista: formNuevaLista, nlIcono: nlIcono, crearListaNueva: crearListaNueva, crearConBase: crearConBase, abrirLista: abrirLista, modoLista: modoLista, marcarItem: marcarItem,
    agregarItem: agregarItem, cantItem: cantItem, formItem: formItem, guardarItem: guardarItem, quitarItem: quitarItem, fotoItem: fotoItem, quitarFotoItem: quitarFotoItem, verItem: verItem,
    noHayItem: noHayItem, preguntarItem: preguntarItem, enviarPregunta: enviarPregunta, responderConsulta: responderConsulta, agregarBasicos: agregarBasicos, guardarBasicos: guardarBasicos,
    loDeSiempre: loDeSiempre, compartirLista: compartirLista, enviarLink: enviarLink, copiarLink: copiarLink, listaEditable: listaEditable, nuevoLink: nuevoLink, dejarCompartir: dejarCompartir,
    menuLista: menuLista, guardarMenuLista: guardarMenuLista, borrarLista: borrarLista, formTerminar: formTerminar, terminarCompra: terminarCompra, editarInicio: editarInicio, abrirPlan: abrirPlan, planPreset: planPreset, planMarcar: planMarcar, planSobre: planSobre, planSugerir: planSugerir, planTodo: planTodo, formPagarPlan: formPagarPlan, copiarMontoPlan: copiarMontoPlan, yaPague: yaPague, guardarPlan: guardarPlan, usarPlan: usarPlan, noPlan: noPlan, salirSel: salirSel, copiarSel: copiarSel, asignarSel: asignarSel, guardarAsignarSel: guardarAsignarSel, iniMover: iniMover, agregarAcceso: agregarAcceso, iniQuitar: iniQuitar, iniTam: iniTam, iniListo: iniListo, iniAgregarW: iniAgregarW, iniActivar: iniActivar, iniFabrica: iniFabrica, iniAgregarA: iniAgregarA, iniQuitarAcceso: iniQuitarAcceso, reemplazarAcceso: reemplazarAcceso, mostrarDatosCx: mostrarDatosCx, cerrarCapaSegura: cerrarCapaSegura, verificarPinSeguro: verificarPinSeguro, huellaSegura: huellaSegura,
    volver: volver, abrirItem: abrirItem, presionar: presionar, soltar: soltar, cancelarPresion: cancelarPresion,
    formAccesos: formAccesos, guardarAccesos: guardarAccesos, exportarCSV: exportarCSV,
    calcSet: calcSet, calcular: calcularPrestamo, verDatos: verDatos, verYSi: verYSi,
    calcVer: function (v) { leerFormAbono(); calcVista = v; window.scrollTo(0, 0); pintar(); },
    usarCasa: function () { if (pantalla !== 'calculadora') ir('calculadora'); usarCasa(); },
    guardarSim: guardarSim, cargarSim: cargarSim, borrarSim: borrarSim, compartirPDF: compartirPDF,
    formPreparado: formPreparado, guardarPreparado: guardarPreparado,
    formAsignar: formAsignar, asigModo: asigModo, asigTodo: asigTodo, asigFila: asigFila, asigAgregar: asigAgregar, asigQuitar: asigQuitar,
    guardarAsignar: guardarAsignar, repCambio: repCambio, repAjuste: repAjuste, guardarRepartoMov: guardarRepartoMov,
    repGuardarCheck: function (v) { rep.guardar = v; }, formMover: formMover, guardarMover: guardarMover,
    limpiarSel: function (n, v) { limpiar.sel[n] = v; pintar(); }, limpiarDestino: function (n) { limpiar.destino = n; pintar(); },
    guardarLimpiar: guardarLimpiar, deshacerSobres: deshacerSobres, elegir: elegir, buscarElegir: buscarElegir, cerrarElegir: cerrarElegir, p2Marcar: p2Marcar, p2Sobre: p2Sobre, p2Sugerir: p2Sugerir, p2Manual: p2Manual, formSobresDesde: formSobresDesde, guardarSobresDesde: guardarSobresDesde, formSobresEspeciales: formSobresEspeciales, guardarSobresEspeciales: guardarSobresEspeciales,
    formCola: formCola, reintentarRechazado: reintentarRechazado, descartarRechazado: descartarRechazado, repParejo: repParejo, quitarDeCola: function (id, b) {
      if (!b.dataset.ok) { b.dataset.ok = '1'; b.textContent = '¿Seguro? Tocá otra vez'; return; }
      cola = cola.filter(function (x) { return x.id !== id; }); guardarCola(); toast('Quitado. Si ya estaba en la hoja, queda como está.'); cargar(); formCola();
    }, reintentarCola: function () { ultimoErrorCola = ''; toast('Enviando…'); enviarCola(true); setTimeout(actualizarBadges, 300); },
    formSubcuenta: formSubcuenta, guardarSubcuenta: guardarSubcuenta, formFondo: formFondo, guardarFondo: guardarFondo,
    formActualizarFondo: formActualizarFondo, vistaFondo: vistaFondo, guardarActualizarFondo: guardarActualizarFondo,
    verViaje: verViaje, formViaje: formViaje, guardarViaje: guardarViaje, borrarViaje: borrarViaje, formLimiteViaje: formLimiteViaje,
    guardarLimiteViaje: guardarLimiteViaje, formCompraViaje: formCompraViaje, marcarViaje: marcarViaje, formAgregarViaje: formAgregarViaje,
    formCasa: formCasa, casaCrear: casaCrear, casaNuevo: casaNuevo, casaApagar: casaApagar, casaPermiso: casaPermiso, casaCopiar: casaCopiar,
    calcPara: calcPara, verCorte: verCorte, formCorteMov: formCorteMov, flotElegir: flotElegir, formFlotante: formFlotante, flotPaso: flotPaso, flotPreg: flotPreg, guardarFlotante: guardarFlotante, formCortes: formCortes, formCorte: formCorte, corteCuenta: corteCuenta, corteNota: corteNota, guardarCorte: guardarCorte, quitarCorte: quitarCorte,
    verTC: verTC, formAbonoTC: formAbonoTC, abonoCompra: abonoCompra, abonoVista: abonoVista, abonoTipo: abonoTipo, repartoMov: repartoMov, repOn: repOn, repSuma: repSumaTC,
    guardarAbonoTC: guardarAbonoTC, borrarAbonoTC: borrarAbonoTC,
    tcFiltro: function (f) { tcFiltro = f; tcVerTodo = false; pintar(); }, tcVerTodo: function () { tcVerTodo = true; pintar(); }
  };
})();
App.iniciar();
