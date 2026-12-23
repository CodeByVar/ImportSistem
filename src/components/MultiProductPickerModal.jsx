import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  X,
  Check,
  Plus,
  Minus,
  Layers,
  ShoppingCart,
  Trash2,
  Package,
  AlertCircle
} from 'lucide-react';
import { smartSearchProducts } from '../utils/productSearch';
import { sortRestockItemsByBrand } from '../utils/restockSort';

function isDozenUnit(u) {
  return /^DOC/i.test(String(u || '').trim());
}

function getDefaultPriceForMode(prod, mode) {
  if (!prod) return { unit_price: 0, price_type: 'caja' };
  if (mode === 'CAJA') {
    if (prod.box_price && Number(prod.box_price) > 0) return { unit_price: Number(prod.box_price), price_type: 'caja' };
    if (prod.wholesale_price && Number(prod.wholesale_price) > 0) return { unit_price: Number(prod.wholesale_price), price_type: 'mayor' };
    return { unit_price: Number(prod.sale_price || 0), price_type: 'manual' };
  }
  if (prod.wholesale_price && Number(prod.wholesale_price) > 0) return { unit_price: Number(prod.wholesale_price), price_type: 'mayor' };
  if (prod.sale_price && Number(prod.sale_price) > 0) return { unit_price: Number(prod.sale_price), price_type: 'manual' };
  return { unit_price: Number(prod.box_price || 0), price_type: 'caja' };
}

function computeEntryQty(entry) {
  const prod = entry.product;
  const upb = Math.max(1, parseFloat(prod?.units_per_box || 1));
  if (entry.sale_mode === 'CAJA') {
    const boxes = Math.max(0, parseFloat(entry.boxes_count || 0) || 0);
    return Math.round(boxes * upb * 10000) / 10000;
  }
  if (entry.sale_mode === 'UNIDAD_SUELTA' && isDozenUnit(prod?.unit)) {
    const pcs = Math.max(0, parseFloat(entry.pieces_count || 0));
    return Math.round((pcs / 12) * 10000) / 10000;
  }
  return Math.round(Math.max(0, parseFloat(entry.quantity || 0)) * 10000) / 10000;
}

export default function MultiProductPickerModal({
  isOpen,
  onClose,
  onConfirm,
  products = [],
  existingProductIds = new Set(),
  liveStockOverrides = {},
  ownCommittedMap = {},
  isStoreOrigin = false,
  isRestockMode = false,
  isQuoteMode = false,
  defaultSaleMode = 'CAJA'
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(!isStoreOrigin);
  const [showOnlySelected, setShowOnlySelected] = useState(false);
  const [batchDefaultMode, setBatchDefaultMode] = useState(defaultSaleMode); // 'CAJA' | 'UNIDAD'
  const [selectedMap, setSelectedMap] = useState({}); // { [productId]: { product, sale_mode, boxes_count, quantity, pieces_count } }
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setOnlyInStock(!isStoreOrigin);
      setShowOnlySelected(false);
      setBatchDefaultMode(defaultSaleMode);
      setSelectedMap({});
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);
    }
  }, [isOpen, isStoreOrigin, defaultSaleMode]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const getProductStockInfo = (p) => {
    if (!p) return { physical: 0, committed: 0, available: 0 };
    const physical = liveStockOverrides[p.id] !== undefined
      ? Number(liveStockOverrides[p.id])
      : Number(p.current_stock || 0);
    const rawCommitted = Number(p.committed_delivery_units || 0);
    const ownCommitted = Number(ownCommittedMap[p.id] || 0);
    const committed = Math.round(Math.max(0, rawCommitted - ownCommitted) * 10000) / 10000;
    const available = Math.round(Math.max(0, physical - committed) * 10000) / 10000;
    return { physical, committed, available };
  };

  const selectedEntries = useMemo(() => Object.values(selectedMap), [selectedMap]);
  const selectedCount = selectedEntries.length;

  const { visibleProducts, hiddenOutCount } = useMemo(() => {
    if (showOnlySelected) {
      const chosenProducts = isRestockMode
        ? sortRestockItemsByBrand(selectedEntries.map(e => e.product))
        : selectedEntries.map(e => e.product);
      return {
        visibleProducts: chosenProducts,
        hiddenOutCount: 0
      };
    }

    const term = searchTerm.trim();
    const matched = term ? smartSearchProducts(products, term) : products;
    const inStockMatches = matched.filter(p => getProductStockInfo(p).available > 0 || Boolean(selectedMap[p.id]));
    const outCount = matched.length - inStockMatches.length;

    const list = (onlyInStock && !isStoreOrigin) ? inStockMatches : matched;
    return {
      visibleProducts: list.slice(0, term ? 60 : 35),
      hiddenOutCount: Math.max(0, outCount)
    };
  }, [products, searchTerm, onlyInStock, isStoreOrigin, showOnlySelected, selectedEntries, selectedMap, liveStockOverrides, ownCommittedMap]);

  const estimatedTotal = useMemo(() => {
    if (isRestockMode) return 0;
    let sum = 0;
    for (const entry of selectedEntries) {
      const qty = computeEntryQty(entry);
      const { unit_price } = getDefaultPriceForMode(entry.product, entry.sale_mode);
      sum += Math.round(qty * unit_price * 100) / 100;
    }
    return Math.round(sum * 100) / 100;
  }, [selectedEntries, isRestockMode]);

  const toggleProduct = (prod) => {
    setSelectedMap(prev => {
      if (prev[prod.id]) {
        const next = { ...prev };
        delete next[prod.id];
        return next;
      }
      const mode = batchDefaultMode === 'UNIDAD' ? 'UNIDAD' : 'CAJA';
      return {
        ...prev,
        [prod.id]: {
          product: prod,
          sale_mode: mode,
          boxes_count: 1,
          quantity: 1,
          pieces_count: 6
        }
      };
    });
  };

  const updateSelected = (prodId, patch) => {
    setSelectedMap(prev => {
      if (!prev[prodId]) return prev;
      return {
        ...prev,
        [prodId]: { ...prev[prodId], ...patch }
      };
    });
  };

  const stepAmount = (entry, delta) => {
    const pid = entry.product.id;
    if (entry.sale_mode === 'CAJA') {
      const cur = parseFloat(entry.boxes_count || 1) || 1;
      const next = Math.max(0.5, Math.round((cur + delta * 0.5) * 100) / 100);
      updateSelected(pid, { boxes_count: next });
    } else if (entry.sale_mode === 'UNIDAD_SUELTA') {
      const next = Math.max(1, (parseFloat(entry.pieces_count || 6) || 6) + delta);
      updateSelected(pid, { pieces_count: next });
    } else {
      const step = isDozenUnit(entry.product.unit) ? 0.5 : 1;
      const cur = parseFloat(entry.quantity || 1) || 1;
      const next = Math.max(step, Math.round((cur + delta * step) * 100) / 100);
      updateSelected(pid, { quantity: next });
    }
  };

  // Strict stock validation inside multi-picker for non-quote warehouse / restock orders
  const shouldEnforceStock = !isStoreOrigin && !isQuoteMode;

  const shortageEntries = useMemo(() => {
    if (!shouldEnforceStock) return [];
    const list = [];
    for (const entry of selectedEntries) {
      const stInfo = getProductStockInfo(entry.product);
      const effQty = computeEntryQty(entry);
      if (effQty > stInfo.available + 0.0001) {
        list.push({
          entry,
          product: entry.product,
          requested: effQty,
          available: stInfo.available,
          missing: Math.round((effQty - stInfo.available) * 10000) / 10000
        });
      }
    }
    return list;
  }, [selectedEntries, shouldEnforceStock, liveStockOverrides, ownCommittedMap]);

  const handleAdjustEntryToAvailable = (prod, available) => {
    if (available <= 0) {
      setSelectedMap(prev => {
        const next = { ...prev };
        delete next[prod.id];
        return next;
      });
      return;
    }
    const upb = Math.max(1, parseFloat(prod?.units_per_box || 1));
    const exactHalfBoxes = Math.round((available / upb) * 100) / 100;
    const isCleanHalfBox = exactHalfBoxes >= 0.5 && Math.abs(exactHalfBoxes * 2 - Math.round(exactHalfBoxes * 2)) < 0.001;
    if (isCleanHalfBox) {
      updateSelected(prod.id, { sale_mode: 'CAJA', boxes_count: exactHalfBoxes });
    } else {
      updateSelected(prod.id, { sale_mode: 'UNIDAD', quantity: available });
    }
  };

  const handleAdjustAllShortages = () => {
    for (const item of shortageEntries) {
      handleAdjustEntryToAvailable(item.product, item.available);
    }
  };

  const handleApplyBatch = () => {
    if (selectedEntries.length === 0) return;
    if (shouldEnforceStock && shortageEntries.length > 0) return;
    const orderedEntries = isRestockMode
      ? sortRestockItemsByBrand(selectedEntries)
      : selectedEntries;
    const payload = orderedEntries.map(entry => {
      const prod = entry.product;
      const { unit_price, price_type } = getDefaultPriceForMode(prod, entry.sale_mode);
      const effQty = computeEntryQty(entry);
      const cleanBoxes = Math.max(0.01, Math.round((parseFloat(entry.boxes_count || 0.5) || 0.5) * 100) / 100);
      return {
        product: prod,
        sale_mode: entry.sale_mode,
        boxes_count: entry.sale_mode === 'CAJA' ? cleanBoxes : 0,
        quantity: entry.sale_mode === 'CAJA' ? effQty : Math.max(0.01, parseFloat(entry.quantity || 1)),
        pieces_count: entry.sale_mode === 'UNIDAD_SUELTA' ? Math.max(1, parseFloat(entry.pieces_count || 6)) : 6,
        unit_price: isRestockMode ? 0 : unit_price,
        price_type
      };
    });
    onConfirm(payload);
    onClose();
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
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
      <div className="w-full max-w-[780px] h-[92dvh] sm:h-[88dvh] flex flex-col rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
        {/* Header Navy + Rivero Orange */}
        <div
          className="px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 shrink-0"
          style={{
            background: 'linear-gradient(135deg, #0B2241 0%, #153663 100%)',
            borderBottom: '2px solid #FF8C00'
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF8C00] to-[#f59e0b] text-[#0B2241] flex items-center justify-center shadow-md shrink-0">
              <Layers size={19} strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white m-0 truncate" style={{ color: '#ffffff' }}>
                Agregar Varios Productos de Golpe
              </h3>
              <p className="text-[11px] text-slate-200 m-0 truncate">
                Busca una vez (ej. BROCHA, DEM, LLAVE), marca todas las medidas y cárgalas juntas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0 transition-colors"
            title="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sticky Search & Filter Bar */}
        <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
          <div className="relative flex items-center">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (showOnlySelected) setShowOnlySelected(false);
              }}
              placeholder="Ej. BROCHA, DEM, ALICATE, LLAVE MIXTA, DISCO..."
              className="form-input w-full h-11 text-sm font-bold rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 focus:border-[#FF8C00] text-slate-900 dark:text-white"
              style={{ paddingLeft: '42px', paddingRight: searchTerm ? '40px' : '14px' }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  searchInputRef.current?.focus();
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                title="Limpiar búsqueda para buscar otra familia"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            {/* Stock & Selected Filter Chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {!isStoreOrigin && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setShowOnlySelected(false);
                      setOnlyInStock(true);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                      !showOnlySelected && onlyInStock
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Solo con stock
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowOnlySelected(false);
                      setOnlyInStock(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                      !showOnlySelected && !onlyInStock
                        ? 'bg-amber-500 text-white shadow-2xs'
                        : 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/40'
                    }`}
                  >
                    Todos {hiddenOutCount > 0 && onlyInStock ? `(+${hiddenOutCount})` : ''}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setShowOnlySelected(prev => !prev)}
                disabled={selectedCount === 0}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed ${
                  showOnlySelected
                    ? 'bg-[#FF8C00] text-white shadow-2xs'
                    : 'bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-500/40'
                }`}
              >
                <ShoppingCart size={12} />
                <span>Marcados ({selectedCount})</span>
              </button>
            </div>

            {/* Default Mode Toggle for Newly Checked Items */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 px-1.5">Al marcar:</span>
              <button
                type="button"
                onClick={() => setBatchDefaultMode('CAJA')}
                className={`px-2 py-0.5 rounded-md text-[10px] font-black cursor-pointer transition-colors ${
                  batchDefaultMode === 'CAJA'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                Por Caja
              </button>
              <button
                type="button"
                onClick={() => setBatchDefaultMode('UNIDAD')}
                className={`px-2 py-0.5 rounded-md text-[10px] font-black cursor-pointer transition-colors ${
                  batchDefaultMode === 'UNIDAD'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                Docena / Unid.
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Product Checklist */}
        <div className="flex-1 overflow-y-auto p-2.5 sm:p-3.5 space-y-2 bg-slate-100/60 dark:bg-slate-950/30">
          {visibleProducts.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Package size={32} className="mx-auto text-slate-400 opacity-60" />
              <div className="text-sm font-bold text-slate-600 dark:text-slate-300">
                {showOnlySelected
                  ? 'Aún no has marcado productos'
                  : `No se encontraron productos para "${searchTerm}"`}
              </div>
              {!showOnlySelected && onlyInStock && hiddenOutCount > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyInStock(false)}
                  className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 text-xs font-extrabold cursor-pointer"
                >
                  Mostrar {hiddenOutCount} producto(s) sin stock
                </button>
              )}
            </div>
          ) : (
            visibleProducts.map((p) => {
              const entry = selectedMap[p.id];
              const isSelected = Boolean(entry);
              const stInfo = getProductStockInfo(p);
              const isDoc = isDozenUnit(p.unit);
              const uTag = isDoc ? 'DOC' : 'u.';
              const alreadyInNote = existingProductIds.has(p.id);
              const effQty = isSelected ? computeEntryQty(entry) : 0;
              const entryPrice = isSelected ? getDefaultPriceForMode(p, entry.sale_mode).unit_price : 0;
              const entrySub = Math.round(effQty * entryPrice * 100) / 100;

              return (
                <div
                  key={p.id}
                  onClick={() => toggleProduct(p)}
                  className={`rounded-xl border-2 p-2.5 sm:p-3 cursor-pointer transition-all select-none ${
                    isSelected
                      ? 'bg-orange-50/90 dark:bg-orange-950/30 border-[#FF8C00] shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500/60'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {/* Checkbox */}
                    <div
                      className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border-2 transition-colors ${
                        isSelected
                          ? 'bg-[#FF8C00] border-[#FF8C00] text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isSelected && <Check size={15} strokeWidth={3} />}
                    </div>

                    {/* Product Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-black text-xs px-2 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/35">
                            {p.sku}
                          </span>
                          {alreadyInNote && (
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-500 text-white">
                              YA EN NOTA
                            </span>
                          )}
                          {isDoc && (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300/70">
                              DOCENA
                            </span>
                          )}
                          {p.brand && (
                            <span className="text-[10px] font-bold text-slate-400 uppercase">{p.brand}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!isStoreOrigin && stInfo.committed > 0 && (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300/70">
                              Apart: {stInfo.committed}
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${
                              isStoreOrigin
                                ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300'
                                : stInfo.available > 0
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/35'
                                  : 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300'
                            }`}
                          >
                            {isStoreOrigin ? 'Tienda' : stInfo.available > 0 ? `Disp: ${stInfo.available} ${uTag}` : 'SIN STOCK (0)'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-1 text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-white leading-snug break-words">
                        {p.name}
                      </div>

                      <div className="mt-1 flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
                        <span className="font-semibold">Cj: {p.units_per_box || 1} {uTag}</span>
                        {!isRestockMode && (
                          <>
                            <span className="text-amber-600 dark:text-amber-400 font-bold">Caj: Bs {p.box_price || 0}</span>
                            <span className="text-cyan-600 dark:text-cyan-400 font-bold">May: Bs {p.wholesale_price || 0}</span>
                            {Number(p.special_price || 0) > 0 && (
                              <span className="text-purple-600 dark:text-purple-400 font-bold">Esp: Bs {p.special_price}</span>
                            )}
                          </>
                        )}
                      </div>

                      {/* Inline Quick Controls when Selected */}
                      {isSelected && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2.5 pt-2.5 border-t border-orange-200 dark:border-orange-500/30 space-y-2"
                        >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          {/* Mode Buttons (includes direct ½ Caja button!) */}
                          <div className="flex items-center gap-1 flex-wrap">
                            <button
                              type="button"
                              onClick={() => updateSelected(p.id, { sale_mode: 'CAJA', boxes_count: (entry.sale_mode === 'CAJA' && Number(entry.boxes_count) === 0.5) ? 1 : (Number(entry.boxes_count) > 0 ? entry.boxes_count : 1) })}
                              className={`px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                                entry.sale_mode === 'CAJA' && Number(entry.boxes_count) !== 0.5
                                  ? 'bg-cyan-600 text-white shadow-2xs'
                                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              Caja
                            </button>
                            <button
                              type="button"
                              onClick={() => updateSelected(p.id, { sale_mode: 'CAJA', boxes_count: 0.5 })}
                              className={`px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                                entry.sale_mode === 'CAJA' && Number(entry.boxes_count) === 0.5
                                  ? 'bg-sky-600 text-white shadow-2xs'
                                  : 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-300/80 dark:border-sky-500/40'
                              }`}
                              title={`Media caja (${Math.round((Number(p.units_per_box || 1) / 2) * 100) / 100} ${uTag})`}
                            >
                              ½ Caja
                            </button>
                            <button
                              type="button"
                              onClick={() => updateSelected(p.id, { sale_mode: 'UNIDAD' })}
                              className={`px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                                entry.sale_mode === 'UNIDAD'
                                  ? 'bg-indigo-600 text-white shadow-2xs'
                                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {isDoc ? 'Docena' : 'Unidad'}
                            </button>
                            {isDoc && (
                              <button
                                type="button"
                                onClick={() => updateSelected(p.id, { sale_mode: 'UNIDAD_SUELTA', pieces_count: entry.pieces_count || 6 })}
                                className={`px-2 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                                  entry.sale_mode === 'UNIDAD_SUELTA'
                                    ? 'bg-amber-600 text-white shadow-2xs'
                                    : 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 border border-amber-300/70'
                                }`}
                              >
                                Unid. (÷12)
                              </button>
                            )}
                          </div>

                          {/* Quantity Stepper */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => stepAmount(entry, -1)}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                            >
                              <Minus size={13} />
                            </button>
                            <input
                              type="number"
                              min="0.25"
                              step={entry.sale_mode === 'CAJA' ? '0.5' : (isDoc && entry.sale_mode === 'UNIDAD' ? '0.25' : '1')}
                              value={
                                entry.sale_mode === 'CAJA'
                                  ? entry.boxes_count
                                  : entry.sale_mode === 'UNIDAD_SUELTA'
                                    ? entry.pieces_count
                                    : entry.quantity
                              }
                              onChange={(e) => {
                                const val = e.target.value;
                                if (entry.sale_mode === 'CAJA') {
                                  updateSelected(p.id, { boxes_count: val });
                                } else if (entry.sale_mode === 'UNIDAD_SUELTA') {
                                  updateSelected(p.id, { pieces_count: val });
                                } else {
                                  updateSelected(p.id, { quantity: val });
                                }
                              }}
                              className="w-16 h-7 text-center font-mono font-black text-xs rounded-lg bg-white dark:bg-slate-800 border border-orange-400 text-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => stepAmount(entry, 1)}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                            >
                              <Plus size={13} />
                            </button>
                            <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 ml-1 whitespace-nowrap">
                              {entry.sale_mode === 'CAJA'
                                ? `= ${effQty} ${uTag}`
                                : entry.sale_mode === 'UNIDAD_SUELTA'
                                  ? `u. (${effQty} DOC)`
                                  : uTag}
                              {!isRestockMode && (
                                <strong className="ml-1.5 text-emerald-700 dark:text-emerald-400 font-mono">
                                  Bs {entrySub.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </strong>
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Observación obligatoria si supera el stock disponible */}
                        {shouldEnforceStock && effQty > stInfo.available + 0.0001 && (
                          <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/50 flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[11px] font-extrabold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1">
                              <AlertCircle size={13} className="shrink-0" />
                              <span>
                                Stock insuficiente: pides {entry.sale_mode === 'CAJA' ? `${entry.boxes_count} cj (${effQty} ${uTag})` : `${effQty} ${uTag}`}, solo hay <strong>{stInfo.available} {uTag}</strong> disponibles (faltan {Math.round((effQty - stInfo.available) * 10000) / 10000} {uTag}).
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdjustEntryToAvailable(p, stInfo.available)}
                              className="px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black cursor-pointer shrink-0"
                            >
                              {stInfo.available > 0 ? `Ajustar a ${stInfo.available} ${uTag}` : 'Quitar (sin stock)'}
                            </button>
                          </div>
                        )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Alerta bloqueante si algún producto marcado supera el stock disponible */}
        {shouldEnforceStock && shortageEntries.length > 0 && (
          <div className="px-3.5 py-2 sm:px-5 bg-rose-50 dark:bg-rose-950/60 border-t border-rose-300 dark:border-rose-500/50 flex items-center justify-between gap-2 flex-wrap shrink-0">
            <span className="text-[11px] sm:text-xs font-extrabold text-rose-700 dark:text-rose-200 inline-flex items-center gap-1.5">
              <AlertCircle size={15} className="shrink-0" />
              <span>
                Observación: {shortageEntries.length} producto{shortageEntries.length === 1 ? '' : 's'} supera{shortageEntries.length === 1 ? '' : 'n'} el stock disponible. Ajusta la cantidad antes de cargar.
              </span>
            </span>
            <button
              type="button"
              onClick={handleAdjustAllShortages}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer shrink-0"
            >
              Ajustar todo al disponible
            </button>
          </div>
        )}

        {/* Sticky Footer CTA */}
        <div className="px-3.5 py-3 sm:px-5 sm:py-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <div>
              <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                {selectedCount === 0
                  ? 'Marca los productos que pidió el cliente'
                  : `${selectedCount} producto${selectedCount === 1 ? '' : 's'} marcado${selectedCount === 1 ? '' : 's'}`}
              </div>
              {!isRestockMode && selectedCount > 0 && (
                <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                  Subtotal estimado: Bs {estimatedTotal.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              )}
            </div>

            {selectedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedMap({});
                  setShowOnlySelected(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 size={12} />
                <span>Limpiar</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleApplyBatch}
              disabled={selectedCount === 0 || (shouldEnforceStock && shortageEntries.length > 0)}
              className="flex-1 sm:flex-none py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#FF8C00] to-[#ea580c] hover:from-[#ff9d1a] hover:to-[#f97316] text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-all"
            >
              <Check size={16} strokeWidth={2.8} />
              <span>
                {selectedCount > 0
                  ? `Cargar ${selectedCount} producto${selectedCount === 1 ? '' : 's'} a la nota`
                  : 'Cargar a la nota'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

