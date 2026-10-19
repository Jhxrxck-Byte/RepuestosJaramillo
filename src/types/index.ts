/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Modelos de datos para REPUESTOS JARAMILLO EIRL.
 * Cada presentacion comercial sellada es un producto independiente.
 */

export interface ProductPresentation {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  presentation: string; // ej: "Envase 1 Litro", "Galón 4 Litros", "Pack 4 Unidades", "Unidad Sellada"
  description: string;
  image_url?: string;
  sale_price: number; // Precio de venta sugerido / comercial en S/
  current_cost: number; // Costo vigente de compra / reposicion en S/
  physical_stock: number; // Stock fisico total en almacen
  reserved_stock: number; // Stock reservado en pedidos pendientes
  available_stock: number; // Calculado: physical_stock - reserved_stock (>= 0)
  min_stock: number; // Nivel de alerta para reabastecimiento
  is_published: boolean; // Visibilidad en catalogo publico
  is_archived: boolean; // Borrado logico (no se borra si tiene historial)
  created_at: string;
  updated_at: string;
}

export type MovementType =
  | 'Stock inicial'
  | 'Entrada por compra recibida'
  | 'Reserva'
  | 'Liberación de reserva'
  | 'Salida por venta'
  | 'Ajuste positivo'
  | 'Ajuste negativo'
  | 'Entrada por devolución'
  | 'Salida por devolución a proveedor';

export interface InventoryMovement {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  presentation: string;
  movement_type: MovementType;
  quantity: number;
  previous_stock: number;
  resulting_stock: number;
  reason: string;
  user_name: string;
  reference_id?: string;
  created_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  tax_id: string; // RUC o DNI
  contact: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  is_active: boolean;
  created_at: string;
}

export interface PurchaseItem {
  id: number;
  purchase_id: number;
  product_id: number;
  product_name: string;
  sku: string;
  presentation: string;
  quantity: number;
  unit_cost: number;
  subtotal: number;
}

export interface Purchase {
  id: number;
  purchase_number: string; // Ej: COM-2026-001
  supplier_id: number;
  supplier_name: string;
  date: string;
  status: 'borrador' | 'recibida' | 'anulada';
  total: number;
  user_name: string;
  notes: string;
  items: PurchaseItem[];
  created_at: string;
  received_at?: string;
}

export interface SaleItem {
  id: number;
  sale_id: number;
  product_id: number;
  product_name: string;
  sku: string;
  presentation: string;
  quantity: number;
  unit_price: number;
  historical_cost: number; // Costo vigente al momento exacto de la venta
  subtotal: number;
}

export interface Payment {
  id: number;
  sale_id: number;
  sale_number: string;
  amount: number;
  payment_method: 'Efectivo' | 'Yape / Plin' | 'Transferencia BCP' | 'Transferencia BBVA/Interbank' | 'Tarjeta Débito/Crédito';
  reference: string;
  user_name: string;
  created_at: string;
}

export interface Sale {
  id: number;
  sale_number: string; // Ej: VTA-2026-001
  customer_name: string;
  customer_doc: string;
  date: string;
  subtotal: number;
  discount: number;
  total: number;
  status: 'confirmada' | 'anulada';
  payment_status: 'pagada' | 'parcial' | 'pendiente';
  pending_balance: number;
  user_name: string;
  notes: string;
  items: SaleItem[];
  payments: Payment[];
  created_at: string;
}

export interface OrderItem {
  product_id: number;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  status: 'Borrador' | 'Pendiente de confirmación' | 'Confirmado' | 'Preparando' | 'Listo para entregar' | 'Entregado' | 'Cancelado';
  total: number;
  items: OrderItem[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: number;
  username: string;
  full_name: string;
  role: 'Administrador' | 'Vendedor' | 'Almacenero';
  email: string;
}

export interface DashboardMetrics {
  totalPresentations: number;
  publishedProducts: number;
  hiddenProducts: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalValuation: number;
  recentSalesTotal: number;
  totalPendingCredit: number;
}
