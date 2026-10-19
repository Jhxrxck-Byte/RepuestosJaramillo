import React from 'react';
import { Logo } from './Logo.tsx';
import { ShieldCheck, Truck, CreditCard, Headphones, Sparkles, CheckCircle2 } from 'lucide-react';

interface BannerProps {
  onSearchFocus?: () => void;
}

export const Banner: React.FC<BannerProps> = ({ onSearchFocus }) => {
  const brands = [
    { name: 'TOYOTA', color: '#EB0A1E' },
    { name: 'NISSAN', color: '#C3002F' },
    { name: 'HYUNDAI', color: '#002C6C' },
    { name: 'KIA', color: '#05141F' },
    { name: 'CHEVROLET', color: '#CD9834' },
    { name: 'SUZUKI', color: '#E30613' },
    { name: 'MITSUBISHI', color: '#E60012' },
    { name: 'FORD', color: '#003478' },
    { name: 'BOSCH', color: '#E20015' },
    { name: 'NGK', color: '#E30613' },
    { name: 'MANN FILTER', color: '#007A3D' },
    { name: 'Mobil', color: '#E20015' },
    { name: 'Castrol', color: '#00853F' }
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-[#0a1224] to-[#040814] border border-blue-900/40 shadow-2xl">
      {/* Decorative Automotive Ambient Glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 left-1/3 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-0 right-0 w-full h-full opacity-10 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

      {/* Main Banner Content */}
      <div className="relative z-10 p-6 md:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Hero Column */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Top Tag & Badge */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/30">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                Venta y Distribución de Repuestos
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Atención Inmediata
              </span>
            </div>

            {/* Official Title Block */}
            <div className="flex items-start gap-4 sm:gap-6">
              <Logo size={88} className="shrink-0" />
              <div>
                <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight uppercase font-['Plus_Jakarta_Sans',sans-serif]">
                  REPUESTOS <span className="text-blue-500 drop-shadow-[0_0_20px_rgba(37,99,235,0.4)]">JARAMILLO</span>
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <div className="h-0.5 w-6 bg-blue-500 rounded-full"></div>
                  <span className="text-sm sm:text-base font-bold text-slate-300 tracking-widest uppercase">
                    E. I. R. L.
                  </span>
                  <div className="h-0.5 w-6 bg-blue-500 rounded-full"></div>
                </div>
                <p className="mt-2 text-sm sm:text-base font-bold tracking-wide uppercase text-slate-200">
                  CALIDAD Y CONFIANZA <span className="text-blue-400">EN CADA REPUESTO</span>
                </p>
              </div>
            </div>

            {/* Value Propositions / Badges matching official banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-blue-500/40 transition-colors">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="text-[11px] font-bold text-slate-200 leading-tight">
                  PRODUCTOS ORIGINALES Y ALTERNATIVOS
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-blue-500/40 transition-colors">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div className="text-[11px] font-bold text-slate-200 leading-tight">
                  ENVÍOS A TODO EL PERÚ
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-blue-500/40 transition-colors">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div className="text-[11px] font-bold text-slate-200 leading-tight">
                  MÚLTIPLES MÉTODOS DE PAGO
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-blue-500/40 transition-colors">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
                  <Headphones className="w-4 h-4" />
                </div>
                <div className="text-[11px] font-bold text-slate-200 leading-tight">
                  ASESORÍA ESPECIALIZADA
                </div>
              </div>
            </div>
          </div>

          {/* Right Visual Column (Simulated High-Tech Automotive Showcase) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="relative p-5 rounded-xl bg-gradient-to-br from-blue-950/40 via-slate-900/80 to-slate-950 border border-blue-600/30 shadow-inner">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-md bg-blue-600 text-white font-bold text-xs">
                    ⚙
                  </div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                    REPUESTOS PARA TODAS LAS MARCAS
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-full">
                  Stock Garantizado
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/90 flex flex-col gap-1">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Categorías Principales</span>
                  <span className="font-bold text-white">Frenos, Motor y Filtros</span>
                  <span className="text-[10px] text-blue-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-blue-400" /> Presentaciones selladas
                  </span>
                </div>

                <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/90 flex flex-col gap-1">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Garantía Comercial</span>
                  <span className="font-bold text-white">100% Calidad Comprobada</span>
                  <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Trazabilidad total
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-300">
                <span className="text-slate-400">¿Buscas un repuesto o código OEM?</span>
                {onSearchFocus && (
                  <button
                    onClick={onSearchFocus}
                    className="font-bold text-blue-400 hover:text-blue-300 underline underline-offset-4 cursor-pointer"
                  >
                    Buscar en el catálogo →
                  </button>
                )}
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Brands Carousel / Strip */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
            <span>Marcas líderes en repuestos y lubricantes:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {brands.map((b) => (
              <div
                key={b.name}
                className="px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-900 text-xs font-black tracking-wider shadow-sm border border-slate-300 transition-transform hover:-translate-y-0.5 select-none"
              >
                {b.name}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};
