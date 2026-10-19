import React, { useState } from 'react';
import {
  AdminUser,
  ProductPresentation,
  InventoryMovement,
  Supplier,
  Purchase,
  Sale,
  DashboardMetrics
} from '../../types/index.ts';
import { Logo } from '../brand/Logo.tsx';
import { ProductManagement } from './ProductManagement.tsx';
import { InventoryMovements } from './InventoryMovements.tsx';
import { PurchasesModule } from './PurchasesModule.tsx';
import { SalesModule } from './SalesModule.tsx';
import { PaymentsModule } from './PaymentsModule.tsx';
import { SuppliersModule } from './SuppliersModule.tsx';
import { ReportsModule } from './ReportsModule.tsx';
import { PythonSupabaseGuide } from './PythonSupabaseGuide.tsx';
import {
  Package,
  History,
  ShoppingCart,
  Truck,
  CreditCard,
  Building2,
  FileSpreadsheet,
  Terminal,
  LogOut,
  ExternalLink,
  Layers,
  AlertTriangle,
  XCircle,
  Eye,
  RefreshCw,
  DollarSign
} from 'lucide-react';

interface AdminDashboardProps {
  user: AdminUser;
  products: ProductPresentation[];
  movements: InventoryMovement[];
  suppliers: Supplier[];
  purchases: Purchase[];
  sales: Sale[];
  metrics: DashboardMetrics;
  onRefreshAll: () => void;
  onLogout: () => void;
  onViewCatalog: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  products,
  movements,
  suppliers,
  purchases,
  sales,
  metrics,
  onRefreshAll,
  onLogout,
  onViewCatalog
}) => {
  const [activeTab, setActiveTab] = useState<
    'products' | 'movements' | 'sales' | 'purchases' | 'payments' | 'suppliers' | 'reports' | 'guide'
  >('products');

  const tabs = [
    { id: 'products', label: 'Presentaciones & Productos', icon: Package },
    { id: 'movements', label: 'Kardex & Movimientos', icon: History },
    { id: 'sales', label: 'Ventas & Mostrador (POS)', icon: ShoppingCart },
    { id: 'purchases', label: 'Compras & Recepción', icon: Truck },
    { id: 'payments', label: 'Cuentas por Cobrar & Abonos', icon: CreditCard },
    { id: 'suppliers', label: 'Proveedores', icon: Building2 },
    { id: 'reports', label: 'Reportes & Exportar CSV', icon: FileSpreadsheet },
    { id: 'guide', label: 'Guía Python Flask & Supabase', icon: Terminal }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size={42} />
            <div>
              <div className="text-xs font-black tracking-wider text-blue-400 uppercase">
                Panel Administrativo
              </div>
              <div className="text-sm font-extrabold text-white leading-none">
                REPUESTOS JARAMILLO EIRL
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onViewCatalog}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
              Ver Catálogo Público
            </button>

            <button
              onClick={onRefreshAll}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              title="Refrescar datos del sistema"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            <div className="hidden md:flex flex-col text-right">
              <span className="text-xs font-bold text-white">{user.full_name}</span>
              <span className="text-[10px] text-blue-400 font-semibold">{user.role}</span>
            </div>

            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 text-rose-300 text-xs font-bold border border-rose-800/80 transition-colors cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* KPI Overview Strip */}
      <section className="bg-slate-900/60 border-b border-slate-800/80 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Presentaciones</span>
            <span className="text-lg font-black text-white">{metrics.totalPresentations}</span>
            <span className="text-[10px] text-blue-400 block mt-0.5">Independientes</span>
          </div>

          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">En Catálogo</span>
            <span className="text-lg font-black text-emerald-400">{metrics.publishedProducts}</span>
            <span className="text-[10px] text-slate-500 block mt-0.5">Visibles a clientes</span>
          </div>

          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Stock Bajo</span>
            <span className={`text-lg font-black ${metrics.lowStockCount > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
              {metrics.lowStockCount}
            </span>
            <span className="text-[10px] text-amber-500/80 block mt-0.5">≤ Stock mínimo</span>
          </div>

          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Agotados</span>
            <span className={`text-lg font-black ${metrics.outOfStockCount > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
              {metrics.outOfStockCount}
            </span>
            <span className="text-[10px] text-rose-500/80 block mt-0.5">Sin disponibilidad</span>
          </div>

          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Valorizado Total</span>
            <span className="text-base font-black text-white truncate block">
              S/ {metrics.totalValuation.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">Físico × Costo Prom</span>
          </div>

          <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Por Cobrar</span>
            <span className="text-base font-black text-amber-400 truncate block">
              S/ {metrics.totalPendingCredit.toFixed(2)}
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">Créditos de clientes</span>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin border-b border-slate-800">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-t-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'bg-slate-900 text-blue-400 border-blue-500'
                    : 'text-slate-400 hover:text-slate-200 border-transparent hover:border-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Contents */}
        <div className="pt-2">
          {activeTab === 'products' && (
            <ProductManagement
              products={products}
              user={user}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'movements' && (
            <InventoryMovements
              movements={movements}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'sales' && (
            <SalesModule
              sales={sales}
              products={products}
              user={user}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'purchases' && (
            <PurchasesModule
              purchases={purchases}
              suppliers={suppliers}
              products={products}
              user={user}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentsModule
              sales={sales}
              user={user}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'suppliers' && (
            <SuppliersModule
              suppliers={suppliers}
              user={user}
              onRefresh={onRefreshAll}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsModule
              products={products}
            />
          )}

          {activeTab === 'guide' && (
            <PythonSupabaseGuide />
          )}
        </div>
      </main>
    </div>
  );
};
