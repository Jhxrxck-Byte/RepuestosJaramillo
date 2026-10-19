import React, { useState, useEffect } from 'react';
import { PublicCatalog } from './components/public/PublicCatalog.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';
import { AdminLoginModal } from './components/admin/AdminLoginModal.tsx';
import {
  AdminUser,
  ProductPresentation,
  InventoryMovement,
  Supplier,
  Purchase,
  Sale,
  DashboardMetrics
} from './types/index.ts';
import { api } from './services/api.ts';

export default function App() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [view, setView] = useState<'catalog' | 'admin'>('catalog');
  const [showLoginModal, setShowLoginModal] = useState(false);

  const [products, setProducts] = useState<ProductPresentation[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalPresentations: 0,
    publishedProducts: 0,
    hiddenProducts: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    totalValuation: 0,
    recentSalesTotal: 0,
    totalPendingCredit: 0
  });

  const [loading, setLoading] = useState(true);

  // Cargar datos
  const loadAllData = async () => {
    try {
      setLoading(true);
      // Carga pública básica
      const prods = await api.getAdminProducts().catch(() => api.getPublicProducts());
      setProducts(prods || []);

      // Si hay usuario autenticado o para el panel
      const [met, movs, sups, purs, sls] = await Promise.allSettled([
        api.getMetrics(),
        api.getMovements(),
        api.getSuppliers(),
        api.getPurchases(),
        api.getSales()
      ]);

      if (met.status === 'fulfilled') setMetrics(met.value);
      if (movs.status === 'fulfilled') setMovements(movs.value);
      if (sups.status === 'fulfilled') setSuppliers(sups.value);
      if (purs.status === 'fulfilled') setPurchases(purs.value);
      if (sls.status === 'fulfilled') setSales(sls.value);
    } catch (err) {
      console.error('Error al cargar datos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [user]);

  useEffect(() => {
    let active = true;
    api.getSession().then((session) => {
      if (active && session?.authenticated && session.user) {
        setUser(session.user as AdminUser);
        setView('admin');
      }
    }).catch((err) => console.error('No se pudo verificar la sesión:', err));
    return () => { active = false; };
  }, []);

  const handleLoginSuccess = (authenticatedUser: AdminUser) => {
    setUser(authenticatedUser);
    setView('admin');
  };

  const handleLogout = () => {
    void api.logout().catch((err) => console.error('Error al cerrar sesión:', err));
    setUser(null);
    setView('catalog');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-['Plus_Jakarta_Sans',sans-serif]">
      {view === 'catalog' ? (
        <PublicCatalog
          products={products.filter((p) => p.is_published && !p.is_archived)}
          loading={loading}
          onOpenLogin={() => {
            if (user) {
              setView('admin');
            } else {
              setShowLoginModal(true);
            }
          }}
        />
      ) : (
        user && (
          <AdminDashboard
            user={user}
            products={products}
            movements={movements}
            suppliers={suppliers}
            purchases={purchases}
            sales={sales}
            metrics={metrics}
            onRefreshAll={loadAllData}
            onLogout={handleLogout}
            onViewCatalog={() => setView('catalog')}
          />
        )
      )}

      {/* Login Modal */}
      <AdminLoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}
