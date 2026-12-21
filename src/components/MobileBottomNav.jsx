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
  { key: 'dashboard',  label: 'General / Dashboard',         desc: 'Resumen general e indicadores',     icon: LayoutDashboard, badgeCls: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' },
  { key: 'notes',      label: 'Entregas & Notas de Venta',   desc: 'Orden del día, ventas y cobros',    icon: ClipboardList,   badgeCls: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' },
  { key: 'inventory',  label: 'Stock & Inventario',          desc: 'Catálogo, precios y disponibilidad', icon: Package,         badgeCls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' },
  { key: 'weekly',     label: 'Reportes & Resumen Semanal',  desc: 'Ventas semanales y balances',       icon: CalendarDays,    badgeCls: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300' },
  { key: 'movements',  label: 'Kardex / Movimientos',        desc: 'Entradas, salidas y ajustes',       icon: History,         badgeCls: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300' },
  { key: 'containers', label: 'Embarques & Contenedores',    desc: 'Camiones en tránsito y reservas',   icon: Ship,            badgeCls: 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300' }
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

      {/* MENÚ DESPLEGABLE FLOTANTE MODERNO (Portal para que nunca se recorte en celular) */}
      {isDrawerOpen && createPortal(
        <div
          className="sm:hidden fixed inset-0 z-[9998] flex p-2.5"
          style={{
            paddingTop: 'max(0.65rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))'
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Menú principal de navegación"
        >
          {/* Fondo semitransparente con blur */}
          <div
            onClick={() => setIsDrawerOpen(false)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm transition-opacity"
          />

          {/* Tarjeta flotante redondeada lateral izquierda */}
          <aside className="mobile-drawer-enter relative z-10 w-[84vw] max-w-[325px] h-full rounded-[28px] bg-white/95 dark:bg-[#0F172A]/96 backdrop-blur-2xl border border-slate-200/85 dark:border-slate-700/75 shadow-[0_24px_60px_rgba(15,23,42,0.38)] flex flex-col overflow-hidden">
            {/* Cabecera Hero Ejecutiva Navy + Brillo Naranja Rivero */}
            <div className="relative overflow-hidden px-4 pt-3.5 pb-4 bg-gradient-to-br from-[#071933] via-[#0B2241] to-[#163663] text-white shrink-0">
              <div className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-[#FF8C00]/25 blur-2xl" />
              <div className="pointer-events-none absolute -left-8 -bottom-10 w-24 h-24 rounded-full bg-sky-400/15 blur-2xl" />

              {/* Micro-cabecera de marca + botón cerrar */}
              <div className="relative z-10 flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-300/90">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF8C00]" />
                  Importadora Rivero
                </span>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shrink-0 border border-white/15"
                  aria-label="Cerrar menú"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Perfil del usuario */}
              <div className="relative z-10 flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  {currentUser?.avatar_url ? (
                    <img
                      src={currentUser.avatar_url}
                      alt={currentUser.name}
                      className="w-11 h-11 rounded-2xl object-cover border-2 border-[#FF8C00] shadow-md"
                    />
                  ) : (
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm text-white border-2 border-[#FF8C00] shadow-md"
                      style={{ background: currentUser?.avatar_color || '#FF8C00' }}
                    >
                      {getInitials(currentUser?.name)}
                    </div>
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#0B2241]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-black text-white truncate leading-tight">
                    {currentUser?.name || 'Usuario'}
                  </div>
                  <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full bg-[#FF8C00]/20 border border-[#FF8C00]/45 text-[10px] font-extrabold text-amber-300 tracking-wide">
                    {getRoleLabel(currentUser?.role)}
                  </span>
                </div>
              </div>
            </div>

            {/* Contenido desplazable del menú */}
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
              {/* Sección 1: Páginas del sistema según rol */}
              <div>
                <div className="px-2 mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
                    Navegación
                  </span>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                    {allowedMenuTabs.length} vistas
                  </span>
                </div>
                <div className="space-y-1.5">
                  {allowedMenuTabs.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelectTab(item.key)}
                        className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-2xl text-left transition-all active:scale-[0.98] cursor-pointer ${
                          isActive
                            ? 'bg-gradient-to-r from-[#FF8C00] to-[#F59E0B] text-[#0D0D0D] font-black shadow-[0_6px_18px_rgba(255,140,0,0.32)]'
                            : 'bg-slate-50/70 dark:bg-slate-800/45 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 font-bold'
                        }`}
                      >
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform ${
                          isActive
                            ? 'bg-black/15 text-[#0D0D0D]'
                            : item.badgeCls
                        }`}>
                          <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className={`text-[12.5px] leading-tight truncate ${isActive ? 'text-[#0D0D0D] font-black' : ''}`}>
                            {item.label}
                          </div>
                          <div className={`text-[10.5px] truncate mt-0.5 ${
                            isActive ? 'text-[#0D0D0D]/75 font-bold' : 'text-slate-400 dark:text-slate-400 font-medium'
                          }`}>
                            {item.desc}
                          </div>
                        </div>
                        <ChevronRight size={15} className={isActive ? 'text-[#0D0D0D] shrink-0' : 'text-slate-300 dark:text-slate-600 shrink-0'} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sección 2: Herramientas & Módulos rápidos */}
              {(perms.showCustomers || perms.showUsersModal || perms.showImporter) && (
                <div>
                  <div className="px-2 mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
                    Gestión y Herramientas
                  </div>
                  <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/75 dark:border-slate-800/80 p-1.5 space-y-1">
                    {perms.showCustomers && onOpenCustomers && (
                      <button
                        type="button"
                        onClick={() => handleAction(onOpenCustomers)}
                        className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 active:scale-[0.98] font-bold transition-all cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-xs flex items-center justify-center shrink-0">
                          <Users size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] leading-tight truncate">Cartera de Clientes</div>
                          <div className="text-[10.5px] font-medium text-slate-400 dark:text-slate-400 truncate mt-0.5">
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
                        className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 active:scale-[0.98] font-bold transition-all cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF8C00] to-amber-500 text-white shadow-xs flex items-center justify-center shrink-0">
                          <ShieldCheck size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] leading-tight truncate">Usuarios & Roles</div>
                          <div className="text-[10.5px] font-medium text-slate-400 dark:text-slate-400 truncate mt-0.5">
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
                        className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 active:scale-[0.98] font-bold transition-all cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs flex items-center justify-center shrink-0">
                          <Sliders size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] leading-tight truncate">Importador Excel / Sheets</div>
                          <div className="text-[10.5px] font-medium text-slate-400 dark:text-slate-400 truncate mt-0.5">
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

            {/* Pie flotante con botones píldora: Tema y Salir */}
            <div className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/90 dark:bg-slate-900/90 flex items-center gap-2 shrink-0">
              {toggleTheme && (
                <button
                  type="button"
                  onClick={() => handleAction(toggleTheme)}
                  className="flex-1 py-2.5 px-3 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-2xs active:scale-95 transition-transform cursor-pointer"
                >
                  {theme === 'dark' ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} className="text-indigo-500" />}
                  <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={() => handleAction(onLogout)}
                  className="flex-1 py-2.5 px-3 rounded-full bg-rose-500/12 dark:bg-rose-500/20 border border-rose-300/80 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
                >
                  <LogOut size={15} />
                  <span>Salir</span>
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
