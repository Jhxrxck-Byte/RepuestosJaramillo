import React, { useState, useMemo } from 'react';
import { ProductPresentation } from '../../types/index.ts';
import { Logo } from '../brand/Logo.tsx';
import { Banner } from '../brand/Banner.tsx';
import {
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  XCircle,
  MessageCircle,
  Shield,
  Phone,
  Clock,
  MapPin,
  Lock,
  Package,
  Layers,
  ChevronRight,
  ExternalLink,
  Info
} from 'lucide-react';

interface PublicCatalogProps {
  products: ProductPresentation[];
  loading: boolean;
  onOpenLogin: () => void;
}

export const PublicCatalog: React.FC<PublicCatalogProps> = ({ products, loading, onOpenLogin }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [selectedBrand, setSelectedBrand] = useState('Todas');
  const [selectedProduct, setSelectedProduct] = useState<ProductPresentation | null>(null);

  // Categorías únicas
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['Todas', ...Array.from(set)];
  }, [products]);

  // Marcas únicas
  const brands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return ['Todas', ...Array.from(set)];
  }, [products]);

  // Filtrado de productos en tiempo real
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.presentation.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = selectedCategory === 'Todas' || p.category === selectedCategory;
      const matchesBrand = selectedBrand === 'Todas' || p.brand === selectedBrand;

      return matchesSearch && matchesCategory && matchesBrand;
    });
  }, [products, searchTerm, selectedCategory, selectedBrand]);

  const handleWhatsApp = (p: ProductPresentation) => {
    const phone = '51987654321';
    const text = encodeURIComponent(
      `Hola Repuestos Jaramillo EIRL, deseo consultar disponibilidad y precio del repuesto:\n` +
      `• Producto: ${p.name}\n` +
      `• Presentación: ${p.presentation}\n` +
      `• Código SKU: ${p.sku}\n` +
      `• Marca: ${p.brand}`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Notification Bar */}
      <div className="bg-blue-600 text-white text-xs py-1.5 px-4 font-semibold">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Phone className="w-3.5 h-3.5" /> Central Telefónica / Pedidos: +51 987 654 321
            </span>
            <span className="hidden md:inline text-blue-200">|</span>
            <span className="hidden md:flex items-center gap-1 text-blue-100">
              <MapPin className="w-3.5 h-3.5" /> Envíos a todo el Perú (Agencias Shalom, Marvisur, Olva)
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-blue-100">
              <Clock className="w-3.5 h-3.5" /> Lun - Sáb: 8:00 AM - 7:00 PM
            </span>
            <button
              onClick={onOpenLogin}
              className="flex items-center gap-1 text-white bg-blue-700 hover:bg-blue-800 px-2.5 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer border border-blue-400/40"
              title="Panel Administrativo"
            >
              <Lock className="w-3 h-3" /> Acceso Empresa
            </button>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <Logo size={46} showText={true} />

          {/* Quick Contact & Action Buttons */}
          <div className="flex items-center gap-3">
            <a
              href="https://wa.me/51987654321?text=Hola%20Repuestos%20Jaramillo,%20deseo%20hacer%20una%20consulta"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Directo
            </a>
            <button
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Panel</span> Interno
            </button>
          </div>
        </div>
      </header>

      {/* Page Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        {/* Official Banner Component */}
        <Banner onSearchFocus={() => document.getElementById('catalog-search')?.focus()} />

        {/* Filter & Search Bar Section */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                id="catalog-search"
                type="text"
                placeholder="Buscar por repuesto, marca (Toyota, Bosch, NGK...), SKU o presentación..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
                >
                  Limpiar
                </button>
              )}
            </div>

            {/* Brand Dropdown Filter */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Marca:
              </span>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b === 'Todas' ? 'Todas las Marcas' : b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            <span className="text-xs font-bold text-slate-400 shrink-0 mr-1 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> Categoría:
            </span>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-900/50'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Results Counter and Information */}
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <div>
            Mostrando <span className="font-bold text-white">{filteredProducts.length}</span> presentaciones de repuestos
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Disponibilidad en tiempo real
            </span>
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 py-12">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="bg-slate-900 rounded-2xl p-4 border border-slate-800 animate-pulse space-y-3">
                <div className="h-44 bg-slate-800 rounded-xl" />
                <div className="h-4 bg-slate-800 rounded w-2/3" />
                <div className="h-3 bg-slate-800 rounded w-1/2" />
                <div className="h-8 bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center max-w-lg mx-auto space-y-4">
            <Package className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-lg font-bold text-white">No se encontraron repuestos</h3>
            <p className="text-sm text-slate-400">
              No hay productos que coincidan con la búsqueda "{searchTerm}" o los filtros seleccionados.
            </p>
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('Todas');
                setSelectedBrand('Todas');
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
            >
              Restablecer Filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((prod) => {
              const isAvailable = prod.available_stock > 0;
              return (
                <div
                  key={prod.id}
                  className="group bg-slate-900 border border-slate-800 hover:border-blue-600/60 rounded-2xl overflow-hidden shadow-lg hover:shadow-xl hover:shadow-blue-950/30 transition-all flex flex-col"
                >
                  {/* Image Container with Presentation Badge */}
                  <div className="relative h-48 bg-slate-950 overflow-hidden flex items-center justify-center p-3 border-b border-slate-800">
                    {prod.image_url ? (
                      <img
                        src={prod.image_url}
                        alt={prod.name}
                        className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-600 gap-1">
                        <Package className="w-12 h-12 stroke-1 text-slate-700" />
                        <span className="text-[11px] font-semibold text-slate-500">Imagen referencial</span>
                      </div>
                    )}

                    {/* Commercial Presentation Pill (Mandatory Rule 5) */}
                    <div className="absolute top-2.5 left-2.5">
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-black uppercase tracking-wider bg-blue-600 text-white shadow-md border border-blue-400/40">
                        {prod.presentation}
                      </span>
                    </div>

                    {/* Brand Pill */}
                    <div className="absolute top-2.5 right-2.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-slate-900/90 text-slate-200 border border-slate-700 shadow">
                        {prod.brand}
                      </span>
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      {/* Category & SKU */}
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 font-semibold">
                        <span>{prod.category}</span>
                        <span className="font-mono text-slate-400 bg-slate-800/80 px-1.5 py-0.5 rounded text-[10px]">
                          SKU: {prod.sku}
                        </span>
                      </div>

                      {/* Title */}
                      <h3 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-2 leading-snug">
                        {prod.name}
                      </h3>

                      {/* Presentation Tag Description */}
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-300">
                        <span className="font-semibold text-blue-300">Presentación:</span>
                        <span className="font-bold text-slate-100">{prod.presentation}</span>
                      </div>

                      {/* Availability status */}
                      <div className="mt-2.5 flex items-center gap-1.5 text-xs">
                        {isAvailable ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-bold bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded-full text-[11px]">
                            <CheckCircle className="w-3 h-3 text-emerald-400" />
                            En stock ({prod.available_stock} disponibles)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-400 font-bold bg-rose-950/40 border border-rose-800/40 px-2 py-0.5 rounded-full text-[11px]">
                            <XCircle className="w-3 h-3 text-rose-400" />
                            Agotado temporalmente
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Price and Action */}
                    <div className="pt-3 border-t border-slate-800/90 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Precio Venta</div>
                        <div className="text-xl font-extrabold text-white">
                          S/ {prod.sale_price.toFixed(2)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedProduct(prod)}
                          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                          title="Ver ficha técnica"
                        >
                          <Info className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleWhatsApp(prod)}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition-all cursor-pointer"
                          title="Cotizar por WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span className="hidden sm:inline">Pedir</span>
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Product Detail Modal */}
        {selectedProduct && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in-95">
              <div className="relative p-6 border-b border-slate-800 flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                    {selectedProduct.brand} • {selectedProduct.category}
                  </span>
                  <h3 className="text-xl font-black text-white mt-1 leading-snug">
                    {selectedProduct.name}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {selectedProduct.image_url && (
                  <div className="h-56 bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center">
                    <img
                      src={selectedProduct.image_url}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-0.5">Código SKU</span>
                    <span className="font-mono font-bold text-white text-sm">{selectedProduct.sku}</span>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-0.5">Presentación Sellada</span>
                    <span className="font-bold text-blue-400 text-sm">{selectedProduct.presentation}</span>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-0.5">Disponibilidad en Tienda</span>
                    <span className="font-bold text-emerald-400 text-sm">
                      {selectedProduct.available_stock > 0
                        ? `${selectedProduct.available_stock} unidades para entrega inmediata`
                        : 'Agotado'}
                    </span>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-0.5">Precio Comercial</span>
                    <span className="font-black text-white text-base">S/ {selectedProduct.sale_price.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Descripción y Especificaciones:
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
                    {selectedProduct.description || 'Repuesto garantizado para servicio automotriz pesado y ligero.'}
                  </p>
                </div>

                <div className="p-3 bg-blue-950/30 border border-blue-900/40 rounded-xl text-xs text-blue-300 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-blue-400 shrink-0" />
                  <span>
                    Todas nuestras presentaciones son 100% selladas de fábrica con garantía de fábrica y trazabilidad directa.
                  </span>
                </div>
              </div>

              <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  onClick={() => handleWhatsApp(selectedProduct)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg transition-all cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  Solicitar este Repuesto por WhatsApp
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 bg-slate-900 border-t border-slate-800 text-slate-400 text-xs py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Logo size={48} showText={true} />
            <p className="text-slate-400 text-xs leading-relaxed">
              Empresa líder en venta y distribución de repuestos automotrices originales y alternativos para todas las marcas.
            </p>
            <div className="text-[11px] text-slate-500">
              RUC: 20608912345 | REPUESTOS JARAMILLO E.I.R.L.
            </div>
          </div>

          <div>
            <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Líneas de Repuestos</h4>
            <ul className="space-y-1.5 text-slate-400">
              <li>• Aceites sintéticos, semi-sintéticos y minerales</li>
              <li>• Pastillas y discos de frenos cerámicos</li>
              <li>• Bujías de Iridio, Platino y Cobre</li>
              <li>• Filtros de aceite, combustible y aire</li>
              <li>• Amortiguadores y suspensión hidráulica</li>
              <li>• Baterías automotrices 11, 13 y 15 placas</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Garantía y Envíos</h4>
            <ul className="space-y-1.5 text-slate-400">
              <li>• Envíos diarios a provincias por agencias</li>
              <li>• Entrega en mostrador con boleta o factura</li>
              <li>• Múltiples medios de pago: Yape, Plin, Transferencias BCP / BBVA, Tarjetas</li>
              <li>• Asesoría técnica por código OEM o número de chasis</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Acceso Interno</h4>
            <p className="text-slate-400 text-xs">
              Módulo restringido para gerencia, vendedores y control de inventarios.
            </p>
            <button
              onClick={onOpenLogin}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-blue-400" />
              Ingresar al Panel Administrativo
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} REPUESTOS JARAMILLO E.I.R.L. Todos los derechos reservados.
          </div>
          <div className="flex items-center gap-4">
            <span>Sistema Web de Inventario y Ventas</span>
            <span>•</span>
            <span>Arquitectura SQLite / PostgreSQL Supabase</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
