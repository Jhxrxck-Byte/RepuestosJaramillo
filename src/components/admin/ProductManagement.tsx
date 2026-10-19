import React, { useState } from 'react';
import { ProductPresentation, AdminUser } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import {
  Plus,
  Search,
  Filter,
  Edit,
  Sliders,
  Archive,
  Image,
  Upload,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff,
  PackageCheck,
  FileSpreadsheet
} from 'lucide-react';

interface ProductManagementProps {
  products: ProductPresentation[];
  user: AdminUser;
  onRefresh: () => void;
}

export const ProductManagement: React.FC<ProductManagementProps> = ({ products, user, onRefresh }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [selectedBrand, setSelectedBrand] = useState('Todas');
  const [filterStock, setFilterStock] = useState<'all' | 'low' | 'out'>('all');

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductPresentation | null>(null);
  const [adjustingProduct, setAdjustingProduct] = useState<ProductPresentation | null>(null);

  // Form states for Create
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('Aceites y Lubricantes');
  const [presentation, setPresentation] = useState('');
  const [description, setDescription] = useState('');
  const [salePrice, setSalePrice] = useState<number | ''>(0);
  const [currentCost, setCurrentCost] = useState<number | ''>(0);
  const [initialStock, setInitialStock] = useState<number | ''>(0);
  const [minStock, setMinStock] = useState<number | ''>(5);
  const [isPublished, setIsPublished] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Form states for Adjust
  const [adjustType, setAdjustType] = useState<'positivo' | 'negativo'>('positivo');
  const [adjustQty, setAdjustQty] = useState<number | ''>(1);
  const [adjustReason, setAdjustReason] = useState('');

  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Handle local image file upload & validation
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      alert('Formato de imagen inválido. Solo se admiten JPG, PNG y WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('La imagen no debe superar los 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setImagePreview(base64);
      setImageUrl(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setLoading(true);

    try {
      let storedImageUrl = imageUrl;
      if (imageUrl.startsWith('data:image/')) {
        const uploaded = await api.uploadImage(imageUrl, sku.trim().toUpperCase());
        storedImageUrl = uploaded.image_url;
      }
      await api.createProduct({
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        brand: brand.trim(),
        category: category.trim(),
        presentation: presentation.trim(),
        description: description.trim(),
        sale_price: Number(salePrice),
        current_cost: Number(currentCost),
        initial_stock: Number(initialStock),
        min_stock: Number(minStock),
        is_published: isPublished,
        image_url: storedImageUrl,
        user_name: user.full_name
      });

      setSuccessMsg(`Presentación '${name} - ${presentation}' registrada exitosamente.`);
      setShowCreateModal(false);
      resetForm();
      onRefresh();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setFormError(err.message || 'Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setFormError(null);
    setLoading(true);

    try {
      let storedImageUrl = editingProduct.image_url || '';
      if (storedImageUrl.startsWith('data:image/')) {
        const uploaded = await api.uploadImage(storedImageUrl, editingProduct.sku);
        storedImageUrl = uploaded.image_url;
      }
      await api.updateProduct(editingProduct.id, {
        name: editingProduct.name,
        brand: editingProduct.brand,
        category: editingProduct.category,
        presentation: editingProduct.presentation,
        description: editingProduct.description,
        sale_price: editingProduct.sale_price,
        current_cost: editingProduct.current_cost,
        min_stock: editingProduct.min_stock,
        is_published: editingProduct.is_published,
        image_url: storedImageUrl
      });

      setSuccessMsg(`Datos comerciales actualizados para SKU ${editingProduct.sku}`);
      setEditingProduct(null);
      onRefresh();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setFormError(err.message || 'Error al actualizar');
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct) return;
    setFormError(null);
    setLoading(true);

    try {
      await api.adjustStock(adjustingProduct.id, {
        adjustment_type: adjustType,
        quantity: Number(adjustQty),
        reason: adjustReason.trim(),
        user_name: user.full_name
      });

      setSuccessMsg(`Ajuste registrado exitosamente para ${adjustingProduct.sku}`);
      setAdjustingProduct(null);
      setAdjustReason('');
      onRefresh();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setFormError(err.message || 'Error al procesar ajuste');
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = async (prod: ProductPresentation) => {
    if (!confirm(`¿Está seguro de archivar la presentación ${prod.name} (${prod.presentation})? No se mostrará en catálogo ni en listas activas.`)) {
      return;
    }
    try {
      await api.archiveProduct(prod.id);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const resetForm = () => {
    setSku('');
    setName('');
    setBrand('');
    setCategory('Aceites y Lubricantes');
    setPresentation('');
    setDescription('');
    setSalePrice(0);
    setCurrentCost(0);
    setInitialStock(0);
    setMinStock(5);
    setIsPublished(true);
    setImageUrl('');
    setImagePreview(null);
  };

  // Filter products
  const filtered = products.filter((p) => {
    if (p.is_archived) return false;
    const matchSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.presentation.toLowerCase().includes(searchTerm.toLowerCase());

    const matchCategory = selectedCategory === 'Todas' || p.category === selectedCategory;
    const matchBrand = selectedBrand === 'Todas' || p.brand === selectedBrand;

    let matchStock = true;
    if (filterStock === 'low') {
      matchStock = p.available_stock > 0 && p.available_stock <= p.min_stock;
    } else if (filterStock === 'out') {
      matchStock = p.available_stock <= 0;
    }

    return matchSearch && matchCategory && matchBrand && matchStock;
  });

  return (
    <div className="space-y-6">
      {/* Toast Messages */}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-600 text-emerald-200 text-xs font-semibold flex items-center gap-2 shadow-lg animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Action Bar & Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="flex flex-1 flex-wrap gap-2.5 items-center">
          {/* Search */}
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por SKU, repuesto, marca o presentación..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Stock Filter Pills */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setFilterStock('all')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                filterStock === 'all' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Todos ({products.filter((p) => !p.is_archived).length})
            </button>
            <button
              onClick={() => setFilterStock('low')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                filterStock === 'low' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-amber-400'
              }`}
            >
              Stock Bajo
            </button>
            <button
              onClick={() => setFilterStock('out')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                filterStock === 'out' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-rose-400'
              }`}
            >
              Agotados
            </button>
          </div>
        </div>

        {/* New Presentation Button */}
        <button
          onClick={() => {
            resetForm();
            setShowCreateModal(true);
          }}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-900/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nueva Presentación (Producto)
        </button>
      </div>

      {/* Products Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3.5">SKU & Marca</th>
                <th className="p-3.5">Nombre Comercial</th>
                <th className="p-3.5">Presentación Sellada</th>
                <th className="p-3.5 text-right">Precio Venta</th>
                <th className="p-3.5 text-right">Costo Vigente</th>
                <th className="p-3.5 text-center">Físico</th>
                <th className="p-3.5 text-center">Reservado</th>
                <th className="p-3.5 text-center">Disponible</th>
                <th className="p-3.5 text-center">Estado</th>
                <th className="p-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-500">
                    No hay presentaciones que coincidan con los filtros.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isLow = p.available_stock > 0 && p.available_stock <= p.min_stock;
                  const isOut = p.available_stock <= 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="p-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-white text-[11px] bg-slate-950 px-2 py-0.5 rounded border border-slate-800 inline-block">
                          {p.sku}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold mt-0.5">{p.brand}</div>
                      </td>

                      <td className="p-3.5 font-semibold text-white max-w-[200px] truncate" title={p.name}>
                        {p.name}
                        <div className="text-[10px] text-slate-400 font-normal">{p.category}</div>
                      </td>

                      <td className="p-3.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded font-bold text-[11px] bg-blue-950/80 text-blue-300 border border-blue-800/60">
                          {p.presentation}
                        </span>
                      </td>

                      <td className="p-3.5 text-right font-bold text-white whitespace-nowrap">
                        S/ {p.sale_price.toFixed(2)}
                      </td>

                      <td className="p-3.5 text-right font-mono text-slate-400 whitespace-nowrap">
                        S/ {p.current_cost.toFixed(2)}
                      </td>

                      <td className="p-3.5 text-center font-bold text-white">
                        {p.physical_stock}
                      </td>

                      <td className="p-3.5 text-center font-semibold text-amber-400">
                        {p.reserved_stock}
                      </td>

                      <td className="p-3.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                            isOut
                              ? 'bg-rose-950 text-rose-400 border border-rose-800'
                              : isLow
                              ? 'bg-amber-950 text-amber-400 border border-amber-800'
                              : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          }`}
                        >
                          {p.available_stock} {isOut ? 'Agotado' : isLow ? 'Bajo' : 'OK'}
                        </span>
                      </td>

                      <td className="p-3.5 text-center">
                        {p.is_published ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-400 bg-blue-950/40 px-2 py-0.5 rounded border border-blue-900">
                            <Eye className="w-3 h-3" /> Catálogo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                            <EyeOff className="w-3 h-3" /> Oculto
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 text-right whitespace-nowrap space-x-1">
                        <button
                          onClick={() => setAdjustingProduct(p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-blue-400 hover:text-white transition-colors cursor-pointer"
                          title="Ajuste de Stock (Trazable)"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => setEditingProduct(p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-white transition-colors cursor-pointer"
                          title="Editar Datos Comerciales"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleArchive(p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-400 hover:text-white transition-colors cursor-pointer"
                          title="Archivar"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: REGISTRAR NUEVA PRESENTACIÓN */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-tight">
                  Registrar Nueva Presentación (Producto Independiente)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Regla de negocio: Cada presentación comercial tiene su propio SKU, costo y stock independiente.
                </p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                    Código SKU Único *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: CAS-GTX-1L, NGK-BK6-PK4"
                    value={sku}
                    onChange={(e) => setSku(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                    Marca Automotriz *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Toyota, Bosch, Castrol, Mobil, NGK"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                  Nombre Comercial del Repuesto *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Aceite Castrol GTX 20W-50, Pastillas de Freno Cerámica"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                    Categoría *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  >
                    <option value="Aceites y Lubricantes">Aceites y Lubricantes</option>
                    <option value="Frenos">Frenos</option>
                    <option value="Encendido y Motor">Encendido y Motor</option>
                    <option value="Filtros">Filtros</option>
                    <option value="Suspensión y Dirección">Suspensión y Dirección</option>
                    <option value="Baterías y Eléctrico">Baterías y Eléctrico</option>
                    <option value="Accesorios y Otros">Accesorios y Otros</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-400 uppercase mb-1">
                    Etiqueta Exacta de Presentación *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Envase 1 Litro, Galón 4 Litros, Pack 4 Bujías"
                    value={presentation}
                    onChange={(e) => setPresentation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-blue-500 rounded-xl text-xs text-white font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                    Precio Venta (S/) *
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    required
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                    Costo Compra (S/) *
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    required
                    value={currentCost}
                    onChange={(e) => setCurrentCost(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                    Stock Inicial
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={initialStock}
                    onChange={(e) => setInitialStock(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                    Stock Mínimo
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                  Descripción Técnica y Compatibilidad
                </label>
                <textarea
                  rows={2}
                  placeholder="Detalles técnicos, especificaciones, viscosidad o modelos de vehículos compatibles..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                />
              </div>

              {/* Imagen: Carga o URL con vista previa */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 uppercase flex items-center gap-1.5">
                    <Image className="w-3.5 h-3.5 text-blue-400" /> Imagen de la Presentación
                  </span>
                  <span className="text-[10px] text-slate-500">JPG, PNG o WebP (Máx 5MB)</span>
                </div>

                <div className="flex items-center gap-4">
                  {imagePreview ? (
                    <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-700 shrink-0">
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          setImagePreview(null);
                          setImageUrl('');
                        }}
                        className="absolute top-0 right-0 bg-rose-600 text-white text-[10px] p-0.5 rounded-bl"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-lg bg-slate-900 border border-dashed border-slate-700 flex flex-col items-center justify-center text-slate-500 text-[10px] shrink-0">
                      <Upload className="w-5 h-5 mb-1" />
                      <span>Sin imagen</span>
                    </div>
                  )}

                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleImageFileChange}
                      className="block w-full text-xs text-slate-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
                    />
                    <input
                      type="url"
                      placeholder="O pegue una URL directa de imagen..."
                      value={imageUrl.startsWith('data:') ? '' : imageUrl}
                      onChange={(e) => {
                        setImageUrl(e.target.value);
                        setImagePreview(e.target.value);
                      }}
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Visibilidad en catálogo */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="pub-check"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 bg-slate-950 border-slate-700"
                />
                <label htmlFor="pub-check" className="text-xs font-semibold text-slate-200 cursor-pointer">
                  Publicar inmediatamente en el catálogo público
                </label>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Guardando...' : 'Guardar Presentación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDITAR DATOS COMERCIALES (No permite editar stock directo) */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white uppercase">
                  Editar Datos Comerciales: {editingProduct.sku}
                </h3>
                <span className="text-[11px] text-amber-400 font-semibold">
                  El stock físico solo puede modificarse mediante movimientos trazables de compras, ventas o ajustes.
                </span>
              </div>
              <button onClick={() => setEditingProduct(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Nombre Comercial</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Presentación</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.presentation}
                    onChange={(e) => setEditingProduct({ ...editingProduct, presentation: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Precio Venta (S/)</label>
                  <input
                    type="number"
                    step="0.10"
                    required
                    value={editingProduct.sale_price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sale_price: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Costo Vigente (S/)</label>
                  <input
                    type="number"
                    step="0.10"
                    required
                    value={editingProduct.current_cost}
                    onChange={(e) => setEditingProduct({ ...editingProduct, current_cost: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Stock Mínimo</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.min_stock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, min_stock: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="edit-pub-check"
                  checked={editingProduct.is_published}
                  onChange={(e) => setEditingProduct({ ...editingProduct, is_published: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-blue-500 bg-slate-950 border-slate-700"
                />
                <label htmlFor="edit-pub-check" className="text-xs font-semibold text-slate-200 cursor-pointer">
                  Visible en el catálogo público
                </label>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Actualizar Comercial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: AJUSTE DE INVENTARIO (Trazable y con motivo obligatorio) */}
      {adjustingProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white uppercase flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-400" />
                  Ajuste de Inventario Trazable
                </h3>
                <p className="text-[11px] text-slate-400">
                  {adjustingProduct.sku} • {adjustingProduct.name} ({adjustingProduct.presentation})
                </p>
              </div>
              <button onClick={() => setAdjustingProduct(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-950 border border-rose-800 text-rose-300 text-xs">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs">
                <div>
                  <span className="text-slate-500 block">Stock Físico Actual:</span>
                  <span className="text-base font-bold text-white">{adjustingProduct.physical_stock} unidades</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Stock Reservado:</span>
                  <span className="text-base font-bold text-amber-400">{adjustingProduct.reserved_stock} unidades</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1.5">
                  Tipo de Operación
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAdjustType('positivo')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      adjustType === 'positivo'
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    + Ajuste Positivo (Suma)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType('negativo')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      adjustType === 'negativo'
                        ? 'bg-rose-950 border-rose-500 text-rose-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    - Ajuste Negativo (Resta)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                  Cantidad a Ajustar *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value === '' ? '' : Math.abs(Number(e.target.value)))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm font-bold text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                  Justificación Detallada del Ajuste (Obligatoria para auditoría) *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Ej: Conteo físico mensual, producto dañado en manipulación de anaquel, sobrante de inventario..."
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAdjustingProduct(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  {loading ? 'Aplicando...' : 'Confirmar Ajuste y Registrar Movimiento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
