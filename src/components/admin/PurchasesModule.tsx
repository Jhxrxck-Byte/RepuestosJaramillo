import React, { useState } from 'react';
import { Purchase, Supplier, ProductPresentation, AdminUser } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { Plus, PackageCheck, AlertCircle, CheckCircle, Truck, Calendar, DollarSign, FileText } from 'lucide-react';

interface PurchasesModuleProps {
  purchases: Purchase[];
  suppliers: Supplier[];
  products: ProductPresentation[];
  user: AdminUser;
  onRefresh: () => void;
}

export const PurchasesModule: React.FC<PurchasesModuleProps> = ({
  purchases,
  suppliers,
  products,
  user,
  onRefresh
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [supplierId, setSupplierId] = useState<number | ''>('');
  const [purchaseNumber, setPurchaseNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<Array<{ product_id: number; quantity: number; unit_cost: number }>>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAddItem = () => {
    if (products.length === 0) return;
    const first = products[0];
    setItems([...items, { product_id: first.id, quantity: 1, unit_cost: first.current_cost }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, val: any) => {
    const updated = [...items];
    if (field === 'product_id') {
      const pid = Number(val);
      const prod = products.find((p) => p.id === pid);
      updated[index].product_id = pid;
      if (prod) updated[index].unit_cost = prod.current_cost;
    } else if (field === 'quantity') {
      updated[index].quantity = Math.max(1, Number(val) || 1);
    } else if (field === 'unit_cost') {
      updated[index].unit_cost = Math.max(0, Number(val) || 0);
    }
    setItems(updated);
  };

  const calculateTotal = () => {
    return items.reduce((acc, curr) => acc + (curr.quantity * curr.unit_cost), 0);
  };

  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !purchaseNumber || items.length === 0) {
      setError('Complete los datos obligatorios y agregue al menos un producto');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      await api.createPurchase({
        supplier_id: Number(supplierId),
        purchase_number: purchaseNumber.trim().toUpperCase(),
        date: purchaseDate,
        notes: notes.trim(),
        user_name: user.full_name,
        items
      });

      setSuccess(`Orden de compra '${purchaseNumber}' creada en estado Borrador.`);
      setShowCreateModal(false);
      setItems([]);
      setPurchaseNumber('');
      setNotes('');
      onRefresh();
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Error al guardar compra');
    } finally {
      setLoading(false);
    }
  };

  const handleReceive = async (purchase: Purchase) => {
    if (!confirm(`¿Confirmar recepción de mercadería para la compra ${purchase.purchase_number}? Esto aumentará el stock físico y recalculará el Costo Promedio Ponderado de cada presentación de forma automática.`)) {
      return;
    }

    try {
      setLoading(true);
      await api.receivePurchase(purchase.id, user.full_name);
      setSuccess(`Compra ${purchase.purchase_number} recibida con éxito. Stock y costos promedio actualizados.`);
      onRefresh();
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      alert(err.message);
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

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-lg">
        <div>
          <h3 className="text-base font-black text-white uppercase tracking-tight flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-400" />
            Compras a Proveedores y Recepción de Mercadería
          </h3>
          <p className="text-xs text-slate-400">
            Regla de inventario: Los borradores no alteran stock. Solo al confirmar recepción se aumenta stock y se actualiza el Costo Promedio Ponderado.
          </p>
        </div>

        <button
          onClick={() => {
            setShowCreateModal(true);
            if (items.length === 0) handleAddItem();
          }}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Nueva Orden de Compra
        </button>
      </div>

      {/* Purchases List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3.5">N° Documento</th>
                <th className="p-3.5">Proveedor</th>
                <th className="p-3.5">Fecha</th>
                <th className="p-3.5 text-right">Total Compra (S/)</th>
                <th className="p-3.5 text-center">Estado</th>
                <th className="p-3.5">Responsable</th>
                <th className="p-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    No hay compras registradas en el sistema.
                  </td>
                </tr>
              ) : (
                purchases.map((pur) => (
                  <tr key={pur.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5 whitespace-nowrap">
                      <span className="font-mono font-bold text-white bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {pur.purchase_number}
                      </span>
                    </td>

                    <td className="p-3.5 font-semibold text-white">
                      {pur.supplier_name}
                    </td>

                    <td className="p-3.5 text-slate-400 whitespace-nowrap font-mono text-[11px]">
                      {pur.date}
                    </td>

                    <td className="p-3.5 text-right font-extrabold text-white whitespace-nowrap">
                      S/ {pur.total.toFixed(2)}
                    </td>

                    <td className="p-3.5 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                          pur.status === 'recibida'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : pur.status === 'anulada'
                            ? 'bg-rose-950 text-rose-400 border border-rose-800'
                            : 'bg-amber-950 text-amber-400 border border-amber-800'
                        }`}
                      >
                        {pur.status === 'recibida' ? '✓ Recibida' : pur.status === 'anulada' ? 'Anulada' : 'Borrador'}
                      </span>
                    </td>

                    <td className="p-3.5 text-slate-300">
                      {pur.user_name}
                    </td>

                    <td className="p-3.5 text-right whitespace-nowrap">
                      {pur.status === 'borrador' ? (
                        <button
                          onClick={() => handleReceive(pur)}
                          disabled={loading}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                        >
                          Confirmar Recepción
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500 font-semibold">
                          Ingresado a almacén
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE PURCHASE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white uppercase">
                  Registrar Orden de Compra
                </h3>
                <p className="text-[11px] text-slate-400">
                  Seleccione el proveedor y las presentaciones independientes que va a adquirir.
                </p>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreatePurchase} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {error && (
                <div className="p-3 rounded-xl bg-rose-950 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Proveedor *</label>
                  <select
                    required
                    value={supplierId}
                    onChange={(e) => setSupplierId(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  >
                    <option value="">Seleccione proveedor...</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.tax_id})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">N° Factura / Guía *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: F001-002458"
                    value={purchaseNumber}
                    onChange={(e) => setPurchaseNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Fecha Emisión</label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              {/* Items Line */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                    Detalle de Presentaciones Compradas
                  </span>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="px-2.5 py-1 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 text-xs font-bold border border-blue-500/30 cursor-pointer"
                  >
                    + Agregar Presentación
                  </button>
                </div>

                {items.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 grid grid-cols-12 gap-2 items-center text-xs">
                    <div className="col-span-6">
                      <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Presentación</label>
                      <select
                        value={item.product_id}
                        onChange={(e) => handleItemChange(idx, 'product_id', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.sku} - {p.name} ({p.presentation}) [Costo act: S/ {p.current_cost.toFixed(2)}]
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Cant.</label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                        className="w-full px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white font-bold"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Costo Unit (S/)</label>
                      <input
                        type="number"
                        step="0.10"
                        min="0"
                        value={item.unit_cost}
                        onChange={(e) => handleItemChange(idx, 'unit_cost', e.target.value)}
                        className="w-full px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white"
                      />
                    </div>

                    <div className="col-span-2 flex items-center justify-between pt-4">
                      <span className="font-bold text-white">
                        S/ {(item.quantity * item.unit_cost).toFixed(2)}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="text-rose-400 hover:text-rose-300 font-bold ml-2"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <div className="p-3 bg-blue-950/30 border border-blue-900/40 rounded-xl flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300">Total Orden de Compra:</span>
                  <span className="text-base font-black text-white">S/ {calculateTotal().toFixed(2)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Observaciones</label>
                <textarea
                  rows={2}
                  placeholder="Condiciones de pago, guía de remisión, transportista..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md"
                >
                  Guardar Orden (Borrador)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
