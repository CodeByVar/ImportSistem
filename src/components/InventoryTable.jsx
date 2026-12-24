import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Download, 
  Package,
  Tag,
  FileText,
  Edit3,
  MapPin,
  Pin,
  User,
  TrendingUp,
  DollarSign,
  Lock,
  Copy,
  Check,
  FileCheck,
  Calendar,
  X,
  ClipboardCheck
} from 'lucide-react';
import { formatNumber } from '../utils/formatters';
import { smartSearchProducts } from '../utils/productSearch';
import PriceAdjustmentModal from './PriceAdjustmentModal';
import StockAuditModal from './StockAuditModal';

export default function InventoryTable({ 
  products = [], 
  onOpenNewMovement, 
  onEditProduct,
  initialFilter = 'all',
  userRole = 'SUPER_ADMIN',
  onRefreshData
}) {
  const [activeSubTab, setActiveSubTab] = useState('CATALOG'); // 'CATALOG' | 'POLICIES' | 'COSTS'
  const [isPriceAdjustmentOpen, setIsPriceAdjustmentOpen] = useState(false);
  const [isStockAuditOpen, setIsStockAuditOpen] = useState(false);
  const [pendingAuditsCount, setPendingAuditsCount] = useState(0);
  const [copiedPolicyId, setCopiedPolicyId] = useState(null);

  // ——— Flags de visibilidad según rol ———
  const canSeeCosts  = ['SUPER_ADMIN', 'ADMIN'].includes(userRole);
  const canAuditStock = ['SUPER_ADMIN', 'ADMIN', 'ALMACEN'].includes(userRole);
  const canSeePrices = ['SUPER_ADMIN', 'ADMIN', 'VENTAS', 'CAJA'].includes(userRole);
  const canSeeWholesaleOnly = userRole === 'ALMACEN';
  const isAlmacen    = userRole === 'ALMACEN';

  useEffect(() => {
    if (!canAuditStock) return;
    fetch('/api/stock-audits')
      .then(r => r.json())
      .then(res => {
        if (res.success && Array.isArray(res.data)) {
          const active = res.data.filter(a => a.status !== 'APROBADO' && a.status !== 'CANCELADO');
          setPendingAuditsCount(active.length);
        }
      })
      .catch(() => {});
  }, [canAuditStock, isStockAuditOpen]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('Todas');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [selectedPolicy, setSelectedPolicy] = useState('Todas');
  const [policyStatusFilter, setPolicyStatusFilter] = useState('all'); // 'all' | 'with_policy' | 'without_policy'
  const [stockStatusFilter, setStockStatusFilter] = useState(initialFilter); // 'all', 'critical', 'healthy', 'in_stock'
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);

  // Unique brands & categories
  const brands = useMemo(() => ['Todas', ...new Set(products.map(p => p.brand).filter(Boolean))], [products]);
  const categories = useMemo(() => ['Todas', ...new Set(products.map(p => p.category).filter(Boolean))], [products]);

  // Agrupación de Pólizas de Importación (DIM / DUI)
  const policyGroups = useMemo(() => {
    const map = new Map();
    let productsWithPolicyCount = 0;
    let unitsWithPolicyCount = 0;

    for (const p of products) {
      const pol = String(p.customs_policy || '').trim();
      if (!pol) continue;
      productsWithPolicyCount++;
      const st = Math.max(0, Number(p.current_stock) || 0);
      unitsWithPolicyCount += st;

      if (!map.has(pol)) {
        map.set(pol, {
          policy: pol,
          count: 0,
          inStockCount: 0,
          totalUnits: 0,
          brands: new Set(),
          warehouses: new Set(),
          entryYear: p.entry_year || '',
          entryDate: p.entry_date || ''
        });
      }
      const g = map.get(pol);
      g.count += 1;
      if (st > 0) g.inStockCount += 1;
      g.totalUnits += st;
      if (p.brand) g.brands.add(p.brand);
      if (p.warehouse) g.warehouses.add(p.warehouse);
      if (!g.entryYear && p.entry_year) g.entryYear = p.entry_year;
      if (!g.entryDate && p.entry_date) g.entryDate = p.entry_date;
    }

    const list = Array.from(map.values())
      .map(g => ({
        ...g,
        brandsList: Array.from(g.brands).join(', '),
        warehousesList: Array.from(g.warehouses).join(', ')
      }))
      .sort((a, b) => b.count - a.count);

    return {
      list,
      totalUniquePolicies: list.length,
      productsWithPolicyCount,
      productsWithoutPolicyCount: Math.max(0, products.length - productsWithPolicyCount),
      unitsWithPolicyCount
    };
  }, [products]);

  // Filter products (Buscador inteligente: prioriza Código SKU primero, luego nombre y abreviaturas)
  const filteredProducts = useMemo(() => {
    const preFiltered = products.filter(p => {
      const matchesBrand = selectedBrand === 'Todas' || p.brand === selectedBrand;
      const matchesCategory = selectedCategory === 'Todas' || p.category === selectedCategory;

      const pol = String(p.customs_policy || '').trim();
      const matchesPolicySelect = selectedPolicy === 'Todas' || pol === selectedPolicy;
      let matchesPolicyStatus = true;
      if (activeSubTab === 'POLICIES') {
        if (policyStatusFilter === 'with_policy') matchesPolicyStatus = Boolean(pol);
        if (policyStatusFilter === 'without_policy') matchesPolicyStatus = !pol;
      }

      const matchesRoleFilter = isAlmacen
        ? (Number(p.current_stock) || 0) > 0
        : true;

      let matchesStock = true;
      const curStock = Number(p.current_stock) || 0;
      if (stockStatusFilter === 'critical') {
        matchesStock = curStock <= (p.min_stock || 0);
      } else if (stockStatusFilter === 'healthy') {
        matchesStock = curStock > (p.min_stock || 0);
      } else if (stockStatusFilter === 'in_stock') {
        matchesStock = curStock > 0;
      }

      return matchesBrand && matchesCategory && matchesPolicySelect && matchesPolicyStatus && matchesStock && matchesRoleFilter;
    });

    const term = searchTerm.trim();
    return term ? smartSearchProducts(preFiltered, term) : preFiltered;
  }, [products, searchTerm, selectedBrand, selectedCategory, selectedPolicy, policyStatusFilter, activeSubTab, stockStatusFilter, isAlmacen]);

  // Resumen financiero confidencial para la pestaña 3 (Costos FOB & Capital en $us)
  const costSummary = useMemo(() => {
    if (!canSeeCosts) return { totalCapitalUsd: 0, totalSaleValueBob: 0, inStockItemsCount: 0 };
    let totalCapitalUsd = 0;
    let totalSaleValueBob = 0;
    let inStockItemsCount = 0;

    for (const p of filteredProducts) {
      const st = Math.max(0, Number(p.current_stock) || 0);
      if (st <= 0) continue;
      inStockItemsCount++;
      const netCostUsd = Number(p.landed_cost || p.fob_price || 0);
      const itemCapital = st * netCostUsd;
      const mayorBs = Number(p.wholesale_price || p.sale_price || 0);
      totalCapitalUsd += itemCapital;
      totalSaleValueBob += (st * mayorBs);
    }

    return {
      totalCapitalUsd,
      totalSaleValueBob,
      inStockItemsCount
    };
  }, [filteredProducts, canSeeCosts]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage));
  const paginatedProducts = filteredProducts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleSearchChange = (val) => {
    setSearchTerm(val);
    setCurrentPage(1);
  };

  const handleBrandChange = (val) => {
    setSelectedBrand(val);
    setCurrentPage(1);
  };

  const handleCategoryChange = (val) => {
    setSelectedCategory(val);
    setCurrentPage(1);
  };

  const handleStockFilterChange = (val) => {
    setStockStatusFilter(val);
    setCurrentPage(1);
  };

  const handleCopyPolicy = (policyText, rowKey) => {
    if (!policyText) return;
    navigator.clipboard?.writeText(policyText);
    setCopiedPolicyId(rowKey);
    setTimeout(() => setCopiedPolicyId(null), 1800);
  };

  // Export to CSV (Adapta las columnas según la pestaña activa y permisos)
  const handleExportCSV = () => {
    const includeConfidentialCosts = canSeeCosts && activeSubTab === 'COSTS';
    const headers = includeConfidentialCosts
      ? ['SKU', 'Producto', 'Marca', 'Categoria', 'Bodega', 'Poliza', 'Cajas', 'Unid_x_Caja', 'Costo_FOB_USD', 'Descuento_USD', 'Costo_Neto_Landed_USD', 'Tipo_Cambio', 'Precio_Mayor_Bs', 'Precio_Caja_Bs', 'Precio_Especial_Bs', 'Stock_Actual', 'Capital_USD', 'Anio_Entrada', 'Fecha_Entrada']
      : ['SKU', 'Producto', 'Marca', 'Categoria', 'Bodega', 'Poliza', 'Cajas_Disp', 'Unid_x_Caja', 'Stock_Unidades', 'Precio_Mayor_Bs', 'Precio_Caja_Bs', 'Precio_Especial_Bs'];

    const rows = filteredProducts.map(p => {
      const st = Math.max(0, Number(p.current_stock) || 0);
      const upb = Math.max(1, Number(p.units_per_box) || 1);
      const boxes = Math.floor(st / upb);
      const netCost = Number(p.landed_cost || p.fob_price || 0);

      if (includeConfidentialCosts) {
        return [
          `"${p.sku}"`,
          `"${(p.name || '').replace(/"/g, '""')}"`,
          `"${p.brand || 'UYUSTOOLS'}"`,
          `"${p.category || ''}"`,
          `"${p.warehouse || 'CASA CUBANO'}"`,
          `"${p.customs_policy || ''}"`,
          boxes,
          upb,
          Number(p.fob_price || 0).toFixed(2),
          Number(p.tariff_cost || 0).toFixed(2),
          netCost.toFixed(2),
          Number(p.exchange_rate || 11.5).toFixed(2),
          Number(p.wholesale_price || p.sale_price || 0).toFixed(2),
          Number(p.box_price || 0).toFixed(2),
          Number(p.special_price || 0).toFixed(2),
          st,
          (st * netCost).toFixed(2),
          `"${p.entry_year || ''}"`,
          `"${p.entry_date || ''}"`
        ];
      }

      return [
        `"${p.sku}"`,
        `"${(p.name || '').replace(/"/g, '""')}"`,
        `"${p.brand || 'UYUSTOOLS'}"`,
        `"${p.category || ''}"`,
        `"${p.warehouse || 'CASA CUBANO'}"`,
        `"${p.customs_policy || ''}"`,
        boxes,
        upb,
        st,
        Number(p.wholesale_price || p.sale_price || 0).toFixed(2),
        Number(p.box_price || 0).toFixed(2),
        Number(p.special_price || 0).toFixed(2)
      ];
    });

    const suffix = activeSubTab === 'POLICIES' && selectedPolicy !== 'Todas'
      ? `Poliza_${selectedPolicy}`
      : activeSubTab === 'COSTS'
        ? 'Costos_Capital'
        : 'Catalogo_Stock';

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SISCONTROL_${suffix}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="glass-panel" style={{ padding: '22px', marginBottom: '28px' }}>
      {/* Header Principal */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px',
        marginBottom: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 182, 212, 0.2))',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--emerald-success)'
          }}>
            <Package size={22} />
          </div>
          <div>
            <h3 className="font-heading" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span>Stock Inventario</span>
              <span className="badge badge-indigo" style={{ fontSize: '0.72rem' }}>
                {isAlmacen ? `${filteredProducts.length.toLocaleString()} con Stock` : `${products.length.toLocaleString()} Productos`}
              </span>
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {activeSubTab === 'CATALOG' && 'Vista limpia de mostrador y almacén: Precios de venta (Bs), Cajas y Stock Disponible (Sin costos FOB expuestos)'}
              {activeSubTab === 'POLICIES' && 'Buscador inteligente de Pólizas de Importación (DIM / DUI Aduana) por código de producto o número de póliza'}
              {activeSubTab === 'COSTS' && 'Apartado Privado de Gerencia: Costo FOB ($us), % Descuento, Costo Neto Landed, Capital Invertido y Reajuste Dólar'}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {canAuditStock && (
            <button
              type="button"
              onClick={() => setIsStockAuditOpen(true)}
              className="btn btn-primary"
              style={{
                fontSize: '0.80rem',
                padding: '8px 14px',
                gap: '7px',
                background: 'linear-gradient(135deg, #0B2241 0%, #153663 100%)',
                borderColor: '#0B2241',
                color: '#ffffff',
                fontWeight: 800
              }}
              title="Iniciar o revisar conteos físicos de almacén contra el stock del sistema"
            >
              <ClipboardCheck size={15} />
              <span>Revisión de Stock</span>
              {pendingAuditsCount > 0 && (
                <span style={{
                  background: '#FF8C00',
                  color: '#0D0D0D',
                  borderRadius: '999px',
                  padding: '1px 7px',
                  fontSize: '0.70rem',
                  fontWeight: 900
                }}>
                  {pendingAuditsCount}
                </span>
              )}
            </button>
          )}

          {canSeeCosts && (
            <button 
              type="button"
              onClick={() => setIsPriceAdjustmentOpen(true)}
              className="btn btn-primary"
              style={{ fontSize: '0.80rem', padding: '8px 14px', gap: '7px', background: '#FF8C00', borderColor: '#FF8C00', color: '#0D0D0D', fontWeight: 800 }}
              title="Reajustar precios masivamente por tipo de cambio de dólar o porcentaje por marca/rubro"
            >
              <TrendingUp size={15} />
              <span>Reajustar Precios (Dólar / Rubro)</span>
            </button>
          )}

          <button 
            onClick={handleExportCSV}
            className="btn btn-secondary"
            style={{ fontSize: '0.80rem', padding: '8px 14px', gap: '7px' }}
          >
            <Download size={15} />
            <span>Exportar Vista (.csv)</span>
          </button>
        </div>
      </div>

      {/* Selector de Apartados (3 Pestañas: 1. Stock & Precios | 2. Pólizas DIM/Aduana | 3. Costos FOB & Capital $us) */}
      <div className="mb-4 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => { setActiveSubTab('CATALOG'); setCurrentPage(1); }}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'CATALOG'
              ? 'bg-[#0D0D0D] text-white dark:bg-[#FF8C00] dark:text-[#0D0D0D] shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
          }`}
        >
          <Package size={14} />
          <span>1. Stock & Precios de Venta (Bs)</span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveSubTab('POLICIES'); setCurrentPage(1); }}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'POLICIES'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
          }`}
        >
          <FileCheck size={14} />
          <span>2. Pólizas de Importación (Aduana)</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
            {policyGroups.totalUniquePolicies} pólizas
          </span>
        </button>

        {canSeeCosts && (
          <button
            type="button"
            onClick={() => { setActiveSubTab('COSTS'); setCurrentPage(1); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition-all cursor-pointer ml-auto ${
              activeSubTab === 'COSTS'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 hover:bg-indigo-500/20'
            }`}
          >
            <Lock size={13} />
            <span>3. Costos FOB, Capital ($us) & Dólar (Privado)</span>
          </button>
        )}
      </div>

      {/* =====================================================================
          PANEL ESPECIAL PESTAÑA 2: BUSCADOR Y TARJETAS DE PÓLIZAS (DIM / DUI)
         ===================================================================== */}
      {activeSubTab === 'POLICIES' && (
        <div className="mb-5 p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/25 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 m-0">
                <FileText size={16} className="text-emerald-500" />
                <span>Control y Buscador de Pólizas de Importación (DUI / DIM)</span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0 mt-0.5">
                Escribe el código SKU o nombre de cualquier herramienta en el buscador para ver su Póliza exacta y copiarla en 1 clic, o selecciona una Póliza abajo para listar toda su mercadería.
              </p>
            </div>

            {/* Filtro rápido Con Póliza / Sin Póliza */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
              <button
                type="button"
                onClick={() => { setPolicyStatusFilter('all'); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  policyStatusFilter === 'all' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Todos ({products.length})
              </button>
              <button
                type="button"
                onClick={() => { setPolicyStatusFilter('with_policy'); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  policyStatusFilter === 'with_policy' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Con Póliza ({policyGroups.productsWithPolicyCount})
              </button>
              <button
                type="button"
                onClick={() => { setPolicyStatusFilter('without_policy'); setSelectedPolicy('Todas'); setCurrentPage(1); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  policyStatusFilter === 'without_policy' ? 'bg-amber-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Sin Póliza ({policyGroups.productsWithoutPolicyCount})
              </button>
            </div>
          </div>

          {/* Selector desplegable de Pólizas + Chips de Pólizas Principales */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="sm:w-72 shrink-0">
              <select
                className="form-select text-xs font-mono font-bold w-full"
                value={selectedPolicy}
                onChange={(e) => {
                  setSelectedPolicy(e.target.value);
                  if (e.target.value !== 'Todas') setPolicyStatusFilter('all');
                  setCurrentPage(1);
                }}
              >
                <option value="Todas">Todas las Pólizas ({policyGroups.totalUniquePolicies} registradas)</option>
                {policyGroups.list.map(g => (
                  <option key={g.policy} value={g.policy}>
                    {g.policy} — {g.count} prod. ({g.brandsList})
                  </option>
                ))}
              </select>
            </div>

            {selectedPolicy !== 'Todas' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyPolicy(selectedPolicy, 'selected-banner')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedPolicyId === 'selected-banner' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedPolicyId === 'selected-banner' ? '¡Póliza Copiada!' : `Copiar ${selectedPolicy}`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setSelectedPolicy('Todas'); setCurrentPage(1); }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <X size={13} />
                  <span>Ver todas</span>
                </button>
              </div>
            )}

            {/* Top Pólizas Rápidas */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 flex-1">
              {policyGroups.list.slice(0, 6).map(g => (
                <button
                  key={g.policy}
                  type="button"
                  onClick={() => {
                    setSelectedPolicy(prev => prev === g.policy ? 'Todas' : g.policy);
                    setPolicyStatusFilter('all');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold shrink-0 border transition-all cursor-pointer ${
                    selectedPolicy === g.policy
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                  }`}
                  title={`Marca: ${g.brandsList} • Unidades: ${formatNumber(g.totalUnits)}`}
                >
                  {g.policy} <span className="opacity-75">({g.count})</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PANEL ESPECIAL PESTAÑA 3: RESUMEN PRIVADO DE CAPITAL EN $US Y COSTOS
         ===================================================================== */}
      {activeSubTab === 'COSTS' && canSeeCosts && (
        <div className="mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/25">
            <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 uppercase flex items-center justify-between">
              <span>Capital en Stock ($us)</span>
              <DollarSign size={14} />
            </div>
            <div className="text-lg sm:text-xl font-black font-mono text-slate-900 dark:text-white mt-1">
              $ {costSummary.totalCapitalUsd.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Suma real (Stock Actual × Costo Neto Landed $) de la vista filtrada
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/25">
            <div className="text-[11px] font-bold text-cyan-700 dark:text-cyan-300 uppercase flex items-center justify-between">
              <span>Valorización a Precio Mayor (Bs)</span>
              <TrendingUp size={14} />
            </div>
            <div className="text-lg sm:text-xl font-black font-mono text-slate-900 dark:text-white mt-1">
              Bs {costSummary.totalSaleValueBob.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Calculado sobre {costSummary.inStockItemsCount.toLocaleString()} productos con stock disponible
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col justify-between">
            <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase">
              Control de Tipo de Cambio ($us / Bs)
            </div>
            <div className="my-1">
              <button
                type="button"
                onClick={() => setIsPriceAdjustmentOpen(true)}
                className="w-full py-2 px-3 rounded-xl bg-[#FF8C00] hover:bg-[#e67e00] text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <TrendingUp size={14} />
                <span>Abrir Reajuste por Dólar / Marca</span>
              </button>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">
              Actualiza precios Mayor, Caja y Especial con vista previa
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar General */}
      <div style={{
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap',
        marginBottom: '18px',
        alignItems: 'center'
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 260px', minWidth: '220px' }}>
          <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="form-input"
            placeholder={
              activeSubTab === 'POLICIES'
                ? 'Escribe el código SKU (ej. DSM06-115), nombre o número de póliza DI-2026...'
                : 'Buscar por código SKU, nombre de producto, marca o bodega...'
            }
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            style={{ paddingLeft: '36px' }}
          />
        </div>

        {/* Brand Filter */}
        {brands.length > 2 && (
          <div style={{ minWidth: '165px' }}>
            <select 
              className="form-select"
              value={selectedBrand}
              onChange={(e) => handleBrandChange(e.target.value)}
              style={{ fontWeight: 600, color: 'var(--cyan-primary)' }}
            >
              {brands.map(b => (
                <option key={b} value={b}>Marca: {b}</option>
              ))}
            </select>
          </div>
        )}

        {/* Category Filter */}
        <div style={{ minWidth: '175px' }}>
          <select 
            className="form-select"
            value={selectedCategory}
            onChange={(e) => handleCategoryChange(e.target.value)}
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>Rubro: {cat}</option>
            ))}
          </select>
        </div>

        {/* Stock Status Filter */}
        <div style={{
          display: 'flex',
          background: 'rgba(0, 0, 0, 0.3)',
          borderRadius: '10px',
          padding: '3px',
          border: '1px solid var(--border-subtle)'
        }}>
          <button
            onClick={() => handleStockFilterChange('all')}
            className="btn"
            style={{
              padding: '6px 10px',
              fontSize: '0.75rem',
              borderRadius: '8px',
              border: 'none',
              background: stockStatusFilter === 'all' ? 'var(--cyan-primary)' : 'transparent',
              color: stockStatusFilter === 'all' ? '#ffffff' : 'var(--text-muted)'
            }}
          >
            Todos
          </button>
          <button
            onClick={() => handleStockFilterChange('in_stock')}
            className="btn"
            style={{
              padding: '6px 10px',
              fontSize: '0.75rem',
              borderRadius: '8px',
              border: 'none',
              background: stockStatusFilter === 'in_stock' ? 'var(--emerald-success)' : 'transparent',
              color: stockStatusFilter === 'in_stock' ? '#ffffff' : 'var(--text-muted)'
            }}
          >
            Con Stock &gt; 0
          </button>
          <button
            onClick={() => handleStockFilterChange('critical')}
            className="btn"
            style={{
              padding: '6px 10px',
              fontSize: '0.75rem',
              borderRadius: '8px',
              border: 'none',
              background: stockStatusFilter === 'critical' ? 'var(--rose-danger)' : 'transparent',
              color: stockStatusFilter === 'critical' ? '#ffffff' : 'var(--text-muted)'
            }}
          >
            Agotado / Crítico
          </button>
        </div>
      </div>

      {/* =====================================================================
          TABLA SEGÚN EL APARTADO ACTIVO
         ===================================================================== */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            {activeSubTab === 'POLICIES' ? (
              <tr>
                <th>SKU / Código</th>
                <th>Producto & Marca</th>
                <th>N° de Póliza (DIM / DUI Aduana)</th>
                <th>Bodega</th>
                <th>Año / Fecha Entrada</th>
                <th>Stock Actual</th>
                {canSeeCosts && <th style={{ width: '90px', textAlign: 'center' }}>Acciones</th>}
              </tr>
            ) : activeSubTab === 'COSTS' && canSeeCosts ? (
              <tr>
                <th>SKU / Código</th>
                <th>Producto & Marca</th>
                <th style={{ textAlign: 'right' }}>Costo FOB ($us)</th>
                <th style={{ textAlign: 'right' }}>Desc. ($)</th>
                <th style={{ textAlign: 'right' }}>Costo Neto Landed ($us)</th>
                <th style={{ textAlign: 'center' }}>T.C. ($)</th>
                <th style={{ textAlign: 'right' }}>P. Mayor (Bs)</th>
                <th style={{ textAlign: 'right' }}>Stock Actual</th>
                <th style={{ textAlign: 'right' }}>Capital en $us</th>
                <th>Entrada</th>
                <th style={{ width: '85px', textAlign: 'center' }}>Acciones</th>
              </tr>
            ) : (
              /* PESTAÑA 1 (POR DEFECTO): CATÁLOGO LIMPIO SIN COSTOS FOB EN PANTALLA */
              <tr>
                <th>SKU / Código</th>
                <th>Producto & Marca / Bodega</th>
                <th>Rubro</th>
                {(canSeePrices || canSeeWholesaleOnly) && <th style={{ textAlign: 'right' }}>Precio Mayor (Bs)</th>}
                {canSeePrices && !canSeeWholesaleOnly && <th style={{ textAlign: 'right' }}>Precio Caja (Bs)</th>}
                {canSeePrices && !canSeeWholesaleOnly && <th style={{ textAlign: 'right' }}>Precio Especial (Bs)</th>}
                <th style={{ width: '200px' }}>Stock Físico & Cajas Disp.</th>
                {!isAlmacen && (
                  <th style={{ width: '210px' }}>
                    <span className="inline-flex items-center gap-1.5">
                      <Package size={13} />
                      <span>Reservas (Cajas / Cliente)</span>
                    </span>
                  </th>
                )}
                {canSeeCosts && <th style={{ width: '85px', textAlign: 'center' }}>Acciones</th>}
              </tr>
            )}
          </thead>

          <tbody>
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan="11" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  No se encontraron productos con los filtros seleccionados.
                </td>
              </tr>
            ) : (
              paginatedProducts.map((p) => {
                const reservedUnits = Number(p.total_reserved_units) || 0;
                const reservedBoxes = Number(p.total_reserved_boxes) || 0;
                const committedUnits = Number(p.committed_delivery_units) || 0;
                const rawStock = Math.max(0, Number(p.current_stock) || 0);
                const upb = Math.max(1, Number(p.units_per_box) || 1);
                const physicalBoxes = Math.floor(rawStock / upb);
                const availUnits = Math.round(Math.max(0, rawStock - reservedUnits - committedUnits) * 10000) / 10000;
                const availBoxes = Math.floor(availUnits / upb);

                const isCritical = availUnits <= (p.min_stock || 0);
                const isOutOfStock = availUnits <= 0;
                const stockRatio = p.min_stock > 0 ? Math.min((availUnits / (p.min_stock * 2)) * 100, 100) : 50;
                const mayorPrice = Number(p.wholesale_price || p.sale_price || 0);
                const fobUsd = Number(p.fob_price || 0);
                const discUsd = Number(p.tariff_cost || 0);
                const netLandedUsd = Number(p.landed_cost || fobUsd || 0);
                const rate = Number(p.exchange_rate || 11.5);
                const rowCapitalUsd = rawStock * netLandedUsd;
                const policyStr = String(p.customs_policy || '').trim();
                const isDocProduct = /^DOC/i.test(String(p.unit || '').trim());
                const unitTag = isDocProduct ? 'DOC' : 'u';

                /* FILA MODO 2: BUSCADOR DE PÓLIZAS */
                if (activeSubTab === 'POLICIES') {
                  return (
                    <tr key={p.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 700, color: 'var(--cyan-primary)' }}>
                        {p.sku}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.86rem' }}>{p.name}</div>
                        <span style={{ fontSize: '0.72rem', color: 'var(--indigo-brand)', fontWeight: 700 }}>
                          {p.brand || 'UYUSTOOLS'}
                        </span>
                      </td>
                      <td>
                        {policyStr ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => { setSelectedPolicy(policyStr); setCurrentPage(1); }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 font-mono text-xs font-black hover:bg-emerald-500/25 cursor-pointer"
                              title="Filtrar todos los productos de esta Póliza"
                            >
                              {policyStr}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyPolicy(policyStr, p.id)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                              title="Copiar número de Póliza"
                            >
                              {copiedPolicyId === p.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                              <span className="text-[10px] font-bold">{copiedPolicyId === p.id ? 'Copiado' : 'Copiar'}</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs italic text-slate-500">Sin póliza registrada</span>
                        )}
                      </td>
                      <td className="text-xs text-slate-300 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} className="text-cyan-400" />
                          <span>{p.warehouse || 'CASA CUBANO'}</span>
                        </span>
                      </td>
                      <td className="text-xs font-mono text-slate-300">
                        {p.entry_date || p.entry_year ? (
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={11} className="text-slate-400" />
                            <span>{p.entry_date || p.entry_year}</span>
                          </span>
                        ) : '-'}
                      </td>
                      <td className="font-mono text-xs font-bold">
                        <span style={{ color: rawStock > 0 ? '#34d399' : '#94a3b8' }}>
                          {formatNumber(rawStock)} {unitTag}{isDocProduct ? '' : '.'}
                        </span>
                        {physicalBoxes > 0 && (
                          <span className="text-slate-400 ml-1">({physicalBoxes} cj)</span>
                        )}
                      </td>
                      {canSeeCosts && (
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => onEditProduct && onEditProduct(p)}
                            className="btn btn-secondary"
                            style={{ fontSize: '0.72rem', padding: '3px 8px', gap: '4px', color: '#FF8C00' }}
                          >
                            <Edit3 size={11} />
                            <span>Editar</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                }

                /* FILA MODO 3: COSTOS FOB, LANDED Y CAPITAL EN $US (PRIVADO GERENCIA) */
                if (activeSubTab === 'COSTS' && canSeeCosts) {
                  return (
                    <tr key={p.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 700, color: 'var(--cyan-primary)' }}>
                        {p.sku}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.85rem' }}>{p.name}</div>
                        <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)', display: 'flex', gap: '8px' }}>
                          <span style={{ color: 'var(--indigo-brand)', fontWeight: 600 }}>{p.brand || 'UYUSTOOLS'}</span>
                          <span>• {upb} u/cj</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: '#f87171', fontWeight: 600 }}>
                        ${fobUsd.toFixed(2)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {discUsd > 0 ? `-$${discUsd.toFixed(2)}` : '-'}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#34d399', fontSize: '0.86rem' }}>
                        ${netLandedUsd.toFixed(2)}
                      </td>
                      <td style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: '#38bdf8' }}>
                        {rate.toFixed(2)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#f8fafc', fontSize: '0.84rem' }}>
                        Bs {mayorPrice.toFixed(2)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 700, color: rawStock > 0 ? '#34d399' : '#64748b' }}>
                        {formatNumber(rawStock)} u {physicalBoxes > 0 ? `(${physicalBoxes} cj)` : ''}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800, color: rowCapitalUsd > 0 ? '#fbbf24' : '#64748b', fontSize: '0.85rem' }}>
                        ${rowCapitalUsd.toFixed(2)}
                      </td>
                      <td style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                        {p.entry_date || p.entry_year || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => onEditProduct && onEditProduct(p)}
                          className="btn btn-secondary"
                          style={{ fontSize: '0.72rem', padding: '3px 8px', gap: '4px', color: '#FF8C00' }}
                        >
                          <Edit3 size={11} />
                          <span>Editar</span>
                        </button>
                      </td>
                    </tr>
                  );
                }

                /* FILA MODO 1 (POR DEFECTO): STOCK & PRECIOS DE VENTA (SIN COSTOS FOB EXPUESTOS) */
                return (
                  <tr key={p.id}>
                    {/* SKU */}
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 700, color: 'var(--cyan-primary)' }}>
                      {p.sku}
                    </td>

                    {/* Name, Brand & Warehouse / Policy */}
                    <td>
                      <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.88rem' }}>{p.name}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '3px' }}>
                        <span style={{ color: 'var(--indigo-brand)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <Tag size={11} /> {p.brand || 'UYUSTOOLS'}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <MapPin size={11} /> {p.warehouse || 'CASA CUBANO'}
                        </span>
                        <span style={{ color: '#94a3b8' }}>• {upb} {isDocProduct ? 'DOC/cj' : 'u/cj'}</span>
                        {isDocProduct && (
                          <span style={{
                            padding: '0 6px',
                            borderRadius: '4px',
                            background: 'rgba(245, 158, 11, 0.16)',
                            color: '#f59e0b',
                            border: '1px solid rgba(245, 158, 11, 0.35)',
                            fontWeight: 800,
                            fontSize: '0.67rem'
                          }}>
                            DOC (12 u.)
                          </span>
                        )}
                        {policyStr && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSubTab('POLICIES');
                              setSelectedPolicy(policyStr);
                              setCurrentPage(1);
                            }}
                            style={{ color: 'var(--emerald-success)', display: 'inline-flex', alignItems: 'center', gap: '3px', background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', fontWeight: 700 }}
                            title="Ver todos los productos de esta Póliza"
                          >
                            <FileText size={11} /> {policyStr}
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Category */}
                    <td>
                      <span className="badge badge-indigo" style={{ fontSize: '0.72rem' }}>
                        {p.category}
                      </span>
                    </td>

                    {/* Precio Mayor */}
                    {(canSeePrices || canSeeWholesaleOnly) && (
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8', fontSize: '0.9rem' }}>
                        Bs {mayorPrice.toFixed(2)}
                      </td>
                    )}

                    {/* Precio Caja */}
                    {canSeePrices && !canSeeWholesaleOnly && (
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: p.box_price > 0 ? '#34d399' : 'var(--text-muted)' }}>
                        {p.box_price > 0 ? `Bs ${Number(p.box_price).toFixed(2)}` : '-'}
                      </td>
                    )}

                    {/* Precio Especial */}
                    {canSeePrices && !canSeeWholesaleOnly && (
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: p.special_price > 0 ? '#fbbf24' : 'var(--text-muted)' }}>
                        {p.special_price > 0 ? `Bs ${Number(p.special_price).toFixed(2)}` : '-'}
                      </td>
                    )}

                    {/* Stock Físico vs Disponible */}
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', marginBottom: '2px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Físico:</span>
                        <span style={{ fontWeight: 600, color: '#cbd5e1', fontFamily: 'var(--font-mono)' }}>
                          {formatNumber(rawStock)} {unitTag} {physicalBoxes > 0 && <span style={{ color: '#94a3b8' }}>({physicalBoxes} cj)</span>}
                        </span>
                      </div>

                      {committedUnits > 0 && (
                        <div
                          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.73rem', marginBottom: '2px' }}
                          title={p.committed_delivery_summary ? `Apartado en pedidos pendientes: ${p.committed_delivery_summary}` : 'Apartado en pedidos pendientes de entrega'}
                        >
                          <span style={{ color: '#38bdf8', fontWeight: 700 }}>Apartado:</span>
                          <span style={{ fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                            -{formatNumber(committedUnits)} {unitTag}
                          </span>
                        </div>
                      )}
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', marginBottom: '4px' }}>
                        <span style={{ color: (reservedBoxes > 0 || committedUnits > 0) ? '#fbbf24' : '#34d399', fontWeight: 600 }}>Disponible:</span>
                        <span style={{ 
                          fontWeight: 800, 
                          color: isOutOfStock ? '#f43f5e' : isCritical ? '#fbbf24' : '#34d399', 
                          fontFamily: 'var(--font-mono)' 
                        }}>
                          {formatNumber(availUnits)} {unitTag} {availBoxes > 0 && <span>({availBoxes} cj)</span>}
                        </span>
                      </div>

                      <div style={{ width: '100%', height: '5px', background: 'rgba(0, 0, 0, 0.4)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${stockRatio}%`,
                          height: '100%',
                          background: isOutOfStock ? '#f43f5e' : isCritical ? '#fbbf24' : '#10b981',
                          borderRadius: '999px'
                        }}></div>
                      </div>
                    </td>

                    {/* Reservas & Apartados — oculto para ALMACEN */}
                    {!isAlmacen && (
                      <td>
                        {reservedBoxes > 0 || reservedUnits > 0 || committedUnits > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {(reservedBoxes > 0 || reservedUnits > 0) && (
                              <>
                                <div>
                                  <span className="badge badge-amber" style={{ fontSize: '0.72rem', padding: '2px 8px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <Pin size={10} />
                                    <span>{reservedBoxes} cjs ({formatNumber(reservedUnits)} {unitTag})</span>
                                  </span>
                                </div>
                                {p.reserved_clients_summary && (
                                  <div 
                                    style={{ 
                                      fontSize: '0.72rem', 
                                      color: '#fbbf24', 
                                      lineHeight: '1.25',
                                      maxWidth: '210px',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '3px'
                                    }} 
                                    title={`Clientes con reserva: ${p.reserved_clients_summary}`}
                                  >
                                    <User size={10} style={{ flexShrink: 0 }} />
                                    <span>{p.reserved_clients_summary}</span>
                                  </div>
                                )}
                              </>
                            )}
                            {committedUnits > 0 && (
                              <>
                                <div>
                                  <span
                                    style={{
                                      fontSize: '0.7rem',
                                      padding: '2px 7px',
                                      borderRadius: '999px',
                                      fontWeight: 800,
                                      background: 'rgba(56, 189, 248, 0.14)',
                                      color: '#38bdf8',
                                      border: '1px solid rgba(56, 189, 248, 0.35)',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}
                                  >
                                    <span>Apartado entrega: {formatNumber(committedUnits)} {unitTag}</span>
                                  </span>
                                </div>
                                {p.committed_delivery_summary && (
                                  <div
                                    style={{
                                      fontSize: '0.7rem',
                                      color: '#7dd3fc',
                                      lineHeight: '1.25',
                                      maxWidth: '210px',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap'
                                    }}
                                    title={`Pedidos pendientes de entrega: ${p.committed_delivery_summary}`}
                                  >
                                    {p.committed_delivery_summary}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.74rem', fontStyle: 'italic' }}>
                            Sin reservas
                          </span>
                        )}
                      </td>
                    )}

                    {/* Acciones de edición (Admin / Super Admin) */}
                    {canSeeCosts && (
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => onEditProduct && onEditProduct(p)}
                          className="btn btn-secondary"
                          style={{ fontSize: '0.72rem', padding: '3px 8px', gap: '4px', color: '#FF8C00' }}
                          title={`Editar precios, stock y póliza de ${p.sku}`}
                        >
                          <Edit3 size={11} />
                          <span>Editar</span>
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {filteredProducts.length > 0 && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginTop: '18px',
          paddingTop: '16px',
          borderTop: '1px solid var(--border-glass)',
          fontSize: '0.82rem',
          color: 'var(--text-muted)'
        }}>
          <div>
            Mostrando <strong>{((currentPage - 1) * itemsPerPage) + 1}</strong> a <strong>{Math.min(currentPage * itemsPerPage, filteredProducts.length)}</strong> de <strong>{filteredProducts.length.toLocaleString()}</strong> productos
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>Por página:</span>
              <select
                className="form-select"
                value={itemsPerPage}
                onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={250}>250</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                className="btn btn-secondary"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
                style={{ padding: '6px 10px', fontSize: '0.75rem' }}
              >
                ««
              </button>
              <button
                className="btn btn-secondary"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                style={{ padding: '6px 10px', fontSize: '0.75rem' }}
              >
                Anterior
              </button>
              <span style={{ padding: '0 6px', fontWeight: 600, color: 'var(--text-main)' }}>
                Página {currentPage} de {totalPages}
              </span>
              <button
                className="btn btn-secondary"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                style={{ padding: '6px 10px', fontSize: '0.75rem' }}
              >
                Siguiente
              </button>
              <button
                className="btn btn-secondary"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(totalPages)}
                style={{ padding: '6px 10px', fontSize: '0.75rem' }}
              >
                »»
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Reajuste Masivo de Precios (Dólar / Rubro / Porcentaje) */}
      <PriceAdjustmentModal
        isOpen={isPriceAdjustmentOpen}
        onClose={() => setIsPriceAdjustmentOpen(false)}
        onPricesAdjusted={() => {
          if (onRefreshData) onRefreshData();
        }}
      />

      {/* Modal de Revisión y Conteo Físico de Stock (Almacén + Aprobación Admin) */}
      <StockAuditModal
        isOpen={isStockAuditOpen}
        onClose={() => setIsStockAuditOpen(false)}
        products={products}
        userRole={userRole}
        onStockAdjusted={() => {
          if (onRefreshData) onRefreshData();
        }}
      />
    </div>
  );
}
