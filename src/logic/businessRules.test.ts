import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAvailableStock,
  validateStockReservation,
  validateSaleAvailability,
  calculateWeightedAverageCost,
  calculateSaleTotals,
  calculatePendingBalance,
  validatePayment,
  sanitizeCsvCell
} from './businessRules.ts';

test('calculateAvailableStock correctly computes physical minus reserved', () => {
  assert.equal(calculateAvailableStock(20, 5), 15);
  assert.equal(calculateAvailableStock(10, 10), 0);
  // Never negative even if reserved somehow exceeded physical
  assert.equal(calculateAvailableStock(5, 10), 0);
  assert.equal(calculateAvailableStock(0, 0), 0);
});

test('validateStockReservation prevents reservations beyond physical stock', () => {
  const ok = validateStockReservation(15, 5, 5);
  assert.equal(ok.valid, true);

  const overflow = validateStockReservation(15, 10, 6);
  assert.equal(overflow.valid, false);
  assert.match(overflow.error!, /Stock insuficiente/);

  const zeroOrNegative = validateStockReservation(15, 0, 0);
  assert.equal(zeroOrNegative.valid, false);
});

test('validateSaleAvailability enforces available stock constraint', () => {
  const stock = { physicalStock: 10, reservedStock: 3 }; // available is 7
  assert.equal(validateSaleAvailability(stock, 5).valid, true);
  assert.equal(validateSaleAvailability(stock, 7).valid, true);

  const over = validateSaleAvailability(stock, 8);
  assert.equal(over.valid, false);
  assert.match(over.error!, /Stock disponible insuficiente/);

  const negative = validateSaleAvailability(stock, -1);
  assert.equal(negative.valid, false);
});

test('calculateWeightedAverageCost calculates accurate weighted cost on purchase reception', () => {
  // Existing: 10 units @ S/ 50.00 = S/ 500
  // New: 10 units @ S/ 70.00 = S/ 700
  // Total: 20 units, Total value S/ 1200 => avg S/ 60.00
  const avg = calculateWeightedAverageCost(10, 50, 10, 70);
  assert.equal(avg, 60.00);

  // When initial stock was 0, new cost is exactly purchase cost
  const initial = calculateWeightedAverageCost(0, 0, 5, 85.50);
  assert.equal(initial, 85.50);

  // Decimal precision check: 7 units @ 45.20 + 3 units @ 52.00
  // (7*45.20 + 3*52.00) / 10 = (316.4 + 156.0) / 10 = 472.4 / 10 = 47.24
  const dec = calculateWeightedAverageCost(7, 45.20, 3, 52.00);
  assert.equal(dec, 47.24);
});

test('calculateSaleTotals computes subtotal, discounts and final total accurately', () => {
  const items = [
    { quantity: 2, unitPrice: 120, discountPercent: 10 }, // 240 - 24 = 216
    { quantity: 1, unitPrice: 50, discountPercent: 0 }     // 50
  ];
  const result = calculateSaleTotals(items);
  assert.equal(result.subtotal, 290.00);
  assert.equal(result.discount, 24.00);
  assert.equal(result.total, 266.00);
});

test('calculatePendingBalance and validatePayment work accurately for credit and installments', () => {
  const total = 500;
  const payments = [{ amount: 200 }, { amount: 150 }];
  assert.equal(calculatePendingBalance(total, payments), 150.00);

  // Valid payment of remaining 150
  assert.equal(validatePayment(150, 150).valid, true);

  // Reject payment exceeding pending balance
  const excessive = validatePayment(150, 200);
  assert.equal(excessive.valid, false);
  assert.match(excessive.error!, /supera el saldo pendiente/);

  // Reject zero or negative payment
  assert.equal(validatePayment(150, 0).valid, false);
  assert.equal(validatePayment(150, -50).valid, false);
});

test('sanitizeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(sanitizeCsvCell('=1+1'), `"'=1+1"`);
  assert.equal(sanitizeCsvCell('+cmd|...'), ` "'+cmd|..."`.trim());
  assert.equal(sanitizeCsvCell('-5'), `"'-5"`);
  assert.equal(sanitizeCsvCell('@SUM(A1:A10)'), `"'@SUM(A1:A10)"`);
  assert.equal(sanitizeCsvCell('Aceite Castrol 20W-50 4L'), `"Aceite Castrol 20W-50 4L"`);
  assert.equal(sanitizeCsvCell(125.50), `"125.5"`);
});

test('calculateSaleTotals handles snake_case unit_price and guards against NaN', () => {
  // Test snake_case unit_price as used by the cart and database
  const cartWithSnakeCase = [
    { quantity: 3, unit_price: 32.00 },
    { quantity: 1, unit_price: 115.00 }
  ];
  const res = calculateSaleTotals(cartWithSnakeCase);
  assert.equal(res.subtotal, 211.00);
  assert.equal(res.total, 211.00);
  assert.equal(Number.isNaN(res.total), false);

  // Test resilience when an item has undefined or NaN values
  const corruptedItems = [
    { quantity: 2, unit_price: undefined as any },
    { quantity: NaN as any, unit_price: 50 },
    { quantity: 1, unit_price: 40 }
  ];
  const safeRes = calculateSaleTotals(corruptedItems);
  assert.equal(Number.isNaN(safeRes.total), false);
  assert.equal(safeRes.total, 40.00);

  // Available stock with NaN
  assert.equal(calculateAvailableStock(NaN, 2), 0);
  assert.equal(calculateAvailableStock(10, NaN), 10);
  assert.equal(Number.isNaN(calculateAvailableStock(NaN, NaN)), false);

  // Pending balance with NaN
  assert.equal(Number.isNaN(calculatePendingBalance(NaN as any, [{ amount: 10 }])), false);
  assert.equal(Number.isNaN(calculatePendingBalance(100, [{ amount: NaN as any }])), false);
});

