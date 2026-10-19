# REPUESTOS JARAMILLO EIRL — React + Flask + Supabase

Aplicación web para el catálogo público y la administración de presentaciones, inventario, proveedores, compras, ventas, pagos y reportes.

## Arquitectura

- React + TypeScript + Vite: interfaz.
- Flask + Flask-SQLAlchemy + Flask-Login: API y lógica del negocio.
- SQLite: desarrollo local.
- PostgreSQL en Supabase: base de datos persistente al publicar.
- Supabase Storage: fotos de productos.
- Docker + Gunicorn: empaquetado y servidor web. El mismo dominio sirve el frontend y la API para mantener simple la sesión administrativa.
- Render: ejemplo de proveedor para el despliegue web; puede adaptarse a otro host Docker compatible.

El backend Express que usaba una segunda base SQLite se archivó en `legacy_express_backend/` y no participa en la ejecución activa.

## Ejecutar localmente

1. Sigue [`WINDOWS_VSCODE_GUIA.md`](WINDOWS_VSCODE_GUIA.md).
2. Inicia Flask desde `backend_flask` en una terminal: `python run.py`.
3. Inicia Vite desde la raíz en una segunda terminal: `npm install` y `npm run dev`.
4. Abre la URL local que muestra Vite (normalmente `http://127.0.0.1:5173`).
5. Ejecuta `python -m pytest tests/ -v` desde `backend_flask` para las pruebas del backend.

## Publicar en Supabase + Render

1. Sigue [`SUPABASE_GUIA.md`](SUPABASE_GUIA.md) para PostgreSQL, Storage y el primer administrador.
2. Sube el proyecto a GitHub sin incluir `.env`, secretos o bases de datos locales.
3. Conecta el repositorio a Render mediante el [`render.yaml`](render.yaml) y el [`Dockerfile`](Dockerfile).
4. Configura `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` y `SUPABASE_BUCKET` como variables secretas en Render.
5. Sigue [`DESPLIEGUE_GUIA.md`](DESPLIEGUE_GUIA.md) y valida la aplicación publicada antes de usarla con operaciones comerciales.

## Seguridad

- No se incluye una contraseña de administrador de producción.
- `seed.py` solo permite inicializar datos de demostración en SQLite local.
- El comando `flask --app run.py create-admin` crea administradores mediante una contraseña ingresada de forma interactiva.
- Las escrituras de la API exigen sesión y protección CSRF.
- Los costos de compra y los datos internos no se devuelven en el endpoint público del catálogo.
- La clave secreta de Supabase Storage (`sb_secret_...`) debe permanecer en el backend; nunca la incluyas en React ni la subas a GitHub.

Consulta el [informe de integración y pruebas](INFORME_INTEGRACION.md) para distinguir los pasos probados de los pendientes.

## Estado de verificación

La estructura fue ajustada para la arquitectura de despliegue descrita, pero en este entorno no se pudo instalar Flask ni las dependencias npm porque no había conexión al índice de paquetes. Por eso no se declara como aprobado el build completo de React, la suite de Flask ni una conexión real a Supabase. Ejecuta las pruebas indicadas en las guías y realiza una prueba de aceptación en un proyecto de Supabase de pruebas antes de utilizar datos reales.
