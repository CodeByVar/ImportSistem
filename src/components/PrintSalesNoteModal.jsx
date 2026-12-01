import React, { useState } from 'react';
import { 
  Printer, 
  Share2, 
  X, 
  MapPin
} from 'lucide-react';

export default function PrintSalesNoteModal({ 
  isOpen, 
  onClose, 
  note 
}) {
  const [paperSize, setPaperSize] = useState('carta'); // 'carta' (Letter) or 'media-carta' (Half Letter)
  const [marginSize, setMarginSize] = useState('normal'); // 'normal', 'estrecho', 'compacto'
  const [scale, setScale] = useState(100); // 100, 90, 80

  if (!isOpen || !note) return null;

  const isRestock = note.note_type === 'REPOSICION_TIENDA' || String(note.note_code || '').startsWith('REP-');

  const computedTotalBoxes =
    note.total_boxes !== undefined && note.total_boxes !== null
      ? Number(note.total_boxes)
      : (note.items || []).reduce((acc, c) => acc + (c.sale_mode === 'CAJA' ? Number(c.boxes_count || 0) : 0), 0);

  const computedTotalUnits =
    note.total_units !== undefined && note.total_units !== null
      ? Number(note.total_units)
      : (note.items || []).reduce((acc, c) => {
          if (c.sale_mode === 'CAJA') {
            return acc + (Number(c.boxes_count || 0) * Number(c.units_per_box || 1));
          }
          return acc + Number(c.quantity || 0);
        }, 0);

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsApp = () => {
    const phone = (note.customer_phone || '').replace(/\D/g, '');
    const cleanPhone = phone.startsWith('591') ? phone : `591${phone}`;

    if (isRestock) {
      const restockItemsText = (note.items || []).map((it, idx) => {
        const modeText = it.sale_mode === 'CAJA'
          ? `${it.boxes_count} cj (${it.units_per_box} u/cj = ${Number(it.boxes_count || 0) * Number(it.units_per_box || 1)} u.)`
          : `${it.quantity} unid`;
        const alistar = it.warehouse_source ? ` [Alistar: ${it.warehouse_source}]` : '';
        return `${idx + 1}. *${it.description}* (${it.sku}): *${modeText}*${alistar}`;
      }).join('\n');

      const restockMsg = `*IMPORTADORA RIVERO*
*GUÍA DE REPOSICIÓN A TIENDA: ${note.note_code}*
---------------------------------------
*Destino:* ${note.delivery_destination || 'TIENDA CENTRAL'}
*Fecha:* ${note.date}
*Solicitado por:* ${note.seller_name || 'TIENDA'}
*Estado:* ${note.status === 'RECIBIDO' ? 'RECIBIDO EN TIENDA' : 'EN CURSO (Por despachar)'}

*MERCADERÍA SOLICITADA A ALMACÉN:*
${restockItemsText}

---------------------------------------
*Total Cajas:* ${computedTotalBoxes} cajas (${computedTotalUnits} unidades)
${note.notes ? `*Observaciones:* ${note.notes}\n` : ''}_Nota interna de traslado Almacén -> Tienda (Sin cobro)._`;

      window.open(`https://wa.me/?text=${encodeURIComponent(restockMsg)}`, '_blank');
      return;
    }

    const itemsText = (note.items || []).map((it, idx) => {
      const modeText = it.sale_mode === 'CAJA' ? `${it.boxes_count} cjs (${it.units_per_box} u/cj)` : `${it.quantity} unid`;
      const alistar = it.warehouse_source ? ` [Alistar: ${it.warehouse_source}]` : '';
      return `${idx + 1}. *${it.description}* (${it.sku}): ${modeText} x Bs ${Number(it.unit_price).toFixed(2)} = Bs ${Number(it.subtotal).toFixed(2)}${alistar}`;
    }).join('\n');

    let deliveryText = note.delivery_type ? `${note.delivery_type} - ` : '';
    deliveryText += (note.delivery_destination || note.customer_address || 'Cochabamba');

    const message = `*IMPORTADORA RIVERO*
*NOTA DE VENTA: ${note.note_code}*
---------------------------------------
*Cliente:* ${note.customer_name}
*Lugar de Entrega:* ${deliveryText}
${note.delivery_location_url ? `*Ubicación Maps:* ${note.delivery_location_url}\n` : ''}*Fecha:* ${note.date}
*Fecha Límite:* ${note.due_date || note.date}
*Encargado:* ${note.seller_name || 'DANIEL'}

*DETALLE DE MERCADERÍA:*
${itemsText}

---------------------------------------
*TOTAL NOTA:* Bs ${Number(note.total_amount).toFixed(2)}
*A CUENTA (A/C):* Bs ${Number(note.paid_amount).toFixed(2)}
*SALDO PENDIENTE:* Bs ${Number(note.balance_amount).toFixed(2)}
*ESTADO:* ${note.status}

_Gracias por su preferencia. Importadora Rivero - Simplificamos tu esfuerzo._`;

    const encoded = encodeURIComponent(message);
    const url = phone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  // Format currency
  const formatBs = (val) => {
    const num = Number(val) || 0;
    return num.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const getWarehouseLabel = (src) => {
    if (src === 'TIENDA') return 'TIENDA';
    if (src === 'CASA CUBANO') return 'C. CUBANO';
    return 'ALMACÉN';
  };

  // Determine scale styles
  const getContainerStyle = () => {
    let padding = '24px 26px';
    if (marginSize === 'estrecho') padding = '14px 16px';
    if (marginSize === 'compacto') padding = '8px 10px';

    return {
      padding,
      transform: `scale(${scale / 100})`,
      transformOrigin: 'top center',
      width: '100%',
      maxWidth: paperSize === 'media-carta' ? '820px' : '920px',
      margin: '0 auto',
      background: '#ffffff',
      color: '#0f172a',
      fontFamily: "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      borderRadius: '6px'
    };
  };

  return (
    <div className="modal-overlay" style={{ zIndex: 1100, overflowY: 'auto', padding: '12px' }}>
      <div 
        className="modal-content" 
        style={{ 
          maxWidth: '1050px', 
          width: '100%',
          background: 'var(--bg-modal)', 
          border: '1px solid var(--border-glass)',
          borderRadius: '18px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.55)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Controls Toolbar (Hidden when printing) */}
        <div className="no-print px-4 py-3 sm:px-6 sm:py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-500/12 border border-orange-500/30 flex items-center justify-center text-[#FF8C00] shrink-0">
              <Printer size={20} />
            </div>
            <div className="min-w-0">
              <div className="font-heading text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight">
                Impresión & Despacho: <span className="text-[#FF8C00] font-mono">{note.note_code}</span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 m-0">
                {isRestock
                  ? 'Guía interna de reposición Almacén → Tienda (Sin precios ni cobro)'
                  : 'Ajusta tamaño de hoja, márgenes y envía por WhatsApp al cliente'}
              </p>
            </div>
          </div>

          {/* Quick Settings */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Paper Size */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 pl-2 pr-1">Hoja:</span>
              <button 
                type="button" 
                onClick={() => setPaperSize('carta')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  paperSize === 'carta'
                    ? 'bg-[#FF8C00] text-[#0D0D0D] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                }`}
              >
                Carta (A4)
              </button>
              <button 
                type="button" 
                onClick={() => setPaperSize('media-carta')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  paperSize === 'media-carta'
                    ? 'bg-[#FF8C00] text-[#0D0D0D] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                }`}
              >
                Media Carta
              </button>
            </div>

            {/* Margins */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Margen:</span>
              <select 
                value={marginSize} 
                onChange={(e) => setMarginSize(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 dark:text-white outline-none cursor-pointer pr-1"
              >
                <option value="normal" className="bg-white dark:bg-slate-900">Normal</option>
                <option value="estrecho" className="bg-white dark:bg-slate-900">Estrecho</option>
                <option value="compacto" className="bg-white dark:bg-slate-900">Compacto</option>
              </select>
            </div>

            {/* Scale */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Escala:</span>
              <select 
                value={scale} 
                onChange={(e) => setScale(Number(e.target.value))}
                className="bg-transparent text-xs font-bold text-slate-800 dark:text-white outline-none cursor-pointer pr-1"
              >
                <option value={100} className="bg-white dark:bg-slate-900">100%</option>
                <option value={90} className="bg-white dark:bg-slate-900">90%</option>
                <option value={80} className="bg-white dark:bg-slate-900">80%</option>
              </select>
            </div>

            {/* Action Buttons */}
            <button 
              type="button"
              onClick={handleWhatsApp}
              className="btn btn-emerald"
              style={{ fontSize: '0.78rem', padding: '7px 13px', gap: '6px' }}
              title="Compartir por WhatsApp"
            >
              <Share2 size={14} />
              <span>WhatsApp</span>
            </button>

            <button 
              type="button"
              onClick={handlePrint}
              className="btn btn-primary"
              style={{ fontSize: '0.78rem', padding: '7px 15px', gap: '6px', fontWeight: 800 }}
            >
              <Printer size={14} />
              <span>Imprimir</span>
            </button>

            <button 
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Cerrar"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Printable Sheet Viewport */}
        <div style={{ 
          padding: '16px', 
          background: '#64748b',
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
          overflowY: 'auto',
          overflowX: 'auto',
          maxHeight: 'calc(92dvh - 82px)',
          display: 'block'
        }}>
          {/* THE PHYSICAL SHEET (Executive Clean Print Design with Original Logo) */}
          <div 
            id="printable-sale-note" 
            className="printable-document"
            style={{ ...getContainerStyle(), minWidth: '680px', boxShadow: '0 10px 30px rgba(0,0,0,0.22)' }}
          >
            {/* EXECUTIVE HEADER WITH ORIGINAL LOGO */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              paddingBottom: '12px',
              marginBottom: '14px',
              borderBottom: '3px solid #FF8C00'
            }}>
              {/* Left: Original Logo + Subtítulo comercial */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                {/* Recorte exacto al área visible del logo original transparente */}
                <div style={{
                  height: '62px',
                  width: '215px',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  flexShrink: 0
                }}>
                  <img
                    src="/logo-importadora-rivero.png"
                    alt="Importadora Rivero"
                    style={{
                      width: '215px',
                      height: 'auto',
                      objectFit: 'contain',
                      display: 'block',
                      marginTop: '2px'
                    }}
                  />
                </div>

                <div style={{
                  borderLeft: '2px solid #e2e8f0',
                  paddingLeft: '14px',
                  lineHeight: 1.35
                }}>
                  <div style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: '#0D0D0D',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase'
                  }}>
                    VENTAS POR MAYOR Y MENOR
                  </div>
                  <div style={{
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    color: '#64748b'
                  }}>
                    Herramientas Eléctricas, Manuales & Ferretería
                  </div>
                  <div style={{
                    fontSize: '0.66rem',
                    fontWeight: 600,
                    color: '#64748b'
                  }}>
                    Cochabamba, Bolivia
                  </div>
                </div>
              </div>

              {/* Right: Document Code Box (Crisp High-Contrast) */}
              <div style={{
                textAlign: 'right',
                background: isRestock ? '#eef2ff' : '#fff7ed',
                border: `1.5px solid ${isRestock ? '#6366f1' : '#FF8C00'}`,
                borderRadius: '10px',
                padding: '8px 14px',
                minWidth: '185px'
              }}>
                <div style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: isRestock ? '#4338ca' : '#c2410c',
                  marginBottom: '2px'
                }}>
                  {isRestock ? 'GUÍA DE REPOSICIÓN A TIENDA' : 'NOTA DE DESPACHO & VENTA'}
                </div>
                <div style={{
                  fontSize: '1.45rem',
                  fontWeight: 900,
                  color: '#0D0D0D',
                  fontFamily: "'JetBrains Mono', monospace",
                  letterSpacing: '0.03em',
                  lineHeight: 1.1
                }}>
                  {note.note_code}
                </div>
              </div>
            </div>

            {/* METADATA GRID (Adaptado: Reposición sin datos de cobro vs Venta completa) */}
            {isRestock ? (
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                marginBottom: '14px',
                fontSize: '0.80rem',
                border: '1.5px solid #cbd5e1',
                borderRadius: '6px'
              }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '7px 10px', fontWeight: 800, width: '16%', background: '#f1f5f9', color: '#334155', fontSize: '0.72rem', letterSpacing: '0.04em' }}>
                      DESTINO:
                    </td>
                    <td style={{ padding: '7px 10px', fontWeight: 800, fontSize: '0.90rem', width: '44%', color: '#0f172a', background: '#ffffff' }}>
                      {note.delivery_destination || note.customer_name || 'TIENDA CENTRAL'}
                    </td>
                    <td style={{ padding: '7px 10px', fontWeight: 800, width: '16%', background: '#f1f5f9', color: '#334155', fontSize: '0.72rem', letterSpacing: '0.04em' }}>
                      FECHA:
                    </td>
                    <td style={{ padding: '7px 10px', fontWeight: 800, width: '24%', color: '#0f172a', fontFamily: 'monospace', background: '#ffffff' }}>
                      {note.date}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '7px 10px', fontWeight: 800, background: '#f1f5f9', color: '#334155', fontSize: '0.72rem', letterSpacing: '0.04em' }}>
                      SOLICITADO POR:
                    </td>
                    <td style={{ padding: '7px 10px', fontWeight: 800, color: '#0f172a', background: '#ffffff' }}>
                      {note.seller_name || 'TIENDA'}
                    </td>
                    <td style={{ padding: '7px 10px', fontWeight: 800, background: '#f1f5f9', color: '#334155', fontSize: '0.72rem', letterSpacing: '0.04em' }}>
                      OPERACIÓN:
                    </td>
                    <td style={{ padding: '7px 10px', fontWeight: 700, color: '#4338ca', background: '#ffffff' }}>
                      Almacén → Tienda (Interno)
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                marginBottom: '14px',
                fontSize: '0.80rem',
                border: '1.5px solid #cbd5e1'
              }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '6px 10px', fontWeight: 800, width: '14%', background: '#f1f5f9', color: '#334155', fontSize: '0.72rem' }}>
                      CLIENTE:
                    </td>
                    <td style={{ padding: '6px 10px', fontWeight: 800, fontSize: '0.90rem', width: '46%', color: '#0f172a', background: '#ffffff' }}>
                      {note.customer_name}
                    </td>
                    <td style={{ padding: '6px 10px', fontWeight: 800, width: '15%', background: '#f1f5f9', color: '#334155', fontSize: '0.72rem' }}>
                      FECHA:
                    </td>
                    <td style={{ padding: '6px 10px', fontWeight: 800, width: '25%', color: '#0f172a', fontFamily: 'monospace', background: '#ffffff' }}>
                      {note.date}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '6px 10px', fontWeight: 800, background: '#f1f5f9', color: '#334155', fontSize: '0.72rem' }}>
                      DIRECCIÓN:
                    </td>
                    <td style={{ padding: '6px 10px', fontWeight: 600, color: '#334155', background: '#ffffff' }}>
                      {note.customer_address || 'Cochabamba'}
                    </td>
                    <td style={{ padding: '6px 10px', fontWeight: 800, background: '#f1f5f9', color: '#334155', fontSize: '0.72rem' }}>
                      F. LÍMITE PAGO:
                    </td>
                    <td style={{ padding: '6px 10px', fontWeight: 800, color: '#0f172a', fontFamily: 'monospace', background: '#ffffff' }}>
                      {note.due_date || note.date}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 10px', fontWeight: 800, background: '#f1f5f9', color: '#334155', fontSize: '0.72rem' }}>
                      ENTREGA:
                    </td>
                    <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0369a1', background: '#ffffff' }}>
                      <span>{note.delivery_type ? `${note.delivery_type}: ` : ''}{note.delivery_destination || note.customer_address || 'ENTREGA EN TIENDA / ALMACÉN'}</span>
                      {note.delivery_location_url && (
                        <a href={note.delivery_location_url} target="_blank" rel="noreferrer" style={{ marginLeft: '8px', color: '#0284c7', textDecoration: 'underline', fontWeight: 800, fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                          <MapPin size={11} /> Ver Mapa
                        </a>
                      )}
                    </td>
                    <td style={{ padding: '6px 10px', fontWeight: 800, background: '#f1f5f9', color: '#334155', fontSize: '0.72rem' }}>
                      TELÉFONO:
                    </td>
                    <td style={{ padding: '6px 10px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace', background: '#ffffff' }}>
                      {note.customer_phone || '-'}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}

            {/* MERCHANDISE ITEMS TABLE */}
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '14px',
              fontSize: '0.79rem',
              border: '1.5px solid #0f172a'
            }}>
              <thead>
                <tr style={{ background: '#0f172a', color: '#ffffff', textAlign: 'center' }}>
                  <th style={{ padding: '8px 5px', width: '9%', borderRight: '1px solid #334155', fontSize: '0.70rem', letterSpacing: '0.04em' }}>CANT. CAJAS</th>
                  <th style={{ padding: '8px 5px', width: '9%', borderRight: '1px solid #334155', fontSize: '0.70rem', letterSpacing: '0.04em' }}>
                    {isRestock ? 'U / CAJA' : 'CANT. UNI.'}
                  </th>
                  <th style={{ padding: '8px 5px', width: isRestock ? '10%' : '7%', borderRight: '1px solid #334155', fontSize: '0.70rem', letterSpacing: '0.04em' }}>
                    {isRestock ? 'TOTAL UNI.' : 'UN/ MED'}
                  </th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderRight: '1px solid #334155', fontSize: '0.70rem', letterSpacing: '0.04em' }}>DETALLE DEL PRODUCTO</th>
                  <th style={{ padding: '8px 8px', width: isRestock ? '16%' : '13%', borderRight: '1px solid #334155', fontSize: '0.70rem', letterSpacing: '0.04em' }}>CÓDIGO</th>
                  {!isRestock && (
                    <>
                      <th style={{ padding: '8px 6px', width: '10%', textAlign: 'right', borderRight: '1px solid #334155', fontSize: '0.70rem', letterSpacing: '0.04em' }}>PRECIO (Bs)</th>
                      <th style={{ padding: '8px 6px', width: '12%', textAlign: 'right', borderRight: '1px solid #334155', fontSize: '0.70rem', letterSpacing: '0.04em' }}>SUBTOTAL (Bs)</th>
                    </>
                  )}
                  <th style={{ padding: '8px 6px', width: isRestock ? '13%' : '11%', fontSize: '0.70rem', letterSpacing: '0.04em' }}>ALISTAR EN</th>
                </tr>
              </thead>
              <tbody>
                {(note.items || []).map((it, idx) => {
                  const isBox = it.sale_mode === 'CAJA';
                  const rowUnits = isBox
                    ? (Number(it.boxes_count || 0) * Number(it.units_per_box || 1))
                    : Number(it.quantity || 0);
                  const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';

                  return (
                    <tr key={it.id || idx} style={{ background: bg, borderBottom: '1px solid #cbd5e1' }}>
                      <td style={{ padding: '7px 5px', textAlign: 'center', fontWeight: 900, fontSize: '0.86rem', color: '#0f172a', borderRight: '1px solid #e2e8f0' }}>
                        {isBox ? it.boxes_count : '-'}
                      </td>
                      <td style={{ padding: '7px 5px', textAlign: 'center', fontWeight: 700, color: '#334155', borderRight: '1px solid #e2e8f0' }}>
                        {isBox ? it.units_per_box : it.quantity}
                      </td>
                      <td style={{ padding: '7px 5px', textAlign: 'center', fontWeight: isRestock ? 800 : 600, fontSize: isRestock ? '0.80rem' : '0.72rem', color: isRestock ? '#0f172a' : '#64748b', borderRight: '1px solid #e2e8f0' }}>
                        {isRestock ? `${rowUnits} u.` : (it.unit_med || 'UNI')}
                      </td>
                      <td style={{ padding: '7px 10px', fontWeight: 700, color: '#0f172a', borderRight: '1px solid #e2e8f0', lineHeight: 1.3 }}>
                        {it.description}
                      </td>
                      <td style={{ padding: '7px 8px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", fontWeight: 800, color: '#0369a1', fontSize: '0.80rem', borderRight: '1px solid #e2e8f0' }}>
                        {it.sku}
                      </td>
                      {!isRestock && (
                        <>
                          <td style={{ padding: '7px 6px', textAlign: 'right', fontWeight: 600, fontFamily: 'monospace', borderRight: '1px solid #e2e8f0' }}>
                            {formatBs(it.unit_price)}
                          </td>
                          <td style={{ padding: '7px 6px', textAlign: 'right', fontWeight: 800, fontFamily: 'monospace', color: '#0f172a', borderRight: '1px solid #e2e8f0' }}>
                            {formatBs(it.subtotal)}
                          </td>
                        </>
                      )}
                      <td style={{ 
                        padding: '6px 5px', 
                        textAlign: 'center', 
                        fontSize: '0.68rem', 
                        fontWeight: 800, 
                        letterSpacing: '0.03em',
                        color: it.warehouse_source === 'TIENDA' ? '#92400e' : it.warehouse_source === 'CASA CUBANO' ? '#6b21a8' : '#065f46',
                        background: it.warehouse_source === 'TIENDA' ? '#fef3c7' : it.warehouse_source === 'CASA CUBANO' ? '#f3e8ff' : '#d1fae5'
                      }}>
                        {getWarehouseLabel(it.warehouse_source)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                {isRestock ? (
                  /* Totales limpios para Reposición (SIN montos en Bs) */
                  <tr style={{ background: '#f1f5f9', borderTop: '2px solid #0f172a', fontWeight: 800 }}>
                    <td style={{ padding: '8px 5px', textAlign: 'center', fontSize: '0.95rem', fontWeight: 900, color: '#0f172a', borderRight: '1px solid #cbd5e1' }}>
                      {computedTotalBoxes}
                    </td>
                    <td style={{ padding: '8px 5px', textAlign: 'center', fontSize: '0.72rem', color: '#64748b', borderRight: '1px solid #cbd5e1' }}>
                      CAJAS
                    </td>
                    <td style={{ padding: '8px 5px', textAlign: 'center', fontSize: '0.88rem', fontWeight: 900, color: '#0f172a', borderRight: '1px solid #cbd5e1' }}>
                      {computedTotalUnits} u.
                    </td>
                    <td colSpan="3" style={{ padding: '8px 12px', textAlign: 'right', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#334155', fontSize: '0.76rem' }}>
                      TOTAL MERCADERÍA SOLICITADA: <strong>{computedTotalBoxes} CAJAS</strong> ({computedTotalUnits} UNIDADES)
                    </td>
                  </tr>
                ) : (
                  /* Totales comerciales para Nota de Venta */
                  <tr style={{ background: '#f1f5f9', borderTop: '2px solid #0f172a', fontWeight: 800 }}>
                    <td style={{ padding: '7px 5px', textAlign: 'center', fontSize: '0.92rem', color: '#0f172a', borderRight: '1px solid #cbd5e1' }}>
                      {computedTotalBoxes}
                    </td>
                    <td colSpan="5" style={{ padding: '7px 10px', textAlign: 'right', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#334155' }}>
                      TOTAL CAJAS / TOTAL PEDIDO:
                    </td>
                    <td style={{ padding: '7px 8px', textAlign: 'right', fontSize: '0.95rem', fontWeight: 900, fontFamily: 'monospace', color: '#0f172a', borderRight: '1px solid #cbd5e1' }}>
                      Bs {formatBs(note.total_amount)}
                    </td>
                    <td style={{ background: '#e2e8f0' }}></td>
                  </tr>
                )}
              </tfoot>
            </table>

            {/* Bottom Section: Restock Status OR Payments Breakdown + Totals */}
            {isRestock ? (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                border: '1.5px solid #cbd5e1',
                borderRadius: '8px',
                padding: '10px 14px',
                background: '#f8fafc'
              }}>
                <div style={{ fontSize: '0.76rem', color: '#334155', lineHeight: 1.5 }}>
                  <div><strong>SOLICITADO POR:</strong> {note.seller_name || 'TIENDA'}</div>
                  <div><strong>DOCUMENTO:</strong> Guía interna de reposición de Almacén a Tienda (Sin cobro ni deuda)</div>
                  {note.notes && <div><strong>OBSERVACIONES:</strong> {note.notes}</div>}
                </div>
                <div style={{
                  padding: '8px 14px',
                  textAlign: 'center',
                  fontWeight: 900,
                  fontSize: '0.78rem',
                  letterSpacing: '0.05em',
                  borderRadius: '8px',
                  border: '1.5px solid',
                  whiteSpace: 'nowrap',
                  background: note.status === 'RECIBIDO' ? '#dcfce7' : '#e0e7ff',
                  color: note.status === 'RECIBIDO' ? '#15803d' : '#3730a3',
                  borderColor: note.status === 'RECIBIDO' ? '#86efac' : '#a5b4fc'
                }}>
                  ESTADO: {note.status === 'RECIBIDO' ? 'RECIBIDO EN TIENDA' : 'EN CURSO (POR DESPACHAR)'}
                </div>
              </div>
            ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1.4fr 1fr',
              gap: '12px',
              border: '1.5px solid #cbd5e1',
              borderRadius: '8px',
              padding: '10px 14px',
              background: '#f8fafc'
            }}>
              {/* Left Column: Payments History / A Cuenta */}
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#475569', letterSpacing: '0.05em', display: 'block', marginBottom: '4px' }}>
                  REGISTRO DE ABONOS Y PAGOS A CUENTA (A/C):
                </span>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', marginBottom: '8px' }}>
                  <thead>
                    <tr style={{ background: '#e2e8f0', color: '#0f172a', textAlign: 'left' }}>
                      <th style={{ padding: '4px 6px' }}>VENDEDOR</th>
                      <th style={{ padding: '4px 6px' }}>FORMA DE PAGO</th>
                      <th style={{ padding: '4px 6px' }}>FECHA</th>
                      <th style={{ padding: '4px 6px', textAlign: 'right' }}>ABONO (A/C)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(note.payments && note.payments.length > 0) ? (
                      note.payments.map((p, idx) => (
                        <tr key={p.id || idx} style={{ borderBottom: '1px solid #cbd5e1' }}>
                          <td style={{ padding: '4px 6px', fontWeight: 700 }}>{p.registered_by || note.seller_name || 'DANIEL'}</td>
                          <td style={{ padding: '4px 6px' }}>{p.payment_method} {p.account_info ? `(${p.account_info})` : ''}</td>
                          <td style={{ padding: '4px 6px' }}>{p.payment_date}</td>
                          <td style={{ padding: '4px 6px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                            Bs {formatBs(p.amount)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" style={{ padding: '8px', textAlign: 'center', color: '#94a3b8', fontStyle: 'italic' }}>
                          Sin abonos iniciales registrados (Venta a crédito total).
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Observations & Destino */}
                <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '6px' }}>
                  <div><strong>RESPONSABLE:</strong> {note.seller_name || 'DANIEL'}</div>
                  {note.notes && <div><strong>OBSERVACIONES:</strong> {note.notes}</div>}
                </div>
              </div>

              {/* Right Column: Financial Liquidation Card */}
              <div style={{
                background: '#ffffff',
                border: '1.5px solid #0f172a',
                padding: '10px 14px',
                borderRadius: '6px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #e2e8f0', fontSize: '0.85rem' }}>
                    <span style={{ fontWeight: 700, color: '#334155' }}>TOTAL NOTA:</span>
                    <span style={{ fontWeight: 900, color: '#0f172a', fontFamily: 'monospace' }}>
                      Bs {formatBs(note.total_amount)}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #e2e8f0', fontSize: '0.85rem' }}>
                    <span style={{ fontWeight: 700, color: '#059669' }}>A CUENTA (A/C):</span>
                    <span style={{ fontWeight: 800, color: '#059669', fontFamily: 'monospace' }}>
                      Bs {formatBs(note.paid_amount)}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '1rem', borderBottom: '2px solid #0f172a' }}>
                    <span style={{ fontWeight: 900, color: '#dc2626' }}>SALDO PENDIENTE:</span>
                    <span style={{ fontWeight: 900, color: '#dc2626', fontFamily: 'monospace' }}>
                      Bs {formatBs(note.balance_amount)}
                    </span>
                  </div>
                </div>

                {/* Status Badge */}
                <div style={{
                  marginTop: '10px',
                  padding: '6px',
                  textAlign: 'center',
                  fontWeight: 900,
                  fontSize: '0.84rem',
                  letterSpacing: '0.07em',
                  borderRadius: '6px',
                  border: '1.5px solid',
                  background: note.status === 'PAGADO' ? '#dcfce7' : '#fef3c7',
                  color: note.status === 'PAGADO' ? '#15803d' : '#b45309',
                  borderColor: note.status === 'PAGADO' ? '#86efac' : '#fde68a'
                }}>
                  ESTADO: {note.status}
                </div>
              </div>
            </div>
            )}

            {/* Signature footer for reception */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '24px',
              marginTop: '26px',
              paddingTop: '18px',
              borderTop: '1px dashed #cbd5e1',
              textAlign: 'center',
              fontSize: '0.70rem',
              fontWeight: 700,
              color: '#475569'
            }}>
              <div>
                <div style={{ borderBottom: '1px solid #64748b', marginBottom: '5px', height: '24px' }}></div>
                <span>DESPACHADO POR (ALMACÉN)</span>
              </div>
              <div>
                <div style={{ borderBottom: '1px solid #64748b', marginBottom: '5px', height: '24px' }}></div>
                <span>{isRestock ? `SOLICITADO POR (${note.seller_name || 'TIENDA'})` : `VENDEDOR / CAJA (${note.seller_name || 'DANIEL'})`}</span>
              </div>
              <div>
                <div style={{ borderBottom: '1px solid #64748b', marginBottom: '5px', height: '24px' }}></div>
                <span>{isRestock ? 'RECIBIDO EN TIENDA (FIRMA / SELLO)' : 'CONFORME CLIENTE (FIRMA / SELLO)'}</span>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '0.65rem', color: '#94a3b8' }}>
              IMPORTADORA RIVERO • Documento de Control Interno y Remisión • {new Date().toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
