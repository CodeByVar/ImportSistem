import React from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  Package, 
  CalendarDays, 
  History, 
  Ship, 
  Users, 
  Sliders, 
  LogOut,
  ShieldCheck
} from 'lucide-react';
import { getPermissions } from '../config/permissions';

// Todas las pestañas posibles del sistema
const ALL_NAV_ITEMS = [
  { key: 'dashboard',   label: 'General / Dashboard',          icon: LayoutDashboard },
  { key: 'notes',       label: 'Notas de Despacho & Venta',    icon: FileText },
  { key: 'inventory',   label: 'Stock Inventario',             icon: Package },
  { key: 'weekly',      label: 'Reportes & Resumen Semanal',   icon: CalendarDays },
  { key: 'movements',   label: 'Kardex / Movimientos',         icon: History },
  { key: 'containers',  label: 'Embarques & Contenedores',     icon: Ship },
];

export default function ModernSidebar({ 
  activeTab, 
  setActiveTab, 
  theme, 
  toggleTheme, 
  onOpenCustomers,
  onOpenImporter,
  onOpenUsersModal,
  onLogout,
  currentUser     // ← recibe el usuario actual para filtrar por rol
}) {
  const perms = getPermissions(currentUser?.role);

  // Filtra solo las pestañas permitidas para el rol
  const navItems = ALL_NAV_ITEMS.filter(item => perms.allowedTabs.includes(item.key));

  // Navegación segura: si el tab activo no está permitido, no resaltamos nada
  const handleNav = (key) => {
    if (perms.allowedTabs.includes(key)) {
      setActiveTab(key);
    }
  };

  return (
    <aside 
      className="hidden sm:flex shrink-0 pl-3 sm:pl-5 pr-2.5 select-none self-start mt-16 md:mt-24 landscape-sidebar"
    >
      <div className="w-13 sm:w-15 bg-white dark:bg-slate-900 rounded-3xl sm:rounded-full shadow-[0_10px_35px_rgba(0,0,0,0.08)] dark:shadow-[0_10px_35px_rgba(0,0,0,0.4)] border-2 border-slate-200/90 dark:border-slate-800 flex flex-col items-center py-4 sm:py-5 px-1.5 gap-2 transition-all landscape-sidebar-inner">
        
        {/* Navigation Icons filtrados por rol */}
        <nav className="flex flex-col gap-4 items-center w-full">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNav(item.key)}
                title={item.label}
                className={`w-10 h-10 rounded-xl sm:rounded-full flex items-center justify-center transition-all duration-200 relative group cursor-pointer ${
                  isActive
                    ? 'bg-[#FF8C00] text-[#0D0D0D] shadow-md shadow-orange-500/25 dark:bg-[#FF8C00] dark:shadow-orange-500/30'
                    : 'text-slate-400 hover:text-[#A44A00] dark:hover:text-[#FFC107] hover:bg-orange-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} />
                {/* Floating tooltip */}
                <span className="pointer-events-none absolute left-14 scale-0 group-hover:scale-100 transition-all origin-left bg-slate-900 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-xl z-50">
                  {item.label}
                </span>
              </button>
            );
          })}

          {/* Clientes — solo si el rol tiene permiso */}
          {perms.showCustomers && (
            <button
              type="button"
              onClick={onOpenCustomers}
              title="Cartera de Clientes"
              className="w-10 h-10 rounded-xl sm:rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all duration-200 relative group cursor-pointer"
            >
              <Users size={19} strokeWidth={1.8} />
              <span className="pointer-events-none absolute left-14 scale-0 group-hover:scale-100 transition-all origin-left bg-slate-900 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-xl z-50">
                Cartera de Clientes
              </span>
            </button>
          )}

          {/* Gestión de Usuarios — solo SUPER_ADMIN */}
          {perms.showUsersModal && (
            <button
              type="button"
              onClick={onOpenUsersModal}
              title="Gestión de Trabajadores & Roles"
              className="w-10 h-10 rounded-xl sm:rounded-full flex items-center justify-center text-slate-400 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-950/40 transition-all duration-200 relative group cursor-pointer"
            >
              <ShieldCheck size={19} strokeWidth={1.8} />
              <span className="pointer-events-none absolute left-14 scale-0 group-hover:scale-100 transition-all origin-left bg-orange-600 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-xl z-50">
                Usuarios & Roles
              </span>
            </button>
          )}
        </nav>

        {/* Subtle Divider */}
        <div className="w-7 h-px bg-slate-200 dark:bg-slate-800 my-1" />

        {/* Bottom: Importador (solo roles con permiso) + Logout */}
        <div className="flex flex-col gap-1.5 items-center w-full">
          {perms.showImporter && (
            <button 
              type="button"
              onClick={onOpenImporter}
              title="Importador Google Sheets & Excel"
              className="w-10 h-10 rounded-xl sm:rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all group relative cursor-pointer"
            >
              <Sliders size={18} strokeWidth={1.8} />
              <span className="pointer-events-none absolute left-14 scale-0 group-hover:scale-100 transition-all origin-left bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-xl z-50">
                Importador Excel / Sheets
              </span>
            </button>
          )}
          
          <button 
            type="button"
            onClick={() => {
              if (onLogout) {
                onLogout();
              } else if (window.confirm('¿Deseas recargar la aplicación para sincronizar los datos?')) {
                window.location.reload();
              }
            }}
            title="Bloquear Terminal / Cerrar Sesión"
            className="w-10 h-10 rounded-xl sm:rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all group relative cursor-pointer"
          >
            <LogOut size={18} strokeWidth={1.8} />
            <span className="pointer-events-none absolute left-14 scale-0 group-hover:scale-100 transition-all origin-left bg-rose-600 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-xl z-50">
              Bloquear / Salir
            </span>
          </button>
        </div>

      </div>
    </aside>
  );
}
