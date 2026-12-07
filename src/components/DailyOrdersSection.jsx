import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  ClipboardList, 
  User, 
  Plus, 
  Save, 
  RefreshCw, 
  Printer, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  CheckSquare, 
  Square, 
  ChevronLeft, 
  ChevronRight,
  FileText,
  DollarSign,
  Truck,
  Clock,
  ExternalLink,
  PackageCheck,
  Box,
  CalendarDays,
  Sun,
  Sunset,
  Pencil,
  Phone,
  Store,
  Search,
  Lock
} from 'lucide-react';
import DeliveryConfirmModal from './DeliveryConfirmModal';

// Selector buscable de Clientes registrados y Notas recientes para los 4 paneles inferiores
function SideCustomerPicker({
  value,
  onChange,
  onSelectNoteCode,
  customers = [],
  recentNotes = [],
  placeholder = 'Seleccionar o buscar cliente...',
  accentColor = 'var(--text-main)'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const options = useMemo(() => {
    const q = String(value || '').trim().toLowerCase();
    // Map latest note per customer name for quick reference
    const latestNoteByCustomer = new Map();
    for (const n of recentNotes) {
      if (!n?.customer_name || n.status === 'ANULADO') continue;
      const key = n.customer_name.trim().toUpperCase();
      if (!latestNoteByCustomer.has(key)) {
        latestNoteByCustomer.set(key, n);
      }
    }

    const combined = [];
    const seenNames = new Set();

    // 1. Clientes registrados en la cartera
    for (const c of customers) {
      const nameUpper = String(c.name || '').trim().toUpperCase();
      if (!nameUpper) continue;
      seenNames.add(nameUpper);
      const lastNote = latestNoteByCustomer.get(nameUpper);
      combined.push({
        key: `cust-${c.id}`,
        name: nameUpper,
        phone: c.phone || '',
        address: c.address || '',
        noteCode: lastNote?.note_code || '',
        noteStatus: lastNote?.status || ''
      });
    }

    // 2. Clientes que aparecen en notas recientes aunque no estén en tabla customers
    for (const [nameUpper, n] of latestNoteByCustomer.entries()) {
      if (seenNames.has(nameUpper)) continue;
      combined.push({
        key: `note-${n.id}`,
        name: nameUpper,
        phone: n.customer_phone || '',
        address: n.delivery_destination || n.customer_address || '',
        noteCode: n.note_code || '',
        noteStatus: n.status || ''
      });
    }

    if (!q) return combined.slice(0, 30);
    return combined
      .filter(opt =>
        opt.name.toLowerCase().includes(q) ||
        opt.phone.toLowerCase().includes(q) ||
        opt.noteCode.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [customers, recentNotes, value]);

  return (
    <div ref={wrapRef} style={{ position: 'relative', flex: 1, minWidth: 0 }}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <Search
          size={12}
          style={{
            position: 'absolute',
            left: '8px',
            color: 'var(--text-muted)',
            pointerEvents: 'none',
            opacity: 0.75
          }}
        />
        <input
          type="text"
          className="form-input"
          placeholder={placeholder}
          value={value || ''}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          style={{
            fontSize: '0.77rem',
            padding: '5px 8px 5px 26px',
            width: '100%',
            color: accentColor,
            fontWeight: 700
          }}
        />
      </div>

      {isOpen && (
        <div
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl rounded-xl"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 60,
            maxHeight: '210px',
            overflowY: 'auto',
            padding: '4px'
          }}
        >
          {options.length === 0 ? (
            <div className="px-2.5 py-2 text-[11px] text-slate-400 text-center">
              Sin clientes coincidentes — puedes escribir el nombre manualmente.
            </div>
          ) : (
            options.map(opt => (
              <button
                key={opt.key}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(opt.name);
                  if (opt.noteCode && onSelectNoteCode) {
                    onSelectNoteCode(opt.noteCode);
                  }
                  setIsOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-orange-50 dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {opt.name}
                  </div>
                  {(opt.phone || opt.address) && (
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {opt.phone ? `Tel: ${opt.phone}` : ''}{opt.phone && opt.address ? ' • ' : ''}{opt.address}
                    </div>
                  )}
                </div>
                {opt.noteCode && (
                  <span className="font-mono text-[10px] font-black px-1.5 py-0.5 rounded bg-cyan-50 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30 shrink-0">
                    {opt.noteCode}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

const DAYS_OF_WEEK = [
  { key: 'LUNES', label: 'LUNES', dayIndex: 1 },
  { key: 'MARTES', label: 'MARTES', dayIndex: 2 },
  { key: 'MIERCOLES', label: 'MIÉRCOLES', dayIndex: 3 },
  { key: 'JUEVES', label: 'JUEVES', dayIndex: 4 },
  { key: 'VIERNES', label: 'VIERNES', dayIndex: 5 },
  { key: 'SABADO', label: 'SÁBADO', dayIndex: 6 },
];

// Helper to calculate Monday of week offset
function getMonday(d = new Date(), offsetWeeks = 0) {
  const date = new Date(d);
  date.setDate(date.getDate() + (offsetWeeks * 7));
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(date.setDate(diff));
}

function formatDateIso(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateShort(dateObj) {
  const d = String(dateObj.getDate()).padStart(2, '0');
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}`;
}

// Helper to get dynamic live account status of note
function getAccountStatus(row) {
  if (!row.sales_note_id) return null;

  if (row.note_status === 'ANULADO') {
    return {
      type: 'ANULADO',
      label: 'ANULADO',
      pillClass: 'daily-account-pill--anulado',
      color: '#881337',
      bg: '#ffe4e6',
      border: '#e11d48',
      detail: 'Nota Anulada'
    };
  }

  const balance = Number(row.note_balance ?? 0);

  if (balance <= 0 || row.note_status === 'PAGADO') {
    return {
      type: 'CANCELADO',
      label: 'CANCELADO',
      pillClass: 'daily-account-pill--cancelado',
      color: '#14532d',
      bg: '#ffffff',
      border: '#16a34a',
      detail: 'Bs 0.00 Saldo'
    };
  }

  const isCredit = row.note_due_date && row.note_due_date > row.note_date;
  const balFormatted = `Saldo: Bs ${balance.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  if (isCredit) {
    const dueParts = (row.note_due_date || '').split('-');
    const dueShort = dueParts.length === 3 ? `${dueParts[2]}/${dueParts[1]}` : row.note_due_date;
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const isOverdue = row.note_due_date < todayIso;

    if (isOverdue) {
      return {
        type: 'CREDITO_VENCIDO',
        label: 'CRÉDITO VENCIDO',
        pillClass: 'daily-account-pill--vencido',
        color: '#991b1b',
        bg: '#fee2e2',
        border: '#dc2626',
        detail: balFormatted,
        dueDetail: `Venció ${dueShort}`
      };
    }

    return {
      type: 'CREDITO',
      label: 'CRÉDITO',
      pillClass: 'daily-account-pill--credito',
      color: '#312e81',
      bg: '#e0e7ff',
      border: '#6366f1',
      detail: balFormatted,
      dueDetail: `Vence ${dueShort}`
    };
  }

  return {
    type: 'PENDIENTE',
    label: 'PENDIENTE',
    pillClass: 'daily-account-pill--pendiente',
    color: '#78350f',
    bg: '#fef3c7',
    border: '#d97706',
    detail: balFormatted
  };
}

function getActiveSessionUserName() {
  try {
    const savedAuth = localStorage.getItem('siscontrol_auth_session');
    if (savedAuth) {
      const parsed = JSON.parse(savedAuth);
      if (parsed?.user?.name) return parsed.user.name.toUpperCase();
    }
    const savedActive = localStorage.getItem('siscontrol_active_user');
    if (savedActive) {
      const parsed = JSON.parse(savedActive);
      if (parsed?.name) return parsed.name.toUpperCase();
    }
  } catch (e) {
    // ignore
  }
  return 'ENCARGADO';
}

export default function DailyOrdersSection({ 
  onOpenPrintNote, 
  onOpenEditNote, 
  onOpenNewNote, 
  onOpenNewRestock,
  onOpenNewQuote,
  onOpenAddPayment, 
  onNavigateToContainers,
  onNavigateToWeekly,
  onActiveDateChange,
  onOrderDelivered,
  refreshTrigger 
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDayKey, setSelectedDayKey] = useState(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const map = { 1: 'LUNES', 2: 'MARTES', 3: 'MIERCOLES', 4: 'JUEVES', 5: 'VIERNES', 6: 'SABADO' };
    return map[dayOfWeek] || 'LUNES';
  });
  const [supervisor, setSupervisor] = useState(() => getActiveSessionUserName());
  const [deliveryModalRow, setDeliveryModalRow] = useState(null);
  const [orderBoardTab, setOrderBoardTab] = useState('ALMACEN'); // 'ALMACEN' | 'TIENDA' | 'TODOS'

  const handleConfirmRestock = async (row) => {
    if (!row?.sales_note_id) return;
    const ok = window.confirm(
      `¿Confirmar que el pedido de reposición ${row.sales_note_code || ''} (${row.note_total_boxes || 0} cajas / ${row.note_total_units || 0} u.) ya llegó físicamente a la Tienda?`
    );
    if (!ok) return;

    try {
      const res = await fetch(`/api/sales-notes/${row.sales_note_id}/confirm-restock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmed_by: getActiveSessionUserName() })
      }).then(r => r.json());

      if (res.success) {
        setToast(res.message || 'Reposición confirmada como recibida en tienda.');
        setTimeout(() => setToast(''), 4000);
        fetchDailyOrders();
        onOrderDelivered && onOrderDelivered();
      } else {
        alert(res.error || 'No se pudo confirmar la reposición.');
      }
    } catch (err) {
      alert('Error de conexión: ' + err.message);
    }
  };

  // Confirmar una Cotización y convertirla en Nota de Venta real (pasa recién a Orden del Día y Ventas)
  const handleConvertQuoteToSale = async (quote, allowPending = false) => {
    if (!quote?.id) return;
    if (!allowPending) {
      const amountTxt = Number(quote.total_amount || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const ok = window.confirm(
        `¿Confirmar la cotización ${quote.note_code} de ${quote.customer_name} (Bs ${amountTxt}) y convertirla en Nota de Venta?\n\n• Se le asignará código oficial IR...\n• Ingresará automáticamente al Orden de Entregas Diario de ${activeDay?.dateFull || 'hoy'}.\n• Recién entrará en Ventas y Cuentas por Cobrar.`
      );
      if (!ok) return;
    }

    setConvertingQuoteId(quote.id);
    try {
      const res = await fetch(`/api/sales-notes/${quote.id}/convert-to-sale`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: activeDay?.dateIso,
          allow_pending_arrival: allowPending
        })
      }).then(r => r.json());

      if (res.success) {
        setToast(res.message || `¡Cotización convertida en Nota de Venta ${res.data?.newCode || ''}!`);
        setTimeout(() => setToast(''), 5000);
        await fetchDailyOrders();
        if (onOrderDelivered) onOrderDelivered();
      } else if (res.code === 'INSUFFICIENT_STOCK' && !allowPending) {
        const force = window.confirm(
          `${res.error}\n\n¿Deseas confirmarla de todas formas como "Mercadería recién llegada (Pendiente de carga)"?`
        );
        if (force) {
          await handleConvertQuoteToSale(quote, true);
        }
      } else {
        alert(res.error || 'No se pudo convertir la cotización.');
      }
    } catch (err) {
      alert('Error de conexión: ' + err.message);
    } finally {
      setConvertingQuoteId(null);
    }
  };

  // Enviar una Cotización a la Papelera
  const handleDeleteQuotation = async (quote) => {
    if (!quote?.id) return;
    const ok = window.confirm(
      `¿Seguro que quieres borrar la cotización ${quote.note_code} (${quote.customer_name}) y enviarla a la Papelera?\n\nNo se perderá ningún dato: quedará archivada en Reportes → Papelera.`
    );
    if (!ok) return;

    try {
      const res = await fetch(`/api/sales-notes/${quote.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Cotización archivada desde panel de Cotizaciones' })
      }).then(r => r.json());

      if (res.success) {
        setToast(`Cotización ${quote.note_code} enviada a la Papelera.`);
        setTimeout(() => setToast(''), 4000);
        await fetchDailyOrders();
        if (onOrderDelivered) onOrderDelivered();
      } else {
        alert(res.error || 'No se pudo enviar la cotización a la Papelera.');
      }
    } catch (err) {
      alert('Error de conexión: ' + err.message);
    }
  };

  // Days dates mapping for current week offset
  const weekDays = useMemo(() => {
    const monday = getMonday(new Date(), weekOffset);
    return DAYS_OF_WEEK.map((d, idx) => {
      const dayDate = new Date(monday);
      dayDate.setDate(monday.getDate() + idx);
      return {
        ...d,
        dateIso: formatDateIso(dayDate),
        dateShort: formatDateShort(dayDate),
        dateFull: `${d.label} ${formatDateShort(dayDate)}`
      };
    });
  }, [weekOffset]);

  const activeDay = useMemo(() => {
    return weekDays.find(d => d.key === selectedDayKey) || weekDays[0];
  }, [weekDays, selectedDayKey]);

  useEffect(() => {
    if (onActiveDateChange && activeDay) {
      onActiveDateChange(activeDay);
    }
  }, [activeDay, onActiveDateChange]);

  // Main table rows
  const [rows, setRows] = useState([]);
  // Side section items
  const [sideItems, setSideItems] = useState([]);
  const [dateSalesNotes, setDateSalesNotes] = useState([]);
  const [truckReservations, setTruckReservations] = useState([]);
  const [preReservaSalesNotes, setPreReservaSalesNotes] = useState([]);
  const [activeQuotations, setActiveQuotations] = useState([]);
  const [dailyRestockNote, setDailyRestockNote] = useState(null);
  const [convertingQuoteId, setConvertingQuoteId] = useState(null);
  const [customersList, setCustomersList] = useState([]);
  const [recentSalesNotes, setRecentSalesNotes] = useState([]);

  // Cargar cartera de clientes registrados y notas recientes para vincular los 4 paneles inferiores
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/customers').then(r => r.json()).catch(() => ({ success: false })),
      fetch('/api/sales-notes?limit=150').then(r => r.json()).catch(() => ({ success: false }))
    ]).then(([custRes, notesRes]) => {
      if (!active) return;
      if (custRes?.success && Array.isArray(custRes.data)) {
        setCustomersList(custRes.data);
      }
      if (notesRes?.success && Array.isArray(notesRes.data)) {
        setRecentSalesNotes(notesRes.data);
      }
    });
    return () => { active = false; };
  }, [refreshTrigger]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [autoSavedRowId, setAutoSavedRowId] = useState(null);
  const rowAutoSaveTimersRef = useRef({});
  const rowAutoSavePayloadsRef = useRef({});

  // Candado estricto: determina si una fila vinculada a nota ya fue entregada y NO puede cambiar de estado
  const isRowDeliveredLocked = useCallback((row) => Boolean(
    row &&
    row.sales_note_id &&
    (
      row.status === 'ENTREGADO' ||
      row.note_delivery_status === 'ENTREGADO' ||
      Number(row.note_stock_deducted) === 1 ||
      row.note_status === 'RECIBIDO'
    )
  ), []);

  // Limpiar timers de autoguardado al desmontar o cambiar de día
  useEffect(() => {
    const timersMap = rowAutoSaveTimersRef.current;
    return () => {
      Object.values(timersMap).forEach(t => clearTimeout(t));
    };
  }, [activeDay?.dateIso]);

  // Enviar actualización directa al servidor para una fila existente
  const sendRowAutoSave = useCallback(async (rowId, patchPayload) => {
    if (!rowId || !patchPayload || Object.keys(patchPayload).length === 0) return;
    try {
      const res = await fetch(`/api/daily-orders/${rowId}/fields`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchPayload)
      }).then(r => r.json());
      if (res?.success) {
        setAutoSavedRowId(rowId);
        setTimeout(() => {
          setAutoSavedRowId(prev => (prev === rowId ? null : prev));
        }, 1800);
      }
    } catch (err) {
      console.error('Error en autoguardado de fila:', err);
    }
  }, []);

  const scheduleRowAutoSave = useCallback((rowId, patch, immediate = false) => {
    if (!rowId) return;
    rowAutoSavePayloadsRef.current[rowId] = {
      ...(rowAutoSavePayloadsRef.current[rowId] || {}),
      ...patch
    };
    if (rowAutoSaveTimersRef.current[rowId]) {
      clearTimeout(rowAutoSaveTimersRef.current[rowId]);
      delete rowAutoSaveTimersRef.current[rowId];
    }
    if (immediate) {
      const payloadToSend = rowAutoSavePayloadsRef.current[rowId];
      delete rowAutoSavePayloadsRef.current[rowId];
      sendRowAutoSave(rowId, payloadToSend);
    } else {
      rowAutoSaveTimersRef.current[rowId] = setTimeout(() => {
        const payloadToSend = rowAutoSavePayloadsRef.current[rowId];
        delete rowAutoSavePayloadsRef.current[rowId];
        delete rowAutoSaveTimersRef.current[rowId];
        sendRowAutoSave(rowId, payloadToSend);
      }, 550);
    }
  }, [sendRowAutoSave]);

  const flushRowAutoSave = useCallback((row) => {
    if (!row?.id) return;
    if (rowAutoSaveTimersRef.current[row.id]) {
      clearTimeout(rowAutoSaveTimersRef.current[row.id]);
      delete rowAutoSaveTimersRef.current[row.id];
    }
    const pending = rowAutoSavePayloadsRef.current[row.id];
    if (pending && Object.keys(pending).length > 0) {
      delete rowAutoSavePayloadsRef.current[row.id];
      sendRowAutoSave(row.id, pending);
    }
  }, [sendRowAutoSave]);

  // Fetch orders for active day
  const fetchDailyOrders = useCallback(async () => {
    if (!activeDay?.dateIso) return;
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/daily-orders?date=${activeDay.dateIso}`).then(r => r.json());
      if (res.success) {
        const normalizedOrders = (res.data.orders || []).map(o => {
          const isAfternoon = Boolean(o.afternoon_shift) && !Boolean(o.morning_shift);
          return {
            ...o,
            morning_shift: isAfternoon ? 0 : 1,
            afternoon_shift: isAfternoon ? 1 : 0
          };
        });
        setRows(normalizedOrders);
        setSideItems(res.data.sideItems || []);
        const noteCreatorFromOrders = normalizedOrders.find(o => o.note_seller_name)?.note_seller_name
          || (res.data.dateSalesNotes || []).find(n => n.seller_name)?.seller_name;
        if (noteCreatorFromOrders) {
          setSupervisor(noteCreatorFromOrders.toUpperCase());
        } else if (res.data.supervisor && res.data.supervisor !== 'TITO') {
          setSupervisor(res.data.supervisor.toUpperCase());
        } else {
          setSupervisor(getActiveSessionUserName());
        }
        setDateSalesNotes(res.data.dateSalesNotes || []);
        setTruckReservations(res.data.truckReservations || []);
        setPreReservaSalesNotes(res.data.preReservaSalesNotes || []);
        setActiveQuotations(res.data.activeQuotations || []);
        setDailyRestockNote(res.data.dailyRestockNote || null);
      } else {
        throw new Error(res.error || 'Error al cargar orden del día');
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [activeDay]);

  useEffect(() => {
    fetchDailyOrders();
  }, [fetchDailyOrders, refreshTrigger]);

  // Open full Sales Note modal in Edit or Print mode
  const handleOpenSalesNote = async (salesNoteId) => {
    if (!salesNoteId) return;
    try {
      const res = await fetch(`/api/sales-notes/${salesNoteId}`).then(r => r.json());
      if (res.success && res.data) {
        if (onOpenEditNote) {
          onOpenEditNote(res.data);
        } else if (onOpenPrintNote) {
          onOpenPrintNote(res.data);
        }
      } else {
        alert(res.error || 'No se pudo abrir la nota de venta');
      }
    } catch (err) {
      console.error('Error al abrir nota:', err);
      alert('Error de conexión al cargar la nota');
    }
  };

  // Handle cell edit for a row (Horario Mañana y Tarde son mutuamente excluyentes + Autoguardado directo + Candado ENTREGADO)
  const handleRowChange = (index, field, value) => {
    const currentRow = rows[index];
    if (!currentRow) return;

    // Candado anti-doble-descuento: jamás permitir modificar el estado si la nota ya fue ENTREGADA
    if (field === 'status' && isRowDeliveredLocked(currentRow)) {
      return;
    }

    // Si intentan elegir ENTREGADO en una nota vinculada aún no entregada, abrir el flujo formal de entrega
    if (field === 'status' && value === 'ENTREGADO' && currentRow.sales_note_id) {
      const isRestock = currentRow.note_type === 'REPOSICION_TIENDA' || String(currentRow.sales_note_code || '').startsWith('REP-');
      if (isRestock) {
        handleConfirmRestock(currentRow);
      } else {
        setDeliveryModalRow(currentRow);
      }
      return;
    }

    let autoSavePatch = null;
    let saveImmediately = false;

    if (field === 'morning_shift') {
      autoSavePatch = { morning_shift: 1, afternoon_shift: 0 };
      saveImmediately = true;
    } else if (field === 'afternoon_shift') {
      autoSavePatch = { morning_shift: 0, afternoon_shift: 1 };
      saveImmediately = true;
    } else if (field === 'status') {
      autoSavePatch = { status: value };
      saveImmediately = true;
    } else if (field === 'observations' || field === 'pending_tasks' || field === 'activity_or_customer') {
      autoSavePatch = { [field]: value };
    }

    setRows(prev => {
      const copy = [...prev];
      if (!copy[index]) return prev;
      if (field === 'morning_shift') {
        copy[index] = {
          ...copy[index],
          morning_shift: 1,
          afternoon_shift: 0
        };
      } else if (field === 'afternoon_shift') {
        copy[index] = {
          ...copy[index],
          morning_shift: 0,
          afternoon_shift: 1
        };
      } else {
        copy[index] = { ...copy[index], [field]: value };
      }
      return copy;
    });

    if (currentRow.id && autoSavePatch) {
      scheduleRowAutoSave(currentRow.id, autoSavePatch, saveImmediately);
    }
  };

  // Add new row
  const handleAddRow = () => {
    const newRowNum = rows.length + 1;
    setRows(prev => [
      ...prev,
      {
        row_num: newRowNum,
        activity_or_customer: '',
        sales_note_id: null,
        sales_note_code: null,
        morning_shift: 1,
        afternoon_shift: 0,
        status: 'IMPRESO',
        observations: '',
        extra_observations: '',
        pending_tasks: ''
      }
    ]);
  };

  // Remove a row (Con confirmación segura y envío real a PAPELERA si está vinculada a una Nota o Reposición)
  const handleRemoveRow = async (index) => {
    const row = rows[index];
    if (!row) return;

    if (row.sales_note_id) {
      const code = row.sales_note_code || `#${row.sales_note_id}`;
      const label = row.activity_or_customer || 'esta nota';
      const confirmed = window.confirm(
        `¿Seguro que quieres borrar ${code} (${label}) y enviarla a la Papelera?\n\n• Se quitará de la Orden del Día y de las notas activas.\n• Ningún dato se pierde: quedará guardada en Reportes → Papelera para consultarla o restaurarla.`
      );
      if (!confirmed) return;

      try {
        const res = await fetch(`/api/sales-notes/${row.sales_note_id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: 'Eliminada desde Orden del Día' })
        }).then(r => r.json());

        if (res.success) {
          setRows(prev => prev.filter((_, i) => i !== index));
          setToast(res.message || `Nota ${code} enviada a la Papelera.`);
          setTimeout(() => setToast(''), 4500);
          if (onOrderDelivered) onOrderDelivered();
          await fetchDailyOrders();
        } else {
          setErrorMsg(res.error || 'No se pudo enviar la nota a la Papelera.');
        }
      } catch (err) {
        setErrorMsg('Error al enviar a la Papelera: ' + err.message);
      }
      return;
    }

    // Fila manual (sin nota vinculada)
    const manualLabel = (row.activity_or_customer || '').trim();
    if (manualLabel && !window.confirm(`¿Seguro que quieres quitar la fila manual "${manualLabel}"?`)) {
      return;
    }
    setRows(prev => prev.filter((_, i) => i !== index));
  };

  // Side items helpers
  const handleAddSideItem = (section) => {
    setSideItems(prev => [
      ...prev,
      {
        section,
        title: '',
        status: 'PENDIENTE',
        notes: '',
        row_num: prev.filter(i => i.section === section).length + 1
      }
    ]);
  };

  const handleSideItemChange = (index, field, value) => {
    setSideItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveSideItem = (index) => {
    setSideItems(prev => prev.filter((_, i) => i !== index));
  };

  // Save changes to database
  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg('');
    try {
      const payload = {
        date: activeDay.dateIso,
        dayName: activeDay.key,
        supervisor: supervisor || 'TITO',
        orders: rows,
        sideItems
      };

      const res = await fetch('/api/daily-orders/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(r => r.json());

      if (res.success) {
        setToast('¡Orden del Día guardada con éxito en SQLite!');
        setTimeout(() => setToast(''), 4000);
        await fetchDailyOrders();
      } else {
        throw new Error(res.error || 'Error al guardar');
      }
    } catch (err) {
      setErrorMsg(`Error al guardar: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Sync sales notes of the day into the table
  const handleSyncNotes = async () => {
    setIsSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/daily-orders/sync-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: activeDay.dateIso,
          dayName: activeDay.key,
          supervisor
        })
      }).then(r => r.json());

      if (res.success) {
        setToast(res.message);
        setTimeout(() => setToast(''), 4000);
        await fetchDailyOrders();
      } else {
        throw new Error(res.error || 'Error al sincronizar');
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Print dispatch sheet
  const handlePrint = () => {
    window.print();
  };

  const pendientesList = sideItems.filter(i => i.section === 'PENDIENTES');
  const tareasHacerList = sideItems.filter(i => i.section === 'LISTAS_HACER');
  const correccionesList = sideItems.filter(i => i.section === 'CORRECCIONES');
  const esperaReservaSideList = sideItems.filter(i => i.section === 'ESPERA_RESERVA');

  // Clasificación inteligente de filas: Almacén vs Tienda (Mostrador) vs Enviado desde Tienda a Almacén
  const classifyOrderRow = useCallback((row) => {
    const delivType = String(row.note_delivery_type || '');
    const obs = String(row.observations || '');
    const cust = String(row.activity_or_customer || '');
    const isRestock = row.note_type === 'REPOSICION_TIENDA' || String(row.sales_note_code || '').startsWith('REP-');
    const isSentFromStoreToWarehouse =
      delivType.includes('Enviado desde Tienda') || obs.includes('[TIENDA → ALMACÉN]');
    const isQuickStoreSale =
      !isRestock &&
      !isSentFromStoreToWarehouse &&
      (delivType.includes('Venta Rápida en Tienda') ||
        delivType.includes('Mostrador') ||
        obs.toUpperCase().includes('MOSTRADOR TIENDA') ||
        cust.toUpperCase().includes('MOSTRADOR TIENDA'));

    return {
      isRestock,
      isSentFromStoreToWarehouse,
      isQuickStoreSale
    };
  }, []);

  const boardStats = useMemo(() => {
    let almacenCount = 0;
    let tiendaCount = 0;
    let sentFromStoreCount = 0;
    let tiendaSalesTotal = 0;

    rows.forEach(r => {
      const c = classifyOrderRow(r);
      if (c.isQuickStoreSale) {
        tiendaCount += 1;
        tiendaSalesTotal += Number(r.note_total || 0);
      } else if (c.isRestock) {
        almacenCount += 1;
        tiendaCount += 1;
      } else {
        almacenCount += 1;
        if (c.isSentFromStoreToWarehouse) sentFromStoreCount += 1;
      }
    });

    return { almacenCount, tiendaCount, sentFromStoreCount, tiendaSalesTotal };
  }, [rows, classifyOrderRow]);

  const visibleRowsWithIndex = useMemo(() => {
    return rows
      .map((row, realIndex) => ({ row, realIndex, meta: classifyOrderRow(row) }))
      .filter(({ meta }) => {
        if (orderBoardTab === 'ALMACEN') {
          return !meta.isQuickStoreSale;
        }
        if (orderBoardTab === 'TIENDA') {
          return meta.isQuickStoreSale || meta.isRestock || meta.isSentFromStoreToWarehouse;
        }
        return true;
      })
      .sort((a, b) => {
        // La Reposición a Tienda del día siempre aparece fija primero (Fila #1)
        if (a.meta.isRestock && !b.meta.isRestock) return -1;
        if (!a.meta.isRestock && b.meta.isRestock) return 1;
        return a.realIndex - b.realIndex;
      });
  }, [rows, orderBoardTab, classifyOrderRow]);

  // Nota única de Reposición a Tienda del día activo (solo 1 por día)
  const todayRestockRow = useMemo(() => {
    return rows.find(r => classifyOrderRow(r).isRestock) || null;
  }, [rows, classifyOrderRow]);

  const activeDayRestockId = todayRestockRow?.sales_note_id || dailyRestockNote?.id || null;
  const activeDayRestockCode = todayRestockRow?.sales_note_code || dailyRestockNote?.note_code || '';
  const isTodayRestockDone = Boolean(
    todayRestockRow?.status === 'ENTREGADO' ||
    todayRestockRow?.note_status === 'RECIBIDO' ||
    dailyRestockNote?.status === 'RECIBIDO' ||
    dailyRestockNote?.delivery_status === 'ENTREGADO'
  );

  // Agrupar pre-reservas por camión / contenedor y luego por cliente
  const truckGroups = useMemo(() => {
    const groups = {};
    (truckReservations || []).forEach(r => {
      const key = r.container_id;
      if (!groups[key]) {
        groups[key] = {
          containerId: r.container_id,
          trackingNumber: r.tracking_number,
          transportType: r.transport_type,
          truckPlate: r.truck_plate,
          truckDriver: r.truck_driver,
          containerStatus: r.container_status,
          estimatedArrival: r.estimated_arrival,
          shippingLine: r.shipping_line,
          clients: {}
        };
      }
      const clientKey = (r.customer_name || 'CLIENTE').trim().toUpperCase();
      if (!groups[key].clients[clientKey]) {
        groups[key].clients[clientKey] = {
          customerName: clientKey,
          customerPhone: r.customer_phone,
          items: []
        };
      }
      groups[key].clients[clientKey].items.push(r);
    });

    return Object.values(groups).map(g => ({
      ...g,
      clientsList: Object.values(g.clients)
    }));
  }, [truckReservations]);

  const totalTruckClientsCount = useMemo(() => {
    return truckGroups.reduce((acc, g) => acc + g.clientsList.length, 0);
  }, [truckGroups]);

  const totalEsperaCount = totalTruckClientsCount + esperaReservaSideList.length;

  // Agregar cliente y sus ítems de pre-reserva de camión a la tabla de hoy
  const handleAddTruckReservationToDaily = (truck, client) => {
    const newRowNum = rows.length + 1;
    const itemsDesc = client.items.map(it => `${it.reserved_boxes} cj ${it.product_code}`).join(', ');
    const truckDesc = truck.transportType === 'TERRESTRE' ? 'Camión' : 'Embarque';
    const contactSuffix = client.customerPhone ? ` | Tel: ${client.customerPhone}` : (truck.truckPlate ? ` | Placa: ${truck.truckPlate}` : '');

    setRows(prev => [
      ...prev,
      {
        row_num: newRowNum,
        activity_or_customer: client.customerName,
        sales_note_id: null,
        sales_note_code: null,
        morning_shift: 1,
        afternoon_shift: 0,
        status: 'IMPRESO',
        observations: `Pre-reserva ${truckDesc} ${truck.trackingNumber}: ${itemsDesc}${contactSuffix}`,
        extra_observations: '',
        pending_tasks: 'Coordinar entrega de pre-reserva de camión'
      }
    ]);

    setToast(`¡${client.customerName} agregado a la tabla del día! Haz clic en "Guardar Orden del Día".`);
    setTimeout(() => setToast(''), 4500);
  };

  return (
    <div className="daily-orders-container glass-panel p-2.5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-sm mb-6" style={{
      marginBottom: '28px'
    }}>
      {/* Toast Alert */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 1000,
          background: 'rgba(16, 185, 129, 0.95)',
          color: '#ffffff',
          padding: '12px 22px',
          borderRadius: '12px',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontWeight: 700,
          fontSize: '0.88rem'
        }}>
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 mb-4 pb-4 border-b border-slate-200 dark:border-slate-700/60">
        {/* Title & Supervisor */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shrink-0">
            <ClipboardList size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-heading text-base sm:text-xl font-black text-slate-900 dark:text-white m-0">
                ORDEN DE ENTREGAS DIARIO
              </h2>
              <span className="badge badge-emerald text-[10px] sm:text-xs font-bold">
                Control L - S
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span>Encargado:</span>
              <div className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                <User size={12} className="text-cyan-600 dark:text-cyan-400 shrink-0" />
                <input 
                  type="text"
                  value={supervisor}
                  onChange={e => setSupervisor(e.target.value.toUpperCase())}
                  placeholder="ENCARGADO"
                  className="bg-transparent border-none text-slate-900 dark:text-white font-black w-28 sm:w-36 text-xs uppercase outline-none"
                />
              </div>
              <span className="text-slate-400 dark:text-slate-600">•</span>
              <span>Fecha: <strong className="text-slate-900 dark:text-white">{activeDay.dateIso}</strong></span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {onNavigateToWeekly && (
            <button
              onClick={onNavigateToWeekly}
              className="btn btn-secondary text-xs py-1.5 sm:py-2 px-2.5 sm:px-3 gap-1.5 border-indigo-500/40 text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/10 flex-1 sm:flex-none justify-center"
              title="Ir a la Planilla de Despachos Semanal consolidada"
            >
              <CalendarDays size={14} className="text-indigo-500 dark:text-indigo-400" />
              <span>Planilla Semanal</span>
            </button>
          )}

          <button
            onClick={handleSyncNotes}
            disabled={isSaving}
            className="btn btn-secondary text-xs py-1.5 sm:py-2 px-2.5 sm:px-3 gap-1.5 flex-1 sm:flex-none justify-center text-slate-700 dark:text-slate-200"
            title="Sincronizar automáticamente las notas de venta creadas en esta fecha"
          >
            <RefreshCw size={14} className={isSaving ? 'animate-spin' : ''} color="var(--cyan-primary)" />
            <span>Sincronizar</span>
            {dateSalesNotes.length > 0 && (
              <span className="badge badge-cyan text-[10px] py-0 px-1.5">
                {dateSalesNotes.length}
              </span>
            )}
          </button>

          {onOpenNewRestock && (
            <button
              onClick={() => {
                if (activeDayRestockId) {
                  handleOpenSalesNote(activeDayRestockId);
                } else {
                  onOpenNewRestock(activeDay.dateIso);
                }
              }}
              className={`py-1.5 sm:py-2 px-3 sm:px-3.5 rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-md flex-1 sm:flex-none cursor-pointer ${
                activeDayRestockId
                  ? (isTodayRestockDone
                    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20'
                    : 'bg-indigo-700 hover:bg-indigo-600 shadow-indigo-900/25')
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/25'
              }`}
              title={
                activeDayRestockId
                  ? `Ya existe la reposición única de este día (${activeDayRestockCode}). Haz clic para abrirla y editarla.`
                  : 'Crear la nota única de Reposición a Tienda de este día (1 por día)'
              }
            >
              <Store size={14} />
              <span>
                {activeDayRestockId
                  ? (isTodayRestockDone ? `Reposición ${activeDayRestockCode} ✓` : `Editar Reposición (${activeDayRestockCode})`)
                  : 'Reposición Tienda (0/1)'}
              </span>
            </button>
          )}

          <button
            onClick={() => onOpenNewNote && onOpenNewNote(activeDay.dateIso)}
            className="btn btn-primary text-xs py-1.5 sm:py-2 px-3 sm:px-4 gap-1.5 font-bold shadow-md shadow-cyan-900/30 flex-1 sm:flex-none justify-center"
            title="Crear nueva nota de venta"
          >
            <Plus size={15} />
            <span>Nueva Nota</span>
          </button>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="btn btn-emerald text-xs py-1.5 sm:py-2 px-3 sm:px-4 gap-1.5 font-bold shadow-md shadow-emerald-900/30 flex-1 sm:flex-none justify-center"
          >
            <Save size={15} />
            <span>{isSaving ? 'Guardando...' : 'Guardar'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="btn btn-secondary text-xs p-2 hidden sm:flex text-slate-700 dark:text-slate-200"
            title="Imprimir hoja de ruta"
          >
            <Printer size={15} />
          </button>
        </div>
      </div>

      {/* Week Navigator & Day Tabs (Horizontally scrollable on mobile) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 mb-4">
        {/* Day Pills / Tabs */}
        <div 
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none touch-pan-x w-full sm:w-auto"
          style={{
            background: 'var(--bg-tab-container)',
            padding: '5px',
            borderRadius: '14px',
            border: '1px solid var(--border-glass)',
            boxShadow: 'inset 0 1px 3px rgba(0, 0, 0, 0.04)'
          }}
        >
          {weekDays.map(d => {
            const isActive = d.key === selectedDayKey;
            return (
              <button
                key={d.key}
                onClick={() => setSelectedDayKey(d.key)}
                className="btn shrink-0"
                style={{
                  padding: '6px 12px',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: isActive ? 800 : 700,
                  border: 'none',
                  background: isActive 
                    ? 'linear-gradient(135deg, #06b6d4, #0284c7)' 
                    : 'transparent',
                  color: isActive ? '#ffffff' : 'var(--text-muted)',
                  boxShadow: isActive ? '0 4px 14px rgba(6, 182, 212, 0.4)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{d.label}</span>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: isActive ? 800 : 600,
                  padding: '2px 6px',
                  background: isActive ? 'rgba(0, 0, 0, 0.22)' : 'var(--border-subtle)',
                  color: isActive ? '#ffffff' : 'var(--text-faint)',
                  borderRadius: '6px'
                }}>
                  {d.dateShort}
                </span>
              </button>
            );
          })}
        </div>

        {/* Week Switcher */}
        <div className="flex items-center gap-1 self-end sm:self-auto bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700/60">
          <button
            onClick={() => setWeekOffset(w => w - 1)}
            className="btn btn-secondary py-1 px-2 border-none text-slate-700 dark:text-slate-300"
            title="Semana Anterior"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            onClick={() => setWeekOffset(0)}
            className="btn btn-secondary py-1 px-2.5 text-xs font-bold border-none text-slate-900 dark:text-white"
          >
            Esta Semana
          </button>
          <button
            onClick={() => setWeekOffset(w => w + 1)}
            className="btn btn-secondary py-1 px-2 border-none text-slate-700 dark:text-slate-300"
            title="Semana Siguiente"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {/* Selector de Bandeja: ORDEN DEL DÍA ALMACÉN vs ORDEN DEL DÍA TIENDA vs CONSOLIDADO */}
      <div className="mb-4 p-2 rounded-2xl bg-slate-100/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setOrderBoardTab('ALMACEN')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition-all cursor-pointer ${
              orderBoardTab === 'ALMACEN'
                ? 'bg-[#0D0D0D] text-white dark:bg-[#FF8C00] dark:text-[#0D0D0D] shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
            }`}
          >
            <Truck size={15} />
            <span>Orden del Día — ALMACÉN ({boardStats.almacenCount})</span>
            {boardStats.sentFromStoreCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-[#FF8C00] text-white dark:bg-[#0D0D0D] dark:text-[#FFC107]">
                {boardStats.sentFromStoreCount} de Tienda
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setOrderBoardTab('TIENDA')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition-all cursor-pointer ${
              orderBoardTab === 'TIENDA'
                ? 'bg-[#FF8C00] text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
            }`}
          >
            <Store size={15} />
            <span>Orden del Día — TIENDA ({boardStats.tiendaCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setOrderBoardTab('TODOS')}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              orderBoardTab === 'TODOS'
                ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50'
            }`}
          >
            <ClipboardList size={14} />
            <span>Todo Consolidado ({rows.length})</span>
          </button>
        </div>

        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 px-2">
          {orderBoardTab === 'ALMACEN' && (
            <span>Mostrando solo cargas y despachos para <strong>Almacén</strong> (sin ventas chicas de mostrador).</span>
          )}
          {orderBoardTab === 'TIENDA' && (
            <span>
              Planilla de <strong>Tienda</strong> (Ventas rápidas mostrador hoy:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-mono">
                Bs {boardStats.tiendaSalesTotal.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>)
            </span>
          )}
          {orderBoardTab === 'TODOS' && (
            <span>Vista general consolidada de Almacén + Tienda.</span>
          )}
        </div>
      </div>

      {/* Aviso permanente de Reposición a Tienda del Día (Solo 1 nota por día — siempre visible) */}
      {!isLoading && !activeDayRestockId && onOpenNewRestock && (
        <div className="mb-3.5 px-3.5 py-2.5 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/35 border border-indigo-300/80 dark:border-indigo-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Store size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-indigo-950 dark:text-indigo-200 flex items-center gap-2 flex-wrap">
                <span>REPOSICIÓN A TIENDA DEL DÍA ({activeDay.dateFull})</span>
                <span className="px-1.5 py-0.5 rounded bg-indigo-200/80 dark:bg-indigo-500/30 text-indigo-900 dark:text-indigo-200 text-[10px] font-black">
                  0 / 1 POR DÍA
                </span>
              </div>
              <div className="text-[11px] text-indigo-800/85 dark:text-indigo-300/85">
                Aún no se creó la reposición de hoy. Solo se permite 1 nota de reposición por día y aparecerá fija como Fila #1.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenNewRestock(activeDay.dateIso)}
            className="py-1.5 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
          >
            <Plus size={14} />
            <span>Crear Reposición del Día</span>
          </button>
        </div>
      )}

      {errorMsg && (
        <div style={{
          background: 'rgba(244, 63, 94, 0.12)',
          border: '1px solid rgba(244, 63, 94, 0.3)',
          borderRadius: '10px',
          padding: '12px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.84rem',
          color: '#fb7185'
        }}>
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Table (DESKTOP: Exact Columns from Google Sheet reference) */}
      <div className="data-table-container hidden md:block" style={{
        overflowX: 'auto',
        borderRadius: '12px',
        border: '1px solid var(--border-glass)',
        marginBottom: '20px'
      }}>
        <table className="data-table" style={{ fontSize: '0.82rem', width: '100%', minWidth: '920px' }}>
          <thead>
            <tr>
              <th style={{ width: '45px', textAlign: 'center' }}>N°</th>
              <th style={{ minWidth: '220px' }}>ACTIVIDAD O CLIENTE</th>
              <th style={{ width: '90px', textAlign: 'center', background: 'rgba(6, 182, 212, 0.08)' }}>
                HORARIO MAÑANA
              </th>
              <th style={{ width: '90px', textAlign: 'center', background: 'rgba(6, 182, 212, 0.08)' }}>
                HORARIO TARDE
              </th>
              <th style={{ width: '155px', textAlign: 'center' }}>ESTADO</th>
              <th style={{ minWidth: '210px' }}>OBSERVACIONES</th>
              <th style={{ minWidth: '235px' }}>ESTADO DE CUENTA / TAREAS</th>
              <th style={{ width: '60px', textAlign: 'center' }}>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>
                  Cargando la orden del día para {activeDay.dateFull}...
                </td>
              </tr>
            ) : visibleRowsWithIndex.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  <ClipboardList size={30} style={{ margin: '0 auto 8px', opacity: 0.6 }} />
                  <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                    {orderBoardTab === 'TIENDA'
                      ? 'No hay ventas rápidas de mostrador ni reposiciones en Tienda para este día'
                      : 'No hay despachos ni cargas programadas en Almacén para este día'}
                  </div>
                  <div style={{ fontSize: '0.78rem', marginTop: '6px' }}>
                    Haz clic en <strong>"+ Nueva Nota"</strong> para registrar un pedido o venta rápida en tienda.
                  </div>
                </td>
              </tr>
            ) : (
              visibleRowsWithIndex.map(({ row, realIndex: index, meta }, displayIdx) => {
                const isLockedDelivered = isRowDeliveredLocked(row);
                const isRowDelivered = isLockedDelivered || row.status === 'ENTREGADO' || row.note_status === 'RECIBIDO';
                return (
                  <tr key={index} className={isRowDelivered ? 'daily-row-delivered' : ''}>
                    {/* N° */}
                    <td style={{ textAlign: 'center', fontWeight: 800, color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                      {displayIdx + 1}
                    </td>

                    {/* Actividad o Cliente */}
                    <td>
                      {meta.isRestock && (
                        <div style={{ marginBottom: '4px' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontSize: '0.66rem',
                            fontWeight: 900,
                            background: 'rgba(79, 70, 229, 0.14)',
                            color: '#3730a3',
                            border: '1px solid rgba(79, 70, 229, 0.4)'
                          }}>
                            <Store size={11} />
                            <span>REPOSICIÓN TIENDA DEL DÍA (1/1)</span>
                          </span>
                        </div>
                      )}
                      {meta.isSentFromStoreToWarehouse && (
                        <div style={{ marginBottom: '4px' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 7px',
                            borderRadius: '5px',
                            fontSize: '0.65rem',
                            fontWeight: 900,
                            background: 'rgba(255, 140, 0, 0.16)',
                            color: '#FF8C00',
                            border: '1px solid rgba(255, 140, 0, 0.4)'
                          }}>
                            <Store size={11} />
                            <span>ENVIADO DESDE TIENDA → CARGAR EN ALMACÉN</span>
                          </span>
                        </div>
                      )}
                      {meta.isQuickStoreSale && (
                        <div style={{ marginBottom: '4px' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 7px',
                            borderRadius: '5px',
                            fontSize: '0.65rem',
                            fontWeight: 900,
                            background: 'rgba(16, 185, 129, 0.16)',
                            color: '#10b981',
                            border: '1px solid rgba(16, 185, 129, 0.4)'
                          }}>
                            <Store size={11} />
                            <span>VENTA RÁPIDA EN TIENDA (MOSTRADOR)</span>
                          </span>
                        </div>
                      )}
                      {row.sales_note_id ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            className="daily-customer-btn"
                            onClick={() => handleOpenSalesNote(row.sales_note_id)}
                            style={{
                              background: 'var(--bg-subtle-box, rgba(6, 182, 212, 0.08))',
                              border: '1px solid var(--border-glass)',
                              borderRadius: '9px',
                              padding: '7px 11px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '9px',
                              cursor: 'pointer',
                              textAlign: 'left',
                              transition: 'all 0.15s ease',
                              color: 'var(--text-main)',
                              fontWeight: 700,
                              fontSize: '0.85rem',
                              flex: 1,
                              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)'
                            }}
                            onMouseEnter={e => {
                              e.currentTarget.style.background = 'rgba(6, 182, 212, 0.12)';
                              e.currentTarget.style.borderColor = 'var(--cyan-primary)';
                            }}
                            onMouseLeave={e => {
                              e.currentTarget.style.background = 'var(--bg-subtle-box, rgba(6, 182, 212, 0.08))';
                              e.currentTarget.style.borderColor = 'var(--border-glass)';
                            }}
                            title="Toca para editar la nota (agregar/quitar productos, cambiar precios o cajas)"
                          >
                            <FileText size={16} color="var(--cyan-primary)" style={{ flexShrink: 0 }} />
                            <span style={{ 
                              flex: 1, 
                              overflow: 'hidden', 
                              textOverflow: 'ellipsis', 
                              whiteSpace: 'nowrap',
                              color: 'var(--text-main)',
                              fontWeight: 700
                            }}>
                              {(row.activity_or_customer || '').replace(/\s*\([A-Za-z0-9_-]+\)\s*$/, '') || 'Cliente'}
                            </span>
                            {row.sales_note_code && (
                              <span className="badge badge-cyan" style={{ fontSize: '0.72rem', padding: '2px 8px', flexShrink: 0, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <span>{row.sales_note_code}</span>
                                <Pencil size={11} />
                              </span>
                            )}
                            {row.note_date && activeDay?.dateIso && row.note_date !== activeDay.dateIso && (() => {
                              const np = String(row.note_date).split('-');
                              const shortOrderDate = np.length === 3 ? `${np[2]}/${np[1]}` : row.note_date;
                              return (
                                <span
                                  style={{
                                    fontSize: '0.68rem',
                                    padding: '2px 7px',
                                    borderRadius: '999px',
                                    flexShrink: 0,
                                    fontWeight: 800,
                                    background: 'rgba(14, 165, 233, 0.14)',
                                    color: '#0369a1',
                                    border: '1px solid rgba(14, 165, 233, 0.35)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px'
                                  }}
                                  title={`Pedido tomado el ${row.note_date} y programado para entregar el ${activeDay.dateIso}`}
                                >
                                  <CalendarDays size={10} />
                                  <span>Pedido {shortOrderDate}</span>
                                </span>
                              );
                            })()}
                          </button>

                          {onOpenPrintNote && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await fetch(`/api/sales-notes/${row.sales_note_id}`).then(r => r.json());
                                  if (res.success && res.data) onOpenPrintNote(res.data);
                                } catch (err) {
                                  console.error('Error al cargar comprobante:', err);
                                }
                              }}
                              className="btn btn-secondary"
                              style={{ padding: '7px 9px', borderRadius: '8px', flexShrink: 0 }}
                              title="Ver comprobante de impresión y WhatsApp"
                            >
                              <Printer size={15} />
                            </button>
                          )}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <input
                            type="text"
                            className="form-input"
                            value={row.activity_or_customer || ''}
                            placeholder="TIENDA, LISTA DE PEDIDO, CLIENTE..."
                            onChange={e => handleRowChange(index, 'activity_or_customer', e.target.value)}
                            style={{
                              padding: '7px 11px',
                              fontSize: '0.85rem',
                              fontWeight: 700,
                              color: 'var(--text-main)'
                            }}
                          />
                        </div>
                      )}
                    </td>

                    {/* Horario Mañana (Excluyente con Tarde) */}
                    <td style={{ textAlign: 'center', background: isRowDelivered ? undefined : 'rgba(6, 182, 212, 0.02)' }}>
                      <button
                        type="button"
                        onClick={() => handleRowChange(index, 'morning_shift', 1)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: row.morning_shift ? 'var(--cyan-primary)' : 'var(--text-faint)',
                          padding: '4px'
                        }}
                        title="Seleccionar Horario Mañana"
                      >
                        {row.morning_shift ? <CheckSquare size={20} /> : <Square size={20} />}
                      </button>
                    </td>

                    {/* Horario Tarde (Excluyente con Mañana) */}
                    <td style={{ textAlign: 'center', background: isRowDelivered ? undefined : 'rgba(6, 182, 212, 0.02)' }}>
                      <button
                        type="button"
                        onClick={() => handleRowChange(index, 'afternoon_shift', 1)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: row.afternoon_shift ? 'var(--cyan-primary)' : 'var(--text-faint)',
                          padding: '4px'
                        }}
                        title="Seleccionar Horario Tarde"
                      >
                        {row.afternoon_shift ? <CheckSquare size={20} /> : <Square size={20} />}
                      </button>
                    </td>

                    {/* Estado */}
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                        {isLockedDelivered ? (
                          <>
                            <div
                              className="daily-status-select--delivered"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                                padding: '6px 12px',
                                minWidth: '138px',
                                borderRadius: '9px',
                                borderWidth: '1.5px',
                                borderStyle: 'solid',
                                fontSize: '0.73rem',
                                fontWeight: 900,
                                letterSpacing: '0.03em',
                                userSelect: 'none'
                              }}
                              title="Estado bloqueado: pedido entregado e inventario procesado (evita doble descuento)"
                            >
                              <CheckCircle2 size={14} />
                              <span>{row.note_type === 'REPOSICION_TIENDA' ? 'EN TIENDA' : 'ENTREGADO'}</span>
                              <Lock size={12} style={{ opacity: 0.75 }} />
                            </div>
                            <span className="daily-delivered-badge" style={{ fontSize: '0.64rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '3px' }}>
                              {row.note_type === 'REPOSICION_TIENDA' ? 'Recibido • Bloqueado' : 'Stock verificado'}
                            </span>
                          </>
                        ) : (
                          <>
                            <select
                              className={`form-select ${row.status === 'ENTREGADO' ? 'daily-status-select--delivered' : ''}`}
                              value={row.status || 'EN PREPARACIÓN'}
                              onChange={e => handleRowChange(index, 'status', e.target.value)}
                              style={{
                                padding: '5px 26px 5px 9px',
                                minWidth: '138px',
                                fontSize: '0.73rem',
                                fontWeight: 800,
                                borderRadius: '8px',
                                background: 
                                  row.status === 'ENTREGADO' ? undefined :
                                  row.status === 'EN CAMINO' ? 'rgba(6, 182, 212, 0.16)' :
                                  row.status === 'EN PREPARACIÓN' ? 'rgba(99, 102, 241, 0.14)' :
                                  row.status === 'PENDIENTE' ? '#fef3c7' : undefined,
                                color:
                                  row.status === 'ENTREGADO' ? undefined :
                                  row.status === 'EN CAMINO' ? 'var(--cyan-primary)' :
                                  row.status === 'EN PREPARACIÓN' ? 'var(--indigo-brand)' :
                                  row.status === 'PENDIENTE' ? '#92400e' : 'var(--text-main)',
                                borderColor:
                                  row.status === 'ENTREGADO' ? undefined :
                                  row.status === 'EN CAMINO' ? 'rgba(6, 182, 212, 0.5)' :
                                  row.status === 'EN PREPARACIÓN' ? 'rgba(99, 102, 241, 0.5)' :
                                  row.status === 'PENDIENTE' ? '#d97706' : 'var(--border-glass)'
                              }}
                            >
                              <option value="EN PREPARACIÓN">EN PREPARACIÓN</option>
                              <option value="EN CAMINO">EN CAMINO</option>
                              <option value="IMPRESO">IMPRESO</option>
                              {!row.sales_note_id && <option value="ENTREGADO">ENTREGADO</option>}
                              <option value="PENDIENTE">PENDIENTE</option>
                              {!row.sales_note_id && <option value="CANCELADO">CANCELADO</option>}
                            </select>

                            {/* Botón rápido: Reposición a Tienda (sin cobro) vs Entrega de Venta (con cobro) */}
                            {row.sales_note_id && (
                              row.note_type === 'REPOSICION_TIENDA' || String(row.sales_note_code || '').startsWith('REP-') ? (
                                <button
                                  type="button"
                                  onClick={() => handleConfirmRestock(row)}
                                  style={{
                                    padding: '3px 8px',
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    borderRadius: '6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    background: '#4f46e5',
                                    color: '#ffffff',
                                    border: 'none',
                                    cursor: 'pointer'
                                  }}
                                  title="Confirmar recién cuando la mercadería llegue físicamente a la Tienda"
                                >
                                  <PackageCheck size={12} />
                                  <span>Confirmar Tienda</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeliveryModalRow(row)}
                                  className="btn btn-emerald"
                                  style={{
                                    padding: '3px 8px',
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    borderRadius: '6px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    boxShadow: '0 0 10px rgba(16, 185, 129, 0.35)',
                                    cursor: 'pointer'
                                  }}
                                  title="Confirmar entrega de mercadería y liquidar cobro / deuda"
                                >
                                  <Truck size={12} />
                                  <span>Entregar</span>
                                </button>
                              )
                            )}
                            {!row.sales_note_id && row.status === 'ENTREGADO' && (
                              <span className="daily-delivered-badge" style={{ fontSize: '0.68rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '3px' }}>
                                <CheckCircle2 size={12} /> Entregado
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </td>

                    {/* Observaciones (Sincronizadas con Observaciones de la Nota + Autoguardado directo) */}
                    <td>
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          className="form-input"
                          value={row.observations || ''}
                          placeholder="Escribir observación..."
                          onChange={e => handleRowChange(index, 'observations', e.target.value)}
                          onBlur={() => flushRowAutoSave(row)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem', width: '100%' }}
                        />
                        {row.id && autoSavedRowId === row.id && (
                          <span style={{
                            position: 'absolute',
                            right: '8px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            fontSize: '0.64rem',
                            fontWeight: 800,
                            color: '#15803d',
                            background: '#dcfce7',
                            padding: '1px 6px',
                            borderRadius: '5px',
                            pointerEvents: 'none'
                          }}>
                            Guardado
                          </span>
                        )}
                      </div>
                    </td>

                    {/* ESTADO DE CUENTA / TAREAS */}
                    <td>
                      {(() => {
                        const acc = meta.isRestock ? null : getAccountStatus(row);
                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            {meta.isRestock && (
                              <div
                                onClick={() => row.sales_note_id && handleOpenSalesNote(row.sales_note_id)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '6px',
                                  padding: '5px 10px',
                                  borderRadius: '8px',
                                  background: isRowDelivered ? '#ffffff' : '#eef2ff',
                                  border: `1.5px solid ${isRowDelivered ? '#16a34a' : '#6366f1'}`,
                                  color: isRowDelivered ? '#14532d' : '#312e81',
                                  fontSize: '0.72rem',
                                  fontWeight: 800,
                                  cursor: 'pointer'
                                }}
                                title="Toca para abrir y editar los productos de la reposición del día"
                              >
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                  <Store size={13} />
                                  <span>{isRowDelivered ? 'EN TIENDA (SIN COBRO)' : 'REPOSICIÓN EN CURSO'}</span>
                                </span>
                                <span style={{ fontFamily: 'monospace', fontWeight: 900 }}>
                                  {row.note_total_boxes || 0} cj
                                </span>
                              </div>
                            )}
                            {acc && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <div 
                                  onClick={() => row.sales_note_id && handleOpenSalesNote(row.sales_note_id)}
                                  className={`daily-account-pill ${acc.pillClass}`}
                                  title="Estado de cuenta dinámico de la nota (Tocar para ver nota)"
                                >
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                    <span className="daily-account-pill-dot" />
                                    <span>{acc.label}</span>
                                    {acc.dueDetail && (
                                      <span style={{ fontSize: '0.68rem', fontWeight: 700, opacity: 0.9 }}>
                                        ({acc.dueDetail})
                                      </span>
                                    )}
                                  </span>
                                  <span style={{ fontSize: '0.73rem', fontWeight: 900, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                                    {acc.detail}
                                  </span>
                                </div>

                                {/* Quick payment button if pending balance */}
                                {onOpenAddPayment && Number(row.note_balance ?? 0) > 0 && row.note_status !== 'ANULADO' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!row.sales_note_id) return;
                                      try {
                                        const res = await fetch(`/api/sales-notes/${row.sales_note_id}`).then(r => r.json());
                                        if (res.success && res.data) {
                                          onOpenAddPayment({ ...res.data, default_payment_date: activeDay?.dateIso });
                                        }
                                      } catch (err) {
                                        console.error('Error al abrir abono:', err);
                                      }
                                    }}
                                    className="btn btn-emerald"
                                    style={{ padding: '4px 7px', fontSize: '0.7rem', borderRadius: '6px', flexShrink: 0 }}
                                    title="Registrar Abono / Cobro rápido"
                                  >
                                    <DollarSign size={13} />
                                  </button>
                                )}
                              </div>
                            )}

                            <input
                              type="text"
                              className="form-input"
                              value={row.pending_tasks || ''}
                              placeholder={acc ? "Tarea operativa adicional..." : "Tarea logística pendiente..."}
                              onChange={e => handleRowChange(index, 'pending_tasks', e.target.value)}
                              onBlur={() => flushRowAutoSave(row)}
                              style={{
                                padding: '5px 9px',
                                fontSize: '0.76rem',
                                borderRadius: '6px'
                              }}
                            />
                          </div>
                        );
                      })()}
                    </td>

                    {/* Acciones */}
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(index)}
                        className="btn btn-secondary"
                        style={{ padding: '6px', color: '#fb7185', border: 'none' }}
                        title="Eliminar fila"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Table footer with manual row addition */}
        <div style={{
          padding: '10px 16px',
          background: 'var(--bg-subtle-box)',
          borderTop: '1px solid var(--border-glass)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <button
            type="button"
            onClick={handleAddRow}
            className="btn btn-secondary"
            style={{ fontSize: '0.78rem', padding: '6px 12px', gap: '6px' }}
            title="Agregar fila manual a la planilla"
          >
            <Plus size={14} color="var(--emerald-success)" />
            <span>Agregar Fila Manual</span>
          </button>
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            Total actividades / pedidos hoy: <strong style={{ color: 'var(--text-main)' }}>{rows.length}</strong>
          </span>
        </div>
      </div>

      {/* MOBILE CARDS VIEW (VISTA OPTIMIZADA PARA CELULARES - ALMACÉN Y VENTAS) */}
      <div className="block md:hidden space-y-3.5 mb-6">
        {isLoading ? (
          <div className="text-center p-8 bg-slate-800/40 rounded-2xl border border-slate-700/60 text-slate-400">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-cyan-400" />
            <p className="text-xs font-bold">Cargando pedidos para {activeDay.dateFull}...</p>
          </div>
        ) : visibleRowsWithIndex.length === 0 ? (
          <div className="text-center p-6 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/60 text-slate-500 dark:text-slate-400">
            <ClipboardList size={28} className="mx-auto mb-2 text-slate-400 dark:text-slate-500" />
            <div className="font-extrabold text-slate-800 dark:text-white text-sm">
              {orderBoardTab === 'TIENDA'
                ? 'Sin ventas rápidas en Tienda hoy'
                : 'No hay despachos para Almacén hoy'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Usa "+ Nueva Nota" para registrar.</p>
          </div>
        ) : (
          visibleRowsWithIndex.map(({ row, realIndex: index, meta }, displayIdx) => {
            const isRestockRow = meta.isRestock;
            const acc = isRestockRow ? null : getAccountStatus(row);
            const isLockedDelivered = isRowDeliveredLocked(row);
            const isDelivered = isLockedDelivered || row.status === 'ENTREGADO' || row.note_status === 'RECIBIDO';
            const cleanCustomer = (row.activity_or_customer || '').replace(/\s*\([A-Za-z0-9_-]+\)\s*$/, '') || 'Cliente';
            const hasBalance = !isRestockRow && Number(row.note_balance ?? 0) > 0 && row.note_status !== 'ANULADO';

            return (
              <div 
                key={index}
                className={`border-2 rounded-2xl p-3.5 shadow-sm dark:shadow-md flex flex-col gap-3 transition-all relative overflow-hidden ${
                  isDelivered
                    ? 'bg-emerald-100/90 dark:bg-emerald-950/50 border-emerald-500/70 dark:border-emerald-500/60'
                    : 'bg-white dark:bg-slate-900'
                }`}
                style={{
                  borderColor: isDelivered
                    ? undefined
                    : isRestockRow
                      ? 'rgba(99, 102, 241, 0.5)'
                      : (acc ? acc.border : 'var(--border-glass)')
                }}
              >
                {meta.isSentFromStoreToWarehouse && (
                  <div className="px-2.5 py-1 rounded-lg bg-[#FF8C00]/15 border border-[#FF8C00]/40 text-[#FF8C00] dark:text-[#FFC107] text-[10px] font-black uppercase tracking-wide inline-flex items-center gap-1.5">
                    <Store size={12} />
                    <span>Enviado desde Tienda → Cargar en Almacén</span>
                  </div>
                )}
                {meta.isQuickStoreSale && (
                  <div className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wide inline-flex items-center gap-1.5">
                    <Store size={12} />
                    <span>Venta Rápida en Tienda (Mostrador)</span>
                  </div>
                )}
                {/* Top Bar: Row #, Customer Name, Note Code badge & Actions */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono text-xs font-black flex items-center justify-center shrink-0">
                      {displayIdx + 1}
                    </span>

                    {row.sales_note_id ? (
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleOpenSalesNote(row.sales_note_id)}
                          className="text-left font-black text-sm sm:text-base text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors truncate block w-full cursor-pointer"
                          title="Toca para editar la nota en el celular"
                        >
                          {cleanCustomer}
                        </button>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          {row.sales_note_code && (
                            <button
                              type="button"
                              onClick={() => handleOpenSalesNote(row.sales_note_id)}
                              className="text-[11px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-500/20 border border-cyan-200 dark:border-cyan-500/40 text-cyan-700 dark:text-cyan-300 inline-flex items-center gap-1 hover:bg-cyan-100 dark:hover:bg-cyan-500/30 cursor-pointer"
                            >
                              <span>{row.sales_note_code}</span>
                              <Pencil size={11} />
                            </button>
                          )}
                          {(row.note_seller_name || supervisor) && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                              <User size={10} className="text-cyan-600 dark:text-cyan-400" />
                              <span>{row.note_seller_name || supervisor}</span>
                            </span>
                          )}
                          {row.note_date && activeDay?.dateIso && row.note_date !== activeDay.dateIso && (() => {
                            const np = String(row.note_date).split('-');
                            const shortOrderDate = np.length === 3 ? `${np[2]}/${np[1]}` : row.note_date;
                            return (
                              <span
                                className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-500/20 border border-sky-300 dark:border-sky-500/40 text-sky-700 dark:text-sky-300 inline-flex items-center gap-1"
                                title={`Pedido tomado el ${row.note_date} y programado para entrega el ${activeDay.dateIso}`}
                              >
                                <CalendarDays size={10} />
                                <span>Pedido el {shortOrderDate}</span>
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                    ) : (
                      <input
                        type="text"
                        className="form-input text-xs font-bold py-1 px-2 text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800/80 rounded-lg flex-1 border border-slate-200 dark:border-slate-700"
                        placeholder="CLIENTE O ACTIVIDAD..."
                        value={row.activity_or_customer || ''}
                        onChange={e => handleRowChange(index, 'activity_or_customer', e.target.value)}
                      />
                    )}
                  </div>

                  {/* Quick WhatsApp / Print Receipt & Delete buttons */}
                  <div className="flex items-center gap-1 shrink-0">
                    {row.sales_note_id && onOpenPrintNote && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await fetch(`/api/sales-notes/${row.sales_note_id}`).then(r => r.json());
                            if (res.success && res.data) onOpenPrintNote(res.data);
                          } catch (err) {
                            console.error('Error al cargar comprobante:', err);
                          }
                        }}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 active:scale-95 cursor-pointer"
                        title="Ver comprobante y WhatsApp"
                      >
                        <Printer size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(index)}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-rose-500 dark:text-rose-400 hover:text-rose-600 active:scale-95 cursor-pointer"
                      title="Eliminar fila"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Shift Pills (Turno Mañana O Turno Tarde - Mutuamente Excluyentes) */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRowChange(index, 'morning_shift', 1)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                      row.morning_shift
                        ? 'bg-cyan-50 dark:bg-cyan-500/20 border-cyan-400 dark:border-cyan-500/60 text-cyan-800 dark:text-cyan-300 font-extrabold shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Sun size={14} className={row.morning_shift ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-400'} />
                    <span>Mañana</span>
                    {row.morning_shift ? <CheckSquare size={15} className="text-cyan-600 dark:text-cyan-400" /> : <Square size={15} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRowChange(index, 'afternoon_shift', 1)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                      row.afternoon_shift
                        ? 'bg-amber-50 dark:bg-amber-500/20 border-amber-400 dark:border-amber-500/60 text-amber-800 dark:text-amber-300 font-extrabold shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Sunset size={14} className={row.afternoon_shift ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'} />
                    <span>Tarde</span>
                    {row.afternoon_shift ? <CheckSquare size={15} className="text-amber-600 dark:text-amber-400" /> : <Square size={15} />}
                  </button>
                </div>

                {/* Restock Status Strip OR Financial Status Pill */}
                {isRestockRow && (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/40">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300 min-w-0">
                      <Store size={14} className="shrink-0" />
                      <span className="truncate">
                        {isDelivered
                          ? `RECIBIDO EN TIENDA${row.restock_confirmed_by ? ` (${row.restock_confirmed_by})` : ''}`
                          : `REPOSICIÓN EN CURSO • ${row.note_total_boxes || 0} cj (${row.note_total_units || 0} u.)`}
                      </span>
                    </div>
                    {!isDelivered && row.sales_note_id && (
                      <button
                        type="button"
                        onClick={() => handleOpenSalesNote(row.sales_note_id)}
                        className="py-1 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-indigo-300 dark:border-indigo-500/50 text-indigo-700 dark:text-indigo-300 font-extrabold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Pencil size={11} />
                        <span>Editar</span>
                      </button>
                    )}
                  </div>
                )}

                {acc && (
                  <div className={`daily-account-pill ${acc.pillClass} !rounded-xl !p-2.5 !cursor-default`}>
                    <div 
                      onClick={() => row.sales_note_id && handleOpenSalesNote(row.sales_note_id)}
                      className="flex items-center gap-1.5 text-xs font-extrabold cursor-pointer flex-1 min-w-0 flex-wrap"
                    >
                      <span className="daily-account-pill-dot" />
                      <span className="truncate">{acc.label}</span>
                      {acc.dueDetail && (
                        <span className="text-[11px] font-bold opacity-90">({acc.dueDetail})</span>
                      )}
                      <span className="font-mono text-xs ml-auto shrink-0 font-black">{acc.detail}</span>
                    </div>

                    {/* Quick Abono / Cobro button if pending balance */}
                    {onOpenAddPayment && hasBalance && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await fetch(`/api/sales-notes/${row.sales_note_id}`).then(r => r.json());
                            if (res.success && res.data) onOpenAddPayment({ ...res.data, default_payment_date: activeDay?.dateIso });
                          } catch (err) {
                            console.error('Error al abrir abono:', err);
                          }
                        }}
                        className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] flex items-center gap-1 shadow-sm shrink-0 active:scale-95 cursor-pointer"
                        title="Cobrar abono rápido al cliente"
                      >
                        <DollarSign size={13} />
                        <span>Cobrar</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Delivery Action & Status */}
                <div className="space-y-2">
                  {/* Dropdown status SOLO si no está bloqueado como entregado */}
                  {!isLockedDelivered && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold shrink-0">Estado:</span>
                      <select
                        className="form-select py-1.5 px-2 text-xs font-extrabold rounded-lg flex-1 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                        value={row.status || 'EN PREPARACIÓN'}
                        onChange={e => handleRowChange(index, 'status', e.target.value)}
                      >
                        <option value="EN PREPARACIÓN">EN PREPARACIÓN</option>
                        <option value="EN CAMINO">EN CAMINO</option>
                        <option value="IMPRESO">IMPRESO</option>
                        {!row.sales_note_id && <option value="ENTREGADO">ENTREGADO</option>}
                        <option value="PENDIENTE">PENDIENTE</option>
                        {!row.sales_note_id && <option value="CANCELADO">CANCELADO</option>}
                      </select>
                    </div>
                  )}

                  {/* Big Touch Delivery / Restock Arrival Button */}
                  {row.sales_note_id && !isDelivered && (
                    isRestockRow ? (
                      <button
                        type="button"
                        onClick={() => handleConfirmRestock(row)}
                        className="w-full py-3 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/20 active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        <PackageCheck size={18} />
                        <span>Confirmar Llegada a Tienda</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeliveryModalRow(row)}
                        className="w-full py-3 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20 active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        <Truck size={18} />
                        <span>Confirmar Entrega y Cobrar</span>
                      </button>
                    )
                  )}

                  {isDelivered && (
                    <div className="w-full py-2 px-3 rounded-xl bg-white/90 dark:bg-emerald-500/20 border border-emerald-500 dark:border-emerald-400/50 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs flex items-center justify-center gap-2 shadow-xs">
                      <CheckCircle2 size={16} />
                      <span>
                        {isRestockRow
                          ? `Recibido en Tienda${row.restock_confirmed_by ? ` • Confirmó: ${row.restock_confirmed_by}` : ''}`
                          : '¡Entregado! (Estado bloqueado • Stock descontado)'}
                      </span>
                      {isLockedDelivered && <Lock size={13} className="opacity-75 shrink-0" />}
                    </div>
                  )}
                </div>

                {/* Observations (Sincronizado con Observaciones de la nota + Autoguardado) */}
                <div className={`space-y-1.5 pt-1 border-t ${isDelivered ? 'border-emerald-300/70 dark:border-emerald-700/50' : 'border-slate-100 dark:border-slate-800/80'}`}>
                  <div className="relative">
                    <input
                      type="text"
                      className={`form-input text-xs py-1.5 px-2.5 rounded-lg ${isDelivered ? 'bg-white/90 dark:bg-slate-900/70 border-emerald-300 dark:border-emerald-700/60' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/60'} text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 w-full`}
                      placeholder="Escribir observación..."
                      value={row.observations || ''}
                      onChange={e => handleRowChange(index, 'observations', e.target.value)}
                      onBlur={() => flushRowAutoSave(row)}
                    />
                    {row.id && autoSavedRowId === row.id && (
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded pointer-events-none">
                        Guardado
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    className={`form-input text-xs py-1 px-2.5 rounded-lg ${isDelivered ? 'bg-white/90 dark:bg-slate-900/70 border-emerald-300/80 dark:border-emerald-700/50' : 'bg-slate-50 dark:bg-slate-800/20 border-slate-200 dark:border-slate-700/30'} text-slate-700 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-500 w-full`}
                    placeholder="Tarea operativa o pendiente..."
                    value={row.pending_tasks || ''}
                    onChange={e => handleRowChange(index, 'pending_tasks', e.target.value)}
                    onBlur={() => flushRowAutoSave(row)}
                  />
                </div>
              </div>
            );
          })
        )}

        {/* Mobile Card View Footer: Add manual row & save */}
        <div className="flex items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={handleAddRow}
            className="btn btn-secondary text-xs py-2 px-3 gap-1.5 font-bold flex-1"
          >
            <Plus size={14} color="var(--emerald-success)" />
            <span>Fila Manual</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="btn btn-emerald text-xs py-2 px-4 gap-1.5 font-bold flex-1 justify-center"
          >
            <Save size={14} />
            <span>{isSaving ? 'Guardando...' : 'Guardar Orden'}</span>
          </button>
        </div>
      </div>

      {/* Auxiliary Sections Grid (Columns I, J, K, L) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '16px',
        marginTop: '16px'
      }}>
        {/* 1. PENDIENTES POR ENTREGAR */}
        <div style={{
          background: 'var(--bg-subtle-box)',
          border: '1px solid rgba(244, 63, 94, 0.25)',
          borderRadius: '12px',
          padding: '16px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
          }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--rose-danger)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>PENDIENTES POR ENTREGAR</span>
              <span className="badge badge-rose" style={{ fontSize: '0.68rem' }}>{pendientesList.length}</span>
            </div>
            <button
              onClick={() => handleAddSideItem('PENDIENTES')}
              className="btn btn-secondary"
              style={{ fontSize: '0.72rem', padding: '4px 8px', gap: '4px' }}
            >
              <Plus size={12} />
              <span>Añadir</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {pendientesList.length === 0 ? (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '12px 0' }}>
                Sin entregas pendientes registradas
              </div>
            ) : (
              pendientesList.map((item, idx) => {
                const realIndex = sideItems.indexOf(item);
                const orderNum = idx + 1;
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px',
                      padding: '7px 8px',
                      borderRadius: '10px',
                      background: 'rgba(244, 63, 94, 0.04)',
                      border: '1px solid rgba(244, 63, 94, 0.16)'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span
                        title={`Pedido N° ${orderNum}`}
                        style={{
                          minWidth: '24px',
                          height: '24px',
                          borderRadius: '7px',
                          background: 'rgba(244, 63, 94, 0.14)',
                          color: 'var(--rose-danger)',
                          fontSize: '0.72rem',
                          fontWeight: 900,
                          fontFamily: 'var(--font-mono)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        #{orderNum}
                      </span>
                      <SideCustomerPicker
                        value={item.title || ''}
                        onChange={(val) => handleSideItemChange(realIndex, 'title', val)}
                        onSelectNoteCode={(code) => {
                          if (!item.notes) handleSideItemChange(realIndex, 'notes', `Nota ${code}`);
                        }}
                        customers={customersList}
                        recentNotes={recentSalesNotes}
                        placeholder="Elegir cliente registrado..."
                      />
                      <select
                        className="form-select"
                        value={item.status || 'PENDIENTE'}
                        onChange={e => handleSideItemChange(realIndex, 'status', e.target.value)}
                        style={{ width: '96px', fontSize: '0.70rem', padding: '4px 6px', fontWeight: 700, flexShrink: 0 }}
                      >
                        <option value="PENDIENTE">PENDIENTE</option>
                        <option value="EN RUTA">EN RUTA</option>
                        <option value="ENTREGADO">ENTREGADO</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveSideItem(realIndex)}
                        className="btn btn-secondary"
                        style={{ padding: '4px', border: 'none', color: '#fb7185', flexShrink: 0 }}
                        title="Eliminar"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="N° nota o detalle de entrega (opcional)..."
                      value={item.notes || ''}
                      onChange={e => handleSideItemChange(realIndex, 'notes', e.target.value)}
                      style={{ fontSize: '0.72rem', padding: '4px 8px', width: '100%' }}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 2. LISTAS POR HACER */}
        <div style={{
          background: 'var(--bg-subtle-box)',
          border: '1px solid rgba(99, 102, 241, 0.25)',
          borderRadius: '12px',
          padding: '16px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
          }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--indigo-brand)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>LISTAS POR HACER</span>
              <span className="badge badge-indigo" style={{ fontSize: '0.68rem' }}>{tareasHacerList.length}</span>
            </div>
            <button
              onClick={() => handleAddSideItem('LISTAS_HACER')}
              className="btn btn-secondary"
              style={{ fontSize: '0.72rem', padding: '4px 8px', gap: '4px' }}
            >
              <Plus size={12} />
              <span>Añadir</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {tareasHacerList.length === 0 ? (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '12px 0' }}>
                Sin tareas logísticas en lista
              </div>
            ) : (
              tareasHacerList.map((item, idx) => {
                const realIndex = sideItems.indexOf(item);
                const orderNum = idx + 1;
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px',
                      padding: '7px 8px',
                      borderRadius: '10px',
                      background: 'rgba(99, 102, 241, 0.04)',
                      border: '1px solid rgba(99, 102, 241, 0.16)'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span
                        title={`Pedido N° ${orderNum}`}
                        style={{
                          minWidth: '24px',
                          height: '24px',
                          borderRadius: '7px',
                          background: 'rgba(99, 102, 241, 0.14)',
                          color: 'var(--indigo-brand)',
                          fontSize: '0.72rem',
                          fontWeight: 900,
                          fontFamily: 'var(--font-mono)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        #{orderNum}
                      </span>
                      <SideCustomerPicker
                        value={item.title || ''}
                        onChange={(val) => handleSideItemChange(realIndex, 'title', val)}
                        onSelectNoteCode={(code) => {
                          if (!item.notes) handleSideItemChange(realIndex, 'notes', `Pedido ${code}`);
                        }}
                        customers={customersList}
                        recentNotes={recentSalesNotes}
                        placeholder="Cliente de la lista..."
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSideItem(realIndex)}
                        className="btn btn-secondary"
                        style={{ padding: '4px', border: 'none', color: '#fb7185', flexShrink: 0 }}
                        title="Eliminar"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Detalle de lista / productos a preparar..."
                      value={item.notes || ''}
                      onChange={e => handleSideItemChange(realIndex, 'notes', e.target.value)}
                      style={{ fontSize: '0.72rem', padding: '4px 8px', width: '100%' }}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 3. CORRECCIONES DE NOTAS */}
        <div style={{
          background: 'var(--bg-subtle-box)',
          border: '1px solid rgba(245, 158, 11, 0.25)',
          borderRadius: '12px',
          padding: '16px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
          }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--amber-warning)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>CORRECCIONES DE NOTAS</span>
              <span className="badge badge-amber" style={{ fontSize: '0.68rem' }}>{correccionesList.length}</span>
            </div>
            <button
              onClick={() => handleAddSideItem('CORRECCIONES')}
              className="btn btn-secondary"
              style={{ fontSize: '0.72rem', padding: '4px 8px', gap: '4px' }}
            >
              <Plus size={12} />
              <span>Añadir</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {correccionesList.length === 0 ? (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '12px 0' }}>
                Sin correcciones registradas para hoy
              </div>
            ) : (
              correccionesList.map((item, idx) => {
                const realIndex = sideItems.indexOf(item);
                const orderNum = idx + 1;
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px',
                      padding: '7px 8px',
                      borderRadius: '10px',
                      background: 'rgba(245, 158, 11, 0.05)',
                      border: '1px solid rgba(245, 158, 11, 0.2)'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span
                        title={`Corrección N° ${orderNum}`}
                        style={{
                          minWidth: '24px',
                          height: '24px',
                          borderRadius: '7px',
                          background: 'rgba(245, 158, 11, 0.16)',
                          color: '#d97706',
                          fontSize: '0.72rem',
                          fontWeight: 900,
                          fontFamily: 'var(--font-mono)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        #{orderNum}
                      </span>
                      <SideCustomerPicker
                        value={item.title || ''}
                        onChange={(val) => handleSideItemChange(realIndex, 'title', val)}
                        onSelectNoteCode={(code) => {
                          if (!item.notes) handleSideItemChange(realIndex, 'notes', `Nota ${code} - `);
                        }}
                        customers={customersList}
                        recentNotes={recentSalesNotes}
                        placeholder="Cliente de la nota..."
                        accentColor="#d97706"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSideItem(realIndex)}
                        className="btn btn-secondary"
                        style={{ padding: '4px', border: 'none', color: '#fb7185', flexShrink: 0 }}
                        title="Eliminar"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Ej: Nota IR1... - corregir precio o cantidad..."
                      value={item.notes || ''}
                      onChange={e => handleSideItemChange(realIndex, 'notes', e.target.value)}
                      style={{ fontSize: '0.72rem', padding: '4px 8px', width: '100%' }}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 4. NOTAS EN ESPERA DE RESERVA (PRE-RESERVAS POR CAMIÓN QUE ESTÁ LLEGANDO) */}
        <div style={{
          background: 'var(--bg-subtle-box)',
          border: '1.5px solid rgba(6, 182, 212, 0.35)',
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--cyan-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Truck size={15} color="var(--cyan-primary)" />
              <span>NOTAS EN ESPERA DE RESERVA</span>
              <span className="badge badge-cyan" style={{ fontSize: '0.68rem', background: 'rgba(6, 182, 212, 0.18)', color: 'var(--cyan-primary)', border: '1px solid rgba(6, 182, 212, 0.35)' }}>
                {totalEsperaCount}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              {onNavigateToContainers && (
                <button
                  onClick={onNavigateToContainers}
                  className="btn btn-secondary"
                  style={{ fontSize: '0.70rem', padding: '3px 7px', gap: '4px', color: 'var(--text-muted)' }}
                  title="Ver módulo de Camiones y Embarques"
                >
                  <ExternalLink size={11} />
                  <span>Embarques</span>
                </button>
              )}
              <button
                onClick={() => handleAddSideItem('ESPERA_RESERVA')}
                className="btn btn-secondary"
                style={{ fontSize: '0.72rem', padding: '4px 8px', gap: '4px' }}
                title="Añadir nota manual en espera"
              >
                <Plus size={12} />
                <span>Añadir</span>
              </button>
            </div>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            maxHeight: truckGroups.length > 0 ? '340px' : 'none',
            overflowY: truckGroups.length > 0 ? 'auto' : 'visible',
            paddingRight: '4px'
          }}>
            {/* Si no hay nada */}
            {truckGroups.length === 0 && esperaReservaSideList.length === 0 ? (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0' }}>
                <Clock size={20} style={{ margin: '0 auto 6px', display: 'block', opacity: 0.5 }} />
                Sin listas ni notas en espera de reserva para camiones en camino
              </div>
            ) : null}

            {/* Listas de pre-reservas creadas en cada camión que está llegando */}
            {truckGroups.map((truck) => (
              <div 
                key={truck.containerId}
                style={{
                  background: 'rgba(6, 182, 212, 0.05)',
                  border: '1px solid rgba(6, 182, 212, 0.22)',
                  borderRadius: '10px',
                  padding: '10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                {/* Cabecera del Camión / Embarque */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '6px',
                  borderBottom: '1px dashed rgba(6, 182, 212, 0.25)',
                  fontSize: '0.74rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: 'var(--cyan-primary)' }}>
                    <Truck size={13} />
                    <span>
                      {truck.transportType === 'TERRESTRE' ? 'Camión' : 'Embarque'}: {truck.trackingNumber}
                    </span>
                    {truck.truckPlate && (
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        ({truck.truckPlate})
                      </span>
                    )}
                  </div>
                  <span className="badge badge-cyan" style={{ fontSize: '0.62rem', padding: '1px 6px' }}>
                    {truck.containerStatus === 'camion_transito' ? 'En Camino' : (truck.containerStatus || 'En Tránsito')}
                  </span>
                </div>

                {/* Clientes con listas de pre-reserva en este camión */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {truck.clientsList.map((client, cIdx) => {
                    const totalBoxes = client.items.reduce((s, it) => s + (Number(it.reserved_boxes) || 0), 0);
                    return (
                      <div 
                        key={cIdx}
                        style={{
                          background: 'var(--bg-glass-card, rgba(255, 255, 255, 0.03))',
                          border: '1px solid var(--border-glass)',
                          borderRadius: '8px',
                          padding: '8px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '5px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <User size={13} />
                            <span>{client.customerName}</span>
                          </span>
                          <span style={{ fontSize: '0.70rem', fontWeight: 700, color: 'var(--cyan-primary)' }}>
                            {totalBoxes} cj reservadas
                          </span>
                        </div>

                        {client.customerPhone && (
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Phone size={11} />
                            <span>Tel: {client.customerPhone}</span>
                          </div>
                        )}

                        {/* Detalle de productos de la lista de pre-reserva */}
                        <div style={{ marginTop: '2px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          {client.items.map((it, itemIdx) => (
                            <div 
                              key={itemIdx}
                              style={{ 
                                fontSize: '0.70rem', 
                                color: 'var(--text-muted)', 
                                display: 'flex', 
                                alignItems: 'center', 
                                justifyContent: 'space-between',
                                background: 'rgba(0,0,0,0.08)',
                                padding: '3px 6px',
                                borderRadius: '4px'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', overflow: 'hidden' }}>
                                <span style={{ fontWeight: 700, color: 'var(--cyan-primary)', minWidth: '32px' }}>
                                  {it.reserved_boxes} cj
                                </span>
                                <strong style={{ color: 'var(--text-main)' }}>{it.product_code}</strong>
                                <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '140px' }} title={it.product_name}>
                                  {it.product_name}
                                </span>
                              </div>
                              {it.price_agreed > 0 && (
                                <span style={{ fontSize: '0.66rem', color: 'var(--emerald-success)', fontWeight: 600 }}>
                                  Bs {it.price_agreed}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Botón para pasar a la orden del día */}
                        <div style={{ marginTop: '4px', display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleAddTruckReservationToDaily(truck, client)}
                            className="btn btn-secondary"
                            style={{
                              fontSize: '0.68rem',
                              padding: '3px 8px',
                              gap: '4px',
                              color: 'var(--cyan-primary)',
                              borderColor: 'rgba(6, 182, 212, 0.4)',
                              background: 'rgba(6, 182, 212, 0.08)'
                            }}
                            title="Agregar este cliente a la orden del día de entregas"
                          >
                            <Plus size={11} />
                            <span>Pasar a Orden del Día</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Memos y notas manuales adicionales creadas por el usuario */}
            {esperaReservaSideList.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: truckGroups.length > 0 ? '6px' : '0' }}>
                {truckGroups.length > 0 && (
                  <div style={{ fontSize: '0.70rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Notas manuales en espera:
                  </div>
                )}
                {esperaReservaSideList.map((item, idx) => {
                  const realIndex = sideItems.indexOf(item);
                  const orderNum = idx + 1;
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '5px',
                        padding: '7px 8px',
                        borderRadius: '10px',
                        background: 'rgba(6, 182, 212, 0.05)',
                        border: '1px solid rgba(6, 182, 212, 0.2)'
                      }}
                    >
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span
                          title={`Reserva N° ${orderNum}`}
                          style={{
                            minWidth: '24px',
                            height: '24px',
                            borderRadius: '7px',
                            background: 'rgba(6, 182, 212, 0.16)',
                            color: 'var(--cyan-primary)',
                            fontSize: '0.72rem',
                            fontWeight: 900,
                            fontFamily: 'var(--font-mono)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          #{orderNum}
                        </span>
                        <SideCustomerPicker
                          value={item.title || ''}
                          onChange={(val) => handleSideItemChange(realIndex, 'title', val)}
                          onSelectNoteCode={(code) => {
                            if (!item.notes) handleSideItemChange(realIndex, 'notes', `Reserva ${code}`);
                          }}
                          customers={customersList}
                          recentNotes={recentSalesNotes}
                          placeholder="Cliente en espera de reserva..."
                          accentColor="var(--cyan-primary)"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSideItem(realIndex)}
                          className="btn btn-secondary"
                          style={{ padding: '4px', border: 'none', color: '#fb7185', flexShrink: 0 }}
                          title="Eliminar"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Detalle de mercadería o camión en espera..."
                        value={item.notes || ''}
                        onChange={e => handleSideItemChange(realIndex, 'notes', e.target.value)}
                        style={{ fontSize: '0.72rem', padding: '4px 8px', width: '100%' }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 5. COTIZACIONES EN ESPERA DE CONFIRMACIÓN */}
        <div style={{
          background: 'var(--bg-subtle-box)',
          border: '1.5px solid rgba(13, 148, 136, 0.35)',
          borderRadius: '12px',
          padding: '16px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '12px'
          }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f766e', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileText size={15} />
              <span>COTIZACIONES</span>
              <span style={{
                fontSize: '0.68rem',
                fontWeight: 900,
                padding: '2px 8px',
                borderRadius: '999px',
                background: 'rgba(13, 148, 136, 0.14)',
                color: '#0f766e',
                border: '1px solid rgba(13, 148, 136, 0.35)'
              }}>
                {activeQuotations.length}
              </span>
            </div>
            {onOpenNewQuote && (
              <button
                type="button"
                onClick={onOpenNewQuote}
                style={{
                  fontSize: '0.72rem',
                  padding: '4px 10px',
                  gap: '4px',
                  borderRadius: '8px',
                  border: '1px solid rgba(13, 148, 136, 0.45)',
                  background: 'rgba(13, 148, 136, 0.1)',
                  color: '#0f766e',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  cursor: 'pointer'
                }}
                title="Crear nueva Cotización / Proforma"
              >
                <Plus size={12} />
                <span>Cotizar</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' }}>
            {activeQuotations.length === 0 ? (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '14px 4px' }}>
                <FileText size={20} style={{ margin: '0 auto 5px', opacity: 0.45, color: '#0d9488' }} />
                Sin cotizaciones en espera. Se mantienen aquí hasta que el cliente confirme el pedido.
              </div>
            ) : (
              activeQuotations.map((q, idx) => {
                const quoteNum = idx + 1;
                const totalFormatted = Number(q.total_amount || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                return (
                  <div
                    key={q.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      background: 'rgba(13, 148, 136, 0.06)',
                      border: '1px solid rgba(13, 148, 136, 0.25)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flex: 1 }}>
                        <span
                          style={{
                            minWidth: '24px',
                            height: '24px',
                            borderRadius: '7px',
                            background: 'rgba(13, 148, 136, 0.16)',
                            color: '#0f766e',
                            fontSize: '0.72rem',
                            fontWeight: 900,
                            fontFamily: 'var(--font-mono)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          #{quoteNum}
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                            <span style={{
                              fontSize: '0.68rem',
                              fontWeight: 900,
                              fontFamily: 'var(--font-mono)',
                              color: '#0f766e',
                              background: 'rgba(13, 148, 136, 0.14)',
                              padding: '1px 6px',
                              borderRadius: '5px'
                            }}>
                              {q.note_code}
                            </span>
                            <span style={{
                              fontSize: '0.76rem',
                              fontWeight: 800,
                              color: 'var(--text-main)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              {q.customer_name}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {q.date} • {q.items_count || 0} prod. • <strong style={{ color: '#0f766e', fontFamily: 'var(--font-mono)' }}>Bs {totalFormatted}</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    {q.notes && (
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontStyle: 'italic', paddingLeft: '30px' }}>
                        {q.notes}
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', justifyContent: 'flex-end', flexWrap: 'wrap', paddingTop: '2px' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenSalesNote(q.id)}
                        className="btn btn-secondary"
                        style={{ padding: '4px 7px', fontSize: '0.68rem', gap: '3px' }}
                        title="Editar productos o precios de esta cotización"
                      >
                        <Pencil size={11} />
                        <span>Editar</span>
                      </button>

                      {onOpenPrintNote && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await fetch(`/api/sales-notes/${q.id}`).then(r => r.json());
                              if (res.success && res.data) onOpenPrintNote(res.data);
                            } catch (err) {
                              console.error('Error al abrir impresión de cotización:', err);
                            }
                          }}
                          className="btn btn-secondary"
                          style={{ padding: '4px 7px', fontSize: '0.68rem', gap: '3px' }}
                          title="Imprimir / Enviar Cotización en Imagen o PDF por WhatsApp"
                        >
                          <Printer size={11} />
                          <span>PDF / WA</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={convertingQuoteId === q.id}
                        onClick={() => handleConvertQuoteToSale(q)}
                        style={{
                          padding: '4px 9px',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          borderRadius: '7px',
                          background: '#059669',
                          color: '#ffffff',
                          border: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          cursor: 'pointer',
                          opacity: convertingQuoteId === q.id ? 0.6 : 1
                        }}
                        title="El cliente confirmó: convertir esta Cotización en Nota de Venta real"
                      >
                        <CheckCircle2 size={11} />
                        <span>{convertingQuoteId === q.id ? 'Confirmando...' : 'Confirmar Venta'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteQuotation(q)}
                        className="btn btn-secondary"
                        style={{ padding: '4px', border: 'none', color: '#fb7185' }}
                        title="Enviar cotización a la Papelera"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal de confirmación rápida de entrega y liquidación */}
      <DeliveryConfirmModal
        isOpen={!!deliveryModalRow}
        onClose={() => setDeliveryModalRow(null)}
        row={deliveryModalRow}
        onDeliverySuccess={() => {
          fetchDailyOrders();
          if (onOrderDelivered) onOrderDelivered();
          setToast('¡Entrega y liquidación registradas con éxito!');
          setTimeout(() => setToast(''), 4000);
        }}
      />
    </div>
  );
}
