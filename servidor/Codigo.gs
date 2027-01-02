/**
 * FINANZAS — servidor (Google Apps Script), todo en un solo archivo.
 * Pegalo completo en el archivo "Código" de Apps Script.
 * La app (pantallas) está en la carpeta web/ y se publica en GitHub Pages.
 */

// =====================================================================
// Config
// =====================================================================
/**
 * Config.js — Ajustes del programa.
 *
 * Los correos de los BANCOS (compras con tarjeta) se configuran en la
 * pestaña "Config" de la hoja, no aquí: así los cambiás sin tocar código.
 */

/** Comprobantes de pago del préstamo de casa (llegan con un .txt adjunto). */
var PRESTAMO_CORREO = {
  remitente: 'mensajero@bancobcr.com',
  // Si ese remitente manda otros avisos, poné aquí parte del asunto, ej. 'Comprobante de pago'.
  asunto: ''
};

/** Avisos de SINPE Móvil del BCR (mismo remitente que el préstamo; se distinguen por el asunto). */
var SINPE_CORREO = { remitente: 'mensajero@bancobcr.com', asunto: 'SINPEMOVIL' };

/** La primera vez, cuántos días hacia atrás revisar el correo. */
var DIAS_ATRAS = 30;

/** Etiquetas que se ponen en Gmail para que veas qué se leyó. */
var ETIQUETA_PROCESADO = 'Finanzas/Procesado';
var ETIQUETA_REVISAR = 'Finanzas/Revisar';

/** Sobres especiales que se calculan solos. */
var SOBRE_PRESTAMO = 'Cuota casa';
var SOBRE_TASA_CERO = 'Cuotas tasa cero';
var SOBRE_TARJETAS = 'Pago tarjetas';
var SOBRE_FONDOS = 'Fondos';

/** BCR SAFI (fondos de inversión): se leen las "Solicitud de inversión / de retiro"; las confirmaciones con PDF se ignoran. */
var FONDOS_CORREO = 'mensajerobcrsafi@bancobcr.com';
// v2.10.6: BAC Credomatic (se lee aunque no esté en Config: ahí llegan, reenviadas, las compras de tarjetas de la familia)
var BAC_CORREO = 'NotificacionBAC@baccredomatic.cr';


// =====================================================================
// Parser
// =====================================================================
/**
 * Parser.js — Extrae los datos de un correo de notificación bancaria.
 *
 * Funciones puras (sin Gmail ni internet) para poder probarlas en la computadora.
 * Si un banco usa un formato distinto, se agrega un patrón nuevo en las listas.
 */

/** Convierte "12,345.67" / "12.345,67" / "12345" / "1 234,50" en número. */
function convertirNumero(texto) {
  var t = String(texto).replace(/\s/g, '');
  var ultimaComa = t.lastIndexOf(',');
  var ultimoPunto = t.lastIndexOf('.');
  var sepDecimal = null;

  if (ultimaComa > -1 && ultimoPunto > -1) {
    sepDecimal = ultimaComa > ultimoPunto ? ',' : '.';
  } else if (ultimaComa > -1 || ultimoPunto > -1) {
    var sep = ultimaComa > -1 ? ',' : '.';
    var decimales = t.length - t.lastIndexOf(sep) - 1;
    var apariciones = t.split(sep).length - 1;
    // "12,50" o "12.5" → decimal; "12,345" o "1.234.567" → miles
    if (apariciones === 1 && decimales !== 3) sepDecimal = sep;
  }

  if (sepDecimal === ',') t = t.replace(/\./g, '').replace(',', '.');
  else if (sepDecimal === '.') t = t.replace(/,/g, '');
  else t = t.replace(/[.,]/g, '');

  var n = parseFloat(t);
  return isNaN(n) ? null : n;
}

/** Identifica la moneda a partir de un símbolo o palabra. */
function identificarMoneda(texto) {
  var t = String(texto).toUpperCase();
  if (/USD|US\$|\$|D[OÓ]LL?AR|US\s+DOLL?AR/.test(t)) return 'USD';   // v2.9.0: el BCR escribe "US DOLLAR"
  if (/CRC|₡|¢|COL[OÓ]N|COLONES/.test(t)) return 'CRC';
  return null;
}

// v2.5.6: "32978.54" (sin separador de miles) se leía como 329: el primer caso ahora exige al menos un grupo de miles
var NUM = '(\\d{1,3}(?:[.,\\s]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
var MON = '(USD|US\\$|CRC|\\$|₡|¢|COLONES|D[OÓ]LARES)';

/** Busca el monto y la moneda. Devuelve { monto, moneda } o null. */
function extraerMonto(texto) {
  var patrones = [
    // "Monto: CRC 12,345.67" / "Monto: $25.00"
    new RegExp('(?:monto|importe|valor|total)[^\\n\\d$₡¢A-Z]{0,20}' + MON + '\\s*' + NUM, 'i'),
    // "Monto: 12,345.67 CRC"
    new RegExp('(?:monto|importe|valor|total)[^\\n\\d$₡¢]{0,20}' + NUM + '\\s*' + MON, 'i'),
    // en cualquier parte: "USD 25.00" / "₡12.345,00"
    new RegExp(MON + '\\s*' + NUM, 'i'),
    // en cualquier parte: "25.00 USD"
    new RegExp(NUM + '\\s*' + MON, 'i')
  ];
  for (var i = 0; i < patrones.length; i++) {
    var m = texto.match(patrones[i]);
    if (!m) continue;
    var a = m[1], b = m[2];
    var esMonedaPrimero = identificarMoneda(a) !== null && /^[^\d]/.test(a);
    var moneda = identificarMoneda(esMonedaPrimero ? a : b);
    var monto = convertirNumero(esMonedaPrimero ? b : a);
    if (moneda && monto !== null && monto > 0) return { monto: monto, moneda: moneda };
  }
  return null;
}

/** Lee el valor que sigue a una etiqueta, ej. "Comercio: AUTOMERCADO" */
function valorDeEtiqueta(texto, etiquetas) {
  for (var i = 0; i < etiquetas.length; i++) {
    var re = new RegExp('(?:^|\\n|\\s)' + etiquetas[i] + '\\s*[:\\-]?\\s*([^\\n]+)', 'i');
    var m = texto.match(re);
    if (m) {
      var v = m[1].trim().replace(/\s{2,}/g, ' ');
      if (v) return v;
    }
  }
  return null;
}

function extraerComercio(texto) {
  var v = valorDeEtiqueta(texto, [
    'comercio', 'establecimiento', 'nombre del comercio', 'lugar de compra', 'merchant'
  ]);
  if (!v) {
    var m = texto.match(/(?:[Cc]ompra|[Tt]ransacci[oó]n|[Cc]argo)\s+(?:[Rr]ealizad[ao]\s+)?[Ee]n\s+([A-Z0-9][A-Z0-9 &*.\-\/]{2,40})/);
    if (m) v = m[1];
  }
  return v ? v.replace(/\s+(el|por|con|monto)\b.*$/i, '').trim().slice(0, 80) : null;
}

function extraerLugar(texto) {
  return valorDeEtiqueta(texto, ['ciudad y pa[ií]s', 'ciudad', 'pa[ií]s', 'ubicaci[oó]n']);
}

function extraerUltimos4(texto) {
  var m = texto.match(/(?:terminad[ao]\s+en|finalizad[ao]\s+en|[*xX•]{2,}[\s-]*|tarjeta[^\n\d]{0,30})(\d{4})\b/i);
  return m ? m[1] : null;
}

function extraerAutorizacion(texto) {
  var m = texto.match(/(?:autorizaci[oó]n|c[oó]digo de autorizaci[oó]n|referencia|n[uú]mero de referencia|comprobante)\s*(?:n[o°º.]*)?\s*[:#\-]?\s*([A-Z0-9]{4,20})/i);
  return m ? m[1] : null;
}

var MESES = {
  ene: 0, jan: 0, feb: 1, mar: 2, abr: 3, apr: 3, may: 4, jun: 5, jul: 6,
  ago: 7, aug: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11, dec: 11
};

/** Busca la fecha de la transacción. Si no la encuentra, usa la del correo. */
function extraerFecha(texto, fechaCorreo) {
  var hora = texto.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s?m\.?)?/i);
  var h = 0, min = 0;
  if (hora) {
    h = parseInt(hora[1], 10); min = parseInt(hora[2], 10);
    var ampm = hora[4] ? hora[4].toLowerCase().replace(/[.\s]/g, '') : '';
    if (ampm === 'pm' && h < 12) h += 12;
    if (ampm === 'am' && h === 12) h = 0;
  }

  // 27/10/2026 o 27-10-26
  var m = texto.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/);
  if (m) {
    var anio = parseInt(m[3], 10); if (anio < 100) anio += 2000;
    return crearFechaCR(anio, parseInt(m[2], 10) - 1, parseInt(m[1], 10), h, min);
  }
  // 2026-10-27
  m = texto.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (m) return crearFechaCR(+m[1], +m[2] - 1, +m[3], h, min);
  // 27 oct 2026 / 27 de octubre de 2026
  m = texto.match(/\b(\d{1,2})\s+(?:de\s+)?([a-záéíóú]{3})[a-záéíóú]*\.?\s+(?:de\s+)?(\d{4})\b/i);
  if (m && MESES[m[2].toLowerCase()] !== undefined) {
    return crearFechaCR(+m[3], MESES[m[2].toLowerCase()], +m[1], h, min);
  }
  // Oct 27, 2026
  m = texto.match(/\b([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\b/i);
  if (m && MESES[m[1].toLowerCase()] !== undefined) {
    return crearFechaCR(+m[3], MESES[m[1].toLowerCase()], +m[2], h, min);
  }
  return fechaCorreo || new Date();
}

/** Crea una fecha en hora de Costa Rica (UTC-6, sin horario de verano). */
function crearFechaCR(anio, mes, dia, h, min) {
  return new Date(Date.UTC(anio, mes, dia, h + 6, min));
}

/** Gasto o ingreso, según palabras del correo. */
function extraerTipo(texto) {
  return /(dep[oó]sito|recibi[oó]|recibiste|acreditad|abono|transferencia recibida|devoluci[oó]n|reembolso)/i.test(texto)
    ? 'ingreso' : 'gasto';
}

/**
 * Función principal: recibe el texto del correo y devuelve la transacción,
 * o null si el correo no parece una transacción.
 */
function parsearCorreo(texto, fechaCorreo, banco) {
  var limpio = String(texto).replace(/\r/g, '').replace(/ /g, ' ');
  var monto = extraerMonto(limpio);
  if (!monto) return null;
  // v2.5.8: si el texto trae una fecha futura (vencimiento) o un día sin hora igual al del correo, vale la fecha del correo
  var f = extraerFecha(limpio, fechaCorreo);
  if (fechaCorreo) {
    var fc = new Date(fechaCorreo);
    if (f - fc > 86400000 || (f.getUTCHours() === 6 && f.getUTCMinutes() === 0 && Math.abs(f - fc) < 86400000)) f = fc;
  }
  return {
    fecha: f.toISOString(),
    comercio: extraerComercio(limpio),
    lugar: extraerLugar(limpio),
    monto: monto.monto,
    moneda: monto.moneda,
    tipo: extraerTipo(limpio),
    ultimos4: extraerUltimos4(limpio),
    autorizacion: extraerAutorizacion(limpio),
    banco: banco || null,
    origen: 'correo'
  };
}


// =====================================================================
// FORMATOS REALES DE LOS BANCOS (v1.5)
// =====================================================================

/** Quita etiquetas HTML y traduce los &códigos; más comunes. */
function textoDeHtml_(h) {
  var ent = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú',
    Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', ntilde: 'ñ', Ntilde: 'Ñ', uuml: 'ü', iexcl: '¡', iquest: '¿', colon: '₡' };
  return String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); })
    .replace(/&#x([0-9a-f]+);/gi, function (m, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/&([a-zA-Z]+);?/g, function (m, n) { return ent[n] !== undefined ? ent[n] : m; });
}
/** Filas de las tablas de un correo HTML: [[celda, celda, …], …] */
function filasTablaHtml_(html) {
  var filas = [], mf, re = /<tr[\s\S]*?<\/tr>/gi;
  while ((mf = re.exec(String(html || ''))) !== null) {
    var celdas = [], mc, rc = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
    while ((mc = rc.exec(mf[0])) !== null) celdas.push(textoDeHtml_(mc[1]).replace(/\s+/g, ' ').trim());
    if (celdas.length) filas.push(celdas);
  }
  return filas;
}
function sinTildes_(t) { return String(t).normalize ? String(t).normalize('NFD').replace(/[̀-ͯ]/g, '') : String(t); }
function nombrePropio_(t) {
  return String(t || '').toLowerCase().replace(/(^|[\s(\-\/])([a-záéíóúñ])/g, function (m, a, b) { return a + b.toUpperCase(); });
}

// Lugares de Costa Rica que suelen venir pegados al final del nombre del comercio
var LUGARES_CR = ['SAN JOSE', 'ALAJUELA', 'HEREDIA', 'CARTAGO', 'PUNTARENAS', 'LIMON', 'LIBERIA', 'ESCAZU', 'SANTA ANA', 'CURRIDABAT',
  'MONTES DE OCA', 'SAN PEDRO', 'DESAMPARADOS', 'TIBAS', 'MORAVIA', 'GOICOECHEA', 'GUADALUPE', 'BELEN', 'SANTO DOMINGO', 'GRECIA',
  'NARANJO', 'PALMARES', 'SAN RAMON', 'ATENAS', 'POAS', 'SARCHI', 'ZARCERO', 'SAN CARLOS', 'CIUDAD QUESADA', 'NICOYA', 'SANTA CRUZ',
  'TILARAN', 'CANAS', 'TURRIALBA', 'PARAISO', 'LA UNION', 'TRES RIOS', 'OREAMUNO', 'PEREZ ZELEDON', 'SAN ISIDRO', 'QUEPOS', 'JACO',
  'GARABITO', 'OROTINA', 'SAN RAFAEL', 'FLORES', 'BARVA', 'SAN PABLO', 'ASERRI', 'ALAJUELITA', 'COLON', 'CIUDAD COLON', 'MORA',
  'PURISCAL', 'UPALA', 'GUACIMO', 'POCOCI', 'GUAPILES', 'SIQUIRRES', 'HATILLO', 'PAVAS', 'ROHRMOSER', 'LINDORA', 'URUCA', 'ZAPOTE',
  'SABANILLA', 'VALVERDE VEGA', 'POAS', 'SAN ANTONIO', 'BELEN HEREDIA', 'SAN FRANCISCO', 'SANTA BARBARA', 'SAN JUAN', 'COYOL', 'TACARES'];
var PAISES = { CRI: 'Costa Rica', CR: 'Costa Rica', USA: 'Estados Unidos', US: 'Estados Unidos', PAN: 'Panamá', MEX: 'México', ESP: 'España',
  NIC: 'Nicaragua', COL: 'Colombia', GBR: 'Reino Unido', IRL: 'Irlanda', NLD: 'Países Bajos', CAN: 'Canadá', CHN: 'China', SGP: 'Singapur', LUX: 'Luxemburgo' };

/** "TIENDA DE MASCOTAS SAN ALAJUELA CRI" → { comercio: 'TIENDA DE MASCOTAS SAN', lugar: 'Alajuela' } */
function separarComercio_(t) {
  var s = String(t || '').trim();
  var pais = null, m = s.match(/\s([A-Z]{2,3})$/);
  if (m && PAISES[m[1]]) { pais = m[1]; s = s.slice(0, -m[0].length).trim(); }
  var partes = s.split(/\s{2,}/);
  var comercio = s.replace(/\s+/g, ' '), ciudad = null;
  if (partes.length > 1) { ciudad = partes.pop(); comercio = partes.join(' ').replace(/\s+/g, ' '); }
  else {
    var plano = sinTildes_(comercio).toUpperCase();
    LUGARES_CR.slice().sort(function (a, b) { return b.length - a.length; }).some(function (l) {
      if (plano.length > l.length + 2 && plano.slice(-l.length - 1) === ' ' + l) { ciudad = comercio.slice(-l.length); comercio = comercio.slice(0, -l.length - 1).trim(); return true; }
      return false;
    });
  }
  var lugar = ciudad ? nombrePropio_(ciudad) : '';
  if (pais && pais !== 'CRI' && pais !== 'CR') lugar = (lugar ? lugar + ', ' : '') + PAISES[pais];
  return { comercio: comercio, lugar: lugar };
}

/** BCR Tarjetas: tabla "Detalle de Transacciones" (puede traer varias). Devuelve [tx] (vacío si todas rechazadas) o null. */
function parsearBCRTabla(texto, html) {
  if (!/Detalle de Transacciones/i.test(texto + ' ' + textoDeHtml_(html)) && !/Autorizaci/i.test(texto)) return null;
  var ultimos4 = ((texto + ' ' + textoDeHtml_(html)).match(/\*{4}[-\s]*\*{4}[-\s]*\*{4}[-\s]*(\d{4})/) || [])[1] || extraerUltimos4(texto);
  var crudas = [];
  var filas = filasTablaHtml_(html), enc = null;
  filas.forEach(function (f) {
    var u = sinTildes_(f.join('|')).toUpperCase();
    if (!enc && /AUTORIZACION/.test(u) && /MONTO/.test(u)) {
      enc = {}; f.forEach(function (c, i) { enc[sinTildes_(c).toUpperCase().replace(/[^A-Z]/g, '')] = i; }); return;
    }
    if (enc && f.length >= 5 && /\d{1,2}\/\d{1,2}\/\d{4}/.test(f[enc.FECHA !== undefined ? enc.FECHA : 0])) {
      var g = function (k, d) { return enc[k] !== undefined ? f[enc[k]] : d; };
      crudas.push({ fecha: g('FECHA', ''), aut: g('AUTORIZACION', ''), ref: g('NOREFERENCIA', ''), monto: g('MONTO', ''), moneda: g('MONEDA', ''), comercio: g('COMERCIO', ''), estado: g('ESTADO', 'Aprobada') });
    }
  });
  if (!crudas.length) {   // sin HTML: se lee del texto plano
    var t = String(texto).replace(/[ \t ]+/g, ' ');
    var re = /(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d{1,2}:\d{2}(?::\d{2})?)\s+(\S+)\s+(\S+)\s+([\d.,]+)\s+(COLON(?:ES)? COSTA RICA|COLONES|COLON|D[OÓ]LAR(?:ES)? (?:ESTADOUNIDENSES?|AMERICANOS?|USA|EEUU)|D[OÓ]LAR(?:ES)?|US DOLLARS?|DOLLARS?|USD|CRC)\s+([\s\S]+?)\s+(Aprobad[ao]|Rechazad[ao]|Declinad[ao]|Reversad[ao]|Anulad[ao])\b/gi, m;
    while ((m = re.exec(t)) !== null) crudas.push({ fecha: m[1] + ' ' + m[2], aut: m[3], ref: m[4], monto: m[5], moneda: m[6], comercio: m[7].replace(/\s*\n\s*/g, ' '), estado: m[8] });
  }
  if (!crudas.length) return null;
  return crudas.filter(function (c) { return /aprobad/i.test(c.estado || 'Aprobada'); }).map(function (c) {
    var f = c.fecha.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
    var sep = separarComercio_(c.comercio);
    return {
      fecha: crearFechaCR(+f[3], +f[2] - 1, +f[1], +(f[4] || 0), +(f[5] || 0)).toISOString(),
      comercio: sep.comercio, lugar: sep.lugar, monto: convertirNumero(c.monto), moneda: identificarMoneda(c.moneda) || 'CRC',
      tipo: 'gasto', ultimos4: ultimos4, autorizacion: String(c.aut || c.ref).trim(), banco: 'BCR', origen: 'correo'
    };
  });
}

/** Davibank: compra con tarjeta (texto corrido). */
function parsearDavibankCompra(texto) {
  var t = String(texto).replace(/&nbsp;?/g, ' ').replace(/\s+/g, ' ');
  var m = t.match(/transacci[oó]n realizada en (.+?),\s*el d[ií]a (\d{1,2})\/(\d{1,2})\/(\d{4}) a las (\d{1,2}):(\d{2})\s*([AP]\.?\s?M\.?)?.*?terminada en (\d{4}).*?autorizaci[oó]n\s+(\w+).*?por\s+(USD|CRC|US\$|\$|₡|¢|COLONES|D[OÓ]LARES)\s*([\d.,]*\d),?\s*fue\s+(aprobada|rechazada|declinada|denegada)/i);
  if (!m) return null;
  if (!/aprobada/i.test(m[12])) return [];
  var h = +m[5]; var ap = (m[7] || '').toUpperCase().replace(/[.\s]/g, '');
  if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0;
  var lugar = '', comercio = m[1].trim();
  var l = comercio.match(/^(.*\S)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s(?:de\s)?[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)*)$/);
  if (l) { comercio = l[1]; lugar = l[2]; }
  return [{
    fecha: crearFechaCR(+m[4], +m[3] - 1, +m[2], h, +m[6]).toISOString(), comercio: comercio, lugar: lugar,
    monto: convertirNumero(m[11]), moneda: identificarMoneda(m[10]) || 'CRC', tipo: 'gasto', ultimos4: m[8],
    autorizacion: m[9], banco: 'Davibank', origen: 'correo'
  }];
}

/** v2.5.10: texto de Gmail "limpio": sin los * de negrita del texto plano, sin &nbsp, espacios juntos y sin espacio antes de , . ; : */
function limpioDavi_(texto) {
  return String(texto || '').replace(/\*/g, '').replace(/&nbsp;?/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
}
/** v2.5.6 · Davibank: "se recibió el pago a su tarjeta de crédito, terminada en 1234, por CRC 32978.54, el día 02/11/26" → Pago de tarjeta. */
function parsearDavibankPagoTarjeta(texto, fechaCorreo) {
  var t = limpioDavi_(texto);
  var m = t.match(/recibi[oó] el pago a su tarjeta de cr[eé]dito\s*,?\s*terminada en (\d{4})\s*,?\s*por\s+(USD|CRC|US\$|\$|₡|¢)\s*([\d.,]*\d)\s*,?\s*el d[ií]a (\d{1,2})\/(\d{1,2})\/(\d{2,4})/i);
  if (!m) return null;
  var anio = +m[6]; if (anio < 100) anio += 2000;
  var dia = crearFechaCR(anio, +m[5] - 1, +m[4], 12, 0), fc = fechaCorreo ? new Date(fechaCorreo) : null;
  // la hora viene del correo (el texto solo trae el día)
  var fecha = fc && Math.abs(fc - dia) < 36 * 3600000 ? fc : dia;
  var monto = convertirNumero(m[3]);
  return [{
    fecha: fecha.toISOString(), comercio: 'Pago de tarjeta', lugar: '', monto: monto, moneda: identificarMoneda(m[2]) || 'CRC',
    tipo: 'gasto', tipoMov: 'Pago de tarjeta', ultimos4: m[1],
    autorizacion: 'dvpago-' + m[1] + '-' + anio + ('0' + m[5]).slice(-2) + ('0' + m[4]).slice(-2) + '-' + Math.round(monto * 100),
    banco: 'Davibank', origen: 'correo'
  }];
}
/**
 * v2.5.6 · Davibank: "Se realizó un crédito/débito a la cuenta bancaria en CRC terminada en ****1234, por un monto de CRC 32,978.54.
 * La transacción se realizó el día 02-11-2026 20:07:42" → Transferencia (no es gasto ni ingreso: es plata tuya que pasa por esa cuenta;
 * el pago de la tarjeta o la compra llegan en su propio correo).
 */
function parsearDavibankCuenta(texto) {
  var t = limpioDavi_(texto);
  var m = t.match(/Se realiz[oó] un (cr[eé]dito|d[eé]bito) a la cuenta bancaria en (CRC|USD) terminada en \**\s*(\d{4})\s*,?\s*por un monto de\s*(USD|CRC|US\$|\$|₡|¢)\s*([\d.,]*\d)\.?\s*La transacci[oó]n se realiz[oó] el d[ií]a (\d{1,2})-(\d{1,2})-(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/i);
  if (!m) return null;
  var entra = /^cr/i.test(m[1]), monto = convertirNumero(m[5]);
  return [{
    fecha: crearFechaCR(+m[8], +m[7] - 1, +m[6], +m[9], +m[10]).toISOString(),
    comercio: (entra ? 'Entró a ' : 'Salió de ') + 'cuenta Davibank ••' + m[3], lugar: '', monto: monto, moneda: identificarMoneda(m[4]) || m[2],
    tipo: entra ? 'ingreso' : 'gasto', tipoMov: 'Transferencia', cuenta4: m[3],
    autorizacion: 'dvcta-' + m[3] + '-' + m[8] + m[7] + m[6] + m[9] + m[10] + (m[11] || '') + '-' + (entra ? 'c' : 'd') + Math.round(monto * 100),
    nota: 'Movimiento de tu cuenta Davibank: no cuenta como gasto ni ingreso. Si fue plata que te pagaron, cambiá el tipo a Ingreso.',
    banco: 'Davibank', origen: 'correo'
  }];
}

/** Davibank: pago de servicios (se paga con la tarjeta Davibank). */
function parsearDavibankServicio(texto, fechaCorreo) {
  var t = String(texto).replace(/&nbsp;?/g, ' ').replace(/\r/g, '');
  if (!/pago de servicios/i.test(t)) return null;
  var m = t.match(/caracter[ií]sticas:\s*\n?\s*([^\n]+?)\s*\n[\s\S]*?(\d{4,})\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+(₡|¢|\$|USD|CRC)\s*([\d.,]+)/i);
  if (!m) {   // v2.5.8: el mismo correo cuando llega todo en una línea o con la tabla en otro orden: cada dato por separado
    var u = limpioDavi_(t), ini = u.search(/caracter[ií]sticas:/i);
    if (ini >= 0) {
      var resto = u.slice(ini).replace(/^caracter[ií]sticas:\s*/i, '');
      var nom = resto.match(/^(.+?)\s+Nombre\b/i), id = resto.match(/Identificador\s+(\d[\d-]{4,}\d)/i) || resto.match(/\b(\d{5,}(?:-\d+)?)\b/), fv = resto.match(/\b(\d{1,2}\/\d{1,2}\/\d{4})\b/), mo = resto.match(/(₡|¢|\$|USD|CRC)\s*([\d.,]*\d)/i);
      if (nom && id && mo) m = [null, nom[1], id[1], fv ? fv[1] : '', mo[1], mo[2]];
    }
  }
  if (!m) return null;
  var servicio = m[1].replace(/\s+/g, ' ').trim();
  var monto = convertirNumero(m[5]), moneda = identificarMoneda(m[4]) || 'CRC';
  return [{
    fecha: (fechaCorreo || new Date()).toISOString(), comercio: servicio, lugar: '', monto: monto, moneda: moneda, tipo: 'gasto',
    ultimos4: null, autorizacion: 'serv-' + m[2] + '-' + m[3].replace(/\//g, '') + '-' + Math.round(monto * 100),
    banco: 'Davibank', origen: 'correo', esServicio: true, categoria: 'Servicios', nota: 'Pago de servicio · identificador ' + m[2]
  }];
}

/** ¿Las palabras de dos nombres son las mismas (sin importar el orden)? */
function mismoNombre_(a, b) {
  var p = function (x) { return sinTildes_(x).toUpperCase().replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1; }); };
  var A = p(a), B = p(b);
  if (A.length < 2 || B.length < 2) return false;
  var comunes = A.filter(function (w) { return B.indexOf(w) >= 0; }).length;
  return comunes >= 2 && comunes === Math.min(A.length, B.length);   // un pariente con los mismos apellidos no cuenta
}

/** BCR SINPE Móvil: enviado (gasto o transferencia a tu nombre) o recibido (ingreso). */
function parsearSINPE(texto) {
  var t = String(texto).replace(/\r/g, '').replace(/ /g, ' ');
  var debito = /se le ha debitado/i.test(t), credito = /se le ha acreditado/i.test(t);
  if (!debito && !credito) return null;
  var g = function (re) { var m = t.match(re); return m ? m[1].trim() : ''; };
  var monto = convertirNumero(g(/Monto:\s*([\d.,]+)/i));
  if (!monto) return null;
  var nombre = g(/Nombre cliente (?:destino|origen):\s*([^\n]+)/i).replace(/_+/g, ' ').replace(/[\s*]+$/, '').replace(/\s+/g, ' ').trim();
  var titular = g(/Estimado \(a\):\s*([^\n]+)/i);
  var tel = g(/Tel[eé]fono (?:destino|origen):\s*(\d+)/i);
  var entidad = g(/Entidad (?:destino|origen):\s*([^\n]+)/i);
  var motivo = g(/Motivo:\s*([^\n]+)/i).replace(/[_*]+/g, ' ').replace(/\s+/g, ' ').trim();
  var f = t.match(/realizada el (\d{1,2})\/(\d{1,2})\/(\d{4}) a las (\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]\.?\s?M\.?)?/i);
  var fecha = null;
  if (f) {
    var h = +f[4], ap = (f[6] || '').toUpperCase().replace(/[.\s]/g, '');
    if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0;
    fecha = crearFechaCR(+f[3], +f[2] - 1, +f[1], h, +f[5]);
  }
  var propia = debito && mismoNombre_(nombre, titular);
  var nota = [motivo ? 'Motivo: ' + motivo : '', tel && tel !== '0' ? 'Tel ' + tel : '', entidad].filter(String).join(' · ');
  return {
    fecha: fecha ? fecha.toISOString() : null, monto: monto, moneda: 'CRC',
    comercio: (/tiempo real/i.test(t) ? (debito ? 'Débito en tiempo real · ' : 'Crédito en tiempo real · ') : debito ? 'SINPE a ' : 'SINPE de ') + (nombre || 'desconocido'),
    tipoMov: credito ? 'Ingreso' : propia ? 'Transferencia' : 'Gasto', tipo: credito ? 'ingreso' : 'gasto',
    autorizacion: g(/N[uú]mero de referencia:\s*(\d+)/i), nota: nota, banco: 'BCR', origen: 'correo', esSINPE: true
  };
}

/** BCR SAFI: "Solicitud de inversión" o "Solicitud de retiro" (llegan en el momento). */
function parsearSAFI(texto, fechaCorreo) {
  var t = String(texto).replace(/\r/g, '').replace(/ /g, ' ').replace(/\s+/g, ' ');
  var m = t.match(/realiz[oó] una inversi[oó]n en el fondo (.+?)\s*,?\s*con el n[uú]mero de orden (\d+) por un monto de\s*(¢|₡|US\$|\$)\s*([\d.,]*\d).*?en firme el d[ií]a (\d{1,2})\/(\d{1,2})\/(\d{4})/i);
  var tipo = 'Inversión';
  if (!m) { m = t.match(/realiz[oó] un retiro del fondo (.+?)\s*,?\s*con el n[uú]mero de retiro (\d+) por un monto de\s*(¢|₡|US\$|\$)\s*([\d.,]*\d).*?acreditada en la cuenta seleccionada el d[ií]a (\d{1,2})\/(\d{1,2})\/(\d{4})/i); tipo = 'Retiro de fondo'; }
  if (!m) return null;
  var fondo = m[1].replace(/\s+/g, ' ').trim();
  var fFirme = new Date(Date.UTC(+m[7], +m[6] - 1, +m[5], 18, 0));
  return {
    tipoMov: tipo, fondo: fondo, numero: m[2], monto: convertirNumero(m[4]), moneda: identificarMoneda(m[3]) || 'CRC',
    fecha: (tipo === 'Inversión' ? (fechaCorreo || fFirme) : fFirme).toISOString(),
    comercio: (tipo === 'Inversión' ? 'Inversión · ' : 'Retiro · ') + fondo,
    autorizacion: 'SAFI-' + (tipo === 'Inversión' ? 'I-' : 'R-') + m[2],
    nota: (tipo === 'Inversión' ? 'Orden ' + m[2] + ' · en firme ' : 'Retiro ' + m[2] + ' · se acredita ') + m[5] + '/' + m[6] + '/' + m[7],
    banco: 'BCR SAFI', origen: 'correo'
  };
}

/**
 * v2.10.6 · BAC Credomatic: "Notificación de transacción". Campos en líneas:
 *   Comercio: … · Ciudad y país: … · Fecha: Nov 1, 2026, 11:55 · VISA: ************1234 · Autorización: … · Referencia: … · Tipo de Transacción: COMPRA · Monto: CRC 1,234.56
 */
var MESES_BAC_ = { ene: 0, jan: 0, feb: 1, mar: 2, abr: 3, apr: 3, may: 4, jun: 5, jul: 6, ago: 7, aug: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11, dec: 11 };
function parsearBACNotificacion(texto) {
  var t = limpioDavi_(texto);
  if (!/Tipo de Transacci[oó]n/i.test(t) || !/Monto/i.test(t)) return null;
  var ET = '(?=\\s+(?:Comercio|Ciudad y pa[ií]s|Fecha|VISA|MASTER\\s?CARD|AMEX|AMERICAN EXPRESS|Tarjeta|Autorizaci[oó]n|Referencia|Tipo de Transacci[oó]n|Monto|¿Tiene dudas)\\s*:?|\\s*$)';
  function campo(nombre) { var m = t.match(new RegExp(nombre + '\\s*:\\s*(.+?)' + ET, 'i')); return m ? m[1].trim() : ''; }
  var comercio = campo('Comercio'), lugar = campo('Ciudad y pa[ií]s'), fecha = campo('Fecha'), tipo = campo('Tipo de Transacci[oó]n');
  var mt = t.match(/Monto\s*:\s*(USD|CRC|US\$|\$|₡|¢|EUR)\s*([\d.,]*\d)/i);
  var u4 = t.match(/(?:VISA|MASTER\s?CARD|AMEX|AMERICAN EXPRESS|Tarjeta)\s*:\s*[*•xX\s]*(\d{4})\b/i);
  if (!comercio || !mt || !u4) return null;
  if (/declin|rechaz|denegad/i.test(tipo)) return [];
  var f = null, a;
  if ((a = fecha.match(/([A-Za-zé]{3})[a-zé]*\.?\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})\s*([AaPp]\.?\s?[Mm]\.?)?/)) && MESES_BAC_[a[1].toLowerCase().slice(0, 3)] !== undefined) {
    f = [+a[3], MESES_BAC_[a[1].toLowerCase().slice(0, 3)], +a[2], +a[4], +a[5], a[6]];
  } else if ((a = fecha.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4}),?\s+(\d{1,2}):(\d{2})\s*([AaPp]\.?\s?[Mm]\.?)?/))) {
    f = [a[3].length === 2 ? 2000 + +a[3] : +a[3], +a[2] - 1, +a[1], +a[4], +a[5], a[6]];
  }
  if (!f) return null;
  var ap = (f[5] || '').toUpperCase().replace(/[.\s]/g, ''), h = f[3];
  if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0;
  var devol = /devoluci|reversi|anulaci|cr[eé]dito|reembolso/i.test(tipo);
  lugar = lugar.replace(/,\s*Costa Rica$/i, '').replace(/\s+/g, ' ');
  lugar = lugar.toLowerCase().replace(/(^|\s)\S/g, function (x) { return x.toUpperCase(); });
  return [{
    fecha: crearFechaCR(f[0], f[1], f[2], h, f[4]).toISOString(), comercio: comercio, lugar: lugar,
    monto: convertirNumero(mt[2]), moneda: identificarMoneda(mt[1]) || (/EUR/i.test(mt[1]) ? 'USD' : 'CRC'), tipo: devol ? 'ingreso' : 'gasto',
    ultimos4: u4[1], autorizacion: 'BAC-' + (campo('Autorizaci[oó]n') || campo('Referencia')).replace(/\s/g, ''), banco: 'BAC', origen: 'correo'
  }];
}

/**
 * v2.24.0 (#82) · Credix. Llegan dos correos por compra:
 *  1) "Notificación de transacción en su tarjeta Credix" (informacion@): Comercio, Fecha dd/mm/aaaa, Hora, Tarjeta XXXX…1234, Moneda COLONES/DÓLARES, Monto 612350,00 → Gasto.
 *  2) "Hemos procesado su compra" (info@): Tipo "COMPRA 24 cuotas cero interés", Importe CRC 612,350.00, Autorización → no es otra compra:
 *     si trae cuotas cero interés, queda como sugerencia { tcBanco } para pasarla a tasa cero (se confirma en la app).
 */
function parsearCredix(texto) {
  var t = limpioDavi_(texto);
  var ET = '(?=\\s+(?:Comercio|Fecha|Hora|Marca|Tarjeta|Moneda|Monto|Cuenta|Tipo|Importe|Autorizaci[oó]n|Recuerde|Si usted|Agradecemos)\\b|\\s*$)';
  function campo(n) { var m = t.match(new RegExp('\\b' + n + '\\s*:\\s*(.+?)' + ET)); return m ? m[1].trim() : ''; }   // con mayúscula: "en su tarjeta:" no es el campo Tarjeta
  function fechaDe(f, h) {
    var a = f.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if (!a) return null;
    var b = (h || '').match(/(\d{1,2}):(\d{2})/) || [0, 0, 0];
    return crearFechaCR(a[3].length === 2 ? 2000 + +a[3] : +a[3], +a[2] - 1, +a[1], +b[1], +b[2]);
  }
  if (/se registr[oó] una compra en su tarjeta|Notificaci[oó]n de transacci[oó]n en su tarjeta/i.test(t)) {
    var com = campo('Comercio'), f = fechaDe(campo('Fecha'), campo('Hora')), u4 = campo('Tarjeta').match(/(\d{4})\s*$/);
    var mon = campo('Moneda'), mt = campo('Monto');
    var monto = mt ? convertirNumero(mt.replace(/[^\d.,]/g, '')) : null;
    if (!com || !f || !u4 || !monto) return null;
    var moneda = identificarMoneda(mon + ' ' + mt) || 'CRC';
    return [{ fecha: f.toISOString(), comercio: com, monto: monto, moneda: moneda, tipo: 'gasto', ultimos4: u4[1],
      autorizacion: 'CRX-' + claveFechaCR_(f) + '-' + Math.round(monto * 100), banco: 'Credix', origen: 'correo' }];
  }
  if (/se ha procesado el siguiente movimiento|Hemos procesado su compra/i.test(t)) {
    var tipo = campo('Tipo'), imp = campo('Importe'), aut = campo('Autorizaci[oó]n').replace(/\s/g, '');
    var mi = imp.match(/(USD|CRC|US\$|\$|₡|¢)?\s*([\d.,]*\d)/i);
    var cuotas = tipo.match(/(\d{1,2})\s*cuot\w*\s*cero\s*inter/i);
    if (!cuotas) return [];   // compra normal: ya llegó en el otro aviso
    if (!mi) return null;
    var fp = fechaDe(campo('Fecha'), campo('Hora'));
    return [{ tcBanco: true, meses: +cuotas[1], monto: convertirNumero(mi[2]), moneda: identificarMoneda(mi[1] || imp) || 'CRC',
      fecha: (fp || new Date()).toISOString(), aut: 'CRX-' + (aut || claveFechaCR_(fp || new Date())), banco: 'Credix' }];
  }
  return null;
}
/** aaaammddhhmm en hora de Costa Rica (sin depender de Utilities, para las pruebas) */
function claveFechaCR_(d) { var x = new Date(d.getTime() - 6 * 3600000); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return x.getUTCFullYear() + p(x.getUTCMonth() + 1) + p(x.getUTCDate()) + p(x.getUTCHours()) + p(x.getUTCMinutes()); }

/**
 * Despacha el correo de un banco al lector que corresponde.
 * Devuelve una lista de transacciones (vacía = correo entendido pero sin nada que anotar) o null si no se pudo leer.
 */
function parsearCorreoBanco(texto, html, fechaCorreo, banco) {
  var todo = String(texto || '') + '\n' + textoDeHtml_(html);
  if (/credix/i.test(banco || '') || /Credix/.test(todo) && /(se registr[oó] una compra en su tarjeta|se ha procesado el siguiente movimiento)/i.test(todo)) { var cx = parsearCredix(texto) || parsearCredix(textoDeHtml_(html)); if (cx || /credix/i.test(banco || '')) return cx; }   // v2.24.0 (#82)
  if (/Tipo de Transacci[oó]n/i.test(todo) && /Comercio/i.test(todo)) { var bac = parsearBACNotificacion(texto) || parsearBACNotificacion(textoDeHtml_(html)); if (bac) return bac; }   // v2.10.6
  if (/Detalle de Transacciones/i.test(todo)) { var r = parsearBCRTabla(texto, html); if (r) return r; }
  if (/pago de servicios/i.test(todo)) { var s = parsearDavibankServicio(texto, fechaCorreo) || parsearDavibankServicio(textoDeHtml_(html), fechaCorreo); if (s) return s; }
  if (/transacci[oó]n realizada en/i.test(todo)) { var d = parsearDavibankCompra(texto) || parsearDavibankCompra(textoDeHtml_(html)); if (d) return d; }
  if (/recibi[oó] el pago a su tarjeta de cr[eé]dito/i.test(todo)) { var pt = parsearDavibankPagoTarjeta(texto, fechaCorreo) || parsearDavibankPagoTarjeta(textoDeHtml_(html), fechaCorreo); if (pt) return pt; }
  if (/a la cuenta bancaria en (CRC|USD) terminada en/i.test(todo)) { var dc = parsearDavibankCuenta(texto) || parsearDavibankCuenta(textoDeHtml_(html)); if (dc) return dc; }
  if (/env[ií]o exitoso de d[eé]bito en tiempo real/i.test(todo)) return [];   // aviso repetido del mismo SINPE (ya llega el del banco y el de la cuenta)
  if (/SINPE|tiempo real/i.test(todo)) { var x = parsearSINPE(texto) || parsearSINPE(textoDeHtml_(html)); if (x) return [x]; }
  var tx = parsearCorreo(texto, fechaCorreo, banco);
  return tx ? [tx] : null;
}

// Permite usar este archivo en las pruebas (Node). Apps Script lo ignora.
if (typeof module !== 'undefined') {
  module.exports = { parsearCredix: parsearCredix, parsearCorreoBanco: parsearCorreoBanco, parsearCorreo: parsearCorreo, convertirNumero: convertirNumero, extraerMonto: extraerMonto };
}


// =====================================================================
// ParserPrestamo
// =====================================================================
/**
 * ParserPrestamo.js — Lee el comprobante de pago del préstamo (adjunto .txt del BCR).
 *
 * Formato real del BCR: "RECIBO POR PAGO DE PRESTAMOS" (RECIBOPAGOPRESTAMO.TXT).
 * Si llega otro formato, se intenta con el lector general de más abajo.
 *
 * Usa convertirNumero() de Parser.js.
 */

var ETIQUETAS_PRESTAMO = {
  comprobante: /(n[uú]mero\s+de\s+)?(comprobante|transacci[oó]n|referencia|documento|recibo)\b/i,
  principal: /(amortizaci[oó]n|principal|capital|abono\s+a\s+principal)/i,
  intereses: /inter[eé]s(es)?/i,
  polizas: /(p[oó]liza|seguro|desgravamen|incendio)/i,
  total: /(total|monto\s+pagado|monto\s+del\s+pago|monto\s+total)/i,
  fecha: /fecha/i
};

/** Montos que aparecen en una línea (ignora porcentajes y números largos tipo cuenta). */
function montosEnLinea_(linea) {
  var sinPct = linea.replace(/\d+(?:[.,]\d+)?\s*%/g, ' ');
  var re = /(?:₡|¢|CRC|\$|USD)?\s*(\d{1,3}(?:[.,\s]\d{3})+(?:[.,]\d{1,2})?|\d+[.,]\d{1,2})(?!\d)/g;
  var out = [], m;
  while ((m = re.exec(sinPct)) !== null) {
    var n = convertirNumero(m[1]);
    if (n !== null) out.push(n);
  }
  return out;
}

function fechaEnTexto_(texto) {
  var m = texto.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);
  if (m) {
    var a = +m[3]; if (a < 100) a += 2000;
    return new Date(Date.UTC(a, +m[2] - 1, +m[1], 12, 0));
  }
  m = texto.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12, 0));
  return null;
}


/** Recibo real del BCR (RECIBOPAGOPRESTAMO.TXT). Devuelve null si no es ese formato. */
function parsearReciboBCR(texto) {
  var t = String(texto).replace(/\r/g, '');
  if (!/RECIBO POR PAGO DE PRESTAMOS/i.test(t)) return null;
  var n = function (re) { var m = t.match(re); return m ? convertirNumero(m[1]) || 0 : 0; };
  var s = function (re) { var m = t.match(re); return m ? m[1].trim() : ''; };
  var f = t.match(/Fecha\/Hora:\s*(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})(?:\s+(\d{1,2}):(\d{2}))?/i);
  if (!f) return null;
  var polizasOtros = 0, re = /^\s*POL[^\n]*?\s([\d,]+\.\d{2})\s*$/gim, m;
  while ((m = re.exec(t)) !== null) polizasOtros += convertirNumero(m[1]) || 0;
  var capital = n(/Capital Cuota\s+([\d,]+\.\d{2})/i), extra = n(/Abono Extraord\.?\s+([\d,]+\.\d{2})/i);
  var intereses = n(/^\s*Intereses\s+([\d,]+\.\d{2})/im) + n(/Ints Moratorio\s+([\d,]+\.\d{2})/i) +
    n(/Comis\.Atraso\s+([\d,]+\.\d{2})/i) + n(/Comis\.Pag\.Ant\.?\s+([\d,]+\.\d{2})/i);
  var polizas = n(/^\s*Polizas\s+([\d,]+\.\d{2})/im) + polizasOtros;
  var r = {
    fecha: new Date(Date.UTC(+f[3], +f[2] - 1, +f[1], +(f[4] || 12) + 6, +(f[5] || 0))),
    comprobante: s(/Numero de Recibo:\s*(\d+)/i), cuota: Number(s(/Numero de Cuota:\s*(\d+)/i)) || null,
    principal: capital + extra, abonoExtra: extra, intereses: intereses, polizas: polizas,
    total: n(/Total al Cobro\s*:\s*([\d,]+\.\d{2})/i), saldoAnterior: n(/SALDO ANTERIOR\s*:\s*([\d,]+\.\d{2})/i),
    saldoNuevo: n(/NUEVO SALDO\s*:\s*([\d,]+\.\d{2})/i), tasa: (parseFloat(s(/Tasa de interes\s*:\s*([\d.]+)/i)) || 0) / 100,
    cuotasPendientes: Number(s(/Cuotas Pend\.Pago:\s*(\d+)/i)) || null, proximoVenc: null
  };
  var px = t.match(/F-Vence Prox Cuota[;:]\s*(\d{1,2})-(\d{1,2})-(\d{4})/i);
  if (px) r.proximoVenc = new Date(Date.UTC(+px[3], +px[2] - 1, +px[1], 12, 0));
  ['principal', 'abonoExtra', 'intereses', 'polizas', 'total'].forEach(function (k) { r[k] = Math.round(r[k] * 100) / 100; });
  if (!r.total) r.total = Math.round((r.principal + r.intereses + r.polizas) * 100) / 100;
  return r.principal || r.intereses ? r : null;
}

/** ¿Es el estado de cuenta mensual (OP_….TXT)? Ese no se anota. */
function esEstadoCuentaPrestamo(texto) { return /ESTADO DE CUENTA DETALLADO DEL CREDITO/i.test(String(texto)); }

/**
 * Devuelve { fecha, comprobante, principal, intereses, polizas, total } o null.
 * `fechaCorreo` se usa si el texto no trae fecha.
 */
function parsearComprobantePrestamo(texto, fechaCorreo) {
  var recibo = parsearReciboBCR(texto);
  if (recibo) return recibo;
  var lineas = String(texto).replace(/\r/g, '').replace(/ /g, ' ').split('\n');
  var r = { fecha: null, comprobante: null, principal: 0, intereses: 0, polizas: 0, total: null };
  var vistos = { principal: false, intereses: false, polizas: false };

  lineas.forEach(function (l) {
    var linea = l.trim();
    if (!linea) return;
    var low = linea.toLowerCase();

    if (!r.fecha && ETIQUETAS_PRESTAMO.fecha.test(linea)) r.fecha = fechaEnTexto_(linea);

    if (!r.comprobante && ETIQUETAS_PRESTAMO.comprobante.test(linea)) {
      var c = linea.match(/[:#\-]?\s*([A-Z0-9]{5,20})\s*$/i);
      if (c && /\d/.test(c[1])) r.comprobante = c[1];
    }

    var montos = montosEnLinea_(linea);
    if (montos.length === 0) return;
    var valor = montos[montos.length - 1];          // el monto suele ir al final de la línea

    if (/tasa/.test(low)) return;                    // "Tasa de interés 6,56%"
    if (/saldo/.test(low)) return;                   // "Saldo anterior / nuevo saldo"
    if (ETIQUETAS_PRESTAMO.total.test(linea) && !ETIQUETAS_PRESTAMO.intereses.test(linea)) {
      r.total = valor; return;
    }
    if (ETIQUETAS_PRESTAMO.intereses.test(linea)) { r.intereses += valor; vistos.intereses = true; return; }
    if (ETIQUETAS_PRESTAMO.polizas.test(linea)) { r.polizas += valor; vistos.polizas = true; return; }
    if (ETIQUETAS_PRESTAMO.principal.test(linea)) { r.principal += valor; vistos.principal = true; return; }
  });

  if (!vistos.principal && r.total !== null) {
    r.principal = Math.round((r.total - r.intereses - r.polizas) * 100) / 100;
    vistos.principal = r.principal > 0;
  }
  if (!vistos.principal || !vistos.intereses) return null;
  if (r.principal + r.intereses <= 0) return null;   // sin capital ni intereses no es un pago (ej. estado de cuenta)
  r.fecha = r.fecha || fechaCorreo || new Date();
  if (r.total === null) r.total = r.principal + r.intereses + r.polizas;
  ['principal', 'intereses', 'polizas', 'total'].forEach(function (k) { r[k] = Math.round(r[k] * 100) / 100; });
  return r;
}

if (typeof module !== 'undefined') {
  module.exports = { parsearComprobantePrestamo: parsearComprobantePrestamo, parsearReciboBCR: parsearReciboBCR, esEstadoCuentaPrestamo: esEstadoCuentaPrestamo };
}


// =====================================================================
// Hoja
// =====================================================================
/**
 * Hoja.js — Lectura y escritura en la Google Sheet.
 *
 * Las columnas se buscan por el NOMBRE del encabezado, así que podés
 * reordenarlas o agregar columnas nuevas. Lo que no se puede es cambiar
 * el texto de los encabezados ni el nombre de las pestañas.
 */

var FILA_ENCABEZADO = {
  'Movimientos': 4,
  'Cuentas': 4,
  'Tasa Cero': 6,
  'Sobres': 4,
  'Préstamo casa': 15,
  'Tasas BCCR': 4,
  'Reglas': 4,
  'Recurrentes': 4,
  'Config': 4,
  'Abonos tasa cero': 4,
  'Movimientos de sobres': 4,
  'Fondos': 4,
  'Viajes': 4
};

function libro_() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActive();
}

function hoja_(nombre) {
  var h = libro_().getSheetByName(nombre);
  if (!h) throw new Error('No encuentro la pestaña "' + nombre + '". No le cambiés el nombre.');
  return h;
}

/** { 'Encabezado': númeroDeColumna } */
function columnas_(h, filaEnc) {
  var enc = h.getRange(filaEnc, 1, 1, h.getLastColumn()).getDisplayValues()[0];
  var m = {};
  enc.forEach(function (t, i) { t = String(t).trim(); if (t && !m[t]) m[t] = i + 1; });
  return m;
}

function exigir_(cols, nombres, pestaña) {
  nombres.forEach(function (n) {
    if (!cols[n]) throw new Error('Falta la columna "' + n + '" en la pestaña ' + pestaña + '.');
  });
}

/**
 * Lee una tabla y devuelve las filas donde la columna `clave` tiene algo.
 * Cada fila es un objeto { _fila: número, 'Encabezado': valor, ... }.
 */
function leerTabla_(nombre, clave) {
  var h = hoja_(nombre);
  var f0 = FILA_ENCABEZADO[nombre];
  var cols = columnas_(h, f0);
  exigir_(cols, [clave], nombre);
  var n = h.getLastRow() - f0;
  var filas = [];
  if (n > 0) {
    var datos = h.getRange(f0 + 1, 1, n, h.getLastColumn()).getValues();
    var ci = cols[clave] - 1;
    datos.forEach(function (r, i) {
      if (r[ci] === '' || r[ci] === null) return;
      var o = { _fila: f0 + 1 + i };
      for (var k in cols) o[k] = r[cols[k] - 1];
      filas.push(o);
    });
  }
  return { hoja: h, cols: cols, filas: filas, filaEnc: f0 };
}

/** Agrega al final del encabezado las columnas que falten (para versiones nuevas sin tocar la hoja a mano). */
function asegurarColumnas_(nombre, columnas) {
  var h = hoja_(nombre), f0 = FILA_ENCABEZADO[nombre];
  var cols = columnas_(h, f0), ultima = h.getLastColumn();
  columnas.forEach(function (c) {
    if (cols[c]) return;
    ultima++;
    h.getRange(f0, ultima).setValue(c);
    cols[c] = ultima;
  });
  columnas.forEach(function (c) { formatoEncabezado_(h, f0, cols[c]); });
  return cols;
}

/** Copia el formato del título de la izquierda (color, letra, alto) y deja la columna con buen ancho. */
function formatoEncabezado_(h, f0, col) {
  if (col <= 1) return;
  var tipo = SpreadsheetApp.CopyPasteType ? SpreadsheetApp.CopyPasteType.PASTE_FORMAT : null;
  if (tipo) h.getRange(f0, col - 1).copyTo(h.getRange(f0, col), tipo, false);
  h.getRange(f0, col).setWrap(true);
  h.setColumnWidth(col, 130);
}

/** Primera fila vacía en la columna `col` (debajo del encabezado). Agrega filas si hace falta. */
function primeraFilaVacia_(h, filaEnc, col) {
  var max = h.getMaxRows();
  var n = Math.max(max - filaEnc, 1);
  var v = h.getRange(filaEnc + 1, col, n, 1).getValues();
  for (var i = 0; i < v.length; i++) {
    if (v[i][0] === '' || v[i][0] === null) return filaEnc + 1 + i;
  }
  h.insertRowsAfter(max, 200);
  return max + 1;
}

/**
 * Escribe los valores de `obj` ({ 'Encabezado': valor }) en la fila indicada.
 * Nunca sobrescribe una celda que tenga fórmula.
 */
function escribirFila_(h, fila, cols, obj) {
  var ultimaCol = h.getLastColumn();
  var rango = h.getRange(fila, 1, 1, ultimaCol);
  var formulas = rango.getFormulas()[0];
  var valores = rango.getValues()[0];
  var cambio = false;
  for (var k in obj) {
    var c = cols[k];
    if (!c || formulas[c - 1]) continue;
    valores[c - 1] = obj[k] === undefined ? '' : obj[k];
    cambio = true;
  }
  if (!cambio) return;
  // Se escriben solo las celdas sin fórmula, en bloques contiguos
  var inicio = null;
  for (var i = 0; i <= ultimaCol; i++) {
    var libre = i < ultimaCol && !formulas[i];
    if (libre && inicio === null) inicio = i;
    if (!libre && inicio !== null) {
      var bloque = valores.slice(inicio, i);
      if (algunoFueraDeLista_(h, fila, inicio + 1, bloque)) permitirFueraDeLista_(h, fila, inicio + 1, i - inicio);   // v2.10.10: antes de escribir
      // v2.10.10: Google junta las escrituras y el error de validación sale después (fuera del try): flush() lo trae acá
      try { h.getRange(fila, inicio + 1, 1, i - inicio).setValues([bloque]); vaciar_(); }
      catch (e) {
        // v2.10.8: una columna con lista desplegable que rechaza otros valores (ej. "Cuenta / tarjeta" con Efectivo o Familia ••1234):
        // se le permite aceptar otros valores (queda solo el aviso de la hoja) y se vuelve a escribir
        if (!permitirFueraDeLista_(h, fila, inicio + 1, i - inicio)) throw e;
        h.getRange(fila, inicio + 1, 1, i - inicio).setValues([bloque]); vaciar_();
      }
      inicio = null;
    }
  }
}

/** ¿Algún valor nuevo no está en la lista desplegable (que rechaza) de su celda? */
function algunoFueraDeLista_(h, fila, col0, bloque) {
  try {
    var reglas = h.getRange(fila, col0, 1, bloque.length).getDataValidations()[0];
    return reglas.some(function (r, i) {
      var v = bloque[i];
      if (!r || r.getAllowInvalid() || v === '' || v === null || v === undefined) return false;
      var tipo = String(r.getCriteriaType()), cv = r.getCriteriaValues() || [];
      var lista = /VALUE_IN_LIST/.test(tipo) ? (cv[0] || []) : /VALUE_IN_RANGE/.test(tipo) && cv[0] && cv[0].getValues ? [].concat.apply([], cv[0].getValues()) : null;
      if (!lista) return false;
      return !lista.some(function (x) { return String(x).trim() === String(v).trim(); });
    });
  } catch (e) { console.log('algunoFueraDeLista_: ' + e); return false; }
}

/** Aplica ya las escrituras pendientes (para que un error salga en el momento) */
function vaciar_() { if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.flush) SpreadsheetApp.flush(); }

/** Cambia las validaciones de lista "rechazar entrada" de esas columnas a "mostrar advertencia". Devuelve true si cambió alguna. */
function permitirFueraDeLista_(h, fila, col0, n) {
  var cambio = false;
  try {
    var reglas = h.getRange(fila, col0, 1, n).getDataValidations()[0];
    reglas.forEach(function (r, i) {
      if (!r || r.getAllowInvalid()) return;
      var col = col0 + i, total = h.getMaxRows(), rango = h.getRange(1, col, total, 1), todas = rango.getDataValidations();
      rango.setDataValidations(todas.map(function (fila1) { var x = fila1[0]; return [x && !x.getAllowInvalid() ? x.copy().setAllowInvalid(true).build() : x]; }));
      cambio = true;
    });
  } catch (e) { console.log('permitirFueraDeLista_: ' + e); }
  return cambio;
}

/** Fecha → texto ISO (google.script.run no acepta objetos Date). */
function iso_(v) {
  if (v instanceof Date) return v.toISOString();
  if (v === '' || v === null || v === undefined) return null;
  var m = String(v).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);   // fecha escrita como texto: 31/10/2026
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 12).toISOString();
  return v;
}

function num_(v) {
  if (typeof v === 'number') return v;
  if (v === '' || v === null || v === undefined) return null;
  // v2.2.1: números escritos como texto en la hoja ("₡32 978,54", "$1 245,00", con espacios normales o duros)
  var t = String(v).replace(/[^\d,.\-]/g, '');
  if (!t || !/\d/.test(t)) return null;
  var n = convertirNumero(t);
  return n === null ? null : n;
}

function texto_(v) {
  return v === null || v === undefined ? '' : String(v).trim();
}
/** v2.19.2 (#75): autorización para comparar. La hoja convierte "00102853" en el número 102853 → se comparan sin ceros a la izquierda. */
function autKey_(v) { var s = texto_(v); return /^\d+$/.test(s) ? s.replace(/^0+(?=\d)/, '') : s; }
/** v2.19.2 (#75): huella de una compra del correo (tarjeta, monto, moneda, minuto y comercio) por si la autorización no coincide */
function huellaCompra_(fecha, monto, moneda, cuenta, comercio) {
  var d = fecha instanceof Date ? fecha : new Date(fecha); if (isNaN(d.getTime())) return '';
  return [Math.floor(d.getTime() / 60000), Math.round((Number(monto) || 0) * 100), texto_(moneda) || 'CRC', texto_(cuenta).toLowerCase(), texto_(comercio).toLowerCase().replace(/\s+/g, ' ')].join('|');
}

/** Lee una lista de la pestaña Config por el título de su columna (ej. "Categorías"). */
function listaConfig_(titulo) {
  var h = hoja_('Config');
  var cols = columnas_(h, 4);
  if (!cols[titulo]) return [];
  var v = h.getRange(5, cols[titulo], Math.max(30, Math.min(300, h.getLastRow() - 4)), 1).getValues();   // v2.13.0: más de 30
  return v.map(function (r) { return texto_(r[0]); }).filter(String);
}


// =====================================================================
// Codigo
// =====================================================================
/**
 * Codigo.js — La web app: muestra la página y responde a lo que pide.
 */

/**
 * Codigo — La app vive en GitHub Pages (carpeta web/). Este código es el
 * "servidor": recibe los pedidos de la app (doPost) y lee/escribe la hoja.
 */
function doGet() {
  return ContentService.createTextOutput('Finanzas: servidor funcionando. La app se abre desde GitHub Pages.');
}

/** Ejecutar UNA vez desde el editor: guarda la hoja, la zona horaria y activa lo automático. */
function configurarInicial() {
  var libro = SpreadsheetApp.getActive();
  if (!libro) throw new Error('Abrí Apps Script desde la hoja: Extensiones → Apps Script.');
  var p = PropertiesService.getScriptProperties();
  p.setProperty('SHEET_ID', libro.getId());
  libro.setSpreadsheetTimeZone('America/Costa_Rica');
  if (!p.getProperty('CLAVE_APP')) p.setProperty('CLAVE_APP', nuevaClave_());
  activarAutomatico();
  console.log('✅ Listo. Hoja: ' + libro.getName() + '. Correos cada 15 min; recurrentes y recordatorios cada día.');
  verClaveApp();
}

function nuevaClave_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32);
}

/** Muestra la clave que se escribe en la app (Configuración → Conexión). */
function verClaveApp() {
  console.log('🔑 Clave de la app: ' + PropertiesService.getScriptProperties().getProperty('CLAVE_APP'));
}

/** Crea una clave nueva (la anterior deja de funcionar en todos los teléfonos). */
function cambiarClaveApp() {
  PropertiesService.getScriptProperties().setProperty('CLAVE_APP', nuevaClave_());
  verClaveApp();
}

// ---------------------------------------------------------------------
// LECTURA: todo lo que la app necesita, en una sola llamada
// ---------------------------------------------------------------------
// v2.23.0 (#78 B): DATOS LISTOS. Armar los datos lee toda la hoja (varios segundos). Se guardan armados en la caché del
// servidor (en pedazos, 6 h) con su marca: mientras nada cambie, abrir la app los recibe al instante. Cada cambio mueve la
// marca; el siguiente que pide los datos los vuelve a armar, y después de leer correos se dejan armados de una vez.
// La fecha "hoy" y los ajustes (PIN, servicios, dispositivos…) se ponen frescos en cada entrega.
var DATOS_TROZO_ = 30000;   // caracteres (hasta 3 bytes c/u: queda bajo el límite de 100 KB por pedazo)
function datosRapidos_() {
  var marca = marcaDatos_(), c = null;
  try { c = CacheService.getScriptCache(); } catch (e) { c = null; }
  if (c) {
    try {
      var meta = JSON.parse(c.get('DATOS_META') || 'null');
      if (meta && meta.marca === marca && meta.n > 0 && meta.v === verDatos_()) {   // v2.24.0: una versión nueva del servidor arma de nuevo
        var claves = []; for (var i = 0; i < meta.n; i++) claves.push('DATOS_' + i);
        var trozos = c.getAll(claves), s = '';
        for (i = 0; i < meta.n; i++) { if (trozos['DATOS_' + i] == null) { s = null; break; } s += trozos['DATOS_' + i]; }
        if (s && s.length === meta.largo) return frescoDatos_(s);
      }
    } catch (e) { console.log('Caché de datos: ' + e); }
  }
  var json = obtenerDatos_(true);
  if (c) guardarDatosCache_(c, json, marca);
  return frescoDatos_(json);
}
function verDatos_() { return typeof VERSION_APP !== 'undefined' ? VERSION_APP : ''; }
function guardarDatosCache_(c, json, marca) {
  try {
    var n = Math.ceil(json.length / DATOS_TROZO_); if (!n || n > 200) return;
    var o = {}; for (var i = 0; i < n; i++) o['DATOS_' + i] = json.substr(i * DATOS_TROZO_, DATOS_TROZO_);
    c.putAll(o, 21600);
    c.put('DATOS_META', JSON.stringify({ marca: marca, n: n, largo: json.length, v: verDatos_() }), 21600);
  } catch (e) { console.log('Guardar caché de datos: ' + e); }
}
/** Pone "hoy" y los ajustes del momento en los datos armados */
function frescoDatos_(s) {
  var aj = (function () { try { return JSON.stringify(obtenerAjustes_()); } catch (e) { return 'null'; } })();
  return s.replace(/^\{"hoy":"[^"]*"/, '{"hoy":"' + new Date().toISOString() + '"').replace('"ajustes":"@@AJUSTES@@"', function () { return '"ajustes":' + aj; });
}
/** Después de leer correos con cambios: deja los datos armados para que la próxima apertura sea instantánea */
function precalentarDatos_() { try { datosRapidos_(); } catch (e) { console.log('Precalentar: ' + e); } }

function obtenerDatos_(paraCache) {
  var marca0 = marcaDatos_();   // v2.14: se lee ANTES de leer la hoja (si algo cambia mientras tanto, la próxima vez trae todo)
  try { asegurarTiposV28_(); } catch (e) { console.log(e); }
  var cfgH = hoja_('Config');
  var tc = num_(cfgH.getRange('B15').getValue()) || 0;

  var cuentas = leerTabla_('Cuentas', 'Nombre (único)').filas.map(function (r) {
    return {
      fila: r._fila, nombre: texto_(r['Nombre (único)']), tipo: texto_(r['Tipo']), banco: texto_(r['Banco']),
      ultimos4: texto_(r['Últimos 4']), moneda: texto_(r['Moneda principal']) || 'CRC',
      limiteCRC: num_(r['Límite ₡']), limiteUSD: num_(r['Límite $']),
      diaCorte: num_(r['Día de corte']), diaPago: num_(r['Día de pago']),
      activa: texto_(r['Activa']) !== 'No',
      saldoCRC: num_(r['Saldo actual ₡']), saldoUSD: num_(r['Saldo actual $']), fechaSaldo: iso_(r['Fecha del saldo']), notas: texto_(r['Notas'])
    };
  });

  var mov = leerTabla_('Movimientos', 'Fecha').filas;
  var movimientos = mov.slice(-3000).map(movObjeto_);

  // las preparaciones de versiones anteriores solo corren hasta que quedan hechas (una lectura de propiedades)
  if (PropertiesService.getScriptProperties().getProperty('V17_LISTO') !== 'si') { prepararSobresV16_(); prepararV161_(); prepararV17_(); }
  if (PropertiesService.getScriptProperties().getProperty('V22_LISTO') !== 'si') prepararV22_();
  var sobres = leerTabla_('Sobres', 'Sobre');
  var formulasSob = sobres.hoja.getRange(1, sobres.cols['Asignado por mes'], sobres.hoja.getLastRow(), 1).getFormulas();
  var listaSobres = sobres.filas.map(function (r) {
    return {
      fila: r._fila, nombre: texto_(r['Sobre']), moneda: texto_(r['Moneda']) || 'CRC',
      asignado: num_(r['Asignado por mes']), tipo: texto_(r['Tipo']) || 'Variable', notas: texto_(r['Notas']),
      asignadoAuto: !!formulasSob[r._fila - 1][0],
      saldoInicial: num_(r['Saldo inicial']) || 0, ajuste: texto_(r['Ajuste del reparto']) === 'Sí', meta: num_(r['Meta']),
      archivado: texto_(r['Archivado']) === 'Sí'   // v2.14 (#58f)
    };
  });

  var tasaCero = leerTabla_('Tasa Cero', 'Descripción').filas.filter(function (r) { return texto_(r['Estado']) !== 'Quitada'; }).map(function (r) {
    return {
      fila: r._fila, descripcion: texto_(r['Descripción']), tarjeta: texto_(r['Tarjeta']),
      fechaCompra: iso_(r['Fecha de compra']), monto: num_(r['Monto total']) || 0, moneda: texto_(r['Moneda']) || 'CRC',
      meses: num_(r['Meses']) || 1, primeraCuota: iso_(r['Primera cuota']), abonos: []
    };
  });
  // Abonos extra: se unen a su compra por descripción + tarjeta
  leerAbonosTC_().forEach(function (a) {
    var t = tasaCero.filter(function (x) { return x.descripcion === a.compra && (!a.tarjeta || x.tarjeta === a.tarjeta); })[0];
    if (t) t.abonos.push(a);
  });

  return JSON.stringify({
    hoy: new Date().toISOString(),
    marca: marca0,
    tipoCambio: tc,
    cuentas: cuentas,
    movimientos: movimientos,
    sobres: listaSobres,
    tasaCero: tasaCero,
    prestamo: datosPrestamo_(),
    tasas: leerTabla_('Tasas BCCR', 'Fecha de la TBP (día 7)').filas.slice(-24).map(function (r) {
      return { fecha: iso_(r['Fecha de la TBP (día 7)']), tbp: num_(r['TBP']), tasa: num_(r['Tasa del préstamo']) };
    }),
    categorias: listaConfig_('Categorías'),
    reglas: leerTabla_('Reglas', 'Si el comercio contiene').filas.map(function (r) { return { fila: r._fila, patron: texto_(r['Si el comercio contiene']), categoria: texto_(r['Categoría']), sobre: texto_(r['Sobre']) }; }).filter(function (r) { return r.patron; }),
    tiposCuenta: listaConfig_('Tipos de cuenta'),
    tiposMovimiento: listaConfig_('Tipo de movimiento'),
    sobreEspecial: sobresEspeciales_(listaSobres.map(function (s) { return s.nombre; })),
    sobresMov: leerSobresMov_(),
    ajustes: paraCache ? '@@AJUSTES@@' : (function () { try { return obtenerAjustes_(); } catch (e) { return null; } })(),
    fondos: leerFondos_(),
    recurrentes: (function () { try { return leerRecurrentes_(); } catch (e) { return []; } })(),   // v2.14 (#58e)
    viajes: leerViajes_(),
    sobresDesde: PropertiesService.getScriptProperties().getProperty('SOBRES_DESDE'),
    tcSugeridas: tcSugeridas_(),   // v2.24.0 (#82): compras que el banco pasó a cuotas cero interés (Credix)
    ultimaRevision: PropertiesService.getScriptProperties().getProperty('ULTIMA_REVISION')
  });
}

function datosPrestamo_() {
  var t = leerTabla_('Préstamo casa', 'Fecha de pago');
  var h = t.hoja;
  // Cuadro de indicadores (celdas fijas de la pestaña)
  var g = h.getRange('G4:G11').getValues().map(function (r) { return r[0]; });
  var c = h.getRange('C4:C11').getValues().map(function (r) { return r[0]; });
  var k = h.getRange('K5:K8').getValues().map(function (r) { return r[0]; });
  return {
    operacion: texto_(c[0]), saldoInicial: num_(c[1]), plazo: num_(c[3]),
    tbp: num_(c[6]), tasa: num_(c[7]),
    saldo: num_(g[0]), pagadoPct: num_(g[1]), cuotasPagadas: num_(g[2]), restantes: num_(g[3]),
    ultimoPago: iso_(g[4]), proximoVenc: iso_(g[5]), interesesTotal: num_(g[7]),
    estimado: { principal: num_(k[0]), intereses: num_(k[1]), polizas: num_(k[2]), total: num_(k[3]) },
    pagos: t.filas.map(function (r) {
      return {
        fecha: iso_(r['Fecha de pago']), comprobante: texto_(r['N° comprobante']),
        principal: num_(r['Abono principal']) || 0, intereses: num_(r['Intereses']) || 0,
        polizas: (num_(r['Pólizas']) || 0) + (num_(r['Pólizas BCR']) || 0),
        total: num_(r['Total pagado']) || 0, saldo: num_(r['Saldo']),
        tbp: num_(r['TBP (tasa real)']), tasa: num_(r['Tasa BCR']),
        vence: iso_(r['Vence (día 7)']), anticipo: num_(r['Días de anticipo']),
        cuota: num_(r['Cuota #']), polVida: num_(r['Pólizas']), polBCR: num_(r['Pólizas BCR']), ajuste: num_(r['Ajuste'])   // v2.25.0 (#85): detalle de cada pago
      };
    })
  };
}

// ---------------------------------------------------------------------
// ESCRITURA
// ---------------------------------------------------------------------
function conBloqueo_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(45000)) throw new Error('El servidor está ocupado revisando correos (candado). Probá en un minuto.');   // v2.35.0: antes 20 s
  try { return fn(); } finally { lock.releaseLock(); }
}

function fechaDe_(isoOTexto) {
  var d = new Date(isoOTexto);
  if (isNaN(d.getTime())) throw new Error('Fecha inválida: ' + isoOTexto);
  return d;
}

/** Crea o actualiza un movimiento. `m.fila` vacío = nuevo. */
function guardarMovimiento_(m) {
  return conBloqueo_(function () {
    if (/→/.test(m.tipo || '')) { try { asegurarTiposV28_(); } catch (e) { console.log(e); } }
    var t = leerTabla_('Movimientos', 'Fecha');
    // v2.3.1: un movimiento nuevo con el mismo número de autorización/documento no se agrega dos veces
    if (!m.fila && m.autorizacion) {
      var ya = t.filas.filter(function (r) { return autKey_(r['Autorización']) === autKey_(m.autorizacion); })[0];
      if (ya) return ya._fila;
    }
    // el origen tiene que ser uno de la lista de Config (si la columna tiene validación, otro valor da error)
    var origenes = listaConfig_('Origen');
    if (origenes.length && origenes.indexOf(m.origen || 'Manual') < 0) m.origen = origenes.indexOf('Manual') >= 0 ? 'Manual' : origenes[0];
    var fila = m.fila || primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Fecha']);
    if (m.fila) verificarFila_(t.hoja, m.fila, t.cols, m.control);
    var datosMov = {
      'Fecha': fechaDe_(m.fecha),
      'Comercio / descripción': m.comercio || '',
      'Lugar': m.lugar || '',
      'Monto': Number(m.monto),
      'Moneda': m.moneda,
      'Tipo': m.tipo,
      'Cuenta / tarjeta': m.cuenta || '',
      'Categoría': m.categoria || '',
      'Sobre': m.sobre || '',
      'Origen': m.origen || 'Manual',
      'Autorización': m.autorizacion || '',
      'Nota': m.nota || ''
    };
    // v2.10.0: compras de viaje anotadas a mano ("+Comida@id") o retiros para efectivo del viaje
    if (m.viaje !== undefined && m.viaje !== null) { if (!t.cols['Viaje']) { asegurarColumnas_('Movimientos', ['Viaje']); t = leerTabla_('Movimientos', 'Fecha'); } datosMov['Viaje'] = m.viaje; }
    try { escribirFila_(t.hoja, fila, t.cols, datosMov); }
    catch (e) {   // v2.10.9: si no se pudo escribir completo, un movimiento nuevo no queda a medias en la hoja
      if (!m.fila) { try { t.hoja.getRange(fila, 1, 1, t.hoja.getLastColumn()).getFormulas()[0].forEach(function (f, i) { if (!f) t.hoja.getRange(fila, i + 1).clearContent(); }); } catch (e2) { console.log(e2); } }
      throw e;
    }
    if (m.recordarRegla && m.comercio && (m.categoria || m.sobre)) guardarRegla_(m.comercio, m.categoria, m.sobre);
    if (m.fila) { try { fechaSobresDeMov_(m.fila, m.fecha); } catch (e) { console.log(e); } }
    return fila;
  });
}

/** v2.6.0: si cambia la fecha de un movimiento, sus filas en "Movimientos de sobres" toman la fecha nueva. */
function fechaSobresDeMov_(fila, fecha) {
  if (!fecha || !libro_().getSheetByName('Movimientos de sobres')) return 0;
  var t = leerTabla_('Movimientos de sobres', 'Fecha'), c = t.cols['Movimiento'], f = fechaDe_(fecha), n = 0;
  if (!c) return 0;
  t.filas.forEach(function (r) {
    if (String(num_(r['Movimiento'])) !== String(fila)) return;
    var antes = r['Fecha'] instanceof Date ? r['Fecha'].getTime() : null;
    if (antes !== f.getTime()) { t.hoja.getRange(r._fila, t.cols['Fecha']).setValue(f); n++; }
  });
  return n;
}

/** Evita editar/borrar la fila equivocada si la hoja cambió mientras la app estaba abierta. */
/** Una fila de Movimientos como la ve la app (también la usa el aviso push, v2.22.0) */
function movObjeto_(r) {
  return {
    fila: r._fila, fecha: iso_(r['Fecha']), comercio: texto_(r['Comercio / descripción']), lugar: texto_(r['Lugar']),
    monto: num_(r['Monto']) || 0, moneda: texto_(r['Moneda']) || 'CRC', tipo: texto_(r['Tipo']) || 'Gasto',
    cuenta: texto_(r['Cuenta / tarjeta']), categoria: texto_(r['Categoría']), sobre: texto_(r['Sobre']),
    origen: texto_(r['Origen']), autorizacion: texto_(r['Autorización']), nota: texto_(r['Nota']),
    subcuenta: texto_(r['Subcuenta']), viaje: texto_(r['Viaje']), para: texto_(r['Para otra persona']), cobro: texto_(r['Cobro']), desde: texto_(r['Desde']), division: texto_(r['División'])
  };
}

function verificarFila_(h, fila, cols, control) {
  if (!control) return;
  var v = h.getRange(fila, 1, 1, h.getLastColumn()).getValues()[0];
  var monto = num_(v[cols['Monto'] - 1]), mal = Math.abs((monto || 0) - Number(control.monto)) > 0.001;
  // v2.22.0 (#78 E): con varios dispositivos, además del monto se revisan la fecha (al minuto) y el comercio si vienen
  if (!mal && control.fecha && cols['Fecha']) {
    var f = v[cols['Fecha'] - 1], a = f instanceof Date ? f : new Date(f), b = new Date(control.fecha);
    if (!isNaN(a.getTime()) && !isNaN(b.getTime()) && Math.floor(a.getTime() / 60000) !== Math.floor(b.getTime() / 60000)) mal = true;
  }
  if (!mal && control.comercio !== undefined && cols['Comercio / descripción']) {
    if (texto_(v[cols['Comercio / descripción'] - 1]).toLowerCase() !== texto_(control.comercio).toLowerCase()) mal = true;
  }
  if (mal) throw new Error('La hoja cambió desde que abriste la app. Tocá Configuración → Recargar datos e intentá de nuevo.');
}

function eliminarMovimiento_(fila, control) {
  return conBloqueo_(function () {
    var t = leerTabla_('Movimientos', 'Fecha');
    verificarFila_(t.hoja, fila, t.cols, control);
    t.hoja.deleteRow(fila);
    // 1.9: las pestañas que apuntan a un movimiento por su número de fila se corren una fila (y se borran las del movimiento eliminado)
    ajustarReferencias_('Movimientos de sobres', 'Fecha', fila);
    ajustarReferencias_('Abonos tasa cero', 'Fecha', fila);
    return true;
  });
}
function ajustarReferencias_(pestaña, clave, fila) {
  if (!libro_().getSheetByName(pestaña)) return;
  var t = leerTabla_(pestaña, clave), c = t.cols['Movimiento'];
  if (!c) return;
  var borrar = [];
  t.filas.forEach(function (r) {
    var m = num_(r['Movimiento']);
    if (!m) return;
    if (m === fila) { if (pestaña === 'Movimientos de sobres' || (pestaña === 'Abonos tasa cero' && tipoAbonoDe_(r['Tipo']) === 'pago')) borrar.push(r._fila); else t.hoja.getRange(r._fila, c).setValue(''); }
    else if (m > fila) t.hoja.getRange(r._fila, c).setValue(m - 1);
  });
  borrar.sort(function (a, b) { return b - a; }).forEach(function (f) { t.hoja.deleteRow(f); });
}

function guardarRegla_(patron, categoria, sobre) {
  var t = leerTabla_('Reglas', 'Si el comercio contiene');
  var p = String(patron).trim().toUpperCase();
  var existente = t.filas.filter(function (r) { return texto_(r['Si el comercio contiene']).toUpperCase() === p; })[0];
  var fila = existente ? existente._fila : primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Si el comercio contiene']);
  escribirFila_(t.hoja, fila, t.cols, { 'Si el comercio contiene': p, 'Categoría': categoria || '', 'Sobre': sobre || '' });
}

// ---------------------------------------------------------------------
// v2.13.0 (#58) · TODO DESDE LA APP: categorías, reglas y tasa cero
// ---------------------------------------------------------------------
/** Escribe una columna entera (desde la fila `desde`); si una lista desplegable rechaza un valor, la pasa a "advertencia" y reintenta. */
function escribirColumna_(h, desde, col, valores) {
  if (!valores.length) return;
  var r = h.getRange(desde, col, valores.length, 1), datos = valores.map(function (v) { return [v]; });
  try { r.setValues(datos); vaciar_(); }
  catch (e) { if (!permitirFueraDeLista_(h, desde, col, 1)) throw e; r.setValues(datos); vaciar_(); }
}
/** Guarda la lista de categorías (pestaña Config, columna "Categorías"). */
function guardarCategorias_(lista) {
  return conBloqueo_(function () {
    var h = hoja_('Config'), cols = columnas_(h, 4), c = cols['Categorías'];
    if (!c) throw new Error('No encontré la columna "Categorías" en la pestaña Config.');
    var limpia = [], vistos = {};
    (lista || []).forEach(function (x) { x = String(x || '').trim(); if (x && !vistos[x.toLowerCase()]) { vistos[x.toLowerCase()] = 1; limpia.push(x); } });
    var largo = Math.max(30, limpia.length, h.getLastRow() - 4);
    var v = []; for (var i = 0; i < largo; i++) v.push(limpia[i] || '');
    escribirColumna_(h, 5, c, v);
    return limpia.length;
  });
}
/** Cambia el nombre de una categoría; con `mover`, también en los movimientos y las reglas. */
function renombrarCategoria_(viejo, nuevo, mover) {
  viejo = String(viejo || '').trim(); nuevo = String(nuevo || '').trim();
  if (!viejo || !nuevo) throw new Error('Falta el nombre.');
  var lista = listaConfig_('Categorías').map(function (x) { return x === viejo ? nuevo : x; });
  if (lista.indexOf(nuevo) < 0) lista.push(nuevo);
  guardarCategorias_(lista);
  var r = { movimientos: 0, reglas: 0 };
  if (!mover) return r;
  return conBloqueo_(function () {
    [['Movimientos', 'Fecha', 'movimientos'], ['Reglas', 'Si el comercio contiene', 'reglas']].forEach(function (x) {
      var t = leerTabla_(x[0], x[1]), c = t.cols['Categoría']; if (!c || !t.filas.length) return;
      var ini = t.filaEnc + 1, n = t.hoja.getLastRow() - t.filaEnc; if (n <= 0) return;
      var vals = t.hoja.getRange(ini, c, n, 1).getValues().map(function (f) { return f[0]; }), cambio = 0;
      vals = vals.map(function (v) { if (String(v).trim() === viejo) { cambio++; return nuevo; } return v; });
      if (cambio) escribirColumna_(t.hoja, ini, c, vals);
      r[x[2]] = cambio;
    });
    return r;
  });
}
/** Edita una regla (comercio → categoría / sobre). ctl = texto anterior, para no tocar otra fila. */
function editarRegla_(fila, regla, ctl) {
  return conBloqueo_(function () {
    var t = leerTabla_('Reglas', 'Si el comercio contiene');
    var ex = t.filas.filter(function (r) { return r._fila === fila; })[0];
    if (!ex || texto_(ex['Si el comercio contiene']).toUpperCase() !== String(ctl || '').toUpperCase()) throw new Error('La regla cambió en la hoja. Recargá los datos.');
    var p = String(regla.patron || '').trim().toUpperCase(); if (!p) throw new Error('Falta el texto del comercio.');
    escribirFila_(t.hoja, fila, t.cols, { 'Si el comercio contiene': p, 'Categoría': regla.categoria || '', 'Sobre': regla.sobre || '' });
    return true;
  });
}
function eliminarRegla_(fila, ctl) {
  return conBloqueo_(function () {
    var t = leerTabla_('Reglas', 'Si el comercio contiene');
    var ex = t.filas.filter(function (r) { return r._fila === fila; })[0];
    if (!ex || texto_(ex['Si el comercio contiene']).toUpperCase() !== String(ctl || '').toUpperCase()) throw new Error('La regla cambió en la hoja. Recargá los datos.');
    t.hoja.deleteRow(fila);
    return true;
  });
}
/** Busca en Movimientos la compra tasa cero y sus cuotas al corte (TC-<fila>-n). */
function movsDeTasaCero_(t, fila, antes, z) {
  var compra = null, cuotas = [], porFecha = null;
  var dia = function (x) { return x && typeof x.getFullYear === 'function' ? Utilities_fecha_(x) : ''; };
  var fz = z ? dia(z['Fecha de compra']) : '', mz = z ? num_(z['Monto total']) : null;
  t.filas.forEach(function (r) {
    var tipo = texto_(r['Tipo']), aut = texto_(r['Autorización']);
    if (tipo === 'Cuota tasa cero' && aut.indexOf('TC-' + fila + '-') === 0) { cuotas.push(r); return; }
    if (tipo !== 'Compra tasa cero' || texto_(r['Cuenta / tarjeta']) !== antes.tarjeta) return;
    if (!compra && texto_(r['Comercio / descripción']) === antes.descripcion) compra = r;
    else if (!porFecha && fz && dia(r['Fecha']) === fz && mz !== null && Math.abs(num_(r['Monto']) - mz) < 0.01) porFecha = r;   // la descripción se cambió antes
  });
  return { compra: compra || porFecha, cuotas: cuotas };
}
function Utilities_fecha_(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
/**
 * Edita una compra tasa cero. d = { descripcion, tarjeta, monto, meses, primeraCuota (ISO) }; antes = { descripcion, tarjeta }.
 * Si cambia la tarjeta o la descripción, arregla también la compra original, los abonos y las cuotas ya cargadas.
 */
function editarTasaCero_(fila, d, antes) {
  return conBloqueo_(function () {
    var z = leerTabla_('Tasa Cero', 'Descripción'), r = z.filas.filter(function (x) { return x._fila === fila; })[0];
    if (!r || texto_(r['Descripción']) !== antes.descripcion) throw new Error('La compra cambió en la hoja. Recargá los datos.');
    var desc = String(d.descripcion || '').trim() || antes.descripcion, tj = d.tarjeta || antes.tarjeta, zAntes = { 'Fecha de compra': r['Fecha de compra'], 'Monto total': r['Monto total'] };
    escribirFila_(z.hoja, fila, z.cols, { 'Descripción': desc, 'Tarjeta': tj, 'Monto total': Number(d.monto) || num_(r['Monto total']), 'Meses': Number(d.meses) || num_(r['Meses']), 'Primera cuota': d.primeraCuota ? fechaDe_(d.primeraCuota) : r['Primera cuota'] });
    var res = { compra: 0, abonos: 0, cuotas: 0 };
    var t = leerTabla_('Movimientos', 'Fecha'), m = movsDeTasaCero_(t, fila, antes, zAntes);
    if (m.compra) { var cm = { 'Cuenta / tarjeta': tj }; if (Number(d.monto)) cm['Monto'] = Number(d.monto); escribirFila_(t.hoja, m.compra._fila, t.cols, cm); res.compra = 1; }
    m.cuotas.forEach(function (q) {
      var com = texto_(q['Comercio / descripción']).replace(antes.descripcion, desc);
      escribirFila_(t.hoja, q._fila, t.cols, { 'Cuenta / tarjeta': tj, 'Comercio / descripción': com }); res.cuotas++;
    });
    if (libro_().getSheetByName('Abonos tasa cero') && (desc !== antes.descripcion || tj !== antes.tarjeta)) {
      var a = leerTabla_('Abonos tasa cero', 'Fecha');
      a.filas.forEach(function (x) {
        if (texto_(x['Compra']) !== antes.descripcion || (texto_(x['Tarjeta']) && texto_(x['Tarjeta']) !== antes.tarjeta)) return;
        escribirFila_(a.hoja, x._fila, a.cols, { 'Compra': desc, 'Tarjeta': tj }); res.abonos++;
      });
    }
    return res;
  });
}
/** Quita una compra de tasa cero: vuelve a ser un gasto normal de la tarjeta; borra sus abonos y las cuotas cargadas.
 *  La fila de "Tasa Cero" queda marcada "Quitada" (no se borra, para no mover el número de las otras). */
function quitarTasaCero_(fila, antes) {
  return conBloqueo_(function () {
    asegurarColumnas_('Tasa Cero', ['Estado']);
    var z = leerTabla_('Tasa Cero', 'Descripción'), r = z.filas.filter(function (x) { return x._fila === fila; })[0];
    if (!r || texto_(r['Descripción']) !== antes.descripcion) throw new Error('La compra cambió en la hoja. Recargá los datos.');
    escribirFila_(z.hoja, fila, z.cols, { 'Estado': 'Quitada' });
    var res = { compra: 0, abonos: 0, cuotas: 0 };
    var t = leerTabla_('Movimientos', 'Fecha'), m = movsDeTasaCero_(t, fila, antes, r), borrar = [];
    if (m.compra) { escribirFila_(t.hoja, m.compra._fila, t.cols, { 'Tipo': 'Gasto', 'Sobre': '' }); res.compra = 1; }
    m.cuotas.forEach(function (q) { borrar.push(q._fila); });
    borrar.sort(function (a, b) { return b - a; }).forEach(function (f) { t.hoja.deleteRow(f); res.cuotas++; });
    if (libro_().getSheetByName('Abonos tasa cero')) {
      var a = leerTabla_('Abonos tasa cero', 'Fecha'), ba = [];
      a.filas.forEach(function (x) { if (texto_(x['Compra']) === antes.descripcion && (!texto_(x['Tarjeta']) || texto_(x['Tarjeta']) === antes.tarjeta)) ba.push(x._fila); });
      ba.sort(function (p, q) { return q - p; }).forEach(function (f) { a.hoja.deleteRow(f); res.abonos++; });
    }
    return res;
  });
}

/** Convierte una compra en compra a tasa cero y crea su fila en la pestaña Tasa Cero. */
function pasarATasaCero_(fila, control, meses, primeraCuotaIso) {
  return conBloqueo_(function () {
    var t = leerTabla_('Movimientos', 'Fecha');
    verificarFila_(t.hoja, fila, t.cols, control);
    var v = t.hoja.getRange(fila, 1, 1, t.hoja.getLastColumn()).getValues()[0];
    var get = function (n) { return v[t.cols[n] - 1]; };
    escribirFila_(t.hoja, fila, t.cols, { 'Tipo': 'Compra tasa cero', 'Sobre': SOBRE_TASA_CERO });

    var z = leerTabla_('Tasa Cero', 'Descripción');
    var fz = primeraFilaVacia_(z.hoja, z.filaEnc, z.cols['Descripción']);
    escribirFila_(z.hoja, fz, z.cols, {
      'Descripción': texto_(get('Comercio / descripción')) || 'Compra tasa cero',
      'Tarjeta': get('Cuenta / tarjeta'),
      'Fecha de compra': get('Fecha'),
      'Monto total': get('Monto'),
      'Moneda': get('Moneda'),
      'Meses': Number(meses),
      'Primera cuota': fechaDe_(primeraCuotaIso)
    });
    return true;
  });
}

/** v2.24.0 (#82 C): "＋ Compra a tasa cero" sin que exista el gasto: lo anota y lo pasa a tasa cero de una vez */
function nuevaTasaCero_(m, meses, primeraCuotaIso) {
  if (!(Number(m.monto) > 0) || !m.cuenta) throw new Error('Faltan el monto o la tarjeta.');
  if (!(Number(meses) > 0)) throw new Error('Revisá los meses.');
  var fila = guardarMovimiento_({ fecha: m.fecha, comercio: m.comercio || 'Compra tasa cero', monto: Number(m.monto), moneda: m.moneda || 'CRC', tipo: 'Gasto', cuenta: m.cuenta, categoria: m.categoria || '', origen: 'Manual', nota: m.nota || '' });
  pasarATasaCero_(fila, { monto: Number(m.monto) }, meses, primeraCuotaIso);
  return fila;
}

// ---------------------------------------------------------------------
// ABONOS EXTRA A COMPRAS TASA CERO (pestaña "Abonos tasa cero", se crea sola)
// ---------------------------------------------------------------------
var COLS_ABONOS = ['Fecha', 'Compra', 'Tarjeta', 'Monto', 'Moneda', 'De dónde salió', 'Contar como gasto', 'Movimiento', 'Nota', 'Tipo'];
// v2.15 (#62): Tipo = "Baja la cuota" (vacío = igual) · "Adelanto" (el banco mantiene la cuota, queda a favor) · "Pago de cuota" (parte de un pago a la tarjeta)
var TIPOS_ABONO_ = { abono: 'Baja la cuota', adelanto: 'Adelanto', pago: 'Pago de cuota' };
function tipoAbonoDe_(v) { v = texto_(v); return v === 'Adelanto' ? 'adelanto' : v === 'Pago de cuota' ? 'pago' : 'abono'; }

function hojaAbonos_() {
  var libro = libro_();
  var h = libro.getSheetByName('Abonos tasa cero');
  if (h) return h;
  h = libro.insertSheet('Abonos tasa cero');
  h.getRange('A1').setValue('Abonos extra a compras tasa cero').setFontSize(14).setFontWeight('bold');
  h.getRange('A2').setValue('La app los anota sola. "Compra" debe ser igual a la Descripción en la pestaña Tasa Cero. La cuota se recalcula: lo que falta ÷ cuotas que faltan.');
  h.getRange('A2').setFontColor('#666666');
  h.getRange(4, 1, 1, COLS_ABONOS.length).setValues([COLS_ABONOS]).setFontWeight('bold').setBackground('#121417').setFontColor('#F5B82E');
  h.setFrozenRows(4);
  h.getRange('A5:A').setNumberFormat('dd/mm/yyyy');
  h.getRange('D5:D').setNumberFormat('#,##0.00');
  h.setColumnWidth(2, 220); h.setColumnWidth(6, 200); h.setColumnWidth(9, 200);
  return h;
}
function hojaAbonosV215_() { hojaAbonos_(); asegurarColumnas_('Abonos tasa cero', ['Tipo']); }

function leerAbonosTC_() {
  if (!libro_().getSheetByName('Abonos tasa cero')) return [];
  return leerTabla_('Abonos tasa cero', 'Fecha').filas.map(function (r) {
    return {
      fila: r._fila, fecha: iso_(r['Fecha']), compra: texto_(r['Compra']), tarjeta: texto_(r['Tarjeta']),
      monto: num_(r['Monto']) || 0, moneda: texto_(r['Moneda']) || 'CRC', origen: texto_(r['De dónde salió']),
      gasto: texto_(r['Contar como gasto']) !== 'No', movimiento: num_(r['Movimiento']) || null, nota: texto_(r['Nota']),
      tipo: tipoAbonoDe_(r['Tipo'])
    };
  });
}

/** Crea o actualiza un abono. a = { fila?, fecha, compra, tarjeta, monto, moneda, origen, gasto, movimiento, nota, control? } */
function guardarAbonoTC_(a) {
  return conBloqueo_(function () {
    if (!a.compra) throw new Error('Falta la compra.');
    if (!(Number(a.monto) > 0)) throw new Error('El monto debe ser mayor que cero.');
    hojaAbonosV215_();
    var t = leerTabla_('Abonos tasa cero', 'Fecha');
    if (a.fila) verificarFila_(t.hoja, a.fila, t.cols, a.control);
    var tipo = TIPOS_ABONO_[a.tipo] ? a.tipo : 'abono';
    var fila = a.fila || primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Fecha']);
    escribirFila_(t.hoja, fila, t.cols, {
      'Fecha': fechaDe_(a.fecha), 'Compra': a.compra, 'Tarjeta': a.tarjeta || '', 'Monto': Number(a.monto),
      'Moneda': a.moneda || 'CRC', 'De dónde salió': a.origen || '', 'Contar como gasto': a.gasto === false ? 'No' : 'Sí',
      'Movimiento': a.movimiento || '', 'Nota': a.nota || '', 'Tipo': TIPOS_ABONO_[tipo]
    });
    return true;
  });
}

/**
 * v2.15 (#62): cuánto de un pago de tarjeta fue a cada compra tasa cero.
 * r = { movimiento?: fila, autorizacion?: (si el pago es nuevo, para encontrarlo), fecha, moneda, reparto: [{ compra, tarjeta, monto }] }
 * Reemplaza los "Pago de cuota" que ya tenía ese pago.
 */
function guardarRepartoTC_(r) {
  return conBloqueo_(function () {
    var fila = Number(r.movimiento) > 0 ? Number(r.movimiento) : 0;
    var mv = leerTabla_('Movimientos', 'Fecha');
    if (!fila && r.autorizacion) {
      mv.filas.forEach(function (x) { if (texto_(x['Autorización']) === String(r.autorizacion)) fila = x._fila; });
    }
    if (!fila) throw new Error('No encontré el pago de tarjeta.');
    var pago = mv.filas.filter(function (x) { return x._fila === fila; })[0];
    if (!pago || texto_(pago['Tipo']) !== 'Pago de tarjeta') throw new Error('Ese movimiento no es un pago de tarjeta.');
    var lista = (r.reparto || []).filter(function (x) { return x && x.compra && Number(x.monto) > 0; });
    var suma = lista.reduce(function (s, x) { return s + Number(x.monto); }, 0);
    if (suma > (num_(pago['Monto']) || 0) + 0.01) throw new Error('El reparto es mayor que el pago.');
    hojaAbonosV215_();
    var t = leerTabla_('Abonos tasa cero', 'Fecha');
    t.filas.filter(function (x) { return tipoAbonoDe_(x['Tipo']) === 'pago' && num_(x['Movimiento']) === fila; })
      .map(function (x) { return x._fila; }).sort(function (a, b) { return b - a; })
      .forEach(function (f) { t.hoja.deleteRow(f); });
    if (!lista.length) return 0;
    t = leerTabla_('Abonos tasa cero', 'Fecha');
    var f0 = primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Fecha']);
    var fecha = pago['Fecha'] ? new Date(pago['Fecha']) : fechaDe_(r.fecha);
    lista.forEach(function (x, i) {
      escribirFila_(t.hoja, f0 + i, t.cols, {
        'Fecha': fecha, 'Compra': x.compra, 'Tarjeta': x.tarjeta || texto_(pago['Cuenta / tarjeta']), 'Monto': Number(x.monto),
        'Moneda': texto_(pago['Moneda']) || r.moneda || 'CRC', 'De dónde salió': '', 'Contar como gasto': 'No',
        'Movimiento': fila, 'Nota': '', 'Tipo': TIPOS_ABONO_.pago
      });
    });
    return lista.length;
  });
}

function eliminarAbonoTC_(fila, control) {
  return conBloqueo_(function () {
    var t = leerTabla_('Abonos tasa cero', 'Fecha');
    verificarFila_(t.hoja, fila, t.cols, control);
    t.hoja.deleteRow(fila);
    return true;
  });
}

// ---------------------------------------------------------------------
// SOBRES CON SALDO (v1.6): pestaña "Movimientos de sobres" (se crea sola)
// Cada fila suma (+) o resta (−) plata a un sobre. Las de un mismo "Grupo" se hicieron juntas.
// ---------------------------------------------------------------------
var COLS_SOBRES_MOV = ['Fecha', 'Sobre', 'Monto', 'Tipo', 'Movimiento', 'Grupo', 'Nota'];

/** Una sola vez: columnas nuevas en Sobres, fecha de inicio y el sobre "Pago tarjetas". */
function prepararSobresV16_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('V16_LISTO') === 'si') return;
  asegurarColumnas_('Sobres', ['Saldo inicial', 'Ajuste del reparto', 'Meta']);
  if (!p.getProperty('SOBRES_DESDE')) {
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    p.setProperty('SOBRES_DESDE', hoy.toISOString());
  }
  var t = leerTabla_('Sobres', 'Sobre');
  if (!t.filas.some(function (r) { return texto_(r['Sobre']) === SOBRE_TARJETAS; })) {
    var f = primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Sobre']);
    escribirFila_(t.hoja, f, t.cols, { 'Sobre': SOBRE_TARJETAS, 'Moneda': 'CRC', 'Asignado por mes': 0, 'Tipo': 'Ahorro', 'Saldo inicial': 0 });
  }
  p.setProperty('V16_LISTO', 'si');
}

/** 1.6.1: títulos nuevos con formato, nota en "Asignado por mes" y la pestaña de movimientos de sobres. */
function prepararV161_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('V161_LISTO') === 'si') return;
  var cols = asegurarColumnas_('Sobres', ['Saldo inicial', 'Ajuste del reparto', 'Meta']);
  var h = hoja_('Sobres'), f0 = FILA_ENCABEZADO['Sobres'];
  ['Saldo inicial', 'Meta'].forEach(function (c) { h.getRange(f0 + 1, cols[c], 200, 1).setNumberFormat('#,##0.00'); });
  if (cols['Asignado por mes']) h.getRange(f0, cols['Asignado por mes']).setNote('Tu reparto de siempre: la app lo usa para llenar el reparto cuando entra el salario.');
  if (cols['Saldo inicial']) h.getRange(f0, cols['Saldo inicial']).setNote('Lo que tenía cada sobre el día de inicio (Configuración → Saldos de los sobres desde).');
  if (cols['Ajuste del reparto']) h.getRange(f0, cols['Ajuste del reparto']).setNote('Escribí Sí en UN sobre: recibe (o cubre) la diferencia cuando el salario no es el de siempre.');
  hojaSobresMov_();
  p.setProperty('V161_LISTO', 'si');
}

// ---------------------------------------------------------------------
// v1.7: FONDOS DE INVERSIÓN y VIAJES (pestañas que se crean solas)
// ---------------------------------------------------------------------
var COLS_FONDOS = ['Subcuenta', 'Fondo', 'Moneda', 'Saldo', 'Fecha del saldo', 'Meta', 'Intereses (último ajuste)', 'Notas'];
var COLS_VIAJES = ['Viaje', 'Desde', 'Hasta', 'Límite', 'Moneda', 'Tarjetas', 'Subcuenta', 'Activo', 'Avisado'];

function crearPestaña_(nombre, titulo, nota, cols, anchos) {
  var libro = libro_(), h = libro.getSheetByName(nombre);
  if (h) return h;
  h = libro.insertSheet(nombre);
  h.getRange('A1').setValue(titulo).setFontSize(14).setFontWeight('bold');
  h.getRange('A2').setValue(nota).setFontColor('#666666');
  h.getRange(4, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#121417').setFontColor('#F5B82E');
  h.setFrozenRows(4);
  (anchos || []).forEach(function (w, i) { if (w) h.setColumnWidth(i + 1, w); });
  return h;
}

/** v2.8.0: tipos de movimiento nuevos en la lista de Config (sacar / meter de sobres). Se revisa una vez. */
function asegurarTiposV28_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('V28_TIPOS') === 'si') return;
  var cfg = hoja_('Config'), cc = columnas_(cfg, 4);
  if (cc['Tipo de movimiento']) {
    var v = cfg.getRange(5, cc['Tipo de movimiento'], 30, 1).getValues().map(function (r) { return texto_(r[0]); });
    ['Sobre → disponible', 'Disponible → sobre'].forEach(function (tipo) {
      if (v.indexOf(tipo) >= 0) return;
      var i = v.indexOf(''); if (i < 0) return;
      cfg.getRange(5 + i, cc['Tipo de movimiento']).setValue(tipo); v[i] = tipo;
    });
  }
  p.setProperty('V28_TIPOS', 'si');
}

/** Una sola vez: columnas Subcuenta y Viaje en Movimientos, sobre Fondos, tipos nuevos, pestañas Fondos/Viajes y títulos de Sobres. */
function prepararV17_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('V17_LISTO') === 'si') return;
  asegurarColumnas_('Movimientos', ['Subcuenta', 'Viaje']);
  var t = leerTabla_('Sobres', 'Sobre');
  // solo si no tenés ya un sobre de fondos con tu propio nombre (ej. "SOBRE FONDOS DE INVERSION")
  if (!t.filas.some(function (r) { return /fondo|inversi/i.test(texto_(r['Sobre'])); })) {
    var f = primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Sobre']);
    escribirFila_(t.hoja, f, t.cols, { 'Sobre': SOBRE_FONDOS, 'Moneda': 'CRC', 'Asignado por mes': 0, 'Tipo': 'Ahorro', 'Saldo inicial': 0 });
  }
  // tipos nuevos en la lista de Config (para el menú desplegable)
  var cfg = hoja_('Config'), cc = columnas_(cfg, 4);
  if (cc['Tipo de movimiento']) {
    var v = cfg.getRange(5, cc['Tipo de movimiento'], 30, 1).getValues().map(function (r) { return texto_(r[0]); });
    ['Inversión', 'Retiro de fondo'].forEach(function (tipo) {
      if (v.indexOf(tipo) >= 0) return;
      var i = v.indexOf(''); if (i < 0) return;
      cfg.getRange(5 + i, cc['Tipo de movimiento']).setValue(tipo); v[i] = tipo;
    });
  }
  crearPestaña_('Fondos', 'Fondos de inversión', 'Una fila por subcuenta. "Saldo" es el del estado de cuenta a la "Fecha del saldo"; la app suma las inversiones y resta los retiros de después.', COLS_FONDOS, [200, 180, 80, 120, 120, 120, 150, 220]);
  crearPestaña_('Viajes', 'Presupuestos de viaje', 'Los crea la app. "Tarjetas" separadas por coma (puede incluir Efectivo).', COLS_VIAJES, [180, 100, 100, 100, 70, 280, 160, 70, 80]);
  // Sobres: las columnas E–H pasan a mostrar lo mismo que la app (las llena el servidor cada 15 min)
  var s = hoja_('Sobres'), sc = columnas_(s, 4);
  var nuevos = { 'Gastado en el mes': 'Salió este mes', 'Disponible': 'Saldo actual' };
  Object.keys(nuevos).forEach(function (k) { if (sc[k]) s.getRange(4, sc[k]).setValue(nuevos[k]); });
  var res = libro_().getSheetByName('Resumen');
  if (res) {
    var vals = res.getRange(1, 1, Math.min(res.getLastRow(), 80), 8).getValues();
    vals.forEach(function (fila, i) {
      if (texto_(fila[0]) === 'Sobre') {
        fila.forEach(function (x, j) {
          if (texto_(x) === 'Gastado') res.getRange(i + 1, j + 1).setValue('Salió este mes');
          if (texto_(x) === 'Disponible') res.getRange(i + 1, j + 1).setValue('Saldo actual');
        });
      }
    });
  }
  p.setProperty('V17_LISTO', 'si');
}

function leerFondos_() {
  if (!libro_().getSheetByName('Fondos')) return [];
  return leerTabla_('Fondos', 'Subcuenta').filas.map(function (r) {
    return { fila: r._fila, nombre: texto_(r['Subcuenta']), fondo: texto_(r['Fondo']), moneda: texto_(r['Moneda']) || 'CRC',
      saldo: num_(r['Saldo']) || 0, fechaSaldo: iso_(r['Fecha del saldo']), meta: num_(r['Meta']), intereses: num_(r['Intereses (último ajuste)']) || 0, notas: texto_(r['Notas']),
      archivada: texto_(r['Archivada']) === 'Sí' };   // v2.14 (#58g)
  });
}
function leerViajes_() {
  if (!libro_().getSheetByName('Viajes')) return [];
  return leerTabla_('Viajes', 'Viaje').filas.map(function (r) {
    return { fila: r._fila, nombre: texto_(r['Viaje']), desde: iso_(r['Desde']), hasta: iso_(r['Hasta']), limite: num_(r['Límite']) || 0,
      moneda: texto_(r['Moneda']) || 'USD', tarjetas: texto_(r['Tarjetas']).split(',').map(function (x) { return x.trim(); }).filter(String),
      subcuenta: texto_(r['Subcuenta']), activo: texto_(r['Activo']) !== 'No', avisado: num_(r['Avisado']) || 0,
      id: texto_(r['ID']) || ('f' + r._fila), presupuesto: (function () { try { return JSON.parse(texto_(r['Presupuesto']) || '{}'); } catch (e) { return {}; } })() };
  });
}

/** Crea o actualiza una subcuenta. f = { fila?, nombre, fondo, moneda, saldo, meta } */
function guardarFondo_(f) {
  return conBloqueo_(function () {
    prepararV17_();
    var t = leerTabla_('Fondos', 'Subcuenta');
    var nombre = String(f.nombre || '').trim();
    if (!nombre) throw new Error('Falta el nombre de la subcuenta.');
    if (t.filas.some(function (r) { return texto_(r['Subcuenta']) === nombre && r._fila !== f.fila; })) throw new Error('Ya existe la subcuenta "' + nombre + '".');
    var fila = f.fila || primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Subcuenta']);
    var datos = { 'Subcuenta': nombre, 'Fondo': f.fondo || '', 'Moneda': f.moneda || 'CRC', 'Meta': f.meta ? Number(f.meta) : '' };
    if (!f.fila) { datos['Saldo'] = Number(f.saldo) || 0; datos['Fecha del saldo'] = new Date(); }
    escribirFila_(t.hoja, fila, t.cols, datos);
    return fila;
  });
}
/** Actualizar a mano el saldo de una subcuenta (con el estado de cuenta). Lo que difiere del cálculo son los intereses. */
function actualizarSaldoFondo_(fila, saldo, intereses) {
  return conBloqueo_(function () {
    var t = leerTabla_('Fondos', 'Subcuenta');
    escribirFila_(t.hoja, fila, t.cols, { 'Saldo': Number(saldo) || 0, 'Fecha del saldo': new Date(), 'Intereses (último ajuste)': Math.round((Number(intereses) || 0) * 100) / 100 });
    return true;
  });
}
/** Escribe un valor en una columna de un movimiento (Subcuenta, Viaje…), verificando que sea el mismo. */
/** v2.2: "Fecha del saldo" en Cuentas (deuda que sube y baja) y "Para otra persona" / "Cobro" en Movimientos (Me deben). */
function prepararV22_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('V22_LISTO') === 'si') return;
  var c = asegurarColumnas_('Cuentas', ['Fecha del saldo']);
  var h = hoja_('Cuentas');
  if (c['Fecha del saldo']) {
    var t = leerTabla_('Cuentas', 'Nombre (único)');
    h.getRange(t.filaEnc + 1, c['Fecha del saldo'], 300, 1).setNumberFormat('dd/mm/yyyy');
    h.getRange(t.filaEnc, c['Fecha del saldo']).setNote('Fecha a la que corresponde el saldo actual. Desde ese día la app suma las compras de la tarjeta y resta los pagos. Si está vacía, el saldo no se mueve solo.');
  }
  asegurarColumnas_('Movimientos', ['Subcuenta', 'Viaje', 'Para otra persona', 'Cobro']);
  p.setProperty('V22_LISTO', 'si');
}
/** Guarda la deuda real de una tarjeta a una fecha (desde la app: Tarjetas → ↻ Actualizar saldo). */
function actualizarSaldoCuenta_(fila, saldoCRC, saldoUSD, fecha) {
  return conBloqueo_(function () {
    prepararV22_();
    var t = leerTabla_('Cuentas', 'Nombre (único)');
    if (!t.filas.some(function (r) { return r._fila === fila; })) throw new Error('No encontré esa cuenta. Recargá.');
    escribirFila_(t.hoja, fila, t.cols, { 'Saldo actual ₡': Number(saldoCRC) || 0, 'Saldo actual $': Number(saldoUSD) || 0, 'Fecha del saldo': fecha ? fechaDe_(fecha) : new Date() });
    return true;
  });
}
function marcarMovimiento_(fila, columna, valor, control) {
  return conBloqueo_(function () {
    if (['Subcuenta', 'Viaje', 'Para otra persona', 'Cobro', 'Nota', 'Desde', 'División'].indexOf(columna) < 0) throw new Error('Columna no permitida.');
    asegurarColumnas_('Movimientos', ['Subcuenta', 'Viaje', 'Para otra persona', 'Cobro'].concat(columna === 'Desde' ? ['Desde'] : columna === 'División' ? ['División'] : []));
    var t = leerTabla_('Movimientos', 'Fecha');
    verificarFila_(t.hoja, fila, t.cols, control);
    t.hoja.getRange(fila, t.cols[columna]).setValue(valor || '');
    return true;
  });
}
/** Crea o actualiza un viaje. v = { fila?, nombre, desde, hasta, limite, moneda, tarjetas:[], subcuenta, activo } */
function guardarViaje_(v) {
  return conBloqueo_(function () {
    prepararV17_();
    var t = leerTabla_('Viajes', 'Viaje');
    if (!String(v.nombre || '').trim()) throw new Error('Falta el nombre del viaje.');
    if (!(Number(v.limite) > 0)) throw new Error('El límite debe ser mayor que cero.');
    var desde = fechaDe_(v.desde), hasta = fechaDe_(v.hasta);
    if (hasta < desde) throw new Error('La fecha final es antes de la inicial.');
    var fila = v.fila || primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Viaje']);
    var datos = { 'Viaje': String(v.nombre).trim(), 'Desde': desde, 'Hasta': hasta, 'Límite': Number(v.limite), 'Moneda': v.moneda || 'USD',
      'Tarjetas': (v.tarjetas || []).join(', '), 'Subcuenta': v.subcuenta || '', 'Activo': v.activo === false ? 'No' : 'Sí' };
    if (v.reiniciarAvisos) datos['Avisado'] = '';
    // v2.10.0: ID fijo (las compras de antes del viaje se ligan con él) y presupuesto por categoría
    if (!t.cols['ID'] || !t.cols['Presupuesto']) { asegurarColumnas_('Viajes', ['ID', 'Presupuesto']); t = leerTabla_('Viajes', 'Viaje'); }
    var idAct = v.fila ? texto_(t.hoja.getRange(v.fila, t.cols['ID']).getValue()) : '';
    if (!idAct) datos['ID'] = v.id || (v.fila ? 'f' + v.fila : 'v' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36));
    if (v.presupuesto) datos['Presupuesto'] = JSON.stringify(v.presupuesto);
    escribirFila_(t.hoja, fila, t.cols, datos);
    return fila;
  });
}
function eliminarViaje_(fila) {
  return conBloqueo_(function () { var t = leerTabla_('Viajes', 'Viaje'); t.hoja.deleteRow(fila); return true; });
}

/** Cada revisión: avisos de viaje (80 % y 100 %) y columnas "Salió este mes / Saldo actual" de Sobres. */
function tareasDespuesDeLeer_() {
  var D = JSON.parse(obtenerDatos_());
  try { revisarViajes_(D); } catch (e) { console.log('Viajes: ' + e); }
  try { actualizarHojaSobres_(D); } catch (e) { console.log('Sobres: ' + e); }
}
function revisarViajes_(D) {
  var hoy = new Date();
  (D.viajes || []).forEach(function (v) {
    if (!v.activo || !v.desde || !v.hasta) return;
    var fin = new Date(v.hasta); fin.setDate(fin.getDate() + 3);
    if (hoy < new Date(v.desde) || hoy > fin) return;
    var r = Calc.viaje(D, v, hoy);
    var nivel = r.pct >= 1 ? 100 : r.pct >= 0.8 ? 80 : 0;
    if (!nivel || nivel <= (v.avisado || 0)) return;
    var mon = function (n) { return Calc.dinero(n, r.moneda); };
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Finanzas: ' + v.nombre + ' llegó al ' + Math.round(r.pct * 100) + '%',
      (nivel === 100 ? '⚠️ Llegaste al límite del presupuesto.' : '🔔 Ya usaste el 80 % del presupuesto.') + '\n\n' +
      'Gastado: ' + mon(r.gastado) + ' de ' + mon(r.limite) + '\nDisponible: ' + mon(r.disponible) +
      (r.diasRestantes ? '\nQuedan ' + r.diasRestantes + ' días: podés gastar ' + mon(r.porDia) + ' por día.' : '') + '\n\n— Finanzas');
    var t = leerTabla_('Viajes', 'Viaje');
    t.hoja.getRange(v.fila, t.cols['Avisado']).setValue(nivel);
  });
}
function actualizarHojaSobres_(D) {
  if (!D.sobresDesde) return;
  var r = Calc.saldosSobres(D, new Date(), new Date());
  var t = leerTabla_('Sobres', 'Sobre');
  var cSal = t.cols['Salió este mes'], cSaldo = t.cols['Saldo actual'], cPct = t.cols['% usado'], cEst = t.cols['Estado'];
  if (!cSal || !cSaldo) return;
  t.filas.forEach(function (fila) {
    var s = r.lista.filter(function (x) { return x.fila === fila._fila; })[0];
    if (!s) return;
    var estado = s.saldo < -0.005 ? 'Negativo' : s.meta && s.saldo >= s.meta ? 'Meta lograda' : s.pct >= 1 ? 'Agotado' : s.pct >= 0.85 ? 'Casi vacío' : 'OK';
    t.hoja.getRange(fila._fila, cSal).setValue(Math.round(s.salidas * 100) / 100);
    t.hoja.getRange(fila._fila, cSaldo).setValue(Math.round(s.saldo * 100) / 100);
    if (cPct) t.hoja.getRange(fila._fila, cPct).setValue(Math.round(s.pct * 1000) / 1000);
    if (cEst) t.hoja.getRange(fila._fila, cEst).setValue(estado);
  });
}

function hojaSobresMov_() {
  var libro = libro_();
  var h = libro.getSheetByName('Movimientos de sobres');
  if (h) return h;
  h = libro.insertSheet('Movimientos de sobres');
  h.getRange('A1').setValue('Movimientos de sobres').setFontSize(14).setFontWeight('bold');
  h.getRange('A2').setValue('Lo anota la app: repartos, asignaciones, pagos de tarjeta y movimientos entre sobres. Monto + entra al sobre, − sale.').setFontColor('#666666');
  h.getRange(4, 1, 1, COLS_SOBRES_MOV.length).setValues([COLS_SOBRES_MOV]).setFontWeight('bold').setBackground('#121417').setFontColor('#F5B82E');
  h.setFrozenRows(4);
  h.getRange('A5:A').setNumberFormat('dd/mm/yyyy');
  h.getRange('C5:C').setNumberFormat('#,##0.00');
  h.setColumnWidth(2, 180); h.setColumnWidth(7, 240);
  return h;
}

function leerSobresMov_() {
  if (!libro_().getSheetByName('Movimientos de sobres')) return [];
  return leerTabla_('Movimientos de sobres', 'Fecha').filas.map(function (r) {
    return {
      fila: r._fila, fecha: iso_(r['Fecha']), sobre: texto_(r['Sobre']), monto: num_(r['Monto']) || 0, tipo: texto_(r['Tipo']),
      movimiento: num_(r['Movimiento']) || null, grupo: texto_(r['Grupo']), nota: texto_(r['Nota'])
    };
  });
}

/** Guarda varias filas juntas. lista = [{ fecha, sobre, monto, tipo, movimiento, grupo, nota }] */
function guardarSobresMov_(lista) {
  return conBloqueo_(function () {
    if (!lista || !lista.length) throw new Error('No hay nada que guardar.');
    hojaSobresMov_();
    var t = leerTabla_('Movimientos de sobres', 'Fecha');
    // 1.8.1: no se puede asignar dos veces el mismo movimiento (p. ej. si el teléfono mostraba datos viejos)
    var nuevos = {};
    lista.forEach(function (x) { if (x.movimiento) nuevos[x.movimiento] = (nuevos[x.movimiento] || 0) + Math.abs(Number(x.monto) || 0); });
    var filasMov = Object.keys(nuevos);
    if (filasMov.length) {
      var mt = leerTabla_('Movimientos', 'Fecha');
      filasMov.forEach(function (f) {
        var ya = 0;
        t.filas.forEach(function (r) { if (String(num_(r['Movimiento'])) === String(f)) ya += Math.abs(num_(r['Monto']) || 0); });
        var mov = mt.filas.filter(function (r) { return String(r._fila) === String(f); })[0];
        if (!mov) throw new Error('No encontré ese movimiento en la hoja. Recargá los datos e intentá de nuevo.');
        var monto = Math.abs(num_(mov['Monto']) || 0);
        if (ya + nuevos[f] > monto + 0.01) {
          throw new Error(ya >= monto - 0.01 ? 'Este movimiento ya estaba asignado. Recargá los datos (Configuración → Recargar datos).'
            : 'Solo faltan ' + (Math.round((monto - ya) * 100) / 100) + ' por asignar en ese movimiento. Recargá los datos.');
        }
      });
    }
    var n = primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Fecha']);
    lista.forEach(function (x, i) {
      if (isNaN(Number(x.monto))) throw new Error('Monto inválido.');
      escribirFila_(t.hoja, n + i, t.cols, {
        'Fecha': fechaDe_(x.fecha), 'Sobre': x.sobre || '', 'Monto': Math.round(Number(x.monto) * 100) / 100, 'Tipo': x.tipo || '',
        'Movimiento': x.movimiento || '', 'Grupo': x.grupo || '', 'Nota': x.nota || ''
      });
    });
    return lista.length;
  });
}

/** Deshace una operación completa (todas las filas de un grupo). */
function eliminarGrupoSobres_(grupo) {
  return conBloqueo_(function () {
    if (!grupo) throw new Error('Falta el grupo.');
    var t = leerTabla_('Movimientos de sobres', 'Fecha');
    var filas = t.filas.filter(function (r) { return texto_(r['Grupo']) === String(grupo); }).map(function (r) { return r._fila; });
    filas.sort(function (a, b) { return b - a; }).forEach(function (f) { t.hoja.deleteRow(f); });
    return filas.length;
  });
}

/** "Recordar": regla para que los próximos correos con ese texto vayan solos a ese sobre (no toca la categoría). */
function guardarReglaSobre_(patron, sobre) {
  return conBloqueo_(function () {
    var t = leerTabla_('Reglas', 'Si el comercio contiene');
    var p = String(patron || '').trim().toUpperCase();
    if (!p) throw new Error('Falta el texto de la regla.');
    var ex = t.filas.filter(function (r) { return texto_(r['Si el comercio contiene']).toUpperCase() === p; })[0];
    var fila = ex ? ex._fila : primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Si el comercio contiene']);
    escribirFila_(t.hoja, fila, t.cols, ex ? { 'Sobre': sobre || '' } : { 'Si el comercio contiene': p, 'Sobre': sobre || '' });
    return true;
  });
}

/** Guarda el "reparto de siempre": montos por sobre y cuál es el sobre de ajuste. */
function guardarReparto_(lista, ajuste) {
  return conBloqueo_(function () {
    asegurarColumnas_('Sobres', ['Saldo inicial', 'Ajuste del reparto', 'Meta']);
    var t = leerTabla_('Sobres', 'Sobre');
    var formulas = t.hoja.getRange(1, t.cols['Asignado por mes'], t.hoja.getLastRow(), 1).getFormulas();
    t.filas.forEach(function (r) {
      var nombre = texto_(r['Sobre']);
      var x = (lista || []).filter(function (y) { return y.nombre === nombre; })[0];
      var datos = { 'Ajuste del reparto': nombre === ajuste ? 'Sí' : '' };
      if (x && !formulas[r._fila - 1][0]) datos['Asignado por mes'] = Number(x.monto) || 0;
      escribirFila_(t.hoja, r._fila, t.cols, datos);
    });
    return true;
  });
}

/**
 * Sobres especiales (los nombres los elegís vos en Configuración):
 *  prestamo → recibe solo los pagos del préstamo · fondos → las inversiones de BCR SAFI · tarjetas → "Todo de Pago tarjetas".
 * Si no elegiste, se busca uno por el nombre.
 */
function sobresEspeciales_(nombres) {
  var p = PropertiesService.getScriptProperties();
  function elegir(clave, porDefecto, patron) {
    var v = p.getProperty('SOBRE_ESP_' + clave);
    if (v === '-') return '';                                   // "ninguno" a propósito
    if (v && nombres.indexOf(v) >= 0) return v;
    if (nombres.indexOf(porDefecto) >= 0) return porDefecto;
    for (var i = 0; i < patron.length; i++) {
      var x = nombres.filter(function (n) { return patron[i].test(n); })[0];
      if (x) return x;
    }
    return '';
  }
  return {
    prestamo: elegir('PRESTAMO', SOBRE_PRESTAMO, [/operaci|pr[eé]stamo|hipotec/i, /cuota.*casa/i]),
    fondos: elegir('FONDOS', SOBRE_FONDOS, [/fondo|inversi/i]),
    tarjetas: elegir('TARJETAS', SOBRE_TARJETAS, [/pago.*tarjeta|tarjetas/i]),
    tasaCero: elegir('TASACERO', SOBRE_TASA_CERO, [/tasa ?cero/i])
  };
}
function sobreEspecial_(clave) {
  var t = leerTabla_('Sobres', 'Sobre');
  return sobresEspeciales_(t.filas.map(function (r) { return texto_(r['Sobre']); }))[clave] || '';
}
/** e = { prestamo, fondos, tarjetas } (nombre del sobre, o '' para ninguno) */
function guardarSobresEspeciales_(e) {
  var p = PropertiesService.getScriptProperties();
  ['prestamo', 'fondos', 'tarjetas'].forEach(function (k) {
    if (e[k] === undefined) return;
    p.setProperty('SOBRE_ESP_' + k.toUpperCase(), e[k] ? String(e[k]) : '-');
  });
  return true;
}

function guardarSobresDesde_(iso) {
  PropertiesService.getScriptProperties().setProperty('SOBRES_DESDE', fechaDe_(iso).toISOString());
  return true;
}

/** Crea o actualiza una cuenta/tarjeta. */
function guardarCuenta_(c) {
  return conBloqueo_(function () {
    var t = leerTabla_('Cuentas', 'Nombre (único)');
    var nombre = String(c.nombre || '').trim();
    if (!nombre) throw new Error('Falta el nombre.');
    var repetida = t.filas.some(function (r) { return texto_(r['Nombre (único)']) === nombre && r._fila !== c.fila; });
    if (repetida) throw new Error('Ya existe una cuenta llamada "' + nombre + '".');
    var fila = c.fila || primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Nombre (único)']);
    var datos = {
      'Nombre (único)': nombre, 'Tipo': c.tipo, 'Banco': c.banco || '', 'Moneda principal': c.moneda || 'CRC',
      'Límite ₡': c.limiteCRC === null ? '' : c.limiteCRC, 'Límite $': c.limiteUSD === null ? '' : c.limiteUSD,
      'Día de corte': c.diaCorte || '', 'Día de pago': c.diaPago || '', 'Activa': c.activa === false ? 'No' : 'Sí',
      'Saldo actual ₡': c.saldoCRC === null ? '' : c.saldoCRC, 'Saldo actual $': c.saldoUSD === null ? '' : c.saldoUSD,
      'Notas': c.notas || ''
    };
    if (c.saldoCambio && t.cols['Fecha del saldo']) datos['Fecha del saldo'] = new Date();
    escribirFila_(t.hoja, fila, t.cols, datos);
    // Últimos 4 como texto (para que "0123" no pierda el cero)
    if (t.cols['Últimos 4']) t.hoja.getRange(fila, t.cols['Últimos 4']).setNumberFormat('@').setValue(c.ultimos4 || '');
    return fila;
  });
}

/** Crea un sobre o cambia su monto asignado. */
function guardarSobre_(s) {
  return conBloqueo_(function () {
    var t = leerTabla_('Sobres', 'Sobre');
    var fila = s.fila || primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Sobre']);
    var datos = { 'Asignado por mes': Number(s.asignado) || 0 };
    if (s.saldoInicial !== undefined && s.saldoInicial !== null) datos['Saldo inicial'] = Number(s.saldoInicial) || 0;
    if (s.meta !== undefined) datos['Meta'] = s.meta ? Number(s.meta) : '';
    if (s.fila && s.tipo) datos['Tipo'] = s.tipo;
    if (!s.fila) {
      datos['Sobre'] = String(s.nombre || '').trim();
      datos['Moneda'] = s.moneda || 'CRC';
      datos['Tipo'] = s.tipo || 'Variable';
      if (!datos['Sobre']) throw new Error('Falta el nombre del sobre.');
      // v2.33.0 (#99): no crear dos sobres con el mismo nombre
      var igual = t.filas.filter(function (r) { return Calc.claveSobre(texto_(r['Sobre'])) === Calc.claveSobre(datos['Sobre']); })[0];
      if (igual) throw new Error('Ya hay un sobre llamado "' + texto_(igual['Sobre']) + '".');
    }
    escribirFila_(t.hoja, fila, t.cols, datos);
    return fila;
  });
}

/**
 * v2.25.0 (#83): cambia el nombre de un sobre en todas partes: pestaña Sobres, Movimientos de sobres, Movimientos,
 * Reglas y Recurrentes (columna "Sobre"), sobres especiales, ícono elegido y planes de pago guardados.
 */
function renombrarSobre_(viejo, nuevo) {
  viejo = String(viejo || '').trim(); nuevo = String(nuevo || '').trim();
  if (!viejo || !nuevo) throw new Error('Falta el nombre del sobre.');
  if (viejo === nuevo) return { cambios: 0 };
  return conBloqueo_(function () {
    var t = leerTabla_('Sobres', 'Sobre');
    var nombres = t.filas.map(function (r) { return texto_(r['Sobre']); });
    if (nombres.indexOf(nuevo) >= 0) throw new Error('Ya hay un sobre llamado "' + nuevo + '".');
    var yo = t.filas.filter(function (r) { return texto_(r['Sobre']) === viejo; })[0];
    if (!yo) throw new Error('No encontré el sobre "' + viejo + '". Recargá los datos.');
    var esp = sobresEspeciales_(nombres);
    t.hoja.getRange(yo._fila, t.cols['Sobre']).setValue(nuevo);
    var r = { cambios: 1 };
    [['Movimientos de sobres', 'Fecha'], ['Movimientos', 'Fecha'], ['Reglas', 'Si el comercio contiene'], ['Recurrentes', 'Descripción']].forEach(function (x) {
      if (!libro_().getSheetByName(x[0])) return;
      var h = hoja_(x[0]), f0 = FILA_ENCABEZADO[x[0]] || 4, cols = columnas_(h, f0), c = cols['Sobre'];
      var n = h.getLastRow() - f0; if (!c || n <= 0) return;
      var vals = h.getRange(f0 + 1, c, n, 1).getValues().map(function (f) { return f[0]; }), k = 0;
      vals = vals.map(function (v) { if (String(v).trim() === viejo) { k++; return nuevo; } return v; });
      if (k) { escribirColumna_(h, f0 + 1, c, vals); r.cambios += k; }
    });
    var p = PropertiesService.getScriptProperties();
    ['prestamo', 'fondos', 'tarjetas', 'tasaCero'].forEach(function (k) { if (esp[k] === viejo) p.setProperty('SOBRE_ESP_' + k.toUpperCase(), nuevo); });
    var pr = prefs_(), cambioPr = false;
    if (pr.iconosSobre && pr.iconosSobre[viejo] !== undefined) { pr.iconosSobre[nuevo] = pr.iconosSobre[viejo]; delete pr.iconosSobre[viejo]; cambioPr = true; }
    ['planes', 'planesEsp'].forEach(function (k) {
      if (!pr[k]) return;
      var a = JSON.stringify(pr[k]), b = a.split(JSON.stringify(viejo)).join(JSON.stringify(nuevo));
      if (a !== b) { pr[k] = JSON.parse(b); cambioPr = true; }
    });
    if (cambioPr) p.setProperty('PREFS', JSON.stringify(pr));
    return r;
  });
}

/** Registra a mano un pago del préstamo (o lo usa el lector de correos). */
function registrarPago_(p) {
  return conBloqueo_(function () { return registrarPagoPrestamo_(p); });
}

function registrarPagoPrestamo_(p) {
  if ((Number(p.principal) || 0) + (Number(p.intereses) || 0) <= 0) return 'ignorado';   // no es un pago de cuota
  var t = leerTabla_('Préstamo casa', 'Fecha de pago');
  if (p.comprobante) {
    var ya = t.filas.some(function (r) { return texto_(r['N° comprobante']) === String(p.comprobante); });
    if (ya) return 'duplicado';
  }
  var fila = primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Fecha de pago']);
  var datos = {
    'Fecha de pago': fechaDe_(p.fecha),
    'Abono principal': Number(p.principal) || 0,
    'Intereses': Number(p.intereses) || 0,
    'Pólizas': Number(p.polizas) || 0
  };
  // Con el recibo del BCR: la tasa del pago y un ajuste para que el saldo quede igual al del banco
  if (p.tasa && t.cols['Tasa BCR']) datos['Tasa BCR'] = p.tasa;
  if (p.saldoNuevo && t.cols['Ajuste'] && t.cols['Saldo']) {
    var previas = t.filas.filter(function (r) { return r._fila < fila && typeof r['Saldo'] === 'number'; });
    var prev = previas.length ? previas[previas.length - 1]['Saldo'] : null;
    if (prev !== null) {
      var ajuste = Math.round((prev - (Number(p.principal) || 0) - Number(p.saldoNuevo)) * 100) / 100;
      if (Math.abs(ajuste) >= 0.01) datos['Ajuste'] = ajuste;
    }
  }
  escribirFila_(t.hoja, fila, t.cols, datos);
  if (t.cols['N° comprobante']) {
    t.hoja.getRange(fila, t.cols['N° comprobante']).setNumberFormat('@').setValue(String(p.comprobante || ''));
  }
  try { repararFormulasFila_(t.hoja, fila, t.cols, Object.keys(datos).concat(['N° comprobante'])); } catch (e) { console.log(e); }
  return fila;
}

/** v2.5.5: si una columna con fórmula quedó vacía o con #REF! en la fila nueva, copia la fórmula de la fila de arriba (las referencias se ajustan solas). */
function repararFormulasFila_(h, fila, cols, escritas) {
  if (fila <= 1) return 0;
  var n = h.getLastColumn(), prev = h.getRange(fila - 1, 1, 1, n).getFormulas()[0], cur = h.getRange(fila, 1, 1, n).getFormulas()[0];
  var noTocar = {}; escritas.forEach(function (k) { if (cols[k]) noTocar[cols[k]] = 1; });
  var arregladas = 0;
  for (var c = 0; c < n; c++) {
    if (!prev[c] || noTocar[c + 1] || /#REF!/.test(prev[c])) continue;
    if (!cur[c] || /#REF!/.test(cur[c])) { h.getRange(fila - 1, c + 1).copyTo(h.getRange(fila, c + 1)); arregladas++; }
  }
  return arregladas;
}

/** Anota la TBP del día 7. */
function registrarTBP_(fechaIso, tbp, fuente) {
  return conBloqueo_(function () {
    var t = leerTabla_('Tasas BCCR', 'Fecha de la TBP (día 7)');
    var f = fechaDe_(fechaIso);
    var existente = t.filas.filter(function (r) {
      var d = r['Fecha de la TBP (día 7)'];
      return d instanceof Date && d.getFullYear() === f.getFullYear() && d.getMonth() === f.getMonth();
    })[0];
    var fila = existente ? existente._fila : primeraFilaVacia_(t.hoja, t.filaEnc, t.cols['Fecha de la TBP (día 7)']);
    escribirFila_(t.hoja, fila, t.cols, {
      'Fecha de la TBP (día 7)': f, 'TBP': Number(tbp), 'Fuente': fuente || 'Anotada desde la app'
    });
    return fila;
  });
}

/** Botón "Revisar correos ahora" de la app. */
function revisarCorreosAhora_() {
  return procesarCorreos();
}

// =====================================================================
// v2.14.0 (#61) · AL ABRIR: TODO AL DÍA SOLO
// =====================================================================
/** Lo que la app solo LEE: no cambia la marca de los datos. */
var LECTURAS_ = { obtenerDatos: 1, casaEstado: 1, obtenerAjustes: 1, resumenAvisos: 1, estadoActualizacion: 1, revisarActualizacion: 1, listas: 1, obtenerLista: 1, fotoLista: 1, probarRecordatorio: 1, probarResumenCorreo: 1 };
/** Marca de "última modificación": cambia cada vez que algo se escribe (app, correos, recurrentes o a mano en la hoja). */
function marcarCambio_() { try { PropertiesService.getScriptProperties().setProperty('DATOS_VER', String(Date.now())); } catch (e) { console.log('Marca: ' + e); } }
function marcaDatos_() { return PropertiesService.getScriptProperties().getProperty('DATOS_VER') || '0'; }
/** Se dispara cuando editás la hoja a mano (activador instalado una sola vez). */
function alEditarHoja(e) { marcarCambio_(); }
function asegurarAvisoEdicion_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('TRIG_EDIT') === 'si') return;
  try {
    var ya = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'alEditarHoja'; });
    if (!ya) ScriptApp.newTrigger('alEditarHoja').forSpreadsheet(libro_()).onEdit().create();
    p.setProperty('TRIG_EDIT', 'si');
  } catch (e) { console.log('Aviso de edición de la hoja: ' + e); }
}

/**
 * Al abrir o volver a la app, en UNA sola llamada: ¿hay PIN? + los datos.
 * Si la app ya tiene la marca actual, responde "sin cambios" (rápido, sin leer la hoja).
 */
function abrirApp_(sesion, marca, ajVer) {
  var acc = estadoAcceso();
  if (acc.pinActivo && !sesionValida_(sesion)) return { acceso: acc, bloqueado: true };
  asegurarAvisoEdicion_();
  var p = PropertiesService.getScriptProperties(), actual = marcaDatos_();
  var r = { acceso: acc, marca: actual, ultimaRevision: p.getProperty('ULTIMA_REVISION') };
  if (marca && String(marca) === actual) {
    r.sinCambios = true; r.hoy = new Date().toISOString();
    // v2.31.0 (#95): los datos no cambiaron, pero otro aparato cambió ajustes o lo revisado → se mandan solo los ajustes
    if (ajVer !== undefined && String(ajVer) !== ajVer_()) { try { r.ajustes = obtenerAjustes_(); } catch (e) { console.log('Ajustes: ' + e); } }
  }
  else r.datos = datosRapidos_();   // v2.23.0 (#78 B)
  return r;
}

/**
 * Revisión rápida de los correos al abrir (solo si pasaron más de 2 minutos desde la última).
 * No devuelve datos, solo cuántos movimientos nuevos entraron (sirve aunque la app esté con PIN).
 */
function revisarAlAbrir_(forzar) {
  var p = PropertiesService.getScriptProperties(), ult = Number(p.getProperty('REVISION_APP') || 0);
  if (!forzar && Date.now() - ult < 2 * 60 * 1000) return { saltada: true, marca: marcaDatos_() };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return { ocupado: true, marca: marcaDatos_() };   // ya hay otra revisión corriendo
  try {
    var inicio = Date.now();
    p.setProperty('REVISION_APP', String(inicio));
    var r = leerCorreos_(true);
    if (r.compras + r.pagos > 0) { try { tareasDespuesDeLeer_(); } catch (e) { console.log('Después de leer: ' + e); } }
    p.setProperty('ULTIMA_REVISION', String(inicio - 10 * 60 * 1000));
    if (r.compras + r.pagos + r.revisar > 0) marcarCambio_();
    try { enviarPushCompras_(r.nuevos); } catch (e) { console.log('Aviso push: ' + e); }   // v2.22.0 (#78 A): a los otros dispositivos
    return { compras: r.compras, pagos: r.pagos, revisar: r.revisar, marca: marcaDatos_() };
  } finally { lock.releaseLock(); }
}

// =====================================================================
// v2.14.0 (#58d) · BANCOS QUE SE LEEN (pestaña Config, filas 5 a 14)
// =====================================================================
var FILA_BANCO_1_ = 5, FILA_BANCO_N_ = 14;   // la fila 15 es el tipo de cambio
function correoValido_(c) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(c || '').trim()); }
function bancosConfig_() {
  var h = hoja_('Config'), cols = columnas_(h, 4);
  var cb = cols['Banco'], cc = cols['Correo de notificaciones'], ce = cols['Estado'];
  if (!cb || !cc || !ce) return [];
  var n = FILA_BANCO_N_ - FILA_BANCO_1_ + 1, v = h.getRange(FILA_BANCO_1_, 1, n, Math.max(cb, cc, ce)).getValues(), out = [];
  v.forEach(function (r, i) {
    var nom = texto_(r[cb - 1]), cor = texto_(r[cc - 1]), est = texto_(r[ce - 1]);
    if (!nom && !cor) return;
    var ok = correoValido_(cor) && cor.indexOf('PENDIENTE') < 0;
    out.push({ fila: FILA_BANCO_1_ + i, nombre: nom, correo: ok ? cor : '', estado: est, activo: est === 'Activo' && ok, pendiente: !ok });
  });
  return out;
}
/** Agrega o cambia un banco. b = { fila?, nombre, correo, activo } */
function guardarBanco_(b) {
  return conBloqueo_(function () {
    var nom = String(b.nombre || '').trim(), cor = String(b.correo || '').trim();
    if (!nom) throw new Error('Falta el nombre del banco.');
    if (!correoValido_(cor)) throw new Error('El correo no parece válido (ej. alertas@banco.com).');
    var h = hoja_('Config'), cols = columnas_(h, 4), lista = bancosConfig_();
    if (lista.some(function (x) { return x.correo.toLowerCase() === cor.toLowerCase() && x.fila !== b.fila; })) throw new Error('Ese correo ya está en la lista.');
    var fila = b.fila;
    if (fila && (fila < FILA_BANCO_1_ || fila > FILA_BANCO_N_)) throw new Error('Fila de banco no válida.');
    if (!fila) {
      var ocupadas = {}; lista.forEach(function (x) { ocupadas[x.fila] = 1; });
      for (var f = FILA_BANCO_1_; f <= FILA_BANCO_N_; f++) if (!ocupadas[f]) { fila = f; break; }
      if (!fila) throw new Error('Ya no hay espacio para más bancos (son 10). Quitá uno que no uses.');
    }
    escribirFila_(h, fila, cols, { 'Banco': nom, 'Correo de notificaciones': cor, 'Estado': b.activo === false ? 'Inactivo' : 'Activo' });
    marcarAjustes_(); return bancosConfig_();
  });
}
function quitarBanco_(fila, ctl) {
  return conBloqueo_(function () {
    var h = hoja_('Config'), cols = columnas_(h, 4), x = bancosConfig_().filter(function (b) { return b.fila === fila; })[0];
    if (!x) throw new Error('No encontré ese banco (¿se cambió la hoja?). Recargá los datos.');
    if (ctl && ctl.nombre && ctl.nombre !== x.nombre) throw new Error('La fila cambió en la hoja. Recargá los datos.');
    escribirFila_(h, fila, cols, { 'Banco': '', 'Correo de notificaciones': '', 'Estado': '' });
    marcarAjustes_(); return bancosConfig_();
  });
}

// =====================================================================
// v2.14.0 (#58e) · RECURRENTES DESDE LA APP
// =====================================================================
function leerRecurrentes_() {
  if (!libro_().getSheetByName('Recurrentes')) return [];
  return leerTabla_('Recurrentes', 'Descripción').filas.map(function (r) {
    return { fila: r._fila, descripcion: texto_(r['Descripción']), monto: num_(r['Monto']) || 0, moneda: texto_(r['Moneda']) || 'CRC',
      cuenta: texto_(r['Tarjeta / cuenta']), dia: num_(r['Día del mes']) || 1, categoria: texto_(r['Categoría']), sobre: texto_(r['Sobre']),
      activo: texto_(r['Activo']) !== 'No' };
  });
}
/** r = { fila?, descripcion, monto, moneda, cuenta, dia, categoria, sobre, activo } · las nuevas van al final (la fila es parte de su clave). */
function guardarRecurrente_(r) {
  return conBloqueo_(function () {
    var t = leerTabla_('Recurrentes', 'Descripción'), d = String(r.descripcion || '').trim();
    if (!d) throw new Error('Falta la descripción.');
    var dia = Math.round(Number(r.dia) || 0); if (dia < 1 || dia > 31) throw new Error('El día del mes va de 1 a 31.');
    if (!(Number(r.monto) > 0)) throw new Error('Falta el monto.');
    var fila = r.fila;
    if (fila) { if (!t.filas.some(function (x) { return x._fila === fila; })) throw new Error('No encontré ese recurrente. Recargá los datos.'); }
    else fila = Math.max(t.hoja.getLastRow() + 1, t.filaEnc + 1);
    escribirFila_(t.hoja, fila, t.cols, { 'Descripción': d, 'Monto': Number(r.monto), 'Moneda': r.moneda === 'USD' ? 'USD' : 'CRC', 'Tarjeta / cuenta': r.cuenta || '',
      'Día del mes': dia, 'Categoría': r.categoria || '', 'Sobre': r.sobre || '', 'Activo': r.activo === false ? 'No' : 'Sí' });
    return fila;
  });
}
/** Borra un recurrente: la fila queda vacía (no se elimina, para que las claves de los meses anteriores no se corran). */
function eliminarRecurrente_(fila, ctl) {
  return conBloqueo_(function () {
    var t = leerTabla_('Recurrentes', 'Descripción'), x = t.filas.filter(function (r) { return r._fila === fila; })[0];
    if (!x) throw new Error('No encontré ese recurrente. Recargá los datos.');
    if (ctl && ctl.descripcion && ctl.descripcion !== texto_(x['Descripción'])) throw new Error('La fila cambió en la hoja. Recargá los datos.');
    var o = {}; Object.keys(t.cols).forEach(function (k) { o[k] = ''; });
    escribirFila_(t.hoja, fila, t.cols, o);
    return true;
  });
}

// =====================================================================
// v2.14.0 (#58f, #58g) · ARCHIVAR SOBRES Y SUBCUENTAS (solo con saldo en 0, eso lo revisa la app)
// =====================================================================
function archivarSobre_(fila, si) {
  return conBloqueo_(function () {
    asegurarColumnas_('Sobres', ['Archivado']);
    var t = leerTabla_('Sobres', 'Sobre');
    if (!t.filas.some(function (r) { return r._fila === fila; })) throw new Error('No encontré ese sobre. Recargá los datos.');
    var o = { 'Archivado': si ? 'Sí' : '' };
    if (si) o['Asignado por mes'] = 0;   // archivado: ya no recibe plata en el reparto
    escribirFila_(t.hoja, fila, t.cols, o);
    return true;
  });
}
/**
 * v2.33.0 (#99): elimina un sobre del todo. Solo si nunca se usó: sin saldo inicial y sin filas en Movimientos de sobres
 * ni en Movimientos (los que tienen historial se archivan). La fila queda vacía (no se corre ninguna otra) y se reusa.
 */
function eliminarSobre_(fila, nombre) {
  return conBloqueo_(function () {
    nombre = String(nombre || '').trim();
    var t = leerTabla_('Sobres', 'Sobre');
    var yo = t.filas.filter(function (r) { return r._fila === fila; })[0];
    if (!yo || !nombre || texto_(yo['Sobre']) !== nombre) throw new Error('El sobre cambió en la hoja. Recargá los datos.');
    if (Math.abs(num_(yo['Saldo inicial']) || 0) >= 0.005) throw new Error('Ese sobre tiene saldo inicial. Archivalo mejor.');
    var gemelo = t.filas.some(function (r) { return r._fila !== fila && texto_(r['Sobre']) === nombre; });
    if (!gemelo) {
      ['Movimientos de sobres', 'Movimientos'].forEach(function (x) {
        if (!libro_().getSheetByName(x)) return;
        if (leerTabla_(x, 'Fecha').filas.some(function (r) { return texto_(r['Sobre']) === nombre; })) throw new Error('Ese sobre tiene movimientos. Archivalo para no perder el historial.');
      });
      var esp = sobresEspeciales_(t.filas.map(function (r) { return texto_(r['Sobre']); }));
      if (Object.keys(esp).some(function (k) { return esp[k] === nombre; })) throw new Error('Es un sobre especial. Elegí otro en Ajustes → Sobres → Sobres especiales.');
      // reglas y recurrentes que lo usaban quedan sin sobre
      [['Reglas', 'Si el comercio contiene'], ['Recurrentes', 'Descripción']].forEach(function (x) {
        if (!libro_().getSheetByName(x[0])) return;
        var r = leerTabla_(x[0], x[1]); if (!r.cols['Sobre']) return;
        r.filas.forEach(function (f) { if (texto_(f['Sobre']) === nombre) r.hoja.getRange(f._fila, r.cols['Sobre']).setValue(''); });
      });
    }
    var o = {}; Object.keys(t.cols).forEach(function (k) { o[k] = ''; });
    escribirFila_(t.hoja, fila, t.cols, o);
    if (!gemelo) {
      var pr = prefs_();
      if (pr.iconosSobre && pr.iconosSobre[nombre] !== undefined) { delete pr.iconosSobre[nombre]; props_().setProperty('PREFS', JSON.stringify(pr)); marcarAjustes_(); }
    }
    return true;
  });
}
function archivarFondo_(fila, si) {
  return conBloqueo_(function () {
    asegurarColumnas_('Fondos', ['Archivada']);
    var t = leerTabla_('Fondos', 'Subcuenta');
    if (!t.filas.some(function (r) { return r._fila === fila; })) throw new Error('No encontré esa subcuenta. Recargá los datos.');
    escribirFila_(t.hoja, fila, t.cols, { 'Archivada': si ? 'Sí' : '' });
    return true;
  });
}

// =====================================================================
// v2.14.0 (#59) · TIPO DE CAMBIO DE REFERENCIA (Config B15)
// =====================================================================
function guardarTipoCambio_(n) {
  n = Math.round((Number(n) || 0) * 100) / 100;
  if (n < 100 || n > 2000) throw new Error('El tipo de cambio parece raro (₡' + n + '). Revisalo.');
  return conBloqueo_(function () {
    var c = hoja_('Config').getRange(15, 2);   // B15
    if (c.getFormulas()[0][0]) throw new Error('El tipo de cambio de la hoja es una fórmula; cambialo en la pestaña Config.');
    c.setValue(n); vaciar_();
    return n;
  });
}


// =====================================================================
// Gmail
// =====================================================================
/**
 * Gmail.js — Lee los correos de los bancos y los guarda en la hoja.
 *
 *  - Compras con tarjeta: correos de los bancos de la pestaña Config.
 *  - Pagos del préstamo: correo de PRESTAMO_CORREO con el .txt adjunto.
 *  - Recurrentes: cobros fijos que no llegan por correo.
 *
 * Nada se duplica: compras por número de autorización y pagos por número
 * de comprobante. Si llegan 2 o 3 correos iguales, se guarda una vez.
 *
 * Funciones para ejecutar desde el editor:
 *   probarCorreos()      → muestra lo que leería, SIN guardar nada
 *   procesarCorreos()    → lee y guarda (lo que corre solo cada 15 min)
 *   activarAutomatico() / desactivarAutomatico()
 */

function bancosActivos_() {
  var t = leerTabla_('Config', 'Banco');
  return t.filas
    .filter(function (r) {
      var correo = texto_(r['Correo de notificaciones']);
      return texto_(r['Estado']) === 'Activo' && correo && correo.indexOf('@') > 0 && correo.indexOf('PENDIENTE') < 0;
    })
    .map(function (r) { return { nombre: texto_(r['Banco']), correo: texto_(r['Correo de notificaciones']) }; });
}

function etiqueta_(nombre) {
  return GmailApp.getUserLabelByName(nombre) || GmailApp.createLabel(nombre);
}

function desdeCuando_() {
  var g = PropertiesService.getScriptProperties().getProperty('ULTIMA_REVISION');
  return g ? new Date(Number(g)) : new Date(Date.now() - DIAS_ATRAS * 86400000);
}

/**
 * Busca correos (uno por uno, no por hilo) recibidos después de `desde`.
 * También vuelve a intentar los que quedaron con la etiqueta Finanzas/Revisar
 * (no se duplican: cada movimiento tiene su número de autorización o referencia).
 */
function buscarMensajes_(consulta, desde) {
  var out = [], vistos = {};
  function agregar(q, filtrarFecha) {
    GmailApp.search(q, 0, 100).forEach(function (hilo) {
      hilo.getMessages().forEach(function (msg) {
        if (vistos[msg.getId()] || (filtrarFecha && msg.getDate() <= desde)) return;
        vistos[msg.getId()] = true;
        out.push({ hilo: hilo, msg: msg });
      });
    });
  }
  agregar(consulta + ' after:' + Math.floor(desde.getTime() / 1000), true);
  agregar(consulta + ' label:' + ETIQUETA_REVISAR.toLowerCase().replace(/[\/ ]/g, '-'), false);
  return out;
}

/** Cuenta para los SINPE: la cuenta BCR (no tarjeta ni préstamo) en colones. */
function cuentaSINPE_(cuentas) {
  var c = cuentas.filter(function (x) {
    var tipo = texto_(x['Tipo']);
    return /bcr/i.test(texto_(x['Banco'])) && texto_(x['Activa']) !== 'No' && !/tarjeta|pr[eé]stamo|inversi/i.test(tipo) &&
      (texto_(x['Moneda principal']) || 'CRC') === 'CRC';
  });
  c.sort(function (a, b) { return (/ahorro|corriente/i.test(texto_(b['Tipo'])) ? 1 : 0) - (/ahorro|corriente/i.test(texto_(a['Tipo'])) ? 1 : 0); });
  return c.length ? texto_(c[0]['Nombre (único)']) : '';
}
/** Tarjeta de crédito activa de un banco (para pagos de servicio que no traen los últimos 4). */
function tarjetaDeBanco_(cuentas, banco) {
  var c = cuentas.filter(function (x) {
    return sinTildes_(texto_(x['Banco'])).toLowerCase() === sinTildes_(banco).toLowerCase() && /tarjeta/i.test(texto_(x['Tipo'])) && texto_(x['Activa']) !== 'No';
  })[0];
  return c ? texto_(c['Nombre (único)']) : '';
}

/** Aplica cuenta (por últimos 4), categoría y sobre (por reglas). */
function completarCompra_(tx, cuentas, reglas) {
  var cuenta = tx.cuentaNombre || '';
  if (!cuenta && tx.cuenta4) {   // v2.5.6: cuenta bancaria (no tarjeta) por sus últimos 4, si está en Cuentas
    var cb = cuentas.filter(function (x) { return texto_(x['Últimos 4']) === tx.cuenta4; })[0];
    if (cb) cuenta = texto_(cb['Nombre (único)']);
  }
  if (!cuenta && tx.ultimos4) {
    var c = cuentas.filter(function (x) { return texto_(x['Últimos 4']) === tx.ultimos4; })[0];
    if (c) cuenta = texto_(c['Nombre (único)']);
  }
  var categoria = '', sobre = '';
  var comercio = String(tx.comercio || '').toUpperCase();
  var mejor = '';
  reglas.forEach(function (r) {
    var p = texto_(r['Si el comercio contiene']).toUpperCase();
    if (p && comercio.indexOf(p) >= 0 && p.length > mejor.length) {
      mejor = p; categoria = texto_(r['Categoría']); sobre = texto_(r['Sobre']);
    }
  });
  if (!categoria && tx.categoria) categoria = tx.categoria;
  var nota = [];
  if (tx.nota) nota.push(tx.nota);
  // v2.7.0: tarjeta que cobra todo en colones (tiene límite en ₡ y no en $): el cobro en dólares se pasa a colones (monto estimado)
  if (cuenta && tx.moneda === 'USD') {
    var cc = cuentas.filter(function (x) { return texto_(x['Nombre (único)']) === cuenta; })[0];
    if (cc && /tarjeta/i.test(texto_(cc['Tipo'])) && num_(cc['Límite ₡']) > 0 && !(num_(cc['Límite $']) > 0)) {
      var tc = 0; try { tc = num_(hoja_('Config').getRange('B15').getValue()) || 0; } catch (e) { tc = 0; }
      if (tc > 0) {
        nota.push('Cobro original $' + String(tx.monto).replace('.', ',') + ' · TC ' + tc + ' · monto estimado');
        tx.monto = Math.round(tx.monto * tc * 100) / 100; tx.moneda = 'CRC';
      }
    }
  }
  if (tx.ultimos4 && !cuenta) nota.push('Tarjeta ••' + tx.ultimos4 + ' no está en Cuentas');
  return {
    'Fecha': new Date(tx.fecha),
    'Comercio / descripción': tx.comercio || '',
    'Lugar': tx.lugar || '',
    'Monto': tx.monto,
    'Moneda': tx.moneda,
    'Tipo': tx.tipoMov || (tx.tipo === 'ingreso' ? 'Ingreso' : 'Gasto'),
    'Cuenta / tarjeta': cuenta,
    'Categoría': categoria,
    'Sobre': tx.sobre || sobre,
    'Origen': 'Correo',
    'Autorización': tx.autorizacion,
    'Nota': nota.join('. ')
  };
}

/** Clave para evitar duplicados cuando el correo no trae autorización. */
function claveAuto_(tx, banco) {
  var base = [banco, tx.fecha, tx.monto, tx.moneda, tx.comercio].join('|');
  return 'auto-' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, base)).slice(0, 12);
}

/** Texto de los adjuntos .txt de un correo. */
function textoAdjuntos_(msg) {
  return msg.getAttachments().filter(function (a) {
    return /\.txt$/i.test(a.getName()) || a.getContentType() === 'text/plain';
  }).map(function (a) {
    var t = a.getDataAsString('UTF-8');
    if (t.indexOf('�') >= 0) t = a.getDataAsString('ISO-8859-1');   // archivos con tildes "viejas"
    return t;
  }).join('\n');
}

/**
 * Lee todo y devuelve lo que guardaría. Si `guardar` es true, lo guarda.
 */
function leerCorreos_(guardar, op) {
  op = op || {};   // v2.24.0 (#82): { desde: Date, solo: 'credix' } → releer un solo banco desde una fecha
  var desde = op.desde || desdeCuando_(), solo = op.solo ? String(op.solo).toLowerCase() : '';
  var resumen = { compras: 0, pagos: 0, duplicados: 0, revisar: 0, detalle: [], nuevos: [] };

  var mov = leerTabla_('Movimientos', 'Fecha');
  var autorizaciones = {};
  mov.filas.forEach(function (r) { var a = autKey_(r['Autorización']); if (a) autorizaciones[a] = true; });
  // v2.19.2 (#75): red de seguridad: compras del correo ya anotadas (misma tarjeta, monto, moneda, minuto y comercio)
  var huellas = {};
  mov.filas.forEach(function (r) { if (texto_(r['Origen']) === 'Correo') { var k = huellaCompra_(r['Fecha'], r['Monto'], r['Moneda'], r['Cuenta / tarjeta'], r['Comercio / descripción']); if (k) huellas[k] = true; } });
  var unidas = {};   // v2.17 (#67): filas manuales ya unidas en esta vuelta
  var cuentas = leerTabla_('Cuentas', 'Nombre (único)').filas;
  var reglas = leerTabla_('Reglas', 'Si el comercio contiene').filas;
  var procesado = guardar ? etiqueta_(ETIQUETA_PROCESADO) : null;
  var revisar = guardar ? etiqueta_(ETIQUETA_REVISAR) : null;

  var ajenas = (prefs_().ajenas) || {}, saltadas = guardar ? ajenasSaltadas_() : {};
  var esMia4 = function (u4) { return cuentas.some(function (x) { return texto_(x['Últimos 4']) === u4; }); };
  var familia = (prefs_().familia) || {};
  var esFamilia4 = function (u4) { return !!(u4 && familia[u4] && !esMia4(u4)); };
  /** v2.10.6: correo de otra persona (reenviado): solo se anotan las compras de las tarjetas de la familia */
  function anotarAjeno(tx, etiquetaBanco) {
    if (!esFamilia4(tx.ultimos4) || /pago de tarjeta/i.test(tx.tipoMov || '')) {
      resumen.detalle.push('↪️ [' + etiquetaBanco + '] reenviado, no es compra de una tarjeta de la familia · no se anota');
      return false;
    }
    anotar(tx, etiquetaBanco);
    return true;
  }
  function anotar(tx, etiquetaBanco) {
    tx.autorizacion = tx.autorizacion || claveAuto_(tx, etiquetaBanco);
    // v2.10.6: tarjetas de la familia (Ajustes → Tarjetas de la familia): se anotan como "Familia ••1234" y solo cuentan en viajes
    if (esFamilia4(tx.ultimos4) && !tx.cuentaNombre) {
      if (familia[tx.ultimos4].pausada) {   // v2.13.0 (#57): tarjeta de la familia pausada → no se anota ni se pregunta
        resumen.detalle.push('⏸ [' + etiquetaBanco + '] tarjeta de la familia ••' + tx.ultimos4 + ' (pausada) · ' + (tx.comercio || '') + ' · no se anota');
        if (guardar && !autorizaciones[autKey_(tx.autorizacion)]) { saltadas['f' + tx.ultimos4] = (saltadas['f' + tx.ultimos4] || 0) + 1; props_().setProperty('AJENAS_SALTADAS', JSON.stringify(saltadas)); }
        autorizaciones[autKey_(tx.autorizacion)] = true;
        return;
      }
      if (/pago de tarjeta/i.test(tx.tipoMov || '')) { resumen.detalle.push('👪 [' + etiquetaBanco + '] pago de la tarjeta de la familia ••' + tx.ultimos4 + ' · no se anota'); return; }
      tx.cuentaNombre = 'Familia ••' + tx.ultimos4; tx.esFamilia = true;
      tx.nota = (tx.nota ? tx.nota + '. ' : '') + 'Tarjeta de la familia (solo viajes)';
    }
    // v2.9.0: tarjetas que no son mías (Ajustes → Cuentas): el correo se marca como leído y no se anota
    if (tx.ultimos4 && !tx.cuentaNombre && ajenas[tx.ultimos4] && !ajenas[tx.ultimos4].off && !esMia4(tx.ultimos4)) {   // v2.13.0: .off = sin ignorar (vuelve a preguntar)
      resumen.ajenas = (resumen.ajenas || 0) + 1;
      resumen.detalle.push('🚫 [' + etiquetaBanco + '] tarjeta ••' + tx.ultimos4 + ' (no es mía) · ' + (tx.comercio || '') + ' · no se anota');
      if (guardar && !autorizaciones[autKey_(tx.autorizacion)]) { saltadas[tx.ultimos4] = (saltadas[tx.ultimos4] || 0) + 1; props_().setProperty('AJENAS_SALTADAS', JSON.stringify(saltadas)); }
      autorizaciones[autKey_(tx.autorizacion)] = true;
      return;
    }
    if (autorizaciones[autKey_(tx.autorizacion)]) { resumen.duplicados++; return; }
    autorizaciones[autKey_(tx.autorizacion)] = true;
    var fila = completarCompra_(tx, cuentas, reglas);
    var huella = huellaCompra_(fila['Fecha'], fila['Monto'], fila['Moneda'], fila['Cuenta / tarjeta'], fila['Comercio / descripción']);
    if (huella && huellas[huella]) { resumen.duplicados++; return; }   // v2.19.2 (#75): ya estaba (la autorización quedó distinta en la hoja)
    if (huella) huellas[huella] = true;
    if (tx.esFamilia) { fila['Sobre'] = ''; resumen.familia = (resumen.familia || 0) + 1; }
    // v2.17 (#67): si ya la anotaste a mano (no llegaba el correo), se une con la tuya en vez de anotarla dos veces
    // v2.18: el cobro real del IVA de un servicio (Google One, Netflix…) confirma el IVA que la app anotó estimado
    var est = buscarIVAEstimado_(mov, fila, unidas);
    if (est) {
      unidas[est._fila] = true; resumen.unidas = (resumen.unidas || 0) + 1;
      resumen.detalle.push('🧾 [' + etiquetaBanco + '] ' + fila['Comercio / descripción'] + ' · ' + fila['Monto'] + ' ' + fila['Moneda'] + ' · confirma el IVA estimado (fila ' + est._fila + ')');
      if (guardar) escribirFila_(mov.hoja, est._fila, mov.cols, {
        'Monto': Number(fila['Monto']), 'Autorización': fila['Autorización'], 'Origen': 'Correo', 'Fecha': fila['Fecha'],
        'Nota': 'IVA confirmado con el correo del banco (estimado ' + (num_(est['Monto']) || 0) + ')'
      });
      return;
    }
    var manual = buscarManualIgual_(mov, fila, unidas);
    if (manual) {
      unidas[manual._fila] = true; resumen.unidas = (resumen.unidas || 0) + 1;
      resumen.detalle.push('🔗 [' + etiquetaBanco + '] ' + fila['Comercio / descripción'] + ' · ' + fila['Monto'] + ' ' + fila['Moneda'] + ' · ya estaba anotada a mano (fila ' + manual._fila + ') · se une');
      if (guardar) {
        var cambios = { 'Autorización': fila['Autorización'], 'Origen': 'Correo', 'Fecha': fila['Fecha'] };
        if (!texto_(manual['Comercio / descripción'])) cambios['Comercio / descripción'] = fila['Comercio / descripción'];
        if (!texto_(manual['Lugar']) && fila['Lugar']) cambios['Lugar'] = fila['Lugar'];
        if (!texto_(manual['Categoría']) && fila['Categoría']) cambios['Categoría'] = fila['Categoría'];
        cambios['Nota'] = (texto_(manual['Nota']) ? texto_(manual['Nota']) + '. ' : '') + 'Unida con el correo del banco (' + (fila['Comercio / descripción'] || '') + ')';
        escribirFila_(mov.hoja, manual._fila, mov.cols, cambios);
      }
      return;
    }
    resumen.compras++;
    resumen.detalle.push('🧾 [' + etiquetaBanco + '] ' + fila['Tipo'] + ' · ' + fila['Comercio / descripción'] + ' · ' +
      fila['Monto'] + ' ' + fila['Moneda'] + ' · ' + (fila['Cuenta / tarjeta'] || 'sin cuenta') + ' · ' + (fila['Categoría'] || 'sin categoría'));
    if (guardar) {
      var n = primeraFilaVacia_(mov.hoja, mov.filaEnc, mov.cols['Fecha']);
      try { if (mov.cols['Autorización']) mov.hoja.getRange(n, mov.cols['Autorización']).setNumberFormat('@'); } catch (e) { /* v2.19.2 (#75): que la hoja no le quite los ceros */ }
      escribirFila_(mov.hoja, n, mov.cols, fila);
      try { resumen.nuevos.push(movObjeto_(Object.assign({ _fila: n }, fila))); } catch (e) { /* v2.22.0: para el aviso push */ }
    }
  }
  var hilosOk = {}, hilosMal = {};
  /** v2.24.0 (#82): "COMPRA 24 cuotas cero interés" → sugerencia para pasarla a tasa cero (la app pregunta) */
  function sugerirTC(tx, etiquetaBanco) {
    var l = tcSugeridasTodas_();
    if (l.some(function (x) { return x.aut === tx.aut; })) { resumen.duplicados++; return; }
    resumen.sugeridas = (resumen.sugeridas || 0) + 1;
    resumen.detalle.push('💳 [' + etiquetaBanco + '] ' + tx.monto + ' ' + tx.moneda + ' · el banco la pasó a ' + tx.meses + ' cuotas cero interés · se pregunta en la app');
    if (!guardar) return;
    l.push({ aut: tx.aut, monto: tx.monto, moneda: tx.moneda, fecha: tx.fecha, meses: tx.meses, banco: tx.banco || etiquetaBanco });
    props_().setProperty('TC_SUGERIDAS', JSON.stringify(l.slice(-30)));
  }
  /** v2.10.2: estados de cuenta → la app no los toca (se quedan en la bandeja como recordatorio); solo les quita "Revisar" si lo tenían */
  function dejarEnBandeja(x, quien) {
    resumen.detalle.push('📄 [' + quien + '] Estado de cuenta: se queda en la bandeja (no se anota): ' + x.msg.getSubject());
    if (!guardar) return;
    try { revisar.removeFromThread(x.hilo); } catch (e) { /* nada */ }
    var id = x.hilo.getId ? x.hilo.getId() : null; if (id) hilosMal[id] = true;   // nunca se archiva
  }
  function marcar(x, ok) {
    if (!guardar) return;
    var id = x.hilo.getId ? x.hilo.getId() : null;
    if (ok) { procesado.addToThread(x.hilo); revisar.removeFromThread(x.hilo); if (id) hilosOk[id] = x.hilo; }
    else { revisar.addToThread(x.hilo); if (id) hilosMal[id] = true; }
  }

  // ---- Bancos de la pestaña Config (compras con tarjeta, pagos de servicio…) ----
  var bancos = bancosActivos_(), vistosMsg = {};
  if (!bancos.some(function (b) { return b.correo.toLowerCase() === BAC_CORREO.toLowerCase(); })) bancos.push({ nombre: 'BAC', correo: BAC_CORREO, soloFamilia: true });
  /** v2.10.6: reenviado automático (Gmail deja el remitente del banco y agrega X-Forwarded-For) → es de otra persona */
  function esReenviado(msg) { try { return !!(msg.getHeader && (msg.getHeader('X-Forwarded-For') || msg.getHeader('X-Forwarded-To'))); } catch (e) { return false; } }
  if (solo) bancos = bancos.filter(function (b) { return String(b.nombre).toLowerCase().indexOf(solo) >= 0; });
  bancos.forEach(function (banco) {
    buscarMensajes_('from:' + banco.correo, desde).forEach(function (x) {
      vistosMsg[x.msg.getId()] = true;
      var texto = x.msg.getSubject() + '\n' + x.msg.getPlainBody();
      var lista = parsearCorreoBanco(texto, x.msg.getBody(), x.msg.getDate(), banco.nombre);
      if (banco.soloFamilia || esReenviado(x.msg)) {   // correos de otra persona: solo compras de tarjetas de la familia; lo demás no se toca
        if (!lista || !lista.length) { if (esEstadoDeCuenta_(x.msg.getSubject())) return; resumen.detalle.push('↪️ [' + banco.nombre + '] reenviado sin compra · no se anota: ' + x.msg.getSubject()); return marcar(x, true); }
        var ajeno = esReenviado(x.msg);
        lista.forEach(function (tx) {
          if (!tx.fecha) tx.fecha = x.msg.getDate().toISOString();
          if (!ajeno && tx.ultimos4 && esMia4(tx.ultimos4)) anotar(tx, banco.nombre);   // una tarjeta BAC propia (si algún día la agregás a Cuentas)
          else anotarAjeno(tx, banco.nombre);
        });
        return marcar(x, true);
      }
      if ((!lista || !lista.length) && esEstadoDeCuenta_(x.msg.getSubject())) return dejarEnBandeja(x, banco.nombre);
      if (!lista) {
        resumen.revisar++;
        resumen.detalle.push('⚠️ [' + banco.nombre + '] No pude leer: ' + x.msg.getSubject());
        marcar(x, false);
        return;
      }
      lista.forEach(function (tx) {
        if (tx.tcBanco) return sugerirTC(tx, banco.nombre);   // v2.24.0 (#82): el banco la pasó a cuotas cero interés
        if (tx.esServicio && !tx.cuentaNombre) tx.cuentaNombre = tarjetaDeBanco_(cuentas, banco.nombre);
        if (tx.esSINPE) tx.cuentaNombre = cuentaSINPE_(cuentas);
        if (!tx.fecha) tx.fecha = x.msg.getDate().toISOString();
        anotar(tx, banco.nombre);
      });
      marcar(x, true);
    });
  });

  // ---- v2.10.6: reenviados a mano (el remitente es la persona, el correo del banco va en el texto) → solo tarjetas de la familia ----
  if (solo) return terminarLectura();
  if (Object.keys(familia).length) {
    bancos.forEach(function (banco) {
      buscarMensajes_('"' + banco.correo + '" -from:' + banco.correo, desde).forEach(function (x) {
        if (vistosMsg[x.msg.getId()]) return;
        vistosMsg[x.msg.getId()] = true;
        var lista = parsearCorreoBanco(x.msg.getSubject() + '\n' + x.msg.getPlainBody(), x.msg.getBody(), x.msg.getDate(), banco.nombre);
        var deFamilia = (lista || []).filter(function (tx) { return esFamilia4(tx.ultimos4) && !/pago de tarjeta/i.test(tx.tipoMov || ''); });
        if (!deFamilia.length) return;   // no es de la familia: no se toca
        deFamilia.forEach(function (tx) { if (!tx.fecha) tx.fecha = x.msg.getDate().toISOString(); anotar(tx, banco.nombre + ' (reenviado)'); });
        marcar(x, true);
      });
    });
  }

  // ---- SINPE Móvil del BCR ----
  buscarMensajes_('from:' + SINPE_CORREO.remitente + ' subject:' + SINPE_CORREO.asunto, desde).forEach(function (x) {
    var tx = parsearSINPE(x.msg.getPlainBody()) || parsearSINPE(textoDeHtml_(x.msg.getBody()));
    if (!tx) {
      resumen.revisar++;
      resumen.detalle.push('⚠️ [SINPE] No pude leer: ' + x.msg.getSubject());
      marcar(x, false);
      return;
    }
    tx.cuentaNombre = cuentaSINPE_(cuentas);
    if (!tx.fecha) tx.fecha = x.msg.getDate().toISOString();
    anotar(tx, 'SINPE');
    marcar(x, true);
  });

  // ---- BCR SAFI: solicitudes de inversión y de retiro (las confirmaciones con PDF y el estado de cuenta se ignoran) ----
  buscarMensajes_('from:' + FONDOS_CORREO, desde).forEach(function (x) {
    var asunto = x.msg.getSubject();
    if (esEstadoDeCuenta_(asunto)) return dejarEnBandeja(x, 'Fondos');
    if (!/solicitud de (inversi|retiro)/i.test(asunto)) {
      resumen.detalle.push('📄 [Fondos] Confirmación o estado de cuenta (no se anota): ' + asunto);
      marcar(x, true);
      return;
    }
    var tx = parsearSAFI(x.msg.getPlainBody(), x.msg.getDate()) || parsearSAFI(textoDeHtml_(x.msg.getBody()), x.msg.getDate());
    if (!tx) {
      resumen.revisar++;
      resumen.detalle.push('⚠️ [Fondos] No pude leer: ' + asunto);
      marcar(x, false);
      return;
    }
    tx.cuentaNombre = cuentaSINPE_(cuentas);
    if (tx.tipoMov === 'Inversión') { try { tx.sobre = sobreEspecial_('fondos'); } catch (e) { tx.sobre = SOBRE_FONDOS; } }
    anotar(tx, 'Fondos');
    marcar(x, true);
  });

  // ---- Préstamo: recibos de pago (y el estado de cuenta mensual, que no se anota) ----
  var q = 'from:' + PRESTAMO_CORREO.remitente + ' has:attachment -subject:' + SINPE_CORREO.asunto +
          (PRESTAMO_CORREO.asunto ? ' subject:(' + PRESTAMO_CORREO.asunto + ')' : '');
  buscarMensajes_(q, desde).forEach(function (x) {
    var txt = textoAdjuntos_(x.msg);
    if (/estado de cuenta/i.test(x.msg.getSubject()) || esEstadoCuentaPrestamo(txt)) return dejarEnBandeja(x, 'Préstamo');
    var p = txt ? parsearComprobantePrestamo(txt, x.msg.getDate()) : null;
    if (!p) {
      resumen.revisar++;
      resumen.detalle.push('⚠️ [Préstamo] No pude leer el comprobante: ' + x.msg.getSubject());
      marcar(x, false);
      return;
    }
    p.fecha = p.fecha.toISOString();
    if (!p.comprobante) p.comprobante = claveAuto_({ fecha: p.fecha.slice(0, 10), monto: p.total, moneda: 'CRC', comercio: 'prestamo' }, 'BCR');
    resumen.detalle.push('🏠 [Préstamo] ' + p.fecha.slice(0, 10) + ' · recibo ' + p.comprobante +
      ' · capital ' + p.principal + ' · intereses ' + p.intereses + ' · pólizas ' + p.polizas + (p.saldoNuevo ? ' · nuevo saldo ' + p.saldoNuevo : ''));
    if (guardar) {
      var res = registrarPagoPrestamo_(p);
      if (res === 'duplicado') resumen.duplicados++;
      else if (res === 'ignorado') resumen.detalle.push('📄 [Préstamo] Sin capital ni intereses: no se anota.');
      else resumen.pagos++;
    } else {
      resumen.pagos++;
    }
    marcar(x, true);
  });

  return terminarLectura();
  function terminarLectura() {
    // v2.10.1: bandeja limpia → lo leído sale de la bandeja de entrada y queda leído (lo que no entendió se queda)
    if (guardar && (prefs_().bandejaLimpia !== false)) {
      Object.keys(hilosOk).forEach(function (id) {
        if (hilosMal[id]) return;
        try { hilosOk[id].markRead(); hilosOk[id].moveToArchive(); resumen.archivados = (resumen.archivados || 0) + 1; } catch (e) { console.log('Archivar: ' + e); }
      });
    }
    return resumen;
  }
}

/** Lo que corre solo cada 15 minutos. */
function procesarCorreos() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return 'Ocupado, intentá en un momento.';
  try {
    var inicio = Date.now();
    var r = leerCorreos_(true);
    // avisos de viaje y columnas de Sobres: solo si entró algo nuevo (así el botón "Correos" responde rápido)
    if (r.compras + r.pagos > 0) { try { tareasDespuesDeLeer_(); } catch (e) { console.log('Después de leer: ' + e); } }
    if (r.compras + r.pagos + r.revisar + (r.unidas || 0) + (r.sugeridas || 0) > 0) marcarCambio_();   // v2.14 · v2.17: también si se unió una manual · v2.24: sugerencias de tasa cero
    try { enviarPushCompras_(r.nuevos); } catch (e) { console.log('Aviso push: ' + e); }   // v2.22.0 (#78 A)
    try { tbpAutomatica_(); } catch (e) { console.log('TBP: ' + e); }   // v2.24.0 (#81): del 7 al 9, la TBP del BCCR se anota sola
    if (r.compras + r.pagos + r.revisar + (r.unidas || 0) + (r.sugeridas || 0) > 0) precalentarDatos_();   // v2.23.0 (#78 B): al abrir la app ya están armados
    PropertiesService.getScriptProperties().setProperty('REVISION_APP', String(inicio));
    // La próxima vez revisa desde 10 min antes (por si un correo llegó tarde; no se duplica)
    PropertiesService.getScriptProperties().setProperty('ULTIMA_REVISION', String(inicio - 10 * 60 * 1000));
    try { devolverEstadosDeCuenta_(); } catch (e) { console.log('Estados de cuenta: ' + e); }
    try { limpiarBandejaVieja_(); } catch (e) { console.log('Bandeja: ' + e); }
    var msg = 'Movimientos nuevos: ' + r.compras + ' · Pagos del préstamo: ' + r.pagos +
              ' · Repetidos ignorados: ' + r.duplicados + (r.unidas ? ' · Unidas con las anotadas a mano: ' + r.unidas : '') + ' · Para revisar: ' + r.revisar;
    console.log(msg);
    return msg;
  } finally {
    lock.releaseLock();
  }
}

/** Muestra en el registro lo que leería, sin guardar ni etiquetar nada. */
function probarCorreos() {
  var bancos = bancosActivos_();
  console.log('Bancos activos: ' + (bancos.map(function (b) { return b.nombre + ' (' + b.correo + ')'; }).join(', ') || 'ninguno'));
  var r = leerCorreos_(false);
  if (r.detalle.length === 0) console.log('No encontré correos nuevos en los últimos ' + DIAS_ATRAS + ' días.');
  r.detalle.forEach(function (l) { console.log(l); });
  console.log('Repetidos (ya estaban en la hoja): ' + r.duplicados);
}

// ---------------------------------------------------------------------
// RECURRENTES: cobros fijos que no llegan por correo
// ---------------------------------------------------------------------
function procesarRecurrentes() {
  var hoy = new Date();
  var ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();
  var rec = leerTabla_('Recurrentes', 'Descripción').filas;
  var mov = leerTabla_('Movimientos', 'Fecha');
  var ya = {};
  mov.filas.forEach(function (r) { ya[texto_(r['Autorización'])] = true; });
  var mesClave = Utilities.formatDate(hoy, 'America/Costa_Rica', 'yyyy-MM');
  var agregados = 0;

  rec.forEach(function (r) {
    if (texto_(r['Activo']) === 'No') return;
    var dia = Math.min(num_(r['Día del mes']) || 1, ultimoDia);
    if (hoy.getDate() < dia) return;
    var clave = 'REC-' + mesClave + '-' + r._fila;
    if (ya[clave]) return;
    var n = primeraFilaVacia_(mov.hoja, mov.filaEnc, mov.cols['Fecha']);
    escribirFila_(mov.hoja, n, mov.cols, {
      'Fecha': new Date(hoy.getFullYear(), hoy.getMonth(), dia, 12, 0),
      'Comercio / descripción': texto_(r['Descripción']),
      'Monto': num_(r['Monto']) || 0,
      'Moneda': texto_(r['Moneda']) || 'CRC',
      'Tipo': 'Gasto',
      'Cuenta / tarjeta': texto_(r['Tarjeta / cuenta']),
      'Categoría': texto_(r['Categoría']),
      'Sobre': texto_(r['Sobre']),
      'Origen': 'Recurrente',
      'Autorización': clave
    });
    ya[clave] = true;
    agregados++;
  });
  if (agregados) marcarCambio_();   // v2.14
  console.log('Recurrentes agregados: ' + agregados);
}

// ---------------------------------------------------------------------
// AUTOMÁTICO
// ---------------------------------------------------------------------
function activarAutomatico() {
  desactivarAutomatico();
  var n = minutosCorreos_();
  ScriptApp.newTrigger('procesarCorreos').timeBased().everyMinutes(n).create();
  ScriptApp.newTrigger('procesarDiario').timeBased().everyDays(1).atHour(6).create();
  console.log('✅ Correos cada ' + n + ' minutos; recurrentes y recordatorios todos los días a las 6 a.m.');
}

// v2.20.0 (#76): cada cuántos minutos se revisan los correos, elegido en Ajustes. No hay 1 minuto: Google da unos
// 90 min de activadores al día en cuentas gratis y revisando cada minuto se pasaría.
var MINUTOS_CORREOS = [5, 10, 15, 30];
function minutosCorreos_() { var n = Number(props_().getProperty('MIN_CORREOS')) || 15; return MINUTOS_CORREOS.indexOf(n) >= 0 ? n : 15; }
function fijarMinutosCorreos_(n) {
  n = Number(n);
  if (MINUTOS_CORREOS.indexOf(n) < 0) throw new Error('Elegí 5, 10, 15 o 30 minutos.');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'procesarCorreos') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('procesarCorreos').timeBased().everyMinutes(n).create();
  props_().setProperty('MIN_CORREOS', String(n)); marcarAjustes_();
  return { minutos: n };
}

function desactivarAutomatico() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === 'procesarCorreos' || f === 'procesarRecurrentes' || f === 'procesarDiario') ScriptApp.deleteTrigger(t);
  });
}

/** v2.9.0: cuántos correos se saltaron por tarjeta "que no es mía" ({ '1234': 3 }) */
function ajenasSaltadas_() { try { return JSON.parse(props_().getProperty('AJENAS_SALTADAS') || '{}'); } catch (e) { return {}; } }

/** v2.10.1 · Una sola vez (y hasta terminar): los correos ya procesados que siguen en la bandeja se archivan y quedan leídos. */
function esEstadoDeCuenta_(asunto) { return /estado\s+de\s+cuenta/i.test(String(asunto || '')); }
/** v2.10.2 · Una sola vez: los estados de cuenta que 2.10.1 sacó de la bandeja vuelven a la bandeja (sin "Procesado"). */
function devolverEstadosDeCuenta_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('ESTADOS_BANDEJA_V2') === 'si') return 0;
  var et = GmailApp.getUserLabelByName(ETIQUETA_PROCESADO), rev = GmailApp.getUserLabelByName(ETIQUETA_REVISAR), n = 0;
  if (et) {
    var hilos = GmailApp.search('-in:inbox label:' + ETIQUETA_PROCESADO.toLowerCase().replace(/[\/ ]/g, '-') + ' subject:"estado de cuenta"', 0, 100);
    if (hilos.length) { GmailApp.moveThreadsToInbox(hilos); et.removeFromThreads(hilos); n += hilos.length; }
  }
  if (rev) { var r2 = GmailApp.search('label:' + ETIQUETA_REVISAR.toLowerCase().replace(/[\/ ]/g, '-') + ' subject:"estado de cuenta"', 0, 100); if (r2.length) rev.removeFromThreads(r2); }
  p.setProperty('ESTADOS_BANDEJA_V2', 'si');
  return n;
}
function limpiarBandejaVieja_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('BANDEJA_LIMPIA_V1') === 'si' || prefs_().bandejaLimpia === false) return 0;
  var q = 'in:inbox label:' + ETIQUETA_PROCESADO.toLowerCase().replace(/[\/ ]/g, '-') + ' -label:' + ETIQUETA_REVISAR.toLowerCase().replace(/[\/ ]/g, '-') + ' -subject:"estado de cuenta"';
  var total = 0;
  for (var vuelta = 0; vuelta < 5; vuelta++) {
    var hilos = GmailApp.search(q, 0, 100);
    if (!hilos.length) break;
    GmailApp.markThreadsRead(hilos); GmailApp.moveThreadsToArchive(hilos);
    total += hilos.length;
    if (hilos.length < 100) break;
  }
  if (GmailApp.search(q, 0, 1).length === 0) p.setProperty('BANDEJA_LIMPIA_V1', 'si');
  return total;
}


/**
 * v2.17 (#67): compra anotada a mano que es la misma del correo: misma cuenta, tipo, moneda y monto,
 * del mismo día o con un día de diferencia, sin autorización (la del correo todavía no la tenía). La más cercana en fecha.
 */
function buscarManualIgual_(mov, fila, unidas) {
  var dia = function (d) { d = d && d.getFullYear ? d : new Date(d); return isNaN(d) ? null : Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000); };
  var d0 = dia(fila['Fecha']), cta = texto_(fila['Cuenta / tarjeta']).toLowerCase(), mejor = null, dm = 9;
  if (d0 === null || !(Number(fila['Monto']) > 0)) return null;
  mov.filas.forEach(function (r) {
    if (unidas[r._fila] || texto_(r['Origen']) !== 'Manual' || texto_(r['Autorización'])) return;
    if (texto_(r['Tipo']) !== texto_(fila['Tipo']) || texto_(r['Cuenta / tarjeta']).toLowerCase() !== cta) return;
    if ((texto_(r['Moneda']) || 'CRC') !== (fila['Moneda'] || 'CRC') || Math.abs((num_(r['Monto']) || 0) - Number(fila['Monto'])) > 0.5) return;
    var d = dia(r['Fecha']); if (d === null) return;
    var dd = Math.abs(d - d0); if (dd <= 1 && dd < dm) { dm = dd; mejor = r; }
  });
  return mejor;
}

/**
 * v2.18: ¿este cobro del correo es el IVA de un servicio que la app ya anotó como "IVA estimado"?
 * Misma tarjeta y moneda, el texto del cobro habla de IVA o impuesto, de 2 días antes a 20 días después del estimado,
 * y el monto se parece (±25 % o ₡300). El más cercano en monto.
 */
function buscarIVAEstimado_(mov, fila, unidas) {
  if (texto_(fila['Tipo']) !== 'Gasto' || !/\biva\b|i\.v\.a|impuesto|valor agregado/i.test(String(fila['Comercio / descripción'] || '') + ' ' + String(fila['Nota'] || ''))) return null;
  var f0 = new Date(fila['Fecha']).getTime(), cta = texto_(fila['Cuenta / tarjeta']).toLowerCase(), v0 = Number(fila['Monto']) || 0, mejor = null, dm = Infinity;
  mov.filas.forEach(function (r) {
    if (unidas[r._fila] || !/^IVA-/.test(texto_(r['Autorización'])) || !/IVA estimado/i.test(texto_(r['Nota']))) return;
    if (texto_(r['Cuenta / tarjeta']).toLowerCase() !== cta || (texto_(r['Moneda']) || 'CRC') !== (fila['Moneda'] || 'CRC')) return;
    var fr = new Date(r['Fecha'] && r['Fecha'].getTime ? r['Fecha'].getTime() : r['Fecha']).getTime(), dias = (f0 - fr) / 86400000;
    if (isNaN(dias) || dias < -2 || dias > 20) return;
    var v = num_(r['Monto']) || 0, d = Math.abs(v - v0);
    if (d > Math.max(300, v * 0.25)) return;
    if (d < dm) { dm = d; mejor = r; }
  });
  return mejor;
}


// =====================================================================
// v2.24.0 (#82) · Compras que el banco pasó a cuotas cero interés (Credix) y releer un banco
// =====================================================================
function tcSugeridasTodas_() { try { return JSON.parse(props_().getProperty('TC_SUGERIDAS') || '[]'); } catch (e) { return []; } }
/** Las de los últimos 60 días (la app busca su compra y pregunta) */
function tcSugeridas_() {
  var lim = Date.now() - 60 * 86400000;
  return tcSugeridasTodas_().filter(function (x) { return new Date(x.fecha).getTime() >= lim && !x.no; });
}
/** "No, es una compra normal" → no se vuelve a preguntar */
function quitarTCSugerida_(aut) {
  var l = tcSugeridasTodas_();
  l.forEach(function (x) { if (x.aut === aut) x.no = true; });
  props_().setProperty('TC_SUGERIDAS', JSON.stringify(l));
  return true;
}
/** Botón "Releer correos de un banco": vuelve a leer los avisos de ese banco desde una fecha (no duplica lo que ya estaba) */
function releerCorreos_(banco, desdeIso) {
  if (!banco) throw new Error('Elegí el banco.');
  var desde = fechaDe_(desdeIso);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('El servidor está ocupado revisando correos. Probá en un minuto.');
  try {
    var r = leerCorreos_(true, { desde: desde, solo: banco });
    if (r.compras + r.pagos > 0) { try { tareasDespuesDeLeer_(); } catch (e) { console.log('Después de leer: ' + e); } }
    marcarCambio_();
    try { enviarPushCompras_(r.nuevos); } catch (e) { console.log('Aviso push: ' + e); }
    return 'Movimientos nuevos: ' + r.compras + (r.sugeridas ? ' · Para pasar a tasa cero: ' + r.sugeridas : '') +
      ' · Ya estaban: ' + r.duplicados + (r.unidas ? ' · Unidas con las anotadas a mano: ' + r.unidas : '') + ' · No los entendí: ' + r.revisar;
  } finally { lock.releaseLock(); }
}

// =====================================================================
// v2.24.0 (#81) · TBP automática desde el API del BCCR (token en la propiedad TOKEN_BCCR, nunca en el código)
// =====================================================================
var TBP_CODIGO_BCCR = 423;
var TBP_URL_BCCR = 'https://apim.bccr.fi.cr/SDDE/api/Bccr.GE.SDDE.Publico.Indicadores.API/indicadoresEconomicos/';
function fmtBCCR_(d) { var x = new Date(d.getTime() - 6 * 3600000), p = function (n) { return (n < 10 ? '0' : '') + n; }; return x.getUTCFullYear() + '/' + p(x.getUTCMonth() + 1) + '/' + p(x.getUTCDate()); }
/** Busca en la respuesta (sea cual sea su forma) pares fecha + valor y devuelve el del día pedido (o el último antes). Devuelve fracción: 3,56 % → 0.0356 */
function valorTBP_(json, dia) {
  var pares = [];
  (function andar(o) {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(andar); return; }
    var kf = Object.keys(o).filter(function (k) { return /fecha/i.test(k); })[0], kv = Object.keys(o).filter(function (k) { return /^valor|valor$|^value$/i.test(k); })[0];
    if (kf && kv && o[kv] !== null && o[kv] !== '' && !isNaN(Number(String(o[kv]).replace(',', '.')))) {
      var f = new Date(o[kf]); if (isNaN(f)) { var m = String(o[kf]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) f = new Date(+m[3], +m[2] - 1, +m[1], 12); }
      if (!isNaN(f)) pares.push({ f: f, v: Number(String(o[kv]).replace(',', '.')) });
    }
    Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') andar(o[k]); });
  })(json);
  var fin = new Date(dia.getTime()); fin.setHours(23, 59, 59);
  var antes = pares.filter(function (p) { return p.f <= fin; }).sort(function (a, b) { return b.f - a.f; });
  if (!antes.length) return null;
  var v = antes[0].v;
  return v > 1 ? Math.round(v * 100) / 10000 : v;   // 3.56 → 0.0356
}
/** Trae la TBP del BCCR para un día (Date). Devuelve { tbp, crudo } o lanza error con lo que dijo el BCCR. */
function tbpDelBCCR_(dia) {
  var token = props_().getProperty('TOKEN_BCCR');
  if (!token) throw new Error('Falta el token del BCCR (propiedad TOKEN_BCCR en Apps Script).');
  var ini = new Date(dia.getTime() - 10 * 86400000);
  var url = TBP_URL_BCCR + TBP_CODIGO_BCCR + '/series?fechaInicio=' + encodeURIComponent(fmtBCCR_(ini)) + '&fechaFin=' + encodeURIComponent(fmtBCCR_(dia)) + '&idioma=ES';
  var r = UrlFetchApp.fetch(url, { method: 'get', headers: { Authorization: 'Bearer ' + token.trim(), Accept: 'application/json' }, muteHttpExceptions: true });
  var cod = r.getResponseCode(), txt = r.getContentText() || '';
  if (cod !== 200) throw new Error('El BCCR respondió ' + cod + (cod === 401 || cod === 403 ? ' (revisá el token)' : '') + ': ' + txt.slice(0, 160));
  var j; try { j = JSON.parse(txt); } catch (e) { throw new Error('El BCCR no mandó datos legibles: ' + txt.slice(0, 160)); }
  var v = valorTBP_(j, dia);
  if (v === null) throw new Error('No encontré la TBP en la respuesta del BCCR: ' + txt.slice(0, 200));
  return { tbp: v, crudo: txt.slice(0, 300) };
}
/** Botón de la app (Préstamo → TBP → Traer del BCCR): trae y anota la del día 7 del mes de `fechaIso` */
function traerTBP_(fechaIso) {
  var d = fechaIso ? fechaDe_(fechaIso) : new Date();
  var dia = new Date(d.getFullYear(), d.getMonth(), 7, 12);
  if (dia > new Date()) throw new Error('Todavía no es 7: la TBP de este mes sale el día 7.');
  var r = tbpDelBCCR_(dia);
  registrarTBP_(dia.toISOString(), r.tbp, 'BCCR (automático)');
  marcarCambio_();
  return { fecha: dia.toISOString(), tbp: r.tbp };
}
/** Del 7 al 12 de cada mes, si falta la TBP del mes, la trae sola (un intento por hora como máximo) */
function tbpAutomatica_(ahora) {
  var hoy = ahora || new Date();
  if (hoy.getDate() < 7 || hoy.getDate() > 12 || !props_().getProperty('TOKEN_BCCR')) return false;
  if (tbpDelMes_(hoy)) return false;
  var ult = Number(props_().getProperty('TBP_INTENTO') || 0);
  if (hoy.getTime() - ult < 3600000) return false;
  props_().setProperty('TBP_INTENTO', String(hoy.getTime()));
  traerTBP_(hoy.toISOString());
  return true;
}
function tbpDelMes_(d) {
  return leerTabla_('Tasas BCCR', 'Fecha de la TBP (día 7)').filas.some(function (r) {
    var f = r['Fecha de la TBP (día 7)'];
    return f && typeof f.getMonth === 'function' && f.getMonth() === d.getMonth() && f.getFullYear() === d.getFullYear() && num_(r['TBP']) !== null;
  });
}


// =====================================================================
// Ajustes
// =====================================================================
/**
 * Ajustes.js — Configuración, clave de acceso (PIN) y recordatorios por correo.
 *
 * Toda la app habla con el servidor por medio de api(). Si tenés un PIN
 * activado, api() no responde nada sin una sesión válida.
 */

var VERSION_APP = '2.35.0';
var MINUTOS_SESION = 12 * 60;      // una sesión con PIN dura hasta 12 horas
var INTENTOS_MAX = 5;               // después de 5 intentos fallidos, espera 5 minutos

/** Funciones que la app puede pedir. */
var API = {
  obtenerDatos: function () { return datosRapidos_(); },   // v2.23.0 (#78 B)
  guardarMovimiento: function (m) { return guardarMovimiento_(m); },
  eliminarMovimiento: function (f, c) { return eliminarMovimiento_(f, c); },
  pasarATasaCero: function (f, c, n, d) { return pasarATasaCero_(f, c, n, d); },
  guardarAbonoTC: function (a) { return guardarAbonoTC_(a); },
  guardarRepartoTC: function (r) { return guardarRepartoTC_(r); },
  guardarSobresMov: function (l) { return guardarSobresMov_(l); },
  eliminarGrupoSobres: function (g) { return eliminarGrupoSobres_(g); },
  guardarReglaSobre: function (p, s) { return guardarReglaSobre_(p, s); },
  guardarReparto: function (l, a) { return guardarReparto_(l, a); },
  guardarSobresDesde: function (f) { return guardarSobresDesde_(f); },
  guardarSobresEspeciales: function (e) { return guardarSobresEspeciales_(e); },
  guardarFondo: function (f) { return guardarFondo_(f); },
  actualizarSaldoFondo: function (f, s, i) { return actualizarSaldoFondo_(f, s, i); },
  marcarMovimiento: function (f, c, v, k) { return marcarMovimiento_(f, c, v, k); },
  actualizarSaldoCuenta: function (f, c, u, d) { return actualizarSaldoCuenta_(f, c, u, d); },
  guardarViaje: function (v) { return guardarViaje_(v); },
  eliminarViaje: function (f) { return eliminarViaje_(f); },
  eliminarAbonoTC: function (f, c) { return eliminarAbonoTC_(f, c); },
  // v2.13.0 (#58): todo desde la app
  guardarCategorias: function (l) { return guardarCategorias_(l); },
  renombrarCategoria: function (v, n, mover) { return renombrarCategoria_(v, n, mover); },
  guardarRegla: function (p, c, s) { return conBloqueo_(function () { guardarRegla_(p, c, s); return true; }); },
  editarRegla: function (f, r, ctl) { return editarRegla_(f, r, ctl); },
  eliminarRegla: function (f, ctl) { return eliminarRegla_(f, ctl); },
  editarTasaCero: function (f, d, antes) { return editarTasaCero_(f, d, antes); },
  quitarTasaCero: function (f, antes) { return quitarTasaCero_(f, antes); },
  guardarCuenta: function (c) { return guardarCuenta_(c); },
  guardarSobre: function (s) { var f = guardarSobre_(s); if (s && s.renombrar) renombrarSobre_(s.renombrar.de, s.renombrar.a); return f; },   // v2.25.0 (#83)
  renombrarSobre: function (v, n) { return renombrarSobre_(v, n); },
  registrarPagoPrestamo: function (p) { return registrarPago_(p); },
  registrarTBP: function (f, t) { return registrarTBP_(f, t); },
  traerTBP: function (f) { return traerTBP_(f); },   // v2.24.0 (#81)
  releerCorreos: function (b, d) { return releerCorreos_(b, d); },   // v2.24.0 (#82)
  quitarTCSugerida: function (a) { return quitarTCSugerida_(a); },
  nuevaTasaCero: function (m, n, d) { return nuevaTasaCero_(m, n, d); },
  revisarCorreosAhora: function () { return revisarCorreosAhora_(); },
  // v2.14.0 (#58d–g, #59): más cosas desde la app
  guardarBanco: function (b) { return guardarBanco_(b); },
  quitarBanco: function (f, ctl) { return quitarBanco_(f, ctl); },
  guardarRecurrente: function (r) { return guardarRecurrente_(r); },
  eliminarRecurrente: function (f, ctl) { return eliminarRecurrente_(f, ctl); },
  archivarSobre: function (f, si) { return archivarSobre_(f, si); },
  eliminarSobre: function (f, n) { return eliminarSobre_(f, n); },   // v2.33.0 (#99)
  archivarFondo: function (f, si) { return archivarFondo_(f, si); },
  guardarTipoCambio: function (n) { return guardarTipoCambio_(n); },
  obtenerAjustes: function () { return obtenerAjustes_(); },
  guardarPIN: function (nuevo, actual) { return guardarPIN_(nuevo, actual); },
  quitarPIN: function (actual) { return quitarPIN_(actual); },
  quitarHuella: function (id) { return quitarHuella_(id); },
  guardarRecordatorios: function (activo) { return guardarRecordatorios_(activo); },
  fijarMinutosCorreos: function (n) { return fijarMinutosCorreos_(n); },   // v2.20.0 (#76)
  guardarServicios: function (cfg) { return guardarServicios_(cfg); },   // v2.21.0 (#73)
  registrarDispositivo: function (d) { return registrarDispositivo_(d); },   // v2.22.0 (#78 A)
  quitarDispositivo: function (id) { return quitarDispositivo_(id); },
  sonidoDispositivo: function (id, on) { return sonidoDispositivo_(id, on); },
  probarPush: function (id) { return probarPush_(id); },
  probarRecordatorio: function () { return enviarRecordatorios_(true); },
  // v2.5
  guardarPreferencias: function (p) { return guardarPreferencias_(p); },
  marcarRevision: function (p) { return marcarRevision_(p); },   // v2.31.0 (#95)
  activarAvisosTelefono: function () { return activarAvisosTelefono_(); },
  resumenAvisos: function () { return resumenAvisos_(); },
  probarResumenCorreo: function () { return enviarResumenCorreo_(true); },
  estadoActualizacion: function () { return estadoActualizacion_(); },
  fijarUrlActualizacion: function (u) { return fijarUrlActualizacion_(u); },
  revisarActualizacion: function () { return revisarActualizacion_(); },
  actualizarServidor: function () { return actualizarServidor_(); },
  volverVersionAnterior: function () { return volverVersionAnterior_(); },
  listas: function () { return listasResumen_(); },
  crearLista: function (n, i, it, opc) { return crearLista_(n, i, it, opc); },
  obtenerLista: function (id, v) { return obtenerLista_(id, v); },
  cambiarLista: function (id, op, quien) { return cambiarLista_(id, op, quien, false); },
  eliminarLista: function (id) { return eliminarLista_(id); },
  linkLista: function (id, nuevo) { return linkLista_(id, nuevo); },
  casaEstado: function (cuenta) { return casaEstado_(cuenta); },
  casaLink: function (cuenta, opc) { return casaLink_(cuenta, opc); },
  casaPermisos: function (cuenta, p) { return casaPermisos_(cuenta, p); },
  casaApagar: function (cuenta) { return casaApagar_(cuenta); },
  quitarLinkLista: function (id) { return quitarLinkLista_(id); },
  subirFotoLista: function (id, datos) { return guardarFoto_(id, datos); },
  fotoLista: function (id) { return leerFoto_(id); }
};

/**
 * Única puerta de entrada desde la app (GitHub Pages).
 * La app manda { clave, sesion, accion, args } como texto JSON.
 */
function doPost(e) {
  var r;
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    // v2.5: quien abre el link de una lista solo puede tocar esa lista; el aviso del teléfono solo pide el resumen
    // v2.18: la app de la casa solo ve y anota el presupuesto por corte de su tarjeta
    if (d.casa) return ContentService.createTextOutput(JSON.stringify((function () { try { return { ok: true, resultado: apiCasa_(d.casa, d.accion, d.args) }; } catch (e4) { return { ok: false, error: String(e4 && e4.message ? e4.message : e4) }; } })())).setMimeType(ContentService.MimeType.JSON);
    if (d.lista) return ContentService.createTextOutput(JSON.stringify((function () { try { return { ok: true, resultado: apiListaLink_(d.lista, d.accion, d.args) }; } catch (e3) { return { ok: false, error: String(e3 && e3.message ? e3.message : e3) }; } })())).setMimeType(ContentService.MimeType.JSON);
    if (d.avisos) {
      if (!llaveAvisosValida_(d.avisos)) throw new Error('LLAVE_AVISOS');
      return ContentService.createTextOutput(JSON.stringify({ ok: true, resultado: resumenAvisos_() })).setMimeType(ContentService.MimeType.JSON);
    }
    if (!claveValida_(d.clave)) throw new Error('CLAVE_INVALIDA');
    if (d.accion === 'ping') r = { ok: true, resultado: 'Conectado a ' + libro_().getName() };
    else if (d.accion === 'estadoAcceso') r = { ok: true, resultado: estadoAcceso() };
    else if (d.accion === 'abrirApp') r = { ok: true, resultado: abrirApp_(d.sesion, (d.args || [])[0], (d.args || [])[1]) };            // v2.14 (#61)
    else if (d.accion === 'revisarAlAbrir') r = { ok: true, resultado: revisarAlAbrir_(!!(d.args || [])[0]) };
    else if (d.accion === 'verificarPIN') r = { ok: true, resultado: verificarPIN((d.args || [])[0]) };
    else if (d.accion === 'activarHuella') r = { ok: true, resultado: activarHuella_((d.args || [])[0], (d.args || [])[1]) };
    else if (d.accion === 'entrarConHuella') r = { ok: true, resultado: entrarConHuella_((d.args || [])[0], (d.args || [])[1]) };
    else {
      // v2.3.1: lo que manda la cola del teléfono trae un id; si llega repetido (se cortó la respuesta), no se vuelve a hacer
      var cacheId = d.id ? CacheService.getScriptCache() : null, previo = cacheId ? cacheId.get('idem_' + d.id) : null;
      if (previo) r = JSON.parse(previo);
      else {
        try { r = { ok: true, resultado: api(d.sesion, d.accion, d.args) }; }
        catch (e1) { r = { ok: false, error: String(e1 && e1.message ? e1.message : e1) }; }
        if (cacheId && !/PIN_REQUERIDO|CLAVE_INVALIDA|candado|\block\b|bloqueo|ocupado|timed? ?out|tiempo de espera/i.test(r.error || '')) { try { cacheId.put('idem_' + d.id, JSON.stringify(r), 21600); } catch (e2) { /* muy grande: no se guarda */ } }
      }
    }
  } catch (err) {
    r = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

/** Compara la clave de la app. Tras 10 intentos fallidos, se bloquea 10 minutos. */
function claveValida_(clave) {
  var cache = CacheService.getScriptCache();
  var fallos = Number(cache.get('clave_fallos') || 0);
  if (fallos >= 10) throw new Error('Demasiados intentos con una clave incorrecta. Esperá 10 minutos.');
  var buena = props_().getProperty('CLAVE_APP');
  if (buena && clave === buena) return true;
  cache.put('clave_fallos', String(fallos + 1), 600);
  return false;
}

function api(sesion, nombre, args) {
  if (!API[nombre]) throw new Error('Acción desconocida: ' + nombre);
  if (!sesionValida_(sesion)) throw new Error('PIN_REQUERIDO');
  var res = API[nombre].apply(null, args || []);
  if (!LECTURAS_[nombre]) marcarCambio_();   // v2.14: algo cambió → la próxima apertura trae los datos completos
  return res;
}

/** ¿Hay PIN? (no devuelve datos) */
function estadoAcceso() {
  var p = props_();
  return { pinActivo: !!p.getProperty('PIN_HASH'), pinLargo: Number(p.getProperty('PIN_LARGO')) || null };
}

function props_() { return PropertiesService.getScriptProperties(); }

function hash_(pin, sal) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + ':' + pin, Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}

function pinCorrecto_(pin) {
  var h = props_().getProperty('PIN_HASH');
  if (!h) return true;
  return hash_(String(pin || ''), props_().getProperty('PIN_SAL')) === h;
}

function sesionValida_(token) {
  if (!props_().getProperty('PIN_HASH')) return true;
  return !!token && CacheService.getScriptCache().get('ses_' + token) === '1';
}

/** Verifica el PIN y devuelve una sesión. Bloquea 5 minutos tras varios intentos fallidos. */
function verificarPIN(pin) {
  var cache = CacheService.getScriptCache();
  var fallos = Number(cache.get('pin_fallos') || 0);
  if (fallos >= INTENTOS_MAX) throw new Error('Demasiados intentos. Esperá 5 minutos.');
  if (!pinCorrecto_(pin)) {
    cache.put('pin_fallos', String(fallos + 1), 300);
    throw new Error('PIN incorrecto' + (fallos + 1 >= INTENTOS_MAX ? '. Esperá 5 minutos.' : ''));
  }
  cache.remove('pin_fallos');
  if (props_().getProperty('PIN_HASH') && !props_().getProperty('PIN_LARGO')) props_().setProperty('PIN_LARGO', String(String(pin).length));
  return nuevaSesion_();
}

function nuevaSesion_() {
  var token = Utilities.getUuid();
  CacheService.getScriptCache().put('ses_' + token, '1', MINUTOS_SESION * 60);
  return token;
}

// ---------------------------------------------------------------------
// HUELLA: el teléfono verifica la huella; aquí solo se guarda una llave
// por teléfono (guardada como hash). Cambiar o quitar el PIN las borra todas.
// ---------------------------------------------------------------------
function huellas_() { try { return JSON.parse(props_().getProperty('HUELLAS') || '[]'); } catch (e) { return []; } }
function guardarHuellas_(l) { if (l.length) props_().setProperty('HUELLAS', JSON.stringify(l)); else props_().deleteProperty('HUELLAS'); }

/** Con el PIN correcto, registra este teléfono. Devuelve { id, llave, sesion }. */
function activarHuella_(pin, nombre) {
  if (!props_().getProperty('PIN_HASH')) throw new Error('Primero creá un PIN.');
  var sesion = verificarPIN(pin);
  var id = Utilities.getUuid().slice(0, 8), llave = Utilities.getUuid() + Utilities.getUuid(), sal = Utilities.getUuid();
  var l = huellas_().filter(function (x) { return x.id !== id; });
  l.push({ id: id, sal: sal, h: hash_(llave, sal), n: String(nombre || 'Teléfono').slice(0, 40), c: new Date().toISOString() });
  guardarHuellas_(l.slice(-5));   // máximo 5 teléfonos
  return { id: id, llave: llave, sesion: sesion };
}

/** El teléfono ya verificó la huella: con su llave recibe una sesión. */
function entrarConHuella_(id, llave) {
  var cache = CacheService.getScriptCache();
  var fallos = Number(cache.get('pin_fallos') || 0);
  if (fallos >= INTENTOS_MAX) throw new Error('Demasiados intentos. Esperá 5 minutos.');
  var x = huellas_().filter(function (h) { return h.id === id; })[0];
  if (!x || hash_(String(llave || ''), x.sal) !== x.h) {
    cache.put('pin_fallos', String(fallos + 1), 300);
    throw new Error('HUELLA_INVALIDA');
  }
  return nuevaSesion_();
}

function quitarHuella_(id) { guardarHuellas_(huellas_().filter(function (h) { return h.id !== id; })); return true; }

function guardarPIN_(nuevo, actual) {
  nuevo = String(nuevo || '');
  if (!/^\d{4,6}$/.test(nuevo)) throw new Error('El PIN debe tener de 4 a 6 números.');
  if (!pinCorrecto_(actual)) throw new Error('El PIN actual no es correcto.');
  var sal = Utilities.getUuid();
  props_().setProperties({ PIN_SAL: sal, PIN_HASH: hash_(nuevo, sal), PIN_LARGO: String(nuevo.length) });
  props_().deleteProperty('HUELLAS');   // las huellas se activan otra vez con el PIN nuevo
  return verificarPIN(nuevo);   // devuelve una sesión nueva para seguir usando la app
}

function quitarPIN_(actual) {
  if (!pinCorrecto_(actual)) throw new Error('El PIN no es correcto.');
  ['PIN_HASH', 'PIN_SAL', 'PIN_LARGO', 'HUELLAS'].forEach(function (k) { props_().deleteProperty(k); });
  return true;
}

/**
 * ¿Olvidaste el PIN? Abrí Apps Script y ejecutá esta función: borra el PIN.
 * (Solo vos podés hacerlo, porque solo vos tenés acceso al proyecto.)
 */
function borrarPINOlvidado() {
  ['PIN_HASH', 'PIN_SAL', 'PIN_LARGO', 'HUELLAS'].forEach(function (k) { props_().deleteProperty(k); });
  console.log('✅ PIN borrado. Ya podés entrar a la app sin PIN y crear uno nuevo.');
}

function obtenerAjustes_() {
  var p = props_();
  var libro = libro_();
  return {
    pinActivo: !!p.getProperty('PIN_HASH'),
    pinLargo: Number(p.getProperty('PIN_LARGO')) || null,
    huellas: huellas_().map(function (h) { return { id: h.id, nombre: h.n, creado: h.c }; }),
    recordatorios: p.getProperty('RECORDATORIOS') === 'si',
    correo: Session.getEffectiveUser().getEmail(),
    ultimaRevision: p.getProperty('ULTIMA_REVISION'),
    minutosCorreos: minutosCorreos_(),   // v2.20.0 (#76)
    servicios: servicios_(),   // v2.21.0 (#73)
    dispositivos: dispositivosPublico_(),   // v2.22.0 (#78 A)
    urlHoja: libro.getUrl(),
    nombreHoja: libro.getName(),
    bancos: bancosActivos_().map(function (b) { return b.nombre; }),
    bancosCfg: (function () { try { return bancosConfig_(); } catch (e) { return null; } })(),   // v2.14 (#58d)
    version: VERSION_APP,
    prefs: prefs_(),
    ver: ajVer_(),   // v2.31.0 (#95): si cambia, los otros aparatos traen los ajustes
    revision: revision_(),
    ajenasSaltadas: ajenasSaltadas_(),
    actualizacion: estadoActualizacion_()
  };
}

function guardarRecordatorios_(activo) {
  props_().setProperty('RECORDATORIOS', activo ? 'si' : 'no');
  return true;
}

// ---------------------------------------------------------------------
// RECORDATORIOS POR CORREO (corren una vez al día con procesarDiario)
// ---------------------------------------------------------------------

/** Lo que corre solo cada mañana. */
function procesarDiario() {
  procesarRecurrentes();
  // v2.34.0 (#100): el correo viejo de recordatorios ya no se manda; todo va en el resumen de la mañana (Ajustes → Avisos)
  try { tareasDespuesDeLeer_(); } catch (e) { console.log(e); }
  marcarCambio_();   // v2.14: la app trae todo de nuevo la próxima vez que abra
}

function diasHasta_(fecha) {
  var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  var f = new Date(fecha); f.setHours(0, 0, 0, 0);
  return Math.round((f - hoy) / 86400000);
}

function proximoDia_(dia) {
  var h = new Date(); h.setHours(0, 0, 0, 0);
  var y = h.getFullYear(), m = h.getMonth();
  var ultimo = function (yy, mm) { return new Date(yy, mm + 1, 0).getDate(); };
  if (h.getDate() > Math.min(dia, ultimo(y, m))) { m++; if (m > 11) { m = 0; y++; } }
  return new Date(y, m, Math.min(dia, ultimo(y, m)));
}

/**
 * Arma el correo de recordatorios. Solo lo envía si hay algo que avisar
 * (o siempre, si `prueba` es true).
 */
function enviarRecordatorios_(prueba) {
  var avisos = avisosRecordatorio_();
  if (!avisos.length && !prueba) return 'Nada que avisar hoy.';
  var cuerpo = (avisos.length ? avisos.join('\n') : 'Todo al día. Así se ven los recordatorios cuando hay algo que avisar.') +
    '\n\n— Finanzas';
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), (prueba ? '[Prueba] ' : '') + 'Finanzas: recordatorios', cuerpo);
  return prueba ? 'Te envié un correo de prueba.' : 'Recordatorios enviados.';
}

function avisosRecordatorio_() {
  var avisos = [];

  leerTabla_('Cuentas', 'Nombre (único)').filas.forEach(function (c) {
    var dia = num_(c['Día de pago']);
    if (texto_(c['Tipo']) !== 'Tarjeta de crédito' || texto_(c['Activa']) === 'No' || !dia) return;
    var d = diasHasta_(proximoDia_(dia));
    if (d === 3 || d === 1 || d === 0) {
      avisos.push('💳 Pago de ' + texto_(c['Nombre (único)']) + (d === 0 ? ' es HOY' : ' en ' + d + ' día' + (d === 1 ? '' : 's')) + '.');
    }
  });

  var p = hoja_('Préstamo casa');
  var venc = p.getRange('G9').getValue();
  var estimado = num_(p.getRange('K8').getValue());
  if (venc instanceof Date) {
    var dv = diasHasta_(venc);
    if (dv >= 0 && dv <= 5) {
      avisos.push('🏠 La cuota del préstamo vence el ' + Utilities.formatDate(venc, 'America/Costa_Rica', 'dd/MM') +
        ' (en ' + dv + ' día' + (dv === 1 ? '' : 's') + '). Estimado: ₡' + Math.round(estimado || 0).toLocaleString('es-CR') + '.');
    }
  }

  var hoy = new Date();
  if (hoy.getDate() >= 7 && hoy.getDate() <= 9) {
    try { tbpAutomatica_(); } catch (e) { console.log('TBP: ' + e); }   // v2.24.0 (#81)
    var tasas = leerTabla_('Tasas BCCR', 'Fecha de la TBP (día 7)').filas;
    var tiene = tasas.some(function (r) {
      var f = r['Fecha de la TBP (día 7)'];
      return f instanceof Date && f.getMonth() === hoy.getMonth() && f.getFullYear() === hoy.getFullYear() && num_(r['TBP']) !== null;
    });
    if (!tiene) avisos.push('📈 Falta anotar la TBP del 7 de este mes (en la app: Préstamo → Anotar TBP).');
  }

  var desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  var sinCategoria = leerTabla_('Movimientos', 'Fecha').filas.filter(function (r) {
    return r['Fecha'] instanceof Date && r['Fecha'] >= desde && texto_(r['Tipo']) === 'Gasto' && !texto_(r['Categoría']);
  }).length;
  if (sinCategoria >= 3) avisos.push('🔎 Tenés ' + sinCategoria + ' gastos de este mes sin categoría.');
  return avisos;
}


// =====================================================================
// Extras
// =====================================================================
/**
 * Extras.js (v2.5) — preferencias, avisos (resumen por correo y llave del teléfono),
 * actualización automática del servidor y listas "Super y Otros" (compartibles por link).
 */

// ---------------------------------------------------------------------
// PREFERENCIAS (salario, avisos…) guardadas en Propiedades del script
// ---------------------------------------------------------------------
function prefs_() { try { return JSON.parse(props_().getProperty('PREFS') || '{}'); } catch (e) { return {}; } }

// v2.21.0 (#73): recordatorios de servicios. Van en su propia propiedad (SERVICIOS) para no agrandar PREFS.
function servicios_() { try { return JSON.parse(props_().getProperty('SERVICIOS') || 'null'); } catch (e) { return null; } }
function guardarServicios_(cfg) {
  if (!cfg || !Array.isArray(cfg.lista)) throw new Error('Faltan los servicios.');
  var c = Calc.serviciosMarcar(cfg, '', '', null, new Date());   // limpia pagos viejos
  props_().setProperty('SERVICIOS', JSON.stringify(c));
  marcarCambio_(); marcarAjustes_();
  return c;
}

function guardarPreferencias_(parcial) {
  var p = conBloqueo_(function () {   // v2.31.0: con candado (dos aparatos a la vez no se pisan)
    var x = prefs_();
    Object.keys(parcial || {}).forEach(function (k) { x[k] = parcial[k]; });
    props_().setProperty('PREFS', JSON.stringify(x));
    return x;
  });
  if (parcial && parcial.avisos) configurarAvisoCorreo_(p.avisos);
  if (parcial && (parcial.flotante || parcial.cortes)) marcarCambio_();   // v2.19: la app de la casa ve el cambio de corte al instante
  marcarAjustes_();   // v2.31.0 (#95): los otros aparatos traen las preferencias nuevas
  return p;
}

// ---------------------------------------------------------------------
// v2.31.0 (#95) · LO REVISADO, IGUAL EN TODOS LOS APARATOS
// Lo que se resolvió en «Para revisar» (visto, «son dos compras distintas», «no es el pago de…», IVA o cuota
// borrados para que no se vuelvan a crear…) se guarda aquí y no solo en el teléfono.
// Formato: { ver, g: { grupo: { clave: día } } }. «día» = días desde 1970 en que se marcó (para limpiar lo viejo).
// Va en trozos de propiedades REVISION_0..n (cada propiedad aguanta ~9 KB).
// ---------------------------------------------------------------------
var REV_TROZO_ = 8000, REV_GRUPOS_ = { v: 75, rep: 75, inact: 75, md: 75, vjdup: 200, vjsug: 400, plan: 75, iva: 130, tc: 160, met: 75 };
function ajVer_() { return props_().getProperty('AJ_VER') || '0'; }
function marcarAjustes_() { try { var p = props_(); p.setProperty('AJ_VER', String(Math.max(Date.now(), Number(p.getProperty('AJ_VER') || 0) + 1))); } catch (e) { console.log('AJ_VER: ' + e); } }
function revision_() {
  var p = props_(), n = Number(p.getProperty('REVISION_N') || 0), s = '';
  for (var i = 0; i < n; i++) s += p.getProperty('REVISION_' + i) || '';
  var r = null; try { r = s ? JSON.parse(s) : null; } catch (e) { r = null; }
  if (!r || typeof r !== 'object') r = { ver: 0, g: {} };
  if (!r.g) r.g = {};
  return r;
}
function guardarRevision_(r) {
  var p = props_(), s = JSON.stringify(r), n = Math.max(1, Math.ceil(s.length / REV_TROZO_)), viejo = Number(p.getProperty('REVISION_N') || 0), o = {};
  for (var i = 0; i < n; i++) o['REVISION_' + i] = s.substr(i * REV_TROZO_, REV_TROZO_);
  o.REVISION_N = String(n);
  p.setProperties(o);
  for (var j = n; j < viejo; j++) p.deleteProperty('REVISION_' + j);
}
/** Suma lo que manda un aparato ({ grupo: [claves] } o { grupo: { clave: 1 } }) y devuelve todo. Nunca quita nada (salvo lo muy viejo). */
function marcarRevision_(parcial) {
  var r = conBloqueo_(function () {
    var x = revision_(), dia = Math.floor(Date.now() / 86400000), cambio = false;
    Object.keys(parcial || {}).forEach(function (g) {
      if (!REV_GRUPOS_[g]) return;
      var l = parcial[g], claves = Array.isArray(l) ? l : Object.keys(l || {});
      var dest = x.g[g] = x.g[g] || {};
      claves.forEach(function (k) { k = String(k || '').slice(0, 60); if (k && dest[k] === undefined) { dest[k] = dia; cambio = true; } });
    });
    Object.keys(x.g).forEach(function (g) {   // limpia lo marcado hace mucho (ya no sale en Para revisar)
      var lim = dia - (REV_GRUPOS_[g] || 75), o = x.g[g];
      Object.keys(o).forEach(function (k) { if (o[k] < lim) { delete o[k]; cambio = true; } });
    });
    if (cambio) { x.ver = Date.now(); guardarRevision_(x); }
    return x;
  });
  marcarAjustes_();
  return { revision: r, ver: ajVer_() };
}

// ---------------------------------------------------------------------
// AVISOS
// ---------------------------------------------------------------------
/** Lo que hay que avisar hoy (solo conteos y nombres; lo usa el teléfono y el correo). */
function resumenAvisos_() {
  var d = JSON.parse(obtenerDatos_()), hoy = new Date(), mes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  var r = { porAsignar: 0, porRevisar: 0, pagos: [], negativos: [], salarioHoy: false, consultas: 0 };
  try { r.porRevisar = Calc.resumenMes(d, mes).porRevisar || 0; } catch (e) { /* sin datos */ }
  if (d.sobresDesde) {
    try {
      var sb = Calc.saldosSobres(d, mes, hoy);
      r.porAsignar = sb.pendientes.length;
      r.negativos = sb.lista.filter(function (s) { return s.saldo < -0.005; }).map(function (s) { return s.nombre; });
    } catch (e2) { /* sin sobres */ }
  }
  // v2.9.0: pagos de los próximos 7 días con monto; "avisar" solo los días elegidos (3, 1 y el día) y si no se ha pagado
  var pf = prefs_(), diasAv = (pf.avisos && pf.avisos.diasPago) || [3, 1, 0];
  try {
    var hoy0p = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    r.semana = Calc.pagosProximos(d, hoy0p, diasAv, 7);
    r.pagos = r.semana.filter(function (p) { return p.avisar; });
  } catch (e4) {
    (d.cuentas || []).forEach(function (c) {
      if (!c.activa || c.tipo !== 'Tarjeta de crédito' || !c.diaPago) return;
      var dias = diasHasta_(proximoDia_(c.diaPago));
      if (diasAv.indexOf(dias) >= 0) r.pagos.push({ nombre: c.nombre, dias: dias, avisar: true });
    });
  }
  // v2.10.0: viaje en curso → resumen diario (ayer gastaste, quedan, por día, categorías pasadas)
  try {
    var hoyV = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 12);
    r.viajes = (d.viajes || []).filter(function (v) { return v.activo && v.desde && v.hasta; }).map(function (v) {
      var x = Calc.viaje(d, v, hoyV);
      if (x.estado !== 'En curso') return null;
      var pasadas = x.presupuesto ? Object.keys(x.presupuesto).filter(function (c) { return x.presupuesto[c].gastado > x.presupuesto[c].limite + 0.004; }).map(function (c) { return { cat: c, exceso: Math.round((x.presupuesto[c].gastado - x.presupuesto[c].limite) * 100) / 100 }; }) : [];
      return { nombre: v.nombre, dia: x.diaActual, dias: x.diasTotal, ayer: Math.round(x.ayer * 100) / 100, porCatAyer: x.porCatAyer, quedan: Math.round(x.disponible * 100) / 100,
        porDia: Math.round(x.porDia * 100) / 100, restantes: x.diasRestantes, moneda: x.moneda, pasadas: pasadas };
    }).filter(Boolean);
  } catch (e5) { r.viajes = []; r.errViajes = String(e5); }
  // v2.12.0 (#53): presupuesto → categorías al 80% o pasadas
  try {
    var dP = Object.assign({}, d, { presupuesto: pf.presupuesto || {}, familia: pf.familia || {} });
    var pr = Calc.presupuesto(dP, new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 12), { salario: pf.salario });
    r.presupuesto = pr.cats.filter(function (c) { return c.pct >= 0.8; }).map(function (c) {
      return { cat: c.cat, nivel: c.pct > 1.0001 ? 100 : 80, pct: Math.round(c.pct * 100), gastado: Math.round(c.gastado), limite: Math.round(c.limite), quedan: Math.round(c.quedan), faltan: pr.periodo.faltan, periodo: pr.periodo.ini.getFullYear() + '-' + (pr.periodo.ini.getMonth() + 1) + '-' + pr.periodo.ini.getDate() };
    });
  } catch (e6) { r.presupuesto = []; r.errPresupuesto = String(e6); }
  var sal = pf.salario || null;
  if (sal && sal.activo) {
    var hoy0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    r.salarioHoy = Calc.fechasSalario(sal, hoy0, hoy0).length > 0;
  }
  try { listasDatos_().forEach(function (l) { (l.datos.items || []).forEach(function (it) { if (it.consulta && !it.consulta.resp) r.consultas++; }); }); } catch (e3) { /* sin listas */ }
  // v2.21.0 (#73): servicios por pagar (todos los pendientes; `avisar` = toca notificación hoy)
  try {
    r.servicios = Calc.serviciosEstado(servicios_(), hoy).pendientes.map(function (s) {
      return { id: s.id, nombre: s.nombre, ico: s.ico, dias: s.dias, vence: s.vence ? s.vence.toISOString() : null, avisar: s.avisar };
    });
  } catch (e7) { r.servicios = []; r.errServicios = String(e7); }
  return r;
}

/** El teléfono guarda una llave que solo sirve para pedir resumenAvisos (funciona aunque haya PIN). */
function activarAvisosTelefono_() {
  var llave = Utilities.getUuid() + Utilities.getUuid(), sal = Utilities.getUuid();
  var l = llavesAvisos_(); l.push({ s: sal, h: hash_(llave, sal), c: new Date().toISOString() });
  props_().setProperty('AVISOS_LLAVES', JSON.stringify(l.slice(-5)));
  return llave;
}
function llavesAvisos_() { try { return JSON.parse(props_().getProperty('AVISOS_LLAVES') || '[]'); } catch (e) { return []; } }
function llaveAvisosValida_(llave) { return !!llave && llavesAvisos_().some(function (x) { return hash_(String(llave), x.s) === x.h; }); }

/** Instala (o quita) el activador cada hora que manda el resumen a la hora elegida. */
function configurarAvisoCorreo_(av) {
  var activo = !!(av && av.correo && av.correo.activo);
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'avisoCorreoHora') ScriptApp.deleteTrigger(t); });
  if (activo) { ScriptApp.newTrigger('avisoCorreoHora').timeBased().everyHours(1).create(); props_().setProperty('RECORDATORIOS', 'no'); }
}

/** Corre cada hora: si es la hora elegida y hoy no se mandó, manda el resumen. */
function avisoCorreoHora() {
  var av = prefs_().avisos || {}, c = av.correo || {};
  if (!c.activo) return;
  var tz = 'America/Costa_Rica', ahora = new Date();
  var horaCR = Number(Utilities.formatDate(ahora, tz, 'H')), hoyTxt = Utilities.formatDate(ahora, tz, 'yyyy-MM-dd');
  if (horaCR !== Number(c.hora === undefined ? 20 : c.hora) || props_().getProperty('AVISO_ENVIADO') === hoyTxt) return;
  props_().setProperty('AVISO_ENVIADO', hoyTxt);
  enviarResumenCorreo_(false);
}

var DIAS_C_ = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
function dinCorreo_(n, mon) {
  var v = Math.abs(Number(n) || 0), ent = Math.floor(v), dec = Math.round((v - ent) * 100);
  if (dec === 100) { ent++; dec = 0; }
  return (mon === 'USD' ? '$' : '₡') + String(ent).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec || mon === 'USD' ? ',' + ('0' + dec).slice(-2) : '');
}
function enviarResumenCorreo_(prueba) {
  var av = prefs_().avisos || {}, tipos = av.tipos || {}, c = av.correo || {};
  var r = resumenAvisos_(), lineas = [];
  var si = function (k) { return tipos[k] !== false; };
  if (si('asignar') && r.porAsignar) lineas.push('✉ ' + r.porAsignar + ' movimiento' + (r.porAsignar === 1 ? '' : 's') + ' por asignar a sobres');
  if (si('revisar') && r.porRevisar) lineas.push('⚠ ' + r.porRevisar + ' por revisar (sin categoría)');
  if (si('salario') && r.salarioHoy) lineas.push('💰 Hoy es día de salario: confirmalo en la app y repartilo');
  var semana = si('tarjeta') ? (r.semana || r.pagos) : [];
  if (si('negativo') && r.negativos.length) lineas.push('🔴 Sobre en negativo: ' + r.negativos.join(', '));
  if (si('viaje')) (r.viajes || []).forEach(function (v) {
    var cats = Object.keys(v.porCatAyer || {}).map(function (c) { return c + ' ' + dinCorreo_(v.porCatAyer[c], v.moneda); }).join(' · ');
    lineas.push('✈ ' + v.nombre + ' · día ' + v.dia + ' de ' + v.dias + ': ayer ' + dinCorreo_(v.ayer, v.moneda) + (cats ? ' (' + cats + ')' : '') + '. Quedan ' + dinCorreo_(v.quedan, v.moneda) + (v.restantes ? ' · ' + dinCorreo_(v.porDia, v.moneda) + ' por día' : '') +
      (v.pasadas.length ? '. Se pasó: ' + v.pasadas.map(function (p) { return p.cat + ' ' + dinCorreo_(p.exceso, v.moneda); }).join(', ') : ''));
  });
  if (si('presupuesto')) (r.presupuesto || []).forEach(function (b) {
    lineas.push('📊 Presupuesto · ' + b.cat + (b.nivel === 100 ? ': te pasaste por ' + dinCorreo_(-b.quedan, 'CRC') : ' al ' + b.pct + '%: quedan ' + dinCorreo_(b.quedan, 'CRC') + ' para ' + b.faltan + ' día' + (b.faltan === 1 ? '' : 's')) + ' (' + dinCorreo_(b.gastado, 'CRC') + ' de ' + dinCorreo_(b.limite, 'CRC') + ')');
  });
  // v2.21.0 (#73): servicios por pagar
  if (si('servicios')) (r.servicios || []).forEach(function (s) {
    var cuando = s.dias === null ? 'ya se puede pagar' : s.dias < 0 ? 'venció hace ' + (-s.dias) + ' día' + (s.dias === -1 ? '' : 's') : s.dias === 0 ? 'vence HOY' : s.dias === 1 ? 'vence mañana' : 'vence en ' + s.dias + ' días';
    lineas.push('🧾 ' + s.nombre + ' · ' + cuando);
  });
  if (si('super') && r.consultas) lineas.push('🛒 ' + r.consultas + ' pregunta' + (r.consultas === 1 ? '' : 's') + ' “¿este sirve?” sin responder');
  try { var viejos = avisosRecordatorio_(); lineas = lineas.concat(viejos.filter(function (x) { return !/^💳/.test(x); })); } catch (e) { /* sin préstamo */ }
  var porPagar = semana.filter(function (p) { return p.debe !== false && !p.pagado; });
  if (!lineas.length && !porPagar.length && !prueba && !c.siempre) return 'Nada que avisar.';
  // v2.9.0: tabla de pagos de los próximos 7 días con su monto
  var tPagos = semana.map(function (p) {
    var f = p.fecha ? new Date(p.fecha) : null, cuando = p.dias === 0 ? 'HOY' : p.dias === 1 ? 'mañana' : f ? DIAS_C_[f.getDay()] + ' ' + f.getDate() : 'en ' + p.dias + ' días';
    var monto = p.CRC === undefined ? '' : !p.debe ? (p.CRC < -0.004 ? 'a favor ' + dinCorreo_(p.CRC, 'CRC') : p.USD < -0.004 ? 'a favor ' + dinCorreo_(p.USD, 'USD') : p.pagado ? 'ya pagado ✓' : 'nada por pagar')
      : [p.CRC > 0.004 ? dinCorreo_(p.CRC, 'CRC') : '', p.USD > 0.004 ? dinCorreo_(p.USD, 'USD') : ''].filter(String).join(' + ');
    return { nombre: p.nombre, cuando: cuando, monto: monto, urg: p.dias <= 1 && p.debe !== false && !p.pagado };
  });
  var titulo = porPagar.length ? 'Pagos de esta semana · ' + porPagar.length + ' tarjeta' + (porPagar.length === 1 ? '' : 's') : 'Finanzas · resumen del día';
  var texto = (tPagos.length ? 'Pagos de los próximos 7 días:\n' + tPagos.map(function (x) { return '• ' + x.nombre + ' · ' + x.cuando + ' · ' + x.monto; }).join('\n') + '\n\n' : '') +
    (lineas.length ? lineas.join('\n') : (tPagos.length ? '' : 'Todo al día ✓')) + '\n\nAbrí la app para verlo: ' + (av.urlApp || '') + '\n— Finanzas';
  var e = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;max-width:520px">' +
    (tPagos.length ? '<div style="font-weight:bold;font-size:16px;margin:0 0 8px">' + e(porPagar.length ? titulo : 'Pagos de los próximos 7 días') + '</div><table style="width:100%;border-collapse:collapse;font-size:14px">' + tPagos.map(function (x) {
      return '<tr><td style="padding:6px 0;border-bottom:1px solid #eee">' + e(x.nombre) + '</td><td style="padding:6px 8px;border-bottom:1px solid #eee;color:' + (x.urg ? '#c0392b;font-weight:bold' : '#777') + '">' + e(x.cuando) + '</td><td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right;font-weight:bold">' + e(x.monto) + '</td></tr>';
    }).join('') + '</table>' : '') +
    (lineas.length ? '<div style="margin-top:12px;color:#555;font-size:13px">' + (tPagos.length ? 'También:<br>' : '') + lineas.map(e).join('<br>') + '</div>' : (tPagos.length ? '' : '<div>Todo al día ✓</div>')) +
    (av.urlApp ? '<div style="margin-top:14px"><a href="' + e(av.urlApp) + '" style="display:inline-block;background:#F5B82E;color:#111;text-decoration:none;font-weight:bold;padding:10px 18px;border-radius:10px">Abrir la app</a></div>' : '') + '</div>';
  MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: (prueba ? '[Prueba] ' : '') + titulo, body: texto, htmlBody: html });
  return prueba ? 'Te envié un resumen de prueba.' : 'Resumen enviado.';
}

// ---------------------------------------------------------------------
// ACTUALIZACIÓN AUTOMÁTICA DEL SERVIDOR (API de Apps Script)
// La URL de donde se baja el código se guarda UNA vez (no se puede cambiar desde la app).
// ---------------------------------------------------------------------
function estadoActualizacion_() {
  var p = props_();
  return { base: p.getProperty('URL_ACTUALIZACION') || '', anterior: Number(p.getProperty('VERSION_ANTERIOR')) || null, version: VERSION_APP };
}

function fijarUrlActualizacion_(base) {
  var p = props_(), actual = p.getProperty('URL_ACTUALIZACION');
  base = String(base || '').replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  if (!/^https:\/\/[a-z0-9-]+\.github\.io\//i.test(base)) throw new Error('La dirección de la app debe ser una página de GitHub (https://…github.io/…).');
  if (actual && actual !== base) throw new Error('Ya hay otra dirección guardada. Para cambiarla, en Apps Script ejecutá borrarUrlActualizacion.');
  p.setProperty('URL_ACTUALIZACION', base);
  return base;
}

/**
 * v2.5.5: ejecutar UNA vez desde el editor (▶ Ejecutar) para dar los permisos que usa "Actualizar servidor":
 * conectarse a internet (UrlFetchApp) y manejar las implementaciones. En la ventana de Google marcá "Seleccionar todo".
 */
function autorizarActualizaciones() {
  UrlFetchApp.fetch('https://www.google.com/generate_204', { muteHttpExceptions: true });
  var token = ScriptApp.getOAuthToken();
  var r = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId() + '/deployments', { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token } });
  console.log(r.getResponseCode() < 300 ? '✅ Listo: permisos dados. Volvé a la app → Ajustes → Actualizaciones → Buscar actualizaciones.'
    : 'Permisos dados, pero Google respondió: ' + r.getContentText().slice(0, 300) + ' (si dice que la API está desactivada, encendela en script.google.com/home/usersettings)');
}

/** Para cambiar de dónde se actualiza (solo desde el editor de Apps Script). */
function borrarUrlActualizacion() { props_().deleteProperty('URL_ACTUALIZACION'); console.log('Listo: la próxima actualización desde la app guarda la dirección de nuevo.'); }

function apiScript_(metodo, ruta, cuerpo) {
  var r = UrlFetchApp.fetch('https://script.googleapis.com/v1/' + ruta, {
    method: metodo, contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: cuerpo ? JSON.stringify(cuerpo) : undefined
  });
  var t = r.getContentText(), j = {};
  try { j = JSON.parse(t || '{}'); } catch (e) { j = {}; }
  if (r.getResponseCode() >= 300) {
    var m = (j.error && j.error.message) || t.slice(0, 200);
    if (/has not been used|is disabled|User has not enabled the Apps Script API/i.test(m)) throw new Error('API_DESACTIVADA');
    if (r.getResponseCode() === 403 || /insufficient|scope/i.test(m)) throw new Error('PERMISO_FALTA: ' + m);
    throw new Error(m);
  }
  return j;
}

function idImplementacion_() {
  var u = ScriptApp.getService().getUrl() || '';
  var m = u.match(/\/macros\/s\/([^/]+)\//);
  return m ? m[1] : '';
}

/** Revisa si hay versión nueva publicada (no instala nada). */
function revisarActualizacion_() {
  var base = props_().getProperty('URL_ACTUALIZACION');
  if (!base) return { configurado: false, version: VERSION_APP };
  var v = JSON.parse(UrlFetchApp.fetch(base + 'version.json?t=' + Date.now(), { muteHttpExceptions: true }).getContentText() || '{}');
  return { configurado: true, version: VERSION_APP, nueva: v.servidor || null, hay: !!v.servidor && compararVersion_(v.servidor, VERSION_APP) > 0, novedades: v.novedades || '' };
}

function compararVersion_(a, b) {
  var x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (var i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); }
  return 0;
}

/** Baja el código nuevo, lo verifica, guarda cuál versión estaba y actualiza la MISMA implementación (la URL /exec no cambia). */
function conBloqueoLargo_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(60000)) throw new Error('El servidor está ocupado revisando correos (candado). Probá en un minuto.');
  try { return fn(); } finally { lock.releaseLock(); }
}
function actualizarServidor_() {
  return conBloqueoLargo_(function () {   // v2.30.0: espera hasta 60 s si se están leyendo correos
    var base = props_().getProperty('URL_ACTUALIZACION');
    if (!base) throw new Error('SIN_URL');
    var v = JSON.parse(UrlFetchApp.fetch(base + 'version.json?t=' + Date.now()).getContentText());
    if (!v.servidor || compararVersion_(v.servidor, VERSION_APP) <= 0) return { ok: true, version: VERSION_APP, nada: true };
    var codigo = UrlFetchApp.fetch(base + 'servidor/Codigo.gs?t=' + Date.now()).getContentText('UTF-8');
    var sha = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, codigo, Utilities.Charset.UTF_8)
      .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
    if (v.sha256 && sha !== v.sha256) throw new Error('El código descargado no coincide con la versión publicada. No se instaló nada.');
    if (codigo.indexOf("VERSION_APP = '" + v.servidor + "'") < 0) throw new Error('El código descargado no es la versión ' + v.servidor + '. No se instaló nada.');
    var id = ScriptApp.getScriptId(), dep = idImplementacion_();
    if (!dep) throw new Error('No encuentro la implementación (¿la app se abre con la URL /exec?).');
    var contenido = apiScript_('get', 'projects/' + id + '/content');
    var archivos = (contenido.files || []).map(function (f) { return { name: f.name, type: f.type, source: f.source }; }), puesto = false;
    archivos.forEach(function (f) { if (f.type === 'SERVER_JS' && !puesto && f.source.indexOf('VERSION_APP') >= 0) { f.source = codigo; puesto = true; } });
    if (!puesto) archivos.forEach(function (f) { if (f.type === 'SERVER_JS' && !puesto) { f.source = codigo; puesto = true; } });
    if (v.manifiesto) archivos.forEach(function (f) { if (f.name === 'appsscript' && f.type === 'JSON') f.source = JSON.stringify(v.manifiesto, null, 2); });
    var actual = apiScript_('get', 'projects/' + id + '/deployments/' + dep);
    var anterior = actual.deploymentConfig && actual.deploymentConfig.versionNumber;
    apiScript_('put', 'projects/' + id + '/content', { files: archivos });
    var nueva = apiScript_('post', 'projects/' + id + '/versions', { description: 'Finanzas ' + v.servidor + ' (desde la app)' });
    apiScript_('put', 'projects/' + id + '/deployments/' + dep, { deploymentConfig: {
      scriptId: id, versionNumber: nueva.versionNumber, manifestFileName: 'appsscript', description: 'Finanzas ' + v.servidor } });
    if (anterior) props_().setProperty('VERSION_ANTERIOR', String(anterior));
    return { ok: true, version: v.servidor, anterior: anterior || null };
  });
}

/** Vuelve la implementación a la versión que estaba antes de la última actualización. */
function volverVersionAnterior_() {
  var ant = Number(props_().getProperty('VERSION_ANTERIOR'));
  if (!ant) throw new Error('No hay una versión anterior guardada.');
  var id = ScriptApp.getScriptId(), dep = idImplementacion_();
  apiScript_('put', 'projects/' + id + '/deployments/' + dep, { deploymentConfig: { scriptId: id, versionNumber: ant, manifestFileName: 'appsscript', description: 'Finanzas (versión anterior)' } });
  props_().deleteProperty('VERSION_ANTERIOR');
  return { ok: true, versionNumber: ant };
}

// ---------------------------------------------------------------------
// SUPER Y OTROS: listas con cantidades, compartibles por link (token propio por lista)
// ---------------------------------------------------------------------
var ENC_LISTAS = ['ID', 'Nombre', 'Ícono', 'Token', 'Editable', 'Versión', 'Datos', 'Actualizado'];
var ENC_FOTOS = ['ID', 'Lista', 'Datos', 'Creada'];

function hojaSimple_(nombre, enc) {
  var l = libro_(), h = l.getSheetByName(nombre);
  if (!h) {
    h = l.insertSheet(nombre);
    h.getRange(1, 1, 1, enc.length).setValues([enc]).setFontWeight('bold');
    h.setFrozenRows(1);
  }
  return h;
}

function listasDatos_() {
  var h = hojaSimple_('Listas', ENC_LISTAS), n = h.getLastRow() - 1;
  if (n < 1) return [];
  return h.getRange(2, 1, n, ENC_LISTAS.length).getValues().map(function (r, i) {
    if (!r[0]) return null;
    var datos = {}; try { datos = JSON.parse(r[6] || '{}'); } catch (e) { datos = {}; }
    return { fila: i + 2, id: String(r[0]), nombre: String(r[1]), icono: String(r[2] || '🛒'), token: String(r[3] || ''), editable: r[4] !== 'No', v: Number(r[5]) || 0, datos: datos };
  }).filter(Boolean);
}

function listaPor_(campo, valor) {
  return listasDatos_().filter(function (l) { return valor && l[campo] === String(valor); })[0] || null;
}

function guardarListaFila_(l) {
  var h = hojaSimple_('Listas', ENC_LISTAS);
  l.v = (l.v || 0) + 1;
  var fila = [l.id, l.nombre, l.icono, l.token || '', l.editable === false ? 'No' : 'Sí', l.v, JSON.stringify(l.datos || { items: [] }), new Date()];
  if (l.fila) h.getRange(l.fila, 1, 1, fila.length).setValues([fila]);
  else { h.appendRow(fila); l.fila = h.getLastRow(); }
  CacheService.getScriptCache().put('lista_v_' + l.id, String(l.v), 21600);
  return l;
}

/** Lo que ve el teléfono (sin el token si viene por link). */
function vistaLista_(l, conToken) {
  return { id: l.id, nombre: l.nombre, icono: l.icono, editable: l.editable, v: l.v, items: (l.datos.items || []), cambio: l.datos.cambio || null,
    tipo: l.datos.tipo || 'super', personas: l.datos.personas || [], encargantes: l.datos.encargantes || [],
    token: conToken ? (l.token || '') : undefined };
}

function listasResumen_() {
  return listasDatos_().map(function (l) {
    var it = l.datos.items || [];
    return { id: l.id, nombre: l.nombre, icono: l.icono, compartida: !!l.token, total: it.length, marcados: it.filter(function (x) { return x.on; }).length, tipo: l.datos.tipo || 'super',
      consultas: it.filter(function (x) { return x.consulta && !x.consulta.resp; }).length, v: l.v };
  });
}

function crearLista_(nombre, icono, items, opc) {
  return conBloqueo_(function () {
    opc = opc || {};
    var l = { id: Utilities.getUuid().slice(0, 8), nombre: String(nombre || 'Lista').slice(0, 60), icono: String(icono || '🛒').slice(0, 4), token: '', editable: true, v: 0,
      datos: { items: (items || []).map(limpiarItem_).filter(Boolean), tipo: opc.tipo === 'tiendas' ? 'tiendas' : 'super', personas: limpiarPersonas_(opc.personas) } };
    return vistaLista_(guardarListaFila_(l), true);
  });
}

function limpiarItem_(it) {
  if (!it || !String(it.n || '').trim()) return null;
  return { id: String(it.id || Utilities.getUuid().slice(0, 8)), n: String(it.n).trim().slice(0, 80), q: it.q === '' || it.q === undefined || it.q === null ? '' : Number(it.q) || '',
    u: String(it.u || '').slice(0, 10), p: String(it.p || '').slice(0, 30), nota: String(it.nota || '').slice(0, 140), foto: it.foto ? String(it.foto) : '',
    on: !!it.on, por: it.por ? String(it.por).slice(0, 30) : '', estado: it.estado === 'nohay' ? 'nohay' : '', consulta: it.consulta || null,
    // v2.10.4: listas de tiendas
    para: String(it.para || '').slice(0, 30), talla: String(it.talla || '').slice(0, 12), color: String(it.color || '').slice(0, 20), tienda: String(it.tienda || '').slice(0, 40),
    max: Number(it.max) > 0 ? Math.round(Number(it.max) * 100) / 100 : '', pagado: Number(it.pagado) > 0 ? Math.round(Number(it.pagado) * 100) / 100 : '',
    // v2.10.5: encargos (de parte de quién, con qué se pagó, movimiento ligado)
    enc: String(it.enc || '').slice(0, 40), medio: String(it.medio || '').slice(0, 60), mov: Number(it.mov) > 0 ? Number(it.mov) : '' };
}
function limpiarPersonas_(l) { return (Array.isArray(l) ? l : []).map(function (x) { return String(x || '').trim().slice(0, 30); }).filter(String).slice(0, 10); }

function obtenerLista_(id, vConocida) {
  var vc = CacheService.getScriptCache().get('lista_v_' + id);
  if (vConocida && vc && Number(vc) === Number(vConocida)) return { sinCambios: true, v: Number(vc) };
  var l = listaPor_('id', id);
  if (!l) throw new Error('Esa lista ya no existe.');
  return vistaLista_(l, true);
}

/** Cambios en una lista. Cada cambio se aplica sobre la versión más nueva (varias personas a la vez). */
function cambiarLista_(id, op, quien, porLink) {
  return conBloqueo_(function () {
    var l = listaPor_('id', id);
    if (!l) throw new Error('Esa lista ya no existe.');
    var items = l.datos.items || [], it = op.item ? items.filter(function (x) { return x.id === op.item; })[0] : null;
    var nombre = String(quien || '').slice(0, 30) || 'Alguien';
    var soloMarcar = { marcar: 1, nohay: 1, consulta: 1, responder: 1, pagado: 1, ligar: 1 };
    if (porLink && !l.editable && !soloMarcar[op.t]) throw new Error('En esta lista solo podés marcar.');
    var cambio = '';
    if (op.t === 'marcar' && it) { it.on = !!op.on; it.por = op.on ? nombre : ''; if (op.on) it.estado = ''; if (!op.on) it.pagado = ''; cambio = nombre + (op.on ? ' marcó ' : ' desmarcó ') + it.n; }
    else if (op.t === 'pagado' && it) { it.pagado = Number(op.monto) > 0 ? Math.round(Number(op.monto) * 100) / 100 : ''; if (op.medio !== undefined) it.medio = String(op.medio || '').slice(0, 60); if (it.pagado && !it.on) { it.on = true; it.por = nombre; } cambio = nombre + ' pagó ' + it.n; }
    else if (op.t === 'encargante' && op.datos && String(op.datos.n || '').trim()) {
      var lst = l.datos.encargantes || [], nn = String(op.datos.n).trim().slice(0, 40), e0 = lst.filter(function (e) { return e.n === (op.antes || nn); })[0];
      var d0 = { n: nn, adelanto: Number(op.datos.adelanto) > 0 ? Math.round(Number(op.datos.adelanto) * 100) / 100 : 0, moneda: op.datos.moneda === 'CRC' ? 'CRC' : 'USD', estado: ['', 'entregado', 'cobrado', 'medeben'].indexOf(op.datos.estado) >= 0 ? op.datos.estado : '' };
      if (e0) { if (op.antes && op.antes !== nn) items.forEach(function (x) { if (x.enc === op.antes) x.enc = nn; }); lst[lst.indexOf(e0)] = Object.assign({}, e0, d0); } else lst.push(d0);
      l.datos.encargantes = lst.slice(0, 30); cambio = nombre + ': encargos de ' + nn;
    }
    else if (op.t === 'quitarEncargante' && op.n) { l.datos.encargantes = (l.datos.encargantes || []).filter(function (e) { return e.n !== op.n; }); items = items.filter(function (x) { return x.enc !== op.n; }); cambio = nombre + ' quitó los encargos de ' + op.n; }
    else if (op.t === 'personas') { l.datos.personas = limpiarPersonas_(op.personas); }
    else if (op.t === 'nohay' && it) { it.estado = 'nohay'; it.on = false; it.por = nombre; cambio = nombre + ': no hay ' + it.n; }
    else if (op.t === 'agregar') { var nuevo = limpiarItem_(op.datos); if (nuevo) { items.push(nuevo); cambio = nombre + ' agregó ' + nuevo.n; } }
    else if (op.t === 'editar' && it) {
      var d = limpiarItem_(Object.assign({}, it, op.datos, { id: it.id }));
      if (it.foto && d.foto !== it.foto) borrarFoto_(it.foto);
      items[items.indexOf(it)] = d; cambio = nombre + ' cambió ' + d.n;
    }
    else if (op.t === 'quitar' && it) { if (it.foto) borrarFoto_(it.foto); if (it.consulta && it.consulta.foto) borrarFoto_(it.consulta.foto); items.splice(items.indexOf(it), 1); cambio = nombre + ' quitó ' + it.n; }
    else if (op.t === 'consulta' && it) { it.consulta = { foto: String(op.foto || ''), msg: String(op.msg || '').slice(0, 140), por: nombre, cuando: new Date().toISOString(), resp: null }; cambio = nombre + ' pregunta: ¿este sirve? (' + it.n + ')'; }
    else if (op.t === 'responder' && it && it.consulta) {
      it.consulta.resp = { si: !!op.si, msg: String(op.msg || '').slice(0, 140), por: nombre };
      if (op.si) { it.on = true; it.por = it.consulta.por; it.estado = ''; }
      cambio = nombre + (op.si ? ': sí, llevalo (' : ': no, dejalo (') + it.n + ')';
    }
    else if (op.t === 'terminar') {
      items.forEach(function (x) { if (x.consulta && x.consulta.foto) borrarFoto_(x.consulta.foto); x.consulta = null; });
      var pend = items.filter(function (x) { return !x.on && !x.enc; });
      if (op.pendientes === 'borrar') { pend.forEach(function (x) { if (x.foto) borrarFoto_(x.foto); }); items = items.filter(function (x) { return x.on || x.enc; }); }
      else if (op.pendientes === 'mover' && op.destino) {
        var dest = listaPor_('id', op.destino);
        if (dest && dest.id !== l.id) { dest.datos.items = (dest.datos.items || []).concat(pend.map(function (x) { return limpiarItem_(Object.assign({}, x, { on: false, estado: '', por: '' })); })); guardarListaFila_(dest); items = items.filter(function (x) { return x.on || x.enc; }); }
      }
      items.forEach(function (x) { if (x.enc) return; x.on = false; x.por = ''; x.estado = ''; x.pagado = ''; });   // los encargos se quedan hasta cerrar su cuenta
      cambio = nombre + ' terminó la compra';
    }
    else if (op.t === 'orden' && op.ids) { items.sort(function (a, b) { return op.ids.indexOf(a.id) - op.ids.indexOf(b.id); }); }
    else if (op.t === 'renombrar') { if (op.nombre) l.nombre = String(op.nombre).slice(0, 60); if (op.icono) l.icono = String(op.icono).slice(0, 4); }
    else if (op.t === 'editable' && !porLink) { l.editable = !!op.on; }
    l.datos.items = items;
    if (cambio) l.datos.cambio = { txt: cambio, cuando: new Date().toISOString() };
    return vistaLista_(guardarListaFila_(l), !porLink);
  });
}

function eliminarLista_(id) {
  return conBloqueo_(function () {
    var l = listaPor_('id', id); if (!l) return true;
    (l.datos.items || []).forEach(function (x) { if (x.foto) borrarFoto_(x.foto); if (x.consulta && x.consulta.foto) borrarFoto_(x.consulta.foto); });
    hojaSimple_('Listas', ENC_LISTAS).deleteRow(l.fila);
    return true;
  });
}

/** Crea o cambia el link de una lista (el viejo deja de servir). */
function linkLista_(id, nuevo) {
  return conBloqueo_(function () {
    var l = listaPor_('id', id); if (!l) throw new Error('Esa lista ya no existe.');
    if (!l.token || nuevo) l.token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().slice(0, 8);
    guardarListaFila_(l);
    return { token: l.token, implementacion: idImplementacion_() };
  });
}

function quitarLinkLista_(id) {
  return conBloqueo_(function () { var l = listaPor_('id', id); if (l) { l.token = ''; guardarListaFila_(l); } return true; });
}

// Fotos pequeñas (≈ 25 KB) guardadas como texto en la pestaña "Fotos listas"
function guardarFoto_(listaId, datos) {
  datos = String(datos || '');
  if (!/^data:image\/(jpeg|webp|png);base64,/.test(datos)) throw new Error('Foto no válida.');
  if (datos.length > 48000) throw new Error('La foto es muy grande.');
  var h = hojaSimple_('Fotos listas', ENC_FOTOS), id = 'f' + Utilities.getUuid().slice(0, 10);
  h.appendRow([id, listaId, datos, new Date()]);
  return id;
}
function leerFoto_(id) {
  var cache = CacheService.getScriptCache(), c = cache.get('foto_' + id);
  if (c) return c;
  var h = hojaSimple_('Fotos listas', ENC_FOTOS), f = h.getRange('A:A').createTextFinder(String(id)).matchEntireCell(true).findNext();
  if (!f) return '';
  var d = String(h.getRange(f.getRow(), 3).getValue() || '');
  try { cache.put('foto_' + id, d, 21600); } catch (e) { /* grande */ }
  return d;
}
function borrarFoto_(id) {
  if (!id) return;
  var h = hojaSimple_('Fotos listas', ENC_FOTOS), f = h.getRange('A:A').createTextFinder(String(id)).matchEntireCell(true).findNext();
  if (f && f.getRow() > 1) h.deleteRow(f.getRow());
  CacheService.getScriptCache().remove('foto_' + id);
}

/** Entrada para quien abre el link de una lista (sin la clave de la app). */
function apiListaLink_(token, accion, args) {
  var cache = CacheService.getScriptCache(), fallos = Number(cache.get('link_fallos') || 0);
  if (fallos >= 30) throw new Error('Demasiados intentos. Esperá unos minutos.');
  var l = listaPor_('token', token);
  if (!l || !token || String(token).length < 20) { cache.put('link_fallos', String(fallos + 1), 600); throw new Error('Este link ya no sirve. Pedí uno nuevo.'); }
  args = args || [];
  if (accion === 'ver') { var vc = cache.get('lista_v_' + l.id); if (args[0] && vc && Number(vc) === Number(args[0])) return { sinCambios: true, v: Number(vc) }; return vistaLista_(l, false); }
  if (accion === 'cambiar') return cambiarLista_(l.id, args[0] || {}, args[1], true);
  if (accion === 'foto') {
    var fid = String(args[0] || ''), usada = (l.datos.items || []).some(function (x) { return x.foto === fid || (x.consulta && x.consulta.foto === fid); });
    if (!usada) throw new Error('Foto no encontrada.');
    return leerFoto_(fid);
  }
  if (accion === 'subirFoto') return guardarFoto_(l.id, args[0]);
  throw new Error('Acción no permitida.');
}

// =====================================================================
// v2.18 · App de la casa: un link privado para que otra persona vea (y anote) SOLO el presupuesto por corte
// de una tarjeta (ej. el súper de la casa). Nada más de la app sale por aquí.
// Se guarda en la propiedad CASA: { "<cuenta>": { token, persona, anotar, corregir, creado, ultima } }
// =====================================================================
function casaTodo_() { try { return JSON.parse(props_().getProperty('CASA') || '{}'); } catch (e) { return {}; } }
function casaGuardarTodo_(o) { props_().setProperty('CASA', JSON.stringify(o)); }
function casaCorte_(cuenta) {
  var l = (prefs_().cortes || []).filter(function (c) { return c && c.cuenta === cuenta && c.on !== false; });
  return l[0] || null;
}
function casaEstado_(cuenta) {
  var x = casaTodo_()[cuenta];
  if (!x || !x.token) return { activo: false };
  return { activo: true, token: x.token, persona: x.persona || '', anotar: x.anotar !== false, corregir: x.corregir !== false, creado: x.creado || '', ultima: x.ultima || '', implementacion: idImplementacion_() };
}
/** Crea el link (o uno nuevo: el anterior deja de servir) */
function casaLink_(cuenta, opc) {
  opc = opc || {};
  if (!casaCorte_(cuenta)) throw new Error('Primero activá el presupuesto por corte de esa tarjeta.');
  return conBloqueo_(function () {
    var o = casaTodo_(), x = o[cuenta] || { anotar: true, corregir: true };
    if (!x.token || opc.nuevo) { x.token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().slice(0, 8); x.creado = new Date().toISOString(); x.ultima = ''; }
    if (opc.persona !== undefined) x.persona = String(opc.persona || '').trim().slice(0, 30);
    o[cuenta] = x; casaGuardarTodo_(o);
    return casaEstado_(cuenta);
  });
}
function casaPermisos_(cuenta, p) {
  return conBloqueo_(function () {
    var o = casaTodo_(), x = o[cuenta]; if (!x) throw new Error('No hay link para esa tarjeta.');
    if (p && p.anotar !== undefined) x.anotar = !!p.anotar;
    if (p && p.corregir !== undefined) x.corregir = !!p.corregir;
    if (p && p.persona !== undefined) x.persona = String(p.persona || '').trim().slice(0, 30);
    o[cuenta] = x; casaGuardarTodo_(o);
    return casaEstado_(cuenta);
  });
}
function casaApagar_(cuenta) { return conBloqueo_(function () { var o = casaTodo_(); delete o[cuenta]; casaGuardarTodo_(o); return true; }); }

/** Entrada para quien abre el link de la casa (sin la clave de la app). */
function apiCasa_(token, accion, args) {
  var cache = CacheService.getScriptCache(), fallos = Number(cache.get('casa_fallos') || 0);
  if (fallos >= 30) throw new Error('Demasiados intentos. Esperá unos minutos.');
  var o = casaTodo_(), cuenta = null;
  Object.keys(o).forEach(function (k) { if (token && String(token).length >= 20 && o[k].token === token) cuenta = k; });
  if (!cuenta) { cache.put('casa_fallos', String(fallos + 1), 600); throw new Error('Este link ya no sirve. Pedí uno nuevo.'); }
  var x = o[cuenta], cfg = casaCorte_(cuenta);
  if (!cfg) throw new Error('El presupuesto del súper está apagado por ahora.');
  args = args || [];
  // última vez que entró (como mucho una escritura cada 10 minutos)
  if (!x.ultima || Date.now() - new Date(x.ultima).getTime() > 600000) { try { var o2 = casaTodo_(); if (o2[cuenta]) { o2[cuenta].ultima = new Date().toISOString(); casaGuardarTodo_(o2); } } catch (e) { console.log(e); } }
  var persona = x.persona || 'ella';
  var esDeLaCuenta = function (r) { return texto_(r['Cuenta / tarjeta']).toLowerCase() === cuenta.toLowerCase(); };
  var filaPropia = function (fila) {
    var t = leerTabla_('Movimientos', 'Fecha'), r = t.filas.filter(function (z) { return z._fila === Number(fila); })[0];
    if (!r || !esDeLaCuenta(r) || !/app de la casa/i.test(texto_(r['Nota']))) throw new Error('Solo podés cambiar lo que anotaste vos desde esta app.');
    return r;
  };
  if (accion === 'ver') {
    var marca = marcaDatos_();
    if (args[0] && String(args[0]) === String(marca)) return { sinCambios: true, marca: marca };
    var desde = Calc.periodoCorte(Number(cfg.dia) || 1, new Date(), 6).ini;
    var pfF = { ajustes: { prefs: prefs_() } }, forzar = (Calc.flotantePrefs(pfF).forzar) || {};   // v2.19 (#70): compras en flotante
    var movs = leerTabla_('Movimientos', 'Fecha').filas.filter(function (r) {
      var tp = texto_(r['Tipo']);
      return (tp === 'Gasto' || tp === 'Ingreso') && esDeLaCuenta(r) && r['Fecha'] && new Date(r['Fecha']) >= desde;
    }).map(function (r) {
      return { fila: r._fila, fecha: iso_(r['Fecha']), comercio: texto_(r['Comercio / descripción']), monto: num_(r['Monto']) || 0, moneda: texto_(r['Moneda']) || 'CRC',
        tipo: texto_(r['Tipo']), cuenta: cuenta, categoria: texto_(r['Categoría']), origen: texto_(r['Origen']), nota: texto_(r['Nota']), autorizacion: /^IVA-/.test(texto_(r['Autorización'])) ? 'IVA-' : '',
        corteForzado: forzar[Calc.claveFlot({ autorizacion: texto_(r['Autorización']), fila: r._fila, monto: num_(r['Monto']) || 0, fecha: iso_(r['Fecha']) })] || '' };
    });
    var flotD = {}; flotD[Calc.normNom(cuenta)] = Calc.diasFlotante(pfF, cuenta);
    return {
      marca: marca, cfg: { nombre: cfg.nombre || 'Súper de la casa', monto: Number(cfg.monto) || 0, dia: Number(cfg.dia) || 1, cuenta: cuenta },
      persona: persona, anotar: x.anotar !== false, corregir: x.corregir !== false,
      tipoCambio: num_(hoja_('Config').getRange(15, 2).getValue()) || 0, movimientos: movs, flotante: { dias: flotD }
    };
  }
  if (accion === 'guardar') {
    var m = args[0] || {};
    if (x.anotar === false) throw new Error('Esta app solo deja ver.');
    var monto = Number(m.monto), tipo = m.tipo === 'Ingreso' ? 'Ingreso' : 'Gasto';
    if (!(monto > 0) || monto > 10000000) throw new Error('Monto no válido.');
    var mov = {
      fecha: m.fecha || new Date().toISOString(), monto: Math.round(monto * 100) / 100, moneda: m.moneda === 'USD' ? 'USD' : 'CRC', tipo: tipo,
      comercio: String(m.comercio || '').trim().slice(0, 80) || (tipo === 'Ingreso' ? 'Devolución' : 'Compra'), lugar: '', cuenta: cuenta,
      categoria: tipo === 'Gasto' ? String(m.categoria || 'Supermercado').slice(0, 40) : '', sobre: '', origen: 'Manual', autorizacion: '',
      nota: (tipo === 'Ingreso' ? 'Devolución / crédito · ' : '') + 'app de la casa · ' + persona
    };
    if (m.fila) {
      if (x.corregir === false) throw new Error('Esta app no deja corregir.');
      var r0 = filaPropia(m.fila); mov.fila = r0._fila; mov.control = { monto: num_(r0['Monto']) };
    }
    var fila = guardarMovimiento_(mov);
    marcarCambio_();
    return { fila: fila };
  }
  if (accion === 'borrar') {
    if (x.corregir === false) throw new Error('Esta app no deja borrar.');
    var r1 = filaPropia(args[0]);
    eliminarMovimiento_(r1._fila, { monto: num_(r1['Monto']) });
    marcarCambio_();
    return true;
  }
  throw new Error('Acción no permitida.');
}

// =====================================================================
// v2.22.0 (#78 A) · AVISOS PUSH (Firebase Cloud Messaging, proyecto Google Cloud "Mis Finanzas")
// Cada teléfono o compu que activa los avisos registra su código (token). Cuando el servidor lee un correo del banco,
// manda la compra a todos: el teléfono la guarda y muestra la notificación; al abrir la app ya está.
// =====================================================================
var FCM_PROYECTO = 'mis-finanzas-516512';
function dispositivos_() { try { return JSON.parse(props_().getProperty('DISPOSITIVOS') || '[]'); } catch (e) { return []; } }
function guardarDispositivos_(l) { props_().setProperty('DISPOSITIVOS', JSON.stringify(l.slice(-10))); marcarAjustes_(); }
function dispositivosPublico_() { return dispositivos_().map(function (d) { return { id: d.id, nombre: d.nombre, sonido: d.sonido !== false, fecha: d.fecha }; }); }
function registrarDispositivo_(d) {
  if (!d || !d.token || !d.id) throw new Error('Falta el código del dispositivo.');
  var l = dispositivos_().filter(function (x) { return x.token !== d.token && x.id !== d.id; });
  l.push({ id: String(d.id).slice(0, 40), token: String(d.token), nombre: String(d.nombre || 'Dispositivo').slice(0, 40), sonido: d.sonido !== false, fecha: new Date().toISOString() });
  guardarDispositivos_(l);
  return dispositivosPublico_();
}
function quitarDispositivo_(id) { guardarDispositivos_(dispositivos_().filter(function (x) { return x.id !== id; })); return dispositivosPublico_(); }
function sonidoDispositivo_(id, on) { var l = dispositivos_(); l.forEach(function (x) { if (x.id === id) x.sonido = !!on; }); guardarDispositivos_(l); return dispositivosPublico_(); }
function textoMovPush_(m) {
  var sim = m.moneda === 'USD' ? '$' : '₡', n = Number(m.monto) || 0;
  var monto = sim + n.toLocaleString('es-CR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  var ico = m.tipo === 'Ingreso' ? '💰' : m.tipo === 'Pago de tarjeta' ? '💳' : /transfer/i.test(m.tipo) ? '🔁' : '🛒';
  return { titulo: ico + ' ' + (m.comercio || m.tipo) + ' ' + monto, det: [m.cuenta, m.categoria].filter(Boolean).join(' · ') };
}
/** Manda a cada dispositivo los movimientos nuevos que entraron por correo. Devuelve cuántos avisos salieron. */
function enviarPushCompras_(movs, soloId) {
  if (!movs || !movs.length) return 0;
  var ds = dispositivos_().filter(function (d) { return !soloId || d.id === soloId; }); if (!ds.length) return 0;
  var lista = movs.slice(0, 6).map(function (m) { var o = {}; Object.keys(m).forEach(function (k) { if (m[k] !== '' && m[k] !== null && m[k] !== undefined) o[k] = m[k]; }); return o; });
  var t1 = textoMovPush_(movs[0]);
  var titulo = movs.length === 1 ? t1.titulo : '🛒 ' + movs.length + ' movimientos nuevos del banco';
  var cuerpo = movs.length === 1 ? t1.det : movs.slice(0, 3).map(function (m) { return textoMovPush_(m).titulo.replace(/^\S+ /, ''); }).join(' · ') + (movs.length > 3 ? ' · y ' + (movs.length - 3) + ' más' : '');
  var token = ScriptApp.getOAuthToken(), malos = [], enviados = 0;
  ds.forEach(function (d) {
    var msg = { message: { token: d.token, data: { tipo: 'movs', titulo: titulo, cuerpo: cuerpo, sonido: d.sonido === false ? '0' : '1', movs: JSON.stringify(lista) },
      webpush: { headers: { Urgency: 'high', TTL: '86400' } } } };
    var resp = UrlFetchApp.fetch('https://fcm.googleapis.com/v1/projects/' + FCM_PROYECTO + '/messages:send', {
      method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true, payload: JSON.stringify(msg) });
    var c = resp.getResponseCode(), txt = resp.getContentText();
    if (c === 200) enviados++;
    else if (c === 404 || /UNREGISTERED|registration-token-not-registered/i.test(txt)) malos.push(d.token);
    else { console.log('Aviso push ' + c + ' (' + d.nombre + '): ' + txt.slice(0, 300)); ultimoErrorPush_ = c + ' ' + explicarErrorPush_(c, txt); }
  });
  if (malos.length) guardarDispositivos_(dispositivos_().filter(function (x) { return malos.indexOf(x.token) < 0; }));
  return enviados;
}
var ultimoErrorPush_ = '';
/** v2.22.1: el error de Firebase en palabras (para saber qué falta) */
function explicarErrorPush_(c, txt) {
  var m = ''; try { var j = JSON.parse(txt); m = (j.error && (j.error.status + ': ' + j.error.message)) || txt; } catch (e) { m = String(txt || ''); }
  if (/insufficient authentication scopes|ACCESS_TOKEN_SCOPE_INSUFFICIENT/i.test(m)) return '· Falta el permiso de avisos: en Apps Script corré autorizarActualizaciones y aceptá todo. (' + m.slice(0, 160) + ')';
  if (/has not been used|SERVICE_DISABLED|is disabled/i.test(m)) return '· La API de Firebase Cloud Messaging está apagada en el proyecto. (' + m.slice(0, 160) + ')';
  if (/SENDER_ID_MISMATCH|THIRD_PARTY_AUTH_ERROR/i.test(m)) return '· El código del dispositivo es de otro proyecto: tocá Apagar aquí y volvé a activar. (' + m.slice(0, 160) + ')';
  return '· ' + m.slice(0, 260);
}
/** Botón "Probar aviso" de Ajustes: manda un movimiento de ejemplo (no se guarda en ninguna parte) */
function probarPush_(id) {
  ultimoErrorPush_ = '';
  if (!dispositivos_().some(function (d) { return d.id === id; })) throw new Error('Este dispositivo no está registrado: tocá Apagar aquí y volvé a activar los avisos.');
  var n = enviarPushCompras_([{ fila: 0, prueba: true, fecha: new Date().toISOString(), comercio: 'Aviso de prueba', monto: 1234, moneda: 'CRC', tipo: 'Gasto', cuenta: 'Mis Finanzas', categoria: 'funciona ✓' }], id);
  if (!n) throw new Error('Firebase no aceptó el aviso: ' + (ultimoErrorPush_ || 'sin detalle (el dispositivo se borró: volvé a activar los avisos).'));
  return { enviados: n };
}
/** Para correr desde el editor de Apps Script: manda un aviso de prueba a todos y muestra la respuesta de Firebase */
function probarAvisoPush() {
  ultimoErrorPush_ = '';
  var n = enviarPushCompras_([{ fila: 0, prueba: true, fecha: new Date().toISOString(), comercio: 'Aviso de prueba', monto: 1234, moneda: 'CRC', tipo: 'Gasto', cuenta: 'Mis Finanzas', categoria: 'desde Apps Script' }]);
  console.log(n ? '✅ Aviso mandado a ' + n + ' dispositivo(s).' : '❌ ' + (ultimoErrorPush_ || 'No hay dispositivos registrados.'));
}


// =====================================================================
// Calculos (copiado de web/js/calculos.js)
// =====================================================================
/* Calculos — funciones puras (sin pantalla). Se prueban con: node pruebas/pruebas.test.js */
var Calc = (function () {
  var NO_GASTO = { 'Pago de tarjeta': 1, 'Compra tasa cero': 1, 'Cuota tasa cero': 1, 'Transferencia': 1 };

  function claveMes(d) { return d.getFullYear() * 12 + d.getMonth(); }
  function enMes(iso, mes) { return !!iso && claveMes(new Date(iso)) === claveMes(mes); }
  function diasDelMes(y, m) { return new Date(y, m + 1, 0).getDate(); }

  /** Igual que EDATE de la hoja: mismo día n meses después (o el último día del mes). */
  function sumarMeses(d, n) {
    var y = d.getFullYear(), m = d.getMonth() + n;
    var yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
    return new Date(yy, mm, Math.min(d.getDate(), diasDelMes(yy, mm)));
  }

  /** Igual que DATEDIF(a, b, "M"): meses completos entre dos fechas. */
  function mesesCompletos(a, b) {
    var m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) m--;
    return m;
  }

  function soloFecha(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function diasEntre(a, b) { return Math.round((soloFecha(b) - soloFecha(a)) / 86400000); }

  /** Próxima vez que llega el día `dia` (hoy incluido). */
  function proximaFecha(dia, hoy) {
    if (!dia) return null;
    var y = hoy.getFullYear(), m = hoy.getMonth();
    if (hoy.getDate() > Math.min(dia, diasDelMes(y, m))) { m++; if (m > 11) { m = 0; y++; } }
    return new Date(y, m, Math.min(dia, diasDelMes(y, m)));
  }

  // ---------------- Tasa cero (con abonos extraordinarios) ----------------
  /**
   * Plan completo de una compra a tasa cero. Cada abono baja el saldo y la cuota se recalcula
   * desde la siguiente cuota: (lo que falta) ÷ (cuotas que faltan). El plazo no cambia.
   * Si un abono deja el saldo en cero, la compra queda pagada antes de tiempo.
   */
  function planTasaCero(t, hoy) {
    var meses = Math.max(1, t.meses || 1);
    var c0 = t.monto / meses;
    var abonos = (t.abonos || []).filter(function (a) { return a.fecha && a.monto > 0 && tipoAbono(a) === 'abono'; })
      .slice().sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); });
    var primera = t.primeraCuota ? new Date(t.primeraCuota) : null;
    var saldo = t.monto, cuota = c0, ia = 0, filas = [], hist = [], liquidada = null;
    function aplicarHasta(limite) {   // abonos hechos antes de `limite` (o todos si es null)
      while (ia < abonos.length && (!limite || soloFecha(new Date(abonos[ia].fecha)) < soloFecha(limite))) {
        var ab = abonos[ia++], antes = cuota;
        var m = Math.min(ab.monto, Math.max(0, saldo));
        saldo = Math.max(0, saldo - ab.monto);
        var faltan = meses - filas.length;
        cuota = faltan > 0 ? saldo / faltan : 0;
        if (saldo <= 0.005 && !liquidada) { liquidada = new Date(ab.fecha); saldo = 0; }
        hist.push({ abono: ab, aplicado: m, cuotaAntes: antes, cuotaNueva: cuota, saldo: saldo });
      }
    }
    for (var k = 1; k <= meses; k++) {
      var f = primera ? sumarMeses(primera, k - 1) : null;
      aplicarHasta(f);
      if (saldo <= 0.005) break;
      var c = k === meses ? saldo : Math.min(cuota, saldo);
      saldo -= c;
      filas.push({ n: k, fecha: f, cuota: c, saldo: Math.max(0, saldo), cobrada: !!f && soloFecha(f) <= soloFecha(hoy) });
    }
    aplicarHasta(null);
    return { filas: filas, abonos: hist, cuotaOriginal: c0, liquidada: liquidada };
  }

  function estadoTasaCero(t, hoy) {
    var p = planTasaCero(t, hoy);
    var c0 = p.cuotaOriginal;
    var abonado = 0;
    p.abonos.forEach(function (h) { if (soloFecha(new Date(h.abono.fecha)) <= soloFecha(hoy)) abonado += h.aplicado; });
    if (!t.primeraCuota) {
      return { cuota: c0, cuotaOriginal: c0, cobradas: 0, restantes: t.meses, saldo: Math.max(0, t.monto - abonado), ultima: null,
        estado: 'Sin fecha', abonado: abonado, plan: p, pagado: abonado };
    }
    var cobradas = 0, pagadoCuotas = 0, proxima = null, ultima = null;
    p.filas.forEach(function (f) {
      if (f.cobrada) { cobradas++; pagadoCuotas += f.cuota; } else if (!proxima) proxima = f;
      ultima = f.fecha;
    });
    var saldo = Math.max(0, t.monto - pagadoCuotas - abonado);
    if (saldo < 0.005) saldo = 0;
    var restantes = saldo > 0 ? p.filas.length - cobradas : 0;
    var pagadaAntes = saldo === 0 && p.liquidada && soloFecha(p.liquidada) <= soloFecha(hoy) && cobradas < t.meses;
    return {
      cuota: proxima ? proxima.cuota : (p.filas.length ? p.filas[p.filas.length - 1].cuota : c0),
      cuotaOriginal: c0, cobradas: cobradas, restantes: restantes, saldo: saldo, ultima: ultima,
      estado: pagadaAntes ? 'Pagada' : restantes === 0 ? 'Terminada' : (cobradas === 0 ? 'Por iniciar' : 'Activa'),
      abonado: abonado, pagado: pagadoCuotas + abonado, proxima: proxima, plan: p, liquidada: pagadaAntes ? p.liquidada : null
    };
  }

  function cuotaEnMes(t, mes) {
    if (!t.primeraCuota) return 0;
    var k = claveMes(mes), s = 0;
    planTasaCero(t, new Date()).filas.forEach(function (f) { if (claveMes(f.fecha) === k) s += f.cuota; });
    return s;
  }
  /** Abonos extra de un mes que cuentan como gasto. */
  function abonosEnMes(t, mes) {
    var s = 0;
    (t.abonos || []).forEach(function (a) { if (tipoAbono(a) === 'abono' && a.gasto !== false && enMes(a.fecha, mes)) s += a.monto; });
    return s;
  }

  /** v2.15 (#62): 'abono' baja la cuota · 'adelanto' el banco mantiene la cuota (queda a favor) · 'pago' parte de un pago a la cuota. */
  function tipoAbono(a) { return a && (a.tipo === 'adelanto' || a.tipo === 'pago') ? a.tipo : 'abono'; }

  /**
   * v2.15 (#62): la cuenta de lo que VOS le pusiste a una compra tasa cero (pagos repartidos + adelantos + abonos).
   * null si la compra no tiene pagos ni adelantos anotados.
   * Las cuotas cobradas antes de empezar a llevar la cuenta se toman como pagadas completas.
   * Las cuotas cobradas después del último pago anotado quedan "por pagar" (todavía no les toca el adelanto).
   */
  function cuentaTasaCero(t, hoy) {
    var lim = soloFecha(hoy);
    var pagos = [], adel = [];
    (t.abonos || []).forEach(function (a) {
      if (!a.fecha || !(a.monto > 0) || soloFecha(new Date(a.fecha)) > lim) return;
      var k = tipoAbono(a); if (k === 'pago') pagos.push(a); else if (k === 'adelanto') adel.push(a);
    });
    if (!pagos.length && !adel.length) return null;
    var porFecha = function (a, b) { return new Date(a.fecha) - new Date(b.fecha); };
    pagos.sort(porFecha); adel.sort(porFecha);
    var e = estadoTasaCero(t, hoy);
    var filas = e.plan.filas.filter(function (f) { return f.fecha; });
    // la cuota que paga un pago: la del plan con fecha más cercana (±40 días)
    var cubre = function (fecha) {
      var d0 = soloFecha(new Date(fecha)), mejor = null, dm = 41;
      filas.forEach(function (f) { var d = Math.abs(diasEntre(f.fecha, d0)); if (d < dm) { dm = d; mejor = soloFecha(f.fecha); } });
      return mejor || d0;
    };
    var inicio = null;
    if (adel.length) inicio = soloFecha(new Date(adel[0].fecha));
    if (pagos.length) { var ip = cubre(pagos[0].fecha); if (!inicio || ip < inicio) inicio = ip; }
    var limite = null;
    pagos.forEach(function (a) { var c = cubre(a.fecha); if (!limite || c > limite) limite = c; });
    if (!limite) limite = lim;
    var antes = 0, cobrado = 0, porPagar = 0, nPorPagar = 0, cobradoTotal = 0, nCobradas = 0;
    filas.forEach(function (f) {
      var d = soloFecha(f.fecha);
      if (f.cobrada) { cobradoTotal += f.cuota; nCobradas++; }
      if (d < inicio) { if (f.cobrada) antes += f.cuota; }
      else if (d <= limite) cobrado += f.cuota;
      else if (f.cobrada) { porPagar += f.cuota; nPorPagar++; }
    });
    var faltanCuotas = filas.filter(function (f) { return soloFecha(f.fecha) > limite; }).length;
    var sumP = pagos.reduce(function (s, a) { return s + a.monto; }, 0);
    var sumA = adel.reduce(function (s, a) { return s + a.monto; }, 0);
    var usado = Math.min(sumA, Math.max(0, cobrado - sumP));
    var queda = sumA + Math.max(0, sumP - cobrado) - usado;
    var sinCubrir = Math.max(0, cobrado - sumP - sumA);
    var puesto = antes + sumP + sumA + e.abonado;
    var ultimo = pagos.length ? pagos[pagos.length - 1].monto : 0;
    var r = {
      pagos: pagos, adelantos: adel, cobradoTotal: cobradoTotal, nCobradas: nCobradas, antes: antes, pagado: sumP, adelanto: sumA,
      usado: usado, queda: queda < 0.005 ? 0 : queda, sinCubrir: sinCubrir < 0.005 ? 0 : sinCubrir, porPagar: porPagar, nPorPagar: nPorPagar,
      abonos: e.abonado, puesto: puesto, falta: Math.max(0, t.monto - puesto), ultimoPago: ultimo, cuota: e.cuota, restantes: faltanCuotas, estado: e
    };
    if (r.falta < 0.005) r.falta = 0;
    // ¿para cuánto alcanza el adelanto si seguís pagando lo mismo?
    var dif = e.cuota - ultimo;
    if (r.queda > 0 && ultimo > 0 && dif > 0.005 && faltanCuotas > 0) {
      r.meses = Math.floor(r.queda / dif + 1e-9);
      r.alcanza = r.meses >= faltanCuotas;
      r.sobra = r.alcanza ? r.queda - dif * faltanCuotas : 0;
    }
    return r;
  }

  // ---------------- Resumen del mes ----------------
  function resumenMes(d, mes) {
    var r = {
      gastos: { CRC: 0, USD: 0 }, ingresos: { CRC: 0, USD: 0 }, cuotasTC: { CRC: 0, USD: 0 }, abonosTC: { CRC: 0, USD: 0 },
      porCategoria: {}, porCuenta: {}, porRevisar: 0, movimientos: []
    };
    d.movimientos.forEach(function (m) {
      if (!enMes(m.fecha, mes)) return;
      r.movimientos.push(m);
      var mon = m.moneda === 'USD' ? 'USD' : 'CRC';
      if (m.tipo === 'Ingreso') { if (!esCobro(m) && !esFamilia(m)) r.ingresos[mon] += m.monto; return; }   // v2.18: una devolución en la tarjeta de la familia no es ingreso tuyo
      if (m.tipo !== 'Gasto' || m.para || esFamilia(m) || efectivoPropioViaje(m)) return;     // v2.10.6: tarjetas de la familia solo cuentan en viajes · v2.2: lo comprado para otra persona no es gasto mío
      var mp = miParte(m);   // v2.27.0: si el cargo se dividió, solo cuenta tu parte
      r.gastos[mon] += mp;
      if (!m.categoria) r.porRevisar++;
      var cat = m.categoria || 'Sin categoría';
      r.porCategoria[cat] = r.porCategoria[cat] || { CRC: 0, USD: 0 };
      r.porCategoria[cat][mon] += mp;
      if (m.cuenta) {
        r.porCuenta[m.cuenta] = r.porCuenta[m.cuenta] || { CRC: 0, USD: 0, cuotasTC: { CRC: 0, USD: 0 } };
        r.porCuenta[m.cuenta][mon] += mp;
      }
    });
    d.tasaCero.forEach(function (t) {
      var mon = t.moneda === 'USD' ? 'USD' : 'CRC';
      var ab = abonosEnMes(t, mes);
      r.abonosTC[mon] += ab;
      var c = cuotaEnMes(t, mes) + ab;   // los abonos extra cuentan como pago del mes
      if (!c) return;
      r.cuotasTC[mon] += c;
      r.porCuenta[t.tarjeta] = r.porCuenta[t.tarjeta] || { CRC: 0, USD: 0, cuotasTC: { CRC: 0, USD: 0 } };
      r.porCuenta[t.tarjeta].cuotasTC[mon] += c;
    });
    r.total = { CRC: r.gastos.CRC + r.cuotasTC.CRC, USD: r.gastos.USD + r.cuotasTC.USD };
    r.queda = { CRC: r.ingresos.CRC - r.total.CRC, USD: r.ingresos.USD - r.total.USD };
    r.movimientos.sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
    return r;
  }

  // ---------------- Sobres ----------------
  function sobres(d, mes, res) {
    var esp = d.sobreEspecial || {};
    var lista = d.sobres.map(function (s) {
      var gastado = 0, asignado = s.asignado || 0;
      if (s.nombre === esp.prestamo) {
        (d.prestamo.pagos || []).forEach(function (p) { if (enMes(p.fecha, mes)) gastado += p.total; });
      } else if (s.nombre === esp.tasaCero) {
        gastado = res.cuotasTC[s.moneda] || 0;
        if (s.asignadoAuto) asignado = gastado;
      } else {
        d.movimientos.forEach(function (m) {
          if (m.sobre === s.nombre && m.moneda === s.moneda && m.tipo === 'Gasto' && !esFamilia(m) && enMes(m.fecha, mes)) gastado += m.monto;
        });
      }
      var pct = asignado ? gastado / asignado : null;
      var estado;
      if (s.nombre === esp.prestamo) estado = gastado > 0 ? 'Pagado' : 'Pendiente';
      else if (s.tipo === 'Fijo') estado = gastado >= asignado && asignado > 0 ? 'Pagado' : 'Pendiente';
      else estado = pct === null ? '' : pct >= 1 ? 'Agotado' : pct >= 0.85 ? 'Casi vacío' : 'OK';
      return {
        fila: s.fila, nombre: s.nombre, moneda: s.moneda, tipo: s.tipo, notas: s.notas, asignadoAuto: s.asignadoAuto,
        asignado: asignado, gastado: gastado, disponible: asignado - gastado, pct: pct, estado: estado
      };
    });
    var asignadoCRC = lista.reduce(function (a, s) { return a + (s.moneda === 'CRC' ? s.asignado : 0); }, 0);
    var asignadoUSD = lista.reduce(function (a, s) { return a + (s.moneda === 'USD' ? s.asignado : 0); }, 0);
    return {
      lista: lista, asignadoCRC: asignadoCRC, asignadoUSD: asignadoUSD,
      porRepartirCRC: res.ingresos.CRC - asignadoCRC, porRepartirUSD: res.ingresos.USD - asignadoUSD
    };
  }


  // ---------------- Sobres con saldo (v1.6) ----------------
  /*
   * Cada sobre tiene plata real: saldo inicial + lo que entra − lo que sale, desde la fecha de inicio (D.sobresDesde).
   *  - Las compras con TARJETA DE CRÉDITO no tocan los sobres: se descuentan al asignar el PAGO de la tarjeta.
   *  - Un movimiento puede asignarse con filas en "Movimientos de sobres" (D.sobresMov, ligadas por `movimiento`)
   *    o, si no tiene esas filas, con su columna Sobre (reglas del correo).
   *  - Los pagos del préstamo salen solos del sobre de la cuota de la casa.
   */
  function esTarjeta(d, nombre) {
    return (d.cuentas || []).some(function (c) { return normNom(c.nombre) === normNom(nombre) && c.tipo === 'Tarjeta de crédito'; });
  }
  /** ¿Este movimiento se reparte en sobres? 'entra' | 'sale' | null */
  /** ¿Este movimiento se reparte en sobres? 'entra' | 'sale' | null */
  function esCobro(m) { return /^Pago de /.test(m.cobro || ''); }
  function sentidoSobre(d, m) {
    if (esSacarMeter(m) || esCompraTarjeta(d, m)) return null;   // v2.8.0
    if (m.para && m.tipo !== 'Ingreso') return null;   // v2.2: comprado para otra persona: no toca sobres
    if (esFamilia(m)) return null;   // v2.10.6
    if (efectivoPropioViaje(m)) return null;   // v2.10.7
    if (m.tipo === 'Ingreso' || m.tipo === 'Retiro de fondo') return 'entra';
    if (m.tipo === 'Inversión' || m.tipo === 'Pago de tarjeta' || m.tipo === 'Gasto') return 'sale';
    if (m.tipo === 'Transferencia') return entraTransferencia(m) ? 'entra' : 'sale';
    return null;
  }
  /**
   * v1.8: las compras con TARJETA también se asignan a un sobre (el sobre baja en el momento) y ese monto queda
   * "reservado" para la tarjeta. Cuando llega el pago de la tarjeta, lo reservado lo cubre solo (no se descuenta dos veces);
   * solo se pregunta por lo que falte (intereses, cuotas tasa cero, compras sin sobre).
   */
  /**
   * v2.8.0 · ESPEJO DEL BANCO: los sobres son los sobres del BCR.
   *  - Las compras con tarjeta NO tocan sobres (solo deuda). Lo que se haya asignado antes a compras con tarjeta se ignora.
   *  - Se pregunta por sobre solo lo que entra o sale de la cuenta principal (salario, SINPE, transferencias, pagos desde el BCR).
   *  - "Sobre → disponible" (sacar) y "Disponible → sobre" (meter) son filas de Movimientos que mueven el sobre sin tocar el total de la cuenta.
   */
  var TIPO_SACAR = 'Sobre → disponible', TIPO_METER = 'Disponible → sobre';
  function esSacarMeter(m) { return m && (m.tipo === TIPO_SACAR || m.tipo === TIPO_METER); }
  function esCompraTarjeta(d, m) { return !!m && (m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero') && esTarjeta(d, m.cuenta); }
  function origenesDe(d) { return origenes(d, ((d.ajustes || {}).prefs || {}).origenes); }
  function analizarSobres(d, o) {
    var desde = d.sobresDesde ? soloFecha(new Date(d.sobresDesde)) : null;
    var efectos = [], porMov = {}, pendientes = [], porFila = {};
    (d.movimientos || []).forEach(function (m) { porFila[m.fila] = m; });
    (d.sobresMov || []).forEach(function (x) {
      var mm = x.movimiento ? porFila[x.movimiento] : null;
      if (mm && esCompraTarjeta(d, mm)) return;   // asignaciones viejas de compras con tarjeta: ya no cuentan
      if (x.movimiento) (porMov[x.movimiento] = porMov[x.movimiento] || []).push(x);
      if (x.sobre) efectos.push({ sobre: x.sobre, monto: x.monto, fecha: x.fecha, tipo: x.tipo, grupo: x.grupo, movimiento: x.movimiento || null, nota: x.nota });
    });
    (d.movimientos || []).forEach(function (m) {   // sacar / meter
      if (!esSacarMeter(m) || !m.sobre || !m.fecha) return;
      efectos.push({ sobre: m.sobre, monto: m.tipo === TIPO_SACAR ? -m.monto : m.monto, fecha: m.fecha, tipo: m.tipo === TIPO_SACAR ? 'Sacar' : 'Meter', movimiento: m.fila, nota: m.comercio });
    });
    if (!desde) return { efectos: efectos, pendientes: [], porMov: porMov, desde: null, reservado: {}, cubierto: {} };
    o = o || origenesDe(d);
    var neto = {};   // lo que cada movimiento hizo en la cuenta principal
    if (o.principal) efectosCuentas(d, o).forEach(function (e) { if (e.cuenta === o.principal && e.mov && e.mov.fila) neto[e.mov.fila] = (neto[e.mov.fila] || 0) + e.signo * e.monto; });
    else (d.movimientos || []).forEach(function (m) {   // sin cuenta de ahorro en la hoja: como antes, por el tipo
      var s = sentidoSobre(d, m); if (s) neto[m.fila] = (s === 'entra' ? 1 : -1) * (m.monto || 0);
    });
    var movs = (d.movimientos || []).filter(function (m) { return m.fecha && soloFecha(new Date(m.fecha)) >= desde && !esSacarMeter(m) && !esCompraTarjeta(d, m) && !(m.para && m.tipo !== 'Ingreso') && !esFamilia(m) && Math.abs(neto[m.fila] || 0) > 0.005; })
      .slice().sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); });
    movs.forEach(function (m) {
      var n = neto[m.fila], sentido = n > 0 ? 'entra' : 'sale', total = Math.abs(n);
      var filas = porMov[m.fila] || [];
      var explicito = filas.reduce(function (a, x) { return a + Math.abs(x.monto); }, 0);
      if (!filas.length && m.sobre && m.tipo !== 'Pago de tarjeta') {
        var nombre = m.sobre;
        if (m.tipo === 'Inversión' && (d.sobreEspecial || {}).fondos && !(d.sobres || []).some(function (s) { return s.nombre === nombre; })) nombre = d.sobreEspecial.fondos;
        efectos.push({ sobre: nombre, monto: sentido === 'entra' ? total : -total, fecha: m.fecha, tipo: m.tipo === 'Inversión' ? 'Inversión' : 'Regla', movimiento: m.fila });
        explicito = total;
      }
      var falta = total - explicito;
      if (falta > 0.005) pendientes.push({ mov: m, sentido: sentido, falta: falta, asignado: explicito, reservadoUsado: 0, tarjeta: false });
    });
    var esp = (d.sobreEspecial || {}).prestamo;
    if (esp && d.prestamo) (d.prestamo.pagos || []).forEach(function (p) {
      if (p.fecha && soloFecha(new Date(p.fecha)) >= desde && p.total) efectos.push({ sobre: esp, monto: -p.total, fecha: p.fecha, tipo: 'Préstamo' });
    });
    pendientes.sort(function (a, b) { return new Date(b.mov.fecha) - new Date(a.mov.fecha); });
    return { efectos: efectos, pendientes: pendientes, porMov: porMov, desde: desde, reservado: {}, cubierto: {} };
  }
  /** Lo que había en los sobres (en colones) al final del día `fecha` */
  function sobresAl(d, fecha, o, foto) {
    var ini = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()), corte = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + 1), an = analizarSobres(d, o), tot = 0, cr = {};
    var quedan = foto ? bolsa(foto.sob) : null;
    (d.sobres || []).forEach(function (s) { if ((s.moneda || 'CRC') === 'CRC') { cr[s.nombre] = 1; tot += s.saldoInicial || 0; } });
    an.efectos.forEach(function (e) {
      if (!cr[e.sobre] || !e.fecha) return;
      var f = new Date(e.fecha); if (f >= corte) return;
      if (quedan && f >= ini && !sacar(quedan, claveEfSobre(e))) return;   // v2.26.0 (#88): del día del cuadre, solo lo que ya estaba al cuadrar
      tot += e.monto;
    });
    return tot;
  }
  // ---- v2.26.0 (#88): "foto" del cuadre: qué había anotado ese día cuando se cuadró. Lo que se anote después (aunque sea el mismo día) sí cuenta.
  function claveEfSobre(e) { return e.sobre + '|' + Math.round(e.monto * 100) + '|' + (e.tipo || '') + '|' + String(e.fecha || '').slice(0, 16); }
  function claveMovCuenta(x) { var m = x.mov || {}; return m.autorizacion ? 'a:' + m.autorizacion : (x.grupo || '') + '|' + Math.round(Math.abs(x.monto) * 100) + '|' + (m.tipo || '') + '|' + (m.comercio || x.texto || '') + '|' + String(x.fecha || '').slice(0, 16); }
  function bolsa(l) { var b = {}; (l || []).forEach(function (k) { b[k] = (b[k] || 0) + 1; }); return b; }
  function sacar(b, k) { if (b[k] > 0) { b[k]--; return true; } return false; }
  /** Lo anotado el día `fecha` en la cuenta y en los sobres, para guardarlo al cuadrar */
  function fotoCuadre(d, c, o, fecha) {
    var ini = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()), fin = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + 1);
    var del = function (f) { f = new Date(f); return f >= ini && f < fin; };
    var dia = fecha.getFullYear() + '-' + ('0' + (fecha.getMonth() + 1)).slice(-2) + '-' + ('0' + fecha.getDate()).slice(-2);
    return {
      dia: dia,
      mov: movsCuenta(d, c, o).filter(function (x) { return x.fecha && del(x.fecha); }).map(claveMovCuenta),
      sob: analizarSobres(d, o).efectos.filter(function (e) { return e.fecha && del(e.fecha); }).map(claveEfSobre)
    };
  }
  /** Saldo de cada sobre al final del mes `mes` (o hoy) y lo que entró / salió en ese mes. */
  function saldosSobres(d, mes, hoy, o) {
    var an = analizarSobres(d, o);
    var ini = new Date(mes.getFullYear(), mes.getMonth(), 1), fin = new Date(mes.getFullYear(), mes.getMonth() + 1, 1);
    var lista = (d.sobres || []).map(function (s) {
      var o = { fila: s.fila, nombre: s.nombre, moneda: s.moneda, tipo: s.tipo, asignado: s.asignado || 0, asignadoAuto: s.asignadoAuto,
        meta: s.meta || null, ajuste: !!s.ajuste, notas: s.notas, saldoInicial: s.saldoInicial || 0,
        saldo: s.saldoInicial || 0, inicioMes: s.saldoInicial || 0, entradas: 0, salidas: 0, movs: [] };
      an.efectos.forEach(function (e) {
        if (e.sobre !== s.nombre) return;
        var f = new Date(e.fecha);
        if (f >= fin) return;
        o.saldo += e.monto;
        if (f < ini) o.inicioMes += e.monto;
        else { if (e.monto >= 0) o.entradas += e.monto; else o.salidas -= e.monto; o.movs.push(e); }
      });
      o.disponibleMes = o.inicioMes + o.entradas;
      o.pct = o.disponibleMes > 0 ? Math.min(1, o.salidas / o.disponibleMes) : (o.salidas > 0 ? 1 : 0);
      return o;
    });
    var total = { CRC: 0, USD: 0 };
    lista.forEach(function (s) { total[s.moneda === 'USD' ? 'USD' : 'CRC'] += s.saldo; });
    var porAsignar = { CRC: 0, USD: 0 };
    an.pendientes.forEach(function (p) { if (p.sentido === 'entra') porAsignar[p.mov.moneda === 'USD' ? 'USD' : 'CRC'] += p.falta; });
    var reservadoTotal = 0, reservadoUSD = 0, reservadoPor = {};
    Object.keys(an.reservado).forEach(function (k) {
      var v = Math.max(0, an.reservado[k]), partes = k.split('|');
      reservadoPor[partes[0]] = reservadoPor[partes[0]] || { CRC: 0, USD: 0 };
      reservadoPor[partes[0]][partes[1]] += v;
      if (partes[1] === 'USD') reservadoUSD += v; else reservadoTotal += v;
    });
    return { lista: lista, total: total, pendientes: an.pendientes, porAsignar: porAsignar, porMov: an.porMov, desde: an.desde,
      reservado: reservadoPor, reservadoTotal: reservadoTotal, reservadoUSD: reservadoUSD, cubierto: an.cubierto };
  }
  /** Reparto: montos de siempre; la diferencia con lo que entró va (o se resta) al sobre de ajuste. */
  function reparto(d, monto, moneda, ajusteNombre) {
    var sob = (d.sobres || []).filter(function (s) { return (s.moneda || 'CRC') === moneda; });
    var ajuste = ajusteNombre || (sob.filter(function (s) { return s.ajuste; })[0] || {}).nombre || null;
    var filas = sob.map(function (s) { return { nombre: s.nombre, monto: s.asignado || 0, ajuste: s.nombre === ajuste }; });
    var siempre = filas.reduce(function (a, f) { return a + f.monto; }, 0);
    var dif = monto - siempre;
    filas.forEach(function (f) { if (f.ajuste) f.monto = Math.round((f.monto + dif) * 100) / 100; });
    return { filas: filas, siempre: siempre, diferencia: dif, ajuste: ajuste };
  }


  // ---------------- Fondos de inversión (v1.7) ----------------
  /** Saldo de cada subcuenta = saldo anotado (a una fecha) + aportes − retiros después de esa fecha. */
  function fondos(d, hoy) {
    var movs = (d.movimientos || []).filter(function (m) { return m.tipo === 'Inversión' || m.tipo === 'Retiro de fondo'; });
    var claveMesHoy = claveMes(hoy);
    var lista = (d.fondos || []).map(function (f) {
      var desde = f.fechaSaldo ? new Date(f.fechaSaldo) : null;
      var o = { fila: f.fila, nombre: f.nombre, fondo: f.fondo, moneda: f.moneda || 'CRC', meta: f.meta || null, saldoBase: f.saldo || 0,
        fechaSaldo: f.fechaSaldo, intereses: f.intereses || 0, saldo: f.saldo || 0, aportesMes: 0, retirosMes: 0, movs: [] };
      movs.forEach(function (m) {
        if (m.subcuenta !== f.nombre) return;
        var fm = new Date(m.fecha), signo = m.tipo === 'Inversión' ? 1 : -1;
        if (!desde || fm > desde) o.saldo += signo * m.monto;
        if (claveMes(fm) === claveMesHoy) { if (signo > 0) o.aportesMes += m.monto; else o.retirosMes += m.monto; }
        o.movs.push(m);
      });
      o.movs.sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
      return o;
    });
    var total = { CRC: 0, USD: 0 };
    lista.forEach(function (f) { total[f.moneda === 'USD' ? 'USD' : 'CRC'] += f.saldo; });
    var pendientes = movs.filter(function (m) { return !m.subcuenta; }).sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
    return { lista: lista, total: total, pendientes: pendientes };
  }
  /** Subcuenta que se usó la última vez con el mismo monto (para sugerirla). */
  function sugerirSubcuenta(d, m) {
    var c = (d.movimientos || []).filter(function (x) { return x.tipo === m.tipo && x.subcuenta && Math.abs(x.monto - m.monto) < 0.01 && x.fila !== m.fila; })
      .sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); })[0];
    return c ? c.subcuenta : null;
  }

  // ---------------- Presupuesto de viaje (v1.7) ----------------
  var CATS_VIAJE = ['Vuelos', 'Transporte', 'Comida', 'Hospedaje', 'Tours', 'Compras', 'Otros'];   // v2.10.0: + Vuelos
  var PALABRAS_VIAJE = [
    ['Vuelos', /AVIANCA|COPA|AIRLINE|AIRWAYS|AEROL|VOLARIS|UNITED|DELTA|AMERICAN AIR|JETBLUE|SPIRIT|IBERIA|LATAM|WINGO|ARAJET|SANSA|FRONTIER|SOUTHWEST|ALASKA AIR|AIR CANADA|AEROMEXICO|LUFTHANSA|KLM|AIR FRANCE|TACA/i],
    ['Transporte', /UBER|TAXI|CABIFY|DIDI|BOLT|RENT ?A ?CAR|HERTZ|AVIS|ALAMO|BUDGET|GASOL|FUEL|SHELL|TEXACO|METRO|BUS|PARKING|PARQUEO|PEAJE/i],
    ['Hospedaje', /HOTEL|HOSTEL|AIRBNB|BOOKING|EXPEDIA|MARRIOTT|HILTON|HYATT|SHERATON|RESORT|INN\b|LODGE|SUITES/i],
    ['Comida', /REST|CAFE|COFFEE|STARBUCKS|BAR\b|GRILL|PIZZA|BURGER|MCDONALD|KFC|SUBWAY|FOOD|SUSHI|TACO|DINER|BAKERY|PANADER|SODA|POLLO|COMIDA/i],
    ['Tours', /TOUR|TICKET|ENTRADA|MUSEO|MUSEUM|PARK|PARQUE|EXCURS|CANOPY|ZOO|DISNEY|UNIVERSAL|GETYOURGUIDE|VIATOR/i],
    ['Compras', /MALL|STORE|SHOP|TIENDA|OUTLET|DUTY|WALMART|TARGET|ZARA|NIKE|ADIDAS|ALBROOK|MULTIPLAZA|AMAZON|FARMAC|PHARM|SUPER/i]
  ];
  var CAT_A_VIAJE = { Restaurantes: 'Comida', Transporte: 'Transporte', Compras: 'Compras', Ropa: 'Compras', Entretenimiento: 'Tours', Viajes: 'Otros', Supermercado: 'Comida' };
  /** v2.10.0: m.viaje = "Cat" · "+Cat" (sumada en las fechas) · "+Cat@ID" (de ese viaje, aunque sea de antes) · "Efectivo@ID" (retiro de cajero) · "Fuera" */
  function marcaViaje(m) {
    var t = String(m.viaje || ''), x = t.match(/^(\+?)([^@]*)@(.+)$/);
    return x ? { mas: !!x[1] || x[2] === 'Efectivo', cat: x[2], id: x[3], efectivo: x[2] === 'Efectivo' } : { mas: t.charAt(0) === '+', cat: t.replace(/^\+/, ''), id: '', efectivo: false };
  }
  function categoriaViaje(m) {
    var v = marcaViaje(m).cat;
    if (CATS_VIAJE.indexOf(v) >= 0) return v;
    for (var i = 0; i < PALABRAS_VIAJE.length; i++) if (PALABRAS_VIAJE[i][1].test(m.comercio || '')) return PALABRAS_VIAJE[i][0];
    return CAT_A_VIAJE[m.categoria] || 'Otros';
  }
  /** v2.10.6 · compras con tarjetas de la familia (esposa, hijos…): el correo llega reenviado y se anotan como "Familia ••1234".
   *  No tocan cuentas, sobres ni el resumen del mes: solo cuentan en los viajes. */
  var SIN_FAMILIA = '-Familia';
  function esFamilia(m) { return !!m && /^familia\b/i.test(String(m.cuenta || '').trim()); }
  function familia4(m) { var x = esFamilia(m) && String(m.cuenta).match(/(\d{4})\s*$/); return x ? x[1] : ''; }
  function familiaPrefs(d) { return (d && (d.familia || (d.ajustes && d.ajustes.prefs && d.ajustes.prefs.familia))) || {}; }
  /** Persona dueña de una tarjeta de la familia ('' si no se sabe) */
  function personaFamilia(d, u4) { var x = familiaPrefs(d)[u4]; return (x && String(x.persona || '').trim()) || 'Familia'; }
  /** v2.10.7: efectivo que ya tenías y llevás al viaje (no salió de ninguna cuenta): no es gasto ni toca sobres */
  function efectivoPropioViaje(m) { return !!m && marcaViaje(m).efectivo && normNom(m.cuenta || '') === 'efectivo'; }
  function esEfectivo(c) { return !c || normNom(c) === 'efectivo'; }
  function enViaje(v, m) {
    if (!m.fecha || m.viaje === 'Fuera' || (m.tipo !== 'Gasto' && m.tipo !== 'Compra tasa cero')) return false;
    var mk = marcaViaje(m);
    if (mk.id) return !mk.efectivo && mk.id === (v.id || '');   // ligada a un viaje: solo cuenta en ese (aunque sea de antes de las fechas)
    var f = new Date(m.fecha), ini = soloFecha(new Date(v.desde)), fin = new Date(soloFecha(new Date(v.hasta)).getTime() + 86400000);
    if (f < ini || f >= fin) return false;
    if (mk.mas) return true;
    var t = v.tarjetas || [];
    if (esFamilia(m)) return t.indexOf(SIN_FAMILIA) < 0;   // v2.10.6: las tarjetas de la familia entran solas (salvo que el viaje diga que no)
    return t.indexOf(m.cuenta) >= 0 || (t.indexOf('Efectivo') >= 0 && esEfectivo(m.cuenta));
  }
  /** Montos en la moneda del viaje (los ₡ se pasan a $ con el tipo de cambio, y al revés). */
  function aMoneda(monto, de, a, tc) {
    if (de === a || !tc) return monto;
    return a === 'USD' ? monto / tc : monto * tc;
  }
  function viaje(d, v, hoy) {
    var tc = d.tipoCambio || 0, mon = v.moneda || 'USD';
    var ini = soloFecha(new Date(v.desde)), fin = soloFecha(new Date(v.hasta)), h = soloFecha(hoy);
    var compras = (d.movimientos || []).filter(function (m) { return enViaje(v, m); }).map(function (m) {
      var f = new Date(m.fecha);
      return { mov: m, categoria: categoriaViaje(m), monto: aMoneda(m.monto, m.moneda, mon, tc), antes: f < ini, cuenta: esEfectivo(m.cuenta) ? 'Efectivo' : m.cuenta, familia: familia4(m), persona: familia4(m) ? personaFamilia(d, familia4(m)) : '' };
    }).sort(function (a, b) { return new Date(b.mov.fecha) - new Date(a.mov.fecha); });
    var gastado = compras.reduce(function (s, c) { return s + c.monto; }, 0);
    var antes = compras.filter(function (c) { return c.antes; }).reduce(function (s, c) { return s + c.monto; }, 0);
    var porCategoria = {}, porTarjeta = {}, porPersona = {}, ayer = 0, porCatAyer = {};
    CATS_VIAJE.forEach(function (c) { porCategoria[c] = 0; });
    var dAyer = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 1);
    compras.forEach(function (c) {
      porCategoria[c.categoria] += c.monto;
      var k = c.cuenta; porTarjeta[k] = porTarjeta[k] || { monto: 0, n: 0 }; porTarjeta[k].monto += c.monto; porTarjeta[k].n++;
      var pp = c.persona; porPersona[pp] = porPersona[pp] || { persona: pp, monto: 0, n: 0, tarjetas: {} }; porPersona[pp].monto += c.monto; porPersona[pp].n++;
      var tt = porPersona[pp].tarjetas; tt[k] = tt[k] || { monto: 0, n: 0, familia: c.familia }; tt[k].monto += c.monto; tt[k].n++;
      if (soloFecha(new Date(c.mov.fecha)).getTime() === dAyer.getTime()) { ayer += c.monto; porCatAyer[c.categoria] = (porCatAyer[c.categoria] || 0) + c.monto; }
    });
    // efectivo del viaje: retiros de cajero ligados (no son gasto) − lo gastado en efectivo
    var retiros = (d.movimientos || []).filter(function (m) { var mk = marcaViaje(m); return mk.efectivo && mk.id === (v.id || '') && m.fecha; })
      .map(function (m) { return { mov: m, monto: aMoneda(m.monto, m.moneda, mon, tc) }; }).sort(function (a, b) { return new Date(b.mov.fecha) - new Date(a.mov.fecha); });
    var totRet = retiros.reduce(function (s, x) { return s + x.monto; }, 0), gastEf = porTarjeta.Efectivo ? porTarjeta.Efectivo.monto : 0;
    var pres = v.presupuesto || {}, presupuesto = {}, hayPres = false;
    CATS_VIAJE.forEach(function (c) { var l = Number(pres[c]) || 0; if (l > 0) { hayPres = true; presupuesto[c] = { limite: l, gastado: porCategoria[c], pct: porCategoria[c] / l }; } });
    var total = Math.max(1, diasEntre(ini, fin) + 1);
    var restantes = h < ini ? total : h > fin ? 0 : diasEntre(h, fin) + 1;
    var transcurridos = Math.max(1, Math.min(total, diasEntre(ini, h) + 1));
    var limite = v.limite || 0, disponible = limite - gastado;
    return {
      compras: compras, gastado: gastado, limite: limite, disponible: disponible, pct: limite ? gastado / limite : 0,
      antes: antes, durante: gastado - antes, porTarjeta: porTarjeta, porPersona: porPersona, hayFamilia: compras.some(function (c) { return !!c.familia; }), ayer: ayer, porCatAyer: porCatAyer,
      efectivo: { retiros: retiros, retirado: totRet, gastado: gastEf, queda: totRet - gastEf },
      presupuesto: hayPres ? presupuesto : null,
      diasTotal: total, diasRestantes: restantes, diaActual: h < ini ? 0 : Math.min(total, diasEntre(ini, h) + 1), porDia: restantes ? Math.max(0, disponible) / restantes : 0,
      promedio: h < ini ? 0 : (gastado - antes) / transcurridos, porDiaTotal: gastado / total, porCategoria: porCategoria, moneda: mon,
      estado: h < ini ? 'Próximo' : h > fin ? 'Terminado' : 'En curso'
    };
  }

  // ---------------- Formato ----------------
  function miles(entero) { return entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  /** 18450 → "₡18.450" · 25.99 → "$25,99" */
  function dinero(n, moneda, siempreDecimales) {
    n = Number(n) || 0;
    var neg = n < 0; n = Math.abs(n);
    var usd = moneda === 'USD';
    var dec = usd || siempreDecimales || Math.round(n * 100) % 100 !== 0;
    var p = n.toFixed(dec ? 2 : 0).split('.');
    return (neg ? '−' : '') + (usd ? '$' : '₡') + miles(p[0]) + (dec ? ',' + p[1] : '');
  }

  /** Lo que escribe la persona: "18.450,50" · "18450.5" · "18,450.50" → número */
  function leerNumero(texto) {
    var t = String(texto || '').replace(/[^\d.,-]/g, '');
    if (!t) return null;
    var c = t.lastIndexOf(','), p = t.lastIndexOf('.');
    if (c > -1 && p > -1) t = c > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    else if (c > -1) t = /,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    else if (p > -1 && !/\.\d{1,2}$/.test(t)) t = t.replace(/\./g, '');
    var n = parseFloat(t);
    return isFinite(n) ? n : null;
  }

  // ---------------- Calculadora de préstamos ----------------
  function cuotaNivelada(saldo, i, n) {
    if (n <= 0) return saldo;
    return i === 0 ? saldo / n : saldo * i / (1 - Math.pow(1 + i, -n));
  }

  /**
   * Tabla de amortización mes a mes.
   * p = { monto, plazo (meses), tasaMensual (fracción), tipo: 'fija'|'decreciente',
   *       poliza: { monto, tipo: 'fijo'|'pct' (pct = fracción mensual del saldo) },
   *       comision, primerPago (Date),
   *       abono: { monto, frecuencia: 'mensual'|'anual'|'unica', mes, modo: 'plazo'|'cuota' } }
   */
  function amortizar(p) {
    var i = Number(p.tasaMensual) || 0;
    var n = Math.max(1, Math.round(Number(p.plazo) || 1));
    var saldo = Number(p.monto) || 0;
    var tipo = p.tipo === 'decreciente' ? 'decreciente' : 'fija';
    var pol = p.poliza || {};
    var ab = p.abono && Number(p.abono.monto) > 0 ? p.abono : null;
    var cuota = cuotaNivelada(saldo, i, n);
    var capFijo = saldo / n;
    var filas = [], tInt = 0, tPol = 0, tAb = 0;
    var inicio = p.primerPago ? new Date(p.primerPago) : null;
    for (var k = 1; k <= n && saldo > 0.005; k++) {
      var interes = saldo * i;
      var capital = tipo === 'fija' ? cuota - interes : capFijo;
      if (capital > saldo || k === n) capital = saldo;
      var poliza = pol.tipo === 'pct' ? saldo * (Number(pol.monto) || 0) : (Number(pol.monto) || 0);
      var extra = 0;
      if (ab) {
        var toca = ab.frecuencia === 'mensual' || (ab.frecuencia === 'anual' && k % 12 === 0) ||
                   (ab.frecuencia === 'unica' && k === Math.max(1, Math.round(Number(ab.mes) || 1)));
        if (toca) extra = Math.min(Number(ab.monto), saldo - capital);
      }
      saldo = saldo - capital - extra;
      if (saldo < 0.005) saldo = 0;
      tInt += interes; tPol += poliza; tAb += extra;
      filas.push({
        n: k, fecha: inicio ? sumarMeses(inicio, k - 1) : null,
        cuota: capital + interes, capital: capital, interes: interes, poliza: poliza, abono: extra,
        pago: capital + interes + poliza + extra, saldo: saldo
      });
      if (extra > 0 && saldo > 0 && ab.modo === 'cuota') {
        cuota = cuotaNivelada(saldo, i, n - k);
        capFijo = saldo / (n - k);
      }
    }
    var comision = Number(p.comision) || 0;
    var monto = Number(p.monto) || 0;
    return {
      filas: filas, meses: filas.length,
      cuota: filas.length ? filas[0].cuota : 0,
      cuotaConPoliza: filas.length ? filas[0].cuota + filas[0].poliza : 0,
      ultimaCuota: filas.length ? filas[filas.length - 1].cuota : 0,
      totalIntereses: tInt, totalPolizas: tPol, totalAbonos: tAb, comision: comision,
      totalPagado: monto + tInt + tPol + comision
    };
  }

  // ---------------- v2.2: deuda real de una tarjeta y "Me deben" ----------------
  var PREFS_APP = null;   // v2.28.1: la app le pasa de dónde leer sus preferencias (no siempre vienen en los datos)
  function usarPrefs(f) { PREFS_APP = typeof f === 'function' ? f : null; }
  function diaIso(f) { return f.getFullYear() + '-' + ('0' + (f.getMonth() + 1)).slice(-2) + '-' + ('0' + f.getDate()).slice(-2); }
  /** v2.28.0 (#92): clave de una compra/pago de tarjeta; sin comercio ni autorización para que no cambie si el correo se une a la compra a mano */
  function claveMovTarj(m) { return (m.tipo || '') + '|' + (m.moneda === 'USD' ? 'USD' : 'CRC') + '|' + Math.round(Math.abs(m.monto) * 100); }
  /** Lo que ya estaba anotado en la tarjeta el día `fecha`, para guardarlo al actualizar el saldo */
  function fotoTarjeta(d, c, fecha) {
    var ini = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()), fin = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + 1);
    return { dia: diaIso(fecha), mov: (d.movimientos || []).filter(function (m) {
      if (normNom(m.cuenta) !== normNom(c.nombre) || !m.fecha) return false; var f = new Date(m.fecha); return f >= ini && f < fin;
    }).map(claveMovTarj) };
  }
  /** Saldo puesto a una fecha + compras con la tarjeta desde ese día − pagos a la tarjeta desde ese día. */
  function deudaTarjeta(d, c) {
    var r = { CRC: c.saldoCRC || 0, USD: c.saldoUSD || 0, base: { CRC: c.saldoCRC || 0, USD: c.saldoUSD || 0 }, fecha: c.fechaSaldo || null,
      compras: 0, sube: { CRC: 0, USD: 0 }, baja: { CRC: 0, USD: 0 }, cuotas: { CRC: 0, USD: 0 }, nCuotas: 0, vivo: !!c.fechaSaldo };
    var desde = c.fechaSaldo ? new Date(c.fechaSaldo) : null;
    if (!desde || isNaN(desde)) { r.vivo = false; return r; }
    // la fecha del saldo es un día: cuenta lo de después de ese día
    var corte = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + 1);
    // v2.28.0 (#92): "foto del día" como en las cuentas: lo que ya estaba anotado ese día cuando se puso el saldo ya viene en el saldo; lo que se anote o llegue después (aunque sea el mismo día) sí suma
    var diaS = diaIso(desde), pf = (PREFS_APP && PREFS_APP()) || (d.ajustes || {}).prefs || {}, cin = ((pf.origenes || {}).cuadreInc || {}), foto = null;   // v2.28.1: las mismas preferencias que usa la app
    Object.keys(cin).forEach(function (k) { if (normNom(k) === normNom(c.nombre)) foto = cin[k]; });
    if (foto && foto.dia !== diaS) foto = null;
    var ini = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate()), quedan = foto ? bolsa(foto.mov) : null;
    (d.movimientos || []).forEach(function (m) {
      if (normNom(m.cuenta) !== normNom(c.nombre) || !m.fecha) return;
      var fx = new Date(m.fecha);
      if (fx < corte && !(quedan && fx >= ini && !sacar(quedan, claveMovTarj(m)))) return;   // del día del saldo: cuenta solo lo anotado después
      var mon = m.moneda === 'USD' ? 'USD' : 'CRC';
      if (m.tipo === 'Compra tasa cero' && c.diaCorte) return;   // v2.11.0 (#51): con día de corte, la compra tasa cero entra en cuotas (filas "Cuota tasa cero" al corte)
      if (m.tipo === 'Cuota tasa cero') { r.sube[mon] += m.monto; r.cuotas[mon] += m.monto; r.nCuotas++; }
      else if (m.tipo === 'Gasto' || m.tipo === 'Compra tasa cero') { r.sube[mon] += m.monto; r.compras++; }
      else if (m.tipo === 'Pago de tarjeta' || m.tipo === 'Ingreso') r.baja[mon] += m.monto;   // pagos y devoluciones
    });
    r.CRC = r.base.CRC + r.sube.CRC - r.baja.CRC;
    r.USD = r.base.USD + r.sube.USD - r.baja.USD;
    return r;
  }
  // ---------------- v2.27.0: dividir un cargo entre varias personas ----------------
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  /** Lo que otras personas le deben a este movimiento: [{ n: nombre, m: parte, ab: [{ f, m, i }] }] (columna "División", JSON) */
  function division(m) {
    if (!m || !m.division) return [];
    var a = [];
    try { var j = JSON.parse(m.division); a = Array.isArray(j) ? j : (j && j.p) || []; } catch (e) { return []; }
    return a.filter(function (x) { return x && x.n && Number(x.m) > 0; }).map(function (x) {
      return { n: String(x.n).trim(), m: r2(x.m), ab: (x.ab || []).map(function (b) { return { f: b.f || '', m: r2(b.m), i: b.i || 0 }; }).filter(function (b) { return b.m > 0; }) };
    });
  }
  function abonado(x) { return r2((x.ab || []).reduce(function (s, b) { return s + b.m; }, 0)); }
  function restoDe(x) { return Math.max(0, r2(x.m - abonado(x))); }
  // ---- v2.29.0 (#93): grupo y «nombre para cobrar» de una división. JSON viejo = arreglo; nuevo con datos = { g, t, p: [...] }
  function divInfo(m) {
    if (!m || !m.division) return { g: '', t: '' };
    try { var j = JSON.parse(m.division); if (j && !Array.isArray(j)) return { g: String(j.g || '').trim(), t: String(j.t || '').trim() }; } catch (e) { /* nada */ }
    return { g: '', t: '' };
  }
  /** Arma el texto de la columna «División» (sin grupo ni nombre queda como antes: un arreglo) */
  function divJson(partes, info) {
    var p = (partes || []).map(function (x) { var o = { n: x.n, m: r2(x.m) }; if (x.ab && x.ab.length) o.ab = x.ab; return o; });
    if (!p.length) return '';
    info = info || {};
    return (info.g || info.t) ? JSON.stringify({ g: info.g || undefined, t: info.t || undefined, p: p }) : JSON.stringify(p);
  }
  function mesIso(f) { f = new Date(f); return f.getFullYear() + '-' + ('0' + (f.getMonth() + 1)).slice(-2); }
  /** Nombre para cobrar: el que puso la persona, o el del grupo (vacío = la app usa el nombre corto del comercio) */
  function nombreCobro(m) { var i = divInfo(m); return i.t || i.g || ''; }
  /**
   * Cuentas de grupo por mes (fecha de compra): { clave, g, mes, moneda, movs: [{ mov, fila, fecha, monto, mio, partes: [{ n, m, ab, abonado, falta, idx }] }],
   * personas: [{ n, total, abonado, falta }], total, mio, falta, abierta }
   */
  function cuentasGrupo(d) {
    var porK = {};
    (d.movimientos || []).forEach(function (m) {
      if (m.tipo !== 'Gasto' || !m.fecha || esFamilia(m)) return;
      var inf = divInfo(m); if (!inf.g) return;
      var dv = division(m); if (!dv.length) return;
      var mon = m.moneda === 'USD' ? 'USD' : 'CRC', mes = mesIso(m.fecha), k = inf.g.toLowerCase() + '|' + mes + '|' + mon;
      var c = porK[k] = porK[k] || { clave: k, g: inf.g, mes: mes, moneda: mon, movs: [], personas: {}, orden: [], total: 0, mio: 0, falta: 0 };
      var mp = miParte(m), partes = dv.map(function (x, i) { return { n: x.n, m: x.m, ab: x.ab, abonado: abonado(x), falta: restoDe(x), idx: i }; });
      c.movs.push({ mov: m, fila: m.fila, fecha: m.fecha, monto: m.monto, mio: mp, partes: partes, nombre: inf.t || '' });
      c.total = r2(c.total + m.monto); c.mio = r2(c.mio + mp);
      partes.forEach(function (x) {
        var kp = x.n.toLowerCase(), pp = c.personas[kp];
        if (!pp) { pp = c.personas[kp] = { n: x.n, total: 0, abonado: 0, falta: 0 }; c.orden.push(kp); }
        pp.total = r2(pp.total + x.m); pp.abonado = r2(pp.abonado + x.abonado); pp.falta = r2(pp.falta + x.falta);
        c.falta = r2(c.falta + x.falta);
      });
    });
    return Object.keys(porK).map(function (k) {
      var c = porK[k];
      c.movs.sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha) || a.fila - b.fila; });
      c.personas = c.orden.map(function (kp) { return c.personas[kp]; }); delete c.orden;
      c.abierta = c.falta > 0.004;
      return c;
    }).sort(function (a, b) { return a.mes < b.mes ? 1 : a.mes > b.mes ? -1 : a.g.localeCompare(b.g); });
  }
  /** Lo que de verdad es tuyo de un gasto: el monto menos lo que pusieron los demás */
  function miParte(m) {
    if (!m || m.tipo !== 'Gasto') return m ? m.monto : 0;
    var dv = division(m); if (!dv.length) return m.monto;
    return Math.max(0, r2(m.monto - dv.reduce(function (s, x) { return s + x.m; }, 0)));
  }
  /**
   * Reparte `total` entre `n` partes en centavos; el sobrante de centavos va a la última.
   * (₡10.000 entre 3 → 3.333,33 · 3.333,33 · 3.333,34)
   */
  function partesIguales(total, n) {
    n = Math.max(1, Math.floor(n)); var c = Math.round(total * 100), base = Math.floor(c / n), out = [];
    for (var i = 0; i < n; i++) out.push(base / 100);
    out[n - 1] = r2((c - base * (n - 1)) / 100);
    return out;
  }
  /** Una deuda por persona y por cargo: { fila, nombre, total, abonado, monto (lo que falta), idx (-1 = «para otra persona» viejo), mov, moneda, … } */
  function deudasDe(d) {
    var pend = [], hechas = [];
    (d.movimientos || []).forEach(function (m) {
      if (esFamilia(m) || m.tipo === 'Ingreso') return;
      var base = { fila: m.fila, fecha: m.fecha, comercio: m.comercio, nota: m.nota, cuenta: m.cuenta, moneda: m.moneda, mov: m };
      if (m.para) {
        var it = Object.assign({}, base, { nombre: m.para.trim(), total: m.monto, abonado: m.cobro ? m.monto : 0, monto: m.cobro ? 0 : m.monto, idx: -1 });
        (m.cobro ? hechas : pend).push(it); return;
      }
      var inf = divInfo(m);
      division(m).forEach(function (x, i) {
        var re = restoDe(x), it = Object.assign({}, base, { nombre: x.n, total: x.m, abonado: abonado(x), monto: re, idx: i, abonos: x.ab, grupo: inf.g, titulo: inf.t || inf.g, cuenta2: inf.g ? inf.g.toLowerCase() + '|' + mesIso(m.fecha) + '|' + (m.moneda === 'USD' ? 'USD' : 'CRC') : '' });
        (re > 0.004 ? pend : hechas).push(it);
      });
    });
    var porFecha = function (a, b) { return new Date(b.fecha) - new Date(a.fecha); };
    return { pend: pend.sort(porFecha), hechas: hechas.sort(porFecha) };
  }
  /** Lo que te deben (cargos para otras personas o divididos) y posibles pagos (ingresos que coinciden). */
  function meDeben(d) {
    var dd = deudasDe(d), pend = dd.pend;
    var total = { CRC: 0, USD: 0 }, personas = {};
    pend.forEach(function (it) {
      var mon = it.moneda === 'USD' ? 'USD' : 'CRC';
      total[mon] += it.monto;
      var k = it.nombre.toLowerCase();
      personas[k] = personas[k] || { nombre: it.nombre, CRC: 0, USD: 0, movs: [] };
      personas[k][mon] += it.monto; personas[k].movs.push(it);
    });
    var sugerencias = [];
    (d.movimientos || []).forEach(function (ing) {
      if (ing.tipo !== 'Ingreso' || ing.cobro || ing.fila < 0 || esFamilia(ing)) return;
      var f = new Date(ing.fecha), txt = ((ing.comercio || '') + ' ' + (ing.nota || '')).toLowerCase();
      Object.keys(personas).forEach(function (k) {
        var p = personas[k], previas = p.movs.filter(function (m) { return m.moneda === ing.moneda && new Date(m.fecha) <= f && (f - new Date(m.fecha)) < 150 * 86400000; });
        if (!previas.length) return;
        var una = previas.filter(function (m) { return Math.abs(m.monto - ing.monto) < 0.5; })[0];
        var suma = previas.reduce(function (s, m) { return s + m.monto; }, 0);
        var deudas = una ? [una] : Math.abs(suma - ing.monto) < 0.5 ? previas : null;
        if (!deudas) {   // v2.29.0 (#93): lo que debe de una cuenta de grupo (todos los viajes del mes)
          var cg = {}; previas.forEach(function (m) { if (m.cuenta2) (cg[m.cuenta2] = cg[m.cuenta2] || []).push(m); });
          Object.keys(cg).forEach(function (kc) { if (!deudas && Math.abs(cg[kc].reduce(function (s2, m) { return s2 + m.monto; }, 0) - ing.monto) < 0.5) deudas = cg[kc]; });
        }
        var porNombre = k.length >= 3 && txt.indexOf(k) >= 0, abono = false;
        if (!deudas && porNombre) { deudas = previas; abono = true; }   // v2.27.0: pagó una parte (o más): se aplica como abono, de la más vieja a la más nueva
        if (deudas) sugerencias.push({ ingreso: ing, persona: p.nombre, deudas: deudas, porNombre: porNombre, abono: abono });
      });
    });
    sugerencias.sort(function (a, b) { return (b.porNombre ? 1 : 0) - (a.porNombre ? 1 : 0) || new Date(b.ingreso.fecha) - new Date(a.ingreso.fecha); });
    return { lista: pend, total: total, personas: Object.keys(personas).map(function (k) { return personas[k]; }), sugerencias: sugerencias, cobradas: dd.hechas };
  }
  /**
   * Cómo se aplica un pago (ingreso) a lo que debe una persona: de la deuda más vieja a la más nueva, en la misma moneda.
   * Los «para otra persona» viejos solo se cierran completos. Devuelve { pasos: [{ it, monto, completa }], aplicado, sobra, saltadas }
   */
  function planPago(d, ing, persona, solo) {
    var md = meDeben(d), k = String(persona || '').trim().toLowerCase(), p = md.personas.filter(function (x) { return x.nombre.toLowerCase() === k; })[0];
    var dentro = function (it) { if (!solo) return true; return solo.some(function (z) { return z.fila === it.fila && z.idx === it.idx; }); };   // v2.29.0: solo esas deudas (una cuenta de grupo)
    var plan = { pasos: [], aplicado: 0, sobra: 0, saltadas: [], debe: 0 }; if (!p) { plan.sobra = ing.monto; return plan; }
    var items = p.movs.filter(function (it) { return it.moneda === ing.moneda && dentro(it); }).sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha); }), left = r2(ing.monto);
    items.forEach(function (it) { plan.debe = r2(plan.debe + it.monto); });
    items.forEach(function (it) {
      if (left <= 0.004) return;
      if (it.idx < 0) { if (left + 0.004 >= it.monto) { plan.pasos.push({ it: it, monto: it.monto, completa: true }); left = r2(left - it.monto); } else plan.saltadas.push(it); return; }
      var a = Math.min(it.monto, left); plan.pasos.push({ it: it, monto: r2(a), completa: a + 0.004 >= it.monto }); left = r2(left - a);
    });
    plan.sobra = left > 0.004 ? left : 0; plan.aplicado = r2(ing.monto - plan.sobra);
    return plan;
  }

  /** v2.4: filas de la hoja Sobres que no son sobres (totales, notas al pie) */
  function esSobreReal(s) {
    var n = String((s && s.nombre) || '').trim();
    if (!n || n.length > 60) return false;
    return !/^total(es)?\b/i.test(n) && !/^los movimientos/i.test(n) && !/no se descuentan/i.test(n) && !/^nota\b/i.test(n);
  }

  /**
   * v2.5: fechas de pago del salario. cfg = { frecuencia: 'bisemanal'|'semanal'|'quincenal'|'mensual', fecha (un pago conocido, ISO),
   * dias: [d1, d2] (quincenal), dia (mensual), finde: 'antes'|'despues'|'igual' }. Devuelve fechas (00:00) entre desde y hasta.
   */
  function fechasSalario(cfg, desde, hasta) {
    var loc = function (x) { var s = String(x); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : soloFecha(new Date(x)); };
    var out = [], d0 = loc(desde), d1 = loc(hasta);
    if (!cfg || !cfg.frecuencia) return out;
    var ajustar = function (f) {
      var g = new Date(f.getFullYear(), f.getMonth(), f.getDate()), dw = g.getDay();
      if (cfg.finde === 'antes') { if (dw === 6) g.setDate(g.getDate() - 1); else if (dw === 0) g.setDate(g.getDate() - 2); }
      else if (cfg.finde === 'despues') { if (dw === 6) g.setDate(g.getDate() + 2); else if (dw === 0) g.setDate(g.getDate() + 1); }
      return g;
    };
    var meter = function (f) { var g = ajustar(f); if (g >= d0 && g <= d1 && !out.some(function (x) { return +x === +g; })) out.push(g); };
    if (cfg.frecuencia === 'bisemanal' || cfg.frecuencia === 'semanal') {
      if (!cfg.fecha) return out;
      var paso = cfg.frecuencia === 'semanal' ? 7 : 14, a = loc(cfg.fecha);
      var k = Math.floor((d0 - a) / 86400000 / paso) - 1, f = new Date(a.getFullYear(), a.getMonth(), a.getDate() + k * paso);
      for (var i = 0; i < 400 && f <= new Date(d1.getTime() + 3 * 86400000); i++) { meter(f); f = new Date(f.getFullYear(), f.getMonth(), f.getDate() + paso); }
    } else {
      var dias = cfg.frecuencia === 'quincenal' ? (cfg.dias || []) : [cfg.dia];
      dias = dias.map(Number).filter(function (x) { return x >= 1 && x <= 31; });
      for (var y = d0.getFullYear(), m = d0.getMonth() - 1; new Date(y, m, 1) <= new Date(d1.getFullYear(), d1.getMonth() + 1, 1); m++) {
        dias.forEach(function (dd) { var ult = new Date(y, m + 1, 0).getDate(); meter(new Date(y, m, Math.min(dd, ult))); });
      }
    }
    return out.sort(function (a, b) { return a - b; });
  }
  function esSalario(m) { return m && m.tipo === 'Ingreso' && /salario|planilla|aguinaldo/i.test((m.comercio || '') + ' ' + (m.categoria || '')); }


  // ---------------- v2.5.5: cuentas de ahorro con saldo vivo, historial de un sobre, búsqueda ----------------
  /** Filas de notas/ayuda de la hoja Cuentas ("Saldo actual: en tarjetas, lo que debés hoy…") no son cuentas. */
  function esCuentaReal(c) {
    var n = String((c && c.nombre) || '').trim();
    return !!n && n.length <= 60 && !/^(saldo actual|nota|notas|ayuda|importante)\s*[:\-]/i.test(n) && !/^(saldo actual|ayuda)$/i.test(n);
  }
  var NO_AHORRO = ['Tarjeta de crédito', 'Préstamo', 'Inversión'];
  function esAhorro(c) { return !!c && NO_AHORRO.indexOf(c.tipo) < 0; }
  /** Cuenta principal y de dónde sale cada pago. o = { principal, tarjetas, prestamo, fondos } (nombres). */
  /** v2.5.7: nombres de cuenta iguales sin importar mayúsculas, tildes ni espacios */
  /** v2.33.0 (#99): cómo se compara el nombre de un sobre («SOBRE AGUACATES» = «Aguacates»: sin «sobre», mayúsculas, tildes ni espacios de más) */
  function claveSobre(n) {
    var t = String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    return t.replace(/^sobres? (de )?/, '').trim() || t;
  }
  function normNom(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  /** Cuenta principal y de dónde sale cada pago. o = { principal, tarjetas, prestamo, fondos, porTarjeta: { tarjeta: cuenta } } (nombres). */
  function origenes(d, pref) {
    var ah = (d.cuentas || []).filter(function (c) { return c.activa !== false && esAhorro(c) && esCuentaReal(c); });
    var canon = function (n) { var c = n && ah.filter(function (x) { return normNom(x.nombre) === normNom(n); })[0]; return c ? c.nombre : ''; };
    pref = pref || {};
    var def = (ah.filter(function (c) { return (c.moneda || 'CRC') === 'CRC' && /ahorro/i.test(c.tipo + ' ' + c.nombre); })[0] || ah.filter(function (c) { return (c.moneda || 'CRC') === 'CRC'; })[0] || ah[0] || {}).nombre || '';
    var principal = canon(pref.principal) || def, tarjetas = canon(pref.tarjetas) || principal;
    var porTarjeta = {}, elegidas = pref.porTarjeta || {};
    (d.cuentas || []).filter(function (c) { return c.tipo === 'Tarjeta de crédito' && esCuentaReal(c); }).forEach(function (c) {
      var k = Object.keys(elegidas).filter(function (x) { return normNom(x) === normNom(c.nombre); })[0];
      var mismoBanco = c.banco ? ah.filter(function (a) { return normNom(a.banco) === normNom(c.banco) && (a.moneda || 'CRC') === 'CRC'; })[0] : null;
      porTarjeta[c.nombre] = (k && canon(elegidas[k])) || (mismoBanco ? mismoBanco.nombre : tarjetas);
    });
    return { principal: principal, tarjetas: tarjetas, prestamo: canon(pref.prestamo) || principal, fondos: canon(pref.fondos) || principal, porTarjeta: porTarjeta, dispAnotado: pref.dispAnotado || {}, cuadreInc: pref.cuadreInc || {} };
  }
  /** v2.5.7: "Cuenta: Ahorros BCR | Sobre: Ventas" / "Fuera de la app" (lo que la persona contestó a "¿de dónde vino esta plata?") */
  function leerDesde(m) {
    var s = String((m && m.desde) || '').trim();
    if (!s) return null;
    if (/^fuera/i.test(s)) return { tipo: 'fuera' };
    var mm = s.match(/^cuenta:\s*(.+?)\s*(?:\|\s*sobre:\s*(.+))?$/i);
    return mm ? { tipo: 'cuenta', cuenta: mm[1].trim(), sobre: (mm[2] || '').trim() } : null;
  }
  /** v2.9.0: compra de una tarjeta que no está en Cuentas (el lector deja "Tarjeta ••1234 no está en Cuentas") → '1234'; si no, '' */
  function tarjetaDesconocida(d, m) {
    if (!m || m.cuenta) return '';
    var x = String(m.nota || '').match(/Tarjeta\s*(?:••|\*+)?\s*(\d{4}) no est[aá] en Cuentas/i);
    if (!x) return '';
    return (d.cuentas || []).some(function (c) { return String(c.ultimos4 || '') === x[1]; }) ? '' : x[1];
  }
  /** ¿A qué cuenta de ahorro toca este movimiento? → { cuenta, signo, grupo } o null */
  function efectoCuenta(d, m, o) {
    if (esFamilia(m)) return null;   // v2.10.6: tarjeta de la familia (solo viajes)
    if (tarjetaDesconocida(d, m)) return null;   // v2.9.0: hasta saber de quién es la tarjeta, no toca ninguna cuenta
    if (m.cuenta && normNom(m.cuenta) === 'efectivo') return null;   // v2.10.0: gasto en efectivo (ya salió del banco al retirar)
    var cta = m.cuenta ? (d.cuentas || []).filter(function (c) { return normNom(c.nombre) === normNom(m.cuenta); })[0] : null;
    if (cta && !esCuentaReal(cta)) cta = null;
    if (m.tipo === 'Pago de tarjeta') return o.tarjetas ? { cuenta: o.tarjetas, signo: -1, grupo: 'pagos' } : null;
    if (m.tipo === 'Inversión') return o.fondos ? { cuenta: o.fondos, signo: -1, grupo: 'pagos' } : null;
    if (m.tipo === 'Retiro de fondo') return o.fondos ? { cuenta: o.fondos, signo: 1, grupo: 'entra' } : null;
    if (m.tipo !== 'Ingreso' && m.tipo !== 'Gasto') return null;   // tasa cero y transferencias propias no mueven la plata de ahorros
    if (cta && !esAhorro(cta)) return null;                        // compra o devolución en la tarjeta
    var n = cta ? cta.nombre : o.principal;
    return n ? { cuenta: n, signo: m.tipo === 'Ingreso' ? 1 : -1, grupo: m.tipo === 'Ingreso' ? 'entra' : 'sale' } : null;
  }
  /**
   * v2.19.1 (#68): ¿de qué cuenta de ahorros sale este gasto y cómo queda?
   *  m = { tipo, monto, moneda, cuenta, fecha, fila? } (fila = se está editando: no se cuenta la versión vieja)
   *  restar(c, moneda) → número a restar del saldo para mostrar el DISPONIBLE (sobres + reservado), o null si no aplica
   *  → { cuenta, moneda, antes, despues, negativo, disponible } o null (no es gasto, no toca ahorros, la cuenta no tiene saldo anotado,
   *    o la fecha es de antes del saldo anotado)
   */
  function quedaEnCuenta(d, o, m, restar) {
    if (!m || m.tipo !== 'Gasto') return null;
    var v = Math.max(0, Number(m.monto) || 0), mm = Object.assign({}, m, { monto: v });
    var e = efectoCuenta(d, mm, o || {}); if (!e || e.signo >= 0) return null;
    var c = (d.cuentas || []).filter(function (x) { return normNom(x.nombre) === normNom(e.cuenta); })[0];
    if (!c || !esAhorro(c) || !esCuentaReal(c)) return null;
    var mon = m.moneda === 'USD' ? 'USD' : 'CRC';
    var d2 = m.fila ? Object.assign({}, d, { movimientos: (d.movimientos || []).filter(function (x) { return x.fila !== m.fila; }) }) : d;
    var sc = saldoCuenta(d2, c, o); if (!sc.vivo) return null;
    var ds = new Date(sc.fecha), f = m.fecha ? new Date(m.fecha) : new Date();
    if (!isNaN(ds) && f < new Date(ds.getFullYear(), ds.getMonth(), ds.getDate() + 1)) return null;   // de antes del saldo anotado: no lo mueve
    var r = typeof restar === 'function' ? restar(c, mon) : null;
    var antes = sc[mon] - (r || 0), despues = antes - v;
    return { cuenta: c.nombre, moneda: mon, antes: antes, despues: despues, negativo: v > 0 && despues < -0.005, disponible: r !== null && r !== undefined };
  }
  // ---- v2.21.0 (#73): recordatorios de pago de servicios (teléfonos, luz, agua…)
  // Cada servicio se puede pagar desde el día `desde` de cada mes ("ciclo" = aaaa-mm en que empezó) hasta que se marca pagado.
  // cfg = { lista: [{ id, nombre, ico, desde, vence (día o null), cuenta, categoria, activo, inicio: 'aaaa-mm-dd' }], cadaDias, pagos: { 'id@aaaa-mm': { f, monto, moneda } } }
  var SERVICIOS_BASE = [
    { id: 'tel1', nombre: 'Mi teléfono', ico: '📱', desde: 26 }, { id: 'tel2', nombre: 'Teléfono de la hija', ico: '📱', desde: 26 },
    { id: 'internet', nombre: 'Internet', ico: '🌐', desde: 26 }, { id: 'luz', nombre: 'Luz', ico: '💡', desde: 3 }, { id: 'agua', nombre: 'Agua y basura', ico: '🚰', desde: 5 }];
  function dia0(f) { var d = new Date(f); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function diaDelMes(y, m, dia) { return new Date(y, m, Math.min(Math.max(1, dia | 0), new Date(y, m + 1, 0).getDate())); }
  function claveMes(f) { return f.getFullYear() + '-' + ('0' + (f.getMonth() + 1)).slice(-2); }
  /** Configuración con valores por defecto. Lo nuevo empieza a contar desde 7 días antes (así el ciclo que acaba de empezar también sale). */
  function serviciosConfig(cfg, hoy) {
    var h = dia0(hoy || new Date()), ini = isoDia(new Date(h.getFullYear(), h.getMonth(), h.getDate() - 7));
    var c = cfg && Array.isArray(cfg.lista) ? cfg : { lista: SERVICIOS_BASE.map(function (s) { return Object.assign({ vence: null, cuenta: '', categoria: 'Servicios', activo: true, inicio: ini }, s); }), cadaDias: 2, pagos: {} };
    return { lista: c.lista, cadaDias: Math.max(1, Math.min(7, Number(c.cadaDias) || 2)), pagos: c.pagos || {} };
  }
  /** Ciclo de un servicio para el día `hoy`: el que empezó el día `desde` más reciente (este mes o el anterior). */
  function cicloServicio(s, hoy) {
    var h = dia0(hoy), ini = diaDelMes(h.getFullYear(), h.getMonth(), s.desde);
    if (ini > h) ini = diaDelMes(h.getFullYear(), h.getMonth() - 1, s.desde);
    var sig = diaDelMes(ini.getFullYear(), ini.getMonth() + 1, s.desde);
    var vence = s.vence ? diaDelMes(ini.getFullYear(), ini.getMonth() + (Number(s.vence) >= Number(s.desde) ? 0 : 1), s.vence) : null;
    return { clave: claveMes(ini), inicio: ini, siguiente: sig, vence: vence };
  }
  /** Estado de cada servicio: pendiente (se puede pagar y no se ha marcado), pagado, o espera (todavía no empezó a contar). */
  function serviciosEstado(cfg, hoy) {
    var c = serviciosConfig(cfg, hoy), h = dia0(hoy || new Date()), DIA = 86400000;
    var lista = c.lista.filter(function (s) { return s.activo !== false && Number(s.desde) > 0; }).map(function (s) {
      var ci = cicloServicio(s, h), pago = c.pagos[s.id + '@' + ci.clave] || null;
      var mI = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s.inicio || '')), desdeIni = mI ? new Date(+mI[1], +mI[2] - 1, +mI[3]) : null;
      var estado = pago ? 'pagado' : desdeIni && ci.inicio < desdeIni ? 'espera' : 'pendiente';
      var dias = ci.vence ? Math.round((ci.vence - h) / DIA) : null, pasaron = Math.round((h - ci.inicio) / DIA);
      // anterior pagado (para "mes pasado")
      var ant = cicloServicio(s, new Date(ci.inicio.getFullYear(), ci.inicio.getMonth(), ci.inicio.getDate() - 1)), pAnt = c.pagos[s.id + '@' + ant.clave] || null;
      return { id: s.id, nombre: s.nombre, ico: s.ico || '🧾', desde: Number(s.desde), venceDia: s.vence ? Number(s.vence) : null, cuenta: s.cuenta || '', categoria: s.categoria || 'Servicios',
        estado: estado, ciclo: ci.clave, inicio: ci.inicio, siguiente: ci.siguiente, vence: ci.vence, dias: dias, pasaron: pasaron, pago: pago, anterior: pAnt,
        // aviso cada N días desde que se puede pagar, y siempre 1 día antes y el día que vence
        avisar: estado === 'pendiente' && (pasaron % c.cadaDias === 0 || dias === 1 || dias === 0) };
    });
    var orden = function (a, b) { return (a.dias === null ? 999 : a.dias) - (b.dias === null ? 999 : b.dias) || a.inicio - b.inicio; };
    var pend = lista.filter(function (x) { return x.estado === 'pendiente'; }).sort(orden);
    return { lista: lista, pendientes: pend, pagados: lista.filter(function (x) { return x.estado === 'pagado'; }), espera: lista.filter(function (x) { return x.estado === 'espera'; }), cadaDias: c.cadaDias };
  }
  /** Marca (o desmarca) pagado el ciclo de un servicio y borra pagos de hace más de 4 meses. Devuelve la cfg nueva. */
  function serviciosMarcar(cfg, id, ciclo, pago, hoy) {
    var c = serviciosConfig(cfg, hoy), pagos = Object.assign({}, c.pagos), h = dia0(hoy || new Date()), lim = claveMes(new Date(h.getFullYear(), h.getMonth() - 4, 1));
    if (pago) pagos[id + '@' + ciclo] = pago; else delete pagos[id + '@' + ciclo];
    Object.keys(pagos).forEach(function (k) { if (k.split('@')[1] < lim) delete pagos[k]; });
    return { lista: c.lista, cadaDias: c.cadaDias, pagos: pagos };
  }
  /** v2.5.6: ¿la transferencia entra o sale de la cuenta anotada? (por la descripción que pone el lector o la persona) */
  function entraTransferencia(m) { return /^\s*(entr[oó]|cr[eé]dito|sinpe de|dep[oó]sito|recib)/i.test(m.comercio || ''); }
  /**
   * Efectos de todos los movimientos en las cuentas de ahorro.
   *  - Transferencias entre tus cuentas: salen de una y entran a otra (se emparejan por monto, ±2 días).
   *  - Si a una cuenta le entra plata tuya y no se ve de dónde salió, se toma de la cuenta principal.
   *  - Un pago de tarjeta sale de la cuenta donde se ve la salida (o donde entró esa plata justo antes); si no, de la elegida en Ajustes.
   */
  function efectosCuentas(d, o) {
    var out = [], ctas = d.cuentas || [];
    var ahorro = function (n) { var c = n && ctas.filter(function (x) { return normNom(x.nombre) === normNom(n); })[0]; return c && esAhorro(c) && esCuentaReal(c) ? c.nombre : null; };
    var mon = function (m) { return m.moneda === 'USD' ? 'USD' : 'CRC'; };
    var ahorroTarjeta = function (n) { var c = n && ctas.filter(function (x) { return normNom(x.nombre) === normNom(n); })[0]; return c ? c.nombre : n; };
    var cerca = function (a, b) { return Math.abs(new Date(a.fecha) - new Date(b.fecha)) <= 2 * 86400000 && Math.abs((a.monto || 0) - (b.monto || 0)) < 0.01 && mon(a) === mon(b); };
    var movs = (d.movimientos || []).filter(function (m) { return m.fecha; });
    var trans = movs.filter(function (m) { return m.tipo === 'Transferencia'; }).map(function (m) {
      return { m: m, cuenta: ahorro(m.cuenta) || (m.cuenta && ctas.some(function (x) { return normNom(x.nombre) === normNom(m.cuenta); }) ? null : o.principal), entra: entraTransferencia(m), par: null, pago: null, desde: leerDesde(m) };
    }).filter(function (x) { return x.cuenta; });
    // v2.5.9: se empareja por cercanía (lo más cercano en tiempo primero), así dos operaciones iguales en días seguidos no se cruzan
    var dt = function (a, b) { return Math.abs(new Date(a.fecha) - new Date(b.fecha)); };
    var emparejar = function (izq, der, ok, unir) {
      var pares = [];
      izq.forEach(function (a) { der.forEach(function (b) { if (ok(a, b)) pares.push([dt(a.m || a, b.m || b), a, b]); }); });
      pares.sort(function (x, y) { return x[0] - y[0]; });
      pares.forEach(function (x) { unir(x[1], x[2]); });
    };
    emparejar(trans.filter(function (y) { return y.entra; }), trans.filter(function (y) { return !y.entra; }),
      function (a, b) { return a.cuenta !== b.cuenta && cerca(a.m, b.m); },
      function (a, b) { if (!a.par && !b.par) { a.par = b; b.par = a; } });   // salida ↔ entrada entre cuentas distintas
    var pagos = movs.filter(function (m) { return m.tipo === 'Pago de tarjeta'; }).map(function (m) { return { m: m, de: null }; });
    emparejar(pagos, trans.filter(function (y) { return !y.entra && !y.par; }), function (p, y) { return cerca(p.m, y.m); },
      function (p, y) { if (!p.de && !y.pago) { y.pago = p.m; p.de = { cuenta: y.cuenta, fecha: y.m.fecha }; } });   // el débito de la cuenta es el pago
    emparejar(pagos, trans.filter(function (y) { return y.entra; }), function (p, y) { return cerca(p.m, y.m); },
      function (p, y) { if (!p.de && !y.pago) { y.pago = p.m; p.de = { cuenta: y.cuenta, fecha: p.m.fecha }; } });   // la plata entró a esa cuenta para pagar
    pagos.forEach(function (x) {
      var p = x.m, de = x.de ? x.de.cuenta : (ahorro((o.porTarjeta || {})[ahorroTarjeta(p.cuenta)]) || o.tarjetas);
      if (de) out.push({ cuenta: de, signo: -1, grupo: 'pagos', mov: p, fecha: x.de ? x.de.fecha : p.fecha, monto: p.monto, moneda: mon(p) });
    });
    trans.forEach(function (x) {
      if (x.pago && !x.entra) return;   // la salida ya quedó como el pago de la tarjeta
      out.push({ cuenta: x.cuenta, signo: x.entra ? 1 : -1, grupo: 'transf', mov: x.m, fecha: x.m.fecha, monto: x.m.monto, moneda: mon(x.m) });
      if (!x.entra || x.par) return;
      // entró plata tuya sin ver de dónde: lo que contestaste a "¿de dónde vino?"; si no contestaste, de la principal
      if (x.desde && x.desde.tipo === 'fuera') return;
      var de = x.desde && x.desde.tipo === 'cuenta' ? ahorro(x.desde.cuenta) : o.principal;
      if (de && de !== x.cuenta) out.push({ cuenta: de, signo: -1, grupo: 'transf', mov: x.m, fecha: x.m.fecha, monto: x.m.monto, moneda: mon(x.m), texto: 'Pasó a ' + x.cuenta });
    });
    out.sinOrigen = trans.filter(function (x) { return x.entra && !x.par && !x.desde; }).map(function (x) { return { mov: x.m, cuenta: x.cuenta }; });
    movs.forEach(function (m) {
      if (m.tipo === 'Pago de tarjeta' || m.tipo === 'Transferencia') return;
      var e = efectoCuenta(d, m, o);
      if (e) out.push({ cuenta: e.cuenta, signo: e.signo, grupo: e.grupo, mov: m, fecha: m.fecha, monto: m.monto || 0, moneda: mon(m) });
    });
    if (o.prestamo && d.prestamo) (d.prestamo.pagos || []).forEach(function (p) {
      if (p.fecha && p.total) out.push({ cuenta: o.prestamo, signo: -1, grupo: 'pagos', pago: p, fecha: p.fecha, monto: p.total, moneda: 'CRC' });
    });
    return out;
  }
  /** Movimientos de una cuenta de ahorro (todas las fechas): [{ fecha, monto (con signo), moneda, grupo, mov | pago, texto? }] */
  function movsCuenta(d, c, o) {
    return efectosCuentas(d, o).filter(function (e) { return e.cuenta === c.nombre; }).map(function (e) {
      return { fecha: e.fecha, monto: e.signo * e.monto, moneda: e.moneda, grupo: e.grupo, mov: e.mov, pago: e.pago, texto: e.texto };
    }).sort(function (a, b) { return new Date(b.fecha) - new Date(a.fecha); });
  }
  /** Saldo vivo de una cuenta de ahorro: saldo anotado + lo que entra − lo que sale desde el día siguiente a la fecha del saldo. */
  function saldoCuenta(d, c, o) {
    var r = { CRC: c.saldoCRC || 0, USD: c.saldoUSD || 0, base: { CRC: c.saldoCRC || 0, USD: c.saldoUSD || 0 }, fecha: c.fechaSaldo || null, vivo: false,
      entra: { CRC: 0, USD: 0 }, sale: { CRC: 0, USD: 0 }, pagos: { CRC: 0, USD: 0 }, transf: { CRC: 0, USD: 0 }, nEntra: 0, nSale: 0, nPagos: 0, nTransf: 0 };
    var desde = c.fechaSaldo ? new Date(c.fechaSaldo) : null;
    if (!desde || isNaN(desde)) return r;
    r.vivo = true;
    var corte = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + 1);
    // v2.8.0: si lo que se anotó fue el DISPONIBLE (como en la app del banco), el total = disponible + lo que había en sobres ese día
    var dia = desde.getFullYear() + '-' + ('0' + (desde.getMonth() + 1)).slice(-2) + '-' + ('0' + desde.getDate()).slice(-2);
    var foto = o && (o.cuadreInc || {})[c.nombre]; if (foto && foto.dia !== dia) foto = null;   // v2.26.0 (#88)
    if (o && o.principal === c.nombre && (o.dispAnotado || {})[c.nombre] === dia && (c.moneda || 'CRC') === 'CRC') {
      r.dispBase = r.base.CRC; r.base.CRC = r.base.CRC + sobresAl(d, desde, o, foto);
    }
    var ini = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate()), quedan = foto ? bolsa(foto.mov) : null;
    movsCuenta(d, c, o).forEach(function (x) {
      var fx = new Date(x.fecha);
      if (fx < corte && !(quedan && fx >= ini && !sacar(quedan, claveMovCuenta(x)))) return;   // del día del cuadre: cuenta solo lo anotado después de cuadrar
      if (x.grupo === 'transf') { r.transf[x.moneda] += x.monto; r.nTransf++; return; }
      var k = x.grupo === 'entra' ? 'entra' : x.grupo === 'pagos' ? 'pagos' : 'sale';
      r[k][x.moneda] += Math.abs(x.monto);
      r[k === 'entra' ? 'nEntra' : k === 'pagos' ? 'nPagos' : 'nSale']++;
    });
    ['CRC', 'USD'].forEach(function (mon) { r[mon] = r.base[mon] + r.entra[mon] - r.sale[mon] - r.pagos[mon] + r.transf[mon]; });
    return r;
  }
  /** Todo lo que pasó en un sobre, del más viejo al más nuevo, con el saldo corrido. */
  function historialSobre(d, nombre) {
    var s = (d.sobres || []).filter(function (x) { return x.nombre === nombre; })[0];
    var an = analizarSobres(d), saldo = s ? (s.saldoInicial || 0) : 0, inicial = saldo;
    var lista = an.efectos.filter(function (e) { return e.sobre === nombre && e.fecha; }).map(function (e, i) { return Object.assign({ _i: i }, e); })
      .sort(function (a, b) { return new Date(a.fecha) - new Date(b.fecha) || a._i - b._i; });
    lista.forEach(function (e) { e.antes = saldo; saldo += e.monto; e.despues = saldo; });
    return { sobre: s, inicial: inicial, saldo: saldo, lista: lista, desde: an.desde };
  }
  /** Saldo de un sobre al final de cada uno de los últimos n meses (para el mini gráfico). */
  function saldosMensualesSobre(h, hoy, n) {
    var out = [];
    for (var k = n - 1; k >= 0; k--) {
      var fin = new Date(hoy.getFullYear(), hoy.getMonth() - k + 1, 1), v = h.inicial;
      if (h.desde && fin <= h.desde) { out.push({ mes: new Date(hoy.getFullYear(), hoy.getMonth() - k, 1), saldo: null }); continue; }   // antes de empezar los sobres: sin barra
      h.lista.forEach(function (e) { if (new Date(e.fecha) < fin) v = e.despues; });
      out.push({ mes: new Date(hoy.getFullYear(), hoy.getMonth() - k, 1), saldo: v });
    }
    return out;
  }
  var MESES_B = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  /**
   * Buscador que entiende: palabras (comercio, categoría…), meses ("octubre", "octubre 2025"), fechas ("15/10", "15/10/2025"),
   * montos (">20000", "<5000", "5000-10000", "=3500"). Devuelve { palabras, desde, hasta, min, max }.
   */
  function leerBusqueda(q, hoy) {
    var r = { palabras: [], desde: null, hasta: null, min: null, max: null };
    var num = function (s) { return leerNumero(s); };
    var partes = String(q || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim().split(/\s+/).filter(String);
    var anio = null;
    partes.forEach(function (w) { if (/^20\d\d$/.test(w)) anio = Number(w); });
    partes.forEach(function (w) {
      var mm;
      if (/^20\d\d$/.test(w)) return;
      var mi = MESES_B.indexOf(w === 'septiembre' ? 'setiembre' : w);
      if (mi >= 0) {
        var y = anio || (mi > hoy.getMonth() ? hoy.getFullYear() - 1 : hoy.getFullYear());
        r.desde = new Date(y, mi, 1); r.hasta = new Date(y, mi + 1, 1); return;
      }
      if ((mm = w.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/))) {
        var dd = Number(mm[1]), me = Number(mm[2]) - 1, yy = mm[3] ? Number(mm[3].length === 2 ? '20' + mm[3] : mm[3]) : (anio || hoy.getFullYear());
        if (!mm[3] && !anio && new Date(yy, me, dd) > hoy) yy--;
        r.desde = new Date(yy, me, dd); r.hasta = new Date(yy, me, dd + 1); return;
      }
      if ((mm = w.match(/^(>=?|<=?|=)([\d.,]+)$/))) {
        var v = num(mm[2]); if (v === null) return;
        if (mm[1][0] === '>') r.min = v; else if (mm[1][0] === '<') r.max = v; else { r.min = v - 0.5; r.max = v + 0.5; }
        return;
      }
      if ((mm = w.match(/^([\d.,]+)-([\d.,]+)$/))) { var a = num(mm[1]), b = num(mm[2]); if (a !== null && b !== null) { r.min = Math.min(a, b); r.max = Math.max(a, b); return; } }
      r.palabras.push(w);
    });
    return r;
  }
  function textoBusqueda(m) { return [m.comercio, m.lugar, m.categoria, m.cuenta, m.sobre, m.nota, m.tipo, m.para, m.division].join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function coincide(m, b) {
    var f = new Date(m.fecha);
    if (b.desde && f < b.desde) return false;
    if (b.hasta && f >= b.hasta) return false;
    if (b.min !== null && m.monto < b.min) return false;
    if (b.max !== null && m.monto > b.max) return false;
    if (b.palabras.length) { var t = textoBusqueda(m); for (var i = 0; i < b.palabras.length; i++) if (t.indexOf(b.palabras[i]) < 0) return false; }
    return true;
  }
  /** Rango de fechas de un período con nombre: hoy, ayer, semana, mes, pasado, 3m → [desde, hasta) */
  function rangoPeriodo(per, hoy) {
    var h = soloFecha(hoy), y = h.getFullYear(), mo = h.getMonth(), d = h.getDate();
    if (per === 'hoy') return [h, new Date(y, mo, d + 1)];
    if (per === 'ayer') return [new Date(y, mo, d - 1), h];
    if (per === 'semana') { var dw = (h.getDay() + 6) % 7; return [new Date(y, mo, d - dw), new Date(y, mo, d + 1)]; }
    if (per === 'mes') return [new Date(y, mo, 1), new Date(y, mo + 1, 1)];
    if (per === 'pasado') return [new Date(y, mo - 1, 1), new Date(y, mo, 1)];
    if (per === '3m') return [new Date(y, mo - 2, 1), new Date(y, mo + 1, 1)];
    return [null, null];
  }
  /** Último día de corte de la tarjeta (hoy o antes) */
  function ultimoCorte(c, hoy) {
    if (!c || !c.diaCorte) return null;
    var h = soloFecha(hoy), dia = Math.min(c.diaCorte, new Date(h.getFullYear(), h.getMonth() + 1, 0).getDate());
    var f = new Date(h.getFullYear(), h.getMonth(), dia);
    if (f > h) { var mp = new Date(h.getFullYear(), h.getMonth(), 0); f = new Date(mp.getFullYear(), mp.getMonth(), Math.min(c.diaCorte, mp.getDate())); }
    return f;
  }

  /**
   * v2.9.0 · Pagos de tarjeta de los próximos `ventana` días (para avisos y el correo).
   * CRC/USD = lo que toca pagar: la deuda de hoy sin las compras hechas después del último corte (esas van al siguiente estado de cuenta).
   * avisar = hoy es uno de los días elegidos (p. ej. [3,1,0]) y todavía queda algo por pagar (si ya pagaste, no avisa).
   */
  // ---------------- v2.19 (#70) · Compras en flotante al cierre del corte ----------------
  // Las compras de los últimos N días antes del corte (incluido el día del corte) el banco las cobra en el corte siguiente.
  // La fecha de compra NO cambia: solo el corte en que cuentan (Por pagar, avisos, súper de la casa). Deuda y disponible las cuentan ya.
  function flotantePrefs(d) { return (d && d.flotante) || (d && d.ajustes && d.ajustes.prefs && d.ajustes.prefs.flotante) || {}; }
  /** Clave estable de un movimiento (la misma que usa la app para "vistos") */
  function claveFlot(m) { return m.autorizacion ? 'a:' + m.autorizacion : 'f:' + m.fila + '|' + m.monto + '|' + String(m.fecha || '').slice(0, 10); }
  var FLOT_DEF = 3;
  /** Días en flotante de una tarjeta (0 = apagado; por defecto 3) */
  function diasFlotante(d, cuenta) {
    var p = flotantePrefs(d).dias || {}, v = p[normNom(cuenta)];
    if (v === undefined || v === null || v === '') v = flotantePrefs(d).todas;
    if (v === undefined || v === null || v === '') return FLOT_DEF;
    return Math.max(0, Math.min(5, Math.round(Number(v) || 0)));
  }
  function isoDia(dt) { return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); }
  function leerDia(s) { var x = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return x ? new Date(+x[1], +x[2] - 1, +x[3]) : null; }
  /** Día de corte que cierra el período donde cae `fecha` (el mismo día del corte cuenta en ese corte) */
  function finCorteDe(dia, fecha) {
    var h = soloFecha(fecha), c = diaDelMes(h.getFullYear(), h.getMonth(), dia);
    return h > c ? diaDelMes(h.getFullYear(), h.getMonth() + 1, dia) : c;
  }
  function corteSiguiente(dia, fin) { return diaDelMes(fin.getFullYear(), fin.getMonth() + 1, dia); }
  /**
   * En qué corte cuenta una compra (o devolución) de una tarjeta que corta el día `dia`.
   * { fin, natural, siguiente, flotante (va al corte siguiente), auto (lo decidió la app), forzado (lo eligió el usuario) }
   */
  function corteCompra(d, cuenta, dia, m) {
    var nat = finCorteDe(dia, new Date(m.fecha)), sig = corteSiguiente(dia, nat);
    var dias = diasFlotante(d, cuenta), falta = Math.round((nat - soloFecha(new Date(m.fecha))) / 86400000);
    var auto = dias > 0 && falta < dias && (m.tipo === 'Gasto' || m.tipo === 'Ingreso');
    var fin = auto ? sig : nat, fz = m.corteForzado || (flotantePrefs(d).forzar || {})[claveFlot(m)], forzado = false;
    if (fz) { var f = leerDia(fz); if (f && (f.getTime() === nat.getTime() || f.getTime() === sig.getTime())) { fin = f; forzado = true; } }
    return { fin: fin, natural: nat, siguiente: sig, flotante: fin.getTime() > nat.getTime(), auto: auto, forzado: forzado, dias: dias };
  }
  /** Compras recientes de una tarjeta que pasaron al corte siguiente (las del corte que corre o el que acaba de cerrar) */
  function flotantesTarjeta(d, cuenta, dia, hoy) {
    if (!dia) return [];
    var h = soloFecha(hoy), ult = finCorteDe(dia, h); if (ult > h) ult = diaDelMes(ult.getFullYear(), ult.getMonth() - 1, dia);
    var out = [];
    (d.movimientos || []).forEach(function (m) {
      if (!m.fecha || (m.tipo !== 'Gasto' && m.tipo !== 'Ingreso') || normNom(m.cuenta) !== normNom(cuenta)) return;
      var cc = corteCompra(d, cuenta, dia, m);
      if (cc.flotante && cc.natural >= ult) out.push({ mov: m, corte: cc });
    });
    return out.sort(function (a, b) { return new Date(a.mov.fecha) - new Date(b.mov.fecha); });
  }
  /** v2.10.0 · Lo que toca pagar de una tarjeta hoy: la deuda sin las compras que van a un corte después del último. v2.19: con compras en flotante. */
  function porPagarTarjeta(d, c, hoy) {
    var r2 = function (n) { return Math.round(n * 100) / 100; };
    var dt = deudaTarjeta(d, c), corte = ultimoCorte(c, hoy), finCorte = corte ? new Date(corte.getFullYear(), corte.getMonth(), corte.getDate() + 1) : null;
    var fs = c.fechaSaldo ? new Date(c.fechaSaldo) : null, finSaldo = fs && !isNaN(fs) ? new Date(fs.getFullYear(), fs.getMonth(), fs.getDate() + 1) : null;
    var nuevas = { CRC: 0, USD: 0 }, pagado = false, flot = { CRC: 0, USD: 0, n: 0 };
    (d.movimientos || []).forEach(function (m) {
      if (normNom(m.cuenta) !== normNom(c.nombre) || !m.fecha) return;
      var fm = new Date(m.fecha);
      if (m.tipo === 'Pago de tarjeta' && finCorte && fm >= finCorte) pagado = true;
      if (!(m.tipo === 'Gasto' || (m.tipo === 'Compra tasa cero' && !c.diaCorte)) || !finCorte || (finSaldo && fm < finSaldo)) return;
      var mon = m.moneda === 'USD' ? 'USD' : 'CRC';
      if (m.tipo === 'Gasto' && c.diaCorte) {
        var cc = corteCompra(d, c.nombre, c.diaCorte, m);
        if (cc.fin.getTime() > corte.getTime()) { nuevas[mon] += m.monto; if (cc.flotante && cc.natural.getTime() <= corte.getTime()) { flot[mon] += m.monto; flot.n++; } }
      } else if (fm >= finCorte) nuevas[mon] += m.monto;
    });
    var crc = dt.CRC > 0.004 ? Math.max(0, dt.CRC - nuevas.CRC) : dt.CRC, usd = dt.USD > 0.004 ? Math.max(0, dt.USD - nuevas.USD) : dt.USD;
    return { CRC: r2(crc), USD: r2(usd), deuda: { CRC: r2(dt.CRC), USD: r2(dt.USD) }, nuevas: { CRC: r2(nuevas.CRC), USD: r2(nuevas.USD) }, flotante: { CRC: r2(flot.CRC), USD: r2(flot.USD), n: flot.n }, pagado: pagado, corte: corte };
  }
  /**
   * v2.11.0 (#51) · Cuotas tasa cero que se cargan a la tarjeta el día del corte.
   * Cada cuota del plan (fecha = día de pago) se carga en el corte anterior a ese pago. Solo tarjetas con día de corte.
   * Devuelve [{ t, n, meses, corte (Date), cuota, moneda, tarjeta, aut }] de los cortes entre `desde` (excluido) y `hasta` (incluido).
   */
  function cuotasAlCorte(d, c, desde, hasta) {
    var out = [];
    if (!c || !c.diaCorte) return out;
    (d.tasaCero || []).forEach(function (t) {
      if (normNom(t.tarjeta) !== normNom(c.nombre)) return;
      planTasaCero(t, hasta).filas.forEach(function (f) {
        if (!f.fecha) return;
        var corte = ultimoCorte(c, f.fecha);
        if (!corte || (desde && corte <= soloFecha(desde)) || corte > soloFecha(hasta)) return;
        out.push({ t: t, n: f.n, meses: t.meses, corte: corte, cuota: Math.round(f.cuota * 100) / 100, moneda: t.moneda || 'CRC', tarjeta: c.nombre, aut: 'TC-' + (t.fila || normNom(t.descripcion).slice(0, 12)) + '-' + f.n });
      });
    });
    return out.sort(function (a, b) { return a.corte - b.corte; });
  }
  /** Lo que falta de las compras tasa cero de una tarjeta (no entra al pago de contado) y las cuotas del próximo corte */
  function saldoTasaCeroTarjeta(d, c, hoy) {
    var r = { CRC: 0, USD: 0, proximo: { CRC: 0, USD: 0 }, proxCorte: null, n: 0 };
    var cortadas = {};
    cuotasAlCorte(d, c, null, hoy).forEach(function (x) { cortadas[x.aut] = 1; });
    var sig = c && c.diaCorte ? (function () { var u = ultimoCorte(c, hoy); return u ? new Date(u.getFullYear(), u.getMonth() + 1, Math.min(c.diaCorte, new Date(u.getFullYear(), u.getMonth() + 2, 0).getDate())) : null; })() : null;
    (d.tasaCero || []).forEach(function (t) {
      if (!c || normNom(t.tarjeta) !== normNom(c.nombre)) return;
      var mon = t.moneda === 'USD' ? 'USD' : 'CRC', algo = false;
      planTasaCero(t, hoy).filas.forEach(function (f) {
        var k = 'TC-' + (t.fila || normNom(t.descripcion).slice(0, 12)) + '-' + f.n;
        if (c.diaCorte ? cortadas[k] : f.cobrada) return;
        r[mon] += f.cuota; algo = true;
        if (sig && f.fecha && ultimoCorte(c, f.fecha) && soloFecha(ultimoCorte(c, f.fecha)).getTime() === soloFecha(sig).getTime()) r.proximo[mon] += f.cuota;
      });
      if (algo) r.n++;
    });
    r.proxCorte = sig;
    return r;
  }
  // ---------------- v2.12.0 · Presupuesto (#53) ----------------
  function presuPrefs(d) { return (d && d.presupuesto) || (d && d.ajustes && d.ajustes.prefs && d.ajustes.prefs.presupuesto) || {}; }
  /** Período del presupuesto: mes calendario o período de salario (del último pago al día antes del siguiente) */
  function periodoPresupuesto(d, hoy, modo, cfgSalario, atras) {
    var h = soloFecha(hoy), ini, fin, nombre;
    atras = atras || 0;
    if (modo === 'salario' && cfgSalario && cfgSalario.frecuencia) {
      var fs = fechasSalario(cfgSalario, new Date(h.getTime() - 200 * 86400000), new Date(h.getTime() + 70 * 86400000));
      var i = -1; fs.forEach(function (f, k) { if (f <= h) i = k; });
      i -= atras;
      if (i >= 0 && fs[i + 1]) { ini = fs[i]; fin = new Date(fs[i + 1].getFullYear(), fs[i + 1].getMonth(), fs[i + 1].getDate() - 1); nombre = 'salario'; }
    }
    if (!ini) { ini = new Date(h.getFullYear(), h.getMonth() - atras, 1); fin = new Date(h.getFullYear(), h.getMonth() - atras + 1, 0); nombre = 'mes'; }
    var dias = Math.round((fin - ini) / 86400000) + 1, dia = Math.max(0, Math.min(dias, Math.round((h - ini) / 86400000) + 1));
    return { modo: nombre, ini: ini, fin: fin, dias: dias, dia: dia, pct: dias ? dia / dias : 1, faltan: Math.max(0, dias - dia), factor: nombre === 'mes' ? 1 : dias / 30.4375 };
  }
  // ---------------- v2.17 (#66): presupuesto por corte (ej. la tarjeta del súper de la casa, del 25 al 24) ----------------
  function cortesPrefs(d) { var p = (d && d.cortes) || (d && d.ajustes && d.ajustes.prefs && d.ajustes.prefs.cortes); return Array.isArray(p) ? p.filter(function (c) { return c && c.cuenta && c.on !== false; }) : []; }
  /** ¿Este movimiento es de la tarjeta de ese presupuesto por corte? */
  function esDeCorte(cfg, m) {
    if (!cfg || !m) return false;
    var k = String(cfg.cuenta || '');
    var u4 = (k.match(/^familia\s*••?\s*(\d{4})$/i) || [])[1];
    if (u4) return esFamilia(m) && familia4(m) === u4;
    return normNom(m.cuenta) === normNom(k);
  }
  /** El presupuesto por corte que manda sobre este movimiento (o null) */
  function corteDe(d, m) { var l = cortesPrefs(d); for (var i = 0; i < l.length; i++) if (esDeCorte(l[i], m)) return l[i]; return null; }
  function diaDelMes(y, mo, dia) { return new Date(y, mo, Math.min(dia, new Date(y, mo + 1, 0).getDate())); }
  /** Fechas del corte que contiene `hoy` (atras = cuántos cortes antes). Corta el día `dia`: va del día siguiente al corte anterior hasta el día del corte. */
  function periodoCorte(dia, hoy, atras) {
    var h = soloFecha(hoy), y = h.getFullYear(), mo = h.getMonth();
    var corteEste = diaDelMes(y, mo, dia);
    if (h > corteEste) mo += 1;            // ya cortó este mes → el corte que corre termina el mes que viene
    mo -= (atras || 0);
    var fin = diaDelMes(y, mo, dia), antes = diaDelMes(y, mo - 1, dia);
    var ini = new Date(antes.getFullYear(), antes.getMonth(), antes.getDate() + 1);
    var dias = Math.round((fin - ini) / 86400000) + 1;
    var diaN = atras ? dias : Math.max(1, Math.min(dias, Math.round((h - ini) / 86400000) + 1));
    return { ini: ini, fin: fin, dias: dias, dia: diaN, faltan: atras ? 0 : dias - diaN };
  }
  /** Gastado en un corte: compras (Gasto) de esa tarjeta entre ini y fin. Todo en colones (los $ al tipo de cambio). */
  function presupuestoCorte(d, cfg, hoy, atras) {
    var per = periodoCorte(Number(cfg.dia) || 1, hoy, atras), t0 = per.ini.getTime(), t1 = per.fin.getTime() + 86400000;
    var compras = [], gastado = 0, porDia = [], brutas = 0, devol = 0, estimado = 0;
    for (var i = 0; i < per.dias; i++) porDia.push(0);
    var finT = per.fin.getTime(), dia = Number(cfg.dia) || 1, nFlot = 0, flotM = 0;
    (d.movimientos || []).forEach(function (m) {
      if (!m.fecha || (m.tipo !== 'Gasto' && m.tipo !== 'Ingreso') || !esDeCorte(cfg, m)) return;   // v2.18: Ingreso = devolución / crédito (resta)
      var t = new Date(m.fecha).getTime(); if (t < t0 - 40 * 86400000 || t >= t1 + 40 * 86400000) return;
      var cc = corteCompra(d, cfg.cuenta, dia, m);   // v2.19 (#70): cuenta en el corte que le toca (las de los últimos días pasan al siguiente)
      if (cc.fin.getTime() !== finT) return;
      var v = enCRC(d, m.monto, m.moneda) * (m.tipo === 'Ingreso' ? -1 : 1);
      if (v < 0) devol -= v; else brutas += v;
      if (/monto estimado|IVA estimado/i.test(m.nota || '')) estimado += v;
      if (cc.flotante) { nFlot++; flotM += v; }
      gastado += v; compras.push({ mov: m, monto: v, devolucion: v < 0, flotante: cc.flotante, corte: cc });
      var k = Math.max(0, Math.floor((soloFecha(new Date(m.fecha)) - per.ini) / 86400000)); if (k < per.dias) porDia[k] += v;
    });
    compras.sort(function (a, b) { return new Date(b.mov.fecha) - new Date(a.mov.fecha); });
    var monto = Number(cfg.monto) || 0, quedan = monto - gastado, acum = 0;
    var serie = porDia.slice(0, per.dia).map(function (v) { acum += v; return acum; });
    var ideal = monto * per.dia / per.dias;
    return {
      cfg: cfg, periodo: per, gastado: gastado, monto: monto, flotantes: { n: nFlot, monto: flotM }, brutas: brutas, devoluciones: devol, estimado: estimado, quedan: quedan, pct: monto ? gastado / monto : 0, compras: compras, n: compras.length,
      promedio: per.dia ? Math.round(gastado / per.dia) : 0, porDia: Math.floor(per.faltan > 0 ? Math.max(0, quedan) / per.faltan : Math.max(0, quedan)),
      serie: serie, ideal: ideal, ritmo: Math.round(ideal - gastado),   // > 0: van por debajo del ritmo ideal
      estado: !monto ? 'bien' : gastado > monto + 0.001 ? 'pasado' : gastado / monto >= 0.8 ? 'alerta' : (gastado / monto > per.dia / per.dias + 0.10 && gastado / monto >= 0.5) ? 'rapido' : 'bien'
    };
  }
  /** Cortes anteriores (1..n) */
  function historialCorte(d, cfg, hoy, n) {
    var out = [];
    for (var a = 1; a <= (n || 6); a++) {
      var r = presupuestoCorte(d, cfg, hoy, a);
      out.push({ atras: a, periodo: r.periodo, gastado: r.gastado, monto: r.monto, n: r.n, pct: r.pct });
    }
    return out;
  }

  /** ¿Cuenta este movimiento en el presupuesto? Devuelve la categoría ('' = no cuenta) */
  function categoriaPresupuesto(d, m) {
    if (!m || m.tipo !== 'Gasto' || m.para || efectivoPropioViaje(m)) return '';
    var co = corteDe(d, m);   // v2.17 (#66): la tarjeta con presupuesto por corte va aparte (salvo que diga "contar en mi presupuesto del mes")
    if (co && !co.enMes) return '';
    var mk = marcaViaje(m);
    if (mk.efectivo) return '';
    if ((d.viajes || []).some(function (v) { return enViaje(v, m); })) return '';   // lo del viaje cuenta solo en el viaje
    if (esFamilia(m)) {
      var x = familiaPrefs(d)[familia4(m)], pr = x && x.presu;
      if (!pr) return co ? (m.categoria || 'Sin categoría') : '';
      return pr === '*' ? (m.categoria || 'Sin categoría') : pr;
    }
    return m.categoria || 'Sin categoría';
  }
  function enCRC(d, monto, moneda) { return moneda === 'USD' ? monto * (d.tipoCambio || 1) : monto; }
  /**
   * Presupuesto del período. o = { modo, salario (cfg), atras (0 = actual, 1 = el anterior) }
   * Todo en colones (los dólares se pasan al tipo de cambio).
   */
  function presupuesto(d, hoy, o) {
    o = o || {};
    var pp = presuPrefs(d), per = periodoPresupuesto(d, hoy, o.modo || pp.modo || 'mes', o.salario, o.atras), lim = pp.limites || {};
    var cats = {}, t0 = per.ini.getTime(), t1 = per.fin.getTime() + 86400000;
    (d.movimientos || []).forEach(function (m) {
      if (!m.fecha) return;
      var t = new Date(m.fecha).getTime(); if (t < t0 || t >= t1) return;
      var cat = categoriaPresupuesto(d, m); if (!cat) return;
      var c = cats[cat] = cats[cat] || { cat: cat, gastado: 0, n: 0, compras: [], porPersona: {} };
      var v = enCRC(d, miParte(m), m.moneda), per1 = esFamilia(m) ? personaFamilia(d, familia4(m)) : '', k = esEfectivo(m.cuenta) ? 'Efectivo' : m.cuenta;
      c.gastado += v; c.n++; c.compras.push({ mov: m, monto: v, persona: per1 });
      var pe = c.porPersona[per1] = c.porPersona[per1] || { persona: per1, monto: 0, tarjetas: {} };
      pe.monto += v; pe.tarjetas[k] = (pe.tarjetas[k] || 0) + v;
    });
    var lista = [], sin = { monto: 0, cats: [] }, total = { limite: 0, gastado: 0 };
    Object.keys(lim).forEach(function (k) { if (lim[k] > 0 && !cats[k]) cats[k] = { cat: k, gastado: 0, n: 0, compras: [], porPersona: {} }; });
    Object.keys(cats).forEach(function (k) {
      var c = cats[k], l = lim[k] > 0 ? lim[k] * per.factor : 0;
      c.compras.sort(function (a, b) { return new Date(b.mov.fecha) - new Date(a.mov.fecha); });
      if (!l) { sin.monto += c.gastado; sin.cats.push(c); return; }
      c.limite = l; c.pct = c.gastado / l; c.quedan = l - c.gastado;
      c.estado = c.pct > 1.0001 ? 'pasado' : (c.pct > per.pct + 0.10 && c.pct >= 0.5) ? 'rapido' : 'bien';
      total.limite += l; total.gastado += c.gastado; lista.push(c);
    });
    lista.sort(function (a, b) { return b.pct - a.pct; });
    sin.cats.sort(function (a, b) { return b.gastado - a.gastado; });
    total.pct = total.limite ? total.gastado / total.limite : 0; total.quedan = total.limite - total.gastado;
    total.estado = total.pct > 1.0001 ? 'pasado' : (total.pct > per.pct + 0.10 && total.pct >= 0.5) ? 'rapido' : 'bien';
    total.porDia = per.faltan > 0 ? Math.max(0, total.quedan) / per.faltan : Math.max(0, total.quedan);
    // inversión: aportes − retiros del período, por fondo
    var metas = pp.inv || {}, inv = [], invT = { meta: 0, aportado: 0 };
    (d.fondos || []).forEach(function (f) {
      var meta = (metas[f.nombre] || 0) * per.factor, ap = 0;
      (d.movimientos || []).forEach(function (m) {
        if ((m.tipo !== 'Inversión' && m.tipo !== 'Retiro de fondo') || m.subcuenta !== f.nombre || !m.fecha) return;
        var t = new Date(m.fecha).getTime(); if (t < t0 || t >= t1) return;
        ap += (m.tipo === 'Inversión' ? 1 : -1) * m.monto;
      });
      if (!meta && !ap) return;
      var mon = f.moneda || 'CRC';
      inv.push({ nombre: f.nombre, moneda: mon, meta: meta, aportado: ap, pct: meta ? ap / meta : 0, cumplida: meta > 0 && ap >= meta - 0.004, faltan: Math.max(0, meta - ap) });
      invT.meta += enCRC(d, meta, mon); invT.aportado += enCRC(d, ap, mon);
    });
    invT.pct = invT.meta ? invT.aportado / invT.meta : 0;
    return { periodo: per, cats: lista, sin: sin, total: total, inversion: inv, invTotal: invT, hayLimites: lista.length > 0, hayMetas: inv.some(function (x) { return x.meta > 0; }) };
  }
  /** Promedio mensual por categoría de los últimos n meses completos (para sugerir límites) */
  function promediosPresupuesto(d, hoy, n) {
    n = n || 3;
    var h = soloFecha(hoy), ini = new Date(h.getFullYear(), h.getMonth() - n, 1).getTime(), fin = new Date(h.getFullYear(), h.getMonth(), 1).getTime(), r = { cats: {}, inv: {}, salario: 0, meses: n };
    (d.movimientos || []).forEach(function (m) {
      if (!m.fecha) return;
      var t = new Date(m.fecha).getTime(); if (t < ini || t >= fin) return;
      var cat = categoriaPresupuesto(d, m);
      if (cat) r.cats[cat] = (r.cats[cat] || 0) + enCRC(d, miParte(m), m.moneda) / n;
      if ((m.tipo === 'Inversión' || m.tipo === 'Retiro de fondo') && m.subcuenta) r.inv[m.subcuenta] = (r.inv[m.subcuenta] || 0) + (m.tipo === 'Inversión' ? 1 : -1) * m.monto / n;
      if (esSalario(m)) r.salario += enCRC(d, m.monto, m.moneda) / n;
    });
    return r;
  }
  /** Lo que queda libre al mes: salario − sobres − cuotas tasa cero − préstamo − meta de inversión (sin restar doble lo que ya va por un sobre) */
  function librePresupuesto(d, hoy) {
    var pp = presuPrefs(d), pr = promediosPresupuesto(d, hoy, 3), esp = d.sobreEspecial || {}, res = resumenMes(d, hoy);
    // v2.13.0 (#55): con salario semanal/bisemanal, un mes "normal" = pago × 52 ÷ 12 o × 26 ÷ 12 (los meses de 3 pagos no inflan el promedio)
    var cfg = d.salario || (d.ajustes && d.ajustes.prefs && d.ajustes.prefs.salario) || null;
    var porMes = cfg && cfg.frecuencia ? ({ semanal: 52 / 12, bisemanal: 26 / 12, quincenal: 2, mensual: 1 })[cfg.frecuencia] : 0;
    var salario = 0, comoSalario = 'promedio';
    if (porMes) {
      var pago = Number(cfg.monto) || 0;
      if (!pago) {   // sin monto configurado: promedio de cada pago de los últimos 3 meses
        var tot = 0, n = 0, ini = new Date(hoy.getFullYear(), hoy.getMonth() - 3, 1).getTime();
        (d.movimientos || []).forEach(function (m) { if (esSalario(m) && m.fecha && new Date(m.fecha).getTime() >= ini) { tot += enCRC(d, m.monto, m.moneda); n++; } });
        pago = n ? tot / n : 0;
      }
      if (pago) { salario = pago * porMes; comoSalario = cfg.frecuencia; }
    }
    if (!salario) salario = pr.salario;
    if (!salario) (d.movimientos || []).forEach(function (m) { if (esSalario(m) && enMes(m.fecha, hoy)) salario += enCRC(d, m.monto, m.moneda); });
    var sob = 0, haySobreTC = false, haySobrePr = false, haySobreInv = false;
    (d.sobres || []).forEach(function (s) {
      var a = s.asignado || 0;
      if (s.nombre === esp.tasaCero) { haySobreTC = true; if (s.asignadoAuto) a = res.cuotasTC[s.moneda] || 0; }
      if (s.nombre === esp.prestamo) haySobrePr = true;
      if (/inversi|fondo/i.test(s.nombre) && a > 0) haySobreInv = true;
      sob += enCRC(d, a, s.moneda);
    });
    var tc = haySobreTC ? 0 : enCRC(d, res.cuotasTC.CRC, 'CRC') + enCRC(d, res.cuotasTC.USD, 'USD');
    var prest = haySobrePr || !d.prestamo || !d.prestamo.estimado ? 0 : (d.prestamo.estimado.total || 0);
    var inv = 0; (d.fondos || []).forEach(function (f) { inv += enCRC(d, (pp.inv || {})[f.nombre] || 0, f.moneda || 'CRC'); });
    var invResta = haySobreInv ? 0 : inv;
    var limites = 0; Object.keys(pp.limites || {}).forEach(function (k) { limites += pp.limites[k] || 0; });
    var libre = salario - sob - tc - prest - invResta;
    return { salario: salario, comoSalario: comoSalario, sobres: sob, tasaCero: tc, prestamo: prest, inversion: inv, inversionEnSobre: haySobreInv, libre: libre, limites: limites, caben: !salario || limites <= libre + 0.5 };
  }
  function pagosProximos(d, hoy, diasAviso, ventana) {
    diasAviso = diasAviso && diasAviso.length ? diasAviso : [3, 1, 0]; ventana = ventana === undefined ? 7 : ventana;
    var out = [];
    (d.cuentas || []).forEach(function (c) {
      if (!c.activa || c.tipo !== 'Tarjeta de crédito' || !c.diaPago) return;
      var f = proximaFecha(c.diaPago, hoy), dias = diasEntre(hoy, f);
      if (dias < 0 || dias > ventana) return;
      var pp = porPagarTarjeta(d, c, hoy), debe = pp.CRC > 0.004 || pp.USD > 0.004;
      out.push({ nombre: c.nombre, ultimos4: c.ultimos4 || '', dias: dias, fecha: f.toISOString(), CRC: pp.CRC, USD: pp.USD, deuda: pp.deuda,
        pagado: pp.pagado && !debe, debe: debe, avisar: debe && diasAviso.indexOf(dias) >= 0 });
    });
    return out.sort(function (a, b) { return a.dias - b.dias; });
  }

  function pct(n, dec) { return n === null || n === undefined ? '—' : (n * 100).toFixed(dec === undefined ? 2 : dec).replace('.', ',') + '%'; }

  return {
    claveSobre: claveSobre, claveMes: claveMes, enMes: enMes, sumarMeses: sumarMeses, mesesCompletos: mesesCompletos, diasEntre: diasEntre,
    proximaFecha: proximaFecha, estadoTasaCero: estadoTasaCero, cuotaEnMes: cuotaEnMes, resumenMes: resumenMes,
    sobres: sobres, dinero: dinero, leerNumero: leerNumero, pct: pct, NO_GASTO: NO_GASTO,
    amortizar: amortizar, cuotaNivelada: cuotaNivelada, planTasaCero: planTasaCero, abonosEnMes: abonosEnMes, tipoAbono: tipoAbono, cuentaTasaCero: cuentaTasaCero,
    esTarjeta: esTarjeta, sentidoSobre: sentidoSobre, analizarSobres: analizarSobres, saldosSobres: saldosSobres, reparto: reparto,
    fotoCuadre: fotoCuadre, fotoTarjeta: fotoTarjeta, usarPrefs: usarPrefs, fondos: fondos, sugerirSubcuenta: sugerirSubcuenta, deudaTarjeta: deudaTarjeta, meDeben: meDeben, division: division, miParte: miParte, partesIguales: partesIguales, deudasDe: deudasDe, divInfo: divInfo, divJson: divJson, nombreCobro: nombreCobro, cuentasGrupo: cuentasGrupo, mesIso: mesIso, planPago: planPago, abonadoDe: abonado, restoDe: restoDe, esCobro: esCobro, esSobreReal: esSobreReal, esCuentaReal: esCuentaReal, TIPO_SACAR: TIPO_SACAR, TIPO_METER: TIPO_METER, esSacarMeter: esSacarMeter, esCompraTarjeta: esCompraTarjeta, sobresAl: sobresAl, esAhorro: esAhorro, origenes: origenes, efectoCuenta: efectoCuenta, quedaEnCuenta: quedaEnCuenta, SERVICIOS_BASE: SERVICIOS_BASE, serviciosConfig: serviciosConfig, cicloServicio: cicloServicio, serviciosEstado: serviciosEstado, serviciosMarcar: serviciosMarcar, movsCuenta: movsCuenta, efectosCuentas: efectosCuentas, normNom: normNom, leerDesde: leerDesde, entraTransferencia: entraTransferencia, saldoCuenta: saldoCuenta, historialSobre: historialSobre, saldosMensualesSobre: saldosMensualesSobre, leerBusqueda: leerBusqueda, coincide: coincide, rangoPeriodo: rangoPeriodo, ultimoCorte: ultimoCorte, presupuesto: presupuesto, periodoPresupuesto: periodoPresupuesto, cortesPrefs: cortesPrefs, esDeCorte: esDeCorte, corteDe: corteDe, periodoCorte: periodoCorte, presupuestoCorte: presupuestoCorte, historialCorte: historialCorte, categoriaPresupuesto: categoriaPresupuesto, promediosPresupuesto: promediosPresupuesto, librePresupuesto: librePresupuesto, cuotasAlCorte: cuotasAlCorte, saldoTasaCeroTarjeta: saldoTasaCeroTarjeta, pagosProximos: pagosProximos, porPagarTarjeta: porPagarTarjeta, flotantePrefs: flotantePrefs, claveFlot: claveFlot, diasFlotante: diasFlotante, corteCompra: corteCompra, flotantesTarjeta: flotantesTarjeta, finCorteDe: finCorteDe, corteSiguiente: corteSiguiente, isoDia: isoDia, FLOT_DEF: FLOT_DEF, tarjetaDesconocida: tarjetaDesconocida, fechasSalario: fechasSalario, esSalario: esSalario, viaje: viaje, enViaje: enViaje, categoriaViaje: categoriaViaje, marcaViaje: marcaViaje, esEfectivo: esEfectivo, esFamilia: esFamilia, efectivoPropioViaje: efectivoPropioViaje, familia4: familia4, personaFamilia: personaFamilia, familiaPrefs: familiaPrefs, SIN_FAMILIA: SIN_FAMILIA, CATS_VIAJE: CATS_VIAJE, aMoneda: aMoneda
  };
})();
if (typeof module !== 'undefined') module.exports = Calc;
