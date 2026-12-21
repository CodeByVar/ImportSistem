import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Menu,
  X,
  ClipboardList,
  Package,
  CalendarDays,
  LayoutDashboard,
  Plus,
  Users,
  History,
  Ship,
  ShieldCheck,
  Sliders,
  LogOut,
  Sun,
  Moon,
  ChevronRight
} from 'lucide-react';
import { getPermissions } from '../config/permissions';

const ALL_MENU_TABS = [
  { key: 'dashboard',  label: 'General / Dashboard',         desc: 'Resumen general e indicadores',     icon: LayoutDashboard },
  { key: 'notes',      label: 'Entregas & Notas de Venta',   desc: 'Orden del día, ventas y cobros',    icon: ClipboardList },
  { key: 'inventory',  label: 'Stock & Inventario',          desc: 'Catálogo, precios y disponibilidad', icon: Package },
  { key: 'weekly',     label: 'Reportes & Resumen Semanal',  desc: 'Ventas semanales y balances',       icon: CalendarDays },
  { key: 'movements',  label: 'Kardex / Movimientos',        desc: 'Entradas, salidas y ajustes',       icon: History },
  { key: 'containers', label: 'Embarques & Contenedores',    desc: 'Camiones en tránsito y reservas',   icon: Ship }
];

function getRoleLabel(role) {
  switch (role) {
    case 'SUPER_ADMIN': return 'Super Administrador';
    case 'ADMIN': return 'Administrador';
    case 'VENTAS': return 'Ventas & Despachos';
    case 'ALMACEN': return 'Almacén & Logística';
    case 'CAJA': return 'Caja & Cobranzas';
    default: return role || 'Usuario';
  }
}

function getInitials(name) {
  if (!name) return 'IR';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return String(name).slice(0, 2).toUpperCase();
}

export default function MobileBottomNav({
  activeTab,
  setActiveTab,
  currentUser,
  onOpenNewNote,
  onOpenCustomers,
  onOpenImporter,
  onOpenUsersModal,
  onLogout,
  theme,
  toggleTheme
}) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const perms = getPermissions(currentUser?.role);
  const allowed = perms.allowedTabs || [];
  const allowedMenuTabs = ALL_MENU_TABS.filter(t => allowed.includes(t.key));

  // Cerrar el menú con Escape
  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen]);

  // Determinar las 3 pestañas rápidas visibles en la barra inferior (además de Menú a la izquierda y + Nueva Nota al centro)
  const hasNotes = allowed.includes('notes');
  const hasInventory = allowed.includes('inventory');
  const hasDashboard = allowed.includes('dashboard');
  const hasWeekly = allowed.includes('weekly');

  // Tabs que están directamente en la barra inferior (para iluminar "Menú" cuando la vista activa está dentro del menú)
  const pinnedTabs = new Set();
  if (hasNotes) pinnedTabs.add('notes');
  if (hasInventory) pinnedTabs.add('inventory');
  else if (hasWeekly) pinnedTabs.add('weekly');
  if (hasDashboard) pinnedTabs.add('dashboard');

  const isActiveTabInsideMenu = Boolean(activeTab && !pinnedTabs.has(activeTab));

  const handleSelectTab = (key) => {
    setActiveTab(key);
    setIsDrawerOpen(false);
  };

  const handleAction = (fn) => {
    setIsDrawerOpen(false);
    if (fn) fn();
  };

  return (
    <>
      <div
        className="sm:hidden no-print fixed inset-x-0 bottom-0 z-40 pointer-events-none px-3.5 pt-1 flex justify-center mobile-bottom-nav-wrap"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
      <nav
        aria-label="Navegación móvil"
        className="pointer-events-auto w-full max-w-md rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 px-2.5 py-1.5 shadow-[0_10px_32px_rgba(15,23,42,0.14),0_2px_8px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_34px_rgba(0,0,0,0.65)] select-none transition-all mobile-bottom-nav"
      >
        <div className="flex items-center justify-between w-full gap-0.5">
          {/* 1. MENÚ DESPLEGABLE (Lado Izquierdo — todas las páginas y herramientas del rol) */}
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Abrir menú de opciones"
            className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1 px-0.5 rounded-full transition-all cursor-pointer relative ${
              isDrawerOpen || isActiveTabInsideMenu
                ? 'text-[#FF8C00] dark:text-[#FFC107] font-extrabold'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <div className={`p-1 rounded-full relative ${
              isDrawerOpen || isActiveTabInsideMenu
                ? 'bg-[#FF8C00]/15 dark:bg-[#FF8C00]/20 text-[#FF8C00] dark:text-[#FFC107]'
                : ''
            }`}>
              <Menu size={20} strokeWidth={isDrawerOpen || isActiveTabInsideMenu ? 2.5 : 2} />
              {isActiveTabInsideMenu && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#FF8C00] ring-2 ring-white dark:ring-slate-900" />
              )}
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight font-bold truncate w-full text-center">Menú</span>
          </button>

          {/* 2. Entregas del Día */}
          {hasNotes && (
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1 px-0.5 rounded-full transition-all cursor-pointer ${
                activeTab === 'notes'
                  ? 'text-[#FF8C00] dark:text-[#FFC107] font-extrabold'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <div className={`p-1 rounded-full ${activeTab === 'notes' ? 'bg-[#FF8C00]/15 dark:bg-[#FF8C00]/20 text-[#FF8C00] dark:text-[#FFC107]' : ''}`}>
                <ClipboardList size={19} strokeWidth={activeTab === 'notes' ? 2.5 : 1.8} />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-bold truncate w-full text-center">Entregas</span>
            </button>
          )}

          {/* 3. Botón Central: NUEVA NOTA (siempre centrado simétricamente) */}
          {onOpenNewNote && (
            <button
              type="button"
              onClick={onOpenNewNote}
              className="flex-1 min-w-0 flex flex-col items-center justify-center -mt-4 group cursor-pointer"
              title="Emitir nueva nota de despacho o venta"
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#FF8C00] via-[#FFA000] to-[#FFC107] text-[#0D0D0D] flex items-center justify-center shadow-[0_4px_18px_rgba(255,140,0,0.48)] active:scale-95 transition-transform border-2 border-white dark:border-[#121212]">
                <Plus size={24} strokeWidth={3} />
              </div>
              <span className="text-[10px] text-[#FF8C00] dark:text-[#FFC107] font-black mt-0.5 whitespace-nowrap text-center">Nueva Nota</span>
            </button>
          )}

          {/* 4. Stock & Inventario (o Reportes para CAJA que no tiene Stock) */}
          {hasInventory ? (
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1 px-0.5 rounded-full transition-all cursor-pointer ${
                activeTab === 'inventory'
                  ? 'text-[#FF8C00] dark:text-[#FFC107] font-extrabold'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <div className={`p-1 rounded-full ${activeTab === 'inventory' ? 'bg-[#FF8C00]/15 dark:bg-[#FF8C00]/20 text-[#FF8C00] dark:text-[#FFC107]' : ''}`}>
                <Package size={19} strokeWidth={activeTab === 'inventory' ? 2.5 : 1.8} />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-bold truncate w-full text-center">Stock</span>
            </button>
          ) : hasWeekly ? (
            <button
              type="button"
              onClick={() => setActiveTab('weekly')}
              className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1 px-0.5 rounded-full transition-all cursor-pointer ${
                activeTab === 'weekly'
                  ? 'text-[#FF8C00] dark:text-[#FFC107] font-extrabold'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <div className={`p-1 rounded-full ${activeTab === 'weekly' ? 'bg-[#FF8C00]/15 dark:bg-[#FF8C00]/20 text-[#FF8C00] dark:text-[#FFC107]' : ''}`}>
                <CalendarDays size={19} strokeWidth={activeTab === 'weekly' ? 2.5 : 1.8} />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-bold truncate w-full text-center">Reportes</span>
            </button>
          ) : null}

          {/* 5. Dashboard (o Clientes para CAJA que no tiene Dashboard, manteniendo los 5 espacios simétricos) */}
          {hasDashboard ? (
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`flex-1 min-w-0 flex flex-col items-center justify-center py-1 px-0.5 rounded-full transition-all cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'text-[#FF8C00] dark:text-[#FFC107] font-extrabold'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <div className={`p-1 rounded-full ${activeTab === 'dashboard' ? 'bg-[#FF8C00]/15 dark:bg-[#FF8C00]/20 text-[#FF8C00] dark:text-[#FFC107]' : ''}`}>
                <LayoutDashboard size={19} strokeWidth={activeTab === 'dashboard' ? 2.5 : 1.8} />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-bold truncate w-full text-center">Dashboard</span>
            </button>
          ) : (perms.showCustomers && onOpenCustomers) ? (
            <button
              type="button"
              onClick={onOpenCustomers}
              className="flex-1 min-w-0 flex flex-col items-center justify-center py-1 px-0.5 rounded-full text-slate-500 hover:text-[#FF8C00] dark:text-slate-400 dark:hover:text-[#FFC107] transition-all cursor-pointer"
            >
              <div className="p-1 rounded-full">
                <Users size={19} strokeWidth={1.9} />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-bold truncate w-full text-center">Clientes</span>
            </button>
          ) : null}
        </div>
      </nav>
      </div>

      {/* MENÚ DESPLEGABLE LATERAL IZQUIERDO (Portal para que nunca se recorte en celular) */}
      {isDrawerOpen && createPortal(
        <div
          className="sm:hidden fixed inset-0 z-[9998] flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menú principal de navegación"
        >
          {/* Fondo semitransparente con blur */}
          <div
            onClick={() => setIsDrawerOpen(false)}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs transition-opacity"
          />

          {/* Panel lateral izquierdo */}
          <aside className="relative z-10 w-[82vw] max-w-[310px] h-full bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
            {/* Cabecera del Usuario Activo */}
            <div className="px-4 pt-4 pb-3.5 bg-gradient-to-br from-[#0B2241] to-[#132F57] text-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {currentUser?.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.name}
                    className="w-10 h-10 rounded-full object-cover border-2 border-[#FF8C00] shrink-0"
                  />
                ) : (
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center font-black text-sm text-white border-2 border-[#FF8C00] shrink-0"
                    style={{ background: currentUser?.avatar_color || '#FF8C00' }}
                  >
                    {getInitials(currentUser?.name)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-black truncate leading-tight">
                    {currentUser?.name || 'Usuario'}
                  </div>
                  <div className="text-[11px] font-bold text-amber-300 truncate mt-0.5">
                    {getRoleLabel(currentUser?.role)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                aria-label="Cerrar menú"
              >
                <X size={18} />
              </button>
            </div>

            {/* Contenido desplazable del menú */}
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
              {/* Sección 1: Páginas del sistema según rol */}
              <div>
                <div className="px-2 mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Páginas disponibles ({allowedMenuTabs.length})
                </div>
                <div className="space-y-1">
                  {allowedMenuTabs.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelectTab(item.key)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#FF8C00]/15 dark:bg-[#FF8C00]/20 text-[#C25E00] dark:text-[#FFC107] border border-[#FF8C00]/40 font-black shadow-2xs'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent font-bold'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-[#FF8C00] text-[#0D0D0D]'
                            : 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400'
                        }`}>
                          <Icon size={17} strokeWidth={isActive ? 2.4 : 1.9} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs leading-tight truncate">{item.label}</div>
                          <div className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate mt-0.5">
                            {item.desc}
                          </div>
                        </div>
                        <ChevronRight size={14} className={isActive ? 'text-[#FF8C00] shrink-0' : 'text-slate-300 dark:text-slate-600 shrink-0'} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sección 2: Herramientas & Módulos rápidos */}
              {(perms.showCustomers || perms.showUsersModal || perms.showImporter) && (
                <div>
                  <div className="px-2 mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Gestión y Herramientas
                  </div>
                  <div className="space-y-1">
                    {perms.showCustomers && onOpenCustomers && (
                      <button
                        type="button"
                        onClick={() => handleAction(onOpenCustomers)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 font-bold transition-all cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 flex items-center justify-center shrink-0">
                          <Users size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs leading-tight truncate">Cartera de Clientes</div>
                          <div className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate mt-0.5">
                            Directorio, saldos y cuentas por cobrar
                          </div>
                        </div>
                        <ChevronRight size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />
                      </button>
                    )}

                    {perms.showUsersModal && onOpenUsersModal && (
                      <button
                        type="button"
                        onClick={() => handleAction(onOpenUsersModal)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 font-bold transition-all cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                          <ShieldCheck size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs leading-tight truncate">Usuarios & Roles</div>
                          <div className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate mt-0.5">
                            Trabajadores, PINs y permisos
                          </div>
                        </div>
                        <ChevronRight size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />
                      </button>
                    )}

                    {perms.showImporter && onOpenImporter && (
                      <button
                        type="button"
                        onClick={() => handleAction(onOpenImporter)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 font-bold transition-all cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Sliders size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs leading-tight truncate">Importador Excel / Sheets</div>
                          <div className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate mt-0.5">
                            Cargar catálogos y listas de precios
                          </div>
                        </div>
                        <ChevronRight size={14} className="text-slate-300 dark:text-slate-600 shrink-0" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Pie del menú: Tema y Bloquear / Salir */}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center gap-2 shrink-0 safe-area-pb">
              {toggleTheme && (
                <button
                  type="button"
                  onClick={() => handleAction(toggleTheme)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {theme === 'dark' ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} className="text-slate-600" />}
                  <span>{theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}</span>
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={() => handleAction(onLogout)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 text-rose-700 dark:text-rose-300 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut size={15} />
                  <span>Bloquear / Salir</span>
                </button>
              )}
            </div>
          </aside>
        </div>,
        document.body
      )}
    </>
  );
}
