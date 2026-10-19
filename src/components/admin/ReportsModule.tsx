import React, { useState, useEffect } from 'react';
import { ProductPresentation } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { FileSpreadsheet, TrendingUp, AlertTriangle, Download, DollarSign, Package } from 'lucide-react';
import { sanitizeCsvCell } from '../../logic/businessRules.ts';

interface ReportsModuleProps {
  products: ProductPresentation[];
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({ products }) => {
  const [profitability, setProfitability] = useState<any[]>([]);
  const [loadingProfit, setLoadingProfit] = useState(false);

  useEffect(() => {
    loadProfitability();
  }, []);

  const loadProfitability = async () => {
    try {
      setLoadingProfit(true);
      const data = await api.getProfitabilityReport();
      setProfitability(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProfit(false);
    }
  };

  const handleExportInventoryCsv = () => {
    window.location.href = '/api/admin/reports/inventory-csv';
  };

  const totalInventoryValuation = products
    .filter((p) => !p.is_archived)
    .reduce((acc, p) => acc + (p.physical_stock * p.current_cost), 0);

  const lowStockProducts = products.filter(
    (p) => !p.is_archived && p.available_stock > 0 && p.available_stock <= p.min_stock
  );

  const outOfStockProducts = products.filter(
    (p) => !p.is_archived && p.available_stock <= 0
  );

  return (
    <div className="space-y-6">
      {/* Top Banner with CSV Export */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-tight">
              Reportes Gerenciales y Rentabilidad Real
            </h3>
            <p className="text-xs text-slate-400">
              Cálculo con datos reales de la base de datos y exportación protegida contra inyección de fórmulas.
            </p>
          </div>
        </div>

        <button
          onClick={handleExportInventoryCsv}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg transition-all cursor-pointer"
        >
          <Download className="w-4 h-4" /> Exportar Inventario CSV Protegido
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-[10px] uppercase font-bold text-slate-400">Valorización Total de Inventario</div>
          <div className="text-2xl font-black text-white mt-1">S/ {totalInventoryValuation.toFixed(2)}</div>
          <div className="text-[11px] text-blue-400 mt-1">Basado en Stock Físico × Costo Promedio</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-[10px] uppercase font-bold text-slate-400">Presentaciones en Alerta de Stock</div>
          <div className="text-2xl font-black text-amber-400 mt-1">{lowStockProducts.length} repuestos</div>
          <div className="text-[11px] text-slate-400 mt-1">Stock disponible ≤ Mínimo requerido</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="text-[10px] uppercase font-bold text-slate-400">Presentaciones Agotadas</div>
          <div className="text-2xl font-black text-rose-400 mt-1">{outOfStockProducts.length} repuestos</div>
          <div className="text-[11px] text-slate-400 mt-1">Requiere reabastecimiento urgente</div>
        </div>
      </div>

      {/* Report 1: Rentabilidad Real Histórica */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl p-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div>
            <h4 className="text-sm font-bold text-white uppercase flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              Rentabilidad Bruta Estimada por Presentación
            </h4>
            <p className="text-xs text-slate-400">
              Calculada a partir del ingreso de venta menos el costo unitario histórico que tenía el producto al venderse.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">SKU & Repuesto</th>
                <th className="p-3">Presentación</th>
                <th className="p-3 text-center">Unidades Vendidas</th>
                <th className="p-3 text-right">Ingresos Totales (S/)</th>
                <th className="p-3 text-right">Costo Mercadería (S/)</th>
                <th className="p-3 text-right">Ganancia Bruta (S/)</th>
                <th className="p-3 text-right">Margen %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {profitability.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    Aún no se registran ventas para calcular margen de rentabilidad.
                  </td>
                </tr>
              ) : (
                profitability.map((p, idx) => {
                  const marginPct = p.total_revenue > 0 ? (p.gross_profit / p.total_revenue) * 100 : 0;
                  return (
                    <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-3">
                        <span className="font-mono font-bold text-white bg-slate-950 px-1.5 py-0.5 rounded mr-1.5">
                          {p.sku}
                        </span>
                        <span className="font-semibold text-slate-200">{p.name}</span>
                      </td>

                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-950 text-blue-300">
                          {p.presentation}
                        </span>
                      </td>

                      <td className="p-3 text-center font-bold text-white">
                        {p.units_sold}
                      </td>

                      <td className="p-3 text-right font-bold text-white">
                        S/ {Number(p.total_revenue).toFixed(2)}
                      </td>

                      <td className="p-3 text-right font-mono text-slate-400">
                        S/ {Number(p.total_cogs).toFixed(2)}
                      </td>

                      <td className="p-3 text-right font-mono font-black text-emerald-400">
                        S/ {Number(p.gross_profit).toFixed(2)}
                      </td>

                      <td className="p-3 text-right font-bold text-emerald-300">
                        {marginPct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report 2: Presentaciones con Stock Crítico */}
      {(lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
        <div className="bg-slate-900 border border-amber-900/40 rounded-2xl overflow-hidden shadow-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm uppercase">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Alertas de Reabastecimiento de Almacén
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[...outOfStockProducts, ...lowStockProducts].map((p) => (
              <div key={p.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-white">{p.name}</div>
                  <div className="text-[11px] text-blue-400 font-semibold">{p.presentation} • {p.sku}</div>
                  <div className="text-[10px] text-slate-500">Mínimo sugerido: {p.min_stock} unidades</div>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-1 rounded font-bold text-xs ${
                    p.available_stock <= 0 ? 'bg-rose-950 text-rose-400' : 'bg-amber-950 text-amber-400'
                  }`}>
                    Disp: {p.available_stock}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
