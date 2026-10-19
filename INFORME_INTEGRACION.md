# Informe de integración para Supabase y despliegue web

## Arquitectura preparada

- React + TypeScript + Vite para el frontend.
- Flask como API y lógica de negocio única.
- SQLite para desarrollo local.
- PostgreSQL de Supabase para producción.
- Supabase Storage para imágenes de productos.
- Docker + Gunicorn para servir React y Flask desde el mismo origen en el despliegue.
- `legacy_express_backend/server.ts.disabled` se conserva solo como referencia; no participa en el arranque nuevo.

## Cambios principales

- Se conectaron las peticiones en `src/services/api.ts` a las rutas `/api/...` de Flask.
- Se incorporaron sesión de administrador, cierre de sesión y token CSRF.
- Se añadieron rutas para catálogo público, productos, ajustes y movimientos de inventario, proveedores, compras y recepción, ventas, anulaciones, pagos, reportes, CSV e imágenes.
- Se añadió migración Alembic inicial versionada.
- Se añadió `create-admin`, que pide una contraseña al momento y no incluye contraseña predeterminada de producción.
- El script `seed.py` se limita a SQLite local y requiere que se haya aplicado la migración.
- Se agregó almacenamiento de imágenes local en desarrollo y Supabase Storage cuando `STORAGE_TYPE=supabase`.
- La integración de Supabase Storage prefiere `SUPABASE_SECRET_KEY` (`sb_secret_...`) y conserva compatibilidad temporal con `SUPABASE_SERVICE_ROLE_KEY` legado.
- Se agregaron `Dockerfile`, `render.yaml`, `.dockerignore` y guías actualizadas.

## Comprobaciones ejecutadas en este entorno

| Comprobación | Resultado |
|---|---|
| `npm test` | **8/8 aprobadas** |
| `python -m compileall -q backend_flask` | **Correcto** (verificación sintáctica) |
| `npm run build` | **No ejecutado con éxito**: `vite: not found`, no había instaladas las dependencias npm |
| Pruebas de la API Flask | **Pendientes**: Flask/SQLAlchemy no están instalados en este entorno y no fue posible instalarlos desde el índice de paquetes |
| Migración aplicada a Supabase | **Pendiente**: no se conectó a una cuenta ni a un proyecto remoto |
| Despliegue en internet | **Pendiente**: no se publicó ningún servicio |

`npm test` usa el soporte de TypeScript integrado en Node con `--experimental-strip-types`; Node muestra una advertencia de que esa característica es experimental.

## Pasos para verificación local antes de publicar

1. Con Node.js compatible instalado, ejecutar `npm install`, `npm test`, `npm run lint` y `npm run build` desde la raíz.
2. En una terminal separada: activar el `venv`, instalar `backend_flask/requirements.txt` y entrar a `backend_flask`.
3. Copiar `.env.example` a `.env`, mantener SQLite y aplicar `flask --app run.py db upgrade`.
4. Ejecutar `python seed.py` solo si se desea un entorno de demostración local.
5. Ejecutar `python -m pytest tests/ -v` desde `backend_flask`.
6. Crear un proyecto Supabase de prueba y comprobar la URL de conexión, migración, creación del administrador, catálogo e imágenes antes de migrar datos reales.

## Pendientes antes de uso comercial

- Ejecutar el build frontend y todas las pruebas Flask en un entorno con dependencias instaladas.
- Probar la migración contra un proyecto Supabase separado de producción.
- Verificar cada flujo mediante pruebas de aceptación: producto, ajuste de stock, recepción de compra, venta, pago, anulación e imagen.
- Añadir/verificar limitación de intentos de acceso adecuada al despliegue, revisar la política de respaldos y probar recuperación.
- Configurar secretos del host directamente en su panel. Nunca guardar `.env` ni claves de Supabase en GitHub o frontend.
- Cambiar el servicio de alojamiento de plan gratuito si el negocio requiere disponibilidad continua; revisar también las condiciones actuales del plan de Supabase.

Este paquete es una base de integración y despliegue preparada, no una afirmación de que la aplicación ya pasó una auditoría de producción o está publicada.
