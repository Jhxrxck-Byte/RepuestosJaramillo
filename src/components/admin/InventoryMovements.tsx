import React, { useState } from 'react';
import { InventoryMovement } from '../../types/index.ts';
import { History, Search, Filter, ArrowUpRight, ArrowDownRight, RefreshCw, FileText, UserCheck } from 'lucide-react';

interface InventoryMovementsProps {
  movements: InventoryMovement[];
  onRefresh: () => void;
}

export const InventoryMovements: React.FC<InventoryMovementsProps> = ({ movements, onRefresh }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('Todos');

  const movementTypes = [
    'Todos',
    'Stock inicial',
    'Entrada por compra recibida',
    'Salida por venta',
    'Ajuste positivo',
    'Ajuste negativo',
    'Reserva',
    'Liberación de reserva',
    'Entrada por devolución'
  ];

  const filtered = movements.filter((m) => {
    const matchSearch =
      m.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.presentation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.reference_id?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchType = selectedType === 'Todos' || m.movement_type === selectedType;

    return matchSearch && matchType;
  });

  return (
    <div className="space-y-6">
      {/* Notice Banner */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wide">
              Kardex &amp; Historial Inmutable de Inventario
            </h3>
            <p className="text-xs text-slate-400">
              Registro estricto y permanente de cada entrada, salida, venta, compra y ajuste con usuario responsable.
            </p>
          </div>
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Actualizar Kardex
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Filtrar por SKU, repuesto, motivo o usuario..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Tipo:
          </span>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            {movementTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3.5">Fecha & Hora</th>
                <th className="p-3.5">SKU / Repuesto</th>
                <th className="p-3.5">Presentación</th>
                <th className="p-3.5">Tipo de Movimiento</th>
                <th className="p-3.5 text-center">Cantidad</th>
                <th className="p-3.5 text-center">Stock Ant. → Resultante</th>
                <th className="p-3.5">Motivo / Operación</th>
                <th className="p-3.5">Responsable</th>
                <th className="p-3.5 text-right">Referencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500">
                    No se registran movimientos con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const isPositive =
                    m.movement_type.includes('Entrada') ||
                    m.movement_type.includes('positivo') ||
                    m.movement_type.includes('inicial');
                  const isNegative =
                    m.movement_type.includes('Salida') ||
                    m.movement_type.includes('negativo');

                  return (
                    <tr key={m.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-3.5 whitespace-nowrap text-slate-400 text-[11px] font-mono">
                        {m.created_at ? new Date(m.created_at).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) : 'Reciente'}
                      </td>

                      <td className="p-3.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-white bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800 text-[11px] mr-1.5">
                          {m.sku}
                        </span>
                        <span className="font-semibold text-slate-200">{m.product_name}</span>
                      </td>

                      <td className="p-3.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-blue-950/70 text-blue-300 border border-blue-900/60">
                          {m.presentation}
                        </span>
                      </td>

                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                            isPositive
                              ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/80'
                              : isNegative
                              ? 'bg-rose-950/80 text-rose-400 border border-rose-800/80'
                              : 'bg-amber-950/80 text-amber-400 border border-amber-800/80'
                          }`}
                        >
                          {isPositive ? <ArrowUpRight className="w-3 h-3" /> : isNegative ? <ArrowDownRight className="w-3 h-3" /> : null}
                          {m.movement_type}
                        </span>
                      </td>

                      <td className="p-3.5 text-center font-bold text-white whitespace-nowrap">
                        {isPositive ? `+${m.quantity}` : `-${m.quantity}`}
                      </td>

                      <td className="p-3.5 text-center font-mono text-[11px] whitespace-nowrap">
                        <span className="text-slate-400">{m.previous_stock}</span>
                        <span className="text-slate-600 mx-1">→</span>
                        <span className="font-bold text-white">{m.resulting_stock}</span>
                      </td>

                      <td className="p-3.5 text-slate-300 max-w-[220px] truncate" title={m.reason}>
                        {m.reason}
                      </td>

                      <td className="p-3.5 whitespace-nowrap text-slate-300 flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-slate-400" />
                        <span>{m.user_name}</span>
                      </td>

                      <td className="p-3.5 text-right font-mono text-slate-400 text-[11px]">
                        {m.reference_id || '-'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
