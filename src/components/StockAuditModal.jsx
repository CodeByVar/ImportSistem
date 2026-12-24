import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ClipboardCheck,
  Plus,
  Search,
  Check,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  ArrowLeft,
  Send,
  ShieldCheck,
  Trash2,
  RefreshCw,
  Package,
  Layers,
  TrendingUp,
  History
} from 'lucide-react';
import { smartSearchProducts } from '../utils/productSearch';
import { getBrandBadgeStyle } from '../utils/restockSort';

function isDozenUnit(u) {
  return /^DOC/i.test(String(u || '').trim());
}

function fmtNum(val) {
  const n = Number(val || 0);
  return Number.isInteger(n)
    ? n.toLocaleString('es-BO')
    : n.toLocaleString('es-BO', { maximumFractionDigits: 2 });
}

function formatBoxesEquiv(qty, upb) {
  const q = Number(qty || 0);
  const u = Math.max(1, Number(upb || 1));
  if (u <= 1 || q <= 0) return '';
  const boxes = Math.round((q / u) * 100) / 100;
  return `${fmtNum(boxes)} cj de ${fmtNum(u)}`;
}

function getAuditStatusBadge(status) {
  switch (status) {
    case 'PENDIENTE_APROBACION':
      return {
        label: 'Pendiente Aprobación',
        cls: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/40'
      };
    case 'RECONTAR':
      return {
        label: 'Recontar en Almacén',
        cls: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40'
      };
    case 'APROBADO':
      return {
        label: 'Aprobado y Aplicado',
        cls: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
      };
    default:
      return {
        label: 'En Conteo',
        cls: 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/40'
      };
  }
}

export default function StockAuditModal({
  isOpen,
  onClose,
  products = [],
  userRole = 'ALMACEN',
  onStockAdjusted
}) {
  const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(userRole);

  // Views: 'list' | 'create' | 'detail'
  const [view, setView] = useState('list');
  const [listFilter, setListFilter] = useState('ACTIVE'); // 'ACTIVE' | 'HISTORY'
  const [audits, setAudits] = useState([]);
  const [loadingList, setLoadingList] = useState(false);

  // Create form state
  const [scopeType, setScopeType] = useState('MARCA'); // 'MARCA' | 'TOP_MOVIMIENTO' | 'MANUAL' | 'CON_STOCK'
  const [scopeBrand, setScopeBrand] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(true);
  const [limitCount, setLimitCount] = useState(35);
  const [customTitle, setCustomTitle] = useState('');
  const [createNotes, setCreateNotes] = useState('');
  const [manualSearch, setManualSearch] = useState('');
  const [manualSelectedIds, setManualSelectedIds] = useState([]);
  const [isCreating, setIsCreating] = useState(false);

  // Active audit detail state
  const [activeAudit, setActiveAudit] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailSearch, setDetailSearch] = useState('');
  const [detailFilter, setDetailFilter] = useState('ALL'); // 'ALL' | 'PENDIENTE' | 'CUADRA' | 'DIFERENCIA' | 'RECONTAR'
  const [draftCounts, setDraftCounts] = useState({}); // { [itemId]: { boxes, loose, obs } }
  const [savingItemId, setSavingItemId] = useState(null);
  const [checkedItemIds, setCheckedItemIds] = useState(new Set());
  const [adminNotesInput, setAdminNotesInput] = useState('');
  const [actionBusy, setActionBusy] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Brands list from current catalog
  const brandOptions = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      const b = String(p.brand || 'UYUSTOOLS').trim().toUpperCase();
      if (!b) continue;
      if (!map.has(b)) map.set(b, { brand: b, total: 0, inStock: 0 });
      const entry = map.get(b);
      entry.total += 1;
      if (Number(p.current_stock || 0) > 0) entry.inStock += 1;
    }
    return Array.from(map.values()).sort((a, b) => b.inStock - a.inStock || a.brand.localeCompare(b.brand));
  }, [products]);

  const fetchAudits = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/stock-audits').then(r => r.json());
      if (res.success && Array.isArray(res.data)) {
        setAudits(res.data);
      } else {
        setErrorMsg(res.error || 'No se pudieron cargar las revisiones.');
      }
    } catch (err) {
      setErrorMsg('Error de conexión: ' + err.message);
    } finally {
      setLoadingList(false);
    }
  };

  const openAuditDetail = async (auditId) => {
    setLoadingDetail(true);
    setErrorMsg('');
    setFeedbackMsg('');
    setDetailSearch('');
    setDetailFilter('ALL');
    try {
      const res = await fetch(`/api/stock-audits/${auditId}`).then(r => r.json());
      if (!res.success || !res.data) {
        throw new Error(res.error || 'No se pudo cargar el detalle de la revisión.');
      }
      const data = res.data;
      setActiveAudit(data);
      setAdminNotesInput(data.admin_notes || '');

      const nextDrafts = {};
      const nextChecked = new Set();
      for (const it of data.items || []) {
        nextDrafts[it.id] = {
          boxes: it.counted_boxes !== null && it.counted_boxes !== undefined ? String(it.counted_boxes) : '',
          loose: it.counted_loose !== null && it.counted_loose !== undefined ? String(it.counted_loose) : '',
          obs: it.observation || ''
        };
        if (it.item_status === 'DIFERENCIA' || it.item_status === 'RECONTAR') {
          nextChecked.add(it.id);
        }
      }
      setDraftCounts(nextDrafts);
      setCheckedItemIds(nextChecked);
      if (data.status === 'RECONTAR') {
        setDetailFilter('RECONTAR');
      }
      setView('detail');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    setView('list');
    setErrorMsg('');
    setFeedbackMsg('');
    fetchAudits();
    if (!scopeBrand && brandOptions.length > 0) {
      setScopeBrand(brandOptions[0].brand);
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  useEffect(() => {
    if (!scopeBrand && brandOptions.length > 0) {
      setScopeBrand(brandOptions[0].brand);
    }
  }, [brandOptions, scopeBrand]);

  const manualMatches = useMemo(() => {
    const q = manualSearch.trim();
    const list = q ? smartSearchProducts(products, q) : products.filter(p => Number(p.current_stock || 0) > 0);
    return list.slice(0, 40);
  }, [products, manualSearch]);

  const handleCreateAudit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');

    if (scopeType === 'MARCA' && !scopeBrand) {
      setErrorMsg('Selecciona una marca para revisar.');
      return;
    }
    if (scopeType === 'MANUAL' && manualSelectedIds.length === 0) {
      setErrorMsg('Marca al menos un producto para incluir en la revisión.');
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch('/api/stock-audits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: customTitle.trim(),
          scope_type: scopeType,
          scope_value: scopeType === 'MARCA' ? scopeBrand : '',
          product_ids: scopeType === 'MANUAL' ? manualSelectedIds : [],
          only_in_stock: onlyInStock,
          limit_count: limitCount,
          notes: createNotes.trim()
        })
      }).then(r => r.json());

      if (!res.success || !res.data) {
        throw new Error(res.error || 'No se pudo crear la revisión.');
      }

      setCustomTitle('');
      setCreateNotes('');
      setManualSelectedIds([]);
      setManualSearch('');
      await fetchAudits();
      await openAuditDetail(res.data.id);
      setFeedbackMsg(`Revisión ${res.data.audit_code} creada con ${res.data.total_items} producto(s). Ya pueden comenzar a contar.`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleSaveItemCount = async (item, options = {}) => {
    if (!activeAudit) return;
    setSavingItemId(item.id);
    setErrorMsg('');
    const d = draftCounts[item.id] || { boxes: '', loose: '', obs: '' };

    try {
      const payload = options.mark_match
        ? { mark_match: true, observation: d.obs }
        : options.clear_count
          ? { clear_count: true, observation: '' }
          : {
              counted_boxes: parseFloat(d.boxes || 0) || 0,
              counted_loose: parseFloat(d.loose || 0) || 0,
              observation: d.obs
            };

      const res = await fetch(`/api/stock-audits/${activeAudit.id}/items/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(r => r.json());

      if (!res.success || !res.data) {
        throw new Error(res.error || 'No se pudo guardar el conteo.');
      }

      const updated = res.data;
      setActiveAudit(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          items: (prev.items || []).map(row => (
            row.id === item.id
              ? { ...row, ...updated }
              : row
          ))
        };
      });
      setDraftCounts(prev => ({
        ...prev,
        [item.id]: {
          boxes: updated.counted_boxes !== null && updated.counted_boxes !== undefined ? String(updated.counted_boxes) : '',
          loose: updated.counted_loose !== null && updated.counted_loose !== undefined ? String(updated.counted_loose) : '',
          obs: updated.observation || ''
        }
      }));
      if (updated.item_status === 'DIFERENCIA') {
        setCheckedItemIds(prev => {
          const next = new Set(prev);
          next.add(item.id);
          return next;
        });
      } else if (updated.item_status === 'CUADRA') {
        setCheckedItemIds(prev => {
          const next = new Set(prev);
          next.delete(item.id);
          return next;
        });
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingItemId(null);
    }
  };

  const handleSubmitForApproval = async () => {
    if (!activeAudit) return;
    setActionBusy('submit');
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const res = await fetch(`/api/stock-audits/${activeAudit.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: activeAudit.notes || '' })
      }).then(r => r.json());

      if (!res.success) throw new Error(res.error || 'No se pudo enviar la revisión.');
      setFeedbackMsg(res.message || 'Revisión enviada a Administración para aprobación.');
      await fetchAudits();
      await openAuditDetail(activeAudit.id);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setActionBusy('');
    }
  };

  const handleSendToRecount = async () => {
    if (!activeAudit) return;
    const ids = Array.from(checkedItemIds);
    if (ids.length === 0) {
      setErrorMsg('Marca con la casilla al menos un producto con diferencia para mandar a recontar.');
      return;
    }
    setActionBusy('recount');
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const res = await fetch(`/api/stock-audits/${activeAudit.id}/recount`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_ids: ids,
          admin_notes: adminNotesInput.trim() || 'Por favor volver a contar los productos marcados.'
        })
      }).then(r => r.json());

      if (!res.success) throw new Error(res.error || 'No se pudo mandar a recontar.');
      setFeedbackMsg(res.message);
      await fetchAudits();
      await openAuditDetail(activeAudit.id);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setActionBusy('');
    }
  };

  const handleApproveAudit = async () => {
    if (!activeAudit) return;
    const allItems = activeAudit.items || [];
    const diffSelected = allItems.filter(it => it.counted_total !== null && it.item_status !== 'CUADRA' && checkedItemIds.has(it.id));
    const matchItems = allItems.filter(it => it.item_status === 'CUADRA');
    const approveIds = [
      ...matchItems.map(it => it.id),
      ...diffSelected.map(it => it.id)
    ];

    const confirmText = diffSelected.length > 0
      ? `¿Confirmas aprobar ${activeAudit.audit_code}?\n\n• Se aplicarán ${diffSelected.length} ajuste(s) al stock real del inventario.\n• Cada ajuste quedará registrado en el Kardex (Movimientos) como AJUSTE de Auditoría.`
      : `¿Confirmas cerrar y aprobar ${activeAudit.audit_code}?\n\n• Todos los productos seleccionados cuadran (no se modificarán stocks).`;

    if (!window.confirm(confirmText)) return;

    setActionBusy('approve');
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const res = await fetch(`/api/stock-audits/${activeAudit.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approve_item_ids: approveIds,
          admin_notes: adminNotesInput.trim()
        })
      }).then(r => r.json());

      if (!res.success) throw new Error(res.error || 'No se pudo aprobar la revisión.');
      setFeedbackMsg(res.message);
      onStockAdjusted && onStockAdjusted();
      await fetchAudits();
      await openAuditDetail(activeAudit.id);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setActionBusy('');
    }
  };

  const handleDeleteAudit = async (audit, e) => {
    e?.stopPropagation();
    if (!window.confirm(`¿Eliminar la revisión borrador ${audit.audit_code} (${audit.title})?`)) return;
    try {
      const res = await fetch(`/api/stock-audits/${audit.id}`, { method: 'DELETE' }).then(r => r.json());
      if (!res.success) throw new Error(res.error || 'No se pudo eliminar.');
      await fetchAudits();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const filteredAudits = useMemo(() => {
    if (listFilter === 'HISTORY') {
      return audits.filter(a => a.status === 'APROBADO' || a.status === 'CANCELADO');
    }
    return audits.filter(a => a.status !== 'APROBADO' && a.status !== 'CANCELADO');
  }, [audits, listFilter]);

  const detailMetrics = useMemo(() => {
    const list = activeAudit?.items || [];
    let counted = 0;
    let match = 0;
    let diff = 0;
    let recount = 0;
    let pending = 0;
    for (const it of list) {
      if (it.counted_total !== null && it.counted_total !== undefined) counted += 1;
      if (it.item_status === 'CUADRA') match += 1;
      else if (it.item_status === 'DIFERENCIA') diff += 1;
      else if (it.item_status === 'RECONTAR') recount += 1;
      else if (it.item_status === 'PENDIENTE') pending += 1;
    }
    return { total: list.length, counted, match, diff, recount, pending };
  }, [activeAudit]);

  const visibleDetailItems = useMemo(() => {
    const list = activeAudit?.items || [];
    const term = detailSearch.trim().toLowerCase();
    return list.filter(it => {
      if (detailFilter === 'PENDIENTE' && it.item_status !== 'PENDIENTE') return false;
      if (detailFilter === 'CUADRA' && it.item_status !== 'CUADRA') return false;
      if (detailFilter === 'DIFERENCIA' && it.item_status !== 'DIFERENCIA' && !(it.item_status === 'APROBADO' && Math.abs(Number(it.applied_diff || 0)) > 0.001)) return false;
      if (detailFilter === 'RECONTAR' && it.item_status !== 'RECONTAR') return false;
      if (term) {
        const hay = `${it.sku || ''} ${it.product_name || ''} ${it.brand || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [activeAudit, detailSearch, detailFilter]);

  if (!isOpen) return null;

  const isAuditClosed = activeAudit?.status === 'APROBADO' || activeAudit?.status === 'CANCELADO';

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10025,
        background: 'rgba(5, 10, 24, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8px'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[980px] h-[94dvh] sm:h-[90dvh] flex flex-col rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
        {/* Header Navy + Rivero Orange */}
        <div
          className="px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 shrink-0"
          style={{
            background: 'linear-gradient(135deg, #0B2241 0%, #153663 100%)',
            borderBottom: '2px solid #FF8C00'
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {view !== 'list' && (
              <button
                type="button"
                onClick={() => {
                  setView('list');
                  setErrorMsg('');
                  setFeedbackMsg('');
                  fetchAudits();
                }}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0 transition-colors"
                title="Volver a la lista de revisiones"
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF8C00] to-[#f59e0b] text-[#0B2241] flex items-center justify-center shadow-md shrink-0">
              <ClipboardCheck size={20} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white m-0 truncate" style={{ color: '#ffffff' }}>
                {view === 'create'
                  ? 'Nueva Revisión Física de Stock'
                  : view === 'detail' && activeAudit
                    ? `${activeAudit.audit_code} — ${activeAudit.title}`
                    : 'Revisión & Control Físico de Stock (Almacén)'}
              </h3>
              <p className="text-[11px] text-slate-200 m-0 truncate">
                {view === 'detail' && activeAudit
                  ? `Creada por ${activeAudit.created_by} • Compara físico vs sistema en vivo (solo Admin aplica ajustes)`
                  : 'Conteo físico guiado contra stock del sistema con aprobación de Administración y registro en Kardex'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {view === 'list' && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setFeedbackMsg('');
                  setView('create');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#FF8C00] hover:bg-[#ff9d1a] text-[#0D0D0D] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus size={15} strokeWidth={2.8} />
                <span>Nueva Revisión</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
              title="Cerrar"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Global Feedback / Error Banners */}
        {feedbackMsg && (
          <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-300 dark:border-emerald-500/45 text-emerald-900 dark:text-emerald-200 text-xs font-extrabold flex items-center justify-between gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
              <span>{feedbackMsg}</span>
            </span>
            <button type="button" onClick={() => setFeedbackMsg('')} className="p-0.5 cursor-pointer">
              <X size={14} />
            </button>
          </div>
        )}
        {errorMsg && (
          <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-300 dark:border-rose-500/45 text-rose-700 dark:text-rose-200 text-xs font-extrabold flex items-center justify-between gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMsg}</span>
            </span>
            <button type="button" onClick={() => setErrorMsg('')} className="p-0.5 cursor-pointer">
              <X size={14} />
            </button>
          </div>
        )}

        {/* ==================== VIEW 1: LISTA E HISTORIAL ==================== */}
        {view === 'list' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setListFilter('ACTIVE')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                    listFilter === 'ACTIVE'
                      ? 'bg-[#0B2241] text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  En Curso / Pendientes ({audits.filter(a => a.status !== 'APROBADO' && a.status !== 'CANCELADO').length})
                </button>
                <button
                  type="button"
                  onClick={() => setListFilter('HISTORY')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    listFilter === 'HISTORY'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <History size={13} />
                  <span>Historial Aprobado ({audits.filter(a => a.status === 'APROBADO').length})</span>
                </button>
              </div>
              <button
                type="button"
                onClick={fetchAudits}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:border-[#FF8C00]"
              >
                <RefreshCw size={13} className={loadingList ? 'animate-spin' : ''} />
                <span>Actualizar</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-2.5 bg-slate-100/60 dark:bg-slate-950/30">
              {loadingList ? (
                <div className="py-12 text-center text-sm font-bold text-slate-500">Cargando revisiones de stock...</div>
              ) : filteredAudits.length === 0 ? (
                <div className="py-12 px-4 text-center bg-white dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 space-y-3">
                  <ClipboardCheck size={36} className="mx-auto text-slate-400" />
                  <div className="text-sm sm:text-base font-black text-slate-800 dark:text-white">
                    {listFilter === 'ACTIVE'
                      ? 'No hay revisiones de stock activas en este momento'
                      : 'Aún no hay revisiones aprobadas en el historial'}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Crea una revisión por marca, por los productos más vendidos o seleccionando códigos puntuales para que los encargados de Almacén cuenten y verifiquen contra el stock del sistema.
                  </p>
                  {listFilter === 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() => setView('create')}
                      className="px-4 py-2.5 rounded-xl bg-[#FF8C00] hover:bg-[#ff9d1a] text-[#0D0D0D] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <Plus size={15} strokeWidth={2.8} />
                      <span>Iniciar Nueva Revisión de Stock</span>
                    </button>
                  )}
                </div>
              ) : (
                filteredAudits.map((a) => {
                  const badge = getAuditStatusBadge(a.status);
                  const total = Number(a.total_items || 0);
                  const counted = Number(a.counted_items || 0);
                  const pct = total > 0 ? Math.round((counted / total) * 100) : 0;

                  return (
                    <div
                      key={a.id}
                      onClick={() => openAuditDetail(a.id)}
                      className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200/90 dark:border-slate-800 hover:border-[#FF8C00] p-3.5 sm:p-4 cursor-pointer transition-all shadow-xs space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-black text-xs px-2 py-0.5 rounded-lg bg-[#0B2241] text-white">
                              {a.audit_code}
                            </span>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${badge.cls}`}>
                              {badge.label}
                            </span>
                            {a.scope_value && (
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded border ${getBrandBadgeStyle(a.scope_value)}`}>
                                {a.scope_value}
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-black text-slate-900 dark:text-white mt-1 truncate">
                            {a.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
                            <span>Creada por <strong>{a.created_by}</strong></span>
                            <span>• {String(a.created_at || '').slice(0, 16)}</span>
                            {a.submitted_by && <span>• Contada/Enviada: <strong>{a.submitted_by}</strong></span>}
                            {a.approved_by && <span className="text-emerald-700 dark:text-emerald-400">• Aprobada por: <strong>{a.approved_by}</strong></span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isAdmin && a.status !== 'APROBADO' && (
                            <button
                              type="button"
                              onClick={(e) => handleDeleteAudit(a, e)}
                              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 cursor-pointer"
                              title="Eliminar revisión"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                          <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white text-xs font-extrabold">
                            {a.status === 'APROBADO' ? 'Ver reporte' : (isAdmin && a.status === 'PENDIENTE_APROBACION' ? 'Revisar y Aprobar' : 'Abrir Conteo')}
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar & Counters */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold flex-wrap gap-2">
                          <span className="text-slate-600 dark:text-slate-300">
                            Avance: <strong>{counted} / {total}</strong> productos ({pct}%)
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                              Cuadran: {a.match_items || 0}
                            </span>
                            {Number(a.diff_items || 0) > 0 && (
                              <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-[10px] font-black">
                                Diferencias: {a.diff_items}
                              </span>
                            )}
                            {Number(a.recount_items || 0) > 0 && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-black">
                                Recontar: {a.recount_items}
                              </span>
                            )}
                            {a.status === 'APROBADO' && (
                              <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[10px] font-black">
                                Ajustados en Kardex: {a.adjusted_items || 0}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              a.status === 'APROBADO'
                                ? 'bg-emerald-500'
                                : Number(a.diff_items || 0) > 0
                                  ? 'bg-[#FF8C00]'
                                  : 'bg-sky-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ==================== VIEW 2: CREAR NUEVA REVISIÓN ==================== */}
        {view === 'create' && (
          <form onSubmit={handleCreateAudit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Info Banner */}
              <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-500/40 text-xs text-sky-950 dark:text-sky-200 font-semibold flex items-start gap-2.5">
                <ShieldCheck size={18} className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <strong>Cómo funciona:</strong> Almacén verá la cantidad exacta del sistema para comparar y cuadrar en el estante, pero <strong>ningún stock real cambia</strong> hasta que Administración revise las diferencias y pulse <strong>Aprobar</strong>.
                </div>
              </div>

              {/* Scope Selector */}
              <div>
                <label className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-2">
                  1. ¿Qué grupo de productos deseas revisar hoy?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setScopeType('MARCA')}
                    className={`p-3 rounded-2xl border-2 text-left cursor-pointer transition-all ${
                      scopeType === 'MARCA'
                        ? 'bg-orange-50 dark:bg-orange-950/30 border-[#FF8C00] shadow-xs'
                        : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-black text-xs text-slate-900 dark:text-white">
                      <Layers size={16} className="text-[#FF8C00]" />
                      <span>Por Marca</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 mb-0">
                      Ej. revisar solo UYUSTOOLS, TOTAL o AQUASTRONG ordenados A-Z.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScopeType('TOP_MOVIMIENTO')}
                    className={`p-3 rounded-2xl border-2 text-left cursor-pointer transition-all ${
                      scopeType === 'TOP_MOVIMIENTO'
                        ? 'bg-orange-50 dark:bg-orange-950/30 border-[#FF8C00] shadow-xs'
                        : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-black text-xs text-slate-900 dark:text-white">
                      <TrendingUp size={16} className="text-emerald-600" />
                      <span>Más Movidos (Rápido)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 mb-0">
                      Los 20 a 60 productos con más salidas recientes (los que más varían).
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScopeType('MANUAL')}
                    className={`p-3 rounded-2xl border-2 text-left cursor-pointer transition-all ${
                      scopeType === 'MANUAL'
                        ? 'bg-orange-50 dark:bg-orange-950/30 border-[#FF8C00] shadow-xs'
                        : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-black text-xs text-slate-900 dark:text-white">
                      <Package size={16} className="text-indigo-600" />
                      <span>Selección Manual</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 mb-0">
                      Busca y marca códigos específicos (ej. brochas, llaves, un estante).
                    </p>
                  </button>
                </div>
              </div>

              {/* Scope-specific configuration */}
              {scopeType === 'MARCA' && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div>
                    <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200 block mb-1.5">
                      Elige la Marca:
                    </label>
                    <select
                      value={scopeBrand}
                      onChange={e => setScopeBrand(e.target.value)}
                      className="form-select w-full h-10 text-xs font-extrabold rounded-xl"
                    >
                      {brandOptions.map(b => (
                        <option key={b.brand} value={b.brand}>
                          {b.brand} — {b.inStock} con stock ({b.total} total)
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyInStock}
                      onChange={e => setOnlyInStock(e.target.checked)}
                      className="w-4 h-4 accent-[#FF8C00]"
                    />
                    <span>Incluir solo productos con stock mayor a 0 (recomendado para conteo rápido)</span>
                  </label>
                </div>
              )}

              {scopeType === 'TOP_MOVIMIENTO' && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 flex-wrap">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Cantidad de productos de mayor rotación a revisar hoy:
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[20, 35, 50, 80].map(n => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setLimitCount(n)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                          limitCount === n
                            ? 'bg-[#FF8C00] text-[#0D0D0D]'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        Top {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {scopeType === 'MANUAL' && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      Marca los productos a revisar ({manualSelectedIds.length} seleccionados):
                    </span>
                    {manualSelectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setManualSelectedIds([])}
                        className="text-[11px] font-extrabold text-rose-600 cursor-pointer"
                      >
                        Limpiar selección
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={manualSearch}
                      onChange={e => setManualSearch(e.target.value)}
                      placeholder="Buscar por código (ej. DEM, BRO) o nombre..."
                      className="form-input w-full h-10 text-xs font-bold rounded-xl"
                      style={{ paddingLeft: '36px' }}
                    />
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                    {manualMatches.map(p => {
                      const picked = manualSelectedIds.includes(p.id);
                      const uTag = isDozenUnit(p.unit) ? 'DOC' : 'u.';
                      return (
                        <div
                          key={p.id}
                          onClick={() => {
                            setManualSelectedIds(prev => (
                              prev.includes(p.id) ? prev.filter(id => id !== p.id) : [...prev, p.id]
                            ));
                          }}
                          className={`p-2 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-colors ${
                            picked
                              ? 'bg-orange-50 dark:bg-orange-950/35 border-[#FF8C00]'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border-2 ${
                            picked ? 'bg-[#FF8C00] border-[#FF8C00] text-white' : 'border-slate-300 dark:border-slate-600'
                          }`}>
                            {picked && <Check size={13} strokeWidth={3} />}
                          </div>
                          <span className="font-mono font-black text-[11px] px-1.5 py-0.5 rounded bg-cyan-50 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 shrink-0">
                            {p.sku}
                          </span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate flex-1">
                            {p.name}
                          </span>
                          <span className="text-[11px] font-mono font-extrabold text-emerald-700 dark:text-emerald-400 shrink-0">
                            Sist: {fmtNum(p.current_stock)} {uTag}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Optional Title & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200 block mb-1">
                    Título (opcional):
                  </label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={e => setCustomTitle(e.target.value)}
                    placeholder="Ej. Revisión Pasillo Brochas / Estante A"
                    className="form-input w-full h-10 text-xs font-bold rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200 block mb-1">
                    Instrucciones para Almacén (opcional):
                  </label>
                  <input
                    type="text"
                    value={createNotes}
                    onChange={e => setCreateNotes(e.target.value)}
                    placeholder="Ej. Verificar cajas abiertas en estante superior"
                    className="form-input w-full h-10 text-xs font-bold rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setView('list')}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF8C00] to-[#ea580c] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-50"
              >
                <Plus size={15} strokeWidth={2.8} />
                <span>{isCreating ? 'Creando Revisión...' : 'Crear y Empezar Conteo'}</span>
              </button>
            </div>
          </form>
        )}

        {/* ==================== VIEW 3: HOJA DE CONTEO Y APROBACIÓN ==================== */}
        {view === 'detail' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {loadingDetail || !activeAudit ? (
              <div className="flex-1 flex items-center justify-center text-sm font-bold text-slate-500">
                Cargando hoja de conteo...
              </div>
            ) : (
              <>
                {/* Top Summary & Filter Strip */}
                <div className="px-3.5 py-2.5 sm:px-5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
                  {activeAudit.admin_notes && (
                    <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/45 text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-2">
                      <AlertCircle size={14} className="text-amber-600 shrink-0" />
                      <span><strong>Nota de Administración:</strong> {activeAudit.admin_notes}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    {/* Filter Chips */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[
                        { key: 'ALL', label: `Todos (${detailMetrics.total})`, activeCls: 'bg-[#0B2241] text-white' },
                        { key: 'PENDIENTE', label: `Sin contar (${detailMetrics.pending})`, activeCls: 'bg-slate-700 text-white' },
                        { key: 'CUADRA', label: `Cuadran (${detailMetrics.match})`, activeCls: 'bg-emerald-600 text-white' },
                        { key: 'DIFERENCIA', label: `Diferencias (${detailMetrics.diff})`, activeCls: 'bg-rose-600 text-white' },
                        ...(detailMetrics.recount > 0 ? [{ key: 'RECONTAR', label: `Recontar (${detailMetrics.recount})`, activeCls: 'bg-amber-600 text-white' }] : [])
                      ].map(tab => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setDetailFilter(tab.key)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                            detailFilter === tab.key
                              ? tab.activeCls
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* Search inside audit */}
                    <div className="relative flex-1 min-w-[180px] max-w-[260px]">
                      <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={detailSearch}
                        onChange={e => setDetailSearch(e.target.value)}
                        placeholder="Filtrar código o nombre..."
                        className="form-input w-full h-8 text-xs font-bold rounded-lg"
                        style={{ paddingLeft: '30px' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Items Scroll List */}
                <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5 bg-slate-100/70 dark:bg-slate-950/30">
                  {visibleDetailItems.length === 0 ? (
                    <div className="py-10 text-center text-xs font-bold text-slate-500">
                      No hay productos en este filtro.
                    </div>
                  ) : (
                    visibleDetailItems.map((it, idx) => {
                      const d = draftCounts[it.id] || { boxes: '', loose: '', obs: '' };
                      const uTag = isDozenUnit(it.unit) ? 'DOC' : 'u.';
                      const upb = Math.max(1, Number(it.units_per_box || 1));
                      const sysStock = Number(it.live_stock ?? it.system_stock ?? 0);
                      const hasDraftInput = d.boxes !== '' || d.loose !== '';
                      const previewTotal = hasDraftInput
                        ? Math.round(((parseFloat(d.boxes || 0) || 0) * upb + (parseFloat(d.loose || 0) || 0)) * 10000) / 10000
                        : it.counted_total;
                      const diffVal = previewTotal !== null && previewTotal !== undefined
                        ? Math.round((Number(previewTotal) - sysStock) * 10000) / 10000
                        : null;
                      const isMatch = diffVal !== null && Math.abs(diffVal) < 0.001;
                      const isShortage = diffVal !== null && diffVal < -0.001;
                      const isOverage = diffVal !== null && diffVal > 0.001;
                      const isSavingThis = savingItemId === it.id;
                      const isChecked = checkedItemIds.has(it.id);

                      return (
                        <div
                          key={it.id}
                          className={`rounded-2xl border-2 p-3 bg-white dark:bg-slate-900 shadow-2xs space-y-2.5 transition-colors ${
                            it.item_status === 'RECONTAR'
                              ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20'
                              : isShortage
                                ? 'border-rose-300 dark:border-rose-500/60 bg-rose-50/20 dark:bg-rose-950/15'
                                : isOverage
                                  ? 'border-sky-300 dark:border-sky-500/60 bg-sky-50/20 dark:bg-sky-950/15'
                                  : isMatch
                                    ? 'border-emerald-300 dark:border-emerald-500/50 bg-emerald-50/20 dark:bg-emerald-950/15'
                                    : 'border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          {/* Row Top Header */}
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <div className="flex items-start gap-2 min-w-0 flex-1">
                              {isAdmin && !isAuditClosed && (
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    setCheckedItemIds(prev => {
                                      const next = new Set(prev);
                                      if (e.target.checked) next.add(it.id);
                                      else next.delete(it.id);
                                      return next;
                                    });
                                  }}
                                  className="mt-1 w-4 h-4 accent-[#FF8C00] cursor-pointer shrink-0"
                                  title="Marcar para aprobar ajuste o mandar a recontar"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-black text-slate-400">#{idx + 1}</span>
                                  <span className="font-mono font-black text-xs px-1.5 py-0.5 rounded bg-cyan-50 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/35">
                                    {it.sku}
                                  </span>
                                  {it.brand && (
                                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${getBrandBadgeStyle(it.brand)}`}>
                                      {it.brand}
                                    </span>
                                  )}
                                  {it.item_status === 'RECONTAR' && (
                                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-500 text-white">
                                      RECONTAR
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-white mt-0.5 leading-snug">
                                  {it.product_name}
                                </div>
                              </div>
                            </div>

                            {/* Visible System Stock Reference Box */}
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <div className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-right">
                                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase leading-none">
                                  Stock Sistema
                                </div>
                                <div className="text-xs sm:text-sm font-mono font-black text-[#0B2241] dark:text-white leading-tight mt-0.5">
                                  {fmtNum(sysStock)} {uTag}
                                  {upb > 1 && (
                                    <span className="text-[10px] font-sans font-bold text-slate-500 dark:text-slate-400 ml-1">
                                      ({formatBoxesEquiv(sysStock, upb)})
                                    </span>
                                  )}
                                </div>
                              </div>
                              {Number(it.live_committed || 0) > 0 && (
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300">
                                  Apartado entregas hoy: {fmtNum(it.live_committed)} {uTag}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Counting Controls */}
                          {!isAuditClosed ? (
                            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {/* Quick 1-Tap Match Button */}
                                <button
                                  type="button"
                                  disabled={isSavingThis}
                                  onClick={() => handleSaveItemCount(it, { mark_match: true })}
                                  className={`h-9 px-3 rounded-xl text-xs font-black inline-flex items-center gap-1 cursor-pointer transition-all shrink-0 ${
                                    it.item_status === 'CUADRA'
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40'
                                  }`}
                                  title="Marcar que el físico coincide exacto con el sistema"
                                >
                                  <Check size={14} strokeWidth={2.8} />
                                  <span>Cuadra</span>
                                </button>

                                {/* Cajas Físicas */}
                                {upb > 1 && (
                                  <div className="flex items-center gap-1">
                                    <span className="text-[10px] font-bold text-slate-500">Cajas:</span>
                                    <input
                                      type="number"
                                      min="0"
                                      step="any"
                                      value={d.boxes}
                                      onChange={e => setDraftCounts(prev => ({ ...prev, [it.id]: { ...d, boxes: e.target.value } }))}
                                      onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleSaveItemCount(it);
                                        }
                                      }}
                                      placeholder="0"
                                      className="form-input w-16 h-9 text-center font-mono font-black text-xs rounded-xl"
                                    />
                                  </div>
                                )}

                                {/* Sueltos (u. / DOC) */}
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] font-bold text-slate-500">
                                    {upb > 1 ? `Sueltos (${uTag}):` : `Físico (${uTag}):`}
                                  </span>
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={d.loose}
                                    onChange={e => setDraftCounts(prev => ({ ...prev, [it.id]: { ...d, loose: e.target.value } }))}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleSaveItemCount(it);
                                      }
                                    }}
                                    placeholder="0"
                                    className="form-input w-18 h-9 text-center font-mono font-black text-xs rounded-xl"
                                  />
                                </div>

                                <button
                                  type="button"
                                  disabled={isSavingThis || !hasDraftInput}
                                  onClick={() => handleSaveItemCount(it)}
                                  className="h-9 px-3 rounded-xl bg-[#0B2241] hover:bg-[#153663] text-white text-xs font-extrabold cursor-pointer disabled:opacity-45 shrink-0"
                                >
                                  {isSavingThis ? 'Guardando...' : 'Guardar'}
                                </button>
                              </div>

                              {/* Observation Input */}
                              <input
                                type="text"
                                value={d.obs}
                                onChange={e => setDraftCounts(prev => ({ ...prev, [it.id]: { ...d, obs: e.target.value } }))}
                                onBlur={() => {
                                  if (it.counted_total !== null && d.obs !== (it.observation || '')) {
                                    handleSaveItemCount(it);
                                  }
                                }}
                                placeholder="Observación (ej. caja abierta, rotos, otro pasillo)..."
                                className="form-input flex-1 h-9 text-xs rounded-xl min-w-[160px]"
                              />

                              {/* Live Difference Pill */}
                              <div className="flex items-center justify-end gap-1.5 shrink-0">
                                {diffVal === null ? (
                                  <span className="text-[11px] font-bold text-slate-400 italic">Sin contar</span>
                                ) : isMatch ? (
                                  <span className="px-2.5 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-black whitespace-nowrap">
                                    ✓ CUADRA ({fmtNum(previewTotal)} {uTag})
                                  </span>
                                ) : isShortage ? (
                                  <span className="px-2.5 py-1 rounded-xl bg-rose-100 dark:bg-rose-500/25 text-rose-800 dark:text-rose-200 text-xs font-black whitespace-nowrap">
                                    FALTANTE {fmtNum(diffVal)} {uTag} (Fís: {fmtNum(previewTotal)})
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-xl bg-sky-100 dark:bg-sky-500/25 text-sky-800 dark:text-sky-200 text-xs font-black whitespace-nowrap">
                                    SOBRANTE +{fmtNum(diffVal)} {uTag} (Fís: {fmtNum(previewTotal)})
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            /* Read-only Approved Summary Row */
                            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap text-xs">
                              <div className="text-slate-600 dark:text-slate-300">
                                Físico contado: <strong className="font-mono">{it.counted_total !== null ? `${fmtNum(it.counted_total)} ${uTag}` : 'Omitido'}</strong>
                                {it.observation && <span className="ml-2 text-slate-500">• Obs: {it.observation}</span>}
                                {it.counted_by && <span className="ml-2 text-[11px] text-slate-400">({it.counted_by})</span>}
                              </div>
                              <div>
                                {Number(it.applied_diff || 0) === 0 ? (
                                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-black text-[11px]">
                                    ✓ Cuadró (Sin cambio)
                                  </span>
                                ) : (
                                  <span className={`px-2.5 py-0.5 rounded-lg font-black text-[11px] ${
                                    Number(it.applied_diff) < 0
                                      ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                      : 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300'
                                  }`}>
                                    Ajustado en Kardex: {Number(it.applied_diff) > 0 ? '+' : ''}{fmtNum(it.applied_diff)} {uTag}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}

                          {it.counted_by && !isAuditClosed && (
                            <div className="text-[10px] text-slate-400 font-semibold flex items-center justify-between">
                              <span>Contado por {it.counted_by} • {String(it.counted_at || '').slice(0, 16)}</span>
                              <button
                                type="button"
                                onClick={() => handleSaveItemCount(it, { clear_count: true })}
                                className="text-slate-400 hover:text-rose-500 cursor-pointer underline"
                              >
                                Reiniciar fila
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Sticky Bottom Action Bar */}
                {!isAuditClosed && (
                  <div className="px-3.5 py-3 sm:px-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 shrink-0">
                    {isAdmin && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="text"
                          value={adminNotesInput}
                          onChange={e => setAdminNotesInput(e.target.value)}
                          placeholder="Nota de Administración (ej. motivo de aprobación o qué volver a contar)..."
                          className="form-input flex-1 h-9 text-xs rounded-xl min-w-[200px]"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        Contados: <strong>{detailMetrics.counted}/{detailMetrics.total}</strong> • Diferencias: <strong className="text-rose-600">{detailMetrics.diff}</strong>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Almacén / Todos pueden enviar a aprobación cuando terminan de contar */}
                        {activeAudit.status !== 'PENDIENTE_APROBACION' && (
                          <button
                            type="button"
                            disabled={Boolean(actionBusy) || detailMetrics.counted === 0}
                            onClick={handleSubmitForApproval}
                            className="px-4 py-2 rounded-xl bg-[#FF8C00] hover:bg-[#ff9d1a] text-[#0D0D0D] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-45"
                          >
                            <Send size={14} />
                            <span>{actionBusy === 'submit' ? 'Enviando...' : 'Enviar para Aprobación'}</span>
                          </button>
                        )}

                        {/* Solo Admin / Super Admin puede mandar a recontar o aprobar ajustes */}
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              disabled={Boolean(actionBusy) || checkedItemIds.size === 0}
                              onClick={handleSendToRecount}
                              className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/45 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                            >
                              <RotateCcw size={14} />
                              <span>{actionBusy === 'recount' ? 'Enviando...' : `Mandar a Recontar (${checkedItemIds.size})`}</span>
                            </button>

                            <button
                              type="button"
                              disabled={Boolean(actionBusy) || detailMetrics.counted === 0}
                              onClick={handleApproveAudit}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-45"
                            >
                              <ShieldCheck size={15} />
                              <span>
                                {actionBusy === 'approve'
                                  ? 'Aplicando...'
                                  : `Aprobar y Ajustar Stock (${checkedItemIds.size > 0 ? `${checkedItemIds.size} dif.` : 'Cuadra'})`}
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
