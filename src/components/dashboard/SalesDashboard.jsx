import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  DollarSign, 
  FileText, 
  Clock, 
  CheckCircle2, 
  Plus, 
  Search, 
  Users, 
  ArrowRight, 
  Package,
  Phone,
  AlertCircle,
  CalendarDays,
  Pencil,
  Printer,
  MapPin,
  User,
  Store,
  PackageCheck,
  Zap
} from 'lucide-react';
import { formatNumber } from '../../utils/formatters';

export default function SalesDashboard({ 
  products = [], 
  onOpenNewNote, 
  onOpenQuickSale,
  onOpenNewRestock,
  onOpenEditNote,
  onOpenPrintNote,
  onOpenAddPayment,
  onOpenCustomers,
  onSelectTab,
  refreshTrigger,
  currentUser 
}) {
  const [salesData, setSalesData] = useState({
    notes: [],
    kpis: {
      total_sales: 0,
      total_collected: 0,
      total_receivable: 0,
      pending_notes_count: 0,
      total_notes: 0
    }
  });
  const [loading, setLoading] = useState(true);
  const [notesViewMode, setNotesViewMode] = useState('DEBT'); // 'DEBT' | 'RESTOCK' | 'ALL'
  const [noteSearch, setNoteSearch] = useState('');
  const [localRefresh, setLocalRefresh] = useState(0);
  const notesSectionRef = useRef(null);

  // Fetch all sales notes and commercial KPIs
  useEffect(() => {
    let isMounted = true;
    async function loadSales() {
      setLoading(true);
      try {
        const res = await fetch('/api/sales-notes?limit=250').then(r => r.json());
        if (res.success && isMounted) {
          setSalesData({
            notes: res.data || [],
            kpis: res.kpis || {
              total_sales: 0,
              total_collected: 0,
              total_receivable: 0,
              pending_notes_count: 0,
              total_notes: 0
            }
          });
        }
      } catch (err) {
        console.error('Error cargando datos de ventas:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadSales();
    return () => { isMounted = false; };
  }, [refreshTrigger, localRefresh]);

  // Separate real customer sales from internal store restock orders
  const salesOnlyNotes = useMemo(() => {
    return (salesData.notes || []).filter(
      n => n.note_type !== 'REPOSICION_TIENDA' && n.status !== 'ANULADO'
    );
  }, [salesData.notes]);

  const restockNotes = useMemo(() => {
    return (salesData.notes || []).filter(
      n => n.note_type === 'REPOSICION_TIENDA' && n.status !== 'ANULADO'
    );
  }, [salesData.notes]);

  const activeRestocksCount = useMemo(() => {
    return restockNotes.filter(n => n.status !== 'RECIBIDO' && n.delivery_status !== 'ENTREGADO').length;
  }, [restockNotes]);

  // All customer notes with active debt (excludes internal store restocks)
  const debtNotes = useMemo(() => {
    return salesOnlyNotes.filter(n => Number(n.balance_amount) > 0);
  }, [salesOnlyNotes]);

  // Filtered notes according to active tab ('DEBT' | 'RESTOCK' | 'ALL') and search query
  const displayedNotes = useMemo(() => {
    const baseList =
      notesViewMode === 'DEBT'
        ? debtNotes
        : notesViewMode === 'RESTOCK'
          ? restockNotes
          : salesOnlyNotes;

    const q = noteSearch.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter(n =>
      (n.note_code || '').toLowerCase().includes(q) ||
      (n.customer_name || '').toLowerCase().includes(q) ||
      (n.customer_phone || '').toLowerCase().includes(q) ||
      (n.seller_name || '').toLowerCase().includes(q) ||
      (n.delivery_destination || '').toLowerCase().includes(q) ||
      (n.notes || '').toLowerCase().includes(q)
    );
  }, [notesViewMode, debtNotes, restockNotes, salesOnlyNotes, noteSearch]);

  const handleConfirmRestockArrival = async (note) => {
    const ok = window.confirm(
      `¿Confirmar que el pedido ${note.note_code} (${note.total_boxes || 0} cajas / ${note.total_units || 0} u.) ya llegó físicamente a la Tienda?`
    );
    if (!ok) return;
    try {
      const res = await fetch(`/api/sales-notes/${note.id}/confirm-restock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmed_by: currentUser?.name || 'TIENDA' })
      }).then(r => r.json());
      if (res.success) {
        setLocalRefresh(prev => prev + 1);
      } else {
        alert(res.error || 'No se pudo confirmar la llegada a tienda.');
      }
    } catch (err) {
      alert('Error de conexión: ' + err.message);
    }
  };

  // Helper to fetch full note details and open Edit or Print modal
  const handleInspectNote = async (noteId, mode = 'print') => {
    try {
      const res = await fetch(`/api/sales-notes/${noteId}`).then(r => r.json());
      if (res.success && res.data) {
        if (mode === 'edit' && onOpenEditNote) {
          onOpenEditNote(res.data);
        } else if (onOpenPrintNote) {
          onOpenPrintNote(res.data);
        }
      }
    } catch (err) {
      console.error('Error al cargar detalle de la nota:', err);
    }
  };

  // Top products with available stock for immediate sales
  const availableTopProducts = products
    .filter(p => (Number(p.current_stock) || 0) > 0)
    .slice(0, 6);

  const kpis = salesData.kpis;
  const isSellerOnly = currentUser?.role === 'VENTAS';
  const displaySales = isSellerOnly ? Number(kpis.my_daily_sales || 0) : Number(kpis.total_sales || 0);
  const displayCollected = isSellerOnly ? Number(kpis.my_daily_collected || 0) : Number(kpis.total_collected || 0);
  const displayReceivable = isSellerOnly ? Number(kpis.my_daily_receivable || 0) : Number(kpis.total_receivable || 0);
  const displayNotesCount = isSellerOnly ? Number(kpis.my_daily_notes_count || 0) : Number(kpis.total_notes || 0);
  const displayPendingCount = isSellerOnly ? Number(kpis.my_daily_pending_count || 0) : debtNotes.length;
  const collectionRate = displaySales > 0 
    ? Math.round((displayCollected / displaySales) * 100) 
    : 0;
  const handleQuickSaleClick = onOpenQuickSale || onOpenNewNote;

  const formatBs = (v) => Number(v || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Format today's date in Spanish
  const todayLabel = new Date().toLocaleDateString('es-BO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const scrollToNotesSection = (mode) => {
    setNotesViewMode(mode);
    setTimeout(() => {
      notesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      
      {/* 1. Header con Saludo y Botón Principal Grande de NOTA RÁPIDA */}
      <div className="dash-hero-banner flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-extrabold text-amber-300 uppercase tracking-wider mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Portal Comercial de Tienda & Ventas</span>
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight m-0" style={{ color: '#ffffff' }}>
            Hola, {currentUser?.name ? currentUser.name.split(' ')[0] : 'Vendedor'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 mt-1 capitalize m-0">
            {todayLabel} • Ventas en mostrador, despachos y cuentas de clientes
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onSelectTab && onSelectTab('weekly')}
            className="hidden sm:inline-flex px-4 py-3 rounded-2xl items-center justify-center gap-1.5 text-xs font-extrabold cursor-pointer bg-white/12 hover:bg-white/20 border border-white/25 text-white transition-all"
            title="Ver la planilla de despachos semanal"
          >
            <CalendarDays size={15} />
            <span>Planilla Semanal</span>
          </button>

          <button
            type="button"
            onClick={handleQuickSaleClick}
            className="w-full sm:w-auto px-6 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-[#FF8C00] via-[#f97316] to-[#ea580c] hover:from-[#ff9e1b] hover:to-[#f97316] text-white shadow-xl shadow-orange-500/35 border-2 border-amber-300/60 flex items-center justify-center gap-2.5 text-sm sm:text-base font-black cursor-pointer active:scale-[0.98] transition-all"
            title="Abrir directo Venta Rápida en Tienda (Mostrador)"
          >
            <Zap size={20} fill="#ffffff" className="shrink-0" />
            <span>Nota Rápida (Tienda)</span>
          </button>
        </div>
      </div>

      {/* 2. KPIs Comerciales del Vendedor (Para VENTAS: solo SUS ventas del día; 2x2 en móvil, 4 cols en desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
        
        {/* Mis Ventas del Día / Ventas Totales */}
        <div 
          onClick={() => scrollToNotesSection('ALL')}
          className="dash-kpi-card dash-kpi-orange !p-3 sm:!p-4 flex flex-row items-center gap-2.5 sm:gap-3 cursor-pointer"
        >
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/30 flex items-center justify-center shrink-0">
            <DollarSign size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-xs font-extrabold text-orange-800 dark:text-orange-300 uppercase tracking-tight leading-tight block">
              {isSellerOnly ? 'Mis Ventas Hoy' : 'Ventas Totales'}
            </span>
            <div className="text-sm sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5 font-mono truncate">
              Bs {formatNumber(displaySales)}
            </div>
            <span className="text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-300 font-bold block truncate">
              {displayNotesCount} {isSellerOnly ? 'notas mías hoy' : 'notas emitidas'}
            </span>
          </div>
        </div>

        {/* Cobrado / Recaudado */}
        <div className="dash-kpi-card dash-kpi-emerald !p-3 sm:!p-4 flex flex-row items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/30 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-xs font-extrabold text-emerald-800 dark:text-emerald-300 uppercase tracking-tight leading-tight block">
              {isSellerOnly ? 'Mi Cobrado Hoy' : 'Cobrado Real'}
            </span>
            <div className="text-sm sm:text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5 font-mono truncate">
              Bs {formatNumber(displayCollected)}
            </div>
            <span className="text-[10px] sm:text-[11px] text-emerald-700/90 dark:text-emerald-400 font-bold block truncate">
              {collectionRate}% recaudado
            </span>
          </div>
        </div>

        {/* Por Cobrar / Crédito (Clic lleva directo a Notas con Deuda) */}
        <div 
          onClick={() => scrollToNotesSection('DEBT')}
          className="dash-kpi-card !p-3 sm:!p-4 flex flex-row items-center gap-2.5 sm:gap-3 cursor-pointer bg-gradient-to-br from-rose-50 to-rose-100/90 dark:from-rose-950/40 dark:to-rose-900/25 border border-rose-300 dark:border-rose-500/40 border-l-[5px] border-l-rose-500"
        >
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/30 flex items-center justify-center shrink-0">
            <Clock size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-xs font-extrabold text-rose-700 dark:text-rose-300 uppercase tracking-tight leading-tight block">
              {isSellerOnly ? 'Mi Saldo Hoy' : 'Con Deuda'}
            </span>
            <div className="text-sm sm:text-2xl font-black text-rose-700 dark:text-rose-300 mt-0.5 font-mono truncate">
              Bs {formatNumber(displayReceivable)}
            </div>
            <span className="text-[10px] sm:text-[11px] text-rose-700 dark:text-rose-400 font-bold block truncate">
              {displayPendingCount} por cobrar
            </span>
          </div>
        </div>

        {/* Cartera Activa */}
        <div 
          onClick={onOpenCustomers}
          className="dash-kpi-card dash-kpi-violet !p-3 sm:!p-4 flex flex-row items-center gap-2.5 sm:gap-3 cursor-pointer"
        >
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-indigo-500/30 flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-xs font-extrabold text-violet-800 dark:text-violet-300 uppercase tracking-tight leading-tight block">
              Clientes
            </span>
            <div className="text-sm sm:text-xl font-black text-slate-900 dark:text-white mt-0.5 leading-tight">
              Cartera
            </div>
            <span className="text-[10px] sm:text-[11px] text-violet-700 dark:text-violet-300 font-extrabold inline-flex items-center gap-1">
              <span>Abrir</span>
              <ArrowRight size={11} />
            </span>
          </div>
        </div>

      </div>

      {/* 3. Accesos Rápidos para Tienda / Ventas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={handleQuickSaleClick}
          className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#FF8C00] to-[#ea580c] hover:from-[#ff9d1a] hover:to-[#f97316] text-white font-bold text-left flex items-center justify-between transition-all shadow-lg shadow-orange-500/25 cursor-pointer active:scale-[0.98]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/25 flex items-center justify-center shrink-0">
              <Zap size={22} fill="#ffffff" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black truncate">Nota Rápida (Tienda)</div>
              <div className="text-[11px] text-white/90 truncate">Venta directa en mostrador al instante</div>
            </div>
          </div>
          <ArrowRight size={18} className="shrink-0" />
        </button>

        {onOpenNewRestock && (
          <button
            type="button"
            onClick={onOpenNewRestock}
            className="p-3.5 sm:p-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-left flex items-center justify-between transition-all cursor-pointer shadow-md shadow-indigo-600/20"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Store size={19} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black truncate">Pedir a Almacén (Tienda)</div>
                <div className="text-[11px] text-white/85 truncate">
                  Reposición diaria • {activeRestocksCount} en curso
                </div>
              </div>
            </div>
            <ArrowRight size={17} className="shrink-0" />
          </button>
        )}

        <button
          type="button"
          onClick={() => scrollToNotesSection('DEBT')}
          className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 hover:bg-rose-50/40 dark:hover:bg-slate-800 border-2 border-rose-200 dark:border-rose-500/30 text-left flex items-center justify-between transition-all cursor-pointer shadow-xs"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <DollarSign size={19} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                Cobrar Notas con Deuda ({debtNotes.length})
              </div>
              <div className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold truncate">
                Registrar pago o abono en tienda
              </div>
            </div>
          </div>
          <ArrowRight size={16} className="text-rose-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenCustomers}
          className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-left flex items-center justify-between transition-all cursor-pointer shadow-xs"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <Users size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                Cartera de Clientes & Notas
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Ver notas por cliente, editar y abonar
              </div>
            </div>
          </div>
          <ArrowRight size={16} className="text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('inventory')}
          className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-left flex items-center justify-between transition-all cursor-pointer shadow-xs"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
              <Search size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-slate-900 dark:text-white truncate">Consultar Precios & Stock</div>
              <div className="text-[11px] text-slate-500 truncate">Buscar por código SKU o nombre</div>
            </div>
          </div>
          <ArrowRight size={16} className="text-slate-400 shrink-0" />
        </button>
      </div>

      {/* 4. Cuerpo Principal: Centro de Notas con Deuda + Todas las Notas de Clientes */}
      <div ref={notesSectionRef} className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        
        {/* Columna Izquierda: Gestión de Notas con Deuda y Todas las Notas (8 cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          
          {/* Header & Mode Switcher Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              {notesViewMode === 'RESTOCK' ? (
                <Store size={19} className="text-indigo-600 shrink-0" />
              ) : (
                <FileText size={19} className="text-orange-500 shrink-0" />
              )}
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-sm sm:text-base m-0">
                  {notesViewMode === 'DEBT' 
                    ? `Notas con Deuda Pendiente (${debtNotes.length})` 
                    : notesViewMode === 'RESTOCK'
                      ? `Reposiciones de Almacén → Tienda (${restockNotes.length})`
                      : `Todas las Notas de Clientes (${salesOnlyNotes.length})`}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
                  {notesViewMode === 'RESTOCK'
                    ? 'Pedidos diarios en curso: edita ítems si faltan y confirma recién al llegar a tienda'
                    : 'Registra pagos/abonos en tienda, edita pedidos o revisa el comprobante'}
                </p>
              </div>
            </div>

            {/* Selector Pestañas: Con Deuda | Reposición Tienda | Todas */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-start sm:self-auto w-full sm:w-auto flex-wrap">
              <button
                type="button"
                onClick={() => setNotesViewMode('DEBT')}
                className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  notesViewMode === 'DEBT'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <AlertCircle size={13} />
                <span>Deudas ({debtNotes.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setNotesViewMode('RESTOCK')}
                className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  notesViewMode === 'RESTOCK'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Store size={13} />
                <span>Reposición ({restockNotes.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setNotesViewMode('ALL')}
                className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  notesViewMode === 'ALL'
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText size={13} />
                <span>Todas ({salesOnlyNotes.length})</span>
              </button>
            </div>
          </div>

          {/* Search Input for Notes & Customers */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={noteSearch}
                onChange={e => setNoteSearch(e.target.value)}
                placeholder="Buscar por cliente (ej. ABEL VARGAS), código (IR15AV), teléfono o destino..."
                className="form-input text-xs font-semibold h-10 w-full"
                style={{ paddingLeft: '34px' }}
              />
            </div>
            <button
              type="button"
              onClick={onOpenCustomers}
              className="py-2 px-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 hover:bg-indigo-100"
            >
              <Users size={15} />
              <span>Buscar por Cartera de Clientes</span>
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400 font-bold">
              Cargando notas de clientes...
            </div>
          ) : displayedNotes.length === 0 ? (
            <div className="py-10 text-center text-slate-400 space-y-2 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6">
              <FileText size={30} className="mx-auto opacity-40 text-slate-400" />
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {notesViewMode === 'DEBT' 
                  ? 'No se encontraron notas con deuda pendiente para esta búsqueda.' 
                  : 'No se encontraron notas registradas con ese criterio.'}
              </p>
              {notesViewMode === 'DEBT' && (
                <button
                  type="button"
                  onClick={() => setNotesViewMode('ALL')}
                  className="text-xs font-extrabold text-cyan-600 dark:text-cyan-400 underline cursor-pointer"
                >
                  Ver todas las notas emitidas
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-0.5">
              {displayedNotes.map((note) => {
                const isRestock = note.note_type === 'REPOSICION_TIENDA';
                const isRestockReceived = isRestock && (note.status === 'RECIBIDO' || note.delivery_status === 'ENTREGADO');
                const balance = Number(note.balance_amount ?? 0);
                const paid = Number(note.paid_amount ?? 0);
                const total = Number(note.total_amount ?? 0);
                const isPaid = balance <= 0 || note.status === 'PAGADO';

                if (isRestock) {
                  return (
                    <div
                      key={note.id}
                      className={`p-3 sm:p-4 rounded-2xl border-2 transition-all flex flex-col gap-2.5 ${
                        isRestockReceived
                          ? 'bg-emerald-50/40 dark:bg-slate-800/60 border-emerald-300/70 dark:border-emerald-500/35'
                          : 'bg-indigo-50/50 dark:bg-slate-800/90 border-indigo-300/80 dark:border-indigo-500/45'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-indigo-600 text-white">
                              {note.note_code}
                            </span>
                            <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                              {note.customer_name || 'REPOSICIÓN TIENDA'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 flex-wrap text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                            <span>Fecha: <strong className="text-slate-700 dark:text-slate-200">{note.date}</strong></span>
                            <span>• <strong className="text-indigo-700 dark:text-indigo-300">{note.total_boxes || 0} cajas ({note.total_units || 0} u.)</strong></span>
                            <span className="inline-flex items-center gap-1"><User size={11} /> {note.seller_name || 'Tienda'}</span>
                            {note.notes && <span className="italic truncate max-w-[240px]">• {note.notes}</span>}
                          </div>
                        </div>

                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${
                          isRestockReceived
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                            : 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/40'
                        }`}>
                          {isRestockReceived ? 'RECIBIDO EN TIENDA' : 'EN CURSO (EDITABLE)'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {isRestockReceived
                            ? `Confirmado en tienda${note.restock_confirmed_by ? ` por ${note.restock_confirmed_by}` : ''}`
                            : 'Puedes editar para quitar productos agotados o agregar cajas'}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          {!isRestockReceived && (
                            <button
                              type="button"
                              onClick={() => handleConfirmRestockArrival(note)}
                              className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
                              title="Confirmar llegada física a la tienda"
                            >
                              <PackageCheck size={14} />
                              <span>Confirmar Llegada</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleInspectNote(note.id, 'edit')}
                            className="py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 border border-indigo-200 dark:border-indigo-500/35 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                            title="Editar ítems del pedido de reposición"
                          >
                            <Pencil size={13} />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInspectNote(note.id, 'print')}
                            className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                            title="Ver guía o enviar por WhatsApp"
                          >
                            <Printer size={13} />
                            <span>Ver Guía</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={note.id}
                    className={`p-3 sm:p-4 rounded-2xl border transition-all flex flex-col gap-2.5 ${
                      !isPaid
                        ? 'bg-amber-50/40 dark:bg-slate-800/80 border-amber-300/80 dark:border-amber-500/40'
                        : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    {/* Top Row: Code + Customer Name + Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/30">
                            {note.note_code || `NV-${note.id}`}
                          </span>
                          <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                            {note.customer_name}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          <span>Fecha: <strong className="text-slate-700 dark:text-slate-200">{note.date}</strong></span>
                          {note.due_date && note.due_date !== note.date && !isPaid && (
                            <span className="text-rose-600 dark:text-rose-400 font-bold">
                              • Vence: {note.due_date}
                            </span>
                          )}
                          {note.customer_phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone size={11} /> {note.customer_phone}
                            </span>
                          )}
                          {note.delivery_destination && (
                            <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                              <MapPin size={11} /> {note.delivery_destination}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <User size={11} /> {note.seller_name || 'General'}
                          </span>
                        </div>
                      </div>

                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${
                        isPaid 
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                          : 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40'
                      }`}>
                        {isPaid ? 'PAGADO' : 'DEUDA PENDIENTE'}
                      </span>
                    </div>

                    {/* Middle Row: Financial Breakdown (Total | A Cuenta | Saldo) + Direct Action Buttons */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
                      <div className="grid grid-cols-3 gap-2 bg-white dark:bg-slate-900/90 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/70">
                        <div>
                          <span className="text-[9px] font-bold uppercase text-slate-400 block">Total Nota</span>
                          <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white font-mono">
                            Bs {formatBs(total)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] font-bold uppercase text-slate-400 block">A Cuenta</span>
                          <span className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">
                            Bs {formatBs(paid)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] font-bold uppercase text-slate-400 block">Saldo Deuda</span>
                          <span className={`text-xs sm:text-sm font-black font-mono ${
                            !isPaid ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'
                          }`}>
                            Bs {formatBs(balance)}
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons: Cobrar / A Cuenta, Editar Nota, Ver Nota */}
                      <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap justify-end">
                        {!isPaid && onOpenAddPayment && (
                          <button
                            type="button"
                            onClick={() => onOpenAddPayment(note)}
                            className="flex-1 sm:flex-none py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
                            title="Registrar pago o abono a cuenta en tienda"
                          >
                            <DollarSign size={14} />
                            <span>Cobrar / A Cuenta</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleInspectNote(note.id, 'edit')}
                          className="py-2 px-3 rounded-xl bg-cyan-50 hover:bg-cyan-100 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 border border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                          title="Editar productos, precios o abonos de esta nota"
                        >
                          <Pencil size={13} />
                          <span>Editar</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleInspectNote(note.id, 'print')}
                          className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                          title="Ver comprobante o enviar por WhatsApp"
                        >
                          <Printer size={13} />
                          <span>Ver Nota</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Columna Derecha: Productos con Stock para Vender (4 cols) */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package size={18} className="text-indigo-500" />
              <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base m-0">
                Stock Listo para Venta
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('inventory')}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Ver catálogo</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="space-y-2.5">
            {availableTopProducts.map((p) => {
              const mayorPrice = p.wholesale_price || p.sale_price;
              return (
                <div 
                  key={p.id}
                  onClick={() => onSelectTab('inventory')}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 hover:border-indigo-400 transition-all cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">
                      {p.sku}
                    </span>
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {p.name}
                    </p>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {formatNumber(p.current_stock)} u disp.
                      </span>
                      {p.boxes_count > 0 && (
                        <span>({p.boxes_count} cjs)</span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-black text-slate-900 dark:text-white font-mono">
                      Bs {Number(mayorPrice || 0).toFixed(2)}
                    </div>
                    <span className="text-[9px] text-slate-400 font-semibold uppercase">
                      P. Mayor
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenNewNote}
            className="w-full py-2.5 rounded-xl border border-dashed border-orange-300 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-orange-100 transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>Crear pedido con estos productos</span>
          </button>
        </div>

      </div>

    </div>
  );
}
