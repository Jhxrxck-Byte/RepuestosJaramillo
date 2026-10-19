import React from 'react';
import { Terminal, Database, Server, Code, CheckCircle, Copy, ExternalLink, Shield } from 'lucide-react';

export const PythonSupabaseGuide: React.FC = () => {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Comando copiado al portapapeles');
  };

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Overview Card */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20">
            <Code className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-white uppercase tracking-tight">
              Arquitectura Python Flask & Conexión Supabase (PostgreSQL)
            </h3>
            <p className="text-xs text-slate-400">
              Guía técnica y comandos oficiales para ejecutar el backend en Windows desde Visual Studio Code o conectarlo a Supabase en la nube.
            </p>
          </div>
        </div>
      </div>

      {/* Step by step Windows Execution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Card 1: Windows & VS Code Setup */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-slate-800 pb-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>1. Ejecución Local en Windows (Visual Studio Code)</span>
          </div>

          <div className="space-y-3 text-xs">
            <p className="text-slate-300">
              Abra PowerShell o la terminal integrada de VS Code en la raíz del proyecto y ejecute los siguientes pasos:
            </p>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase">a. Crear y activar el entorno virtual</span>
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-[11px] text-emerald-400">
                <code>python -m venv venv && .\venv\Scripts\Activate.ps1</code>
                <button
                  onClick={() => copyToClipboard('python -m venv venv && .\\venv\\Scripts\\Activate.ps1')}
                  className="text-slate-500 hover:text-white"
                  title="Copiar"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase">b. Instalar dependencias</span>
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-[11px] text-emerald-400">
                <code>pip install -r backend_flask/requirements.txt</code>
                <button
                  onClick={() => copyToClipboard('pip install -r backend_flask/requirements.txt')}
                  className="text-slate-500 hover:text-white"
                  title="Copiar"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase">c. Inicializar base de datos y migraciones</span>
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-[11px] text-emerald-400">
                <code>python backend_flask/seed.py</code>
                <button
                  onClick={() => copyToClipboard('python backend_flask/seed.py')}
                  className="text-slate-500 hover:text-white"
                  title="Copiar"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase">d. Ejecutar pruebas automatizadas</span>
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-[11px] text-emerald-400">
                <code>pytest backend_flask/tests/ -v</code>
                <button
                  onClick={() => copyToClipboard('pytest backend_flask/tests/ -v')}
                  className="text-slate-500 hover:text-white"
                  title="Copiar"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase">e. Iniciar servidor Flask</span>
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-[11px] text-emerald-400">
                <code>python backend_flask/run.py</code>
                <button
                  onClick={() => copyToClipboard('python backend_flask/run.py')}
                  className="text-slate-500 hover:text-white"
                  title="Copiar"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Supabase Connection Setup */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-slate-800 pb-2">
            <Database className="w-4 h-4 text-blue-400" />
            <span>2. Conexión a Supabase (PostgreSQL para Producción)</span>
          </div>

          <div className="space-y-3 text-xs">
            <p className="text-slate-300">
              Para cambiar de SQLite a Supabase sin tocar una sola línea de código, configure la variable de entorno en su archivo <code className="text-blue-400">.env</code>:
            </p>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Variable de Entorno DATABASE_URL</span>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-[11px] text-amber-300 leading-relaxed overflow-x-auto">
                DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Pasos en el panel de Supabase:</span>
              <ul className="space-y-1.5 text-slate-300">
                <li className="flex items-start gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Cree un nuevo proyecto gratuito en <strong>supabase.com</strong>.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Copie la URI de conexión de <strong>Project Settings → Database → Connection String</strong>.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Aplique las migraciones en Supabase con: <code className="bg-slate-950 px-1 py-0.5 rounded text-blue-400 font-mono">flask db upgrade</code>.</span>
                </li>
              </ul>
            </div>

            <div className="p-3 bg-blue-950/40 border border-blue-900/50 rounded-xl text-blue-300 flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                Los tipos de datos monetarios están configurados con tipo <strong>Numeric(10, 2)</strong> para cálculo financiero exacto sin redondeos por float.
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
