import React, { useState } from 'react';
import { Sale, AdminUser } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { CreditCard, DollarSign, Plus, CheckCircle, AlertCircle, History, Receipt } from 'lucide-react';

interface PaymentsModuleProps {
  sales: Sale[];
  user: AdminUser;
  onRefresh: () => void;
}

export const PaymentsModule: React.FC<PaymentsModuleProps> = ({ sales, user, onRefresh }) => {
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [amount, setAmount] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState('Efectivo');
  const [reference, setReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filtramos ventas que tienen saldo pendiente
  const creditSales = sales.filter((s) => s.status === 'confirmada' && s.pending_balance > 0);
  const paidSales = sales.filter((s) => s.status === 'confirmada' && s.payment_status === 'pagada');

  const totalPendingCredit = creditSales.reduce((acc, s) => acc + s.pending_balance, 0);

  const handleRegisterPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSale) return;
    setError(null);
    setLoading(true);

    try {
      await api.addPayment(selectedSale.id, {
        amount: Number(amount),
        payment_method: paymentMethod,
        reference: reference.trim(),
        user_name: user.full_name
      });

      setSuccess(`Abono de S/ ${Number(amount).toFixed(2)} registrado para ${selectedSale.sale_number}`);
      setSelectedSale(null);
      setAmount('');
      setReference('');
      onRefresh();
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Error al registrar abono');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-600 text-emerald-200 text-xs font-semibold flex items-center gap-2 shadow-lg">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{success}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
          <div className="p-3 rounded-xl bg-amber-600/10 text-amber-400 border border-amber-500/20">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400">Total Cuentas por Cobrar</div>
            <div className="text-xl font-black text-amber-400">S/ {totalPendingCredit.toFixed(2)}</div>
            <div className="text-[11px] text-slate-500">{creditSales.length} ventas con saldo pendiente</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
          <div className="p-3 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/20">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400">Ventas Pagadas al 100%</div>
            <div className="text-xl font-black text-emerald-400">{paidSales.length} ventas</div>
            <div className="text-[11px] text-slate-500">Sin saldos pendientes</div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
          <div className="p-3 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400">Flexibilidad de Pagos</div>
            <div className="text-sm font-bold text-white">Múltiples Abonos</div>
            <div className="text-[11px] text-slate-500">Historial de recibos auditado</div>
          </div>
        </div>
      </div>

      {/* Credit Sales Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl space-y-3 p-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-tight">
              Ventas al Crédito y Cobranzas Pendientes
            </h3>
            <p className="text-xs text-slate-400">
              Registrar abonos parciales o liquidaciones de clientes.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">N° Venta</th>
                <th className="p-3">Cliente</th>
                <th className="p-3">Fecha</th>
                <th className="p-3 text-right">Total Venta</th>
                <th className="p-3 text-right">Saldo Pendiente</th>
                <th className="p-3 text-center">Abonos Realizados</th>
                <th className="p-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {creditSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    No hay ventas pendientes de cobro actualmente.
                  </td>
                </tr>
              ) : (
                creditSales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3 whitespace-nowrap font-mono font-bold text-white">
                      {s.sale_number}
                    </td>

                    <td className="p-3 font-semibold text-white">
                      {s.customer_name}
                      {s.customer_doc && <span className="block text-[10px] text-slate-400">{s.customer_doc}</span>}
                    </td>

                    <td className="p-3 text-slate-400 whitespace-nowrap font-mono text-[11px]">
                      {s.date}
                    </td>

                    <td className="p-3 text-right font-bold text-white whitespace-nowrap">
                      S/ {s.total.toFixed(2)}
                    </td>

                    <td className="p-3 text-right font-mono font-black text-amber-400 whitespace-nowrap">
                      S/ {s.pending_balance.toFixed(2)}
                    </td>

                    <td className="p-3 text-center text-slate-400">
                      {s.payments?.length || 0} recibo(s)
                    </td>

                    <td className="p-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSelectedSale(s);
                          setAmount(s.pending_balance);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                      >
                        Registrar Abono
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL REGISTRAR ABONO */}
      {selectedSale && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white uppercase">Registrar Abono / Pago</h3>
                <p className="text-[11px] text-slate-400">
                  {selectedSale.sale_number} • {selectedSale.customer_name}
                </p>
              </div>
              <button onClick={() => setSelectedSale(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleRegisterPayment} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-950 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">Saldo Pendiente de Cobro:</span>
                <span className="text-base font-black text-amber-400">
                  S/ {selectedSale.pending_balance.toFixed(2)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                  Monto del Abono (S/) *
                </label>
                <input
                  type="number"
                  step="0.10"
                  min="0.10"
                  max={typeof selectedSale?.pending_balance === 'number' && Number.isFinite(selectedSale.pending_balance) ? selectedSale.pending_balance : undefined}
                  required
                  value={amount}
                  onChange={(e) => {
                    if (e.target.value === '') {
                      setAmount('');
                    } else {
                      const v = Number(e.target.value);
                      setAmount(Number.isFinite(v) ? v : '');
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Medio de Pago *</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                >
                  <option value="Efectivo">Efectivo en Mostrador</option>
                  <option value="Yape / Plin">Yape / Plin</option>
                  <option value="Transferencia BCP">Transferencia BCP</option>
                  <option value="Transferencia BBVA/Interbank">Transferencia BBVA / Interbank</option>
                  <option value="Tarjeta Débito/Crédito">Tarjeta Débito/Crédito</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                  N° de Operación o Referencia
                </label>
                <input
                  type="text"
                  placeholder="Ej: OPE-987412 o Recibo N° 45"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedSale(null)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md cursor-pointer"
                >
                  {loading ? 'Guardando...' : 'Confirmar Abono'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
