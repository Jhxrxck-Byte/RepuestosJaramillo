import React, { useState } from 'react';
import { Sale, ProductPresentation, AdminUser } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import {
  ShoppingCart,
  Plus,
  Printer,
  Ban,
  CheckCircle,
  AlertCircle,
  CreditCard,
  User,
  DollarSign,
  FileCheck
} from 'lucide-react';
import { validateSaleAvailability, calculateSaleTotals } from '../../logic/businessRules.ts';

interface SalesModuleProps {
  sales: Sale[];
  products: ProductPresentation[];
  user: AdminUser;
  onRefresh: () => void;
}

export const SalesModule: React.FC<SalesModuleProps> = ({
  sales,
  products,
  user,
  onRefresh
}) => {
  const [showPosModal, setShowPosModal] = useState(false);
  const [customerName, setCustomerName] = useState('Cliente Mostrador');
  const [customerDoc, setCustomerDoc] = useState('');
  const [saleNotes, setSaleNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Efectivo' | 'Yape / Plin' | 'Transferencia BCP' | 'Tarjeta Débito/Crédito'>('Efectivo');
  const [isCreditSale, setIsCreditSale] = useState(false);
  const [initialPayment, setInitialPayment] = useState<number | ''>(0);

  // Cart items: { product_id, quantity, unit_price }
  const [cartItems, setCartItems] = useState<Array<{ product_id: number; quantity: number; unit_price: number }>>([]);

  // Printed receipt modal
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);

  // Anulación modal
  const [voidingSale, setVoidingSale] = useState<Sale | null>(null);
  const [voidReason, setVoidReason] = useState('');

  const [loading, setLoading] = useState(false);
  const [posError, setPosError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAddToCart = (product: ProductPresentation) => {
    const existing = cartItems.find((i) => i.product_id === product.id);
    if (existing) {
      const newQty = existing.quantity + 1;
      const check = validateSaleAvailability({ physicalStock: product.physical_stock, reservedStock: product.reserved_stock }, newQty);
      if (!check.valid) {
        alert(check.error);
        return;
      }
      setCartItems(cartItems.map((i) => (i.product_id === product.id ? { ...i, quantity: newQty } : i)));
    } else {
      const check = validateSaleAvailability({ physicalStock: product.physical_stock, reservedStock: product.reserved_stock }, 1);
      if (!check.valid) {
        alert(check.error);
        return;
      }
      setCartItems([...cartItems, { product_id: product.id, quantity: 1, unit_price: product.sale_price }]);
    }
  };

  const handleUpdateQty = (index: number, qty: number) => {
    const it = cartItems[index];
    const prod = products.find((p) => p.id === it.product_id);
    if (!prod) return;

    if (qty <= 0) {
      setCartItems(cartItems.filter((_, i) => i !== index));
      return;
    }

    const check = validateSaleAvailability({ physicalStock: prod.physical_stock, reservedStock: prod.reserved_stock }, qty);
    if (!check.valid) {
      alert(check.error);
      return;
    }

    const updated = [...cartItems];
    updated[index].quantity = qty;
    setCartItems(updated);
  };

  const handleUpdatePrice = (index: number, price: number) => {
    const updated = [...cartItems];
    updated[index].unit_price = Math.max(0, price);
    setCartItems(updated);
  };

  const handleRemoveFromCart = (index: number) => {
    setCartItems(cartItems.filter((_, i) => i !== index));
  };

  const totals = calculateSaleTotals(cartItems);

  const handleConfirmSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      setPosError('Debe agregar al menos un producto a la venta');
      return;
    }
    setPosError(null);
    setLoading(true);

    try {
      const initPay = isCreditSale ? Number(initialPayment || 0) : totals.total;

      const res = await api.createSale({
        customer_name: customerName.trim(),
        customer_doc: customerDoc.trim(),
        items: cartItems,
        payment_method: paymentMethod,
        initial_payment: initPay,
        notes: saleNotes.trim(),
        user_name: user.full_name
      });

      setSuccess(`Venta ${res.sale_number} confirmada exitosamente.`);
      setShowPosModal(false);
      setCartItems([]);
      setCustomerName('Cliente Mostrador');
      setCustomerDoc('');
      setInitialPayment(0);
      setIsCreditSale(false);
      onRefresh();

      // Buscar venta creada para mostrar ticket
      setTimeout(async () => {
        const updatedSales = await api.getSales();
        const found = updatedSales.find((s) => s.id === res.sale_id);
        if (found) setReceiptSale(found);
      }, 500);

      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setPosError(err.message || 'Error al procesar venta');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidingSale) return;
    if (!voidReason || voidReason.trim().length < 5) {
      alert('Debe ingresar un motivo válido de anulación');
      return;
    }

    try {
      setLoading(true);
      await api.cancelSale(voidingSale.id, voidReason.trim(), user.full_name);
      setSuccess(`Venta ${voidingSale.sale_number} anulada y stock compensado.`);
      setVoidingSale(null);
      setVoidReason('');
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
            <ShoppingCart className="w-5 h-5 text-blue-400" />
            Ventas de Mostrador (Punto de Venta / POS)
          </h3>
          <p className="text-xs text-slate-400">
            Verificación estricta de stock disponible, registro automático de costos históricos y generación de comprobantes.
          </p>
        </div>

        <button
          onClick={() => {
            setShowPosModal(true);
            setPosError(null);
          }}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Nueva Venta / Boleta
        </button>
      </div>

      {/* Sales List Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3.5">N° Venta</th>
                <th className="p-3.5">Cliente</th>
                <th className="p-3.5">Fecha</th>
                <th className="p-3.5 text-right">Total (S/)</th>
                <th className="p-3.5 text-center">Estado Pago</th>
                <th className="p-3.5 text-right">Saldo Pendiente</th>
                <th className="p-3.5">Vendedor</th>
                <th className="p-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {sales.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    No hay ventas registradas.
                  </td>
                </tr>
              ) : (
                sales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5 whitespace-nowrap">
                      <span className="font-mono font-bold text-white bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {s.sale_number}
                      </span>
                      {s.status === 'anulada' && (
                        <span className="ml-1.5 text-[10px] text-rose-400 font-bold uppercase">(Anulada)</span>
                      )}
                    </td>

                    <td className="p-3.5 font-semibold text-white">
                      {s.customer_name}
                      {s.customer_doc && (
                        <div className="text-[10px] text-slate-400 font-mono">Doc: {s.customer_doc}</div>
                      )}
                    </td>

                    <td className="p-3.5 text-slate-400 whitespace-nowrap font-mono text-[11px]">
                      {s.date}
                    </td>

                    <td className="p-3.5 text-right font-extrabold text-white whitespace-nowrap">
                      S/ {s.total.toFixed(2)}
                    </td>

                    <td className="p-3.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          s.payment_status === 'pagada'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : s.payment_status === 'parcial'
                            ? 'bg-amber-950 text-amber-400 border border-amber-800'
                            : 'bg-rose-950 text-rose-400 border border-rose-800'
                        }`}
                      >
                        {s.payment_status === 'pagada' ? '✓ Pagada' : s.payment_status === 'parcial' ? 'Crédito Parcial' : 'Pendiente'}
                      </span>
                    </td>

                    <td className="p-3.5 text-right font-mono font-bold whitespace-nowrap">
                      {s.pending_balance > 0 ? (
                        <span className="text-amber-400">S/ {s.pending_balance.toFixed(2)}</span>
                      ) : (
                        <span className="text-slate-500">S/ 0.00</span>
                      )}
                    </td>

                    <td className="p-3.5 text-slate-300">
                      {s.user_name}
                    </td>

                    <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        onClick={() => setReceiptSale(s)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-400 hover:text-white transition-colors cursor-pointer"
                        title="Ver Comprobante / Imprimir"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>

                      {s.status === 'confirmada' && (
                        <button
                          onClick={() => setVoidingSale(s)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-400 hover:text-white transition-colors cursor-pointer"
                          title="Anular Venta (Reintegrar Stock)"
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* POS MODAL */}
      {showPosModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95 flex flex-col max-h-[90vh]">
            <div className="p-4 sm:p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white uppercase flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-emerald-400" />
                  Terminal de Ventas y Facturación
                </h3>
                <p className="text-[11px] text-slate-400">
                  Seleccione las presentaciones selladas. El stock se descuenta tras la confirmación de la venta.
                </p>
              </div>
              <button onClick={() => setShowPosModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleConfirmSale} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {posError && (
                <div className="p-3 rounded-xl bg-rose-950 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{posError}</span>
                </div>
              )}

              {/* Customer info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Nombre o Razón Social</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">DNI o RUC (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Ej: 20601234567 o 45678912"
                    value={customerDoc}
                    onChange={(e) => setCustomerDoc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-mono"
                  />
                </div>
              </div>

              {/* Product quick adder */}
              <div className="space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Seleccionar Repuesto para Agregar:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-1 bg-slate-950 rounded-xl border border-slate-800">
                  {products
                    .filter((p) => !p.is_archived && p.available_stock > 0)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleAddToCart(p)}
                        className="text-left p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-blue-500 text-xs transition-colors flex flex-col justify-between cursor-pointer"
                      >
                        <div className="font-bold text-white truncate">{p.name}</div>
                        <div className="flex items-center justify-between text-[11px] mt-1">
                          <span className="text-blue-400 font-semibold">{p.presentation}</span>
                          <span className="text-emerald-400 font-bold">Disp: {p.available_stock}</span>
                        </div>
                        <div className="text-[11px] font-black text-white mt-0.5">S/ {p.sale_price.toFixed(2)}</div>
                      </button>
                    ))}
                </div>
              </div>

              {/* Cart Lines */}
              <div className="space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Líneas de la Venta ({cartItems.length} presentaciones)
                </span>

                {cartItems.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                    El carrito de venta está vacío. Seleccione presentaciones en el catálogo superior.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {cartItems.map((item, idx) => {
                      const prod = products.find((p) => p.id === item.product_id);
                      return (
                        <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 grid grid-cols-12 gap-2 items-center text-xs">
                          <div className="col-span-5 font-semibold text-white">
                            <div>{prod?.name}</div>
                            <div className="text-[10px] text-blue-400">{prod?.presentation} • {prod?.sku}</div>
                          </div>

                          <div className="col-span-2">
                            <label className="block text-[10px] text-slate-500 uppercase">Cant.</label>
                            <input
                              type="number"
                              min="1"
                              max={typeof prod?.available_stock === 'number' && Number.isFinite(prod.available_stock) ? prod.available_stock : undefined}
                              value={item.quantity}
                              onChange={(e) => {
                                const val = e.target.value === '' ? 1 : Number(e.target.value);
                                handleUpdateQty(idx, Number.isFinite(val) ? val : 1);
                              }}
                              className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-xs text-white font-bold"
                            />
                          </div>

                          <div className="col-span-2">
                            <label className="block text-[10px] text-slate-500 uppercase">P. Unit</label>
                            <input
                              type="number"
                              step="0.10"
                              value={item.unit_price}
                              onChange={(e) => {
                                const val = e.target.value === '' ? 0 : Number(e.target.value);
                                handleUpdatePrice(idx, Number.isFinite(val) ? val : 0);
                              }}
                              className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-xs text-white"
                            />
                          </div>

                          <div className="col-span-2 text-right font-extrabold text-white">
                            S/ {(item.quantity * item.unit_price).toFixed(2)}
                          </div>

                          <div className="col-span-1 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveFromCart(idx)}
                              className="text-rose-400 hover:text-rose-300 font-bold"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Payment Details */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Medio de Pago</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white"
                    >
                      <option value="Efectivo">Efectivo en Mostrador</option>
                      <option value="Yape / Plin">Yape / Plin</option>
                      <option value="Transferencia BCP">Transferencia BCP</option>
                      <option value="Tarjeta Débito/Crédito">Tarjeta POS (Débito/Crédito)</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-end">
                    <label className="flex items-center gap-2 cursor-pointer mb-2">
                      <input
                        type="checkbox"
                        checked={isCreditSale}
                        onChange={(e) => setIsCreditSale(e.target.checked)}
                        className="rounded text-blue-600 bg-slate-900 border-slate-700"
                      />
                      <span className="text-xs font-bold text-amber-400 uppercase">
                        Venta al Crédito / Pago en Cuotas
                      </span>
                    </label>

                    {isCreditSale && (
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Abono Inicial (S/)
                        </label>
                        <input
                          type="number"
                          step="0.10"
                          min="0"
                          max={typeof totals.total === 'number' && Number.isFinite(totals.total) && totals.total > 0 ? totals.total : undefined}
                          value={initialPayment}
                          onChange={(e) => {
                            if (e.target.value === '') {
                              setInitialPayment('');
                            } else {
                              const v = Number(e.target.value);
                              setInitialPayment(Number.isFinite(v) ? v : '');
                            }
                          }}
                          placeholder="Monto abonado hoy..."
                          className="w-full px-3 py-1.5 bg-slate-900 border border-amber-600 rounded-lg text-xs text-white font-bold"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <div className="text-xs text-slate-400">
                    {isCreditSale ? (
                      <span>
                        Saldo a crédito: <strong className="text-amber-400">S/ {Math.max(0, totals.total - Number(initialPayment || 0)).toFixed(2)}</strong>
                      </span>
                    ) : (
                      <span>Pago completo al contado</span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 uppercase mr-2 font-bold">Total a Cobrar:</span>
                    <span className="text-2xl font-black text-white">S/ {totals.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowPosModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading || cartItems.length === 0}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg disabled:opacity-50"
                >
                  {loading ? 'Procesando...' : 'Confirmar Venta y Emitir Comprobante'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECEIPT / COMPROBANTE MODAL */}
      {receiptSale && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 space-y-4">
            {/* Header Ticket */}
            <div className="text-center border-b pb-3 space-y-1">
              <h3 className="text-base font-black uppercase tracking-tight">REPUESTOS JARAMILLO E.I.R.L.</h3>
              <p className="text-[11px] text-slate-600">RUC: 20608912345</p>
              <p className="text-[10px] text-slate-500">Venta de Repuestos Automotrices para Todas las Marcas</p>
              <div className="pt-1 text-xs font-mono font-bold text-blue-700">
                COMPROBANTE: {receiptSale.sale_number}
              </div>
            </div>

            {/* Customer Details */}
            <div className="text-xs space-y-1 border-b pb-2 text-slate-700">
              <div><strong>Fecha:</strong> {receiptSale.date}</div>
              <div><strong>Cliente:</strong> {receiptSale.customer_name}</div>
              {receiptSale.customer_doc && <div><strong>Doc:</strong> {receiptSale.customer_doc}</div>}
              <div><strong>Atendido por:</strong> {receiptSale.user_name}</div>
            </div>

            {/* Items */}
            <div className="space-y-1.5 text-xs">
              <div className="grid grid-cols-12 font-bold border-b pb-1 text-[11px] text-slate-600 uppercase">
                <span className="col-span-6">Repuesto</span>
                <span className="col-span-2 text-center">Cant</span>
                <span className="col-span-2 text-right">P.U</span>
                <span className="col-span-2 text-right">Total</span>
              </div>
              {receiptSale.items?.map((it, i) => (
                <div key={i} className="grid grid-cols-12 text-slate-800 text-[11px]">
                  <span className="col-span-6 truncate font-medium">
                    {it.product_name} ({it.presentation})
                  </span>
                  <span className="col-span-2 text-center">{it.quantity}</span>
                  <span className="col-span-2 text-right">S/{it.unit_price.toFixed(2)}</span>
                  <span className="col-span-2 text-right font-bold">S/{it.subtotal.toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="border-t pt-2 space-y-1 text-xs text-right">
              <div className="flex justify-between font-bold text-base text-slate-950">
                <span>TOTAL A PAGAR:</span>
                <span>S/ {receiptSale.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600 text-[11px]">
                <span>Estado de pago:</span>
                <span className="font-semibold uppercase">{receiptSale.payment_status}</span>
              </div>
              {receiptSale.pending_balance > 0 && (
                <div className="flex justify-between font-bold text-amber-700 text-xs">
                  <span>SALDO PENDIENTE (CRÉDITO):</span>
                  <span>S/ {receiptSale.pending_balance.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="text-center pt-2 text-[10px] text-slate-500 border-t">
              ¡Gracias por su preferencia! Garantía oficial Repuestos Jaramillo EIRL.
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setReceiptSale(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cerrar
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Imprimir Comprobante
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ANULACIÓN MODAL */}
      {voidingSale && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2 rounded-xl bg-rose-600/20 text-rose-400">
                <Ban className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white uppercase">Anular Venta {voidingSale.sale_number}</h3>
                <p className="text-xs text-slate-400">Se reintegrará el stock de las presentaciones vendidas.</p>
              </div>
            </div>

            <form onSubmit={handleConfirmVoid} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                  Motivo de Anulación / Devolución *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Ej: Cliente canceló el pedido por equivocación de modelo, devolución en mostrador..."
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setVoidingSale(null)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                >
                  Confirmar Anulación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
