// Generador nativo de Imagen HD (PNG) y PDF real (PDF 1.4) para Notas de Venta, Cotizaciones y Reposiciones
// Diseño Corporativo Ejecutivo Navy (#0B2241) + Naranja Rivero (#FF8C00)
// Cero dependencias externas: compatible con Chrome, Edge, Safari, Android PWA, iOS y WhatsApp Web/Móvil.

const NAVY = '#0B2241';
const ORANGE = '#FF8C00';
const GOLD_BAR = '#F59E0B';
const ICE_BG = '#F4F7FA';
const BORDER_GRAY = '#CBD5E1';

function formatBs(val) {
  const num = Number(val) || 0;
  return num.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getWarehouseLabel(src) {
  if (src === 'TIENDA') return 'TIENDA';
  if (src === 'CASA CUBANO') return 'C. CUBANO';
  return 'ALMACÉN';
}

function formatItemQtyDisplay(it) {
  if (it.sale_mode === 'CAJA') return String(it.units_per_box || 1);
  const isDoc = /^DOC/i.test(String(it.unit_med || '').trim());
  const q = Number(it.quantity || 0);
  if (isDoc) {
    const qFmt = q.toLocaleString('es-BO', { maximumFractionDigits: 2 });
    const pcs = Math.round(q * 12);
    if (it.sale_mode === 'UNIDAD_SUELTA' || !Number.isInteger(q)) {
      return `${qFmt} (${pcs}u)`;
    }
    return qFmt;
  }
  return q.toLocaleString('es-BO', { maximumFractionDigits: 2 });
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx, text, maxWidth) {
  const str = String(text || '').trim();
  if (!str) return [''];
  const words = str.split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawSlantedPill(ctx, x, y, w, h, skew, radius) {
  ctx.beginPath();
  ctx.moveTo(x + skew + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w - 2, y + radius);
  ctx.lineTo(x + w - skew + 2, y + h - radius);
  ctx.quadraticCurveTo(x + w - skew, y + h, x + w - skew - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x + 2, y + h - radius);
  ctx.lineTo(x + skew - 2, y + radius);
  ctx.quadraticCurveTo(x + skew, y, x + skew + radius, y);
  ctx.closePath();
}

// Crisp mini vector icons drawn directly on canvas (no unicode emoji!)
function drawMiniIcon(ctx, type, cx, cy, color = NAVY) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'user') {
    ctx.beginPath();
    ctx.arc(cx, cy - 3.2, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy + 5.5, 5, Math.PI * 1.12, Math.PI * 1.88);
    ctx.fill();
  } else if (type === 'pin') {
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 4.2, Math.PI, 0, false);
    ctx.lineTo(cx, cy + 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 1.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'bolt') {
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 5.5);
    ctx.lineTo(cx - 3.5, cy + 0.8);
    ctx.lineTo(cx + 0.2, cy + 0.8);
    ctx.lineTo(cx - 1.2, cy + 5.8);
    ctx.lineTo(cx + 3.8, cy - 0.8);
    ctx.lineTo(cx + 0.2, cy - 0.8);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'calendar') {
    drawRoundedRect(ctx, cx - 5, cy - 4.5, 10, 9.5, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 1.5);
    ctx.lineTo(cx + 5, cy - 1.5);
    ctx.moveTo(cx - 2.5, cy - 6);
    ctx.lineTo(cx - 2.5, cy - 3.5);
    ctx.moveTo(cx + 2.5, cy - 6);
    ctx.lineTo(cx + 2.5, cy - 3.5);
    ctx.stroke();
  } else if (type === 'check') {
    ctx.beginPath();
    ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(cx - 2.4, cy + 0.2);
    ctx.lineTo(cx - 0.5, cy + 2.2);
    ctx.lineTo(cx + 2.8, cy - 2);
    ctx.stroke();
  } else if (type === 'phone') {
    ctx.beginPath();
    ctx.moveTo(cx - 3.5, cy - 4.5);
    ctx.quadraticCurveTo(cx - 5, cy, cx - 0.5, cy + 4.2);
    ctx.quadraticCurveTo(cx + 2.5, cy + 6, cx + 4.5, cy + 3.5);
    ctx.lineTo(cx + 2.5, cy + 1.5);
    ctx.lineTo(cx + 1, cy + 2.5);
    ctx.quadraticCurveTo(cx - 1.5, cy + 1, cx - 2.2, cy - 1.2);
    ctx.lineTo(cx - 1.2, cy - 2.5);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'truck') {
    drawRoundedRect(ctx, cx - 5.5, cy - 3.5, 7.5, 5.8, 1.2);
    ctx.fill();
    ctx.fillRect(cx + 2, cy - 1.5, 3.5, 3.8);
    ctx.beginPath();
    ctx.arc(cx - 3, cy + 3.5, 1.6, 0, Math.PI * 2);
    ctx.arc(cx + 3.3, cy + 3.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function getExportFileBaseName(note) {
  const isRestock = note?.note_type === 'REPOSICION_TIENDA' || String(note?.note_code || '').startsWith('REP-');
  const isQuote = note?.note_type === 'COTIZACION' || note?.status === 'COTIZACION' || String(note?.note_code || '').startsWith('COT-');
  const prefix = isRestock ? 'Reposicion' : isQuote ? 'Cotizacion' : 'Nota_Venta';
  const cleanCode = String(note?.note_code || 'DOC').replace(/[^A-Za-z0-9_-]/g, '');
  const cleanClient = String(note?.customer_name || '')
    .trim()
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 22);
  return cleanClient ? `${prefix}_${cleanCode}_${cleanClient}` : `${prefix}_${cleanCode}`;
}

export async function renderNoteToCanvas(note) {
  const isRestock = note?.note_type === 'REPOSICION_TIENDA' || String(note?.note_code || '').startsWith('REP-');
  const isQuote = !isRestock && (note?.note_type === 'COTIZACION' || note?.status === 'COTIZACION' || String(note?.note_code || '').startsWith('COT-'));

  const docTitle = isRestock
    ? 'GUÍA DE REPOSICIÓN'
    : isQuote
      ? 'COTIZACIÓN / PROFORMA'
      : 'NOTA DE VENTA';

  const items = Array.isArray(note?.items) ? note.items : [];
  const payments = Array.isArray(note?.payments) ? note.payments : [];
  const totalBoxes = note?.total_boxes !== undefined && note?.total_boxes !== null
    ? Number(note.total_boxes)
    : items.reduce((acc, c) => acc + (c.sale_mode === 'CAJA' ? Number(c.boxes_count || 0) : 0), 0);

  const logoImg = await loadImage('/logo-importadora-rivero.png');

  // Logical width: 960px, rendered at 2x Retina (1920px wide)
  const W = 960;
  const PAD = 32;
  const CONTENT_W = W - PAD * 2;
  const SCALE = 2;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = '800 12.5px Inter, Segoe UI, Arial, sans-serif';

  const cols = isRestock
    ? [
        { key: 'boxes', label: 'CANT. CAJAS', w: 96, align: 'center' },
        { key: 'qty', label: 'U / CAJA', w: 92, align: 'center' },
        { key: 'desc', label: 'DETALLE DEL PRODUCTO', w: 416, align: 'left' },
        { key: 'sku', label: 'CÓDIGO', w: 162, align: 'center' },
        { key: 'wh', label: 'ALISTAR EN', w: 130, align: 'center' }
      ]
    : [
        { key: 'boxes', label: 'CAJAS', w: 66, align: 'center' },
        { key: 'qty', label: 'CANT. UNI.', w: 74, align: 'center' },
        { key: 'unit', label: 'UN/MED', w: 58, align: 'center' },
        { key: 'desc', label: 'DETALLE DEL PRODUCTO', w: 266, align: 'left' },
        { key: 'sku', label: 'CÓDIGO', w: 118, align: 'center' },
        { key: 'price', label: 'PRECIO (Bs)', w: 98, align: 'right' },
        { key: 'sub', label: 'SUBTOTAL (Bs)', w: 110, align: 'right' },
        { key: 'wh', label: 'ALISTAR EN', w: 106, align: 'center' }
      ];

  const descCol = cols.find(c => c.key === 'desc');
  const itemMetrics = items.map(it => {
    const lines = wrapText(mctx, it.description || '-', descCol.w - 20);
    const rowH = Math.max(38, lines.length * 17 + 16);
    return { it, lines, rowH };
  });

  const hasCustomDeliveryDate = !isRestock && Boolean(note?.delivery_date && note?.date && note.delivery_date !== note.date);
  const headerH = 82;
  const metaH = isRestock ? 74 : (hasCustomDeliveryDate ? 124 : 102);
  const tableHeaderH = 40;
  const tableRowsH = itemMetrics.reduce((sum, r) => sum + r.rowH, 0) || 42;
  const tableFooterH = 44;
  const bottomBoxH = isRestock
    ? 124
    : isQuote
      ? 136
      : Math.max(158, 76 + Math.max(1, payments.length) * 23 + (note?.notes ? 22 : 0));
  const signaturesH = 66;
  const footerBarH = 42;

  const H = PAD + headerH + 18 + metaH + 16 + tableHeaderH + tableRowsH + tableFooterH + 18 + bottomBoxH + 20 + signaturesH + 14 + footerBarH;

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);

  // Pure white base
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Subtle geometric diagonal ribbons (like reference corporate design)
  ctx.save();
  ctx.fillStyle = 'rgba(11, 34, 65, 0.04)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(130, 0);
  ctx.lineTo(0, 145);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(W - 140, H - footerBarH);
  ctx.lineTo(W, H - footerBarH - 180);
  ctx.lineTo(W, H - footerBarH);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  let y = PAD;

  // ==================== 1. HEADER CORPORATIVO ====================
  const logoPillX = PAD;
  const logoPillY = y + 1;
  const logoPillW = 218;
  const logoPillH = 68;

  // Fondo oscuro redondeado estilo pastilla con borde dorado (como el logo corporativo Rivero)
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  drawRoundedRect(ctx, logoPillX, logoPillY, logoPillW, logoPillH, 18);
  ctx.fillStyle = '#0E1015';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, logoPillX, logoPillY, logoPillW, logoPillH, 18);
  ctx.strokeStyle = '#9A5B13';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (logoImg) {
    // Recortar automáticamente los márgenes transparentes del PNG (1121x1403) para que el logo salga GRANDE y nítido
    const tmp = document.createElement('canvas');
    tmp.width = logoImg.width;
    tmp.height = logoImg.height;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(logoImg, 0, 0);
    let sx = 0;
    let sy = 0;
    let sw = logoImg.width;
    let sh = logoImg.height;
    try {
      const imgData = tctx.getImageData(0, 0, tmp.width, tmp.height).data;
      let minX = tmp.width;
      let minY = tmp.height;
      let maxX = 0;
      let maxY = 0;
      for (let py = 0; py < tmp.height; py += 2) {
        const rowOff = py * tmp.width * 4;
        for (let px = 0; px < tmp.width; px += 2) {
          if (imgData[rowOff + px * 4 + 3] > 16) {
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
        }
      }
      if (maxX > minX && maxY > minY) {
        sx = Math.max(0, minX - 4);
        sy = Math.max(0, minY - 4);
        sw = Math.min(tmp.width - sx, (maxX - minX) + 8);
        sh = Math.min(tmp.height - sy, (maxY - minY) + 8);
      }
    } catch {
      // fallback full image
    }

    const innerPadX = 12;
    const innerPadY = 8;
    const maxLogoW = logoPillW - innerPadX * 2;
    const maxLogoH = logoPillH - innerPadY * 2;
    const ratio = Math.min(maxLogoW / sw, maxLogoH / sh);
    const drawW = sw * ratio;
    const drawH = sh * ratio;
    const drawX = logoPillX + (logoPillW - drawW) / 2;
    const drawY = logoPillY + (logoPillH - drawH) / 2;
    ctx.drawImage(logoImg, sx, sy, sw, sh, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px Inter, Segoe UI, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IMPORTADORA RIVERO', logoPillX + logoPillW / 2, logoPillY + 41);
    ctx.textAlign = 'left';
  }

  // Golden-orange vertical bar
  ctx.fillStyle = GOLD_BAR;
  ctx.fillRect(PAD + 232, y + 6, 2.5, 58);

  // Subtitle block with orange mini vector icons
  ctx.fillStyle = NAVY;
  ctx.font = '900 15px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText('VENTAS POR MAYOR Y MENOR', PAD + 246, y + 23);

  drawMiniIcon(ctx, 'bolt', PAD + 252, y + 39, ORANGE);
  ctx.fillStyle = '#334155';
  ctx.font = '600 12px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText('Herramientas Eléctricas, Manuales & Ferretería', PAD + 264, y + 43);

  drawMiniIcon(ctx, 'pin', PAD + 252, y + 57, ORANGE);
  ctx.fillStyle = '#334155';
  ctx.font = '600 12px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText('Cochabamba, Bolivia', PAD + 264, y + 61);

  // Right: Iconic Slanted Deep Navy Pill + Vibrant Orange Right Accent
  const pillW = 248;
  const pillH = 68;
  const pillX = W - PAD - pillW;
  const pillY = y + 2;

  // Orange accent strip shifted right by 7px
  drawSlantedPill(ctx, pillX + 7, pillY, pillW, pillH, 16, 10);
  ctx.fillStyle = ORANGE;
  ctx.fill();

  // Deep Navy slanted pill
  drawSlantedPill(ctx, pillX, pillY, pillW - 4, pillH, 16, 10);
  ctx.fillStyle = NAVY;
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '800 11px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText(docTitle, pillX + pillW / 2, pillY + 23);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText(String(note?.note_code || '-'), pillX + pillW / 2 - 2, pillY + 54);
  ctx.textAlign = 'left';

  y += headerH + 16;

  // ==================== 2. TARJETA REDONDEADA DE METADATOS ====================
  drawRoundedRect(ctx, PAD, y, CONTENT_W, metaH, 12);
  ctx.fillStyle = ICE_BG;
  ctx.fill();
  ctx.strokeStyle = BORDER_GRAY;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const splitX = PAD + Math.round(CONTENT_W * 0.58);
  ctx.strokeStyle = BORDER_GRAY;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(splitX, y + 12);
  ctx.lineTo(splitX, y + metaH - 12);
  ctx.stroke();

  const leftItems = isRestock
    ? [
        { icon: 'pin', label: 'DESTINO:', value: note?.delivery_destination || note?.customer_name || 'TIENDA CENTRAL', color: NAVY, bold: true },
        { icon: 'user', label: 'SOLICITADO:', value: note?.seller_name || 'TIENDA', color: NAVY, bold: true }
      ]
    : [
        { icon: 'user', label: 'CLIENTE:', value: note?.customer_name || '-', color: NAVY, bold: true },
        { icon: 'pin', label: 'DIRECCIÓN:', value: note?.customer_address || 'Cochabamba', color: NAVY, bold: true },
        {
          icon: 'truck',
          label: 'ENTREGA:',
          value: `${note?.delivery_type ? `${note.delivery_type}: ` : ''}${note?.delivery_destination || note?.customer_address || 'ENTREGA EN TIENDA / ALMACÉN'}`,
          color: '#1E40AF',
          bold: true
        }
      ];

  const rightItems = isRestock
    ? [
        { icon: 'calendar', label: 'FECHA:', value: note?.date || '-', mono: true },
        { icon: 'check', label: 'OPERACIÓN:', value: 'Almacén → Tienda', color: '#1E40AF' }
      ]
    : [
        { icon: 'calendar', label: hasCustomDeliveryDate ? 'F. PEDIDO:' : 'FECHA:', value: note?.date || '-', mono: true },
        ...(hasCustomDeliveryDate
          ? [{ icon: 'calendar', label: 'F. ENTREGA:', value: note.delivery_date, mono: true, color: '#0369A1', highlightDelivery: true }]
          : []),
        { icon: 'check', label: isQuote ? 'VÁLIDA HASTA:' : 'F. LÍMITE PAGO:', value: note?.due_date || note?.date || '-', mono: true },
        { icon: 'phone', label: 'TELÉFONO:', value: note?.customer_phone || '-', mono: true }
      ];

  const leftStep = metaH / leftItems.length;
  const rightStep = metaH / rightItems.length;
  leftItems.forEach((it, idx) => {
    const cy = y + leftStep * idx + leftStep / 2;
    drawMiniIcon(ctx, it.icon, PAD + 22, cy - 1, NAVY);
    ctx.fillStyle = '#475569';
    ctx.font = '700 11.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(it.label, PAD + 38, cy + 4);

    ctx.fillStyle = it.color || NAVY;
    ctx.font = '900 13px Inter, Segoe UI, Arial, sans-serif';
    const txt = String(it.value || '-');
    ctx.fillText(txt.length > 44 ? `${txt.slice(0, 43)}…` : txt, PAD + 132, cy + 4);
  });

  rightItems.forEach((it, idx) => {
    const cy = y + rightStep * idx + rightStep / 2;
    drawMiniIcon(ctx, it.icon, splitX + 22, cy - 1, it.highlightDelivery ? '#0369A1' : NAVY);
    ctx.fillStyle = it.highlightDelivery ? '#0369A1' : '#475569';
    ctx.font = it.highlightDelivery ? '800 11.5px Inter, Segoe UI, Arial, sans-serif' : '700 11.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(it.label, splitX + 38, cy + 4);

    if (it.highlightDelivery) {
      drawRoundedRect(ctx, splitX + 146, cy - 10, 108, 20, 5);
      ctx.fillStyle = '#E0F2FE';
      ctx.fill();
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = it.color || NAVY;
    ctx.font = it.mono ? '900 13px Consolas, Monaco, monospace' : '800 13px Inter, Segoe UI, Arial, sans-serif';
    const txt = String(it.value || '-');
    ctx.fillText(txt.length > 24 ? `${txt.slice(0, 23)}…` : txt, splitX + 152, cy + 4);
  });

  y += metaH + 16;

  // ==================== 3. TABLA REDONDEADA CON CABECERA NAVY Y BLOQUE TOTAL NAVY ====================
  const tableStartY = y;
  const totalTableH = tableHeaderH + tableRowsH + tableFooterH;

  ctx.save();
  drawRoundedRect(ctx, PAD, tableStartY, CONTENT_W, totalTableH, 12);
  ctx.clip();

  // Table Header
  ctx.fillStyle = NAVY;
  ctx.fillRect(PAD, y, CONTENT_W, tableHeaderH);

  let cx = PAD;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 11px Inter, Segoe UI, Arial, sans-serif';
  cols.forEach((col, i) => {
    if (i > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y + tableHeaderH);
      ctx.stroke();
    }
    ctx.textAlign = col.align;
    const tx = col.align === 'left' ? cx + 12 : col.align === 'right' ? cx + col.w - 10 : cx + col.w / 2;
    ctx.fillText(col.label, tx, y + 24);
    cx += col.w;
  });
  ctx.textAlign = 'left';
  y += tableHeaderH;

  // Body rows
  itemMetrics.forEach(({ it, lines, rowH }, idx) => {
    const isBox = it.sale_mode === 'CAJA';
    ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#F8FAFC';
    ctx.fillRect(PAD, y, CONTENT_W, rowH);

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD, y + rowH);
    ctx.lineTo(PAD + CONTENT_W, y + rowH);
    ctx.stroke();

    let rx = PAD;
    cols.forEach((col, cIdx) => {
      if (cIdx > 0) {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx, y);
        ctx.lineTo(rx, y + rowH);
        ctx.stroke();
      }

      const midY = y + rowH / 2 + 4.5;
      ctx.textAlign = col.align;
      const tx = col.align === 'left' ? rx + 12 : col.align === 'right' ? rx + col.w - 10 : rx + col.w / 2;

      if (col.key === 'boxes') {
        ctx.fillStyle = NAVY;
        ctx.font = '900 14px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(isBox ? String(it.boxes_count || 0) : '-', tx, midY);
      } else if (col.key === 'qty') {
        ctx.fillStyle = NAVY;
        ctx.font = '800 12.5px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(formatItemQtyDisplay(it), tx, midY);
      } else if (col.key === 'unit') {
        ctx.fillStyle = '#475569';
        ctx.font = '700 11.5px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(String(it.unit_med || 'UNI'), tx, midY);
      } else if (col.key === 'desc') {
        ctx.fillStyle = NAVY;
        ctx.font = '800 12.5px Inter, Segoe UI, Arial, sans-serif';
        const startLineY = y + (rowH - lines.length * 17) / 2 + 13;
        lines.forEach((line, lIdx) => {
          ctx.fillText(line, tx, startLineY + lIdx * 17);
        });
      } else if (col.key === 'sku') {
        ctx.fillStyle = '#1D4ED8';
        ctx.font = '800 12px Consolas, Monaco, monospace';
        ctx.fillText(String(it.sku || '-'), tx, midY);
      } else if (col.key === 'price') {
        ctx.fillStyle = NAVY;
        ctx.font = '700 12.5px Consolas, Monaco, monospace';
        ctx.fillText(formatBs(it.unit_price), tx, midY);
      } else if (col.key === 'sub') {
        ctx.fillStyle = NAVY;
        ctx.font = '900 13px Consolas, Monaco, monospace';
        ctx.fillText(formatBs(it.subtotal), tx, midY);
      } else if (col.key === 'wh') {
        const bgWh = it.warehouse_source === 'TIENDA' ? '#FEF3C7' : it.warehouse_source === 'CASA CUBANO' ? '#F3E8FF' : '#DCFCE7';
        const colWh = it.warehouse_source === 'TIENDA' ? '#92400E' : it.warehouse_source === 'CASA CUBANO' ? '#6B21A8' : '#15803D';
        const badgeW = col.w - 18;
        const badgeH = 24;
        drawRoundedRect(ctx, rx + 9, y + (rowH - badgeH) / 2, badgeW, badgeH, 7);
        ctx.fillStyle = bgWh;
        ctx.fill();
        ctx.fillStyle = colWh;
        ctx.font = '900 10.5px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(getWarehouseLabel(it.warehouse_source), tx, midY - 0.5);
      }

      rx += col.w;
    });
    ctx.textAlign = 'left';
    y += rowH;
  });

  // Table Footer: Soft Ice Bar + Solid Deep Navy Right Total Block
  ctx.fillStyle = '#E9EEF5';
  ctx.fillRect(PAD, y, CONTENT_W, tableFooterH);

  const navyBlockW = isRestock ? 160 : 216;
  const navyBlockX = PAD + CONTENT_W - navyBlockW;
  ctx.fillStyle = NAVY;
  ctx.fillRect(navyBlockX, y, navyBlockW, tableFooterH);

  ctx.textAlign = 'right';
  ctx.fillStyle = NAVY;
  ctx.font = '900 12.5px Inter, Segoe UI, Arial, sans-serif';
  const footerLabel = isRestock
    ? 'TOTAL CAJAS SOLICITADAS:'
    : isQuote
      ? `TOTAL CAJAS (${totalBoxes}) / TOTAL COTIZACIÓN:`
      : `TOTAL CAJAS (${totalBoxes}) / TOTAL PEDIDO:`;
  ctx.fillText(footerLabel, navyBlockX - 14, y + 27);

  ctx.fillStyle = '#ffffff';
  if (isRestock) {
    ctx.textAlign = 'center';
    ctx.font = '900 15px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`${totalBoxes} CAJAS`, navyBlockX + navyBlockW / 2, y + 27);
  } else {
    ctx.textAlign = 'left';
    ctx.font = '700 12px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('Bs', navyBlockX + 18, y + 22);
    ctx.textAlign = 'right';
    ctx.font = '900 19px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(formatBs(note?.total_amount), PAD + CONTENT_W - 16, y + 29);
  }
  ctx.textAlign = 'left';
  ctx.restore();

  // Outer crisp rounded border on table
  drawRoundedRect(ctx, PAD, tableStartY, CONTENT_W, totalTableH, 12);
  ctx.strokeStyle = BORDER_GRAY;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  y = tableStartY + totalTableH + 18;

  // ==================== 4. SECCIÓN INFERIOR EN 2 TARJETAS ====================
  const leftCardW = Math.round(CONTENT_W * 0.585);
  const gapW = 16;
  const rightCardX = PAD + leftCardW + gapW;
  const rightCardW = CONTENT_W - leftCardW - gapW;

  // Left card shell
  drawRoundedRect(ctx, PAD, y, leftCardW, bottomBoxH, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = BORDER_GRAY;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Orange vertical accent bar + section heading
  ctx.fillStyle = ORANGE;
  drawRoundedRect(ctx, PAD + 14, y + 14, 4.5, 17, 2);
  ctx.fill();

  ctx.fillStyle = NAVY;
  ctx.font = '900 12.5px Inter, Segoe UI, Arial, sans-serif';
  const leftTitle = isRestock
    ? 'DETALLE DE REPOSICIÓN INTERNA:'
    : isQuote
      ? 'CONDICIONES DE LA COTIZACIÓN:'
      : 'REGISTRO DE ABONOS Y PAGOS A CUENTA (A/C):';
  ctx.fillText(leftTitle, PAD + 26, y + 27);

  if (isRestock) {
    drawMiniIcon(ctx, 'user', PAD + 22, y + 50, NAVY);
    ctx.fillStyle = '#334155';
    ctx.font = '700 12px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`SOLICITADO POR: ${note?.seller_name || 'TIENDA'}`, PAD + 36, y + 54);
    if (note?.notes) {
      ctx.fillStyle = NAVY;
      ctx.font = '600 12px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText(`OBSERVACIONES: ${String(note.notes).slice(0, 62)}`, PAD + 16, y + 76);
    }
    ctx.fillStyle = '#64748b';
    ctx.font = 'italic 11.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('Guía interna de traslado Almacén → Tienda (Sin cobro ni deuda).', PAD + 16, y + bottomBoxH - 16);
  } else if (isQuote) {
    drawMiniIcon(ctx, 'user', PAD + 22, y + 50, NAVY);
    ctx.fillStyle = NAVY;
    ctx.font = '700 12px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`ATENDIDO POR:  ${note?.seller_name || 'VENTAS'}`, PAD + 36, y + 54);

    drawMiniIcon(ctx, 'calendar', PAD + 22, y + 72, NAVY);
    ctx.fillText(`VALIDEZ REFERENCIAL:  Hasta ${note?.due_date || note?.date || '-'}`, PAD + 36, y + 76);

    if (note?.notes) {
      ctx.fillStyle = '#334155';
      ctx.font = '600 11.5px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText(`OBS.: ${String(note.notes).slice(0, 64)}`, PAD + 16, y + 98);
    }

    ctx.fillStyle = '#475569';
    ctx.font = 'italic 11px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('Cotización referencial — No constituye reserva de inventario ni deuda', PAD + 16, y + bottomBoxH - 24);
    ctx.fillText('hasta que el cliente confirme su pedido.', PAD + 16, y + bottomBoxH - 10);
  } else {
    let py = y + 44;
    if (payments.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = 'italic 11.5px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText('Sin abonos iniciales registrados (Saldo pendiente).', PAD + 16, py + 12);
      py += 26;
    } else {
      payments.forEach((p) => {
        const payTimeTxt = p.payment_time ? ` ${p.payment_time}` : '';
        ctx.fillStyle = NAVY;
        ctx.font = '700 11.5px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(`${p.payment_date || ''}${payTimeTxt} • ${p.payment_method || 'Pago'}`, PAD + 16, py + 12);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#15803D';
        ctx.font = '800 12px Consolas, Monaco, monospace';
        ctx.fillText(`Bs ${formatBs(p.amount)}`, PAD + leftCardW - 14, py + 12);
        ctx.textAlign = 'left';
        py += 22;
      });
    }

    ctx.fillStyle = '#334155';
    ctx.font = '700 11.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`RESPONSABLE: ${note?.seller_name || 'VENTAS'}`, PAD + 16, y + bottomBoxH - (note?.notes ? 32 : 14));
    if (note?.notes) {
      ctx.fillStyle = NAVY;
      ctx.font = '600 11.5px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText(`OBS.: ${String(note.notes).slice(0, 62)}`, PAD + 16, y + bottomBoxH - 12);
    }
  }

  // Right Card with Deep Navy Header Bar + Bold Total + Vibrant Status Pill
  ctx.save();
  drawRoundedRect(ctx, rightCardX, y, rightCardW, bottomBoxH, 12);
  ctx.clip();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rightCardX, y, rightCardW, bottomBoxH);

  // Navy header bar of right card
  const rcHeaderH = 30;
  ctx.fillStyle = NAVY;
  ctx.fillRect(rightCardX, y, rightCardW, rcHeaderH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 11.5px Inter, Segoe UI, Arial, sans-serif';
  const rcTitle = isRestock ? 'GUÍA DE REPOSICIÓN A TIENDA' : isQuote ? 'TOTAL COTIZACIÓN / PROFORMA' : 'LIQUIDACIÓN DE NOTA';
  ctx.fillText(rcTitle, rightCardX + rightCardW / 2, y + 20);

  if (isRestock) {
    ctx.fillStyle = NAVY;
    ctx.font = '900 28px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`${totalBoxes} CAJAS`, rightCardX + rightCardW / 2, y + 70);

    drawRoundedRect(ctx, rightCardX + 18, y + bottomBoxH - 38, rightCardW - 36, 28, 8);
    ctx.fillStyle = note?.status === 'RECIBIDO' ? '#16A34A' : ORANGE;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(note?.status === 'RECIBIDO' ? 'RECIBIDO EN TIENDA' : 'EN CURSO (POR DESPACHAR)', rightCardX + rightCardW / 2, y + bottomBoxH - 20);
  } else if (isQuote) {
    ctx.fillStyle = NAVY;
    ctx.font = '900 30px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`Bs ${formatBs(note?.total_amount)}`, rightCardX + rightCardW / 2, y + 76);

    drawRoundedRect(ctx, rightCardX + 18, y + bottomBoxH - 42, rightCardW - 36, 30, 8);
    ctx.fillStyle = ORANGE;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('EN ESPERA DE CONFIRMACIÓN', rightCardX + rightCardW / 2, y + bottomBoxH - 23);
  } else {
    const drawFinLine = (label, value, lineY, color, size = 13) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = color;
      ctx.font = `800 ${size - 1}px Inter, Segoe UI, Arial, sans-serif`;
      ctx.fillText(label, rightCardX + 14, lineY);
      ctx.textAlign = 'right';
      ctx.font = `900 ${size}px Consolas, Monaco, monospace`;
      ctx.fillText(value, rightCardX + rightCardW - 14, lineY);
    };

    drawFinLine('TOTAL NOTA:', `Bs ${formatBs(note?.total_amount)}`, y + 54, NAVY, 13);
    drawFinLine('A CUENTA (A/C):', `Bs ${formatBs(note?.paid_amount)}`, y + 78, '#15803D', 13);
    drawFinLine('SALDO PENDIENTE:', `Bs ${formatBs(note?.balance_amount)}`, y + 104, Number(note?.balance_amount || 0) > 0 ? '#DC2626' : '#15803D', 15);

    const isPaid = note?.status === 'PAGADO' || Number(note?.balance_amount || 0) <= 0;
    drawRoundedRect(ctx, rightCardX + 14, y + bottomBoxH - 36, rightCardW - 28, 26, 7);
    ctx.fillStyle = isPaid ? '#16A34A' : ORANGE;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`ESTADO: ${note?.status || 'PENDIENTE'}`, rightCardX + rightCardW / 2, y + bottomBoxH - 19);
  }
  ctx.textAlign = 'left';
  ctx.restore();

  drawRoundedRect(ctx, rightCardX, y, rightCardW, bottomBoxH, 12);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  y += bottomBoxH + 20;

  // ==================== 5. LÍNEAS DE FIRMA LIMPIAS ====================
  const sigLabels = isRestock
    ? ['DESPACHADO POR (ALMACÉN)', `SOLICITADO POR (${note?.seller_name || 'TIENDA'})`, 'RECIBIDO EN TIENDA (FIRMA / SELLO)']
    : ['DESPACHADO POR (ALMACÉN)', `VENDEDOR / CAJA (${note?.seller_name || 'VENTAS'})`, 'CONFORME CLIENTE (FIRMA / SELLO)'];
  const sigW = (CONTENT_W - 64) / 3;
  sigLabels.forEach((lbl, i) => {
    const sx = PAD + i * (sigW + 32);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, y + 36);
    ctx.lineTo(sx + sigW, y + 36);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = NAVY;
    ctx.font = '800 10.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(lbl, sx + sigW / 2, y + 53);
  });
  ctx.textAlign = 'left';

  // ==================== 6. BARRA INFERIOR CORPORATIVA NAVY + CUÑA NARANJA ====================
  const fy = H - footerBarH;
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, fy, W, footerBarH);

  // Crisp white separator + angled orange wedge on the right
  ctx.beginPath();
  ctx.moveTo(W - 148, fy + footerBarH);
  ctx.lineTo(W - 120, fy);
  ctx.lineTo(W, fy);
  ctx.lineTo(W, fy + footerBarH);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(W - 138, fy + footerBarH);
  ctx.lineTo(W - 110, fy);
  ctx.lineTo(W, fy);
  ctx.lineTo(W, fy + footerBarH);
  ctx.closePath();
  ctx.fillStyle = ORANGE;
  ctx.fill();

  drawMiniIcon(ctx, 'pin', PAD + 8, fy + footerBarH / 2 - 1, ORANGE);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 12px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText('IMPORTADORA RIVERO', PAD + 22, fy + footerBarH / 2 + 4);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(PAD + 180, fy + 12, 1.5, footerBarH - 24);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 11.5px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText(
    `${isQuote ? 'Cotización / Proforma Comercial' : 'Documento de Control Interno y Remisión'}  •  ${new Date().toLocaleString('es-BO')}`,
    PAD + 194,
    fy + footerBarH / 2 + 4
  );

  return canvas;
}

export async function generateNotePngFile(note) {
  const canvas = await renderNoteToCanvas(note);
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo generar la imagen PNG'))), 'image/png', 1.0);
  });
  const filename = `${getExportFileBaseName(note)}.png`;
  const file = new File([blob], filename, { type: 'image/png' });
  return { blob, file, filename };
}

// Construye un archivo PDF 1.4 válido a partir de páginas JPEG (cero dependencias externas)
function buildPdfFromJpegPages(pages) {
  const encoder = new TextEncoder();
  const chunks = [];
  let offset = 0;

  const pushStr = (s) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushBytes = (arr) => {
    chunks.push(arr);
    offset += arr.length;
  };

  pushStr('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

  const totalObjects = 2 + pages.length * 3;
  const offsets = new Array(totalObjects + 1).fill(0);

  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = offset;
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${kids} ] /Count ${pages.length} >>\nendobj\n`);

  pages.forEach((p, i) => {
    const pageObjId = 3 + i * 3;
    const contentObjId = 4 + i * 3;
    const imgObjId = 5 + i * 3;

    offsets[pageObjId] = offset;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.pageW.toFixed(2)} ${p.pageH.toFixed(2)}] ` +
      `/Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    const contentStream = `q\n${p.drawW.toFixed(2)} 0 0 ${p.drawH.toFixed(2)} ${p.drawX.toFixed(2)} ${p.drawY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
    const contentBytes = encoder.encode(contentStream);
    offsets[contentObjId] = offset;
    pushStr(`${contentObjId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream\nendobj\n');

    offsets[imgObjId] = offset;
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.imgW} /Height ${p.imgH} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(p.jpegBytes);
    pushStr('\nendstream\nendobj\n');
  });

  const xrefOffset = offset;
  pushStr(`xref\n0 ${totalObjects + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= totalObjects; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  return new Blob(chunks, { type: 'application/pdf' });
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function generateNotePdfFile(note, paperSize = 'carta') {
  const fullCanvas = await renderNoteToCanvas(note);

  const pageW = 612;
  const pageH = paperSize === 'media-carta' ? 396 : 792;
  const margin = 14;
  const usableW = pageW - margin * 2;
  const usableH = pageH - margin * 2;

  const scaleFactor = usableW / fullCanvas.width;
  const maxSlicePx = Math.floor(usableH / scaleFactor);

  const pages = [];
  if (fullCanvas.height <= maxSlicePx) {
    const jpegBytes = dataUrlToUint8Array(fullCanvas.toDataURL('image/jpeg', 0.95));
    const drawW = usableW;
    const drawH = fullCanvas.height * scaleFactor;
    pages.push({
      pageW,
      pageH,
      drawW,
      drawH,
      drawX: margin,
      drawY: pageH - margin - drawH,
      imgW: fullCanvas.width,
      imgH: fullCanvas.height,
      jpegBytes
    });
  } else {
    let srcY = 0;
    while (srcY < fullCanvas.height) {
      const sliceH = Math.min(maxSlicePx, fullCanvas.height - srcY);
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = fullCanvas.width;
      sliceCanvas.height = sliceH;
      const sctx = sliceCanvas.getContext('2d');
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      sctx.drawImage(fullCanvas, 0, srcY, fullCanvas.width, sliceH, 0, 0, fullCanvas.width, sliceH);

      const jpegBytes = dataUrlToUint8Array(sliceCanvas.toDataURL('image/jpeg', 0.95));
      const drawW = usableW;
      const drawH = sliceH * scaleFactor;
      pages.push({
        pageW,
        pageH,
        drawW,
        drawH,
        drawX: margin,
        drawY: pageH - margin - drawH,
        imgW: sliceCanvas.width,
        imgH: sliceCanvas.height,
        jpegBytes
      });
      srcY += sliceH;
    }
  }

  const blob = buildPdfFromJpegPages(pages);
  const filename = `${getExportFileBaseName(note)}.pdf`;
  const file = new File([blob], filename, { type: 'application/pdf' });
  return { blob, file, filename };
}

export function triggerFileDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
