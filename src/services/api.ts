/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Cliente API para el frontend de REPUESTOS JARAMILLO EIRL.
 */

import { ProductPresentation, InventoryMovement, Supplier, Purchase, Sale, Payment, DashboardMetrics } from '../types/index.ts';

const API_BASE = '/api';

// All requests stay on the same origin. In local development Vite proxies /api
// to Flask; in production Flask serves the built React application itself.
// Fetch a fresh CSRF token per mutation so long-lived tabs do not reuse expired tokens.

async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers || {});
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const tokenResponse = await fetch('/api/auth/csrf', { credentials: 'include' });
    if (!tokenResponse.ok) throw new Error('No se pudo iniciar la sesión segura. Recargue la página.');
    const tokenData = await tokenResponse.json();
    headers.set('X-CSRFToken', tokenData.csrf_token || '');
  }
  return fetch(input, { ...init, headers, credentials: 'include' });
}


export const api = {
  // Public Catalog
  async getPublicProducts(): Promise<ProductPresentation[]> {
    const res = await apiFetch(`${API_BASE}/public/products`);
    if (!res.ok) throw new Error('Error al cargar catálogo público');
    return res.json();
  },

  // Auth
  async getSession() {
    const res = await apiFetch(`${API_BASE}/auth/session`);
    if (!res.ok) return { authenticated: false };
    return res.json();
  },

  async logout() {
    const res = await apiFetch(`${API_BASE}/auth/logout`, { method: 'POST' });
    if (!res.ok) throw new Error('No se pudo cerrar la sesión');
    return res.json();
  },

  async login(username: string, password: string) {
    const res = await apiFetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Credenciales inválidas');
    }
    return res.json();
  },

  // Dashboard Metrics
  async getMetrics(): Promise<DashboardMetrics> {
    const res = await apiFetch(`${API_BASE}/admin/metrics`);
    if (!res.ok) throw new Error('Error al cargar métricas');
    return res.json();
  },

  // Products
  async getAdminProducts(): Promise<ProductPresentation[]> {
    const res = await apiFetch(`${API_BASE}/admin/products`);
    if (!res.ok) throw new Error('Error al cargar productos');
    return res.json();
  },

  async createProduct(data: any): Promise<{ success: boolean; id: number }> {
    const res = await apiFetch(`${API_BASE}/admin/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al crear producto');
    }
    return res.json();
  },

  async updateProduct(id: number, data: any): Promise<{ success: boolean }> {
    const res = await apiFetch(`${API_BASE}/admin/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al actualizar producto');
    }
    return res.json();
  },

  async adjustStock(id: number, data: { adjustment_type: 'positivo' | 'negativo'; quantity: number; reason: string; user_name: string }) {
    const res = await apiFetch(`${API_BASE}/admin/products/${id}/adjust`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al ajustar inventario');
    }
    return res.json();
  },

  async archiveProduct(id: number) {
    const res = await apiFetch(`${API_BASE}/admin/products/${id}/archive`, {
      method: 'PUT'
    });
    if (!res.ok) throw new Error('Error al archivar producto');
    return res.json();
  },

  // Movements (Audit trail)
  async getMovements(): Promise<InventoryMovement[]> {
    const res = await apiFetch(`${API_BASE}/admin/movements`);
    if (!res.ok) throw new Error('Error al consultar movimientos');
    return res.json();
  },

  // Suppliers
  async getSuppliers(): Promise<Supplier[]> {
    const res = await apiFetch(`${API_BASE}/admin/suppliers`);
    if (!res.ok) throw new Error('Error al cargar proveedores');
    return res.json();
  },

  async createSupplier(data: any): Promise<{ success: boolean; id: number }> {
    const res = await apiFetch(`${API_BASE}/admin/suppliers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al registrar proveedor');
    }
    return res.json();
  },

  // Purchases
  async getPurchases(): Promise<Purchase[]> {
    const res = await apiFetch(`${API_BASE}/admin/purchases`);
    if (!res.ok) throw new Error('Error al cargar compras');
    return res.json();
  },

  async createPurchase(data: any): Promise<{ success: boolean; id: number }> {
    const res = await apiFetch(`${API_BASE}/admin/purchases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al registrar compra');
    }
    return res.json();
  },

  async receivePurchase(id: number, user_name: string): Promise<{ success: boolean; message: string }> {
    const res = await apiFetch(`${API_BASE}/admin/purchases/${id}/receive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_name })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al recibir mercadería');
    }
    return res.json();
  },

  // Sales
  async getSales(): Promise<Sale[]> {
    const res = await apiFetch(`${API_BASE}/admin/sales`);
    if (!res.ok) throw new Error('Error al cargar ventas');
    return res.json();
  },

  async createSale(data: any): Promise<{ success: boolean; sale_id: number; sale_number: string; total: number; pending_balance: number }> {
    const res = await apiFetch(`${API_BASE}/admin/sales`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al procesar venta');
    }
    return res.json();
  },

  async cancelSale(id: number, reason: string, user_name: string) {
    const res = await apiFetch(`${API_BASE}/admin/sales/${id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason, user_name })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al anular venta');
    }
    return res.json();
  },

  // Payments / Abonos
  async addPayment(saleId: number, data: { amount: number; payment_method: string; reference?: string; user_name: string }) {
    const res = await apiFetch(`${API_BASE}/admin/sales/${saleId}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al registrar abono');
    }
    return res.json();
  },

  // Reports
  async getProfitabilityReport() {
    const res = await apiFetch(`${API_BASE}/admin/reports/profitability`);
    if (!res.ok) throw new Error('Error al cargar reporte de rentabilidad');
    return res.json();
  },

  // Image Upload
  async uploadImage(base64_data: string, filename: string) {
    const res = await apiFetch(`${API_BASE}/admin/upload-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64_data, filename })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Error al procesar imagen');
    }
    return res.json();
  }
};
