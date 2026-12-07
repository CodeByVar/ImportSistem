import React from 'react';
import { 
  Coins, 
  Package, 
  BarChart3, 
  Ship, 
  ArrowUpRight, 
  ArrowRight 
} from 'lucide-react';

export default function MetricCards({ 
  totalSalesBob, 
  totalStockValuationCostBob, 
  totalStockUnits, 
  grossProfitBob, 
  grossMarginPercent, 
  unitsSold, 
  inTransitContainers, 
  formatMoney, 
  onSelectTab 
}) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
      gap: '16px'
    }}>
      {/* KPI 1: Ventas Facturadas */}
      <div className="dash-kpi-card dash-kpi-orange">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: '#c2410c', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ventas Facturadas
            </span>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #f97316, #FF8C00)',
              color: '#ffffff',
              boxShadow: '0 4px 10px rgba(249, 115, 22, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Coins size={17} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: '8px' }}>
            <div className="mono" style={{ fontSize: '1.65rem', fontWeight: 900, color: 'var(--text-main)', lineHeight: 1 }}>
              {formatMoney(totalSalesBob)}
            </div>
            {/* Sparkline */}
            <svg width="54" height="22" viewBox="0 0 54 22" fill="none" style={{ opacity: 0.9 }}>
              <path d="M2 18 L12 14 L22 16 L32 9 L42 11 L52 3" stroke="#ea580c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid rgba(234, 88, 12, 0.2)' }}>
          <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '3px' }}>
            <ArrowUpRight size={13} /> +{unitsSold} uds. vendidas
          </span>
          <button 
            type="button" 
            onClick={() => onSelectTab('notes')}
            style={{ fontSize: '0.71rem', color: '#ffffff', fontWeight: 800, background: '#ea580c', border: 'none', borderRadius: '999px', padding: '3px 9px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
          >
            Ver Notas <ArrowRight size={11} />
          </button>
        </div>
      </div>

      {/* KPI 2: Inventario en Bodega (Costo) */}
      <div className="dash-kpi-card dash-kpi-sky">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Inventario en Bodega (Costo)
            </span>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #0284c7, #06b6d4)',
              color: '#ffffff',
              boxShadow: '0 4px 10px rgba(2, 132, 199, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Package size={17} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: '8px' }}>
            <div className="mono" style={{ fontSize: '1.65rem', fontWeight: 900, color: 'var(--text-main)', lineHeight: 1 }}>
              {formatMoney(totalStockValuationCostBob)}
            </div>
            {/* Sparkline */}
            <svg width="54" height="22" viewBox="0 0 54 22" fill="none" style={{ opacity: 0.9 }}>
              <path d="M2 12 L12 11 L22 13 L32 8 L42 9 L52 6" stroke="#0284c7" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid rgba(2, 132, 199, 0.2)' }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>
            {totalStockUnits.toLocaleString()} unidades físicas
          </span>
          <button 
            type="button" 
            onClick={() => onSelectTab('inventory')}
            style={{ fontSize: '0.71rem', color: '#ffffff', fontWeight: 800, background: '#0284c7', border: 'none', borderRadius: '999px', padding: '3px 9px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
          >
            Ver Catálogo <ArrowRight size={11} />
          </button>
        </div>
      </div>

      {/* KPI 3: Utilidad Bruta */}
      <div className="dash-kpi-card dash-kpi-emerald">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Utilidad Comercial Bruta
            </span>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #059669, #10b981)',
              color: '#ffffff',
              boxShadow: '0 4px 10px rgba(5, 150, 105, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <BarChart3 size={17} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: '8px' }}>
            <div className="mono" style={{ fontSize: '1.65rem', fontWeight: 900, color: 'var(--text-main)', lineHeight: 1 }}>
              {formatMoney(grossProfitBob)}
            </div>
            {/* Sparkline */}
            <svg width="54" height="22" viewBox="0 0 54 22" fill="none" style={{ opacity: 0.9 }}>
              <path d="M2 19 L12 15 L22 14 L32 8 L42 6 L52 2" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid rgba(5, 150, 105, 0.2)' }}>
          <span style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 800 }}>
            {grossMarginPercent.toFixed(1)}% margen neto
          </span>
          <span style={{ fontSize: '0.70rem', fontWeight: 800, padding: '3px 9px', borderRadius: '999px', background: '#059669', color: '#ffffff' }}>
            Saludable
          </span>
        </div>
      </div>

      {/* KPI 4: Embarques en Tránsito */}
      <div className="dash-kpi-card dash-kpi-violet">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: '#6d28d9', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Logística & Embarques
            </span>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #6d28d9, #8b5cf6)',
              color: '#ffffff',
              boxShadow: '0 4px 10px rgba(124, 58, 237, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Ship size={17} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: '8px' }}>
            <div className="mono" style={{ fontSize: '1.65rem', fontWeight: 900, color: 'var(--text-main)', lineHeight: 1 }}>
              {inTransitContainers} en Camino
            </div>
            {/* Transit dots timeline */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px', paddingBottom: '3px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
              <span style={{ width: '12px', height: '2px', background: '#10b981' }} />
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#f59e0b', animation: 'pulse 1.5s infinite' }} />
              <span style={{ width: '12px', height: '2px', background: 'rgba(124, 58, 237, 0.35)' }} />
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'rgba(124, 58, 237, 0.35)' }} />
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid rgba(124, 58, 237, 0.2)' }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>
            Marítimo Arica & Terrestre
          </span>
          <button 
            type="button" 
            onClick={() => onSelectTab('containers')}
            style={{ fontSize: '0.71rem', color: '#ffffff', fontWeight: 800, background: '#7c3aed', border: 'none', borderRadius: '999px', padding: '3px 9px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
          >
            Ver Barcos <ArrowRight size={11} />
          </button>
        </div>
      </div>
    </div>
  );
}
