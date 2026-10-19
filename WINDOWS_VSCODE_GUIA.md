# Guía de desarrollo local — REPUESTOS JARAMILLO EIRL

Esta guía ejecuta la interfaz React/Vite y la API Flask sobre una base SQLite local. En producción, el mismo Dockerfile construye la interfaz y Flask la sirve desde el mismo dominio, con PostgreSQL y Storage de Supabase.

## Requisitos

- Python 3.10 o superior (se recomienda Python 3.13 para coincidir con el contenedor).
- Node.js LTS 22 o posterior compatible con Vite 8.
- Visual Studio Code.

## 1. Configurar Flask

Desde la carpeta raíz del repositorio, abre la primera terminal de PowerShell:

```powershell
cd backend_flask
python -m venv ..\venv
..\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edita `backend_flask/.env`; para desarrollo local deja estas variables:

```env
FLASK_ENV=development
SECRET_KEY=una-clave-local-larga-y-aleatoria
DATABASE_URL=sqlite:///repuestos_jaramillo_local.db
STORAGE_TYPE=local
UPLOAD_FOLDER=local_uploads
```

Inicializa la base local y crea datos de demostración:

```powershell
flask --app run.py db upgrade
python seed.py
```

El seed local crea datos ficticios y un usuario de demostración `admin` / `admin123`. Solo sirve para desarrollo. No uses esas credenciales en internet ni ejecutes el seed contra Supabase.

Inicia Flask:

```powershell
python run.py
```

## 2. Iniciar React/Vite

Abre una segunda terminal en la carpeta raíz del repositorio:

```powershell
npm install
npm run dev
```

Abre la dirección que muestre Vite, normalmente `http://127.0.0.1:5173`. Vite reenvía las peticiones `/api` y `/uploads` al backend Flask en `http://127.0.0.1:5000`.

## 3. Ejecutar las pruebas

Desde `backend_flask`:

```powershell
python -m pytest tests/ -v
```

Desde la raíz del proyecto, las pruebas del frontend son:

```powershell
npm test
npm run lint
npm run build
```

## Importante

- `legacy_express_backend/server.ts.disabled` es un respaldo de la implementación anterior con Express y una segunda SQLite. No la ejecutes: la versión activa debe utilizar Flask como único backend.
- Las migraciones versionadas están en `backend_flask/migrations`. No uses `db.create_all()` para actualizar una base de datos ya existente.
- No subas `.env`, contraseñas, `DATABASE_URL` ni la clave de servicio de Supabase a GitHub.
