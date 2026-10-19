/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Reglas de negocio puras para REPUESTOS JARAMILLO EIRL.
 * Modulo desacoplado para pruebas unitarias rapidas y seguras.
 */

export interface ProductStockInfo {
  physicalStock: number;
  reservedStock: number;
}

/**
 * Calcula el stock disponible para una presentacion.
 * Regla: stock disponible = stock fisico - stock reservado.
 * Nunca puede ser negativo.
 */
export function calculateAvailableStock(physicalStock?: number | null, reservedStock?: number | null): number {
  const p = typeof physicalStock === 'number' && Number.isFinite(physicalStock) ? physicalStock : 0;
  const r = typeof reservedStock === 'number' && Number.isFinite(reservedStock) ? reservedStock : 0;
  const physical = Math.max(0, Math.floor(p));
  const reserved = Math.max(0, Math.floor(r));
  const available = physical - reserved;
  return Math.max(0, available);
}

/**
 * Valida si se puede realizar una reserva adicional.
 * Las reservas totales nunca deben superar el stock fisico.
 */
export function validateStockReservation(
  currentPhysical: number,
  currentReserved: number,
  additionalReservation: number
): { valid: boolean; error?: string } {
  if (additionalReservation <= 0) {
    return { valid: false, error: 'La cantidad a reservar debe ser mayor a cero' };
  }
  const newReserved = (currentReserved || 0) + additionalReservation;
  if (newReserved > currentPhysical) {
    return {
      valid: false,
      error: `Stock insuficiente para reservar: físico (${currentPhysical}), reservado actual (${currentReserved}), solicitado (${additionalReservation})`
    };
  }
  return { valid: true };
}

/**
 * Valida si hay stock disponible suficiente para una venta inmediata.
 */
export function validateSaleAvailability(
  stock: ProductStockInfo,
  requestedQty: number
): { valid: boolean; error?: string } {
  if (requestedQty <= 0) {
    return { valid: false, error: 'La cantidad a vender debe ser mayor a cero' };
  }
  const available = calculateAvailableStock(stock.physicalStock, stock.reservedStock);
  if (requestedQty > available) {
    return {
      valid: false,
      error: `Stock disponible insuficiente. Disponible: ${available}, solicitado: ${requestedQty}`
    };
  }
  return { valid: true };
}

/**
 * Calcula el nuevo Costo Promedio Ponderado tras recibir una compra.
 * Formula: ((stock_anterior * costo_anterior) + (cant_comprada * costo_compra)) / (stock_anterior + cant_comprada)
 * Si el stock anterior era <= 0, el nuevo costo es directamente el costo de la compra recibida.
 */
export function calculateWeightedAverageCost(
  previousStock: number,
  previousCost: number,
  receivedQty: number,
  purchaseCost: number
): number {
  if (receivedQty <= 0) {
    return Number(previousCost.toFixed(2));
  }
  if (previousStock <= 0) {
    return Number(purchaseCost.toFixed(2));
  }

  const previousTotalValue = previousStock * previousCost;
  const newPurchaseValue = receivedQty * purchaseCost;
  const totalStock = previousStock + receivedQty;

  const averageCost = (previousTotalValue + newPurchaseValue) / totalStock;
  return Number(averageCost.toFixed(2));
}

export interface SaleItemInput {
  quantity?: number;
  unitPrice?: number;
  unit_price?: number;
  discountPercent?: number;
  discount_percent?: number;
}

/**
 * Calcula los totales de una venta con precision decimal y proteccion total contra NaN.
 */
export function calculateSaleTotals(
  items: Array<SaleItemInput>
): { subtotal: number; discount: number; total: number } {
  let subtotal = 0;
  let totalDiscount = 0;

  if (Array.isArray(items)) {
    for (const item of items) {
      if (!item) continue;
      const rawQty = item.quantity;
      const qty = typeof rawQty === 'number' && Number.isFinite(rawQty) ? Math.max(0, rawQty) : 0;

      const rawPrice = item.unit_price !== undefined ? item.unit_price : item.unitPrice;
      const price = typeof rawPrice === 'number' && Number.isFinite(rawPrice) ? Math.max(0, rawPrice) : 0;

      const lineGross = qty * price;

      const rawDisc = item.discount_percent !== undefined ? item.discount_percent : item.discountPercent;
      const discPercent = typeof rawDisc === 'number' && Number.isFinite(rawDisc) ? Math.min(100, Math.max(0, rawDisc)) : 0;
      const lineDiscount = lineGross * (discPercent / 100);

      subtotal += lineGross;
      totalDiscount += lineDiscount;
    }
  }

  const grandTotal = Math.max(0, subtotal - totalDiscount);

  return {
    subtotal: Number(Number.isFinite(subtotal) ? subtotal.toFixed(2) : '0.00'),
    discount: Number(Number.isFinite(totalDiscount) ? totalDiscount.toFixed(2) : '0.00'),
    total: Number(Number.isFinite(grandTotal) ? grandTotal.toFixed(2) : '0.00')
  };
}

/**
 * Calcula el saldo pendiente de una venta a partir de sus pagos válidos.
 * saldo pendiente = total - suma(pagos)
 * Nunca menor a cero ni NaN.
 */
export function calculatePendingBalance(
  totalSaleAmount: number,
  payments: Array<{ amount: number; valid?: boolean }>
): number {
  const validTotal = typeof totalSaleAmount === 'number' && Number.isFinite(totalSaleAmount) ? Math.max(0, totalSaleAmount) : 0;
  const paidSum = Array.isArray(payments)
    ? payments
        .filter(p => p && p.valid !== false)
        .reduce((acc, curr) => {
          const amt = typeof curr.amount === 'number' && Number.isFinite(curr.amount) ? Math.max(0, curr.amount) : 0;
          return acc + amt;
        }, 0)
    : 0;

  const balance = validTotal - paidSum;
  const result = Math.max(0, balance);
  return Number(Number.isFinite(result) ? result.toFixed(2) : '0.00');
}

/**
 * Valida un pago contra el saldo pendiente.
 * No permite pagos negativos ni cobros por encima del saldo pendiente.
 */
export function validatePayment(
  pendingBalance: number,
  paymentAmount: number
): { valid: boolean; error?: string } {
  if (paymentAmount <= 0) {
    return { valid: false, error: 'El monto del pago debe ser mayor a cero' };
  }
  if (paymentAmount > pendingBalance + 0.001) {
    return {
      valid: false,
      error: `El pago (S/ ${paymentAmount.toFixed(2)}) supera el saldo pendiente (S/ ${pendingBalance.toFixed(2)})`
    };
  }
  return { valid: true };
}

/**
 * Neutraliza formulas maliciosas para exportacion CSV.
 * Previene ataques de inyeccion CSV si un valor empieza con '=', '+', '-', '@', '\t' o '\r'.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return '""';
  }
  let str = String(value);
  // Reemplazar saltos de línea internos
  str = str.replace(/"/g, '""');

  const dangerousChars = ['=', '+', '-', '@', '\t', '\r'];
  if (dangerousChars.some(char => str.startsWith(char))) {
    // Prefijar con comilla simple para forzar a Excel / LibreOffice a tratarlo como texto plano
    str = `'` + str;
  }

  return `"${str}"`;
}
