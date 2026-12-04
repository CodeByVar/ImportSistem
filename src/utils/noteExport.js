// Generador nativo de Imagen HD (PNG) y PDF real (PDF 1.4) para Notas de Venta, Cotizaciones y Reposiciones
// Cero dependencias externas: compatible con Chrome, Edge, Safari, Android PWA, iOS y WhatsApp Web/Móvil.

function formatBs(val) {
  const num = Number(val) || 0;
  return num.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getWarehouseLabel(src) {
  if (src === 'TIENDA') return 'TIENDA';
  if (src === 'CASA CUBANO') return 'C. CUBANO';
  return 'ALMACÉN';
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
  const isQuote = note?.note_type === 'COTIZACION' || note?.status === 'COTIZACION' || String(note?.note_code || '').startsWith('COT-');

  const accentColor = isRestock ? '#4f46e5' : isQuote ? '#0f766e' : '#FF8C00';
  const accentBg = isRestock ? '#eef2ff' : isQuote ? '#f0fdfa' : '#fff7ed';
  const accentText = isRestock ? '#3730a3' : isQuote ? '#115e59' : '#c2410c';
  const docTitle = isRestock
    ? 'GUÍA DE REPOSICIÓN A TIENDA'
    : isQuote
      ? 'COTIZACIÓN / PROFORMA'
      : 'NOTA DE DESPACHO & VENTA';

  const items = Array.isArray(note?.items) ? note.items : [];
  const payments = Array.isArray(note?.payments) ? note.payments : [];
  const totalBoxes = note?.total_boxes !== undefined && note?.total_boxes !== null
    ? Number(note.total_boxes)
    : items.reduce((acc, c) => acc + (c.sale_mode === 'CAJA' ? Number(c.boxes_count || 0) : 0), 0);

  const logoImg = await loadImage('/logo-importadora-rivero.png');

  // Logical width: 960px, rendered at 2x Retina (1920px wide)
  const W = 960;
  const PAD = 34;
  const CONTENT_W = W - PAD * 2;
  const SCALE = 2;

  // Measure canvas to compute dynamic item row heights
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = '700 13px Inter, Segoe UI, Arial, sans-serif';

  // Column definitions
  const cols = isRestock
    ? [
        { key: 'boxes', label: 'CANT. CAJAS', w: 96, align: 'center' },
        { key: 'qty', label: 'U / CAJA', w: 92, align: 'center' },
        { key: 'desc', label: 'DETALLE DEL PRODUCTO', w: 414, align: 'left' },
        { key: 'sku', label: 'CÓDIGO', w: 162, align: 'center' },
        { key: 'wh', label: 'ALISTAR EN', w: 128, align: 'center' }
      ]
    : isQuote
      ? [
          { key: 'boxes', label: 'CAJAS', w: 68, align: 'center' },
          { key: 'qty', label: 'CANT. UNI.', w: 76, align: 'center' },
          { key: 'unit', label: 'UN/MED', w: 62, align: 'center' },
          { key: 'desc', label: 'DETALLE DEL PRODUCTO', w: 334, align: 'left' },
          { key: 'sku', label: 'CÓDIGO', w: 132, align: 'center' },
          { key: 'price', label: 'PRECIO (Bs)', w: 105, align: 'right' },
          { key: 'sub', label: 'SUBTOTAL (Bs)', w: 115, align: 'right' }
        ]
      : [
          { key: 'boxes', label: 'CAJAS', w: 62, align: 'center' },
          { key: 'qty', label: 'U/CJ - UNI', w: 72, align: 'center' },
          { key: 'unit', label: 'MED', w: 50, align: 'center' },
          { key: 'desc', label: 'DETALLE DEL PRODUCTO', w: 286, align: 'left' },
          { key: 'sku', label: 'CÓDIGO', w: 118, align: 'center' },
          { key: 'price', label: 'PRECIO (Bs)', w: 96, align: 'right' },
          { key: 'sub', label: 'SUBTOTAL (Bs)', w: 110, align: 'right' },
          { key: 'wh', label: 'ALISTAR', w: 98, align: 'center' }
        ];

  const descCol = cols.find(c => c.key === 'desc');
  const itemMetrics = items.map(it => {
    const lines = wrapText(mctx, it.description || '-', descCol.w - 18);
    const rowH = Math.max(32, lines.length * 17 + 14);
    return { it, lines, rowH };
  });

  const headerH = 92;
  const metaH = isRestock ? 68 : 98;
  const tableHeaderH = 34;
  const tableRowsH = itemMetrics.reduce((sum, r) => sum + r.rowH, 0) || 40;
  const tableFooterH = 36;
  const bottomBoxH = isRestock
    ? 90
    : isQuote
      ? 112
      : Math.max(142, 68 + Math.max(1, payments.length) * 24 + (note?.notes ? 24 : 0));
  const signaturesH = isQuote ? 64 : 96;
  const footerH = 32;

  const H = PAD + headerH + 16 + metaH + 16 + tableHeaderH + tableRowsH + tableFooterH + 18 + bottomBoxH + 22 + signaturesH + footerH + PAD;

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  let y = PAD;

  // ==================== 1. EXECUTIVE HEADER ====================
  if (logoImg) {
    // Draw cropped logo cleanly inside 210x62 box
    const maxLogoW = 210;
    const maxLogoH = 62;
    const ratio = Math.min(maxLogoW / logoImg.width, maxLogoH / logoImg.height);
    const drawW = logoImg.width * ratio;
    const drawH = logoImg.height * ratio;
    ctx.drawImage(logoImg, PAD, y + (66 - drawH) / 2, drawW, drawH);
  } else {
    ctx.fillStyle = '#0D0D0D';
    ctx.font = '900 22px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('IMPORTADORA RIVERO', PAD, y + 38);
  }

  // Divider + Subtitle
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD + 224, y + 10);
  ctx.lineTo(PAD + 224, y + 60);
  ctx.stroke();

  ctx.fillStyle = '#0D0D0D';
  ctx.font = '800 12px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText('VENTAS POR MAYOR Y MENOR', PAD + 238, y + 25);
  ctx.fillStyle = '#64748b';
  ctx.font = '600 11px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText('Herramientas Eléctricas, Manuales & Ferretería', PAD + 238, y + 42);
  ctx.fillText('Cochabamba, Bolivia', PAD + 238, y + 57);

  // Right: Document Code Box
  const boxW = 250;
  const boxH = 68;
  const boxX = W - PAD - boxW;
  drawRoundedRect(ctx, boxX, y + 2, boxW, boxH, 10);
  ctx.fillStyle = accentBg;
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = accentText;
  ctx.font = '800 10.5px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText(docTitle, boxX + boxW - 14, y + 24);

  ctx.fillStyle = '#0D0D0D';
  ctx.font = '900 24px Consolas, Monaco, monospace';
  ctx.fillText(String(note?.note_code || '-'), boxX + boxW - 14, y + 54);
  ctx.textAlign = 'left';

  // Bottom accent line of header
  y += headerH - 8;
  ctx.fillStyle = accentColor;
  ctx.fillRect(PAD, y, CONTENT_W, 3.5);
  y += 18;

  // ==================== 2. METADATA GRID ====================
  const metaRows = isRestock
    ? [
        [
          { label: 'DESTINO:', value: note?.delivery_destination || note?.customer_name || 'TIENDA CENTRAL', bold: true },
          { label: 'FECHA:', value: note?.date || '-', mono: true }
        ],
        [
          { label: 'SOLICITADO POR:', value: note?.seller_name || 'TIENDA', bold: true },
          { label: 'OPERACIÓN:', value: 'Almacén → Tienda (Interno)', color: '#4338ca', bold: true }
        ]
      ]
    : [
        [
          { label: 'CLIENTE:', value: note?.customer_name || '-', bold: true },
          { label: 'FECHA:', value: note?.date || '-', mono: true }
        ],
        [
          { label: 'DIRECCIÓN:', value: note?.customer_address || 'Cochabamba' },
          { label: isQuote ? 'VÁLIDA HASTA:' : 'F. LÍMITE PAGO:', value: note?.due_date || note?.date || '-', mono: true }
        ],
        [
          {
            label: isQuote ? 'DESTINO REF.:' : 'ENTREGA:',
            value: isQuote
              ? (note?.delivery_destination || note?.customer_address || 'A coordinar con el cliente')
              : `${note?.delivery_type ? `${note.delivery_type}: ` : ''}${note?.delivery_destination || note?.customer_address || 'ENTREGA EN TIENDA / ALMACÉN'}`,
            color: isQuote ? '#0f766e' : '#0369a1',
            bold: true
          },
          { label: 'TELÉFONO:', value: note?.customer_phone || '-', mono: true }
        ]
      ];

  const rowHMeta = metaH / metaRows.length;
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(PAD, y, CONTENT_W, metaH);

  metaRows.forEach((pair, rIdx) => {
    const ry = y + rIdx * rowHMeta;
    if (rIdx > 0) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, ry);
      ctx.lineTo(PAD + CONTENT_W, ry);
      ctx.stroke();
    }

    // Left pair (60%) + Right pair (40%)
    const lLabelW = 122;
    const lValW = 414;
    const rLabelW = 132;

    // Label backgrounds
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(PAD + 0.5, ry + 0.5, lLabelW - 1, rowHMeta - 1);
    ctx.fillRect(PAD + lLabelW + lValW + 0.5, ry + 0.5, rLabelW - 1, rowHMeta - 1);

    // Left label & value
    ctx.fillStyle = '#334155';
    ctx.font = '800 11px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(pair[0].label, PAD + 10, ry + rowHMeta / 2 + 4);

    ctx.fillStyle = pair[0].color || '#0f172a';
    ctx.font = `${pair[0].bold ? '800' : '600'} 12.5px Inter, Segoe UI, Arial, sans-serif`;
    const leftText = String(pair[0].value || '-');
    ctx.fillText(leftText.length > 56 ? `${leftText.slice(0, 55)}…` : leftText, PAD + lLabelW + 10, ry + rowHMeta / 2 + 4);

    // Right label & value
    ctx.fillStyle = '#334155';
    ctx.font = '800 11px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(pair[1].label, PAD + lLabelW + lValW + 10, ry + rowHMeta / 2 + 4);

    ctx.fillStyle = pair[1].color || '#0f172a';
    ctx.font = pair[1].mono
      ? '800 12.5px Consolas, Monaco, monospace'
      : `${pair[1].bold ? '800' : '600'} 12px Inter, Segoe UI, Arial, sans-serif`;
    const rightText = String(pair[1].value || '-');
    ctx.fillText(rightText.length > 26 ? `${rightText.slice(0, 25)}…` : rightText, PAD + lLabelW + lValW + rLabelW + 10, ry + rowHMeta / 2 + 4);
  });

  y += metaH + 16;

  // ==================== 3. ITEMS TABLE ====================
  const tableStartY = y;
  // Header bar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(PAD, y, CONTENT_W, tableHeaderH);

  let cx = PAD;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 10.5px Inter, Segoe UI, Arial, sans-serif';
  cols.forEach((col, i) => {
    if (i > 0) {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y + tableHeaderH);
      ctx.stroke();
    }
    ctx.textAlign = col.align;
    const tx = col.align === 'left' ? cx + 10 : col.align === 'right' ? cx + col.w - 8 : cx + col.w / 2;
    ctx.fillText(col.label, tx, y + 21);
    cx += col.w;
  });
  ctx.textAlign = 'left';
  y += tableHeaderH;

  // Body rows
  itemMetrics.forEach(({ it, lines, rowH }, idx) => {
    const isBox = it.sale_mode === 'CAJA';
    ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
    ctx.fillRect(PAD, y, CONTENT_W, rowH);

    // Bottom row line
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD, y + rowH);
    ctx.lineTo(PAD + CONTENT_W, y + rowH);
    ctx.stroke();

    let rx = PAD;
    cols.forEach((col, cIdx) => {
      if (cIdx > 0) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx, y);
        ctx.lineTo(rx, y + rowH);
        ctx.stroke();
      }

      const midY = y + rowH / 2 + 4.5;
      ctx.textAlign = col.align;
      const tx = col.align === 'left' ? rx + 10 : col.align === 'right' ? rx + col.w - 8 : rx + col.w / 2;

      if (col.key === 'boxes') {
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 13.5px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(isBox ? String(it.boxes_count || 0) : '-', tx, midY);
      } else if (col.key === 'qty') {
        ctx.fillStyle = '#334155';
        ctx.font = '700 12.5px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(String(isBox ? (it.units_per_box || 1) : (it.quantity || 0)), tx, midY);
      } else if (col.key === 'unit') {
        ctx.fillStyle = '#64748b';
        ctx.font = '600 11px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(String(it.unit_med || 'UNI'), tx, midY);
      } else if (col.key === 'desc') {
        ctx.fillStyle = '#0f172a';
        ctx.font = '700 12.5px Inter, Segoe UI, Arial, sans-serif';
        const startLineY = y + (rowH - lines.length * 17) / 2 + 13;
        lines.forEach((line, lIdx) => {
          ctx.fillText(line, tx, startLineY + lIdx * 17);
        });
      } else if (col.key === 'sku') {
        ctx.fillStyle = '#0369a1';
        ctx.font = '800 12px Consolas, Monaco, monospace';
        ctx.fillText(String(it.sku || '-'), tx, midY);
      } else if (col.key === 'price') {
        ctx.fillStyle = '#334155';
        ctx.font = '600 12px Consolas, Monaco, monospace';
        ctx.fillText(formatBs(it.unit_price), tx, midY);
      } else if (col.key === 'sub') {
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 12.5px Consolas, Monaco, monospace';
        ctx.fillText(formatBs(it.subtotal), tx, midY);
      } else if (col.key === 'wh') {
        const bgWh = it.warehouse_source === 'TIENDA' ? '#fef3c7' : it.warehouse_source === 'CASA CUBANO' ? '#f3e8ff' : '#d1fae5';
        const colWh = it.warehouse_source === 'TIENDA' ? '#92400e' : it.warehouse_source === 'CASA CUBANO' ? '#6b21a8' : '#065f46';
        ctx.fillStyle = bgWh;
        ctx.fillRect(rx + 1, y + 1, col.w - 2, rowH - 2);
        ctx.fillStyle = colWh;
        ctx.font = '800 10.5px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(getWarehouseLabel(it.warehouse_source), tx, midY);
      }

      rx += col.w;
    });
    ctx.textAlign = 'left';
    y += rowH;
  });

  // Table Footer row
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(PAD, y, CONTENT_W, tableFooterH);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, y);
  ctx.lineTo(PAD + CONTENT_W, y);
  ctx.stroke();

  const firstColW = cols[0].w;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 14.5px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText(String(totalBoxes), PAD + firstColW / 2, y + 23);

  if (isRestock) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#334155';
    ctx.font = '800 13px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`TOTAL CAJAS SOLICITADAS: ${totalBoxes} CAJAS`, PAD + CONTENT_W - 14, y + 23);
  } else {
    const rightEnd = isQuote ? PAD + CONTENT_W : PAD + CONTENT_W - cols[cols.length - 1].w;
    const subColW = cols.find(c => c.key === 'sub').w;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#334155';
    ctx.font = '800 12px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(isQuote ? 'TOTAL CAJAS / TOTAL COTIZACIÓN:' : 'TOTAL CAJAS / TOTAL PEDIDO:', rightEnd - subColW - 12, y + 23);

    ctx.fillStyle = isQuote ? '#0f766e' : '#0f172a';
    ctx.font = '900 15px Consolas, Monaco, monospace';
    ctx.fillText(`Bs ${formatBs(note?.total_amount)}`, rightEnd - 8, y + 23);
  }
  ctx.textAlign = 'left';

  // Outer table border
  y += tableFooterH;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(PAD, tableStartY, CONTENT_W, y - tableStartY);

  y += 18;

  // ==================== 4. BOTTOM SUMMARY BOX ====================
  drawRoundedRect(ctx, PAD, y, CONTENT_W, bottomBoxH, 8);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (isRestock) {
    ctx.fillStyle = '#334155';
    ctx.font = '700 12px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`SOLICITADO POR: ${note?.seller_name || 'TIENDA'}`, PAD + 16, y + 28);
    ctx.fillText('DOCUMENTO: Guía interna de reposición de Almacén a Tienda (Sin cobro ni deuda)', PAD + 16, y + 48);
    if (note?.notes) {
      ctx.fillText(`OBSERVACIONES: ${String(note.notes).slice(0, 75)}`, PAD + 16, y + 68);
    }

    const badgeW = 240;
    const badgeH = 38;
    const badgeX = PAD + CONTENT_W - badgeW - 16;
    const badgeY = y + (bottomBoxH - badgeH) / 2;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 8);
    ctx.fillStyle = note?.status === 'RECIBIDO' ? '#dcfce7' : '#e0e7ff';
    ctx.fill();
    ctx.strokeStyle = note?.status === 'RECIBIDO' ? '#16a34a' : '#6366f1';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = note?.status === 'RECIBIDO' ? '#15803d' : '#3730a3';
    ctx.font = '900 12px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`ESTADO: ${note?.status === 'RECIBIDO' ? 'RECIBIDO EN TIENDA' : 'EN CURSO'}`, badgeX + badgeW / 2, badgeY + 24);
    ctx.textAlign = 'left';
  } else if (isQuote) {
    ctx.fillStyle = '#0f766e';
    ctx.font = '800 11.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('CONDICIONES Y OBSERVACIONES DE LA COTIZACIÓN:', PAD + 16, y + 26);

    ctx.fillStyle = '#334155';
    ctx.font = '600 12px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`ATENDIDO POR: ${note?.seller_name || 'VENTAS'}   •   VÁLIDA HASTA: ${note?.due_date || note?.date || '-'}`, PAD + 16, y + 48);
    if (note?.notes) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText(`OBS.: ${String(note.notes).slice(0, 72)}`, PAD + 16, y + 68);
    }
    ctx.fillStyle = '#64748b';
    ctx.font = 'italic 11px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('Documento referencial. Precios y stock sujetos a confirmación final del pedido.', PAD + 16, y + 92);

    // Right Total Box for Quote
    const qBoxW = 280;
    const qBoxH = bottomBoxH - 22;
    const qBoxX = PAD + CONTENT_W - qBoxW - 14;
    const qBoxY = y + 11;
    drawRoundedRect(ctx, qBoxX, qBoxY, qBoxW, qBoxH, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#115e59';
    ctx.font = '800 11px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('TOTAL COTIZACIÓN / PROFORMA', qBoxX + qBoxW / 2, qBoxY + 26);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 24px Consolas, Monaco, monospace';
    ctx.fillText(`Bs ${formatBs(note?.total_amount)}`, qBoxX + qBoxW / 2, qBoxY + 56);

    drawRoundedRect(ctx, qBoxX + 18, qBoxY + 66, qBoxW - 36, 20, 5);
    ctx.fillStyle = '#ccfbf1';
    ctx.fill();
    ctx.fillStyle = '#115e59';
    ctx.font = '900 10px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('PROFORMA EN ESPERA DE CONFIRMACIÓN', qBoxX + qBoxW / 2, qBoxY + 80);
    ctx.textAlign = 'left';
  } else {
    // Sales note: Left Payments + Right Financial Card
    const leftW = 520;
    ctx.fillStyle = '#475569';
    ctx.font = '800 11px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('REGISTRO DE ABONOS Y PAGOS A CUENTA (A/C):', PAD + 14, y + 24);

    let py = y + 36;
    if (payments.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = 'italic 11.5px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText('Sin abonos iniciales registrados (Venta a crédito / saldo pendiente).', PAD + 14, py + 16);
      py += 26;
    } else {
      payments.forEach((p) => {
        ctx.fillStyle = '#0f172a';
        ctx.font = '700 11.5px Inter, Segoe UI, Arial, sans-serif';
        ctx.fillText(`${p.payment_date || ''} • ${p.payment_method || 'Pago'}`, PAD + 14, py + 14);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#059669';
        ctx.font = '800 12px Consolas, Monaco, monospace';
        ctx.fillText(`Bs ${formatBs(p.amount)}`, PAD + leftW - 10, py + 14);
        ctx.textAlign = 'left';
        py += 22;
      });
    }

    ctx.fillStyle = '#334155';
    ctx.font = '700 11.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`RESPONSABLE: ${note?.seller_name || 'VENTAS'}`, PAD + 14, y + bottomBoxH - (note?.notes ? 32 : 14));
    if (note?.notes) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 11.5px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText(`OBS.: ${String(note.notes).slice(0, 68)}`, PAD + 14, y + bottomBoxH - 12);
    }

    // Right Financial Box
    const fBoxX = PAD + leftW + 14;
    const fBoxW = CONTENT_W - leftW - 28;
    const fBoxY = y + 10;
    const fBoxH = bottomBoxH - 20;
    drawRoundedRect(ctx, fBoxX, fBoxY, fBoxW, fBoxH, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const drawFinLine = (label, value, lineY, color, size = 13) => {
      ctx.fillStyle = color;
      ctx.font = `800 ${size - 1}px Inter, Segoe UI, Arial, sans-serif`;
      ctx.fillText(label, fBoxX + 12, lineY);
      ctx.textAlign = 'right';
      ctx.font = `900 ${size}px Consolas, Monaco, monospace`;
      ctx.fillText(value, fBoxX + fBoxW - 12, lineY);
      ctx.textAlign = 'left';
    };

    drawFinLine('TOTAL NOTA:', `Bs ${formatBs(note?.total_amount)}`, fBoxY + 24, '#0f172a', 13);
    drawFinLine('A CUENTA (A/C):', `Bs ${formatBs(note?.paid_amount)}`, fBoxY + 48, '#059669', 13);
    drawFinLine('SALDO PENDIENTE:', `Bs ${formatBs(note?.balance_amount)}`, fBoxY + 76, Number(note?.balance_amount || 0) > 0 ? '#dc2626' : '#059669', 15);

    // Status pill
    const isPaid = note?.status === 'PAGADO' || Number(note?.balance_amount || 0) <= 0;
    drawRoundedRect(ctx, fBoxX + 12, fBoxY + fBoxH - 32, fBoxW - 24, 24, 6);
    ctx.fillStyle = isPaid ? '#dcfce7' : '#fef3c7';
    ctx.fill();
    ctx.strokeStyle = isPaid ? '#16a34a' : '#d97706';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = isPaid ? '#15803d' : '#92400e';
    ctx.font = '900 11.5px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText(`ESTADO: ${note?.status || 'PENDIENTE'}`, fBoxX + fBoxW / 2, fBoxY + fBoxH - 16);
    ctx.textAlign = 'left';
  }

  y += bottomBoxH + 22;

  // ==================== 5. SIGNATURES ====================
  if (!isQuote) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(PAD + CONTENT_W, y);
    ctx.stroke();
    ctx.setLineDash([]);

    const sigLabels = isRestock
      ? ['DESPACHADO POR (ALMACÉN)', `SOLICITADO POR (${note?.seller_name || 'TIENDA'})`, 'RECIBIDO EN TIENDA (FIRMA / SELLO)']
      : ['DESPACHADO POR (ALMACÉN)', `VENDEDOR / CAJA (${note?.seller_name || 'VENTAS'})`, 'CONFORME CLIENTE (FIRMA / SELLO)'];
    const sigW = (CONTENT_W - 64) / 3;
    sigLabels.forEach((lbl, i) => {
      const sx = PAD + i * (sigW + 32);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, y + 54);
      ctx.lineTo(sx + sigW, y + 54);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#475569';
      ctx.font = '700 10.5px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText(lbl, sx + sigW / 2, y + 70);
    });
    ctx.textAlign = 'left';
    y += signaturesH;
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f766e';
    ctx.font = '700 12px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('Gracias por cotizar con IMPORTADORA RIVERO — Simplificamos tu esfuerzo.', W / 2, y + 28);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 11px Inter, Segoe UI, Arial, sans-serif';
    ctx.fillText('Confirma este pedido con tu asesor para coordinar el despacho inmediato.', W / 2, y + 48);
    ctx.textAlign = 'left';
    y += signaturesH;
  }

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 10px Inter, Segoe UI, Arial, sans-serif';
  ctx.fillText(
    `IMPORTADORA RIVERO • ${isQuote ? 'Cotización / Proforma Comercial' : 'Documento de Control Interno y Remisión'} • ${new Date().toLocaleString('es-BO')}`,
    W / 2,
    y + 16
  );
  ctx.textAlign = 'left';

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

// Construye un archivo PDF 1.4 válido a partir de un arreglo de páginas JPEG (sin dependencias externas)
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

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // Object IDs:
  // 1: Catalog
  // 2: Pages
  // For each page i (0..n-1):
  //   pageObjId    = 3 + i * 3
  //   contentObjId = 4 + i * 3
  //   imgObjId     = 5 + i * 3
  const totalObjects = 2 + pages.length * 3;
  const offsets = new Array(totalObjects + 1).fill(0);

  // 1: Catalog
  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = offset;
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${kids} ] /Count ${pages.length} >>\nendobj\n`);

  pages.forEach((p, i) => {
    const pageObjId = 3 + i * 3;
    const contentObjId = 4 + i * 3;
    const imgObjId = 5 + i * 3;

    // Page object
    offsets[pageObjId] = offset;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.pageW.toFixed(2)} ${p.pageH.toFixed(2)}] ` +
      `/Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    // Content stream drawing image positioned at top margin
    const contentStream = `q\n${p.drawW.toFixed(2)} 0 0 ${p.drawH.toFixed(2)} ${p.drawX.toFixed(2)} ${p.drawY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
    const contentBytes = encoder.encode(contentStream);
    offsets[contentObjId] = offset;
    pushStr(`${contentObjId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream\nendobj\n');

    // JPEG Image XObject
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

  // Page size in PDF points (72 pt = 1 inch)
  const pageW = 612; // 8.5 in (Letter width)
  const pageH = paperSize === 'media-carta' ? 396 : 792; // 5.5 in or 11 in
  const margin = 20;
  const usableW = pageW - margin * 2;
  const usableH = pageH - margin * 2;

  // Compute how many pixels fit vertically on one page when scaled to usableW
  const scaleFactor = usableW / fullCanvas.width;
  const maxSlicePx = Math.floor(usableH / scaleFactor);

  const pages = [];
  if (fullCanvas.height <= maxSlicePx) {
    // Fits on 1 page cleanly
    const jpegBytes = dataUrlToUint8Array(fullCanvas.toDataURL('image/jpeg', 0.94));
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
    // Multi-page vertical slicing for long wholesale notes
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

      const jpegBytes = dataUrlToUint8Array(sliceCanvas.toDataURL('image/jpeg', 0.94));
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
