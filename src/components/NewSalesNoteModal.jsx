import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Plus, 
  Trash2, 
  Search, 
  Package, 
  User, 
  MapPin, 
  Phone, 
  Check, 
  AlertCircle, 
  X,
  Boxes,
  ExternalLink,
  Printer,
  DollarSign,
  Calendar,
  Clock,
  Save,
  RefreshCw,
  Store,
  FileText,
  Layers
} from 'lucide-react';
import { smartSearchProducts } from '../utils/productSearch';
import { sortRestockItemsByBrand, resolveItemBrand, getBrandBadgeStyle } from '../utils/restockSort';
import MultiProductPickerModal from './MultiProductPickerModal';

// Searchable Combobox for selecting products from entire 5,400+ DB (Default: Solo con Stock libre > 0 en Almacén, o Todo el Catálogo si sale de Tienda)
function ProductSearchCombobox({ products, item, onSelectProduct, onClearProduct, liveStockOverrides = {}, ownCommittedMap = {}, existingInNoteMap = {}, isStoreOrigin = false, shouldAutoFocus = false, onAutoFocusDone }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(!isStoreOrigin);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (shouldAutoFocus && !item.product_id && inputRef.current) {
      const timer = setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setIsOpen(true);
        }
        if (onAutoFocusDone) onAutoFocusDone();
      }, 40);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [shouldAutoFocus, item.product_id, onAutoFocusDone]);

  useEffect(() => {
    if (isStoreOrigin) {
      setOnlyInStock(false);
    }
  }, [isStoreOrigin]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const getLiveStock = (p) => getProductStockInfo(p).available;

  const { filteredProducts, hiddenOutOfStockCount } = useMemo(() => {
    const term = searchTerm.trim();
    const matched = term ? smartSearchProducts(products, term) : products;

    const inStockMatches = matched.filter(p => getLiveStock(p) > 0);
    const outCount = matched.length - inStockMatches.length;

    const list = (onlyInStock && !isStoreOrigin) ? inStockMatches : matched;
    return {
      filteredProducts: list.slice(0, term ? 50 : 30),
      hiddenOutOfStockCount: outCount
    };
  }, [products, searchTerm, onlyInStock, isStoreOrigin, liveStockOverrides, ownCommittedMap]);

  if (item.product_id) {
    const matchedProd = products.find(p => p.id === item.product_id);
    const stInfo = matchedProd
      ? getProductStockInfo(matchedProd)
      : {
          physical: liveStockOverrides[item.product_id] !== undefined ? Number(liveStockOverrides[item.product_id]) : Number(item.stock_now || 0),
          committed: 0,
          available: liveStockOverrides[item.product_id] !== undefined ? Number(liveStockOverrides[item.product_id]) : Number(item.stock_now || 0)
        };
    const displayStock = stInfo.available;
    const uTag = /^DOC/i.test(String(item.unit_med || matchedProd?.unit || '').trim()) ? 'DOC' : 'u.';

    return (
      <div className="bg-cyan-50/80 dark:bg-cyan-950/35 border border-cyan-200 dark:border-cyan-500/40 rounded-xl px-3 py-2.5 flex flex-col gap-1.5 w-full shadow-2xs">
        {/* Fila superior: Código SKU + Stock + Botón Cambiar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span className="font-mono font-black text-cyan-800 dark:text-cyan-300 text-xs bg-cyan-100 dark:bg-cyan-500/25 px-2 py-0.5 rounded-md shrink-0 border border-cyan-300/80 dark:border-cyan-500/35 tracking-wide">
              {item.sku}
            </span>
            {isStoreOrigin ? (
              <span className="font-extrabold text-amber-800 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-500/20 px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap">
                Stock Tienda
              </span>
            ) : (
              <>
                <span className={`text-[11px] font-extrabold whitespace-nowrap ${displayStock > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`}>
                  Disp: {Math.max(0, displayStock)} {uTag}
                </span>
                {stInfo.committed > 0 && (
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/40 whitespace-nowrap" title={`Stock físico: ${stInfo.physical} ${uTag} | Apartado en pedidos pendientes: ${stInfo.committed} ${uTag}`}>
                    Apartado: {stInfo.committed} {uTag}
                  </span>
                )}
              </>
            )}
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold whitespace-nowrap">
              • {item.units_per_box || 1} {uTag === 'DOC' ? 'DOC/cj' : 'u/cj'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClearProduct();
              setSearchTerm('');
              setTimeout(() => setIsOpen(true), 50);
            }}
            className="p-1 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/20 rounded-lg transition-colors shrink-0 cursor-pointer"
            title="Cambiar producto / Buscar otro"
          >
            <X size={15} />
          </button>
        </div>

        {/* Fila inferior (100% ancho): Nombre COMPLETO de la herramienta sin cortes */}
        <div
          className="text-[13px] sm:text-sm font-extrabold text-slate-900 dark:text-white leading-snug break-words"
          title={item.description}
        >
          {item.description}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"
        />
        <input
          ref={inputRef}
          type="text"
          className="form-input text-xs sm:text-sm h-10 sm:h-11 w-full bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700 rounded-xl"
          style={{ paddingLeft: '40px', paddingRight: searchTerm ? '36px' : '12px' }}
          placeholder="Buscar por código (SKU) o nombre..."
          value={searchTerm}
          onChange={e => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (searchTerm.trim() && filteredProducts.length > 0) {
                onSelectProduct(filteredProducts[0]);
                setSearchTerm('');
                setIsOpen(false);
              }
            }
          }}
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setIsOpen(true);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md cursor-pointer"
            title="Limpiar búsqueda"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-cyan-500/40 shadow-2xl rounded-xl max-h-72 overflow-y-auto mt-1 text-slate-800 dark:text-slate-100">
          {/* Sticky Stock Filter Bar */}
          <div className="sticky top-0 z-10 px-2 py-1.5 bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setOnlyInStock(true)}
              className={`px-2 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer transition-colors ${
                onlyInStock
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              Solo con stock
            </button>
            <button
              type="button"
              onClick={() => setOnlyInStock(false)}
              className={`px-2 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer transition-colors ${
                !onlyInStock
                  ? 'bg-amber-500 text-white shadow-2xs'
                  : 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/40'
              }`}
            >
              Ver sin stock / recién llegado {hiddenOutOfStockCount > 0 && onlyInStock ? `(+${hiddenOutOfStockCount})` : ''}
            </button>
          </div>

          <div className="p-1 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredProducts.length === 0 ? (
              <div className="p-3 text-center space-y-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {onlyInStock
                    ? `No hay productos con stock disponible para "${searchTerm}"`
                    : `No se encontraron productos con "${searchTerm}"`}
                </div>
                {onlyInStock && hiddenOutOfStockCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setOnlyInStock(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold cursor-pointer"
                  >
                    Mostrar {hiddenOutOfStockCount} producto(s) sin stock (Recién llegado)
                  </button>
                )}
              </div>
            ) : (
              filteredProducts.map(p => {
                const stInfo = getProductStockInfo(p);
                const liveSt = stInfo.available;
                const hasStock = liveSt > 0;
                const pUnitTag = /^DOC/i.test(String(p.unit || '').trim()) ? 'DOC' : 'u.';
                const alreadyInRowNum = existingInNoteMap[`pid:${p.id}`] || existingInNoteMap[`sku:${String(p.sku || '').trim().toUpperCase()}`] || null;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      onSelectProduct({ ...p, current_stock: stInfo.physical });
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`p-2.5 cursor-pointer rounded-lg transition-colors ${
                      alreadyInRowNum
                        ? 'bg-amber-50/75 dark:bg-amber-950/30 hover:bg-amber-100/80 dark:hover:bg-amber-500/20'
                        : hasStock
                          ? 'hover:bg-cyan-50 dark:hover:bg-cyan-500/20'
                          : 'bg-rose-50/40 dark:bg-rose-950/20 hover:bg-amber-50 dark:hover:bg-amber-500/15'
                    }`}
                  >
                    {/* Línea 1: Código SKU + Marca + Aviso Repetido + Stock Libre + Apartado */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-black text-cyan-800 dark:text-cyan-300 text-[11px] bg-cyan-50 dark:bg-cyan-500/20 px-1.5 py-0.5 rounded border border-cyan-200 dark:border-cyan-500/30 shrink-0">
                          {p.sku}
                        </span>
                        {alreadyInRowNum && (
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-500 text-white shadow-2xs shrink-0">
                            YA EN FILA #{alreadyInRowNum}
                          </span>
                        )}
                        {p.brand && (
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                            {p.brand}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {stInfo.committed > 0 && (
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded border bg-amber-50 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border-amber-300 dark:border-amber-500/40">
                            Apart: {stInfo.committed}
                          </span>
                        )}
                        <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${
                          hasStock 
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30' 
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300 border-rose-300 dark:border-rose-500/40'
                        }`}>
                          {hasStock ? `Disp: ${liveSt} ${pUnitTag}` : (stInfo.committed > 0 ? `APARTADO TOTAL (0 libre)` : 'SIN STOCK (0)')}
                        </span>
                      </div>
                    </div>

                    {/* Línea 2: Nombre COMPLETO de la herramienta sin recortes */}
                    <div className="mt-1 text-xs font-extrabold text-slate-900 dark:text-white leading-snug break-words">
                      {p.name}
                    </div>

                    {/* Línea 3: Empaque y Precios */}
                    <div className="mt-1 flex items-center gap-2 sm:gap-3 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
                      <span>Cj: {p.units_per_box || 1} u</span>
                      <span className="text-cyan-600 dark:text-cyan-400 font-bold">May: Bs {p.wholesale_price || 0}</span>
                      <span className="text-amber-600 dark:text-amber-400 font-bold">Caj: Bs {p.box_price || 0}</span>
                      <span className="text-purple-600 dark:text-purple-400 font-bold">Esp: Bs {p.special_price || 0}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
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
  return 'DANIEL';
}

function getActiveSessionUserRole() {
  try {
    const savedAuth = localStorage.getItem('siscontrol_auth_session');
    if (savedAuth) {
      const parsed = JSON.parse(savedAuth);
      if (parsed?.user?.role) return parsed.user.role;
    }
  } catch (e) {
    // ignore
  }
  return 'VENTAS';
}

function getLocalDateIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function addDaysToIso(isoDate, days) {
  const base = isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)
    ? new Date(`${isoDate}T12:00:00`)
    : new Date();
  base.setDate(base.getDate() + days);
  return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
}

function formatDeliveryDayLabel(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';
  const d = new Date(`${isoDate}T12:00:00`);
  const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const parts = isoDate.split('-');
  return `${dayNames[d.getDay()] || ''} ${parts[2]}/${parts[1]}`;
}

function getLocalTimeHm() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function isDozenUnit(u) {
  return /^DOC/i.test(String(u || '').trim());
}

function getRowEffectiveQty(it) {
  if (!it) return 0;
  if (it.sale_mode === 'CAJA') {
    const b = Math.max(0, parseFloat(it.boxes_count || 0) || 0);
    const u = Math.max(1, parseFloat(it.units_per_box || 1));
    return Math.round(b * u * 10000) / 10000;
  }
  if (it.sale_mode === 'UNIDAD_SUELTA' && isDozenUnit(it.unit_med)) {
    const pcs = Math.max(0, parseFloat(it.pieces_count || 0));
    return Math.round((pcs / 12) * 10000) / 10000;
  }
  return Math.round(Math.max(0, parseFloat(it.quantity || 0)) * 10000) / 10000;
}

const NOTE_DRAFT_PREFIX = 'siscontrol_note_draft_v1_';
const NOTE_DRAFT_MAX_AGE_MS = 48 * 60 * 60 * 1000; // 48 horas

function buildNoteDraftKey(noteToEdit, mode) {
  if (noteToEdit?.id) return `${NOTE_DRAFT_PREFIX}EDIT_${noteToEdit.id}`;
  return `${NOTE_DRAFT_PREFIX}${mode || 'VENTA'}`;
}

function readNoteDraft(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.savedAt && Date.now() - parsed.savedAt > NOTE_DRAFT_MAX_AGE_MS) {
      localStorage.removeItem(key);
      return null;
    }
    const validItems = Array.isArray(parsed.items)
      ? parsed.items.filter(it => it && (it.product_id || String(it.sku || '').trim() || String(it.description || '').trim()))
      : [];
    if (validItems.length === 0) return null;
    return { ...parsed, validCount: validItems.length };
  } catch {
    return null;
  }
}

function clearNoteDraft(key) {
  try {
    if (key) localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function formatDraftClock(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function NewSalesNoteModal({ 
  isOpen, 
  onClose, 
  onNoteCreated, 
  onNoteUpdated,
  onOpenPrintNote,
  onOpenExistingNote,
  onStockQuickAdded,
  noteToEdit = null,
  initialNoteType = 'VENTA',
  initialCustomer = null,
  defaultDate = '',
  products = [] 
}) {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isRestockMode, setIsRestockMode] = useState(false);
  const [isQuoteMode, setIsQuoteMode] = useState(false);
  const [dispatchChannel, setDispatchChannel] = useState('ALMACEN'); // 'ALMACEN' | 'TIENDA_A_ALMACEN' | 'VENTA_RAPIDA_TIENDA'
  const [restockShift, setRestockShift] = useState('MAÑANA');
  const [allowPendingArrival, setAllowPendingArrival] = useState(false);
  const [liveStockOverrides, setLiveStockOverrides] = useState({});
  const [quickStockRowId, setQuickStockRowId] = useState(null);
  const [quickStockBoxes, setQuickStockBoxes] = useState('1');
  const [isSavingQuickStock, setIsSavingQuickStock] = useState(false);
  const canQuickStockIn = ['SUPER_ADMIN', 'ADMIN', 'ALMACEN'].includes(getActiveSessionUserRole());
  const [customerSearch, setCustomerSearch] = useState('');
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerAddress, setNewCustomerAddress] = useState('');
  const [newCustomerLocationUrl, setNewCustomerLocationUrl] = useState('');
  const [isSavingCustomer, setIsSavingCustomer] = useState(false);

  const [date, setDate] = useState(() => getLocalDateIso());
  const [deliveryDate, setDeliveryDate] = useState(() => getLocalDateIso());
  const [dueDate, setDueDate] = useState(() => getLocalDateIso());
  const [originalEditItems, setOriginalEditItems] = useState([]);
  const [sellerName, setSellerName] = useState(() => getActiveSessionUserName());
  const [deliveryType, setDeliveryType] = useState('A su tienda');
  const [destination, setDestination] = useState('');
  const [deliveryLocationUrl, setDeliveryLocationUrl] = useState('');
  const [notes, setNotes] = useState('');

  // Items in note
  const [items, setItems] = useState([
    {
      id: Date.now(),
      product_id: null,
      sku: '',
      description: '',
      unit_med: 'UNI',
      sale_mode: 'CAJA', // 'CAJA' or 'UNIDAD'
      boxes_count: 1,
      units_per_box: 1,
      quantity: 1,
      unit_price: '',
      price_type: 'caja', // 'mayor', 'caja', 'especial', 'manual'
      wholesale_price: 0,
      box_price: 0,
      special_price: 0,
      sale_price: 0,
      warehouse_source: 'ALMACEN', // 'ALMACEN', 'TIENDA', 'CASA CUBANO'
      stock_now: 0
    }
  ]);

  // Payments / Abonos (Existing from DB & New to add)
  const [existingPayments, setExistingPayments] = useState([]);
  const [newPayments, setNewPayments] = useState([]);
  const [isDeletingPayment, setIsDeletingPayment] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadedUpdatedAt, setLoadedUpdatedAt] = useState('');
  const [concurrentConflict, setConcurrentConflict] = useState(null);
  const [mergeFeedback, setMergeFeedback] = useState('');
  const [isMultiPickerOpen, setIsMultiPickerOpen] = useState(false);
  const [focusRowId, setFocusRowId] = useState(null);
  const [draftRestoredInfo, setDraftRestoredInfo] = useState(null); // { count, time, key }
  const [pendingEditDraft, setPendingEditDraft] = useState(null); // draft available when editing existing note
  const [lastDraftSavedTime, setLastDraftSavedTime] = useState('');
  const draftReadyRef = useRef(false);
  const qtyInputRefs = useRef({});
  const priceInputRefs = useRef({});

  const activeDraftMode = isRestockMode
    ? 'REPOSICION_TIENDA'
    : isQuoteMode
      ? 'COTIZACION'
      : (dispatchChannel === 'VENTA_RAPIDA_TIENDA' ? 'VENTA_RAPIDA' : 'VENTA');
  const activeDraftKey = buildNoteDraftKey(noteToEdit, activeDraftMode);

  const resetToFreshBlankNewNote = (modeOverride = null) => {
    const mode = modeOverride || initialNoteType || 'VENTA';
    const startAsRestock = mode === 'REPOSICION_TIENDA';
    const startAsQuote = mode === 'COTIZACION';
    const startAsQuickSale = mode === 'VENTA_RAPIDA';
    clearNoteDraft(buildNoteDraftKey(null, mode));
    clearNoteDraft(activeDraftKey);
    setDraftRestoredInfo(null);
    setLastDraftSavedTime('');
    setIsRestockMode(startAsRestock);
    setIsQuoteMode(startAsQuote);
    setDispatchChannel(startAsQuickSale ? 'VENTA_RAPIDA_TIENDA' : 'ALMACEN');
    setAllowPendingArrival(false);
    setRestockShift('MAÑANA');
    setSelectedCustomer(
      startAsRestock
        ? { id: null, name: 'REPOSICIÓN TIENDA CENTRAL', phone: '', address: 'TIENDA CENTRAL', code: 'INTERNO' }
        : startAsQuickSale
          ? { id: null, name: '', phone: '', address: 'EN TIENDA', code: 'TIENDA' }
          : (initialCustomer || null)
    );
    setCustomerSearch('');
    setIsCreatingCustomer(false);
    setNewCustomerName('');
    setNewCustomerPhone('');
    setNewCustomerAddress('');
    setNewCustomerLocationUrl('');
    const initialIso = defaultDate || getLocalDateIso();
    setDate(initialIso);
    setDeliveryDate(initialIso);
    setDueDate(initialIso);
    setOriginalEditItems([]);
    setLoadedUpdatedAt('');
    setConcurrentConflict(null);
    setMergeFeedback('');
    const activeCreator = getActiveSessionUserName();
    setSellerName(activeCreator);
    setDeliveryType(
      startAsRestock
        ? 'Reposición a Tienda'
        : startAsQuickSale
          ? 'Venta Rápida en Tienda (Mostrador)'
          : 'A su tienda'
    );
    setDestination(
      startAsRestock
        ? 'TIENDA CENTRAL'
        : startAsQuickSale
          ? 'EN TIENDA'
          : (initialCustomer?.address || '')
    );
    setDeliveryLocationUrl(initialCustomer?.store_location_url || '');
    setNotes('');
    setErrorMessage('');
    const firstRowId = Date.now();
    setItems([
      {
        id: firstRowId,
        product_id: null,
        sku: '',
        description: '',
        unit_med: 'UNI',
        sale_mode: startAsQuickSale ? 'UNIDAD' : 'CAJA',
        boxes_count: 1,
        units_per_box: 1,
        quantity: 1,
        unit_price: '',
        price_type: startAsQuickSale ? 'mayor' : 'caja',
        wholesale_price: 0,
        box_price: 0,
        special_price: 0,
        sale_price: 0,
        warehouse_source: startAsQuickSale ? 'TIENDA' : 'ALMACEN',
        stock_now: 0
      }
    ]);
    if (startAsQuickSale) {
      setFocusRowId(firstRowId);
    }
    setExistingPayments([]);
    setNewPayments([
      {
        tempId: Date.now() + 1,
        payment_method: 'POR EFECTIVO Y TRANSFERENCIA',
        amount: '',
        amount_cash: '',
        amount_qr: '',
        amount_discount: '',
        qr_account: 'CUENTA JAIME',
        payment_date: defaultDate || getLocalDateIso(),
        registered_by: activeCreator
      }
    ]);
  };

  // Fetch customers and reset/load form on open (with automatic localStorage draft recovery)
  useEffect(() => {
    if (!isOpen) {
      draftReadyRef.current = false;
      return undefined;
    }

    draftReadyRef.current = false;
    setLiveStockOverrides({});
    setQuickStockRowId(null);
    setQuickStockBoxes('1');
    setIsMultiPickerOpen(false);
    setDraftRestoredInfo(null);
    setPendingEditDraft(null);
    setLastDraftSavedTime('');

    if (noteToEdit) {
      const editingRestock = noteToEdit.note_type === 'REPOSICION_TIENDA';
      const editingQuote = noteToEdit.note_type === 'COTIZACION' || noteToEdit.status === 'COTIZACION';
      setIsRestockMode(editingRestock);
      setIsQuoteMode(editingQuote);
      setAllowPendingArrival(Boolean(noteToEdit.pending_stock_arrival));
      setRestockShift('MAÑANA');
      setSelectedCustomer({
        id: noteToEdit.customer_id,
        name: noteToEdit.customer_name || (editingRestock ? 'REPOSICIÓN TIENDA CENTRAL' : ''),
        phone: noteToEdit.customer_phone,
        address: noteToEdit.customer_address || (editingRestock ? 'TIENDA CENTRAL' : ''),
        store_location_url: noteToEdit.delivery_location_url
      });
      setDate(noteToEdit.date || getLocalDateIso());
      setDeliveryDate(noteToEdit.delivery_date || noteToEdit.date || getLocalDateIso());
      setDueDate(noteToEdit.due_date || noteToEdit.delivery_date || noteToEdit.date || getLocalDateIso());
      setOriginalEditItems(Array.isArray(noteToEdit.items) ? noteToEdit.items : []);
      setLoadedUpdatedAt(noteToEdit.updated_at || '');
      setConcurrentConflict(null);
      setMergeFeedback('');
      setSellerName(noteToEdit.seller_name || 'DANIEL');
      setDeliveryType(noteToEdit.delivery_type || 'A su tienda');
      setDestination(noteToEdit.delivery_destination || noteToEdit.customer_address || '');
      setDeliveryLocationUrl(noteToEdit.delivery_location_url || '');
      setNotes(noteToEdit.notes || '');
      setErrorMessage('');

      if (noteToEdit.items && noteToEdit.items.length > 0) {
        setItems(noteToEdit.items.map((it, idx) => ({
          id: it.id || Date.now() + idx,
          product_id: it.product_id,
          sku: it.sku || '',
          description: it.description || '',
          unit_med: it.unit_med || 'UNI',
          sale_mode: it.sale_mode || 'CAJA',
          boxes_count: it.boxes_count || 1,
          units_per_box: it.units_per_box || 1,
          quantity: it.quantity || 1,
          pieces_count: it.sale_mode === 'UNIDAD_SUELTA' ? Math.max(1, Math.round(Number(it.quantity || 0.5) * 12)) : 6,
          unit_price: it.unit_price || '',
          price_type: 'caja',
          wholesale_price: 0,
          box_price: 0,
          special_price: 0,
          sale_price: 0,
          warehouse_source: it.warehouse_source || 'ALMACEN',
          stock_now: 0
        })));
      } else {
        setItems([
          {
            id: Date.now(),
            product_id: null,
            sku: '',
            description: '',
            unit_med: 'UNI',
            sale_mode: 'CAJA',
            boxes_count: 1,
            units_per_box: 1,
            quantity: 1,
            unit_price: '',
            price_type: 'caja',
            wholesale_price: 0,
            box_price: 0,
            special_price: 0,
            sale_price: 0,
            warehouse_source: 'ALMACEN',
            stock_now: 0
          }
        ]);
      }

      if (noteToEdit.payments && Array.isArray(noteToEdit.payments)) {
        setExistingPayments(noteToEdit.payments);
      } else {
        setExistingPayments([]);
      }
      setNewPayments([]);

      const editDraft = readNoteDraft(buildNoteDraftKey(noteToEdit, null));
      if (editDraft) {
        setPendingEditDraft(editDraft);
      }

      if (noteToEdit.id) {
        fetch(`/api/sales-notes/${noteToEdit.id}`)
          .then(res => res.json())
          .then(res => {
            if (res.success && res.data) {
              if (res.data.payments && Array.isArray(res.data.payments)) {
                setExistingPayments(res.data.payments);
              }
              if (res.data.delivery_date) {
                setDeliveryDate(res.data.delivery_date);
              }
              if (res.data.updated_at) {
                setLoadedUpdatedAt(res.data.updated_at);
              }
              if (res.data.items && res.data.items.length > 0) {
                setOriginalEditItems(res.data.items);
                setItems(res.data.items.map((it, idx) => ({
                  id: it.id || Date.now() + idx,
                  product_id: it.product_id,
                  sku: it.sku || '',
                  description: it.description || '',
                  unit_med: it.unit_med || 'UNI',
                  sale_mode: it.sale_mode || 'CAJA',
                  boxes_count: it.boxes_count || 1,
                  units_per_box: it.units_per_box || 1,
                  quantity: it.quantity || 1,
                  pieces_count: it.sale_mode === 'UNIDAD_SUELTA' ? Math.max(1, Math.round(Number(it.quantity || 0.5) * 12)) : 6,
                  unit_price: it.unit_price || '',
                  price_type: 'caja',
                  wholesale_price: 0,
                  box_price: 0,
                  special_price: 0,
                  sale_price: 0,
                  warehouse_source: it.warehouse_source || 'ALMACEN',
                  stock_now: it.current_stock_now || 0
                })));
              }
            }
          })
          .catch(err => console.error('Error fetching note details:', err));
      }
    } else {
      const openMode = initialNoteType || 'VENTA';
      const openKey = buildNoteDraftKey(null, openMode);
      const savedDraft = readNoteDraft(openKey);

      if (savedDraft) {
        const draftIsRestock = Boolean(savedDraft.isRestockMode);
        const draftIsQuote = Boolean(savedDraft.isQuoteMode);
        setIsRestockMode(draftIsRestock);
        setIsQuoteMode(draftIsQuote);
        setDispatchChannel(savedDraft.dispatchChannel || 'ALMACEN');
        setAllowPendingArrival(false);
        setRestockShift(savedDraft.restockShift || 'MAÑANA');
        setSelectedCustomer(
          savedDraft.selectedCustomer || (
            draftIsRestock
              ? { id: null, name: 'REPOSICIÓN TIENDA CENTRAL', phone: '', address: 'TIENDA CENTRAL', code: 'INTERNO' }
              : null
          )
        );
        setCustomerSearch('');
        setIsCreatingCustomer(false);
        const fallbackIso = defaultDate || getLocalDateIso();
        setDate(savedDraft.date || fallbackIso);
        setDeliveryDate(savedDraft.deliveryDate || savedDraft.date || fallbackIso);
        setDueDate(savedDraft.dueDate || savedDraft.deliveryDate || fallbackIso);
        setOriginalEditItems([]);
        setLoadedUpdatedAt('');
        setConcurrentConflict(null);
        setMergeFeedback('');
        setSellerName(savedDraft.sellerName || getActiveSessionUserName());
        setDeliveryType(savedDraft.deliveryType || (draftIsRestock ? 'Reposición a Tienda' : 'A su tienda'));
        setDestination(savedDraft.destination || '');
        setDeliveryLocationUrl(savedDraft.deliveryLocationUrl || '');
        setNotes(savedDraft.notes || '');
        setErrorMessage('');
        setItems(Array.isArray(savedDraft.items) && savedDraft.items.length > 0 ? savedDraft.items : []);
        setExistingPayments([]);
        setNewPayments(Array.isArray(savedDraft.newPayments) ? savedDraft.newPayments : []);
        const clock = formatDraftClock(savedDraft.savedAt);
        setDraftRestoredInfo({ count: savedDraft.validCount, time: clock, key: openKey });
        setLastDraftSavedTime(clock);
      } else {
        const startAsRestock = initialNoteType === 'REPOSICION_TIENDA';
        const startAsQuote = initialNoteType === 'COTIZACION';
        const startAsQuickSale = initialNoteType === 'VENTA_RAPIDA';
        setIsRestockMode(startAsRestock);
        setIsQuoteMode(startAsQuote);
        setDispatchChannel(startAsQuickSale ? 'VENTA_RAPIDA_TIENDA' : 'ALMACEN');
        setAllowPendingArrival(false);
        setRestockShift('MAÑANA');
        setSelectedCustomer(
          startAsRestock
            ? { id: null, name: 'REPOSICIÓN TIENDA CENTRAL', phone: '', address: 'TIENDA CENTRAL', code: 'INTERNO' }
            : startAsQuickSale
              ? { id: null, name: '', phone: '', address: 'EN TIENDA', code: 'TIENDA' }
              : (initialCustomer || null)
        );
        setCustomerSearch('');
        setIsCreatingCustomer(false);
        setNewCustomerName('');
        setNewCustomerPhone('');
        setNewCustomerAddress('');
        setNewCustomerLocationUrl('');
        const initialIso = defaultDate || getLocalDateIso();
        setDate(initialIso);
        setDeliveryDate(initialIso);
        setDueDate(initialIso);
        setOriginalEditItems([]);
        setLoadedUpdatedAt('');
        setConcurrentConflict(null);
        setMergeFeedback('');
        const activeCreator = getActiveSessionUserName();
        setSellerName(activeCreator);
        setDeliveryType(
          startAsRestock
            ? 'Reposición a Tienda'
            : startAsQuickSale
              ? 'Venta Rápida en Tienda (Mostrador)'
              : 'A su tienda'
        );
        setDestination(
          startAsRestock
            ? 'TIENDA CENTRAL'
            : startAsQuickSale
              ? 'EN TIENDA'
              : (initialCustomer?.address || '')
        );
        setDeliveryLocationUrl(initialCustomer?.store_location_url || '');
        setNotes('');
        setErrorMessage('');
        const firstRowId = Date.now();
        setItems([
          {
            id: firstRowId,
            product_id: null,
            sku: '',
            description: '',
            unit_med: 'UNI',
            sale_mode: startAsQuickSale ? 'UNIDAD' : 'CAJA',
            boxes_count: 1,
            units_per_box: 1,
            quantity: 1,
            unit_price: '',
            price_type: startAsQuickSale ? 'mayor' : 'caja',
            wholesale_price: 0,
            box_price: 0,
            special_price: 0,
            sale_price: 0,
            warehouse_source: startAsQuickSale ? 'TIENDA' : 'ALMACEN',
            stock_now: 0
          }
        ]);
        if (startAsQuickSale) {
          setFocusRowId(firstRowId);
        }
        setExistingPayments([]);
        setNewPayments([
          {
            tempId: Date.now() + 1,
            payment_method: 'POR EFECTIVO Y TRANSFERENCIA',
            amount: '',
            amount_cash: '',
            amount_qr: '',
            amount_discount: '',
            qr_account: 'CUENTA JAIME',
            payment_date: defaultDate || getLocalDateIso(),
            registered_by: activeCreator
          }
        ]);
      }
    }

    const readyTimer = setTimeout(() => {
      draftReadyRef.current = true;
    }, 150);

    fetch('/api/customers')
      .then(res => res.json())
      .then(res => {
        if (res.success && res.data) {
          setCustomers(res.data);
        }
      })
      .catch(err => console.error('Error fetching customers:', err));

    return () => clearTimeout(readyTimer);
  }, [isOpen, noteToEdit, initialNoteType, initialCustomer, defaultDate]);

  // Auto-guardado en vivo del borrador en este equipo (protege contra F5, cortes de internet o cierres accidentales)
  useEffect(() => {
    if (!isOpen || !draftReadyRef.current || isSubmitting) return;
    if (pendingEditDraft) return;

    const filledItems = items.filter(it => it && (it.product_id || String(it.sku || '').trim() || String(it.description || '').trim()));
    if (filledItems.length === 0) return;

    const now = Date.now();
    try {
      const snapshot = {
        savedAt: now,
        isRestockMode,
        isQuoteMode,
        dispatchChannel,
        restockShift,
        selectedCustomer,
        date,
        deliveryDate,
        dueDate,
        sellerName,
        deliveryType,
        destination,
        deliveryLocationUrl,
        notes,
        items,
        newPayments
      };
      localStorage.setItem(activeDraftKey, JSON.stringify(snapshot));
      setLastDraftSavedTime(formatDraftClock(now));
    } catch {
      // ignore quota errors
    }
  }, [
    isOpen,
    isSubmitting,
    pendingEditDraft,
    activeDraftKey,
    isRestockMode,
    isQuoteMode,
    dispatchChannel,
    restockShift,
    selectedCustomer,
    date,
    deliveryDate,
    dueDate,
    sellerName,
    deliveryType,
    destination,
    deliveryLocationUrl,
    notes,
    items,
    newPayments
  ]);

  // Alerta del navegador si intentan recargar (F5) o cerrar la pestaña con productos sin guardar
  useEffect(() => {
    if (!isOpen) return undefined;
    const hasUnsavedProducts = items.some(it => it && (it.product_id || String(it.sku || '').trim() || String(it.description || '').trim()));
    if (!hasUnsavedProducts) return undefined;

    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isOpen, items]);

  // Filter customers for Step 1
  const filteredCustomers = useMemo(() => {
    const term = customerSearch.trim().toLowerCase();
    if (!term) {
      return customers.slice(0, 15);
    }
    const words = term.split(/\s+/);
    return customers.filter(c => {
      const name = (c.name || '').toLowerCase();
      const code = (c.code || '').toLowerCase();
      const phone = (c.phone || '').toLowerCase();
      const address = (c.address || '').toLowerCase();
      const full = `${code} ${name} ${phone} ${address}`;
      return words.every(w => full.includes(w));
    }).slice(0, 30);
  }, [customers, customerSearch]);

  // Direct selection of an existing customer
  const handleSelectCustomer = (cust) => {
    setSelectedCustomer(cust);
    setDestination(cust.address || '');
    setDeliveryLocationUrl(cust.store_location_url || '');
    setErrorMessage('');
  };

  // Create new customer inline and directly lock into this note
  const handleCreateAndSelectCustomer = async (e) => {
    e?.preventDefault();
    if (!newCustomerName.trim()) {
      setErrorMessage('Por favor ingrese el nombre del nuevo cliente.');
      return;
    }

    setIsSavingCustomer(true);
    setErrorMessage('');
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCustomerName.trim().toUpperCase(),
          phone: newCustomerPhone.trim(),
          address: newCustomerAddress.trim(),
          city: 'Cochabamba',
          store_location_url: newCustomerLocationUrl.trim(),
          notes: 'Registrado desde Nueva Nota de Venta'
        })
      }).then(r => r.json());

      if (!res.success) {
        throw new Error(res.error || 'Error al guardar nuevo cliente');
      }

      const created = res.data;
      setCustomers(prev => [created, ...prev]);
      setSelectedCustomer(created);
      setDestination(created.address || '');
      setDeliveryLocationUrl(created.store_location_url || '');
      setIsCreatingCustomer(false);
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNewCustomerAddress('');
      setNewCustomerLocationUrl('');
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsSavingCustomer(false);
    }
  };

  // Add Item row (y enfocar automáticamente el buscador de código SKU de la nueva fila)
  const handleAddItem = () => {
    const isStoreQuick = dispatchChannel === 'VENTA_RAPIDA_TIENDA';
    const newRowId = Date.now() + Math.random();
    setItems(prev => [
      ...prev,
      {
        id: newRowId,
        product_id: null,
        sku: '',
        description: '',
        unit_med: 'UNI',
        sale_mode: isStoreQuick ? 'UNIDAD' : 'CAJA',
        boxes_count: 1,
        units_per_box: 1,
        quantity: 1,
        pieces_count: 6,
        unit_price: '',
        price_type: isStoreQuick ? 'mayor' : 'caja',
        wholesale_price: 0,
        box_price: 0,
        special_price: 0,
        sale_price: 0,
        warehouse_source: isStoreQuick ? 'TIENDA' : 'ALMACEN',
        stock_now: 0
      }
    ]);
    setFocusRowId(newRowId);
  };

  // Cargar múltiples productos seleccionados de golpe desde el selector múltiple
  const handleAddMultipleProducts = (selectedBatch = []) => {
    if (!Array.isArray(selectedBatch) || selectedBatch.length === 0) return;
    const isStoreQuick = dispatchChannel === 'VENTA_RAPIDA_TIENDA';
    const baseTs = Date.now();
    const newRows = selectedBatch.map((entry, idx) => {
      const prod = entry.product;
      const upb = prod.units_per_box || 1;
      const prodIsDozen = isDozenUnit(prod.unit);
      const safeMode = (!prodIsDozen && entry.sale_mode === 'UNIDAD_SUELTA') ? 'UNIDAD' : entry.sale_mode;
      const cleanBoxes = safeMode === 'CAJA'
        ? Math.max(0.01, Math.round((parseFloat(entry.boxes_count || 1) || 1) * 100) / 100)
        : 1;
      return {
        id: baseTs + idx + Math.random(),
        product_id: prod.id,
        sku: prod.sku,
        description: prod.name,
        unit_med: prod.unit || 'UNI',
        sale_mode: safeMode,
        boxes_count: cleanBoxes,
        units_per_box: upb,
        quantity: safeMode === 'CAJA' ? Math.round(cleanBoxes * upb * 10000) / 10000 : (entry.quantity || 1),
        pieces_count: safeMode === 'UNIDAD_SUELTA' ? (entry.pieces_count || 6) : 6,
        unit_price: isRestockMode ? 0 : (entry.unit_price ?? ''),
        price_type: entry.price_type || 'caja',
        wholesale_price: prod.wholesale_price || 0,
        box_price: prod.box_price || 0,
        special_price: prod.special_price || 0,
        sale_price: prod.sale_price || 0,
        warehouse_source: isStoreQuick ? 'TIENDA' : 'ALMACEN',
        stock_now: prod.current_stock || 0
      };
    });

    setItems(prev => {
      const hasOnlyBlankRow =
        prev.length === 1 && !prev[0].product_id && !String(prev[0].sku || '').trim() && !String(prev[0].description || '').trim();
      const combined = hasOnlyBlankRow ? newRows : [...prev, ...newRows];
      return isRestockMode ? sortRestockItemsByBrand(combined, products) : combined;
    });
    setMergeFeedback(
      isRestockMode
        ? `Se cargaron ${newRows.length} producto${newRows.length === 1 ? '' : 's'} ordenados por marca (UYUS → TOTAL → AQUASTRONG...) y alfabéticamente.`
        : `Se cargaron ${newRows.length} producto${newRows.length === 1 ? '' : 's'} de golpe a la lista.`
    );
  };

  // Remove Item row
  const handleRemoveItem = (id) => {
    setItems(prev => (prev.length > 1 ? prev.filter(it => it.id !== id) : prev));
  };

  // Unir fila repetida sumando su cantidad a la primera aparición del mismo código
  const handleMergeDuplicateRow = (sourceRowId, targetRowId) => {
    setItems(prev => {
      const src = prev.find(it => it.id === sourceRowId);
      const tgt = prev.find(it => it.id === targetRowId);
      if (!src || !tgt) return prev;

      const updated = prev
        .map(it => {
          if (it.id !== targetRowId) return it;
          if (it.sale_mode === 'CAJA' && src.sale_mode === 'CAJA') {
            const combinedBoxes = Math.max(0.01, Math.round(((parseFloat(it.boxes_count || 0) || 0) + (parseFloat(src.boxes_count || 0) || 0)) * 100) / 100);
            return { ...it, boxes_count: combinedBoxes };
          }
          if (it.sale_mode === 'UNIDAD_SUELTA' && src.sale_mode === 'UNIDAD_SUELTA') {
            const combinedPieces = Math.round((parseFloat(it.pieces_count || 0) + parseFloat(src.pieces_count || 0)) * 100) / 100;
            return {
              ...it,
              pieces_count: combinedPieces,
              quantity: Math.round((combinedPieces / 12) * 10000) / 10000
            };
          }
          const combinedQty = Math.round((getRowEffectiveQty(it) + getRowEffectiveQty(src)) * 10000) / 10000;
          return {
            ...it,
            sale_mode: 'UNIDAD',
            quantity: combinedQty
          };
        })
        .filter(it => it.id !== sourceRowId);

      return updated.length > 0 ? updated : prev;
    });
    setMergeFeedback('Cantidad sumada y fila duplicada unificada correctamente.');
  };

  // Detección en tiempo real de códigos (SKU) repetidos dentro de la lista actual
  const { duplicateRowMap, duplicateSummarySkus } = useMemo(() => {
    const groups = new Map();
    items.forEach((it, idx) => {
      const skuClean = String(it.sku || '').trim().toUpperCase();
      const key = it.product_id ? `pid:${it.product_id}` : (skuClean ? `sku:${skuClean}` : null);
      if (!key) return;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ rowId: it.id, rowNum: idx + 1, sku: skuClean || it.description || 'PRODUCTO' });
    });

    const rowMap = {};
    const summarySkus = [];
    for (const entries of groups.values()) {
      if (entries.length > 1) {
        summarySkus.push(entries[0].sku);
        const first = entries[0];
        entries.forEach((entry, pos) => {
          rowMap[entry.rowId] = {
            count: entries.length,
            isFirst: pos === 0,
            firstRowId: first.rowId,
            firstRowNum: first.rowNum,
            otherRowNums: entries.filter(e => e.rowId !== entry.rowId).map(e => e.rowNum)
          };
        });
      }
    }
    return { duplicateRowMap: rowMap, duplicateSummarySkus: summarySkus };
  }, [items]);

  // Helper para mapear qué productos ya están en OTRAS filas (para marcar "YA EN FILA #X" en el buscador)
  const getExistingMapExcludingRow = (excludeRowId) => {
    const map = {};
    items.forEach((it, idx) => {
      if (it.id === excludeRowId) return;
      if (it.product_id && !map[`pid:${it.product_id}`]) {
        map[`pid:${it.product_id}`] = idx + 1;
      }
      const skuClean = String(it.sku || '').trim().toUpperCase();
      if (skuClean && !map[`sku:${skuClean}`]) {
        map[`sku:${skuClean}`] = idx + 1;
      }
    });
    return map;
  };

  // Fusionar inteligentemente cuando 2 personas editaron la misma nota/reposición al mismo tiempo
  const handleMergeConcurrentChanges = () => {
    if (!concurrentConflict?.latestNote) return;
    const latest = concurrentConflict.latestNote;
    const origIds = new Set((originalEditItems || []).map(oi => oi.id).filter(Boolean));
    const latestDbItems = (latest.items || []).map((it, idx) => ({
      id: it.id || Date.now() + idx,
      product_id: it.product_id,
      sku: it.sku || '',
      description: it.description || '',
      unit_med: it.unit_med || 'UNI',
      sale_mode: it.sale_mode || 'CAJA',
      boxes_count: it.boxes_count || 1,
      units_per_box: it.units_per_box || 1,
      quantity: it.quantity || 1,
      pieces_count: it.sale_mode === 'UNIDAD_SUELTA' ? Math.max(1, Math.round(Number(it.quantity || 0.5) * 12)) : 6,
      unit_price: it.unit_price || '',
      price_type: 'caja',
      wholesale_price: 0,
      box_price: 0,
      special_price: 0,
      sale_price: 0,
      warehouse_source: it.warehouse_source || 'ALMACEN',
      stock_now: it.current_stock_now || 0
    }));

    // Conservar los productos NUEVOS que agregó este usuario mientras el otro guardaba
    const myNewlyAdded = items.filter(it => (it.product_id || it.sku || it.description) && !origIds.has(it.id));
    const mergedList = [
      ...latestDbItems,
      ...myNewlyAdded.map((it, idx) => ({ ...it, id: Date.now() + 500 + idx }))
    ];

    setItems(mergedList.length > 0 ? mergedList : latestDbItems);
    setOriginalEditItems(latest.items || []);
    if (Array.isArray(latest.payments)) {
      setExistingPayments(latest.payments);
    }
    setLoadedUpdatedAt(latest.updated_at || '');
    setConcurrentConflict(null);
    setErrorMessage('');
    setMergeFeedback(
      `Listas combinadas (${latestDbItems.length} productos guardados por el otro usuario + ${myNewlyAdded.length} agregados por ti). Revisa si quedó algún código repetido y presiona Guardar.`
    );
  };

  const handleReloadLatestNote = () => {
    if (!concurrentConflict?.latestNote) return;
    const latest = concurrentConflict.latestNote;
    const latestDbItems = (latest.items || []).map((it, idx) => ({
      id: it.id || Date.now() + idx,
      product_id: it.product_id,
      sku: it.sku || '',
      description: it.description || '',
      unit_med: it.unit_med || 'UNI',
      sale_mode: it.sale_mode || 'CAJA',
      boxes_count: it.boxes_count || 1,
      units_per_box: it.units_per_box || 1,
      quantity: it.quantity || 1,
      pieces_count: it.sale_mode === 'UNIDAD_SUELTA' ? Math.max(1, Math.round(Number(it.quantity || 0.5) * 12)) : 6,
      unit_price: it.unit_price || '',
      price_type: 'caja',
      wholesale_price: 0,
      box_price: 0,
      special_price: 0,
      sale_price: 0,
      warehouse_source: it.warehouse_source || 'ALMACEN',
      stock_now: it.current_stock_now || 0
    }));
    if (latestDbItems.length > 0) setItems(latestDbItems);
    setOriginalEditItems(latest.items || []);
    if (Array.isArray(latest.payments)) setExistingPayments(latest.payments);
    setLoadedUpdatedAt(latest.updated_at || '');
    setConcurrentConflict(null);
    setErrorMessage('');
    setMergeFeedback('Lista actualizada a la última versión guardada en el servidor.');
  };

  // Select product for a row
  const handleSelectProduct = (itemId, prod) => {
    if (!prod) return;

    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it;
      const upb = prod.units_per_box || 1;
      
      let price = 0;
      let priceType = 'mayor';

      if (it.sale_mode === 'CAJA') {
        if (prod.box_price && prod.box_price > 0) {
          price = prod.box_price;
          priceType = 'caja';
        } else if (prod.wholesale_price && prod.wholesale_price > 0) {
          price = prod.wholesale_price;
          priceType = 'mayor';
        } else {
          price = prod.sale_price || 0;
          priceType = 'manual';
        }
      } else {
        if (prod.wholesale_price && prod.wholesale_price > 0) {
          price = prod.wholesale_price;
          priceType = 'mayor';
        } else if (prod.sale_price && prod.sale_price > 0) {
          price = prod.sale_price;
          priceType = 'manual';
        } else {
          price = prod.box_price || 0;
          priceType = 'caja';
        }
      }

      const prodIsDozen = isDozenUnit(prod.unit);
      const safeMode = (!prodIsDozen && it.sale_mode === 'UNIDAD_SUELTA') ? 'UNIDAD' : it.sale_mode;

      return {
        ...it,
        product_id: prod.id,
        sku: prod.sku,
        description: prod.name,
        unit_med: prod.unit || 'UNI',
        sale_mode: safeMode,
        units_per_box: upb,
        pieces_count: it.pieces_count || 6,
        unit_price: price,
        price_type: priceType,
        wholesale_price: prod.wholesale_price || 0,
        box_price: prod.box_price || 0,
        special_price: prod.special_price || 0,
        sale_price: prod.sale_price || 0,
        stock_now: prod.current_stock
      };
    }));

    // Al elegir un producto, mover el foco directo al campo de Cajas/Cantidad para mantener el ritmo rápido
    setTimeout(() => {
      const qtyEl = qtyInputRefs.current[itemId];
      if (qtyEl) {
        qtyEl.focus();
        qtyEl.select?.();
      }
    }, 50);
  };

  // Clear product from row to search again
  const handleClearProduct = (itemId) => {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it;
      return {
        ...it,
        product_id: null,
        sku: '',
        description: '',
        unit_price: '',
        price_type: 'caja',
        wholesale_price: 0,
        box_price: 0,
        special_price: 0,
        sale_price: 0,
        stock_now: 0
      };
    }));
  };

  // Toggle sale mode and adjust price smartly
  const handleSaleModeChange = (itemId, newMode) => {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it;
      let newPrice = it.unit_price;
      let newPriceType = it.price_type;

      if (newMode === 'CAJA' && it.box_price > 0) {
        newPrice = it.box_price;
        newPriceType = 'caja';
      } else if ((newMode === 'UNIDAD' || newMode === 'UNIDAD_SUELTA') && it.wholesale_price > 0) {
        newPrice = it.wholesale_price;
        newPriceType = 'mayor';
      }

      return {
        ...it,
        sale_mode: newMode,
        pieces_count: newMode === 'UNIDAD_SUELTA' ? (it.pieces_count || 6) : it.pieces_count,
        unit_price: newPrice,
        price_type: newPriceType
      };
    }));
  };

  // Update Item field (supports single field or multiple updates object)
  const handleUpdateItem = (id, fieldOrUpdates, value) => {
    setItems(prev => prev.map(it => {
      if (it.id !== id) return it;
      if (typeof fieldOrUpdates === 'object' && fieldOrUpdates !== null) {
        return { ...it, ...fieldOrUpdates };
      }
      return { ...it, [fieldOrUpdates]: value };
    }));
  };

  // Add New Payment row (Always Mixed / Direct Efectivo + QR)
  const handleAddNewPayment = () => {
    let activeSessionName = sellerName || 'ENCARGADO EN TURNO';
    try {
      const savedAuth = localStorage.getItem('siscontrol_auth_session');
      if (savedAuth) {
        const parsed = JSON.parse(savedAuth);
        if (parsed?.user?.name) activeSessionName = parsed.user.name.toUpperCase();
      } else {
        const savedActive = localStorage.getItem('siscontrol_active_user');
        if (savedActive) {
          const parsed = JSON.parse(savedActive);
          if (parsed?.name) activeSessionName = parsed.name.toUpperCase();
        }
      }
    } catch (e) {
      // ignore
    }

    setNewPayments(prev => [
      ...prev,
      {
        tempId: Date.now() + Math.random(),
        payment_method: 'POR EFECTIVO Y TRANSFERENCIA',
        amount: '',
        amount_cash: '',
        amount_qr: '',
        amount_discount: '',
        qr_account: 'CUENTA JAIME',
        payment_date: new Date().toISOString().split('T')[0],
        registered_by: activeSessionName
      }
    ]);
  };

  const handleRemoveNewPayment = (tempId) => {
    setNewPayments(prev => prev.filter(p => p.tempId !== tempId));
  };

  const handleUpdateNewPayment = (tempId, field, value) => {
    setNewPayments(prev => prev.map(p => {
      if (p.tempId !== tempId) return p;
      return { ...p, [field]: value };
    }));
  };

  // Delete existing payment from database with recalculation
  const handleDeleteExistingPayment = async (payment) => {
    if (!noteToEdit?.id || !payment?.id) return;
    const confirmMsg = `¿Deseas anular y eliminar este abono de Bs ${Number(payment.amount).toFixed(2)}?\n\n• Cobrado por: ${payment.registered_by || 'DANIEL'}\n• Modalidad: ${payment.payment_method}\n• Fecha: ${payment.payment_date}\n\nEl saldo de la nota será recalculado automáticamente.`;
    if (!window.confirm(confirmMsg)) return;

    setIsDeletingPayment(true);
    try {
      const res = await fetch(`/api/sales-notes/${noteToEdit.id}/payments/${payment.id}`, {
        method: 'DELETE'
      }).then(r => r.json());

      if (!res.success) {
        throw new Error(res.error || 'Error al eliminar abono');
      }

      setExistingPayments(prev => prev.filter(p => p.id !== payment.id));
      if (onNoteUpdated) {
        onNoteUpdated(res.data);
      }
    } catch (err) {
      alert(`Error al eliminar abono: ${err.message}`);
    } finally {
      setIsDeletingPayment(false);
    }
  };

  // Calculate totals
  let totalBoxes = 0;
  let totalUnits = 0;
  let totalAmount = 0;

  items.forEach(it => {
    const isBox = it.sale_mode === 'CAJA';
    const price = parseFloat(it.unit_price) || 0;
    const effQty = getRowEffectiveQty(it);
    if (isBox) {
      totalBoxes = Math.round((totalBoxes + Math.max(0, parseFloat(it.boxes_count || 0) || 0)) * 100) / 100;
    }
    totalUnits = Math.round((totalUnits + effQty) * 10000) / 10000;
    totalAmount = Math.round((totalAmount + effQty * price) * 100) / 100;
  });

  // Al editar una nota de venta pendiente de entrega, descontamos su propio apartado previo para no bloquearse a sí misma
  const ownCommittedMap = useMemo(() => {
    const map = {};
    if (
      !noteToEdit ||
      isRestockMode ||
      isQuoteMode ||
      noteToEdit.stock_deducted === 1 ||
      noteToEdit.delivery_status === 'ENTREGADO' ||
      noteToEdit.status === 'ANULADO'
    ) {
      return map;
    }
    for (const oi of originalEditItems) {
      if (!oi.product_id) continue;
      if (String(oi.warehouse_source || 'ALMACEN').toUpperCase() === 'TIENDA') continue;
      const q = Number(oi.quantity || 0);
      if (q > 0) {
        map[oi.product_id] = Math.round(((map[oi.product_id] || 0) + q) * 10000) / 10000;
      }
    }
    return map;
  }, [noteToEdit, isRestockMode, isQuoteMode, originalEditItems]);

  // Smart Stock Validation: Valida estrictamente contra Stock LIBRE de Almacén (Ventas del Día Y Reposición a Tienda)
  const { stockShortages, shortageByProductId } = useMemo(() => {
    if (isQuoteMode || dispatchChannel === 'VENTA_RAPIDA_TIENDA') {
      return { stockShortages: [], shortageByProductId: {} };
    }

    const requestedMap = new Map();
    const metaMap = new Map();

    for (const it of items) {
      if (!it.product_id) continue;
      if (!isRestockMode && String(it.warehouse_source || 'ALMACEN').toUpperCase() === 'TIENDA') continue;
      const qtyUnits = getRowEffectiveQty(it);
      requestedMap.set(it.product_id, Math.round(((requestedMap.get(it.product_id) || 0) + qtyUnits) * 10000) / 10000);
      if (!metaMap.has(it.product_id)) {
        const prodFromCatalog = products.find(p => p.id === it.product_id);
        const rawStock = liveStockOverrides[it.product_id] !== undefined
          ? Number(liveStockOverrides[it.product_id])
          : (prodFromCatalog ? Number(prodFromCatalog.current_stock || 0) : Number(it.stock_now || 0));
        const rawCommitted = Number(prodFromCatalog?.committed_delivery_units || 0);
        const ownCommitted = Number(ownCommittedMap[it.product_id] || 0);
        const otherCommitted = Math.round(Math.max(0, rawCommitted - ownCommitted) * 10000) / 10000;
        const availFree = Math.round(Math.max(0, rawStock - otherCommitted) * 10000) / 10000;
        metaMap.set(it.product_id, {
          product_id: it.product_id,
          sku: it.sku,
          description: it.description,
          unit_med: it.unit_med || prodFromCatalog?.unit || 'UNI',
          physical: Math.max(0, rawStock),
          committed: otherCommitted,
          available: availFree,
          units_per_box: parseFloat(it.units_per_box || prodFromCatalog?.units_per_box || 1) || 1
        });
      }
    }

    const list = [];
    const byId = {};
    for (const [pid, reqQty] of requestedMap.entries()) {
      const m = metaMap.get(pid);
      if (m && reqQty > m.available + 0.0001) {
        const entry = { ...m, requested: reqQty, missing: Math.round((reqQty - m.available) * 10000) / 10000 };
        list.push(entry);
        byId[pid] = entry;
      }
    }
    return { stockShortages: list, shortageByProductId: byId };
  }, [items, products, liveStockOverrides, ownCommittedMap, isRestockMode, isQuoteMode, dispatchChannel]);

  const handleQuickStockIn = async (item) => {
    if (!item?.product_id) return;
    const boxes = parseInt(quickStockBoxes, 10);
    if (!Number.isFinite(boxes) || boxes <= 0) {
      setErrorMessage('Ingresa una cantidad válida de cajas para el ingreso rápido.');
      return;
    }

    setIsSavingQuickStock(true);
    setErrorMessage('');
    try {
      const res = await fetch(`/api/products/${item.product_id}/quick-stock-in`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boxes_count: boxes,
          units_per_box: parseInt(item.units_per_box || 1, 10),
          notes: `Ingreso rápido desde Nota (${boxes} cj)`
        })
      }).then(r => r.json());

      if (!res.success || !res.data) {
        setErrorMessage(res.error || 'No se pudo registrar el ingreso rápido');
      } else {
        const newStock = Number(res.data.current_stock || 0);
        setLiveStockOverrides(prev => ({ ...prev, [item.product_id]: newStock }));
        setItems(prev => prev.map(row => row.product_id === item.product_id ? { ...row, stock_now: newStock } : row));
        setQuickStockRowId(null);
        setQuickStockBoxes('1');
        onStockQuickAdded && onStockQuickAdded();
      }
    } catch (err) {
      setErrorMessage('Error de conexión: ' + err.message);
    } finally {
      setIsSavingQuickStock(false);
    }
  };

  const existingPaidSum = existingPayments.reduce((acc, p) => acc + (parseFloat(p.amount) || 0), 0);
  const newPaidSum = newPayments.reduce((acc, p) => {
    const c = parseFloat(p.amount_cash) || 0;
    const q = parseFloat(p.amount_qr) || 0;
    const d = parseFloat(p.amount_discount) || 0;
    const splitSum = c + q + d;
    if (splitSum > 0 || p.payment_method === 'POR EFECTIVO Y TRANSFERENCIA') {
      return acc + splitSum;
    }
    return acc + (parseFloat(p.amount) || 0);
  }, 0);
  const totalPaid = existingPaidSum + newPaidSum;
  const balanceDue = Math.max(0, totalAmount - totalPaid);

  const isCredit = Boolean(dueDate && dueDate > date && balanceDue > 0);
  let noteStatusLabel = 'PENDIENTE';
  let noteStatusColor = '#fbbf24';
  let noteStatusBg = 'rgba(245, 158, 11, 0.15)';
  let noteStatusBorder = 'rgba(245, 158, 11, 0.35)';

  if (balanceDue <= 0) {
    noteStatusLabel = 'CANCELADO / PAGADO';
    noteStatusColor = '#34d399';
    noteStatusBg = 'rgba(16, 185, 129, 0.15)';
    noteStatusBorder = 'rgba(16, 185, 129, 0.35)';
  } else if (isCredit) {
    const dueParts = (dueDate || '').split('-');
    const dueShort = dueParts.length === 3 ? `${dueParts[2]}/${dueParts[1]}` : dueDate;
    noteStatusLabel = `CRÉDITO (Vence ${dueShort})`;
    noteStatusColor = '#818cf8';
    noteStatusBg = 'rgba(99, 102, 241, 0.15)';
    noteStatusBorder = 'rgba(99, 102, 241, 0.35)';
  }

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedCustomer) {
      setErrorMessage('Por favor selecciona o crea un cliente primero.');
      return;
    }

    const custName = (selectedCustomer.name || '').trim() || (dispatchChannel === 'VENTA_RAPIDA_TIENDA' ? 'CLIENTE EN TIENDA' : 'CLIENTE GENERAL');
    const custPhone = selectedCustomer.phone || '';
    const custAddress = dispatchChannel === 'VENTA_RAPIDA_TIENDA' ? 'EN TIENDA' : (selectedCustomer.address || '');
    const finalCustId = selectedCustomer.id;

    // Validate items
    const validItems = items.filter(it => it.sku || it.description);
    if (validItems.length === 0) {
      setErrorMessage(isRestockMode ? 'Debe agregar al menos un producto al pedido de reposición.' : 'Debe agregar al menos un producto a la nota de venta.');
      return;
    }

    if (!isRestockMode) {
      for (const it of validItems) {
        if (!it.unit_price || parseFloat(it.unit_price) <= 0) {
          setErrorMessage(`El precio para "${it.description || it.sku}" debe ser mayor a 0.`);
          return;
        }
      }
    }

    // Validación estricta de Stock antes de enviar (Aplica a Orden del Día / Notas de Venta Y Reposiciones; Cotizaciones no bloquean)
    if (!isQuoteMode && stockShortages.length > 0) {
      const detail = stockShortages
        .map(s => {
          const uLbl = isDozenUnit(s.unit_med) ? 'DOC' : 'u.';
          return `${s.sku}: pides ${s.requested} ${uLbl}, solo hay ${s.available} ${uLbl} disponibles`;
        })
        .join(' | ');
      setErrorMessage(`No se puede crear el pedido por falta de stock: ${detail}. Ajusta las cantidades o carga stock primero.`);
      return;
    }

    const finalItemsToSend = isRestockMode ? sortRestockItemsByBrand(validItems, products) : validItems;

    setIsSubmitting(true);
    try {
      // Submit note
      const isQuickStoreSale = !isRestockMode && !isQuoteMode && dispatchChannel === 'VENTA_RAPIDA_TIENDA';
      const isStoreToWarehouse = !isRestockMode && !isQuoteMode && dispatchChannel === 'TIENDA_A_ALMACEN';
      const resolvedDeliveryType = isRestockMode
        ? 'Reposición a Tienda'
        : isQuoteMode
          ? 'Cotización / Proforma'
          : isQuickStoreSale
            ? 'Venta Rápida en Tienda (Mostrador)'
            : isStoreToWarehouse
              ? 'Enviado desde Tienda (Cargar en Almacén)'
              : (deliveryType || 'A su tienda');

      const payload = {
        note_type: isRestockMode ? 'REPOSICION_TIENDA' : (isQuoteMode ? 'COTIZACION' : 'VENTA'),
        dispatch_channel: isQuoteMode ? 'COTIZACION' : dispatchChannel,
        delivery_status: isQuoteMode ? 'COTIZACION' : (isQuickStoreSale ? 'ENTREGADO' : 'PENDIENTE'),
        allow_pending_arrival: !isRestockMode && !isQuoteMode && allowPendingArrival,
        shift: restockShift,
        customer_id: isRestockMode ? null : finalCustId,
        customer_name: isRestockMode ? 'REPOSICIÓN TIENDA CENTRAL' : custName,
        customer_phone: isRestockMode ? '' : custPhone,
        customer_address: isRestockMode ? 'TIENDA CENTRAL' : custAddress,
        date,
        delivery_date: (isRestockMode || isQuickStoreSale) ? date : (deliveryDate || date),
        due_date: dueDate,
        seller_name: getActiveSessionUserName() || sellerName,
        delivery_type: resolvedDeliveryType,
        delivery_destination: isRestockMode
          ? (destination || 'TIENDA CENTRAL')
          : isQuickStoreSale
            ? 'EN TIENDA'
            : isStoreToWarehouse
              ? `[TIENDA → ALMACÉN] ${destination || custAddress || 'Cargar en Almacén'}`
              : (destination || custAddress),
        delivery_location_url: (isRestockMode || isQuickStoreSale) ? '' : (deliveryLocationUrl || selectedCustomer.store_location_url || ''),
        notes,
        items: finalItemsToSend.map(it => {
          const effQty = getRowEffectiveQty(it);
          return {
            product_id: it.product_id,
            sku: it.sku,
            description: it.description,
            brand: resolveItemBrand(it, new Map(products.map(p => [p.id, p]))),
            unit_med: it.unit_med,
            sale_mode: it.sale_mode,
            boxes_count: it.sale_mode === 'CAJA' ? Math.max(0.01, Math.round((parseFloat(it.boxes_count || 1) || 1) * 100) / 100) : 0,
            units_per_box: parseFloat(it.units_per_box || 1),
            quantity: effQty,
            pieces_count: it.sale_mode === 'UNIDAD_SUELTA' ? parseFloat(it.pieces_count || 0) : undefined,
            unit_price: isRestockMode ? 0 : (parseFloat(it.unit_price) || 0),
            warehouse_source: isQuickStoreSale ? 'TIENDA' : (it.warehouse_source || 'ALMACEN')
          };
        }),
        payments: (isRestockMode || isQuoteMode) ? [] : (() => {
          const list = [];
          newPayments.forEach(p => {
            const cash = parseFloat(p.amount_cash) || 0;
            const qr = parseFloat(p.amount_qr) || 0;
            const disc = parseFloat(p.amount_discount) || 0;
            const hasSplitAmounts = cash > 0 || qr > 0 || disc > 0;

            if (hasSplitAmounts || p.payment_method === 'POR EFECTIVO Y TRANSFERENCIA') {
              const qrAcc = p.qr_account || 'CUENTA JAIME';
              const isMixedBoth = cash > 0 && qr > 0;

              if (cash > 0) {
                list.push({
                  is_new: true,
                  payment_method: 'POR EFECTIVO',
                  account_info: isMixedBoth ? 'Parte Efectivo (Pago Mixto)' : 'Pago a Cuenta en Efectivo',
                  amount: cash,
                  payment_date: p.payment_date || date,
                  registered_by: p.registered_by || sellerName || 'VENTAS'
                });
              }
              if (qr > 0) {
                list.push({
                  is_new: true,
                  payment_method: `POR TRANSFERENCIA QR ${qrAcc}`,
                  account_info: isMixedBoth ? `Parte QR ${qrAcc} (Pago Mixto)` : `Pago a Cuenta QR ${qrAcc}`,
                  amount: qr,
                  payment_date: p.payment_date || date,
                  registered_by: p.registered_by || sellerName || 'VENTAS'
                });
              }
              if (disc > 0) {
                list.push({
                  is_new: true,
                  payment_method: 'REBAJA / DESCUENTO',
                  account_info: 'Rebaja / Descuento aplicado',
                  amount: disc,
                  payment_date: p.payment_date || date,
                  registered_by: p.registered_by || sellerName || 'VENTAS'
                });
              }
            } else {
              const amt = parseFloat(p.amount) || 0;
              if (amt > 0) {
                list.push({
                  is_new: true,
                  payment_method: p.payment_method || 'POR EFECTIVO',
                  account_info: '',
                  amount: amt,
                  payment_date: p.payment_date || date,
                  registered_by: p.registered_by || sellerName || 'VENTAS'
                });
              }
            }
          });
          return list;
        })()
      };

      if (noteToEdit) {
        const res = await fetch(`/api/sales-notes/${noteToEdit.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            expected_updated_at: loadedUpdatedAt || undefined
          })
        }).then(r => r.json());

        if (!res.success) {
          if (res.code === 'CONCURRENT_EDIT' && res.latestNote) {
            setConcurrentConflict({
              message: res.error,
              latestNote: res.latestNote
            });
            setErrorMessage('');
            return;
          }
          throw new Error(res.error || 'Error al actualizar la nota de venta.');
        }

        const fullNoteRes = await fetch(`/api/sales-notes/${noteToEdit.id}`).then(r => r.json());
        if (fullNoteRes.success) {
          onNoteUpdated && onNoteUpdated(fullNoteRes.data);
        } else {
          onNoteUpdated && onNoteUpdated(res.data);
        }

        clearNoteDraft(activeDraftKey);
        setDraftRestoredInfo(null);
        setPendingEditDraft(null);
        onClose();
        return;
      }

      const res = await fetch('/api/sales-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(r => r.json());

      if (!res.success) {
        if (res.code === 'DAILY_RESTOCK_EXISTS' && res.existingNoteId && onOpenExistingNote) {
          const openExisting = window.confirm(
            `${res.error}\n\n¿Deseas abrir ${res.existingCode || 'la reposición de hoy'} ahora para editarla o agregar productos?`
          );
          if (openExisting) {
            onOpenExistingNote(res.existingNoteId);
            return;
          }
        }
        throw new Error(res.error || 'Error al emitir la nota de venta.');
      }

      // Fetch the full newly created note to pass to printer
      const fullNoteRes = await fetch(`/api/sales-notes/${res.data.noteId}`).then(r => r.json());
      if (fullNoteRes.success) {
        onNoteCreated && onNoteCreated(fullNoteRes.data);
      } else {
        onNoteCreated && onNoteCreated(res.data);
      }

      clearNoteDraft(activeDraftKey);
      setDraftRestoredInfo(null);
      onClose();
    } catch (err) {
      const msg = String(err?.message || '');
      const isNetworkErr = /failed to fetch|networkerror|load failed|network/i.test(msg);
      const countFilled = items.filter(it => it && (it.product_id || String(it.sku || '').trim() || String(it.description || '').trim())).length;
      setErrorMessage(
        isNetworkErr
          ? `Sin conexión a internet: tu borrador (${countFilled} producto${countFilled === 1 ? '' : 's'}) está guardado en este equipo. Cuando vuelva la señal, presiona Guardar de nuevo.`
          : msg
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 10005,
      background: 'rgba(5, 10, 24, 0.78)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '8px'
    }}>
      <div 
        className="w-full max-w-[1050px] h-[95dvh] sm:h-auto sm:max-h-[95dvh] flex flex-col rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
      >
        {/* Header Compacto y Responsivo */}
        <div className="px-3.5 py-2 sm:px-5 sm:py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center gap-2 bg-white dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-white shadow-md shrink-0 ${
              isRestockMode
                ? 'bg-gradient-to-br from-indigo-500 to-violet-600 shadow-indigo-500/30'
                : isQuoteMode
                  ? 'bg-gradient-to-br from-teal-500 to-emerald-600 shadow-teal-500/30'
                  : 'bg-gradient-to-br from-cyan-500 to-blue-600 shadow-cyan-500/30'
            }`}>
              {isRestockMode ? <Store size={19} /> : isQuoteMode ? <FileText size={19} /> : <Package size={19} />}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-heading text-sm sm:text-lg font-black text-slate-900 dark:text-white m-0 truncate">
                {isRestockMode
                  ? (noteToEdit ? `Editar Reposición: ${noteToEdit.note_code}` : 'Pedido de Reposición a Tienda')
                  : isQuoteMode
                    ? (noteToEdit ? `Editar Cotización: ${noteToEdit.note_code}` : 'Nueva Cotización / Proforma')
                    : (noteToEdit ? `Editar Nota: ${noteToEdit.note_code}` : 'Emitir Nota de Despacho & Venta')}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 m-0 truncate">
                {isRestockMode
                  ? 'Almacén → Tienda • En curso y editable hasta confirmar llegada a tienda'
                  : isQuoteMode
                    ? 'Proforma referencial • No descuenta stock ni suma a ventas hasta confirmar pedido'
                    : noteToEdit
                      ? `Cliente: ${selectedCustomer?.name || noteToEdit.customer_name}`
                      : selectedCustomer 
                        ? `Cliente: ${selectedCustomer.name}` 
                        : 'Paso 1: Selecciona o registra al cliente'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {lastDraftSavedTime && (
              <span
                className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold"
                title="Tu lista se guarda automáticamente en este equipo para que no se pierda si recargas o se va el internet"
              >
                <Check size={11} />
                <span>Borrador {lastDraftSavedTime}</span>
              </span>
            )}
            {noteToEdit && onOpenPrintNote && (
              <button
                type="button"
                onClick={() => onOpenPrintNote(noteToEdit)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                title="Ver comprobante de impresión y WhatsApp"
              >
                <Printer size={14} />
                <span className="hidden sm:inline">Ver Comprobante</span>
              </button>
            )}
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Banner de Borrador Recuperado Automáticamente (para notas nuevas) */}
        {draftRestoredInfo && (
          <div className="px-3.5 py-2 sm:px-5 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-300 dark:border-emerald-500/45 flex items-center justify-between gap-2 flex-wrap shrink-0">
            <span className="text-[11px] sm:text-xs font-extrabold text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-1.5">
              <Check size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Borrador recuperado automáticamente ({draftRestoredInfo.count} producto{draftRestoredInfo.count === 1 ? '' : 's'}
                {draftRestoredInfo.time ? ` · guardado ${draftRestoredInfo.time}` : ''}) — No perdiste tu trabajo.
              </span>
            </span>
            <button
              type="button"
              onClick={() => resetToFreshBlankNewNote(activeDraftMode)}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40 text-[11px] font-black cursor-pointer shrink-0"
            >
              Descartar y empezar en blanco
            </button>
          </div>
        )}

        {/* Banner de Borrador Pendiente al Editar una Nota Existente */}
        {pendingEditDraft && (
          <div className="px-3.5 py-2 sm:px-5 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-500/45 flex items-center justify-between gap-2 flex-wrap shrink-0">
            <span className="text-[11px] sm:text-xs font-extrabold text-amber-950 dark:text-amber-200 inline-flex items-center gap-1.5">
              <AlertCircle size={14} className="text-amber-600 shrink-0" />
              <span>
                Tienes un borrador sin guardar de esta nota ({pendingEditDraft.validCount} producto{pendingEditDraft.validCount === 1 ? '' : 's'}
                {pendingEditDraft.savedAt ? ` · ${formatDraftClock(pendingEditDraft.savedAt)}` : ''}).
              </span>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (Array.isArray(pendingEditDraft.items) && pendingEditDraft.items.length > 0) {
                    setItems(pendingEditDraft.items);
                  }
                  if (pendingEditDraft.notes !== undefined) setNotes(pendingEditDraft.notes);
                  if (pendingEditDraft.destination !== undefined) setDestination(pendingEditDraft.destination);
                  if (pendingEditDraft.deliveryDate) setDeliveryDate(pendingEditDraft.deliveryDate);
                  if (Array.isArray(pendingEditDraft.newPayments)) setNewPayments(pendingEditDraft.newPayments);
                  setPendingEditDraft(null);
                  setMergeFeedback('Borrador recuperado correctamente. Revisa y presiona Guardar.');
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black cursor-pointer"
              >
                Recuperar borrador
              </button>
              <button
                type="button"
                onClick={() => {
                  clearNoteDraft(activeDraftKey);
                  setPendingEditDraft(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-600 text-[11px] font-extrabold cursor-pointer"
              >
                Descartar
              </button>
            </div>
          </div>
        )}

        {/* Modal Content: Step 1 vs Step 2 */}
        {!selectedCustomer ? (
          <div className="flex-1 overflow-y-auto p-3 sm:p-6">
            {errorMessage && (
              <div className="bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 rounded-xl p-3 mb-3.5 flex items-center gap-2 text-xs sm:text-sm text-rose-600 dark:text-rose-400 font-semibold">
                <AlertCircle size={16} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {!isCreatingCustomer ? (
              <div>
                {/* Quick Shortcuts: 1) Venta Rápida en Tienda, 2) Reposición a Tienda & 3) Cotización / Proforma */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3.5">
                  {/* Shortcut A: Venta Rápida en Tienda */}
                  <div className="p-3 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-500/40 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-[#FF8C00] text-white flex items-center justify-center shrink-0">
                        <Store size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-amber-950 dark:text-amber-200 truncate">
                          Venta Rápida Tienda
                        </div>
                        <div className="text-[10px] text-amber-800/85 dark:text-amber-300/80 leading-tight">
                          Mostrador directo (no va a Almacén).
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const activeUser = getActiveSessionUserName();
                        setIsRestockMode(false);
                        setIsQuoteMode(false);
                        setDispatchChannel('VENTA_RAPIDA_TIENDA');
                        setSelectedCustomer({ id: null, name: '', phone: '', address: 'EN TIENDA', code: 'TIENDA' });
                        setSellerName(activeUser);
                        setDeliveryType('Venta Rápida en Tienda (Mostrador)');
                        setDestination('EN TIENDA');
                        setItems(prev => prev.map(it => ({ ...it, sale_mode: 'UNIDAD', warehouse_source: 'TIENDA' })));
                        setErrorMessage('');
                      }}
                      className="py-1.5 px-2.5 rounded-xl bg-[#FF8C00] hover:bg-[#e67e00] text-white text-[11px] font-extrabold inline-flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
                    >
                      <span>Tienda</span>
                    </button>
                  </div>

                  {/* Shortcut B: Pedido Interno de Reposición a Tienda */}
                  <div className="p-3 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/40 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <Store size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-indigo-950 dark:text-indigo-200 truncate">
                          Reposición a Tienda
                        </div>
                        <div className="text-[10px] text-indigo-700/80 dark:text-indigo-300/80 leading-tight">
                          Pedir a Almacén (sin cobro).
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRestockMode(true);
                        setIsQuoteMode(false);
                        setSelectedCustomer({ id: null, name: 'REPOSICIÓN TIENDA CENTRAL', phone: '', address: 'TIENDA CENTRAL', code: 'INTERNO' });
                        setDeliveryType('Reposición a Tienda');
                        setDestination('TIENDA CENTRAL');
                        setErrorMessage('');
                      }}
                      className="py-1.5 px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-extrabold inline-flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
                    >
                      <span>Pedir</span>
                    </button>
                  </div>

                  {/* Shortcut C: Cotización / Proforma */}
                  <div className={`p-3 rounded-2xl border flex items-center justify-between gap-2 transition-all ${
                    isQuoteMode
                      ? 'bg-teal-100/90 dark:bg-teal-950/50 border-teal-500 ring-2 ring-teal-400/40'
                      : 'bg-teal-50/85 dark:bg-teal-950/30 border-teal-300 dark:border-teal-500/40'
                  }`}>
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-teal-950 dark:text-teal-200 truncate">
                          Cotización / Proforma
                        </div>
                        <div className="text-[10px] text-teal-800/85 dark:text-teal-300/80 leading-tight">
                          Sin descontar stock hasta confirmar.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRestockMode(false);
                        setIsQuoteMode(prev => !prev);
                        setDispatchChannel('ALMACEN');
                        setErrorMessage('');
                      }}
                      className={`py-1.5 px-2.5 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center shrink-0 cursor-pointer shadow-xs ${
                        isQuoteMode
                          ? 'bg-teal-800 text-white'
                          : 'bg-teal-600 hover:bg-teal-500 text-white'
                      }`}
                    >
                      <span>{isQuoteMode ? 'Activo ✓' : 'Cotizar'}</span>
                    </button>
                  </div>
                </div>

                {isQuoteMode && (
                  <div className="mb-3.5 p-3 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-400 dark:border-teal-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 text-xs text-teal-900 dark:text-teal-200 font-bold">
                      <FileText size={16} className="text-teal-600 dark:text-teal-400 shrink-0" />
                      <span>
                        Modo <strong>COTIZACIÓN / PROFORMA</strong> activo: elige un cliente abajo o haz clic en "Cotización Rápida" si el cliente aún no está registrado.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRestockMode(false);
                        setIsQuoteMode(true);
                        setSelectedCustomer({ id: null, name: '', phone: '', address: '', code: 'COT' });
                        setDeliveryType('Cotización / Proforma');
                        setErrorMessage('');
                      }}
                      className="py-1.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold shrink-0 cursor-pointer"
                    >
                      Cotización Rápida →
                    </button>
                  </div>
                )}

                {/* Search & Action Banner */}
                <div className="bg-gradient-to-r from-cyan-50/80 to-indigo-50/80 dark:from-cyan-950/30 dark:to-indigo-950/30 border border-cyan-200 dark:border-cyan-500/40 rounded-2xl p-3.5 sm:p-5 mb-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <User size={18} className="text-cyan-600 dark:text-cyan-400 shrink-0" />
                      <h4 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white m-0">
                        ¿A qué cliente se emitirá esta nota?
                      </h4>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                      Busca un cliente registrado en la base de datos o crea uno nuevo al instante.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingCustomer(true);
                      setNewCustomerName(customerSearch.trim());
                      setErrorMessage('');
                    }}
                    className="btn btn-primary py-2.5 px-4 text-xs font-bold gap-2 cursor-pointer w-full sm:w-auto justify-center shrink-0"
                  >
                    <Plus size={16} />
                    <span>Crear Nuevo Cliente</span>
                  </button>
                </div>

                {/* Search Input */}
                <div className="relative mb-3.5">
                  <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
                  <input
                    type="text"
                    className="form-input h-11 sm:h-12 text-xs sm:text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-cyan-500/40 rounded-xl w-full"
                    style={{ paddingLeft: '42px', paddingRight: '38px' }}
                    placeholder="Buscar por nombre, teléfono, código o dirección..."
                    value={customerSearch}
                    onChange={e => setCustomerSearch(e.target.value)}
                    autoFocus
                  />
                  {customerSearch && (
                    <button
                      type="button"
                      onClick={() => setCustomerSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>

                {/* Subtitle */}
                <div className="mb-2.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                  {customerSearch.trim() ? `Resultados de búsqueda (${filteredCustomers.length}):` : 'Clientes Registrados en Base de Datos:'}
                </div>

                {/* Customer List */}
                <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-0.5">
                  {filteredCustomers.length === 0 ? (
                    <div className="text-center p-6 sm:p-8 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                      <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto mb-2.5">
                        <Search size={20} />
                      </div>
                      <div className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base mb-1">
                        No se encontró ningún cliente con "{customerSearch}"
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                        Puedes registrarlo ahora mismo para continuar con la nota
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingCustomer(true);
                          setNewCustomerName(customerSearch.trim().toUpperCase());
                          setErrorMessage('');
                        }}
                        className="btn btn-emerald text-xs py-2.5 px-4 font-bold gap-2 cursor-pointer mx-auto justify-center"
                      >
                        <Plus size={16} />
                        <span>Crear cliente "{customerSearch.trim()}"</span>
                      </button>
                    </div>
                  ) : (
                    filteredCustomers.map(c => (
                      <div
                        key={c.id}
                        onClick={() => handleSelectCustomer(c)}
                        className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 hover:border-cyan-500/60 hover:bg-cyan-50/50 dark:hover:bg-cyan-500/10 rounded-xl p-3 flex items-center justify-between gap-2.5 cursor-pointer transition-all shadow-xs"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3.5 flex-1 min-w-0">
                          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center font-black text-xs sm:text-sm shrink-0">
                            {(c.name || 'C').slice(0, 2).toUpperCase()}
                          </div>

                          <div className="overflow-hidden flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-extrabold text-slate-900 dark:text-white text-xs sm:text-base truncate">
                                {c.name}
                              </span>
                              <span className="badge badge-indigo text-[10px] sm:text-[11px] font-mono">
                                {c.code || `CLI-${c.id}`}
                              </span>
                            </div>

                            <div className="flex gap-2.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 flex-wrap">
                              {c.phone ? (
                                <span className="flex items-center gap-1">
                                  <Phone size={11} className="text-emerald-500 shrink-0" /> {c.phone}
                                </span>
                              ) : (
                                <span className="text-slate-400">Sin teléfono</span>
                              )}

                              {c.address ? (
                                <span className="flex items-center gap-1 truncate">
                                  <MapPin size={11} className="text-cyan-500 shrink-0" /> <span className="truncate">{c.address}</span>
                                </span>
                              ) : (
                                <span className="text-slate-400">Sin dirección</span>
                              )}

                              {c.store_location_url && (
                                <span className="text-cyan-600 dark:text-cyan-400 font-semibold flex items-center gap-1">
                                  <MapPin size={11} className="shrink-0" /> GPS
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="btn btn-primary text-[11px] sm:text-xs py-1.5 sm:py-2 px-2.5 sm:px-3.5 font-bold gap-1 shrink-0"
                        >
                          <span>Elegir</span>
                          <span>→</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              /* Inline New Customer Creation Form - 100% Mobile Responsive */
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-3.5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2.5">
                  <div className="flex items-start sm:items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                      <User size={19} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white m-0">
                        Registrar Nuevo Cliente
                      </h4>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5 leading-snug">
                        Se guardará en la cartera de clientes y se iniciará la nota de inmediato.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingCustomer(false);
                      setErrorMessage('');
                    }}
                    className="btn btn-secondary text-xs py-2 px-3 w-full sm:w-auto justify-center shrink-0"
                  >
                    ← Volver al Buscador
                  </button>
                </div>

                <form onSubmit={handleCreateAndSelectCustomer}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 mb-4 sm:mb-5">
                    <div>
                      <label className="form-label text-[11px] sm:text-xs">Nombre del Cliente / Negocio *</label>
                      <input
                        type="text"
                        className="form-input text-xs sm:text-sm h-10 sm:h-11 w-full"
                        placeholder="Ej. FERRETERÍA CENTRAL o COMERCIAL BOLIVIA"
                        value={newCustomerName}
                        onChange={e => setNewCustomerName(e.target.value)}
                        autoFocus
                        required
                      />
                    </div>

                    <div>
                      <label className="form-label text-[11px] sm:text-xs">Teléfono / WhatsApp</label>
                      <input
                        type="text"
                        className="form-input text-xs sm:text-sm h-10 sm:h-11 w-full"
                        placeholder="Ej. 70012345"
                        value={newCustomerPhone}
                        onChange={e => setNewCustomerPhone(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="form-label text-[11px] sm:text-xs">Dirección / Mercado del Cliente</label>
                      <input
                        type="text"
                        className="form-input text-xs sm:text-sm h-10 sm:h-11 w-full"
                        placeholder="Ej. MERCADO LA PAMPA / PASILLO 3"
                        value={newCustomerAddress}
                        onChange={e => setNewCustomerAddress(e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="form-label text-[11px] sm:text-xs">Link Ubicación Google Maps / GPS (Opcional)</label>
                      <input
                        type="text"
                        className="form-input text-xs sm:text-sm h-10 sm:h-11 w-full"
                        placeholder="https://maps.app.goo.gl/... o enlace GPS"
                        value={newCustomerLocationUrl}
                        onChange={e => setNewCustomerLocationUrl(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsCreatingCustomer(false)}
                      className="btn btn-secondary py-2.5 px-4 text-xs sm:text-sm font-bold w-full sm:w-auto justify-center"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingCustomer}
                      className="btn btn-primary py-2.5 px-4 sm:px-6 font-black text-xs sm:text-sm gap-2 w-full sm:w-auto justify-center"
                    >
                      {isSavingCustomer ? (
                        <span>Guardando...</span>
                      ) : (
                        <>
                          <Check size={16} className="shrink-0" />
                          <span>Guardar y Crear Nota para este Cliente</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        ) : (
          /* Step 2: Form Body with Customer Locked In */
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
              {/* Locked Customer / Restock / Quick Store Sale Header Card */}
              <div className={`rounded-2xl p-3 sm:p-4 flex flex-col gap-3 border ${
                isRestockMode
                  ? 'bg-gradient-to-r from-indigo-50/90 to-violet-50/90 dark:from-indigo-950/35 dark:to-violet-950/30 border-indigo-200 dark:border-indigo-500/40'
                  : dispatchChannel === 'VENTA_RAPIDA_TIENDA'
                    ? 'bg-gradient-to-r from-amber-50/90 to-orange-50/80 dark:from-amber-950/30 dark:to-orange-950/25 border-[#FF8C00]/50'
                    : 'bg-gradient-to-r from-cyan-50/80 to-indigo-50/80 dark:from-cyan-950/30 dark:to-indigo-950/30 border-cyan-200 dark:border-cyan-500/40'
              }`}>
                <div className="flex justify-between items-center flex-wrap gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center text-white font-black text-xs sm:text-base shadow-md shrink-0 ${
                      isRestockMode
                        ? 'bg-gradient-to-br from-indigo-500 to-violet-600 shadow-indigo-500/30'
                        : dispatchChannel === 'VENTA_RAPIDA_TIENDA'
                          ? 'bg-gradient-to-br from-[#FF8C00] to-[#FFA000] shadow-orange-500/30'
                          : 'bg-gradient-to-br from-cyan-500 to-indigo-600 shadow-cyan-500/30'
                    }`}>
                      {isRestockMode || dispatchChannel === 'VENTA_RAPIDA_TIENDA'
                        ? <Store size={19} />
                        : (selectedCustomer.name || 'C').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm sm:text-lg font-black text-slate-900 dark:text-white truncate">
                          {isRestockMode
                            ? 'REPOSICIÓN TIENDA CENTRAL'
                            : dispatchChannel === 'VENTA_RAPIDA_TIENDA'
                              ? (selectedCustomer.name?.trim() || 'VENTA RÁPIDA EN TIENDA')
                              : selectedCustomer.name}
                        </span>
                        <span className="badge badge-indigo text-[10px] font-mono">
                          {isRestockMode
                            ? 'TRASPASO INTERNO • EN CURSO'
                            : dispatchChannel === 'VENTA_RAPIDA_TIENDA'
                              ? 'ENTREGA EN TIENDA'
                              : (selectedCustomer.code || `CLI-${selectedCustomer.id}`)}
                        </span>
                      </div>
                      {isRestockMode ? (
                        <div className="text-[11px] sm:text-xs text-indigo-700 dark:text-indigo-300 mt-0.5 font-medium">
                          Puedes agregar o quitar ítems si ya no hay en almacén. Se confirma recién cuando llegue físicamente a la tienda.
                        </div>
                      ) : dispatchChannel === 'VENTA_RAPIDA_TIENDA' ? (
                        <div className="text-[11px] sm:text-xs text-amber-800 dark:text-amber-300 mt-0.5 font-semibold">
                          Dirección de entrega fijada automáticamente en <strong>EN TIENDA</strong> • Encargado: <strong>{sellerName}</strong>
                        </div>
                      ) : (
                        <div className="flex gap-2.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
                          {selectedCustomer.phone && (
                            <span className="flex items-center gap-1">
                              <Phone size={12} className="text-emerald-500" /> {selectedCustomer.phone}
                            </span>
                          )}
                          {selectedCustomer.address && (
                            <span className="flex items-center gap-1 truncate max-w-[200px] sm:max-w-none">
                              <MapPin size={12} className="text-cyan-500 shrink-0" /> <span className="truncate">{selectedCustomer.address}</span>
                            </span>
                          )}
                          {(selectedCustomer.store_location_url || deliveryLocationUrl) && (
                            <a 
                              href={deliveryLocationUrl || selectedCustomer.store_location_url} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="text-cyan-600 dark:text-cyan-400 font-semibold flex items-center gap-1 hover:underline"
                            >
                              <ExternalLink size={12} /> Ver Maps
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {!noteToEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        if (items.some(i => i.product_id) && !window.confirm('¿Deseas volver al paso anterior?')) {
                          return;
                        }
                        setIsRestockMode(false);
                        setDispatchChannel('ALMACEN');
                        setSelectedCustomer(null);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                      title="Cambiar tipo o cliente"
                    >
                      <RefreshCw size={12} />
                      <span>{isRestockMode ? 'Cambiar a Venta' : 'Cambiar Cliente'}</span>
                    </button>
                  )}
                </div>

                {/* Campos Rápidos en Cotización Rápida sin cliente registrado */}
                {isQuoteMode && !selectedCustomer.id && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-teal-300/60 dark:border-teal-500/30">
                    <div>
                      <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 block mb-1">
                        Nombre del Cliente / Empresa *
                      </label>
                      <input
                        type="text"
                        value={selectedCustomer.name || ''}
                        onChange={e => setSelectedCustomer(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
                        placeholder="Ej. FERRETERÍA CENTRAL"
                        className="form-input text-xs font-bold h-9 w-full bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 block mb-1">
                        N° Celular / WhatsApp (Opcional)
                      </label>
                      <input
                        type="text"
                        value={selectedCustomer.phone || ''}
                        onChange={e => setSelectedCustomer(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="Ej. 70012345"
                        className="form-input text-xs font-bold h-9 w-full bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 block mb-1">
                        Ciudad / Dirección (Opcional)
                      </label>
                      <input
                        type="text"
                        value={selectedCustomer.address || ''}
                        onChange={e => setSelectedCustomer(prev => ({ ...prev, address: e.target.value }))}
                        placeholder="Ej. Cochabamba"
                        className="form-input text-xs font-bold h-9 w-full bg-white dark:bg-slate-900"
                      />
                    </div>
                  </div>
                )}

                {/* Campos Rápidos en Venta Rápida en Tienda: Nombre y Celular Opcionales + Entrega Directa EN TIENDA */}
                {!isRestockMode && !isQuoteMode && dispatchChannel === 'VENTA_RAPIDA_TIENDA' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-amber-300/60 dark:border-amber-500/30">
                    <div>
                      <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 block mb-1">
                        Nombre del Cliente (Opcional)
                      </label>
                      <input
                        type="text"
                        value={selectedCustomer.name === 'CLIENTE MOSTRADOR TIENDA' ? '' : (selectedCustomer.name || '')}
                        onChange={e => setSelectedCustomer(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
                        placeholder="Ej. JUAN PÉREZ (Opcional)"
                        className="form-input text-xs font-bold h-9 w-full bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 block mb-1">
                        N° Celular / WhatsApp (Opcional)
                      </label>
                      <input
                        type="text"
                        value={selectedCustomer.phone || ''}
                        onChange={e => setSelectedCustomer(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="Ej. 70012345 (Opcional)"
                        className="form-input text-xs font-bold h-9 w-full bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 block mb-1">
                        Dirección / Lugar de Entrega
                      </label>
                      <input
                        type="text"
                        readOnly
                        value="EN TIENDA (MOSTRADOR)"
                        className="form-input text-xs font-black h-9 w-full bg-emerald-50 dark:bg-emerald-500/15 border-emerald-400 text-emerald-800 dark:text-emerald-300 cursor-not-allowed"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Selector de Canal / Tipo de Documento (Despacho Almacén, Tienda→Almacén, Venta Tienda o Cotización) */}
              {!isRestockMode && (
                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-3">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Tipo de documento / ¿Dónde se entrega este pedido?
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsQuoteMode(false);
                        setDispatchChannel('ALMACEN');
                        setDeliveryType('A su tienda');
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        !isQuoteMode && dispatchChannel === 'ALMACEN'
                          ? 'bg-cyan-50 dark:bg-cyan-500/20 border-cyan-500 text-cyan-900 dark:text-cyan-200 font-extrabold shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <Package size={14} className="shrink-0" />
                        <span>1. Despacho Almacén</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">Almacén alista y lleva a entregar.</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsQuoteMode(false);
                        setDispatchChannel('TIENDA_A_ALMACEN');
                        setDeliveryType('Enviado desde Tienda (Cargar en Almacén)');
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        !isQuoteMode && dispatchChannel === 'TIENDA_A_ALMACEN'
                          ? 'bg-amber-50 dark:bg-amber-500/20 border-[#FF8C00] text-amber-950 dark:text-amber-200 font-extrabold shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <Store size={14} className="shrink-0" />
                        <span>2. Tienda → Almacén</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">Vendido en Tienda para cargar en Almacén.</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsQuoteMode(false);
                        setDispatchChannel('VENTA_RAPIDA_TIENDA');
                        setDeliveryType('Venta Rápida en Tienda (Mostrador)');
                        setDestination('MOSTRADOR TIENDA');
                        setItems(prev => prev.map(it => ({ ...it, warehouse_source: 'TIENDA' })));
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        !isQuoteMode && dispatchChannel === 'VENTA_RAPIDA_TIENDA'
                          ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-950 dark:text-emerald-200 font-extrabold shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <Store size={14} className="shrink-0" />
                        <span>3. Venta en Tienda</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">Se lo lleva ahora en mostrador.</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsQuoteMode(true);
                        setDispatchChannel('ALMACEN');
                        setDeliveryType('Cotización / Proforma');
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isQuoteMode
                          ? 'bg-teal-50 dark:bg-teal-500/25 border-teal-500 text-teal-950 dark:text-teal-200 font-extrabold shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <FileText size={14} className="shrink-0" />
                        <span>4. Cotización / Proforma</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">Solo cotiza precios (no descuenta stock).</div>
                    </button>
                  </div>
                </div>
              )}

              {/* General Note Logistics & Dates Bar */}
              <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-3 sm:p-4 space-y-2.5">
                <div className={`grid gap-2.5 sm:gap-3.5 ${!isRestockMode && dispatchChannel !== 'VENTA_RAPIDA_TIENDA' ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'}`}>
                  {/* Encargado / Vendedor (Fijado automáticamente al usuario de la sesión activa) */}
                  <div className={!isRestockMode && dispatchChannel !== 'VENTA_RAPIDA_TIENDA' ? 'col-span-2 lg:col-span-1' : 'col-span-2 sm:col-span-1'}>
                    <label className="form-label text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {isRestockMode ? 'Solicitado por (Usuario Activo)' : 'Vendedor / Encargado'}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={sellerName || getActiveSessionUserName()}
                      title="El encargado se asigna automáticamente según el usuario que inició sesión"
                      className="form-input text-xs font-black h-10 w-full bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-not-allowed"
                    />
                  </div>

                  {/* Fecha Emisión / Pedido */}
                  <div>
                    <label className="form-label text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      {isRestockMode ? 'Fecha del Pedido' : 'Fecha de Pedido'}
                    </label>
                    <input 
                      type="date" 
                      className="form-input text-xs font-bold h-10 w-full" 
                      style={{ padding: '6px 10px', lineHeight: '1.3' }}
                      value={date} 
                      onChange={e => {
                        const nextDate = e.target.value;
                        if (deliveryDate === date) {
                          setDeliveryDate(nextDate);
                        }
                        if (dueDate === date) {
                          setDueDate(nextDate);
                        }
                        setDate(nextDate);
                      }}
                      required 
                    />
                  </div>

                  {/* Fecha Programada de Entrega (Solo en Notas de Venta / Cotizaciones con Almacén) */}
                  {!isRestockMode && dispatchChannel !== 'VENTA_RAPIDA_TIENDA' && (
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <label className="text-[11px] font-extrabold text-sky-700 dark:text-sky-300 flex items-center gap-1">
                          <Calendar size={12} className="shrink-0" />
                          <span>Fecha de Entrega</span>
                        </label>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDeliveryDate(date || getLocalDateIso())}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black cursor-pointer transition-colors ${
                              deliveryDate === (date || getLocalDateIso())
                                ? 'bg-sky-600 text-white'
                                : 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 hover:bg-sky-200'
                            }`}
                          >
                            Hoy
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeliveryDate(addDaysToIso(date || getLocalDateIso(), 1))}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black cursor-pointer transition-colors ${
                              deliveryDate === addDaysToIso(date || getLocalDateIso(), 1)
                                ? 'bg-sky-600 text-white'
                                : 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 hover:bg-sky-200'
                            }`}
                          >
                            Mañana
                          </button>
                        </div>
                      </div>
                      <input
                        type="date"
                        className="form-input text-xs font-extrabold h-10 w-full border-sky-300 dark:border-sky-500/50 bg-sky-50/50 dark:bg-sky-950/30 text-sky-950 dark:text-sky-100 focus:border-sky-500"
                        style={{ padding: '6px 10px', lineHeight: '1.3' }}
                        value={deliveryDate}
                        min={date || undefined}
                        onChange={e => setDeliveryDate(e.target.value)}
                      />
                    </div>
                  )}

                  {/* Fecha Límite de Pago o Turno de Reposición */}
                  <div>
                    {isRestockMode ? (
                      <>
                        <label className="form-label text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Turno de Envío</label>
                        <select
                          className="form-select text-xs font-bold h-10 w-full"
                          style={{ padding: '6px 12px', lineHeight: '1.3' }}
                          value={restockShift}
                          onChange={e => setRestockShift(e.target.value)}
                        >
                          <option value="MAÑANA">Turno Mañana</option>
                          <option value="TARDE">Turno Tarde</option>
                        </select>
                      </>
                    ) : (
                      <>
                        <label className="form-label text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Vencimiento (Crédito)</label>
                        <input 
                          type="date" 
                          className="form-input text-xs font-bold h-10 w-full" 
                          style={{ padding: '6px 10px', lineHeight: '1.3' }}
                          value={dueDate} 
                          onChange={e => setDueDate(e.target.value)}
                        />
                      </>
                    )}
                  </div>
                </div>

                {/* Aviso visual inteligente cuando la entrega es para otro día */}
                {!isRestockMode && dispatchChannel !== 'VENTA_RAPIDA_TIENDA' && deliveryDate && date && deliveryDate !== date && (
                  <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-500/45 flex items-center gap-2 text-[11px] sm:text-xs text-sky-950 dark:text-sky-200 font-bold">
                    <Calendar size={15} className="text-sky-600 dark:text-sky-400 shrink-0" />
                    <span>
                      Entrega programada para el <strong className="font-black underline">{formatDeliveryDayLabel(deliveryDate)}</strong>: aparecerá únicamente en la Orden del Día de esa fecha (sin repetirse hoy){isQuoteMode ? '.' : ' y el stock de Almacén quedará apartado automáticamente hasta su entrega.'}
                    </span>
                  </div>
                )}
              </div>

              {/* Section 2: Items Table (Mixed Box / Unit) - 100% RESPONSIVE FOR MOBILE & DESKTOP */}
              <div className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-3 sm:p-5">
                <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Boxes size={17} className="text-cyan-600 dark:text-cyan-400 shrink-0" />
                    <span className="text-xs sm:text-sm font-black text-cyan-700 dark:text-cyan-300 uppercase tracking-wide">
                      2. Productos ({items.length})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {isRestockMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setItems(prev => sortRestockItemsByBrand(prev, products));
                          setMergeFeedback('Lista ordenada por marca (UYUS → TOTAL → AQUASTRONG...) y alfabéticamente (A-Z).');
                        }}
                        className="py-1.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:hover:bg-indigo-500/30 text-indigo-700 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-500/45 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        title="Ordenar productos agrupados por marca (UYUS, TOTAL, AQUASTRONG...) y en orden alfabético A-Z"
                      >
                        <span>Ordenar Marca (A-Z)</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsMultiPickerOpen(true)}
                      className="py-1.5 px-3 rounded-xl bg-gradient-to-r from-[#FF8C00] to-[#ea580c] hover:from-[#ff9d1a] hover:to-[#f97316] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                      title="Buscar una vez y marcar varios productos / medidas de golpe (ej. brochas 1, 2, 3, 4, 5)"
                    >
                      <Layers size={14} />
                      <span>Agregar Varios</span>
                    </button>
                    <button 
                      type="button" 
                      onClick={handleAddItem}
                      className="py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                    >
                      <Plus size={14} />
                      <span>Agregar Producto</span>
                    </button>
                  </div>
                </div>

                {/* Aviso claro de protección de Stock de Almacén cuando la salida es de Tienda */}
                {!isRestockMode && (dispatchChannel === 'VENTA_RAPIDA_TIENDA' || items.some(it => it.warehouse_source === 'TIENDA')) && (
                  <div className="mb-3 p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-500/40 flex items-center gap-2 text-xs text-amber-950 dark:text-amber-200 font-bold">
                    <Store size={15} className="text-[#FF8C00] shrink-0" />
                    <span>
                      {dispatchChannel === 'VENTA_RAPIDA_TIENDA'
                        ? 'Modo Venta en Tienda Activo: Esta venta registrará el dinero en Caja y Planilla de Tienda, pero NO descontará del Stock de Almacén.'
                        : 'Hay artículos marcados con origen "Tienda": Esos artículos de mostrador NO descontarán del Stock de Almacén (solo se descontarán los de Almacén).'}
                    </span>
                  </div>
                )}

                {/* Aviso de códigos repetidos dentro de la lista (especial utilidad en Reposición a Tienda) */}
                {duplicateSummarySkus.length > 0 && (
                  <div className="mb-3 p-2.5 sm:p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-500/60 flex items-start gap-2 text-xs text-amber-950 dark:text-amber-200 font-bold">
                    <AlertCircle size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-black">
                        Código repetido detectado ({duplicateSummarySkus.length}): {duplicateSummarySkus.join(', ')}.
                      </span>{' '}
                      <span className="font-semibold opacity-90">
                        Revisa las filas marcadas en naranja o toca &quot;Sumar a fila #&quot; para unir sus cantidades y evitar pedidos duplicados.
                      </span>
                    </div>
                  </div>
                )}

                {mergeFeedback && (
                  <div className="mb-3 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-500/40 flex items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-200 font-bold">
                    <div className="flex items-center gap-2 min-w-0">
                      <Check size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{mergeFeedback}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMergeFeedback('')}
                      className="p-0.5 text-emerald-700 dark:text-emerald-300 hover:opacity-75 cursor-pointer shrink-0"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

            {/* Items Dynamic Rows: Responsive Card on Mobile, Single Row on Desktop */}
            <div className="flex flex-col gap-3">
              {items.map((it, idx) => {
                const isBox = it.sale_mode === 'CAJA';
                const isDozen = isDozenUnit(it.unit_med);
                const isLoosePieces = isDozen && it.sale_mode === 'UNIDAD_SUELTA';
                const isRowFromStore = dispatchChannel === 'VENTA_RAPIDA_TIENDA' || String(it.warehouse_source || '').toUpperCase() === 'TIENDA';
                const effQty = getRowEffectiveQty(it);
                const rowSubtotal = Math.round(effQty * (parseFloat(it.unit_price) || 0) * 100) / 100;
                const rowShortage = (!isQuoteMode && (isRestockMode || !isRowFromStore) && it.product_id) ? shortageByProductId[it.product_id] : null;
                const rowDup = duplicateRowMap[it.id] || null;
                const matchedProdRow = it.product_id ? products.find(p => p.id === it.product_id) : null;
                const rowBrand = isRestockMode ? resolveItemBrand(it, matchedProdRow ? new Map([[matchedProdRow.id, matchedProdRow]]) : null) : '';
                const physicalRowStock = it.product_id && liveStockOverrides[it.product_id] !== undefined
                  ? Number(liveStockOverrides[it.product_id])
                  : (matchedProdRow ? Number(matchedProdRow.current_stock || 0) : Number(it.stock_now || 0));
                const rowOtherCommitted = it.product_id
                  ? Math.round(Math.max(0, Number(matchedProdRow?.committed_delivery_units || 0) - Number(ownCommittedMap[it.product_id] || 0)) * 10000) / 10000
                  : 0;
                const displayStock = Math.round(Math.max(0, physicalRowStock - rowOtherCommitted) * 10000) / 10000;
                const unitShortLabel = isDozen ? 'DOC' : 'u.';

                return (
                  <div 
                    key={it.id} 
                    className={`rounded-xl border p-3 sm:p-3.5 bg-white dark:bg-slate-800/80 shadow-xs flex flex-col lg:flex-row lg:items-start gap-2.5 transition-colors ${
                      rowShortage
                        ? 'border-rose-400 dark:border-rose-500/70 bg-rose-50/30 dark:bg-rose-950/15'
                        : rowDup
                          ? 'border-2 border-amber-400 dark:border-amber-500/80 bg-amber-50/35 dark:bg-amber-950/20'
                          : 'border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    {/* 1. Producto (Buscador Combobox con ancho amplio para ver SKU y Nombre completo) */}
                    <div className="flex-1 min-w-0 w-full">
                      <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5 flex-wrap">
                          <span>
                            #{idx + 1} Producto ({it.product_id
                              ? (isRowFromStore
                                ? 'Salida de Tienda'
                                : `Disp. libre: ${Math.max(0, displayStock)} ${unitShortLabel}${rowOtherCommitted > 0 ? ` • Apartado: ${rowOtherCommitted} ${unitShortLabel}` : ''}`)
                              : 'Código y Nombre'}) *
                          </span>
                          {isRestockMode && rowBrand && (
                            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-black tracking-wide ${getBrandBadgeStyle(rowBrand)}`}>
                              {rowBrand}
                            </span>
                          )}
                          {rowDup && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-black inline-flex items-center gap-1 shadow-2xs">
                              <AlertCircle size={10} />
                              <span>REPETIDO (Fila #{rowDup.otherRowNums.join(', #')})</span>
                            </span>
                          )}
                          {rowDup && !rowDup.isFirst && (
                            <button
                              type="button"
                              onClick={() => handleMergeDuplicateRow(it.id, rowDup.firstRowId)}
                              className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black cursor-pointer transition-colors shadow-2xs"
                              title={`Sumar la cantidad de esta fila a la fila #${rowDup.firstRowNum} y quitar la duplicada`}
                            >
                              Sumar a fila #{rowDup.firstRowNum}
                            </button>
                          )}
                          {isDozen && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-300 text-[10px] font-black">
                              DOCENA (1 DOC = 12 u. • {it.units_per_box || 1} DOC/cj)
                            </span>
                          )}
                        </label>
                        {/* Mobile delete button placed conveniently in top right */}
                        <button 
                          type="button" 
                          onClick={() => handleRemoveItem(it.id)}
                          className="lg:hidden p-1 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/20 rounded-lg transition-colors cursor-pointer"
                          disabled={items.length <= 1}
                          title="Eliminar este producto"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <ProductSearchCombobox 
                        products={products}
                        item={it}
                        isStoreOrigin={isRowFromStore}
                        liveStockOverrides={liveStockOverrides}
                        ownCommittedMap={ownCommittedMap}
                        existingInNoteMap={getExistingMapExcludingRow(it.id)}
                        shouldAutoFocus={focusRowId === it.id}
                        onAutoFocusDone={() => setFocusRowId(prev => (prev === it.id ? null : prev))}
                        onSelectProduct={(p) => handleSelectProduct(it.id, p)}
                        onClearProduct={() => handleClearProduct(it.id)}
                      />

                      {/* Inline Stock Shortage Alert + 1-Tap Adjust + Quick Stock-In */}
                      {rowShortage && (
                        <div className="mt-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border-2 border-rose-300 dark:border-rose-500/50 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[11px] font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                              <AlertCircle size={13} className="shrink-0" />
                              <span>
                                Observación — Stock insuficiente: pides {isBox ? `${it.boxes_count} cj (${rowShortage.requested} ${unitShortLabel})` : `${rowShortage.requested} ${unitShortLabel}`}, solo hay <strong>{rowShortage.available} {unitShortLabel}</strong> disponibles (faltan {rowShortage.missing} {unitShortLabel})
                                {rowShortage.committed > 0 ? ` • ${rowShortage.committed} ${unitShortLabel} apartados en otros pedidos` : ''}
                              </span>
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                              {rowShortage.available > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const upbRow = Math.max(1, parseFloat(it.units_per_box || 1));
                                    const ratio = Math.round((rowShortage.available / upbRow) * 100) / 100;
                                    const isCleanHalf = ratio >= 0.5 && Math.abs(ratio * 2 - Math.round(ratio * 2)) < 0.001;
                                    if (isCleanHalf) {
                                      handleUpdateItem(it.id, { sale_mode: 'CAJA', boxes_count: ratio });
                                    } else {
                                      handleUpdateItem(it.id, {
                                        sale_mode: 'UNIDAD',
                                        quantity: rowShortage.available,
                                        ...(it.wholesale_price > 0 ? { unit_price: it.wholesale_price, price_type: 'mayor' } : {})
                                      });
                                    }
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                                >
                                  Ajustar a {rowShortage.available} {unitShortLabel}
                                </button>
                              ) : (
                                items.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveItem(it.id)}
                                    className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black cursor-pointer"
                                  >
                                    Quitar fila
                                  </button>
                                )
                              )}
                              {canQuickStockIn && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const suggestedBoxes = Math.max(1, Math.ceil(rowShortage.missing / Math.max(1, rowShortage.units_per_box)));
                                    setQuickStockBoxes(String(suggestedBoxes));
                                    setQuickStockRowId(prev => prev === it.id ? null : it.id);
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Plus size={11} />
                                  <span>Ingreso Rápido</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {canQuickStockIn && quickStockRowId === it.id && (
                            <div className="flex items-center gap-1.5 pt-1 border-t border-rose-200/70 dark:border-rose-500/30">
                              <input
                                type="number"
                                min="1"
                                value={quickStockBoxes}
                                onChange={e => setQuickStockBoxes(e.target.value)}
                                className="form-input h-8 w-20 text-xs font-mono font-black text-center"
                                placeholder="Cajas"
                              />
                              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                cj ({(parseInt(quickStockBoxes || 0, 10) * Math.max(1, parseInt(it.units_per_box || 1, 10)))} u.)
                              </span>
                              <button
                                type="button"
                                disabled={isSavingQuickStock}
                                onClick={() => handleQuickStockIn(it)}
                                className="ml-auto px-2.5 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold cursor-pointer"
                              >
                                {isSavingQuickStock ? 'Sumando...' : 'Cargar Stock'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Controles Compactos: Modalidad, Cant. (3 cifras), Precio (4 cifras), Origen y Subtotal */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:flex lg:items-start gap-2 shrink-0">
                      {/* 2. Modalidad */}
                      <div className="lg:w-[96px] shrink-0">
                        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                          Modalidad
                        </label>
                        <select 
                          className="form-select text-xs font-bold h-10 w-full"
                          value={it.sale_mode}
                          onChange={e => handleSaleModeChange(it.id, e.target.value)}
                          style={{ color: isBox ? '#0284c7' : isLoosePieces ? '#0f766e' : '#d97706', padding: '6px 6px', lineHeight: '1.3' }}
                        >
                          <option value="CAJA">Caja</option>
                          <option value="UNIDAD">{isDozen ? 'Docena' : 'Unidad'}</option>
                          {isDozen && <option value="UNIDAD_SUELTA">Unid. (÷12)</option>}
                        </select>
                      </div>

                      {/* 3. Cajas & U/Cj (o Docenas decimales / Unidades sueltas ÷12 para DOC) */}
                      {isBox ? (
                        <div className="col-span-1 lg:w-[124px] grid grid-cols-2 gap-1 shrink-0">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                Cajas
                              </label>
                              <button
                                type="button"
                                onClick={() => handleUpdateItem(it.id, 'boxes_count', Number(it.boxes_count) === 0.5 ? 1 : 0.5)}
                                className={`px-1 rounded text-[9px] font-black cursor-pointer transition-colors ${
                                  Number(it.boxes_count) === 0.5
                                    ? 'bg-sky-600 text-white'
                                    : 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 hover:bg-sky-200'
                                }`}
                                title="Media caja (0.5)"
                              >
                                ½
                              </button>
                            </div>
                            <input 
                              ref={el => { qtyInputRefs.current[it.id] = el; }}
                              type="number" 
                              min="0.01"
                              step="any"
                              max="999"
                              className="form-input text-xs font-black text-center h-10 w-full font-mono"
                              style={{ padding: '4px 4px', lineHeight: '1.3' }}
                              value={it.boxes_count}
                              onChange={e => handleUpdateItem(it.id, 'boxes_count', e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  if (isRestockMode) {
                                    handleAddItem();
                                  } else if (priceInputRefs.current[it.id]) {
                                    priceInputRefs.current[it.id].focus();
                                    priceInputRefs.current[it.id].select?.();
                                  }
                                }
                              }}
                              required
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1 text-center">
                              {isDozen ? 'DOC/Cj' : 'U/Cj'}
                            </label>
                            <input 
                              type="number" 
                              min="1"
                              max="999"
                              className="form-input text-xs font-bold text-center h-10 w-full font-mono"
                              style={{ padding: '4px 4px', lineHeight: '1.3' }}
                              value={it.units_per_box}
                              onChange={e => handleUpdateItem(it.id, 'units_per_box', e.target.value)}
                              required
                            />
                          </div>
                        </div>
                      ) : isLoosePieces ? (
                        <div className="col-span-1 lg:w-[116px] shrink-0">
                          <label className="text-[11px] font-bold text-teal-700 dark:text-teal-300 block mb-1 text-center" title="Unidades sueltas (12 u. = 1 DOC)">
                            Unid. (pzas)
                          </label>
                          <input 
                            ref={el => { qtyInputRefs.current[it.id] = el; }}
                            type="number" 
                            min="1"
                            step="1"
                            max="9999"
                            className="form-input text-xs font-black text-center h-10 w-full font-mono border-teal-400 dark:border-teal-500"
                            style={{ padding: '6px 4px', lineHeight: '1.3' }}
                            value={it.pieces_count ?? 6}
                            onChange={e => {
                              const pcs = e.target.value;
                              const eqDoc = Math.round(((parseFloat(pcs) || 0) / 12) * 10000) / 10000;
                              handleUpdateItem(it.id, { pieces_count: pcs, quantity: eqDoc });
                            }}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (isRestockMode) {
                                  handleAddItem();
                                } else if (priceInputRefs.current[it.id]) {
                                  priceInputRefs.current[it.id].focus();
                                  priceInputRefs.current[it.id].select?.();
                                }
                              }
                            }}
                            required
                          />
                          <div className="text-[10px] font-extrabold text-teal-700 dark:text-teal-300 text-center mt-1 leading-tight">
                            = {effQty.toLocaleString('es-BO', { maximumFractionDigits: 2 })} DOC
                            {Number(it.pieces_count) === 6 ? ' (½ doc)' : Number(it.pieces_count) === 3 ? ' (¼ doc)' : ''}
                          </div>
                        </div>
                      ) : (
                        <div className="col-span-1 lg:w-[104px] shrink-0">
                          <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1 text-center" title={isDozen ? 'Cantidad en Docenas (admite 0.5 = media docena)' : 'Cantidad de Unidades'}>
                            {isDozen ? 'Cant. DOC' : 'Cant. Unid.'}
                          </label>
                          <input 
                            ref={el => { qtyInputRefs.current[it.id] = el; }}
                            type="number" 
                            min="0.01"
                            step="any"
                            max="999"
                            className="form-input text-xs font-black text-center h-10 w-full font-mono"
                            style={{ padding: '6px 4px', lineHeight: '1.3' }}
                            value={it.quantity}
                            onChange={e => handleUpdateItem(it.id, 'quantity', e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (isRestockMode) {
                                  handleAddItem();
                                } else if (priceInputRefs.current[it.id]) {
                                  priceInputRefs.current[it.id].focus();
                                  priceInputRefs.current[it.id].select?.();
                                }
                              }
                            }}
                            required
                          />
                          {isDozen && (
                            <div className="flex items-center justify-center gap-1 mt-1">
                              {[
                                { v: 0.25, lbl: '¼' },
                                { v: 0.5, lbl: '½' },
                                { v: 1, lbl: '1' }
                              ].map(chip => (
                                <button
                                  key={chip.v}
                                  type="button"
                                  onClick={() => handleUpdateItem(it.id, 'quantity', chip.v)}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-black cursor-pointer border ${
                                    Number(it.quantity) === chip.v
                                      ? 'bg-amber-500 text-white border-amber-600'
                                      : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/40'
                                  }`}
                                  title={`${chip.v} DOC (${Math.round(chip.v * 12)} unidades)`}
                                >
                                  {chip.lbl}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* 4. Precio Unitario compacto para 4 cifras & Quick Chips */}
                      {!isRestockMode && (
                      <div className="col-span-2 sm:col-span-1 lg:w-[132px] shrink-0">
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {isDozen ? 'Bs / DOC' : 'Precio (Bs)'}
                          </label>
                          {it.price_type && (
                            <span className="text-[10px] font-extrabold text-cyan-600 dark:text-cyan-400">
                              {it.price_type === 'caja' ? 'Caja' : it.price_type === 'mayor' ? 'Mayor' : it.price_type === 'especial' ? 'Esp' : 'Man'}
                            </span>
                          )}
                        </div>
                        <input 
                          ref={el => { priceInputRefs.current[it.id] = el; }}
                          type="number" 
                          step="0.01" 
                          min="0"
                          max="99999"
                          className="form-input text-xs font-black text-right h-10 w-full font-mono text-slate-900 dark:text-white" 
                          style={{ padding: '6px 8px', lineHeight: '1.3' }}
                          placeholder="0.00"
                          value={it.unit_price}
                          onChange={e => {
                            const val = e.target.value;
                            handleUpdateItem(it.id, {
                              unit_price: val,
                              price_type: 'manual'
                            });
                          }}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (idx === items.length - 1) {
                                handleAddItem();
                              } else {
                                const nextRow = items[idx + 1];
                                if (nextRow) {
                                  if (!nextRow.product_id) {
                                    setFocusRowId(nextRow.id);
                                  } else if (qtyInputRefs.current[nextRow.id]) {
                                    qtyInputRefs.current[nextRow.id].focus();
                                    qtyInputRefs.current[nextRow.id].select?.();
                                  }
                                }
                              }
                            }
                          }}
                          required
                        />
                        {/* Quick pricing chips */}
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {it.wholesale_price > 0 && (
                            <button
                              type="button"
                              onClick={() => handleUpdateItem(it.id, { unit_price: it.wholesale_price, price_type: 'mayor' })}
                              className={`text-[9px] px-1 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                                it.price_type === 'mayor'
                                  ? 'bg-cyan-100 text-cyan-800 dark:bg-cyan-500/30 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-500/50'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 border border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              M:{it.wholesale_price}
                            </button>
                          )}
                          {it.box_price > 0 && (
                            <button
                              type="button"
                              onClick={() => handleUpdateItem(it.id, { unit_price: it.box_price, price_type: 'caja' })}
                              className={`text-[9px] px-1 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                                it.price_type === 'caja'
                                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/30 dark:text-amber-300 border border-amber-300 dark:border-amber-500/50'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 border border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              C:{it.box_price}
                            </button>
                          )}
                          {it.special_price > 0 && (
                            <button
                              type="button"
                              onClick={() => handleUpdateItem(it.id, { unit_price: it.special_price, price_type: 'especial' })}
                              className={`text-[9px] px-1 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                                it.price_type === 'especial'
                                  ? 'bg-purple-100 text-purple-900 dark:bg-purple-500/30 dark:text-purple-300 border border-purple-300 dark:border-purple-500/50'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 border border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              E:{it.special_price}
                            </button>
                          )}
                        </div>
                      </div>
                      )}

                      {/* 5. Alistar en */}
                      <div className="col-span-1 lg:w-[98px] shrink-0">
                        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                          Alistar en:
                        </label>
                        <select 
                          className="form-select text-xs font-bold h-10 w-full"
                          style={{ padding: '6px 6px', lineHeight: '1.3' }}
                          value={it.warehouse_source || 'ALMACEN'}
                          onChange={e => handleUpdateItem(it.id, 'warehouse_source', e.target.value)}
                        >
                          <option value="ALMACEN">Almacén</option>
                          <option value="TIENDA">Tienda</option>
                          <option value="CASA CUBANO">C. Cubano</option>
                        </select>
                      </div>

                      {/* 6. Subtotal + Trash */}
                      <div className="col-span-1 flex items-start justify-end gap-1.5 lg:w-[110px] shrink-0">
                        <div className="text-right">
                          {isRestockMode ? (
                            <>
                              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                                Cantidad
                              </label>
                              <div className="text-sm font-black text-indigo-600 dark:text-indigo-400 font-mono leading-10">
                                {isBox ? `${parseFloat(it.boxes_count || 0) || 0} cj` : `${effQty} ${unitShortLabel}`}
                              </div>
                            </>
                          ) : (
                            <>
                              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
                                Subtotal
                              </label>
                              <div className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono leading-10 whitespace-nowrap">
                                Bs {rowSubtotal.toFixed(2)}
                              </div>
                            </>
                          )}
                        </div>

                        {/* Desktop Trash button */}
                        <div className="hidden lg:flex items-center justify-center shrink-0 pt-6">
                          <button 
                            type="button" 
                            onClick={() => handleRemoveItem(it.id)}
                            className="p-1.5 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/20 rounded-lg transition-colors cursor-pointer"
                            disabled={items.length <= 1}
                            title="Eliminar fila"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Botón Inferior Rápido: Agregar Producto sin tener que subir + Atajo Enter */}
            <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMultiPickerOpen(true)}
                  className="w-full sm:w-auto py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF8C00] to-[#ea580c] hover:from-[#ff9d1a] hover:to-[#f97316] active:scale-[0.99] text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
                  title="Marcar varias medidas o productos a la vez y cargarlos todos de golpe"
                >
                  <Layers size={16} />
                  <span>Agregar Varios de Golpe</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="w-full sm:w-auto py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
                  title="Agregar una nueva fila y saltar directo al código del siguiente producto"
                >
                  <Plus size={16} />
                  <span>Agregar Otro Producto</span>
                </button>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-center sm:text-right">
                Atajo rápido: presiona <strong className="text-slate-700 dark:text-slate-200">Enter</strong> en {isRestockMode ? 'Cantidad' : 'Precio'} para agregar el siguiente producto automáticamente.
              </span>
            </div>

            {/* Warehouse batch helpers */}
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-600 dark:text-slate-400 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700/60">
              <span>Total de productos en nota: <strong className="text-slate-900 dark:text-white font-extrabold">{items.length}</strong></span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-slate-500">Alistar todos en:</span>
                <button
                  type="button"
                  onClick={() => setItems(prev => prev.map(it => ({ ...it, warehouse_source: 'ALMACEN' })))}
                  className="px-2 py-1 rounded-md text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/40 hover:bg-emerald-100 cursor-pointer"
                >
                  Todo Almacén
                </button>
                <button
                  type="button"
                  onClick={() => setItems(prev => prev.map(it => ({ ...it, warehouse_source: 'TIENDA' })))}
                  className="px-2 py-1 rounded-md text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/40 hover:bg-amber-100 cursor-pointer"
                >
                  Todo Tienda
                </button>
                <button
                  type="button"
                  onClick={() => setItems(prev => prev.map(it => ({ ...it, warehouse_source: 'CASA CUBANO' })))}
                  className="px-2 py-1 rounded-md text-xs font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-500/15 border border-purple-200 dark:border-purple-500/40 hover:bg-purple-100 cursor-pointer"
                >
                  Todo Cubano
                </button>
              </div>
            </div>
          </div>

          {/* Section 3: Restock Summary OR Payments / Abonos & Liquidation */}
          {isRestockMode ? (
            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 mb-4">
              <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 flex flex-col gap-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <Store size={17} className="text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs sm:text-sm font-black text-indigo-700 dark:text-indigo-300 uppercase tracking-wide">
                    3. Notas e Indicaciones para Almacén
                  </span>
                </div>
                <div>
                  <label className="form-label text-[11px] mb-1">Observaciones / Urgencia</label>
                  <input
                    type="text"
                    className="form-input text-xs h-10 w-full"
                    placeholder="Ej. Mandar temprano, prioridad taladros y discos..."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label text-[11px] mb-1">Sucursal / Tienda Destino</label>
                  <input
                    type="text"
                    className="form-input text-xs h-10 w-full"
                    placeholder="TIENDA CENTRAL"
                    value={destination}
                    onChange={e => setDestination(e.target.value)}
                  />
                </div>
              </div>

              <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-xs">
                <div>
                  <span className="text-xs font-black text-indigo-700 dark:text-indigo-300 uppercase tracking-wider block mb-3">
                    Resumen de Reposición a Tienda
                  </span>
                  <div className="flex justify-between py-2 border-b border-indigo-200/60 dark:border-indigo-500/20 text-xs sm:text-sm">
                    <span className="text-slate-600 dark:text-slate-300">Ítems solicitados:</span>
                    <span className="font-black text-slate-900 dark:text-white">{items.filter(it => it.sku || it.description).length}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-indigo-200/60 dark:border-indigo-500/20 text-xs sm:text-sm">
                    <span className="text-slate-600 dark:text-slate-300">Total Cajas:</span>
                    <span className="font-black font-mono text-indigo-700 dark:text-indigo-300 text-base">{totalBoxes} cajas</span>
                  </div>
                  <div className="flex justify-between py-2 text-xs sm:text-sm">
                    <span className="text-slate-600 dark:text-slate-300">Total Unidades:</span>
                    <span className="font-black font-mono text-slate-900 dark:text-white">{totalUnits} u.</span>
                  </div>
                </div>
                <div className="mt-3 p-2.5 rounded-xl text-center font-black text-[11px] sm:text-xs tracking-wider uppercase bg-indigo-600 text-white">
                  ESTADO: EN CURSO (SIN COBRO • EDITABLE HASTA LLEGADA)
                </div>
              </div>
            </div>
          ) : isQuoteMode ? (
            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 mb-5">
              <div className="bg-white dark:bg-slate-800/60 border border-teal-200 dark:border-teal-500/40 rounded-2xl p-4 sm:p-5 flex flex-col gap-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <FileText size={17} className="text-teal-600 dark:text-teal-400" />
                  <span className="text-xs sm:text-sm font-black text-teal-800 dark:text-teal-300 uppercase tracking-wide">
                    3. Condiciones y Observaciones de la Cotización
                  </span>
                </div>
                <div>
                  <label className="form-label text-[11px] mb-1">Observaciones / Validez / Condiciones</label>
                  <input
                    type="text"
                    className="form-input text-xs h-10 w-full"
                    placeholder="Ej. Precios válidos por 7 días, entrega inmediata en tienda o envío a destino..."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label text-[11px] mb-1">Destino / Ciudad referencial</label>
                  <input
                    type="text"
                    className="form-input text-xs h-10 w-full"
                    placeholder="Ej. Cochabamba / Sucre / La Paz..."
                    value={destination}
                    onChange={e => setDestination(e.target.value)}
                  />
                </div>
              </div>

              <div className="bg-teal-50/75 dark:bg-teal-950/35 border border-teal-300 dark:border-teal-500/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-xs">
                <div>
                  <span className="text-xs font-black text-teal-800 dark:text-teal-300 uppercase tracking-wider block mb-3">
                    Resumen de Cotización / Proforma
                  </span>
                  <div className="flex justify-between py-2 border-b border-teal-200/70 dark:border-teal-500/20 text-xs sm:text-sm">
                    <span className="text-slate-600 dark:text-slate-300">Ítems cotizados:</span>
                    <span className="font-black text-slate-900 dark:text-white">{items.filter(it => it.sku || it.description).length}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-teal-200/70 dark:border-teal-500/20 text-xs sm:text-sm">
                    <span className="text-slate-600 dark:text-slate-300">Total Cajas / Unid.:</span>
                    <span className="font-black font-mono text-slate-900 dark:text-white">{totalBoxes} cj ({totalUnits} u.)</span>
                  </div>
                  <div className="flex justify-between items-center pt-3">
                    <span className="font-black text-slate-800 dark:text-white text-sm">TOTAL COTIZACIÓN:</span>
                    <span className="font-black font-mono text-xl sm:text-2xl text-teal-700 dark:text-teal-300">
                      Bs {totalAmount.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
                <div className="mt-3 p-2.5 rounded-xl text-center font-black text-[11px] tracking-wider uppercase bg-teal-600 text-white">
                  COTIZACIÓN EN ESPERA • NO DESCUENTA STOCK NI SUMA A CAJA
                </div>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 mb-5">
            {/* Left: Abonos a Cuenta & Observaciones (Resaltado en verde esmeralda para ubicación inmediata en la App) */}
            <div className="bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/60 dark:from-emerald-950/35 dark:via-slate-900 dark:to-teal-950/25 border-2 border-emerald-400/80 dark:border-emerald-500/50 rounded-2xl p-4 sm:p-5 flex flex-col gap-4 shadow-sm">
              {/* Título resaltado de la sección */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-200/80 dark:border-emerald-500/30">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/30 shrink-0">
                    <DollarSign size={18} />
                  </div>
                  <div>
                    <span className="text-xs sm:text-sm font-black text-emerald-900 dark:text-emerald-300 uppercase tracking-wide block leading-tight">
                      3. Pagos a Cuenta & Abonos (A/C)
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700/85 dark:text-emerald-400/80">
                      Anota aquí si el cliente deja dinero a cuenta o paga ahora
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider shrink-0">
                  A/C
                </span>
              </div>

              {/* A. Historial de Pagos / Abonos ya registrados en la Nota */}
              {existingPayments.length > 0 && (
                <div style={{
                  marginBottom: '16px',
                  background: 'var(--bg-dark-surface, #ffffff)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  borderRadius: '10px',
                  padding: '12px',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--emerald-success, #059669)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Check size={14} />
                      Abonos Registrados ({existingPayments.length})
                    </span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--emerald-success, #059669)', fontFamily: 'var(--font-mono, monospace)' }}>
                      Total Cobrado: Bs {existingPaidSum.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {existingPayments.map((p, idx) => (
                      <div 
                        key={p.id || idx}
                        style={{
                          background: 'var(--bg-dark-card, #ffffff)',
                          border: '1px solid var(--border-subtle, #e2e8f0)',
                          borderRadius: '8px',
                          padding: '9px 12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          flexWrap: 'wrap',
                          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
                        }}
                      >
                        {/* Info Principal */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1 }}>
                          <span style={{
                            fontSize: '0.98rem',
                            fontWeight: 900,
                            color: 'var(--emerald-success, #059669)',
                            fontFamily: 'var(--font-mono, monospace)',
                            minWidth: '95px'
                          }}>
                            Bs {Number(p.amount || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>

                          <span style={{
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '5px',
                            background: 'rgba(2, 132, 199, 0.1)',
                            color: 'var(--cyan-primary, #0284c7)',
                            border: '1px solid rgba(2, 132, 199, 0.25)'
                          }}>
                            {p.payment_method}
                          </span>

                          <span style={{
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '5px',
                            background: 'rgba(99, 102, 241, 0.1)',
                            color: 'var(--indigo-brand, #6366f1)',
                            border: '1px solid rgba(99, 102, 241, 0.25)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            <User size={12} /> Cobró: {p.registered_by || 'VENTAS'}
                          </span>

                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700 }}>
                            <Calendar size={12} /> {p.payment_date}
                          </span>

                          {(p.payment_time || p.created_at) && (
                            <span style={{ fontSize: '0.70rem', color: '#059669', background: 'rgba(16, 185, 129, 0.12)', padding: '2px 6px', borderRadius: '5px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '3px', fontFamily: 'monospace' }}>
                              <Clock size={11} /> {p.payment_time || p.created_at.replace('T', ' ').slice(11, 16)}
                            </span>
                          )}

                          {p.account_info && (
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              ({p.account_info})
                            </span>
                          )}
                        </div>

                        {/* Botón para eliminar/anular si se equivocaron */}
                        {noteToEdit && (
                          <button
                            type="button"
                            onClick={() => handleDeleteExistingPayment(p)}
                            disabled={isDeletingPayment}
                            className="btn btn-secondary"
                            title="Anular / Eliminar este abono de la nota"
                            style={{
                              padding: '4px 10px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              background: 'rgba(244, 63, 94, 0.08)',
                              color: 'var(--rose-danger, #e11d48)',
                              border: '1px solid rgba(244, 63, 94, 0.3)',
                              borderRadius: '6px',
                              gap: '4px'
                            }}
                          >
                            <Trash2 size={13} />
                            <span>Anular</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* B. Registrar Nuevos Abonos a Cuenta */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {existingPayments.length > 0 ? 'Registrar Abono Adicional:' : 'Registrar Pago / Abono Inicial:'}
                  </span>
                  <button
                    type="button"
                    onClick={handleAddNewPayment}
                    className="btn btn-secondary"
                    style={{ fontSize: '0.72rem', padding: '3px 9px', color: 'var(--cyan-primary)', borderColor: 'rgba(6, 182, 212, 0.4)', gap: '4px', fontWeight: 700 }}
                  >
                    <Plus size={12} />
                    <span>Agregar Abono</span>
                  </button>
                </div>

                {newPayments.length === 0 ? (
                  <div style={{
                    padding: '14px',
                    borderRadius: '8px',
                    background: 'var(--bg-dark-surface, rgba(255, 255, 255, 0.03))',
                    border: '1px dashed var(--border-glass, rgba(255, 255, 255, 0.15))',
                    textAlign: 'center',
                    fontSize: '0.76rem',
                    color: 'var(--text-muted)'
                  }}>
                    <span>No hay nuevos abonos en borrador. </span>
                    <button
                      type="button"
                      onClick={handleAddNewPayment}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--cyan-primary)',
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: 0,
                        textDecoration: 'underline'
                      }}
                    >
                      Haz clic aquí para agregar un nuevo pago a cuenta.
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {newPayments.map(p => {
                      const totalRowMixto = (parseFloat(p.amount_cash) || 0) + (parseFloat(p.amount_qr) || 0) + (parseFloat(p.amount_discount) || 0);

                      return (
                        <div 
                          key={p.tempId} 
                          className="bg-white/95 dark:bg-slate-900/80 border-2 border-emerald-400/70 dark:border-emerald-500/45 rounded-xl p-3 flex flex-col gap-2.5 shadow-2xs"
                        >
                          {/* Encabezado: Cuenta QR + Cobró + Fecha/Hora exacta automática + Eliminar */}
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                            <div className="sm:col-span-4">
                              <label className="text-[11px] font-extrabold text-slate-700 dark:text-cyan-300 uppercase block mb-1">
                                Cuenta QR:
                              </label>
                              <select 
                                className="form-select text-xs font-extrabold py-1.5 px-2.5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg w-full h-[36px]"
                                value={p.qr_account || 'CUENTA JAIME'}
                                onChange={e => handleUpdateNewPayment(p.tempId, 'qr_account', e.target.value)}
                              >
                                <option value="CUENTA JAIME">CUENTA JAIME</option>
                                <option value="CUENTA BETHO">CUENTA BETHO</option>
                              </select>
                            </div>

                            <div className="sm:col-span-3">
                              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase block mb-1">
                                Cobrado por:
                              </label>
                              <input
                                type="text"
                                readOnly
                                value={p.registered_by || sellerName || 'SESIÓN ACTIVA'}
                                className="form-input text-xs font-black py-1.5 px-2.5 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white rounded-lg w-full h-[36px]"
                              />
                            </div>

                            <div className="sm:col-span-4">
                              <label className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 uppercase block mb-1">
                                Fecha y Hora (Exacta):
                              </label>
                              <div
                                className="flex items-center justify-center gap-1.5 px-2.5 rounded-lg bg-emerald-100/90 dark:bg-emerald-500/20 border border-emerald-400/70 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-mono font-black h-[36px]"
                                title="Se guarda automáticamente la fecha y hora exacta de Bolivia al momento de cobrar"
                              >
                                <Clock size={13} className="text-emerald-700 dark:text-emerald-300 shrink-0" />
                                <span>{getLocalDateIso()} • {getLocalTimeHm()}</span>
                              </div>
                            </div>

                            <div className="sm:col-span-1 flex justify-end">
                              <button 
                                type="button" 
                                onClick={() => handleRemoveNewPayment(p.tempId)}
                                className="h-[36px] w-[36px] rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center cursor-pointer"
                                title="Descartar este abono"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          </div>

                          {/* Montos Efectivo + QR + Rebaja (Con colores distintivos para identificación inmediata) */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            <div className="p-2 rounded-xl bg-emerald-50/90 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/35">
                              <label className="text-[11px] font-black text-emerald-800 dark:text-emerald-300 uppercase block mb-1">
                                Efectivo (Bs)
                              </label>
                              <input 
                                type="number" 
                                step="0.01" 
                                min="0"
                                inputMode="decimal"
                                className="form-input text-sm font-black py-1.5 px-2.5 bg-white dark:bg-slate-900 border-emerald-400 dark:border-emerald-500/50 text-emerald-950 dark:text-white rounded-lg w-full h-[38px] font-mono" 
                                placeholder="0.00"
                                value={p.amount_cash || ''}
                                onChange={e => handleUpdateNewPayment(p.tempId, 'amount_cash', e.target.value)}
                              />
                            </div>

                            <div className="p-2 rounded-xl bg-sky-50/90 dark:bg-sky-500/10 border border-sky-300 dark:border-sky-500/35">
                              <label className="text-[11px] font-black text-sky-800 dark:text-sky-300 uppercase block mb-1 truncate">
                                QR {p.qr_account === 'CUENTA BETHO' ? 'Betho' : 'Jaime'} (Bs)
                              </label>
                              <input 
                                type="number" 
                                step="0.01" 
                                min="0"
                                inputMode="decimal"
                                className="form-input text-sm font-black py-1.5 px-2.5 bg-white dark:bg-slate-900 border-sky-400 dark:border-sky-500/50 text-sky-950 dark:text-white rounded-lg w-full h-[38px] font-mono" 
                                placeholder="0.00"
                                value={p.amount_qr || ''}
                                onChange={e => handleUpdateNewPayment(p.tempId, 'amount_qr', e.target.value)}
                              />
                            </div>

                            <div className="col-span-2 sm:col-span-1 p-2 rounded-xl bg-purple-50/90 dark:bg-purple-500/10 border border-purple-300 dark:border-purple-500/35">
                              <label className="text-[11px] font-black text-purple-800 dark:text-purple-300 uppercase block mb-1">
                                Rebaja / Desc. (Bs)
                              </label>
                              <input 
                                type="number" 
                                step="0.01" 
                                min="0"
                                inputMode="decimal"
                                className="form-input text-sm font-black py-1.5 px-2.5 bg-white dark:bg-slate-900 border-purple-300 dark:border-purple-500/50 text-purple-800 dark:text-purple-200 rounded-lg w-full h-[38px] font-mono" 
                                placeholder="0.00"
                                value={p.amount_discount || ''}
                                onChange={e => handleUpdateNewPayment(p.tempId, 'amount_discount', e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-1.5 border-t border-cyan-200/70 dark:border-cyan-500/20">
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                              Total Liquidado {(parseFloat(p.amount_discount) || 0) > 0 ? '(Pago + Rebaja)' : '(Efectivo + QR)'}:
                            </span>
                            <span className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                              Bs {totalRowMixto.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Observaciones adicionales */}
              <div style={{ marginTop: '14px' }}>
                <label className="form-label" style={{ fontSize: '0.72rem' }}>Observaciones adicionales</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Notas de entrega, embalaje, chofer..."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>

              {/* Debajo de Observaciones: En Venta Rápida en Tienda NO pide destino/GPS porque se entrega directo EN TIENDA */}
              {dispatchChannel === 'VENTA_RAPIDA_TIENDA' ? (
                <div className="mt-2 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-500/40 rounded-xl p-3 flex items-center gap-2.5">
                  <Store size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="text-xs text-emerald-900 dark:text-emerald-200 font-bold">
                    Lugar de Entrega: <strong>EN TIENDA (Entrega inmediata en mostrador)</strong> • No requiere dirección ni GPS.
                  </div>
                </div>
              ) : (
              <div className="mt-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex flex-col gap-2.5">
                <div className="flex items-center gap-2">
                  <MapPin size={15} className="text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span className="text-xs font-extrabold text-cyan-700 dark:text-cyan-400 uppercase tracking-wide">
                    Destino & Ubicación de Entrega
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="form-label text-[11px] mb-1">Lugar / Destino de Entrega *</label>
                    <select 
                      className="form-select text-xs font-semibold h-10 w-full"
                      style={{ padding: '6px 12px', lineHeight: '1.3' }}
                      value={deliveryType}
                      onChange={e => setDeliveryType(e.target.value)}
                    >
                      <option value="A su tienda">A su tienda</option>
                      <option value="A su casa">A su casa</option>
                      <option value="A su almacén">A su almacén</option>
                      <option value="A su casa, tienda o almacén">A su casa, tienda o almacén</option>
                      <option value="Puesto en Mercado / Feria">Puesto en Mercado / Feria</option>
                      <option value="Agencia de Transporte / Encomienda">Agencia de Transporte / Encomienda</option>
                      <option value="Retiro en Tienda (Mostrador)">Retiro en Tienda (Mostrador)</option>
                      <option value="Otro">Otro (especificar en dirección)</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label text-[11px] mb-1">Dirección / Referencia de Destino</label>
                    <input 
                      type="text" 
                      className="form-input text-xs h-10 w-full" 
                      style={{ padding: '6px 12px', lineHeight: '1.3' }}
                      placeholder="Ej. MERCADO LA PAMPA / PASILLO 3"
                      value={destination}
                      onChange={e => setDestination(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="form-label text-[11px] m-0">
                      Ubicación GPS / Google Maps (Opcional)
                    </label>
                    {deliveryLocationUrl && (
                      <a 
                        href={deliveryLocationUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-[11px] text-cyan-600 dark:text-cyan-400 font-bold flex items-center gap-1 hover:underline"
                      >
                        <ExternalLink size={11} />
                        <span>Probar Mapa</span>
                      </a>
                    )}
                  </div>
                  <input 
                    type="text" 
                    className="form-input text-xs h-9 sm:h-10 py-1.5 px-2.5" 
                    placeholder="https://maps.app.goo.gl/... o coordenadas GPS"
                    value={deliveryLocationUrl}
                    onChange={e => setDeliveryLocationUrl(e.target.value)}
                  />
                </div>
              </div>
              )}
            </div>

            {/* Right: Resumen Económico */}
            <div className="bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-xs">
              <div>
                <span className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-3">
                  Liquidación de la Nota
                </span>

                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700/60 text-xs sm:text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Cajas / Unidades:</span>
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {totalBoxes} cajas ({totalUnits} unidades)
                  </span>
                </div>

                <div className="flex justify-between py-2.5 border-b border-slate-100 dark:border-slate-700/60 text-sm sm:text-base">
                  <span className="font-black text-slate-800 dark:text-slate-200">TOTAL NOTA:</span>
                  <span className="font-black text-slate-900 dark:text-white font-mono text-xl sm:text-2xl">
                    Bs {totalAmount.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700/60 text-xs sm:text-sm">
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">A CUENTA (A/C):</span>
                  <div className="text-right">
                    <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono text-base">
                      Bs {totalPaid.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    {existingPaidSum > 0 && (
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-300 font-medium">
                        Bs {existingPaidSum.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} registrado{newPaidSum > 0 ? ` + Bs ${newPaidSum.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} nuevo` : ''}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-between py-3 border-b-2 border-slate-200 dark:border-slate-700 text-sm sm:text-base">
                  <span className={`font-black ${balanceDue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    SALDO PENDIENTE:
                  </span>
                  <span className={`font-black font-mono text-xl sm:text-2xl ${balanceDue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    Bs {balanceDue.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Status Indicator */}
              <div 
                className="mt-4 p-2.5 rounded-xl text-center font-black text-xs sm:text-sm tracking-wider uppercase border"
                style={{
                  background: noteStatusBg,
                  color: noteStatusColor,
                  borderColor: noteStatusBorder
                }}
              >
                ESTADO: {noteStatusLabel}
              </div>
            </div>
          </div>
          )}

          {/* Control Estricto de Stock: Bloquea creación en Orden del Día / Notas y Reposición si falta inventario */}
          {!isQuoteMode && stockShortages.length > 0 && (
            <div className="bg-rose-50/95 dark:bg-rose-950/40 border-2 border-rose-400 dark:border-rose-500/70 rounded-2xl p-3.5 sm:p-4 space-y-2">
              <div className="flex items-start gap-2.5 text-rose-900 dark:text-rose-100">
                <AlertCircle size={19} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-black">
                    No se puede guardar el pedido: {stockShortages.length} producto(s) sin stock suficiente
                  </div>
                  <ul className="text-[11px] sm:text-xs text-rose-800 dark:text-rose-200 mt-1 space-y-1 list-disc pl-4">
                    {stockShortages.map(s => {
                      const sUnit = isDozenUnit(s.unit_med) ? 'DOC' : 'u.';
                      return (
                        <li key={s.product_id}>
                          <strong>{s.sku}</strong> ({s.description}) — Pediste <strong>{s.requested} {sUnit}</strong>, pero solo hay <strong>{s.available} {sUnit}</strong> disponibles (faltan <strong>{s.missing} {sUnit}</strong>)
                          {s.committed > 0 ? ` • ${s.committed} ${sUnit} apartados en entregas pendientes` : ''}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300 mt-1.5 mb-0">
                    Ajusta la cantidad (puedes usar el botón "Ajustar a disponible" en cada fila, media caja 0.5 o cargar stock en Almacén) para continuar.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Alerta de Edición Simultánea (2 personas editando la misma lista a la vez) */}
          {concurrentConflict && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-500/70 rounded-2xl p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-start gap-2.5 text-amber-950 dark:text-amber-100">
                <AlertCircle size={19} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black">
                    Edición Simultánea Detectada — Tu cambio se detuvo para no borrar lo del otro usuario
                  </div>
                  <p className="text-[11px] sm:text-xs text-amber-900 dark:text-amber-200 mt-0.5 leading-snug">
                    {concurrentConflict.message}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleMergeConcurrentChanges}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Check size={14} />
                  <span>Combinar listas (Mantener lo de ambos)</span>
                </button>
                <button
                  type="button"
                  onClick={handleReloadLatestNote}
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={13} />
                  <span>Recargar versión del servidor</span>
                </button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl p-3 flex items-center gap-2 text-xs sm:text-sm text-rose-600 dark:text-rose-400">
              <AlertCircle size={16} />
              <span>{errorMessage}</span>
            </div>
          )}
          </div>

          {/* Footer Fijo y Compacto (No tapa el contenido al hacer scroll en celular) */}
          <div className="px-3.5 py-2.5 sm:px-5 sm:py-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-row gap-2 sm:justify-end shrink-0">
            <button 
              type="button" 
              onClick={onClose} 
              className="py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 justify-center cursor-pointer" 
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              className={`py-2.5 px-4 sm:px-6 font-black text-xs sm:text-sm shadow-md gap-2 justify-center flex-1 sm:flex-none rounded-xl inline-flex items-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isRestockMode
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-900/20'
                  : isQuoteMode
                    ? 'bg-teal-600 hover:bg-teal-500 text-white shadow-teal-900/20'
                    : 'btn btn-primary shadow-cyan-900/20'
              }`}
              disabled={isSubmitting || (!isQuoteMode && stockShortages.length > 0)}
            >
              <Save size={16} />
              <span>
                {isSubmitting 
                  ? (noteToEdit ? 'Actualizando...' : 'Guardando...') 
                  : isRestockMode
                    ? (noteToEdit ? 'Guardar Cambios en Reposición' : 'Enviar Pedido a Almacén')
                    : isQuoteMode
                      ? (noteToEdit ? 'Guardar Cambios en Cotización' : 'Guardar Cotización / Proforma')
                      : (noteToEdit ? 'Guardar Cambios en Nota' : 'Confirmar y Despachar Nota')}
              </span>
            </button>
          </div>
        </form>
        )}
      </div>

      {/* Modal de Selección Múltiple (Carrito Rápido para cargar varias medidas/productos de golpe) */}
      <MultiProductPickerModal
        isOpen={isMultiPickerOpen}
        onClose={() => setIsMultiPickerOpen(false)}
        onConfirm={handleAddMultipleProducts}
        products={products}
        existingProductIds={new Set(items.map(it => it.product_id).filter(Boolean))}
        liveStockOverrides={liveStockOverrides}
        ownCommittedMap={ownCommittedMap}
        isStoreOrigin={dispatchChannel === 'VENTA_RAPIDA_TIENDA'}
        isRestockMode={isRestockMode}
        isQuoteMode={isQuoteMode}
        defaultSaleMode={dispatchChannel === 'VENTA_RAPIDA_TIENDA' ? 'UNIDAD' : 'CAJA'}
      />
    </div>,
    document.body
  );
}
