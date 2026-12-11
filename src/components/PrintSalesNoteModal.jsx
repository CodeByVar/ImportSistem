import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  Printer, 
  X, 
  MapPin,
  Image as ImageIcon,
  FileDown,
  MessageSquare,
  CheckCircle2,
  Loader2,
  Phone,
  ExternalLink,
  Zap,
  User,
  Calendar,
  Truck
} from 'lucide-react';
import {
  generateNotePngFile,
  generateNotePdfFile,
  triggerFileDownload
} from '../utils/noteExport';

export default function PrintSalesNoteModal({ 
  isOpen, 
  onClose, 
  note 
}) {
  const [paperSize, setPaperSize] = useState('carta'); // 'carta' (Letter) or 'media-carta' (Half Letter)
  const [marginSize, setMarginSize] = useState('normal'); // 'normal', 'estrecho', 'compacto'
  const [scale, setScale] = useState(100); // 100, 90, 80
  const [exportBusy, setExportBusy] = useState(''); // '' | 'png' | 'pdf'
  const [shareFeedback, setShareFeedback] = useState('');
  const [lastWaUrl, setLastWaUrl] = useState('');
  const [waPhone, setWaPhone] = useState('');

  useEffect(() => {
    if (isOpen && note) {
      document.body.classList.add('printing-sale-note');
      setWaPhone((note.customer_phone || '').trim());
      setShareFeedback('');
      setLastWaUrl('');
      return () => {
        document.body.classList.remove('printing-sale-note');
      };
    }
    document.body.classList.remove('printing-sale-note');
    return undefined;
  }, [isOpen, note]);

  if (!isOpen || !note) return null;

  const isRestock = note.note_type === 'REPOSICION_TIENDA' || String(note.note_code || '').startsWith('REP-');
  const isQuote = !isRestock && (note.note_type === 'COTIZACION' || note.status === 'COTIZACION' || String(note.note_code || '').startsWith('COT-'));

  const computedTotalBoxes =
    note.total_boxes !== undefined && note.total_boxes !== null
      ? Number(note.total_boxes)
      : (note.items || []).reduce((acc, c) => acc + (c.sale_mode === 'CAJA' ? Number(c.boxes_count || 0) : 0), 0);

  const handlePrint = () => {
    window.print();
  };

  const getWhatsAppDirectUrl = (captionText = '') => {
    const digits = (waPhone || '').replace(/\D/g, '');
    const cleanPhone = digits ? (digits.startsWith('591') ? digits : `591${digits}`) : '';
    const params = new URLSearchParams();
    if (cleanPhone) params.set('phone', cleanPhone);
    if (captionText) params.set('text', captionText);
    const qs = params.toString();
    return qs ? `https://api.whatsapp.com/send?${qs}` : 'https://web.whatsapp.com/';
  };

  const showShareFeedback = (msg, waUrl = '') => {
    setShareFeedback(msg);
    setLastWaUrl(waUrl);
  };

  const handleShareWhatsAppImage = async () => {
    if (exportBusy) return;
    setExportBusy('png');

    const docLabel = isRestock ? 'Guía de Reposición' : isQuote ? 'Cotización / Proforma' : 'Nota de Venta';
    const introMsg = `Hola, le envío su *${docLabel} ${note.note_code}* (${note.customer_name || 'Importadora Rivero'}).`;
    const waUrl = getWhatsAppDirectUrl(introMsg);
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    // En escritorio pre-abrimos la pestaña de WhatsApp sincrónicamente para evitar bloqueo de popups
    let preOpenedWa = null;
    if (!isMobile) {
      preOpenedWa = window.open('about:blank', '_blank');
    }

    try {
      const { blob, file, filename } = await generateNotePngFile(note);

      // Móvil / App: compartir imagen PNG adjunta directo a WhatsApp
      if (isMobile && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `${docLabel} ${note.note_code}`,
            text: introMsg
          });
          showShareFeedback('¡Imagen enviada / compartida a WhatsApp!', waUrl);
          return;
        } catch (shareErr) {
          if (shareErr?.name === 'AbortError') return;
        }
      }

      // Copiar imagen HD al portapapeles (para Ctrl+V instantáneo en WhatsApp Web/Desktop)
      let copied = false;
      if (navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
          copied = true;
        } catch {
          copied = false;
        }
      }

      // Descargar respaldo PNG
      triggerFileDownload(blob, filename);

      // Conectar / abrir WhatsApp directamente al número elegido (o selector de contactos)
      if (preOpenedWa && !preOpenedWa.closed) {
        preOpenedWa.location.href = waUrl;
      } else {
        window.open(waUrl, '_blank');
      }

      showShareFeedback(
        copied
          ? `¡Imagen HD copiada y descargada (${filename})! WhatsApp se abrió: solo presiona Ctrl+V en el chat para pegarla y enviarla.`
          : `¡Imagen descargada (${filename})! WhatsApp se abrió: adjunta o arrastra el archivo en el chat.`,
        waUrl
      );
    } catch (err) {
      if (preOpenedWa && !preOpenedWa.closed) preOpenedWa.close();
      alert('No se pudo generar la imagen: ' + err.message);
    } finally {
      setExportBusy('');
    }
  };

  const handleShareWhatsAppPdf = async () => {
    if (exportBusy) return;
    setExportBusy('pdf');

    const docLabel = isRestock ? 'Guía de Reposición' : isQuote ? 'Cotización / Proforma' : 'Nota de Venta';
    const introMsg = `Hola, le envío en PDF su *${docLabel} ${note.note_code}* (${note.customer_name || 'Importadora Rivero'}).`;
    const waUrl = getWhatsAppDirectUrl(introMsg);
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    // En escritorio pre-abrimos la pestaña de WhatsApp sincrónicamente para evitar bloqueo de popups
    let preOpenedWa = null;
    if (!isMobile) {
      preOpenedWa = window.open('about:blank', '_blank');
    }

    try {
      const { blob, file, filename } = await generateNotePdfFile(note, paperSize);

      // Móvil / App: compartir PDF adjunto directo a WhatsApp
      if (isMobile && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `${docLabel} ${note.note_code}`,
            text: introMsg
          });
          showShareFeedback('¡PDF compartido directo a WhatsApp!', waUrl);
          return;
        } catch (shareErr) {
          if (shareErr?.name === 'AbortError') return;
        }
      }

      // Descargar PDF real y abrir WhatsApp directamente al número elegido
      triggerFileDownload(blob, filename);

      if (preOpenedWa && !preOpenedWa.closed) {
        preOpenedWa.location.href = waUrl;
      } else {
        window.open(waUrl, '_blank');
      }

      showShareFeedback(
        `¡PDF descargado (${filename})! WhatsApp se abrió: arrastra o adjunta el archivo PDF en el chat para enviarlo.`,
        waUrl
      );
    } catch (err) {
      if (preOpenedWa && !preOpenedWa.closed) preOpenedWa.close();
      alert('No se pudo generar el PDF: ' + err.message);
    } finally {
      setExportBusy('');
    }
  };

  const handleWhatsApp = () => {
    if (isRestock) {
      const restockItemsText = (note.items || []).map((it, idx) => {
        const modeText = it.sale_mode === 'CAJA'
          ? `${it.boxes_count} cj (${it.units_per_box} u/cj)`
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
*Total Cajas:* ${computedTotalBoxes} cajas
${note.notes ? `*Observaciones:* ${note.notes}\n` : ''}_Nota interna de traslado Almacén -> Tienda (Sin cobro)._`;

      window.open(getWhatsAppDirectUrl(restockMsg), '_blank');
      return;
    }

    if (isQuote) {
      const quoteItemsText = (note.items || []).map((it, idx) => {
        const modeText = it.sale_mode === 'CAJA' ? `${it.boxes_count} cjs (${it.units_per_box} u/cj)` : `${it.quantity} unid`;
        return `${idx + 1}. *${it.description}* (${it.sku}): ${modeText} x Bs ${Number(it.unit_price).toFixed(2)} = Bs ${Number(it.subtotal).toFixed(2)}`;
      }).join('\n');

      const quoteMsg = `*IMPORTADORA RIVERO*
*COTIZACIÓN / PROFORMA: ${note.note_code}*
---------------------------------------
*Cliente:* ${note.customer_name}
*Fecha:* ${note.date}
*Válida hasta:* ${note.due_date || note.date}
*Atendido por:* ${note.seller_name || 'VENTAS'}

*DETALLE COTIZADO:*
${quoteItemsText}

---------------------------------------
*TOTAL COTIZACIÓN:* Bs ${Number(note.total_amount).toFixed(2)}
${note.notes ? `*Observaciones:* ${note.notes}\n` : ''}_Cotización referencial. Confírmenos para proceder con su Nota de Venta y despacho._`;

      window.open(getWhatsAppDirectUrl(quoteMsg), '_blank');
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
${note.delivery_location_url ? `*Ubicación Maps:* ${note.delivery_location_url}\n` : ''}*Fecha Pedido:* ${note.date}
${note.delivery_date && note.delivery_date !== note.date ? `*Fecha Entrega:* ${note.delivery_date}\n` : ''}*Fecha Límite:* ${note.due_date || note.date}
*Encargado:* ${note.seller_name || 'DANIEL'}

*DETALLE DE MERCADERÍA:*
${itemsText}

---------------------------------------
*TOTAL NOTA:* Bs ${Number(note.total_amount).toFixed(2)}
*A CUENTA (A/C):* Bs ${Number(note.paid_amount).toFixed(2)}
*SALDO PENDIENTE:* Bs ${Number(note.balance_amount).toFixed(2)}
*ESTADO:* ${note.status}

_Gracias por su preferencia. Importadora Rivero - Simplificamos tu esfuerzo._`;

    window.open(getWhatsAppDirectUrl(message), '_blank');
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

  const formatItemQtyDisplay = (it) => {
    const isBox = it.sale_mode === 'CAJA';
    if (isBox) return String(it.units_per_box || 1);
    const isDoc = /^DOC/i.test(String(it.unit_med || '').trim());
    const q = Number(it.quantity || 0);
    if (isDoc) {
      const qFmt = q.toLocaleString('es-BO', { maximumFractionDigits: 2 });
      const pcs = Math.round(q * 12);
      if (it.sale_mode === 'UNIDAD_SUELTA' || !Number.isInteger(q)) {
        return `${qFmt} (${pcs} u.)`;
      }
      return qFmt;
    }
    return q.toLocaleString('es-BO', { maximumFractionDigits: 2 });
  };

  // Determine scale styles
  const getContainerStyle = () => {
    return {
      padding: 0,
      transform: `scale(${scale / 100})`,
      transformOrigin: 'top center',
      width: '100%',
      maxWidth: paperSize === 'media-carta' ? '820px' : '920px',
      margin: '0 auto',
      background: '#ffffff',
      color: '#0B2241',
      fontFamily: "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      borderRadius: '10px',
      overflow: 'hidden',
      position: 'relative'
    };
  };

  const innerSheetPad = marginSize === 'compacto' ? '12px 14px 10px' : marginSize === 'estrecho' ? '18px 20px 14px' : '24px 28px 18px';

  return createPortal(
    <div id="siscontrol-print-portal">
      {/* Dynamic @page sizing according to user selection */}
      <style>{`
        @media print {
          @page {
            size: ${paperSize === 'media-carta' ? '215.9mm 139.7mm' : 'letter portrait'};
            margin: ${marginSize === 'compacto' ? '4mm' : marginSize === 'estrecho' ? '6mm' : '10mm'};
          }
        }
      `}</style>
      <div className="modal-overlay" style={{ zIndex: 10020, overflowY: 'auto', padding: '12px' }}>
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
                  : isQuote
                    ? 'Cotización / Proforma comercial — Envía en Imagen, PDF o texto por WhatsApp'
                    : 'Ajusta tamaño de hoja, imprime o envía en Imagen / PDF por WhatsApp'}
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

            <button 
              type="button"
              onClick={handlePrint}
              className="btn btn-primary"
              style={{ fontSize: '0.78rem', padding: '7px 14px', gap: '6px', fontWeight: 800 }}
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

        {/* Barra de Envío Directo a WhatsApp (Número editable + Imagen HD / PDF / Texto) */}
        <div className="no-print px-4 py-2.5 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-emerald-50/75 dark:bg-emerald-950/30 flex items-center justify-between flex-wrap gap-2.5">
          <div className="flex items-center gap-2 flex-1 min-w-[230px]">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800 dark:text-emerald-300 shrink-0">
              <Phone size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span>WhatsApp (+591):</span>
            </div>
            <input
              type="tel"
              value={waPhone}
              onChange={(e) => setWaPhone(e.target.value)}
              placeholder="Ingresa N° celular (o déjalo vacío para elegir contacto)..."
              className="form-input text-xs font-mono font-bold py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-700 text-slate-900 dark:text-white flex-1 min-w-[160px] max-w-[300px]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button 
              type="button"
              onClick={handleShareWhatsAppImage}
              disabled={Boolean(exportBusy)}
              className="btn btn-emerald"
              style={{ fontSize: '0.76rem', padding: '6px 12px', gap: '5px', fontWeight: 800 }}
              title="Generar imagen HD (PNG) y abrir WhatsApp directo al número"
            >
              {exportBusy === 'png' ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />}
              <span>Enviar Imagen (WA)</span>
            </button>

            <button 
              type="button"
              onClick={handleShareWhatsAppPdf}
              disabled={Boolean(exportBusy)}
              style={{
                fontSize: '0.76rem',
                padding: '6px 12px',
                gap: '5px',
                fontWeight: 800,
                borderRadius: '10px',
                background: '#dc2626',
                color: '#ffffff',
                border: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                cursor: exportBusy ? 'wait' : 'pointer',
                opacity: exportBusy ? 0.65 : 1
              }}
              title="Generar PDF real y abrir WhatsApp directo al número"
            >
              {exportBusy === 'pdf' ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />}
              <span>Enviar PDF (WA)</span>
            </button>

            <button 
              type="button"
              onClick={handleWhatsApp}
              className="btn btn-secondary"
              style={{ fontSize: '0.75rem', padding: '6px 10px', gap: '5px', color: '#059669', borderColor: 'rgba(16, 185, 129, 0.45)', background: '#ffffff' }}
              title="Enviar resumen en texto por WhatsApp"
            >
              <MessageSquare size={14} />
              <span>Texto</span>
            </button>
          </div>
        </div>

        {/* Feedback Banner after Image / PDF generation */}
        {shareFeedback && (
          <div className="no-print px-4 py-2.5 sm:px-6 bg-emerald-100/90 dark:bg-emerald-950/60 border-b border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200 text-xs sm:text-sm font-bold flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <CheckCircle2 size={16} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>{shareFeedback}</span>
            </div>
            {lastWaUrl && (
              <a
                href={lastWaUrl}
                target="_blank"
                rel="noreferrer"
                className="py-1 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 no-underline"
              >
                <ExternalLink size={12} />
                <span>Abrir WhatsApp</span>
              </a>
            )}
          </div>
        )}

        {/* Printable Sheet Viewport */}
        <div className="print-scroll-viewport" style={{ 
          padding: '16px', 
          background: '#64748b',
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
          overflowY: 'auto',
          overflowX: 'auto',
          maxHeight: 'calc(92dvh - 82px)',
          display: 'block'
        }}>
          {/* THE PHYSICAL SHEET (Diseño Corporativo Navy #0B2241 + Naranja Rivero #FF8C00) */}
          <div 
            id="printable-sale-note" 
            className="printable-document"
            style={{ ...getContainerStyle(), minWidth: '700px', boxShadow: '0 14px 36px rgba(11, 34, 65, 0.25)' }}
          >
            {/* Subtle diagonal corporate watermark ribbons */}
            <div style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: 'linear-gradient(132deg, rgba(11,34,65,0.035) 0%, rgba(11,34,65,0.035) 9%, transparent 9.2%, transparent 82%, rgba(11,34,65,0.04) 82.2%, rgba(11,34,65,0.04) 100%)',
              zIndex: 0
            }} />

            {/* MAIN CONTENT WRAPPER */}
            <div style={{ position: 'relative', zIndex: 1, padding: innerSheetPad }}>
              {/* 1. HEADER CORPORATIVO CON LOGO ORIGINAL + INSIGNIA INCLINADA NAVY/NARANJA */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '14px',
                marginBottom: '16px'
              }}>
                {/* Left: Original Logo + Golden-Orange Divider + Commercial Subtitle */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                  <div style={{
                    height: '68px',
                    width: '218px',
                    borderRadius: '18px',
                    background: '#0E1015',
                    border: '2px solid #9A5B13',
                    boxShadow: '0 3px 10px rgba(0, 0, 0, 0.22)',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 10px',
                    flexShrink: 0,
                    WebkitPrintColorAdjust: 'exact',
                    printColorAdjust: 'exact'
                  }}>
                    <img
                      src="/logo-importadora-rivero.png"
                      alt="Importadora Rivero"
                      style={{
                        width: '188px',
                        height: 'auto',
                        maxWidth: 'none',
                        objectFit: 'contain',
                        display: 'block'
                      }}
                    />
                  </div>

                  <div style={{
                    borderLeft: '2.5px solid #F59E0B',
                    paddingLeft: '14px',
                    lineHeight: 1.45
                  }}>
                    <div style={{
                      fontSize: '0.88rem',
                      fontWeight: 900,
                      color: '#0B2241',
                      letterSpacing: '0.03em',
                      textTransform: 'uppercase'
                    }}>
                      VENTAS POR MAYOR Y MENOR
                    </div>
                    <div style={{
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      color: '#334155',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      marginTop: '2px'
                    }}>
                      <Zap size={12} color="#FF8C00" fill="#FF8C00" style={{ flexShrink: 0 }} />
                      <span>Herramientas Eléctricas, Manuales & Ferretería</span>
                    </div>
                    <div style={{
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      color: '#334155',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      marginTop: '1px'
                    }}>
                      <MapPin size={12} color="#FF8C00" style={{ flexShrink: 0 }} />
                      <span>Cochabamba, Bolivia</span>
                    </div>
                  </div>
                </div>

                {/* Right: Slanted Deep Navy Document Code Pill with Vibrant Orange Accent Edge */}
                <div style={{
                  position: 'relative',
                  padding: '10px 26px 10px 28px',
                  minWidth: '220px',
                  textAlign: 'center',
                  background: '#0B2241',
                  color: '#ffffff',
                  borderRadius: '12px',
                  transform: 'skewX(-12deg)',
                  boxShadow: '6px 0 0 #FF8C00, 0 6px 16px rgba(11, 34, 65, 0.22)',
                  marginRight: '8px',
                  flexShrink: 0
                }}>
                  <div style={{ transform: 'skewX(12deg)' }}>
                    <div style={{
                      fontSize: '0.66rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.09em',
                      color: '#E2E8F0',
                      marginBottom: '2px'
                    }}>
                      {isRestock ? 'GUÍA DE REPOSICIÓN' : isQuote ? 'COTIZACIÓN / PROFORMA' : 'NOTA DE VENTA'}
                    </div>
                    <div style={{
                      fontSize: '1.65rem',
                      fontWeight: 900,
                      color: '#ffffff',
                      fontFamily: "'Montserrat', 'Inter', sans-serif",
                      letterSpacing: '0.03em',
                      lineHeight: 1.05
                    }}>
                      {note.note_code}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. TARJETA REDONDEADA DE METADATOS (CLIENTE / DESTINO Y FECHAS CON ÍCONOS NAVY) */}
              <div style={{
                background: '#F4F7FA',
                border: '1.5px solid #CBD5E1',
                borderRadius: '12px',
                padding: '12px 16px',
                marginBottom: '16px',
                display: 'grid',
                gridTemplateColumns: '1.35fr 1fr',
                gap: '16px'
              }}>
                {/* Left Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '0.80rem' }}>
                  {isRestock ? (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <MapPin size={15} color="#0B2241" style={{ flexShrink: 0 }} />
                        <span style={{ fontWeight: 700, color: '#475569', minWidth: '108px', fontSize: '0.73rem' }}>DESTINO:</span>
                        <span style={{ fontWeight: 900, color: '#0B2241', fontSize: '0.88rem' }}>{note.delivery_destination || note.customer_name || 'TIENDA CENTRAL'}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <User size={15} color="#0B2241" style={{ flexShrink: 0 }} />
                        <span style={{ fontWeight: 700, color: '#475569', minWidth: '108px', fontSize: '0.73rem' }}>SOLICITADO POR:</span>
                        <span style={{ fontWeight: 800, color: '#0B2241' }}>{note.seller_name || 'TIENDA'}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <User size={15} color="#0B2241" style={{ flexShrink: 0 }} />
                        <span style={{ fontWeight: 700, color: '#475569', minWidth: '86px', fontSize: '0.73rem' }}>CLIENTE:</span>
                        <span style={{ fontWeight: 900, color: '#0B2241', fontSize: '0.88rem' }}>{note.customer_name}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <MapPin size={15} color="#0B2241" style={{ flexShrink: 0 }} />
                        <span style={{ fontWeight: 700, color: '#475569', minWidth: '86px', fontSize: '0.73rem' }}>DIRECCIÓN:</span>
                        <span style={{ fontWeight: 800, color: '#0B2241' }}>{note.customer_address || 'Cochabamba'}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Truck size={15} color="#0B2241" style={{ flexShrink: 0 }} />
                        <span style={{ fontWeight: 700, color: '#475569', minWidth: '86px', fontSize: '0.73rem' }}>ENTREGA:</span>
                        <span style={{ fontWeight: 800, color: '#1E40AF' }}>
                          {note.delivery_type ? `${note.delivery_type}: ` : ''}
                          {note.delivery_destination || note.customer_address || 'ENTREGA EN TIENDA / ALMACÉN'}
                          {note.delivery_location_url && (
                            <a href={note.delivery_location_url} target="_blank" rel="noreferrer" style={{ marginLeft: '8px', color: '#0284c7', textDecoration: 'underline', fontWeight: 800, fontSize: '0.72rem' }}>
                              Ver Mapa
                            </a>
                          )}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* Right Column (with crisp vertical divider) */}
                <div style={{
                  borderLeft: '1.5px solid #CBD5E1',
                  paddingLeft: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '7px',
                  fontSize: '0.80rem',
                  justifyContent: 'center'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Calendar size={15} color="#0B2241" style={{ flexShrink: 0 }} />
                    <span style={{ fontWeight: 700, color: '#475569', minWidth: '104px', fontSize: '0.73rem' }}>
                      {(!isRestock && note.delivery_date && note.delivery_date !== note.date) ? 'F. PEDIDO:' : 'FECHA:'}
                    </span>
                    <span style={{ fontWeight: 900, color: '#0B2241', fontFamily: "'JetBrains Mono', monospace" }}>{note.date}</span>
                  </div>
                  {!isRestock && note.delivery_date && note.delivery_date !== note.date && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Calendar size={15} color="#0369A1" style={{ flexShrink: 0 }} />
                      <span style={{ fontWeight: 800, color: '#0369A1', minWidth: '104px', fontSize: '0.73rem' }}>F. ENTREGA:</span>
                      <span style={{
                        fontWeight: 900,
                        color: '#0369A1',
                        background: '#E0F2FE',
                        border: '1px solid #7DD3FC',
                        padding: '1px 7px',
                        borderRadius: '6px',
                        fontFamily: "'JetBrains Mono', monospace"
                      }}>
                        {note.delivery_date}
                      </span>
                    </div>
                  )}
                  {isRestock ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CheckCircle2 size={15} color="#0B2241" style={{ flexShrink: 0 }} />
                      <span style={{ fontWeight: 700, color: '#475569', minWidth: '104px', fontSize: '0.73rem' }}>OPERACIÓN:</span>
                      <span style={{ fontWeight: 800, color: '#1E40AF' }}>Almacén → Tienda</span>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircle2 size={15} color="#0B2241" style={{ flexShrink: 0 }} />
                        <span style={{ fontWeight: 700, color: '#475569', minWidth: '104px', fontSize: '0.73rem' }}>
                          {isQuote ? 'VÁLIDA HASTA:' : 'F. LÍMITE PAGO:'}
                        </span>
                        <span style={{ fontWeight: 900, color: '#0B2241', fontFamily: "'JetBrains Mono', monospace" }}>{note.due_date || note.date}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Phone size={15} color="#0B2241" style={{ flexShrink: 0 }} />
                        <span style={{ fontWeight: 700, color: '#475569', minWidth: '104px', fontSize: '0.73rem' }}>TELÉFONO:</span>
                        <span style={{ fontWeight: 900, color: '#0B2241', fontFamily: "'JetBrains Mono', monospace" }}>{note.customer_phone || '-'}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 3. TABLA REDONDEADA DE PRODUCTOS CON CABECERA NAVY Y BLOQUE TOTAL NAVY */}
              <div style={{
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1.5px solid #CBD5E1',
                marginBottom: '16px',
                background: '#ffffff'
              }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.79rem'
                }}>
                  <thead>
                    <tr style={{ background: '#0B2241', color: '#ffffff', textAlign: 'center' }}>
                      <th style={{ padding: '10px 6px', width: '9%', borderRight: '1px solid rgba(255,255,255,0.14)', fontSize: '0.70rem', fontWeight: 800, letterSpacing: '0.04em' }}>CANT.<br/>CAJAS</th>
                      <th style={{ padding: '10px 6px', width: '9%', borderRight: '1px solid rgba(255,255,255,0.14)', fontSize: '0.70rem', fontWeight: 800, letterSpacing: '0.04em' }}>
                        {isRestock ? 'U / CAJA' : <>CANT.<br/>UNI.</>}
                      </th>
                      {!isRestock && (
                        <th style={{ padding: '10px 5px', width: '7%', borderRight: '1px solid rgba(255,255,255,0.14)', fontSize: '0.70rem', fontWeight: 800, letterSpacing: '0.04em' }}>UN/<br/>MED</th>
                      )}
                      <th style={{ padding: '10px 12px', textAlign: 'left', borderRight: '1px solid rgba(255,255,255,0.14)', fontSize: '0.70rem', fontWeight: 800, letterSpacing: '0.04em' }}>DETALLE DEL PRODUCTO</th>
                      <th style={{ padding: '10px 8px', width: isRestock ? '17%' : '13%', borderRight: '1px solid rgba(255,255,255,0.14)', fontSize: '0.70rem', fontWeight: 800, letterSpacing: '0.04em' }}>CÓDIGO</th>
                      {!isRestock && (
                        <>
                          <th style={{ padding: '10px 8px', width: '11%', textAlign: 'right', borderRight: '1px solid rgba(255,255,255,0.14)', fontSize: '0.70rem', fontWeight: 800, letterSpacing: '0.04em' }}>PRECIO (Bs)</th>
                          <th style={{ padding: '10px 8px', width: '12%', textAlign: 'right', borderRight: '1px solid rgba(255,255,255,0.14)', fontSize: '0.70rem', fontWeight: 800, letterSpacing: '0.04em' }}>SUBTOTAL (Bs)</th>
                        </>
                      )}
                      <th style={{ padding: '10px 8px', width: isRestock ? '14%' : '12%', fontSize: '0.70rem', fontWeight: 800, letterSpacing: '0.04em' }}>ALISTAR EN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(note.items || []).map((it, idx) => {
                      const isBox = it.sale_mode === 'CAJA';
                      const bg = idx % 2 === 0 ? '#ffffff' : '#F8FAFC';
                      const pillBg = it.warehouse_source === 'TIENDA' ? '#FEF3C7' : it.warehouse_source === 'CASA CUBANO' ? '#F3E8FF' : '#DCFCE7';
                      const pillColor = it.warehouse_source === 'TIENDA' ? '#92400E' : it.warehouse_source === 'CASA CUBANO' ? '#6B21A8' : '#15803D';

                      return (
                        <tr key={it.id || idx} style={{ background: bg, borderBottom: '1px solid #E2E8F0' }}>
                          <td style={{ padding: '9px 6px', textAlign: 'center', fontWeight: 900, fontSize: '0.88rem', color: '#0B2241', borderRight: '1px solid #E2E8F0' }}>
                            {isBox ? it.boxes_count : '-'}
                          </td>
                          <td style={{ padding: '9px 6px', textAlign: 'center', fontWeight: 800, fontSize: '0.82rem', color: '#0B2241', borderRight: '1px solid #E2E8F0' }}>
                            {formatItemQtyDisplay(it)}
                          </td>
                          {!isRestock && (
                            <td style={{ padding: '9px 5px', textAlign: 'center', fontWeight: 700, fontSize: '0.75rem', color: '#475569', borderRight: '1px solid #E2E8F0' }}>
                              {it.unit_med || 'UNI'}
                            </td>
                          )}
                          <td style={{ padding: '9px 12px', fontWeight: 800, color: '#0B2241', borderRight: '1px solid #E2E8F0', lineHeight: 1.32 }}>
                            {it.description}
                          </td>
                          <td style={{ padding: '9px 8px', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", fontWeight: 800, color: '#1D4ED8', fontSize: '0.80rem', borderRight: '1px solid #E2E8F0' }}>
                            {it.sku}
                          </td>
                          {!isRestock && (
                            <>
                              <td style={{ padding: '9px 8px', textAlign: 'right', fontWeight: 700, color: '#0B2241', fontFamily: "'JetBrains Mono', monospace", borderRight: '1px solid #E2E8F0' }}>
                                {formatBs(it.unit_price)}
                              </td>
                              <td style={{ padding: '9px 8px', textAlign: 'right', fontWeight: 900, fontFamily: "'JetBrains Mono', monospace", color: '#0B2241', borderRight: '1px solid #E2E8F0' }}>
                                {formatBs(it.subtotal)}
                              </td>
                            </>
                          )}
                          <td style={{ padding: '7px 6px', textAlign: 'center' }}>
                            <span style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              borderRadius: '7px',
                              fontSize: '0.68rem',
                              fontWeight: 900,
                              letterSpacing: '0.03em',
                              background: pillBg,
                              color: pillColor
                            }}>
                              {getWarehouseLabel(it.warehouse_source)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    {isRestock ? (
                      <tr style={{ background: '#E9EEF5' }}>
                        <td style={{ padding: '10px 6px', textAlign: 'center', fontSize: '0.96rem', fontWeight: 900, color: '#0B2241' }}>
                          {computedTotalBoxes}
                        </td>
                        <td colSpan="3" style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 900, color: '#0B2241', fontSize: '0.80rem', letterSpacing: '0.03em' }}>
                          TOTAL CAJAS SOLICITADAS:
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'center', background: '#0B2241', color: '#ffffff', fontWeight: 900, fontSize: '0.96rem' }}>
                          {computedTotalBoxes} CAJAS
                        </td>
                      </tr>
                    ) : (
                      <tr style={{ background: '#E9EEF5' }}>
                        <td colSpan="6" style={{ padding: '11px 16px', textAlign: 'right', fontWeight: 900, color: '#0B2241', fontSize: '0.82rem', letterSpacing: '0.03em' }}>
                          {isQuote ? `TOTAL CAJAS (${computedTotalBoxes}) / TOTAL COTIZACIÓN:` : `TOTAL CAJAS (${computedTotalBoxes}) / TOTAL PEDIDO:`}
                        </td>
                        <td colSpan="2" style={{
                          padding: '10px 16px',
                          textAlign: 'right',
                          background: '#0B2241',
                          color: '#ffffff',
                          fontWeight: 900,
                          fontSize: '1.12rem',
                          fontFamily: "'Montserrat', 'Inter', sans-serif",
                          whiteSpace: 'nowrap'
                        }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, opacity: 0.85, marginRight: '6px' }}>Bs</span>
                          {formatBs(note.total_amount)}
                        </td>
                      </tr>
                    )}
                  </tfoot>
                </table>
              </div>

              {/* 4. SECCIÓN INFERIOR EJECUTIVA EN 2 COLUMNAS (CONDICIONES / ABONOS + TARJETA NAVY) */}
              {isRestock ? (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1.45fr 1fr',
                  gap: '14px',
                  marginBottom: '18px'
                }}>
                  <div style={{
                    border: '1.5px solid #CBD5E1',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    background: '#ffffff'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 900,
                      color: '#0B2241',
                      letterSpacing: '0.04em',
                      marginBottom: '8px'
                    }}>
                      <span style={{ width: '4px', height: '16px', background: '#FF8C00', borderRadius: '2px', display: 'inline-block' }} />
                      <span>DETALLE DE REPOSICIÓN INTERNA:</span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#334155', lineHeight: 1.65 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <User size={13} color="#0B2241" />
                        <span><strong>SOLICITADO POR:</strong> {note.seller_name || 'TIENDA'}</span>
                      </div>
                      {note.notes && (
                        <div style={{ marginTop: '4px' }}><strong>OBSERVACIONES:</strong> {note.notes}</div>
                      )}
                      <div style={{ marginTop: '6px', fontSize: '0.71rem', color: '#64748b', fontStyle: 'italic' }}>
                        Guía interna de traslado de Almacén a Tienda. Sin cobro ni registro de deuda.
                      </div>
                    </div>
                  </div>

                  <div style={{
                    border: '1.5px solid #0B2241',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    background: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column'
                  }}>
                    <div style={{
                      background: '#0B2241',
                      color: '#ffffff',
                      textAlign: 'center',
                      padding: '7px 12px',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase'
                    }}>
                      GUÍA DE REPOSICIÓN A TIENDA
                    </div>
                    <div style={{ padding: '12px 14px', textAlign: 'center', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                      <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#0B2241', fontFamily: "'Montserrat', sans-serif", lineHeight: 1.1 }}>
                        {computedTotalBoxes} CAJAS
                      </div>
                      <div style={{
                        width: '100%',
                        padding: '7px 12px',
                        borderRadius: '8px',
                        background: note.status === 'RECIBIDO' ? '#16A34A' : '#FF8C00',
                        color: '#ffffff',
                        fontSize: '0.74rem',
                        fontWeight: 900,
                        letterSpacing: '0.05em'
                      }}>
                        {note.status === 'RECIBIDO' ? 'RECIBIDO EN TIENDA' : 'EN CURSO (POR DESPACHAR)'}
                      </div>
                    </div>
                  </div>
                </div>
              ) : isQuote ? (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1.45fr 1fr',
                  gap: '14px',
                  marginBottom: '18px'
                }}>
                  {/* Left: Condiciones de la Cotización */}
                  <div style={{
                    border: '1.5px solid #CBD5E1',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    background: '#ffffff'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 900,
                      color: '#0B2241',
                      letterSpacing: '0.04em',
                      marginBottom: '8px'
                    }}>
                      <span style={{ width: '4px', height: '16px', background: '#FF8C00', borderRadius: '2px', display: 'inline-block' }} />
                      <span>CONDICIONES DE LA COTIZACIÓN:</span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#0B2241', lineHeight: 1.7 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <User size={13} color="#0B2241" />
                        <span><strong style={{ color: '#334155' }}>ATENDIDO POR:</strong> <strong>{note.seller_name || 'VENTAS'}</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <Calendar size={13} color="#0B2241" />
                        <span><strong style={{ color: '#334155' }}>VALIDEZ REFERENCIAL:</strong> Hasta <strong>{note.due_date || note.date}</strong></span>
                      </div>
                      {note.notes && (
                        <div style={{ marginTop: '3px', color: '#0B2241' }}>
                          <strong style={{ color: '#334155' }}>OBSERVACIONES:</strong> {note.notes}
                        </div>
                      )}
                      <div style={{ marginTop: '6px', fontSize: '0.71rem', color: '#475569', fontStyle: 'italic', lineHeight: 1.4 }}>
                        Cotización referencial — No constituye reserva de inventario ni deuda hasta que el cliente confirme su pedido.
                      </div>
                    </div>
                  </div>

                  {/* Right: Total Cotización / Proforma Card with Navy Header + Orange Pill */}
                  <div style={{
                    border: '1.5px solid #0B2241',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    background: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column'
                  }}>
                    <div style={{
                      background: '#0B2241',
                      color: '#ffffff',
                      textAlign: 'center',
                      padding: '7px 12px',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase'
                    }}>
                      TOTAL COTIZACIÓN / PROFORMA
                    </div>
                    <div style={{
                      padding: '12px 16px',
                      textAlign: 'center',
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: '10px'
                    }}>
                      <div style={{
                        fontSize: '1.8rem',
                        fontWeight: 900,
                        color: '#0B2241',
                        fontFamily: "'Montserrat', 'Inter', sans-serif",
                        lineHeight: 1.05
                      }}>
                        Bs {formatBs(note.total_amount)}
                      </div>
                      <div style={{
                        width: '100%',
                        padding: '7px 12px',
                        borderRadius: '8px',
                        background: '#FF8C00',
                        color: '#ffffff',
                        fontSize: '0.74rem',
                        fontWeight: 900,
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase'
                      }}>
                        EN ESPERA DE CONFIRMACIÓN
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1.4fr 1fr',
                  gap: '14px',
                  marginBottom: '18px'
                }}>
                  {/* Left Column: Abonos y Observaciones */}
                  <div style={{
                    border: '1.5px solid #CBD5E1',
                    borderRadius: '12px',
                    padding: '12px 15px',
                    background: '#ffffff'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.75rem',
                      fontWeight: 900,
                      color: '#0B2241',
                      letterSpacing: '0.04em',
                      marginBottom: '8px'
                    }}>
                      <span style={{ width: '4px', height: '15px', background: '#FF8C00', borderRadius: '2px', display: 'inline-block' }} />
                      <span>REGISTRO DE ABONOS Y PAGOS A CUENTA (A/C):</span>
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.73rem', marginBottom: '8px' }}>
                      <thead>
                        <tr style={{ background: '#F1F5F9', color: '#0B2241', textAlign: 'left', borderBottom: '1.5px solid #CBD5E1' }}>
                          <th style={{ padding: '5px 6px', fontWeight: 800 }}>VENDEDOR</th>
                          <th style={{ padding: '5px 6px', fontWeight: 800 }}>FORMA DE PAGO</th>
                          <th style={{ padding: '5px 6px', fontWeight: 800 }}>FECHA</th>
                          <th style={{ padding: '5px 6px', textAlign: 'right', fontWeight: 800 }}>ABONO</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(note.payments && note.payments.length > 0) ? (
                          note.payments.map((p, idx) => (
                            <tr key={p.id || idx} style={{ borderBottom: '1px solid #E2E8F0' }}>
                              <td style={{ padding: '5px 6px', fontWeight: 700, color: '#0B2241' }}>{p.registered_by || note.seller_name || 'VENTAS'}</td>
                              <td style={{ padding: '5px 6px', color: '#334155' }}>{p.payment_method} {p.account_info ? `(${p.account_info})` : ''}</td>
                              <td style={{ padding: '5px 6px', fontFamily: 'monospace', color: '#334155', whiteSpace: 'nowrap' }}>
                                {p.payment_date}{p.payment_time ? ` ${p.payment_time}` : ''}
                              </td>
                              <td style={{ padding: '5px 6px', textAlign: 'right', fontWeight: 800, color: '#15803D', fontFamily: 'monospace' }}>
                                Bs {formatBs(p.amount)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="4" style={{ padding: '8px', textAlign: 'center', color: '#64748b', fontStyle: 'italic' }}>
                              Sin abonos iniciales registrados (Saldo pendiente).
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    <div style={{ fontSize: '0.73rem', color: '#334155', lineHeight: 1.5 }}>
                      <div><strong>RESPONSABLE:</strong> {note.seller_name || 'VENTAS'}</div>
                      {note.notes && <div><strong>OBSERVACIONES:</strong> {note.notes}</div>}
                    </div>
                  </div>

                  {/* Right Column: Financial Liquidation Card with Navy Header */}
                  <div style={{
                    border: '1.5px solid #0B2241',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    background: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column'
                  }}>
                    <div style={{
                      background: '#0B2241',
                      color: '#ffffff',
                      textAlign: 'center',
                      padding: '7px 12px',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase'
                    }}>
                      LIQUIDACIÓN DE NOTA
                    </div>
                    <div style={{ padding: '10px 14px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '8px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #E2E8F0', fontSize: '0.82rem' }}>
                          <span style={{ fontWeight: 700, color: '#334155' }}>TOTAL NOTA:</span>
                          <span style={{ fontWeight: 900, color: '#0B2241', fontFamily: "'JetBrains Mono', monospace" }}>
                            Bs {formatBs(note.total_amount)}
                          </span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #E2E8F0', fontSize: '0.82rem' }}>
                          <span style={{ fontWeight: 700, color: '#15803D' }}>A CUENTA (A/C):</span>
                          <span style={{ fontWeight: 800, color: '#15803D', fontFamily: "'JetBrains Mono', monospace" }}>
                            Bs {formatBs(note.paid_amount)}
                          </span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.96rem' }}>
                          <span style={{ fontWeight: 900, color: Number(note.balance_amount || 0) > 0 ? '#DC2626' : '#15803D' }}>SALDO PENDIENTE:</span>
                          <span style={{ fontWeight: 900, color: Number(note.balance_amount || 0) > 0 ? '#DC2626' : '#15803D', fontFamily: "'JetBrains Mono', monospace" }}>
                            Bs {formatBs(note.balance_amount)}
                          </span>
                        </div>
                      </div>

                      <div style={{
                        padding: '7px 10px',
                        textAlign: 'center',
                        fontWeight: 900,
                        fontSize: '0.76rem',
                        letterSpacing: '0.06em',
                        borderRadius: '8px',
                        background: (note.status === 'PAGADO' || Number(note.balance_amount || 0) <= 0) ? '#16A34A' : '#FF8C00',
                        color: '#ffffff',
                        textTransform: 'uppercase'
                      }}>
                        ESTADO: {note.status}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. LÍNEAS DE FIRMA LIMPIAS */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: '26px',
                marginTop: '20px',
                marginBottom: '6px',
                textAlign: 'center',
                fontSize: '0.69rem',
                fontWeight: 800,
                color: '#0B2241',
                letterSpacing: '0.03em'
              }}>
                <div>
                  <div style={{ borderBottom: '1.5px solid #334155', marginBottom: '6px', height: '24px' }} />
                  <span>DESPACHADO POR (ALMACÉN)</span>
                </div>
                <div>
                  <div style={{ borderBottom: '1.5px solid #334155', marginBottom: '6px', height: '24px' }} />
                  <span>{isRestock ? `SOLICITADO POR (${note.seller_name || 'TIENDA'})` : `VENDEDOR / CAJA (${note.seller_name || 'VENTAS'})`}</span>
                </div>
                <div>
                  <div style={{ borderBottom: '1.5px solid #334155', marginBottom: '6px', height: '24px' }} />
                  <span>{isRestock ? 'RECIBIDO EN TIENDA (FIRMA / SELLO)' : 'CONFORME CLIENTE (FIRMA / SELLO)'}</span>
                </div>
              </div>
            </div>

            {/* 6. BARRA INFERIOR CORPORATIVA NAVY CON CUÑA DIAGONAL NARANJA RIVERO */}
            <div style={{
              position: 'relative',
              zIndex: 1,
              background: '#0B2241',
              color: '#ffffff',
              padding: '10px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              overflow: 'hidden'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.74rem', zIndex: 2 }}>
                <MapPin size={15} color="#FF8C00" fill="#FF8C00" style={{ flexShrink: 0 }} />
                <span style={{ fontWeight: 900, letterSpacing: '0.05em' }}>IMPORTADORA RIVERO</span>
                <span style={{ opacity: 0.45 }}>|</span>
                <span style={{ color: '#E2E8F0', fontWeight: 600 }}>
                  {isQuote ? 'Cotización / Proforma Comercial' : 'Documento de Control Interno y Remisión'} • {new Date().toLocaleString('es-BO')}
                </span>
              </div>

              {/* Right angled vibrant orange accent wedge */}
              <div style={{
                position: 'absolute',
                right: '-18px',
                top: 0,
                bottom: 0,
                width: '140px',
                background: '#FF8C00',
                transform: 'skewX(-28deg)',
                borderLeft: '6px solid #ffffff',
                zIndex: 1
              }} />
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>,
    document.body
  );
}
